"""One-shoulder silk crêpe and court shoes for a standing portrait. Dimensions in millimetres."""

import os
from pathlib import Path

import bpy
import numpy as np
from numpy import cos, pi, sin

from outfit import Tailor, bell, ease, fold, material, section, unit, xyz


BODY = Path(os.environ.get('GNM_BODY', Path(__file__).resolve().parents[3] / 'work/gnm/gnm_body.npz'))


def placement(points, width):
    x, y, z = np.moveaxis(points, -1, 0)
    hip = ease((1430 - z) / 420) * ease((z - 280) / 510)
    x = x * (1 + (width - 1) * ease((1570 - z) / 115)) + 15 * hip
    z = z + x * (.046 * hip - .027 * ease((z - 1190) / 280) * ease((abs(x) - 53) / 120))
    return xyz(x, y, z) * .001


def frame(direction):
    down = unit(direction)
    outward = unit(np.cross([0, -1, 0], down))
    return np.stack((outward, np.cross(down, outward), down), axis=1)


def arm(points, joints, side):
    shoulder, elbow, wrist, middle, index, pinky = joints
    top = np.array([166, 15, 1463])
    joint = np.array([213, 30, 1181] if side < 0 else [208, 12, 1188])
    end = np.array([224, -41, 923] if side < 0 else [207, -99, 937])

    def segment(start, stop, a, b, scale):
        length = np.linalg.norm(b - a) / np.linalg.norm(stop - start)
        local = (points - start) @ frame(stop - start)
        return a + local * [scale, scale, length] @ frame(b - a).T

    upper = segment(shoulder, elbow, top, joint, .77)
    lower = segment(elbow, wrist, joint, end, .81)
    down = unit(middle - wrist)
    outside = unit(np.cross(index - pinky, down))
    d, f, t = ((points - wrist) @ np.stack((outside, np.cross(down, outside), down), axis=1)).T
    thumb = ease((f - 18) / 20) * ease((-d - 4) / 20) * ease((t - 17) / 32)
    reach = np.maximum(0, t - 27) * thumb
    f = f - reach * .44
    t = t + reach * .28
    d = d + reach * .18
    dorsal = ease((d + 6) / 12)
    for line, at in ((21, 93), (0, 91), (-21, 84), (-38, 73)):
        d += dorsal * (1.9 * bell((f - line * (.52 + t / 180)) / 5) * bell((t - 49) / 31)
                       + 2.7 * bell((f - line) / 7) * bell((t - at) / 8)
                       + 1.4 * bell((f - line + 4) / 5) * bell((t - at - 39) / 6))
    radius = 105 + .55 * np.clip(f, -45, 50)
    bend = np.maximum(0, t - 82) / radius * (1 - thumb)
    t = t - radius * bend + (radius + d) * sin(bend)
    d = (radius + d) * cos(bend) - radius
    turn = .32 if side < 0 else .47
    palm = xyz(.79 * d * cos(turn) - .8 * f * sin(turn), .79 * d * sin(turn) + .8 * f * cos(turn), .92 * t)
    hand = end + palm @ frame([.036, -.17 if side < 0 else -.24, -1]).T
    return upper, lower, hand


def upper_body(model):
    points = model['template_vertex_positions'][:, [0, 2, 1]] * [1000, -1000, 1000]
    names = list(model['joint_names'])
    joints = dict(zip(names, model['template_joint_positions'][:, [0, 2, 1]] * [1000, -1000, 1000]))
    weights = model['skinning_weights']
    x, y, z = points.T
    torso = xyz(x * .855, y * .846 + 9, z + 97)
    waist = ease((1415 - torso[:, 2]) / 72)
    torso[:, 0] *= 1 - .24 * waist
    torso[:, 1] *= 1 - .18 * waist
    posed = torso.copy()
    keep = (z > 1220) & (z < 1490)
    for side, prefix in [(-1, 'right_'), (1, 'left_')]:
        mirror = [side, 1, 1]
        pivots = [joints[prefix + key] * mirror for key in ('arm', 'elbow', 'hand', 'hand_middle_1', 'hand_index_1', 'hand_pinky_1')]
        start = names.index(prefix + 'arm')
        hand = weights[start + 2:start + 23].sum(0)
        influence = [weights[start], weights[start + 1], hand]
        keep |= sum(influence) > .3
        for limb, weight in zip(arm(points * mirror, pivots, side), influence):
            posed += (limb * mirror - torso) * weight[:, None]
    head = model['vertex_groups'][list(model['vertex_group_names']).index('head')] > .5
    faces = model['quads']
    return posed, faces[keep[faces].all(1) & ~head[faces].all(1)], head


