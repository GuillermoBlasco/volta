import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from body_make import Pile, box_line, drawn, grid, lid, mirrored, turned

AXLES = (-1.530, 1.435)
RADII = (.372, .379)
TRACKS = (.852, .855)
ARCH = .418
FRONT, REAR = -2.046, 2.035
A, B, C = -1.026, .193, 1.418
SILL = .246
COWL = -1.122
END = 1.875


def xyz(x, y, z):
    return np.stack(np.broadcast_arrays(x, y, z), axis=-1)


def mix(a, b, t):
    return a + (b - a) * t


def ease(a, b, t):
    u = np.clip((t - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def spline(*pairs):
    x, y = np.array(pairs, float).T
    m = np.diff(y) / np.diff(x)
    d = np.r_[m[0], np.where(m[1:] * m[:-1] <= 0, 0, .5 * (m[1:] + m[:-1])), m[-1]]

    def evaluate(t):
        i = np.clip(np.searchsorted(x, t) - 1, 0, len(x) - 2)
        k = x[i + 1] - x[i]
        u = (np.asarray(t) - x[i]) / k
        return mix(y[i], y[i + 1], u * u * (3 - 2 * u)) + k * u * (1 - u) * mix(d[i], -d[i + 1], u)

    return evaluate


def strip(P, to, around=False, sharp=50):
    V, N, T = grid(P, around=around, sharp=sharp)
    if N.sum(0) @ np.asarray(to) < 0:
        return V, -N, T[:, ::-1]
    return V, N, T


def net(fn, u, v, to, offset=0):
    U, V = np.meshgrid(u, v)
    return patch(fn, U, V, to, offset)


def patch(fn, u, v, to, offset=0):
    """The two parameter grids can shear around panel cuts. Sample normals on the uncut surface."""
    h = .00008
    p = fn(u, v)
    du = fn(u + h, v) - fn(u - h, v)
    dv = fn(u, v + h) - fn(u, v - h)
    n = np.cross(du, dv)
    n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-18)
    if n.reshape(-1, 3).sum(0) @ to < 0:
        n = -n
    ids = np.arange(u.size).reshape(u.shape)
    a, b, c, d = (k.ravel() for k in (ids[:-1, :-1], ids[1:, :-1], ids[1:, 1:], ids[:-1, 1:]))
    tris = np.vstack((xyz(a, b, c), xyz(a, c, d)))
    return (p + offset * n).reshape(-1, 3), n.reshape(-1, 3), tris


def tube(path, radius, up=(1, 0, 0), n=6, closed=False):
    a = np.arange(n) * (2 * np.pi / n)
    return drawn(path, np.column_stack((np.cos(a), np.sin(a))) * radius, up, closed, sharp=80)


def shifted(piece, at):
    v, n, t = piece
    return v + at, n, t


class Model:
    def __init__(self, fine):
        self.fine = fine
        self.car = Pile()
        self.car.node('body')
        self.pivots = {'body': np.zeros(3)}
        for side, sign in [('l', -1), ('r', 1)]:
            for name, point, parent in [('door_f' + side, (.91, .886, A + .012), 'body'),
                                        ('wing_r' + side, (.088, 1.627, .76), 'body'),
                                        ('door_r' + side, (.704, 1.554, .76), 'wing_r' + side)]:
                self.pivots[name] = np.array(point) * (sign, 1, 1)
                self.car.node(name, self.pivots[name] - self.pivots[parent], parent)

    def line(self, a, b, n):
        return np.linspace(a, b, n + 1 if self.fine else max(2, n // 2 + 1))

    def add(self, node, mat, *pieces):
        for side in ('r', 'l'):
            part = 'body' if node == 'body' else node + side
            material = mat.replace('*', side)
            for piece in pieces:
                self.car.add(part, material, shifted(piece if side == 'r' else mirrored(piece), -self.pivots[part]))


belt = spline((FRONT, .934), (-1.74, 1.001), (-1.39, 1.033), (A, 1.047), (-.6, 1.059),
              (B, 1.092), (.91, 1.139), (C, 1.183), (1.7, 1.197), (REAR, 1.158))
shoulder = spline((FRONT, .958), (-1.55, .996), (-.975, .967), (-.48, .959), (.26, .960),
                  (.72, .974), (1.39, .998), (1.76, .993), (REAR, .965))
section = spline((.135, -.115), (.182, -.072), (.232, -.052), (.26, -.048), (.297, -.044),
                 (.334, -.039), (.388, -.027), (.56, -.005), (.74, .0), (.86, -.003),
                 (.928, .001), (.958, .0), (1., -.01), (1.09, -.049), (1.2, -.112))


def flank(z, y):
    waist = belt(z)
    h = y - ease(.68, 1.02, y) * (waist - 1.064)
    sculpt = ease(-1.005, -.67, z) * ease(.99, .66, z)
    undercut = (.35 + .045 * z)
    scoop = .019 * np.exp(-((y - undercut) / .046) ** 2) - .008 * np.exp(-((y - undercut - .125) / .12) ** 2)
    bulge = max_arch(z, y)
    x = shoulder(z) + section(h) + sculpt * scoop + bulge * (.012 + .027 * ease(.61, .22, y))
    x -= .0155 * (ease(-.84, -1.383, z) + ease(.72, 1.275, z)) * ease(1.11, .934, y)
    return xyz(x, y, z)


def max_arch(z, y):
    return sum(np.exp(-((np.hypot(z - axle, np.maximum(0, y - radius)) - ARCH) / .095) ** 2) for axle, radius in zip(AXLES, RADII))


def side(z, h):
    return flank(z, h + ease(.78, 1.1, h) * (belt(z) - 1.1))


def seam(i, h):
    if i == 0:
        return A + .018 * ease(.9, .45, h) - .009 * np.exp(-((h - .77) / .16) ** 2)
    if i == 1:
        return B - .037 * ease(.78, .28, h) + .015 * np.exp(-((h - .862) / .15) ** 2)
    return back_edge(h)


back_edge = spline((.13, .934), (.32, .94), (.408, .946), (.53, .967), (.645, 1.025),
                   (.733, 1.118), (.795, 1.234), (.852, 1.345), (.922, 1.403), (1.1, C))


def vertical(i, h):
    return side(seam(i, h), h)


def walls(m):
    heights = np.array([.146, .166, .184, .21, .235, SILL, .259, .29, .314, .34, .364,
                        .39, .418, .46, .52, .60, .687, .748, .78, .826, .86, .891, .91,
                        .93, .951, .967, .986, 1.012, 1.044, 1.068, 1.09, 1.1])
    if not m.fine:
        heights = np.unique(np.r_[heights[::2], SILL, 1.1, .34, .418, .94, .967])
    for i, node in enumerate(('door_f', 'door_r')):
        h = heights[heights >= SILL]
        u, y = np.meshgrid(m.line(0, 1, 21), h)
        z = mix(seam(i, y), seam(i + 1, y), u)
        m.add(node, 'paint', patch(side, z, y, (1, 0, 0)))
        m.add(node, 'gap', tube(vertical(i, h), .0038), tube(vertical(i + 1, h), .0038))
        bottom, top = side(z[0], y[0]), side(z[-1], y[-1])
        m.add(node, 'gap', tube(bottom, .0036, (1, 0, 0)))
        for edge, direction in [(vertical(i, h), (0, 0, -1)), (vertical(i + 1, h), (0, 0, 1)),
                                (bottom, (0, -1, 0)), (top, (0, 1, 0))]:
            lip = edge - [.021, 0, 0]
            inner = edge - [.118, 0, 0]
            m.add(node, 'paint', strip([edge, lip], direction))
            m.add(node, 'paint_inner', strip([lip, inner], direction))
            if m.fine:
                m.add(node, 'rubber', tube(edge - [.095, 0, 0], .005, (1, 0, 0), 6))
        jamb = vertical(i * 2, h)
        m.add('body', 'paint_inner', strip([jamb, jamb - [.184, 0, 0]], (0, 0, 1 - 2 * i)))
        m.add('body', 'rubber', tube(jamb - [.106, 0, 0], .012), tube(bottom - [.102, 0, 0], .012))
    u, y = np.meshgrid(m.line(0, 1, 27), heights[heights <= SILL])
    z = mix(seam(0, y), seam(2, y), u)
    m.add('body', 'plastic_grain', patch(side, z, y, (1, 0, 0)))
    bottom = side(z[-1], y[-1])
    m.add('body', 'paint_inner', strip([bottom, bottom - [.18, 0, 0], bottom - [.21, -.046, 0]], (0, 1, 0)))
    for i, (axle, centre) in enumerate(zip(AXLES, RADII)):
        h = np.unique(np.r_[heights[heights < centre], centre + np.sin(m.line(0, np.pi / 2, 20)) * ARCH])
        for sign in (-1, 1):
            u, y = np.meshgrid(m.line(0, 1, 10), h)
            arc = axle + sign * np.sqrt(np.maximum(0., ARCH ** 2 - np.maximum(0, y - centre) ** 2))
            bound = (FRONT if i == 0 else REAR) if (sign > 0) == i else seam(2 * i, y)
            z = mix(arc, bound, u)
            for mask, mat in [(h <= SILL, 'plastic_grain'), (h >= SILL, 'paint')]:
                m.add('body', mat, patch(side, z[mask], y[mask], (1, 0, 0)))
        y = np.unique(np.r_[centre + ARCH, heights[heights > centre + ARCH]])
        u, h = np.meshgrid(m.line(0, 1, 22), y)
        z = mix(FRONT, seam(0, h), u) if not i else mix(seam(2, h), REAR, u)
        m.add('body', 'paint', patch(side, z, h, (1, 0, 0)))
        t = m.line(-np.pi / 2, np.pi / 2, 52)

        def lip(radius):
            z = axle + radius * np.sin(t)
            h = centre + radius * np.cos(t)
            return side(np.r_[z[0], z[0], z, z[-1], z[-1]], np.r_[.146, SILL, h, SILL, .146])

        edge = lip(ARCH) + [.005, 0, 0]
        m.add('body', 'plastic_grain', strip([lip(ARCH + r) + [dx, 0, 0] for r, dx in
                                            [(.043, -.002), (.04, .004), (.031, .007), (0, .005), (-.003, .0)]], (1, 0, 0)))
        inner = edge.copy()
        inner[:, 0] = .62
        m.add('body', 'liner', strip([edge, inner], (0, -1, 0)), lid(inner, (1, 0, 0)))
    m.add('body', 'alloy_dark', drawn([(.897, .186, -1.075), (.903, .195, .953)], box_line(.055, .025, .009)))
    m.add('body', 'plastic_grain', drawn([(.751, .257, -1.021), (.751, .257, .968)], box_line(.114, .087, .016)))
    for z in (-.446, .55):
        m.add('body', 'satin', drawn([(.765, .302, z - .238), (.765, .302, z + .238)], box_line(.038, .006, .002)))
    m.car.add('body', 'liner', drawn([(0, .163, -2.056), (0, .163, 2.052)], box_line(1.29, .052, .017)),
              drawn([(0, .167, -1.105), (0, .167, 1.005)], box_line(1.76, .06, .02)))


profile = spline((COWL, 1.151), (-.894, 1.298), (-.595, 1.467), (-.331, 1.58),
                 (-.059, 1.648), (.259, 1.674), (.489, 1.676), (.823, 1.657), (1.14, 1.603),
                 (1.409, 1.538), (1.677, 1.446), (END, 1.365), (REAR, 1.232))
eaves = spline((COWL, 1.044), (-.95, 1.142), (-.623, 1.333), (-.321, 1.482),
               (-.075, 1.561), (.224, 1.597), (.475, 1.6), (.84, 1.58), (1.15, 1.523),
               (C, 1.447), (1.645, 1.355), (END, 1.235), (REAR, 1.158))
edge_x = spline((COWL, .904), (-.936, .868), (-.621, .799), (-.285, .74), (B, .704),
                (.778, .7), (C, .739), (END, .864), (REAR, .91))
sweep = spline((COWL, -.292), (-.85, -.233), (-.5, -.113), (-.215, -.041),
               (B, .0), (C, .0), (1.67, .089), (END, .242), (REAR, .376))


def rake(z):
    return .168 * ease(.62, C, z) * ease(1.9, C, z)


def roof(u, z):
    x = edge_x(z) * (1.052 * u - .052 * u ** 7)
    y = mix(profile(z), eaves(z), .36 * u ** 2 + .24 * u ** 5 + .4 * u ** 15)
    return xyz(x, y, z - rake(z) + sweep(z) * (1 - u ** 2))


def window(z, v):
    a = flank(z, belt(z))
    b = roof(1., z)
    return mix(a, b, v[..., None]) + xyz(v * (1 - v) * .055, 0, 0)


def greenhouse(m):
    def band(node, mat, a, b, lo, hi, n=14, k=6):
        m.add(node, mat, net(window, m.line(a, b, n), m.line(lo, hi, k), (1, 0, 0)))

    for node, start, end, bars, mat in [('door_f', A, B, [A, A + .035, -.858, -.835, B - .059, B], 'glass_clear'),
                                        ('door_r', B, C, [B, B + .055, 1.044, 1.069, C - .036, C], 'glass_tinted'),
                                        ('body', C, END, [C, C + .042, 1.79, END], 'glass_tinted')]:
        n = 28 if node != 'body' else 17
        band(node, 'frit', start, end, 0, .053, n, 2)
        rail = 'body' if node == 'door_f' else node
        band(rail, 'plastic_smooth', start, end, .917, .96, n, 2)
        band(rail, 'paint', start, end, .96, 1., n, 2)
        for j, (a, b) in enumerate(zip(bars, bars[1:])):
            finish = mat if j % 2 else ('paint' if a == 1.79 else 'frit')
            band(node, finish, a, b, .053, .917, max(2, round((b - a) * 28)))
        z = m.line(start, end, n)
        for k in (0., .938):
            p = window(z, np.full_like(z, k))
            m.add(node if k == 0 else rail, 'plastic_smooth', tube(p, .0085))
        if node != 'body':
            v = m.line(0, 1, 10)
            for q in (start, end):
                p = window(np.full_like(v, q), v)
                m.add(node, 'rubber', tube(p - [.009, 0, 0], .012))
            m.add(rail, 'rubber', tube(roof(1, z) - [.017, .011, 0], .019))
    band('body', 'paint', COWL, A, 0, 1, 5, 3)
    u = m.line(.15, .95, 14)
    p = window(1.784 - .098 * ((u - .61) / .55) ** 2, u) + [.005, 0, 0]
    m.add('body', 'plastic_smooth', tube(p, .015))
    m.add('body', 'paint', strip([p, window(np.full_like(u, 1.828), u) + [.004, 0, 0]], (1, 0, 0)))
    band('body', 'paint', END, REAR, 0, 1, 6, 3)
    for z, w in [(A, .04), (B, .09), (C, .04)]:
        h = m.line(.227, 1.1, 18)
        v = m.line(.01, 1, 12)
        p = np.vstack((vertical({A: 0, B: 1, C: 2}[z], h) - [.147, 0, 0],
                       window(np.full_like(v, z), v) - xyz(.043 + .103 * ease(1., -.36, v), .019, 0)))
        m.add('body', 'dash_hard', drawn(p, box_line(.058, w, .011), up=(0, 0, 1)))
        if z == B and m.fine:
            for k in (-1, 1):
                hook = [[.797, .802, z + k * .036], [.797, .802, z + k * .067], [.797, .775, z + k * .067], [.797, .775, z + k * .036]]
                m.add('body', 'steel', tube(hook, .005))
    for a, b, mat in [(COWL, -1.069, 'frit'), (-1.069, -.38, 'glass_clear'), (-.38, .107, 'glass_tinted'),
                      (.107, B, 'frit'), (C, C + .047, 'frit'), (C + .047, 1.842, 'glass_tinted'),
                      (1.842, END, 'frit')]:
        z = m.line(a, b, max(3, round(38 * (b - a))))
        for mat2, l, r, count in [(mat, 0, .901, 15), ('frit' if a < END else 'paint', .901, .937, 2), ('paint', .937, 1, 5)]:
            m.add('body', mat2, net(roof, m.line(l, r, count), z, (0, 1, 0)))
    z = m.line(B, C, 24)
    m.add('body', 'frit', net(roof, m.line(0, .133, 4), z, (0, 1, 0)))
    m.add('body', 'dash_soft', drawn(roof(.049, z) - [0, .047, 0], box_line(.119, .086, .022)))
    for at in (B, C):
        p = roof(m.line(0, 1, 26), at)
        m.add('body', 'dash_soft', drawn(p - [0, .039, .041 if at == B else -.041], box_line(.096, .073, .021)))
    for at, last, material in [(.133, .2, 'frit'), (.2, .845, 'glass_roof'), (.845, .904, 'frit'), (.904, 1, 'paint')]:
        for lo, hi, mat in [(B, B + .082, 'frit'), (B + .082, C - .095, material), (C - .095, C, 'frit')]:
            m.add('wing_r', mat, net(roof, m.line(at, last, max(3, round((last - at) * 22))), m.line(lo, hi, max(3, round((hi - lo) * 22))), (0, 1, 0)))
    for lo, hi in [(B, B + .08), (C - .096, C)]:
        p = roof(m.line(.14, .964, 22), (lo + hi) / 2)
        m.add('wing_r', 'dash_soft', drawn(p - [0, .057, 0], box_line(.089, .078, .022)))
        m.add('wing_r', 'rubber', tube(roof(m.line(.13, 1, 24), B if lo == B else C), .0055, (0, 1, 0)))
    for u, w in [(.162, .064), (.913, .1)]:
        p = roof(u, z)
        m.add('wing_r', 'dash_soft', drawn(p - [0, .054, 0], box_line(w, .076, .019)))
        m.add('wing_r', 'rubber', tube(roof(.135 if u < .5 else 1, z), .0055, (0, 1, 0)))
    for s in (B + .106, .688):
        for x, y, part, mount in [(.088, 1.627, 'wing_r', 'body'), (.704, 1.554, 'door_r', 'wing_r')]:
            m.add(mount, 'alloy_dark', shifted(turned([(0, -.048), (.017, -.048), (.017, .048), (0, .048)], 16), [x, y, s]))
            m.add(part, 'steel', shifted(turned([(.017, -.016), (.019, -.016), (.019, .016), (.017, .016)], 16), [x, y, s]))
    for s in (B + .066, C - .066):
        for u in (.149, .963):
            x, y, t = roof(u, s) - [0, .064, 0]
            m.add('wing_r', 'alloy_dark', drawn([(x, y, t - .044), (x, y, t + .044)], box_line(.054, .052, .021)))
    for a, b in [(COWL, B), (C, REAR)]:
        p = roof(.957, m.line(a, b, 39))
        m.add('body', 'dash_soft', drawn(p - [.017, .037, 0], box_line(.068, .075, .021)))
    z = m.line(C, REAR, 20)
    u, h = np.meshgrid(z, m.line(.37, 1.1, 12))
    inner = side(u, h) - [.143, .008, 0]
    inner[..., 0] -= .16 * ease(.96, .55, h)
    m.add('body', 'carpet', strip(inner, (-1, 0, 0)), strip([inner[-1], side(u[-1], h[-1])], (0, 1, 0)))


def build(path, fine):
    from plaid_x_trim import fittings, wheels, fascia, plates, plate_uv
    m = Model(fine)
    walls(m)
    greenhouse(m)
    fascia(m)
    fittings(m)
    wheels(m)
    plates(m)
    m.car.write(str(path), uv={'plate': plate_uv})


def main(folder):
    from plaid_x_cabin import cabin, studio
    folder.mkdir(exist_ok=True, parents=True)
    build(folder / 'mid.glb', False)
    build(folder / 'body.glb', True)
    temporary = folder / 'skin.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(temporary))
    cabin(folder / 'cabin.glb')
    with bpy.data.libraries.load(str(temporary)) as (src, dst):
        dst.objects = src.objects
    for obj in dst.objects:
        bpy.context.scene.collection.objects.link(obj)
    temporary.unlink()
    studio(folder)


if __name__ == '__main__':
    sys.modules['plaid_x'] = sys.modules[__name__]
    main(Path(sys.argv[sys.argv.index('--') + 1]).resolve())
