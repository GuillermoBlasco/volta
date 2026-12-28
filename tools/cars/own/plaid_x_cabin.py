import bpy
import numpy as np

from badges import WORD, letters
from body_make import Pile, box_line, drawn, grid, join, lid, placed, turned
from cabin_kit import soften, through
from plaid_x import SILL, ease, mix, roof, seam, shifted, side, spline, strip, tube, xyz
from plaid_x_studio import studio

HELM = (-.395, 1.013, -.391)
TILT = -.339
MAIN = ((0, 1.014, -.549), .364, .231, -.145)
REAR = ((0, .619, .352), .18, .105, -.422)
PANEL = ((-.395, 1.071, -.681), .299, .113, -.17)


def curve(points, n):
    return through(points, np.linspace(0, len(points) - 1, n))


def block(point, dims, radius, normal=(0, 0, 1), steps=3):
    w, h, d = dims
    r = min(radius, min(dims) * .46)
    q = box_line(w, h, radius, steps)
    end = box_line(w - 2 * r, h - 2 * r, max(.0001, radius - r), steps)
    layers = [xyz(a[:, 0], a[:, 1], z) for a, z in [(end, -.5 * d), (mix(end, q, .74), -.5 * d + r * .27),
              (q, -.5 * d + r), (q, .5 * d - r), (mix(end, q, .74), .5 * d - r * .27), (end, .5 * d)]]
    mesh = join(grid(layers, around=True, flip=True, sharp=67), lid(layers[0], (0, 0, -1)), lid(layers[-1], (0, 0, 1)))
    return placed(mesh, point, normal)


def cards(m):
    for i, node in enumerate(['door_f', 'door_r']):
        def line(h, depth, cut=.0, count=17):
            z = m.line(seam(i, h) + cut, seam(i + 1, h) - cut, count)
            return side(z, h) - [depth, 0, 0]

        for mat, heights in [('plastic_grain', [(SILL, .118), (.286, .133), (.356, .142), (.533, .151), (.612, .142), (.73, .119), (.824, .127)]),
                             ('headliner', [(.824, .127), (.838, .143), (.851, .146), (.949, .14), (.984, .138)]),
                             ('alloy_dark', [(.984, .138), (.999, .137), (1.01, .132)]),
                             ('leather', [(1.01, .132), (1.047, .132), (1.075, .13), (1.1, .118)])]:
            surface = [line(h, d) for h, d in heights]
            m.add(node, mat, strip(surface, (-1, 0, 0)))
            for k, s in [(0, -1), (-1, 1)]:
                ends = np.array([a[k] for a in surface])
                m.add(node, 'paint_inner', strip([ends, ends + [.05, 0, 0]], (0, 0, s)))
        m.add(node, 'satin', tube(line(.982, .139), .0025, n=5))
        a, b = (-.824, .054) if not i else (.289, .955)
        z = m.line(a, b, 13)
        lift = ease(a + .221, a, z)
        arm = xyz(.787 + .03 * lift + .022 * ease(b - .105, b, z), .666 + .142 * lift, z)
        m.add(node, 'leather', drawn(arm, box_line(.134, .073, .027, 3), size=.88 + .12 * np.sin(np.linspace(0, np.pi, len(z)))))
        m.add(node, 'plastic_smooth', drawn([(.76, .699, a + .217), (.76, .698, a + .361)], box_line(.028, .009, .004)))
        m.add(node, 'alloy_dark', drawn([(.817, .842, a - .019), (.751, .798, a + .046), (.744, .697, a + .205)], box_line(.049, .041, .014), up=(1, 0, 0)))
        if m.fine:
            m.add(node, 'fabric', tube(arm - [.058, -.028, 0], .0014, n=5))
            for t in range(1 if i else 3):
                m.add(node, 'satin', block((.754, .704, a + .234 + .034 * t), (.016, .006, .021), .002, steps=1))
            m.add(node, 'fabric', block((.795, .49, a + .036), (.185, .156, .019), .059, (-1, 0, 0)))
            m.add(node, 'plastic_grain', drawn([(.788, .39, a + .15), (.769, .405, a + .29), (.773, .412, b - .105)], box_line(.058, .123, .021)))
            m.add(node, 'gap', drawn([(.789, .47, a + .21), (.789, .477, b - .126)], box_line(.044, .014, .006)))
            at = side(seam(i + 1, .784), .784) - [.061, 0, -.006]
            m.add(node, 'rubber', block(at, (.059, .082, .009), .013, steps=2))
            m.add(node, 'gap', block(at + [0, 0, .005], (.043, .019, .008), .006, steps=2))
            for h in [-.028, .028]:
                m.add(node, 'satin', shifted(turned([(.004, -.003), (.004, .003), (0, .003)], 6), at + [0, h, .004]))
            light = side(seam(i + 1, .413) - .035, .413) - [.145, 0, 0]
            m.add(node, 'light_brake', block(light, (.022, .021, .049), .01))
            for h in [.409, .847]:
                hinge = side(seam(i, h), h) - [.079, 0, 0]
                m.add(node, 'alloy_dark', block(hinge, (.039, .056, .04), .008, steps=1))