def boundary(quads, points):
    pairs = np.stack((quads, np.roll(quads, -1, axis=1)), axis=-1).reshape(-1, 2)
    edges, counts = np.unique(np.sort(pairs, axis=1), return_counts=True, axis=0)
    return np.unique(edges[(counts == 1) & (points[edges, 2] < 1.59).all(1)])


def collar(vertices, quads, width):
    """Weld the GNM Body shoulders and arms to the fitted neck. Keep all original face and vertex indices."""
    with np.load(BODY) as model:
        body, panels, head = upper_body(model)
    body = placement(body, width)
    neck = boundary(quads, vertices)
    rim = np.unique(panels[head[panels]])

    def ordered(points, ids):
        x, y, _ = points[ids].T
        return ids[np.argsort(np.arctan2(x, .009 - y))]

    neck, rim = ordered(vertices, neck), ordered(body, rim)
    rim = min((np.roll(rim, n) for n in range(-4, 5)), key=lambda r: np.sum((body[r] - vertices[neck]) ** 2))
    used = np.unique(panels[~head[panels]])
    remap = np.empty(len(body), int)
    remap[rim] = neck
    remap[used] = len(vertices) + np.arange(len(used))
    joined = np.vstack((quads, remap[panels]))
    points = np.vstack((vertices, body[used]))
    points[neck] = (points[neck] + body[rim]) / 2
    active = np.isin(joined, neck).any(1)
    for _ in range(4):
        active = np.isin(joined, joined[active]).any(1)
    rings = joined[active]
    ids, index = np.unique(rings.ravel(), return_inverse=True)
    degree = np.bincount(index)
    blend = .62 * (degree >= 3) * ease((1.59 - points[ids, 2]) / .035)
    for _ in range(12):
        neighbours = points[np.roll(rings, 1, 1).ravel()]
        mean = np.stack([np.bincount(index, axis) / degree for axis in neighbours.T], axis=1)
        points[ids] += blend[:, None] * (mean - points[ids])
    x, y, z = points.T * 1000
    collarbone = 1484 + 29 * np.tanh(abs(x) / 78) - 7 * bell((abs(x) - 124) / 25)
    ridge = (4.8 * bell((z - collarbone) / 8) - 2.6 * bell((z - collarbone - 15) / 11)) * bell((abs(x) - 68) / 67)
    tendon = 3.2 * bell((abs(x) - 13 - .35 * (z - 1495)) / 8) * bell((z - 1540) / 46)
    points[:, 1] -= .001 * (ridge + tendon) * ease(-y / 30) * ease((1590 - z) / 20)
    points[:, 0] *= 1 - .064 * bell((z - 1569) / 48) * ease((1590 - z) / 25)
    points[:, 1] -= .009 * ease((y - 48) / 30) * bell((z - 1515) / 30) * bell(x / 88) * ease((1590 - z) / 25)
    return points, joined


class Atelier(Tailor):
    def __init__(self, width, skin):
        self.width = width
        self.skin = skin
        self.objects = []
        self.silk = material('Ink silk crêpe', (.004, .0043, .0069), .57, 1620, .044)
        self.satin = material('Silk grosgrain', (.0035, .0036, .0059), .46, 1350, .052)
        self.suede = material('Black kid suede', (.008, .006, .007), .6, 1240, .056)
        self.sole = material('Polished leather', (.008, .006, .005), .31, 890)

    def mesh(self, name, points, faces, mat, thickness=0):
        data = bpy.data.meshes.new(name)
        data.from_pydata(placement(points.reshape(-1, 3), self.width).tolist(), [], faces.tolist(), shade_flat=False)
        data.materials.append(mat)
        obj = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(obj)
        if thickness:
            edge = obj.modifiers.new('Turned silk', 'SOLIDIFY')
            edge.thickness = .001 * thickness
            bevel = obj.modifiers.new('Rolled edge', 'BEVEL')
            bevel.width, bevel.segments = .00036 * thickness, 3
            bevel.angle_limit = .96
        self.objects.append(obj)
        return obj


silhouette = section([
    (446, 186, 128, -1), (577, 181, 121, 3), (753, 177, 115, 10), (893, 174, 123, 10),
    (950, 172, 125, 6), (1010, 165, 115, 1), (1098, 142, 96, -8), (1158, 123, 90, -11),
    (1192, 124, 91, -11), (1250, 136, 99, -13), (1292, 147, 110, -19), (1345, 151, 118, -22),
    (1384, 150, 114, -15), (1400, 150, 111, -12)])


def gown(a, z, offset=0):
    radius, depth, center = silhouette(z)
    s, c = sin(a), cos(a)
    x = radius * s
    front = ease((c + .04) / .42)
    tension = ease((z - 1210) / 140)
    fullness = 1 + .38 * s ** 2 * tension
    drape = (2.6 * sin(7 * a + z / 218) + 2.7 * cos(10 * a - z / 420) + 1.6 * sin(15 * a + z / 141)) * ease((940 - z) / 400)
    drape += 5.2 * fold((s - .34 + .00019 * (z - 670)) / .22) * bell((z - 578) / 197) * front
    drape += 2.5 * fold((z - 985 - x * .26 + 15 * c) / 21) * bell((s - .69) / .46)
    drape += 1.8 * fold((z - 1031 - x * .2 - 25 * c) / 12) * bell((s + .64) / .41)
    drape += 1.3 * fold((z - 1082 + 23 * s + 25 * c) / 11) * bell((s - .57) / .49)
    drape += 3.3 * fold((z - 1222 - x * .27 + 23 * c) / 13) * bell((s - .46) / .62)
    drape += 2.6 * fold((z - 1246 - x * .34 + 20 * c) / 15) * bell((s + .46) / .65)
    drape += 2.7 * fold((z - 1268 + x * .37 - 23 * c) / 17) * bell((s - .63) / .47)
    drape += 2.2 * fold((z - 1308 + x * .21 + 19 * c) / 15) * bell((s + .72) / .49)
    drape += (2.2 * sin(15 * a - z / 49) + 1.2 * sin(27 * a + z / 28)) * tension * front
    drape += 3.1 * fold((z - 1274 + x * .49 + 22 * c) / 17) * bell((s - .66) / .4)
    drape += 2.7 * fold((z - 1229 - x * .51 + 14 * c) / 12) * bell((s + .45) / .54)
    drape -= 2.7 * bell(s / .24) * tension * front
    drape += offset
    return xyz(x + s * drape, center - c * (depth * fullness + drape), z)


def skirt(cut):
    a = np.linspace(-pi, pi, 240, endpoint=False)
    hem = 458 + 3 * sin(3 * a) + 1.4 * cos(7 * a)
    z = np.linspace(hem, 1180, 204)
    cut.panel('Bias cut silk', gown(a, z), cut.silk, wrap=True, thickness=1.5)
    cut.cord('Blind hem', gown(a, hem + 4, .11), .46, cut.silk)
    for angle in (-pi / 2, pi / 2, pi):
        cut.cord('Pressed seam', gown(angle, np.linspace(462, 1160, 160), .08), .64, cut.silk)
    band = np.linspace(1158, 1186, 18)[:, None] + 3 * sin(a + .6)
    cut.panel('Waist stay', gown(a, band, 2.3), cut.satin, wrap=True, thickness=1.9)