def display(car, spec):
    centre, width, height, pitch = spec
    normal = np.array([0, -np.sin(pitch), np.cos(pitch)])
    car.add('cabin', 'satin', block(centre - normal * .009, (width + .016, height + .016, .011), .012, normal))
    car.add('cabin', 'frit', block(centre - normal * .004, (width + .014, height + .014, .008), .011, normal))
    q = box_line(width, height, .005, 5)
    car.add('cabin', 'screen', placed(lid(np.c_[q, np.zeros(len(q))], (0, 0, 1)), centre + normal * .0008, normal))


def cluster(car):
    centre, w, h, pitch = PANEL
    normal = np.array([0, -np.sin(pitch), np.cos(pitch)])
    car.add('cabin', 'frit', block(centre - normal * .012, (w + .032, h + .038, .026), .033, normal))
    for x, y, width, height in [(-.098, .007, .087, .096), (.001, .007, .102, .058),
                                  (.098, .007, .078, .094), (.001, -.045, .101, .006)]:
        q = box_line(width, height, min(.01, height / 3), 4) + (x, y)
        car.add('cabin', 'screen', placed(lid(np.c_[q, np.full(len(q), .002)], (0, 0, 1)), centre, normal))


def screen_uv(V):
    uv = np.zeros((len(V), 2))
    x, y, z = V.T
    for spec, mask in [(MAIN, (x > -.21) & (z < -.4)), (REAR, z > .18), (PANEL, x < -.21)]:
        centre, w, h, pitch = spec
        a = x - centre[0]
        b = (y - centre[1]) * np.cos(pitch) + (z - centre[2]) * np.sin(pitch)
        if spec == PANEL:
            for where, cx, cy, width, height, bounds in [
                    (a < -.052, -.098, .007, .087, .096, (1, 1, 301, 340)),
                    ((a >= -.052) & (a < .055) & (b > -.03), .001, .007, .102, .058, (1, 350, 301, 521)),
                    (a > .055, .098, .007, .078, .094, (421, 2, 905, 579)),
                    ((a >= -.052) & (a < .055) & (b < -.03), .001, -.045, .101, .006, (29, 547, 276, 563))]:
                l, t, r, d = bounds
                q = mask & where
                uv[q] = np.c_[mix(l, r, .5 + (a[q] - cx) / width), mix(t, d, .5 - (b[q] - cy) / height)]
        else:
            uv[mask] = np.c_[1024 * (.5 + a[mask] / w), 580 * (.5 - b[mask] / h)]
    for cx, cy, icon in controls():
        q = (np.abs(x - cx) < .008) & (np.abs(y - cy) < .008) & (z > -.06) & (z < .06)
        uv[q] = np.c_[647 + 50 * (icon % 8) + (x[q] - cx) * 3770, 607 + 50 * (icon // 8) - (y[q] - cy) * 3770]
    return np.c_[uv[:, 0] / 1024, 1 - uv[:, 1] / 768].astype('f')


def controls():
    for sign, ids in [(-1, [10, 11, 8, 9]), (1, [4, 5, 12, 15])]:
        for (x, y), i in zip([(.096, .048), (.096, .023), (.145, .048), (.145, .023)], ids):
            yield sign * x, y, i


def yoke(car):
    def add(mat, *pieces):
        car.add('helm', mat, *pieces)

    pts = np.array([[.175, .086, -.003], [.181, .063, 0], [.189, .012, .006], [.191, -.047, .007],
                    [.18, -.078, .002], [.151, -.094, 0], [.091, -.099, 0], [0, -.1, 0]])
    path = curve(np.vstack([pts, pts[-2::-1] * (-1, 1, 1)]), 95)
    radii = .885 + .15 * ease(.125, .183, abs(path[:, 0]))
    radii[[0, -1]] = .62
    add('leather', drawn(path, box_line(.038, .037, .017, 5), (0, 0, 1), size=radii, sharp=65))
    add('fabric', tube(path[3:-3] + [0, 0, .0167], .001, (0, 0, 1)))
    frame = soften([(-.073, .055), (-.063, .068), (.063, .068), (.073, .055), (.038, -.084), (.029, -.091), (-.029, -.091), (-.038, -.084)], .014, 4)
    add('plastic_grain', drawn([(0, 0, -.034), (0, 0, .004)], frame[::-1]))
    add('satin', tube(np.c_[frame, np.full(len(frame), .006)], .0022, (0, 0, 1), closed=True))
    for sign in (-1, 1):
        wing = soften([(.043, -.006), (.148, .002), (.183, .0), (.184, .052), (.155, .065), (.055, .074)], .01, 4)
        add('plastic_smooth', drawn([(0, 0, -.027), (0, 0, .01)], wing[::sign] * (sign, 1)))
        add('satin', tube(curve([(sign * .035, -.085, .007), (sign * .05, -.036, .009), (sign * .075, .001, .011),
                                 (sign * .132, .002, .011), (sign * .174, .007, .011)], 28), .0024, (0, 0, 1)))
        x = sign * .12
        add('gap', block((x, .034, .011), (.024, .031, .005), .009))
        add('satin', placed(turned([(.001, -.009), (.009, -.009), (.009, .009), (.001, .009)], 22), (x, .034, .012), (1, 0, 0)))
        for offset in np.arange(-.007, .009, .003):
            add('gap', tube([(x + offset, .029, .019), (x + offset, .034, .021), (x + offset, .039, .019)], .00054, n=4))
    for x, y, i in controls():
        p = box_line(.012, .012)
        add('screen', lid(np.c_[p + (x, y), np.full(len(p), .0107)], (0, 0, 1)))
    outline = soften([(-.074, .063), (-.058, .076), (.061, .076), (.077, .059), (.052, -.03), (.031, -.05), (-.032, -.05), (-.057, -.03)], .023, 7)
    layers = [xyz(outline[:, 0] * scale, outline[:, 1] * scale, z) for scale, z in [(.92, -.008), (1., .009), (.988, .018), (.935, .024), (.79, .027), (.55, .029), (.16, .03)]]
    add('leather', strip(layers, (0, 0, 1), around=True), lid(layers[-1], (0, 0, 1)))
    add('satin', letters(WORD, .0057, .015, lambda x, y: xyz(x, .033 + y, .0302 - 1.55 * x ** 2)))
    add('dash_hard', placed(turned([(.046, -.131), (.054, -.082), (.064, -.048), (.06, -.021), (0, -.015)], 36), (0, 0, 0), (0, 0, 1)))


def dash(car):
    def add(mat, *pieces):
        car.add('cabin', mat, *pieces)

    x = np.unique(np.r_[np.linspace(-.868, .868, 52), np.linspace(-.67, -.12, 48)])
    bump = .101 * ease(.262, .132, abs(x + .395))
    bow = .084 * (x / .88) ** 2
    notch = .04 * ease(.167, .27, abs(x))
    for mat, profile, normal in [
        ('dash_soft', [(1.011, -1.353, 0), (1.052, -1.213, 0), (1.066, -.955, .65), (1.058, -.823, 1), (1.056, -.754, 1), (1.05, -.74, 1), (1.034, -.734, 1)], (0, 1, 0)),
        ('gap', [(1.034, -.734, 1), (1.025, -.762, 1), (.989, -.76, 0), (.982, -.717, 0)], (0, 0, 1)),
        ('alloy_dark', [(.982, -.717, 0), (.977, -.698, 0), (.963, -.685, 0), (.953, -.687, 0)], (0, 0, 1)),
        ('satin', [(.953, -.687, 0), (.95, -.686, 0)], (0, 0, 1)),
        ('headliner', [(.95, -.686, 0), (.936, -.686, 0), (.827 + notch, -.704, 0), (.811 + notch, -.728, 0)], (0, 0, 1)),
        ('dash_hard', [(.811 + notch, -.728, 0), (.74, -.78, 0), (.598, -.762, 0), (.555, -.816, 0), (.511, -1.059, 0), (.296, -1.11, 0)], (0, 0, 1))]:
        p = [xyz(x, y + t * bump - .028 * (x / .86) ** 4, z + bow * (2 if z < -1.23 else 1)) for y, z, t in profile]
        add(mat, strip(p, normal))
        if mat == 'alloy_dark':
            for off in np.linspace(.002, .019, 6):
                add('plastic_smooth', tube(p[2] + [0, off, -.73 * off], .0009, (0, 1, 0), 4))
    for r in range(21):
        x = -.811 + .08 * r
        add('plastic_smooth', block((x, 1.007, -.747 + .084 * (x / .88) ** 2), (.004, .036, .017), .001, steps=1))
    add('dash_hard', block((-.395, .934, -.612), (.146, .121, .318), .048, (0, .332, .943)))
    add('gap', block((0, .977, -.634), (.178, .104, .146), .028))
    for x, w, h in [(-.498, .105, .062), (-.326, .052, .117)]:
        add('steel', block((x, .422, -.88), (w, h, .023), .009, (0, .49, .871)))
        for u in np.arange(-w * .41, w * .46, .015):
            add('rubber', block((x + u, .429, -.869), (.008, h * .79, .004), .002, (0, .49, .871), 1))
    add('plastic_smooth', drawn([(0, 1.393, -.714), (0, 1.354, -.674)], box_line(.029, .037, .009)))
    p = roof(0., np.linspace(-.694, -.424, 14))
    add('dash_hard', drawn(p - [0, .039, 0], box_line(.142, .069, .026), size=np.linspace(.78, 1., len(p))))
    eye = (-.171, .013, .985)
    add('mirror', block((0, 1.356, -.65), (.237, .069, .037), .023, eye))
    q = box_line(.226, .061, .017, 5)
    add('mirror_glass_in', placed(lid(np.c_[q, np.zeros(len(q))], (0, 0, 1)), (-.003, 1.356, -.63), eye))
    display(car, MAIN)
    cluster(car)


def console(car):
    def add(mat, *pieces):
        car.add('cabin', mat, *pieces)

    top = spline((-.767, .796), (-.627, .786), (-.5, .662), (-.454, .639), (-.234, .638), (-.116, .689), (.012, .716), (.257, .723), (.308, .712), (.37, .474))
    z = np.linspace(-.756, .35, 40)
    w = .136 + .023 * ease(-.426, -.723, z)
    h = top(z)
    for sign in (-1, 1):
        surfaces = [xyz(sign * w * scale, y, z) for scale, y in [(.9, .287), (1, .444), (1, h - .025), (.96, h - .004), (.91, h)]]
        add('plastic_grain', strip(surfaces, (sign, 0, 0)))
        add('satin', tube(surfaces[-1], .003, (1, 0, 0)))
        add('rubber', block((.063 * sign, .731, -.543), (.097, .162, .017), .011, (0, .732, .682)))
    add('alloy_dark', strip([xyz(w * sign * .921, h, z) for sign in (-1, 1)], (0, 1, 0)))
    add('satin', tube([(-.108, .646, -.291), (.108, .646, -.291)], .004, (0, 1, 0)))
    add('leather', block((0, .7, .092), (.269, .097, .43), .046))
    add('headliner', block((0, .742, .092), (.263, .056, .422), .026))
    add('dash_hard', block((0, .496, .308), (.264, .348, .109), .049, (0, .21, 1)))
    display(car, REAR)
    for i in range(4):
        add('gap', block((0, .476 + i * .013, .367 - i * .0035), (.188, .008, .016), .003, steps=1))
    for x in [-.032, .032]:
        add('satin', block((x, .432, .382), (.02, .009, .005), .004, steps=2))
    add('carpet', drawn([(0, .261, -1.095), (0, .261, .961), (0, .284, 1.713)], box_line(1.532, .071, .027)),
        drawn([(0, .479, 1.57), (0, .535, 2.237)], box_line(1.315, .136, .043)),
        drawn([(0, .794, 2.198), (0, .794, 2.251)], box_line(1.231, .445, .065)))
    for sign in (-1, 1):
        p = curve([(.687, 1.372, .195), (.704, 1.272, .202), (.721, 1.136, .191),
                   (.736, .963, .164), (.713, .675, .112), (.686, .34, .064)], 21) * (sign, 1, 1)
        add('fabric', drawn(p, box_line(.006, .045, .002), (0, 0, 1)))
        add('alloy_dark', block(p[4], (.017, .068, .059), .008, steps=2))
        add('steel', block(p[12] - [sign * .009, 0, 0], (.011, .048, .036), .004, steps=2))
    for x in [-.396, .396]:
        for z in [-.635, .37]:
            add('rubber', block((x, .301, z), (.517, .018, .407), .008, steps=1))
            for a in np.linspace(-.20, .20, 7):
                add('carpet', tube([(x + a, .31, z - .17), (x + a, .31, z + .17)], .002))


def seat(car, row):
    x0, y0, z0, size = [(.395, .596, -.213, 1.), (.398, .62, .669, .979), (.286, .61, 1.401, .814)][row]

    def add(mat, *pieces):
        car.both('cabin', mat, *pieces)

    def point(dx, h, z):
        return xyz(x0 + size * dx, y0 + size * h, z0 + size * z)

    for back in [False, True]:
        if back:
            stations = [(-.041, .217, .235, .62), (.013, .185, .24, .81), (.126, .165, .265, 1), (.232, .163, .267, 1.06),
                        (.38, .172, .246, .88), (.527, .185, .225, .5), (.586, .196, .204, .25), (.611, .22, .176, .08), (.619, .244, .149, .01)]
        else:
            stations = [(-.313, -.116, .239, .13), (-.337, -.071, .25, .13), (-.331, -.034, .256, .2),
                        (-.303, .003, .26, .32), (-.247, .021, .264, .62), (-.131, .016, .27, .99), (.014, 0, .271, 1.),
                        (.117, -.004, .261, .99), (.22, -.016, .229, .86)]
        s, c, w, strength = curve(stations, 32 if back else 23).T[..., None]
        u, y = np.meshgrid(np.array([-1., -.987, -.959, -.91, -.856, -.799, -.753, -.698, -.663, -.64, -.628, -.609, -.572, -.52, -.42, -.28, -.14, 0, .14, .28, .42, .52, .572, .609, .628, .64, .663, .698, .753, .799, .856, .91, .959, .987, 1.]), s.ravel())
        shape = (.009 * u ** 2 + strength * (.064 if back else .047) * np.exp(-((abs(u) - .81) / .142) ** 2)
                 - .007 * np.exp(-((abs(u) - .628) / .017) ** 2) - ease(.885, 1, abs(u)) * .077)
        if back:
            shape -= .006 * np.exp(-((s - .439 - .094 * u ** 2) / .01) ** 2) * ease(.68, .47, abs(u))
            shape -= .006 * np.exp(-((s - .263) / .013) ** 2) * ease(.68, .49, abs(u))
        else:
            shape -= .004 * np.exp(-((s + .156) / .014) ** 2) * ease(.68, .49, abs(u))
        p = point(w * u, s, c + s * .232 - shape) if back else point(w * u, c + shape, s)
        normal = (0, 0, -1) if back else (0, 1, 0)
        add('headliner', strip(p, normal, sharp=70))
        for i in (10, -11):
            add('fabric', tube(p[2:-2, i], .0019, (1, 0, 0), 4))
        rev = point(w * u * .896, s, .302 + s * .199 + .014 * (1 - u ** 4)) if back else point(w * u * .944, -.149, s)
        add('plastic_smooth', strip(rev, tuple(-a for a in normal)))
        for j, k in [(0, -1), (-1, 1)]:
            add('plastic_grain', strip([p[:, j], rev[:, j]], (k, 0, 0)))
            add('headliner', strip([p[j], rev[j]], (0, k, 0) if back else (0, 0, k)))
        if back:
            cross = curve([(-.153, .255, .351), (0., .227, .365), (.153, .255, .351)], 21)
            add('leather', tube(point(*cross.T), .004, (0, 1, 0)))
    head = curve([(.414, .04, .274, .006), (.503, .076, .299, .031), (.561, .104, .313, .04), (.621, .131, .329, .053), (.712, .135, .357, .068),
                  (.785, .123, .377, .062), (.816, .092, .388, .043), (.824, .012, .392, .01)], 19)
    a = np.linspace(0, 2 * np.pi, 33)[:-1]
    sin, cos = (np.sign(t) * abs(t) ** .65 for t in [np.sin(a), np.cos(a)])
    shell = np.array([point(width * cos, h, z + depth * sin) for h, width, z, depth in head])
    add('headliner', strip(np.concatenate([shell[:, 16:], shell[:, :1]], axis=1), (0, 0, -1)),
        lid(shell[-1], (0, 1, 0)))
    add('plastic_smooth', strip(shell[:, :17], (0, 0, 1)))
    add('fabric', tube(shell[:, 0], .0018), tube(shell[:, 16], .0018))
    add('plastic_grain', block(point(0, -.161, -.006), (.518 * size, .078, .49 * size), .031, steps=2))
    if row < 2:
        for dx in [-.153, .153]:
            add('steel', block((x0 + dx, .318, z0), (.032, .027, .659), .009, steps=1))
        if row == 1:
            stem = curve([(0, .303, .58), (0, .357, .596), (0, .414, .719), (0, .461, .754)], 12) + [x0, 0, 0]
            add('satin', drawn(stem, box_line(.25, .074, .027), (0, 0, 1)))
        else:
            add('plastic_smooth', block(point(0, -.238, -.003), (.457, .125, .427), .039, steps=2))
        add('satin', block(point(.261, -.154, -.107), (.012, .019, .068), .005, steps=1))
    add('rubber', block(point(-.275, .014, .149), (.033, .071, .056), .012))
    add('caliper_red', block(point(-.275, .05, .149), (.022, .007, .043), .003))
    if row:
        p = [point(.177, .568, .347), point(.197, .57, .278), point(.252, .377, .192), point(.281, -.037, .109)]
        add('fabric', drawn(p, box_line(.003, .04), (1, 0, 0)))


def far(car):
    car.add('cabin_far', 'dash_soft', block((0, .866, -.915), (1.657, .317, .518), .096, steps=1))
    car.add('cabin_far', 'carpet', block((0, .268, .415), (1.48, .083, 2.891), .03, steps=1))
    for x, z, h in [(.395, .094, 1.), (.398, .963, .982), (.286, 1.676, .811)]:
        car.both('cabin_far', 'headliner', block((x, .873, z), (.466 * h, .602 * h, .138), .058, (0, -.248, 1), 1),
                 block((x, .937 + .35 * h, z + .076), (.253 * h, .204 * h, .114), .046, (0, -.248, 1), 1),
                 block((x, .529, z - .326), (.49 * h, .127, .481), .051, steps=1))


def cabin(path):
    car = Pile()
    car.node('cabin')
    car.node('helm', HELM)
    car.node('cabin_far')
    yoke(car)
    dash(car)
    console(car)
    for i in range(3):
        seat(car, i)
    far(car)
    car.write(str(path), uv={'screen': screen_uv})
    bpy.data.objects['helm'].rotation_euler[0] = TILT
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True, export_animations=False, export_materials='EXPORT', export_tangents=False)
    for obj in list(bpy.data.objects['cabin_far'].children) + [bpy.data.objects['cabin_far']]:
        bpy.data.objects.remove(obj, do_unlink=True)