def bodice(cut):
    for front in (True, False):
        sign = -1 if front else 1
        for narrow in (False, True):
            u = np.linspace(0, 1, 105 if not narrow else 63)
            start = .19 if front else .35
            a = start + u * (pi / 2 - start) if narrow else -pi / 2 + u * (start + pi / 2)
            lower = gown(a if front else pi - a, np.linspace(1167, 1382, 65)[:, None])
            edge = lower[-1]
            t = np.linspace(0, 1, 94)[:, None]
            target = 112 + 26 * u if narrow else 65 + 30 * u
            if not front:
                target = 98 + 40 * u if narrow else 65 + 33 * u
            gather = t + .13 * t * (1 - t) * (1 if narrow else -1)
            x = edge[:, 0] * (1 - gather) + target * gather
            z = 1382 + 149 * t + 5 * t * (1 - t) * sin(6 * u)
            side = (u if narrow else 1 - u) ** 4
            base = -129 if front else 99
            start_y = (edge[:, 1] - base) * (1 - ease(t / .24))
            depth = 129 - 82 * t - 21 * t ** 3 if front else 102 + 7 * t - 34 * t ** 3
            if front:
                depth = depth + 18 * ease((t - .36) / .48) * ease((108 - x) / 51)
                depth -= 13 * ease((x - 76) / 59) * sin(pi * t)
                depth -= 9 * ease((x - 90) / 56) * ease(t / .23) * ease((1 - t) / .64)
            drape = 2.8 * sin(16 * u + 2.1 * t) + 1.3 * sin(32 * u - 1.7 * t)
            drape += 4.7 * fold((u - .61 + .15 * t) / .08) + 3.6 * fold((u - .22 - .17 * t) / .093)
            drape *= ease(t * 3.5) * (1 - .42 * t)
            y = sign * (depth + drape - 6 * side * sin(pi * t)) + start_y
            inset = ease(t / .07) ** .42
            limit = (116 - 73 * t + 6 * t ** 2 - 36 * (x / 142) ** 4 if front else 103 - 23 * t ** 3 - 25 * (x / 144) ** 4)
            y = sign * np.maximum(sign * y, sign * edge[:, 1] * (1 - inset) + (limit + drape * .35) * inset)
            if not front:
                finish = ease((t - .69) / .31)
                y += (77 - 11 * (x - 65) / 73 - y) * finish
                z -= 13 * finish
            upper = xyz(x, y, z)
            panel = np.concatenate((lower[:-1], upper))
            for _ in range(19):
                panel[1:-1] = (panel[:-2] + 2 * panel[1:-1] + panel[2:]) * .25
            cut.panel('Gathered shoulder' if narrow else 'Cross grain drape', panel, cut.silk, reverse=not front, thickness=1.6)
            cut.cord('Rolled selvedge', panel[64:, 0], .82, cut.silk)
    u = np.linspace(0, 1, 86)
    v = np.linspace(0, 1.13, 96)[:, None]
    bridge = section([
        (0, 65, -46, 1524, -26, 1522), (.14, 72, -28, 1539, -17, 1529),
        (.27, 77, -10, 1553, -5, 1535), (.45, 80, 14, 1569, 15, 1540),
        (.57, 81, 31, 1570, 29, 1539), (.72, 78, 51, 1560, 48, 1530),
        (.86, 70, 67, 1544, 61, 1523), (1, 65, 78, 1520, 67, 1514),
        (1.13, 61, 81, 1506, 74, 1502)])
    start, inner_y, inner_z, outer_y, outer_z = bridge(v)
    x = start + (138 - start) * u
    y = inner_y + u * (outer_y - inner_y)
    z = outer_z + (inner_z - outer_z) * (1 - u) ** 2
    z += (3 + 2.8 * ease((u - .42) / .32)) * ease((v - .13) / .2) * ease((1 - v) / .27)
    folds = 1.72 * sin(28 * u + 3 * v) + .98 * sin(43 * u - 5 * v)
    arch = xyz(x, y - folds * cos(pi * v), z + folds * sin(pi * v))
    cut.panel('Shoulder bridge', arch, cut.silk, thickness=2)
    cut.cord('Rolled selvedge', arch[:, -1], 1.16, cut.silk)
    a = np.linspace(0, 2 * pi, 96, endpoint=False)
    t = np.linspace(-1, 1, 100)[:, None]
    radius = 8 + 10 * (1 - t ** 2) + 2.5 * sin(12 * t - a) + .84 * sin(27 * t + 2 * a)
    x = 102 + 38 * t + 3 * sin(a)
    y = -31 + radius * cos(a) + 12 * t
    z = 1531 + radius * sin(a) - 5 * t - 7 * t ** 2
    cut.panel('Twisted silk knot', xyz(x, y, z), cut.silk, wrap=True, thickness=2)


leg = section([
    (23, 18, 19, -112), (39, 31, 31, -95), (58, 31, 42, -71), (80, 29, 55, -47),
    (100, 28, 62, -24), (122, 27, 49, -10), (151, 26, 34, -1), (184, 23, 31, 3),
    (230, 25, 34, 6), (281, 31, 39, 7), (344, 44, 49, 5), (389, 49, 52, 1),
    (433, 46, 48, -9), (486, 43, 47, -17), (555, 49, 51, -21), (612, 54, 54, -22)])


last = section([
    (-211, .3, 10, 14), (-199, 10, 6, 24), (-177, 24, 2, 34), (-153, 35, .3, 43),
    (-121, 41, 0, 51), (-92, 40, 4, 56), (-60, 34, 25, 59), (-19, 30, 66, 94),
    (3, 33, 79, 120), (28, 30, 80, 138), (42, 19, 81, 140), (49, .25, 85, 138)])


def shoes(cut, side):
    def foot(x, y, z):
        angle = .28 if side < 0 else .13
        ankle = 103 if side < 0 else 71
        shift = (-35 if side < 0 else 6) * ease((z - 150) / 400)
        back = (14 if side < 0 else -66) + (66 if side > 0 else -17) * ease((z - 150) / 390)
        return xyz(side * (ankle - y * sin(angle) + shift) + x * cos(angle), back + y * cos(angle) + side * x * sin(angle), z)

    z = np.linspace(23, 552, 140)[:, None]
    a = np.linspace(0, 2 * pi, 80, endpoint=False)
    width, depth, center = leg(z)
    s, c = side * sin(a), cos(a)
    width = width + 3.6 * bell((z - 147 + 7 * s) / 12) * s ** 4
    width += 2.4 * bell((z - 375 + 21 * s) / 43) * s ** 2
    depth = depth + 1.6 * bell((s - .07) / .16) * bell((z - 298) / 121) * c
    depth += 2.5 * bell((z - 255) / 94) * bell(s / .24) * (c < 0)
    cut.panel('Calf and instep', foot(width * sin(a), center - depth * c, z), cut.skin, wrap=True)
    y = np.linspace(-211, 49, 157)[:, None]
    width, sole, rim = last(y)
    t = np.linspace(-pi / 2, pi / 2, 44)
    cut.panel('Leather outsole', foot(width * sin(t), y, sole + 5.2 * (1 - cos(t))), cut.sole, reverse=True, thickness=2.8)
    t = np.linspace(-1, 1, 91)
    angle = t * (pi - .0001 - 1.41 * ease((y + 136) / 48) * ease((49 - y) / 19))
    x = width * sin(angle) * (.991 + .05 * sin(angle) ** 2)
    height = (1 - cos(angle)) / (1 - cos(angle[:, -1:]))
    z = sole + 3.5 + (rim - sole - 3.5) * height ** .74
    surface = foot(x, y, z)
    cut.panel('Pointed court shoe', surface, cut.suede, reverse=True, thickness=1.6)
    cut.cord('Bound topline', surface[:, [0, -1]].transpose(1, 0, 2), 1.05, cut.suede)
    z = np.linspace(0, 86, 45)[:, None]
    r = 5.3 + .8 * bell(z / 6) + 10 * (z / 86) ** 5
    cut.panel('Lacquered heel', foot(r * sin(a), 23 - .09 * z - r * cos(a), z), cut.sole, wrap=True)


def dress(options, skin):
    """Add the dress, lower legs and shoes. The continuous upper body is part of collar()."""
    cut = Atelier(options.get('width', 1.), skin)
    skirt(cut)
    bodice(cut)
    for side in (-1, 1):
        shoes(cut, side)
    return cut.objects
