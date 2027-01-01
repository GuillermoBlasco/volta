"""Static menswear for a fitted portrait. The pattern dimensions are in millimetres."""

import os
from pathlib import Path

import bpy
import numpy as np
from numpy import cos, exp, pi, sin


def xyz(x, y, z):
    return np.stack(np.broadcast_arrays(x, y, z), axis=-1)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-8)


def ease(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def bell(t):
    return exp(-t * t)


def fold(t):
    return bell(1.38 * t) - .62 * bell((t - 1.05) * 1.12)


def section(rows):
    keys = np.array(rows, dtype=float)
    heights, values = keys[:, 0], keys[:, 1:]
    slopes = np.diff(values, axis=0) / np.diff(heights)[:, None]
    tangent = np.zeros_like(values)
    tangent[1:-1] = np.where(slopes[:-1] * slopes[1:] > 0, (slopes[:-1] + slopes[1:]) / 2, 0)

    def sample(z):
        i = np.clip(np.searchsorted(heights, z) - 1, 0, len(heights) - 2)
        size = heights[i + 1] - heights[i]
        t = np.clip((z - heights[i]) / size, 0, 1)[..., None]
        delta = (tangent[i] * (1 - t) - tangent[i + 1] * t) * (size[..., None] * t * (1 - t))
        return np.moveaxis(values[i] + (values[i + 1] - values[i]) * ease(t) + delta, -1, 0)

    return sample


def material(name, color, roughness, grain=0, sheen=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color, 1)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Sheen Weight'].default_value = sheen
    bsdf.inputs['Sheen Roughness'].default_value = .76
    bsdf.inputs['Specular IOR Level'].default_value = .13 if sheen else .46
    if grain:
        coords = nodes.new('ShaderNodeTexCoord')
        coords.location = (-1040, 200)
        noise = nodes.new('ShaderNodeTexNoise')
        noise.location = (-810, 200)
        noise.inputs['Scale'].default_value = grain
        noise.inputs['Detail'].default_value = 2.5
        links.new(coords.outputs['Object'], noise.inputs['Vector'])
        dye = nodes.new('ShaderNodeMixRGB')
        dye.location = (-550, 240)
        dye.inputs[1].default_value = (*(c * .14 for c in color), 1)
        dye.inputs[2].default_value = (*(c * 1.86 for c in color), 1)
        fibre = noise
        if sheen:
            fibre = nodes.new('ShaderNodeTexNoise')
            fibre.location = (-810, -170)
            fibre.inputs['Scale'].default_value = grain * .26
            fibre.inputs['Detail'].default_value = 2
            fibre.inputs['Roughness'].default_value = .67
            links.new(coords.outputs['Object'], fibre.inputs['Vector'])
        links.new(fibre.outputs['Fac'], dye.inputs[0])
        links.new(dye.outputs[0], bsdf.inputs['Base Color'])
        bump = nodes.new('ShaderNodeBump')
        bump.location = (-550, -60)
        bump.inputs['Strength'].default_value = .57 if sheen else .14
        bump.inputs['Distance'].default_value = .00038 if sheen else .00024
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs[0], bsdf.inputs['Normal'])
    return mat


def placement(points, width):
    x, y, z = np.moveaxis(points, -1, 0)
    shift = -13 * ease(z / 860) * ease((1480 - z) / 480)
    tilt = 6 * np.tanh(x / 190) * ease((z - 1110) / 260) * ease((abs(x) - 70) / 100)
    scale = 1 + (width - 1) * ease((1540 - z) / 110)
    shoulder = 17 * ease((z - 1190) / 300) * ease((abs(x) - 48) / 122)
    return xyz(x * scale + shift, y, z - tilt + shoulder) * .001


class Tailor:
    def __init__(self, width, skin):
        self.width = width
        self.objects = []
        self.skin = skin
        self.coat = material('Black barathea', (.0112, .0105, .012), .68, 1090, .077)
        self.facing = material('Black fine twill', (.0081, .0076, .0086), .63, 1480, .094)
        self.jersey = material('Washed cotton', (.0164, .0153, .0151), .82, 810, .065)
        self.rib = material('Rib knit', (.0122, .011, .0113), .72, 1040, .085)
        self.worsted = material('Charcoal worsted', (.0168, .0172, .0188), .68, 1270, .091)
        self.thread = material('Buttonhole silk', (.02, .019, .021), .56)
        self.piping = material('Seam shadow', (.0028, .0024, .003), .71)
        self.horn = material('Polished horn', (.011, .008, .006), .29, 440)
        self.calf = material('Black calfskin', (.009, .0078, .0075), .32, 730)
        self.sole = material('Waxed sole', (.005, .004, .0035), .54, 920)

    def mesh(self, name, points, faces, mat, thickness=0):
        vertices = placement(points.reshape(-1, 3), self.width)
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices.tolist(), [], faces.tolist(), shade_flat=False)
        data.materials.append(mat)
        obj = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(obj)
        if thickness:
            shell = obj.modifiers.new('Turned edge', 'SOLIDIFY')
            shell.thickness = thickness * .001
            bevel = obj.modifiers.new('Edge roll', 'BEVEL')
            bevel.width = thickness * .00039
            bevel.segments = 3
        self.objects.append(obj)
        return obj

    def panel(self, name, points, mat, wrap=False, reverse=False, thickness=0):
        rows, cols = points.shape[-3:-1]
        indices = np.arange(points.size // 3).reshape(-1, rows, cols)
        if wrap:
            indices = np.concatenate((indices, indices[:, :, :1]), axis=2)
        quads = np.stack((indices[:, :-1, :-1], indices[:, :-1, 1:],
                          indices[:, 1:, 1:], indices[:, 1:, :-1]), axis=-1).reshape(-1, 4)
        return self.mesh(name, points, quads[:, ::-1] if reverse else quads, mat, thickness)

    def cord(self, name, points, radius, mat):
        tangent = unit(np.gradient(points, axis=-2))
        axis = np.eye(3)[np.argmin(np.max(abs(tangent), axis=-2), axis=-1)]
        side = unit(np.cross(tangent, axis[..., None, :]))
        across = np.cross(tangent, side)
        t = np.linspace(0, 2 * pi, 8, endpoint=False)[:, None]
        ring = side[..., None, :] * cos(t) + across[..., None, :] * sin(t)
        self.panel(name, points[..., None, :] + radius * ring, mat, wrap=True)

    def button(self, center, normal, radius):
        normal = unit(np.array(normal))
        across = unit(np.cross(normal, [0, 0, 1]))
        up = np.cross(normal, across)
        t = np.linspace(0, 2 * pi, 40, endpoint=False)[:, None]
        profile = np.array([[.02, 0], [.88, 0], [1, .15], [.98, .32], [.85, .42], [.69, .39],
                            [.62, .25], [.51, .20], [.01, .20]])
        ring = cos(t) * across + sin(t) * up
        points = center + radius * (ring * profile[:, None, :1] + normal * profile[:, None, 1:])
        self.panel('Horn button', points, self.horn, wrap=True)
        t = np.linspace(-1, 1, 9)[:, None]
        stitch = center + radius * (normal * (.2 + .08 * (1 - t * t)) + across * .28 * t)
        self.cord('Button stitches', np.array([stitch + up * radius * k for k in (-.17, .17)]), .43, self.thread)


neck = section([(1345, 151, 105, -2), (1435, 148, 101, -5), (1470, 132, 90, -5),
                (1496, 105, 78, -4), (1516, 78, 71, -1), (1533, 65, 68, 0),
                (1545, 61, 67, 0), (1564, 57, 64, 0), (1590, 57, 64, 0)])


def chest(a, z):
    rx, ry, cy = neck(z)
    x = rx * sin(a)
    tendon = bell((abs(x) - 18 - .45 * (z - 1460)) / 9) * ease((1544 - z) / 32)
    hollow = 4 * bell(x / 17) * bell((z - 1476) / 14)
    collarbone = 2 * bell((z - 1462 - abs(x) * .19) / 6)
    throat = 3.3 * bell(x / 12) * bell((z - 1547) / 16) - 1.2 * bell(x / 22) * bell((z - 1529) / 9)
    relief = (3.4 * tendon + 1.6 * collarbone - hollow + throat) * ease((cos(a) - .25) / .64)
    return xyz(x, cy - (ry + relief) * cos(a), z)


knit = section([(892, 159, 119, -4), (958, 165, 121, -5), (1040, 152, 114, -8),
                (1120, 148, 109, -8), (1230, 156, 108, -5), (1325, 181, 120, -4),
                (1375, 178, 116, -6), (1435, 160, 105, -4), (1540, 88, 76, -2)])


def neckline(a, crew):
    if crew:
        return 1496 + 43 * ease(abs(a) / 1.77) + 1.3 * sin(4 * a)
    t = np.minimum(abs(a) / 1.06, 1)
    return 1448 + 62 * t + 15 * t ** 3 + 12 * ease((abs(a) - 1) / 1.2) + 2 * sin(4 * a)


def shirt(a, z, crew):
    rx, ry, cy = knit(z)
    x = rx * sin(a)
    pleats = 4 * fold((z - 941 + .22 * x - 8 * sin(x / 34)) / 12)
    pleats += 6 * fold((z - 986 - .53 * x) / 18) * bell((x - 37) / 102)
    pleats -= 4.7 * fold((z - 1090 + .84 * x) / 24) * bell((x + 38) / 78)
    pleats += 5 * fold((z - 1187 + .94 * x) / 20) * bell((x + 77) / 65)
    pleats += 4.7 * fold((z - 1403 + .24 * x) / 8) * bell((x + 43) / 39)
    pleats += 4.1 * fold((z - 1262 - .38 * x) / 13) * bell((x - 71) / 47)
    pleats -= 3 * fold((z - 1235 - .14 * x) / 12) * bell((x - 65) / 46)
    pleats -= 3.2 * fold((z - 1038 + .63 * x) / 13) * bell((x + 52) / 61)
    pleats += 2.2 * sin(8 * a + z / 114) + 1.4 * sin(17 * a - z / 55) + .64 * sin(31 * a - z / 37)
    point = xyz(x, cy - (ry + pleats) * cos(a) * (1 + .21 * sin(a) ** 2), z)
    normal = xyz(sin(a), -cos(a), 0)
    border = chest(a, z) + normal * 1.1
    weight = ease((z - 1380) / (neckline(a, crew) - 1380))[..., None]
    fabric = point * (1 - weight) + border * weight
    if crew:
        clearance = np.sum((border - fabric) * normal, axis=-1)
        fabric += normal * (ease((z - 1350) / 30) * np.maximum(0, clearance + 2.65))[..., None]
    return fabric


def collar(vertices, quads, width):
    """Extend the open GNM neck boundary down under the shirt as a single skin surface."""
    x, y, z = vertices.T * 1000
    limit = 1592 + 23 * ease((y + 22) / 37)
    low = z < limit
    angle = np.arctan2(x[low], -y[low])
    weight = ease((limit[low] - z[low]) / (limit[low] - 1569))[:, None]
    vertices[low] += weight * (placement(chest(angle, z[low]), width) - vertices[low])
    edges = np.stack((quads, np.roll(quads, -1, axis=1)), axis=-1).reshape(-1, 2)
    _, ids, counts = np.unique(np.sort(edges, axis=1), return_index=True, return_counts=True, axis=0)
    loop = edges[ids[(counts == 1) & low[edges[ids]].all(axis=1)]]
    boundary = loop[:, 0]
    ring = np.arctan2(x[boundary], -y[boundary])
    rows = np.linspace(z[boundary], 1380, 41)[1:]
    extension = placement(chest(ring, rows), width).reshape(-1, 3)
    order = np.full(len(vertices), -1, dtype=int)
    order[boundary] = np.arange(len(boundary))
    lower = np.arange(len(extension)).reshape(rows.shape) + len(vertices)
    upper = np.vstack((boundary, lower[:-1]))
    next_id = order[loop[:, 1]]
    faces = np.stack((upper[:, next_id], upper, lower, lower[:, next_id]), axis=-1)
    return np.vstack((vertices, extension)), np.vstack((quads, faces.reshape(-1, 4)))


def undershirt(cut, crew):
    a = np.linspace(-pi, pi, 192, endpoint=False)
    bottom = 916 + 9 * sin(3 * a) - 6 * cos(5 * a) + 6 * sin(7 * a)
    v = np.linspace(0, 1, 137)[:, None]
    collar = neckline(a, crew)
    torso = shirt(a, bottom + (collar - bottom) * v, crew)
    cut.panel('Cotton crew neck' if crew else 'Cotton V-neck', torso, cut.jersey, wrap=True, thickness=1.3)
    v = np.linspace(0, 1, 9)[:, None]
    for name, z, mat in [('Neck binding', collar - 15 * (1 - v), cut.rib),
                         ('Folded hem', bottom + 15 * v, cut.jersey)]:
        trim = shirt(a, z, crew) + xyz(sin(a), -cos(a), 0) * (1.6 + .6 * sin(v * pi))[..., None]
        cut.panel(name, trim, mat, wrap=True, thickness=1.6)
        cut.cord('Twin needle', trim[[1, 2]], .32, cut.thread)


coat = section([(795, 195, 141, 2, 135), (862, 194, 139, 1, 110), (970, 187, 139, 1, 83),
                (1090, 171, 135, 0, 60), (1180, 170, 134, 1, 54), (1280, 186, 142, 1, 65),
                (1360, 199, 144, 2, 75), (1430, 201, 126, 4, 78), (1477, 204, 104, 7, 73),
                (1499, 195, 88, 8, 68), (1511, 171, 79, 7, 66), (1533, 111, 72, 4, 62),
                (1553, 62, 70, 1, 60)])


def jacket(side, pocket, u, z):
    rx, ry, cy, edge = coat(z)
    pull = bell((z - 917) / 121) if pocket else 0
    edge += 47 * pull + side * 4 * bell((z - 1100) / 190)
    start = np.arcsin(edge / rx)
    a = start + (pi - start) * u
    front = exp(-u * 10)
    dart = 3.2 * bell((a - .84 - .09 * sin(z / 107)) / .12) * bell((z - 1100) / 190)
    ripples = 1.6 * sin(10 * a + z / 137) + 1.3 * sin(5 * a - z / 74)
    ripples += (5 + 6 * pull) * fold((z - 1018 - 117 * (a - .86) * side) / 23) * bell((a - 1) / .55)
    ripples += 4 * fold((z - 1280 + 92 * (a - 1.1)) / 15) * bell((a - 1.07) / .42)
    ripples -= 5 * fold((z - 1360 - 181 * (a - 1.21)) / 27) * bell((a - 1.24) / .34)
    ripples += 4.2 * fold((z - 1380 + 62 * (a - 1.07) + side * 13) / 11) * bell((a - 1.1) / .26)
    ripples -= 4.6 * fold((z - 1126 + 161 * (a - .85)) / 16) * bell((a - .94) / .38)
    ripples += 3 * fold((z - 1162 - 86 * (a - 2.4)) / 23) * bell((a - 2.3) / .48)
    ripples *= ease((1540 - z) / 110)
    x = (rx + ripples) * sin(a)
    y = cy - (ry + ripples - dart) * cos(a) * (1 + .26 * sin(a) ** 2)
    y += front * (23 * pull - 13 * bell((z - 1000) / 278))
    lift = (65 + 44 * pocket) * exp(-u * 21) + 9 * cos(3 * a) - 9
    return xyz(side * x, y, z + lift * ease((995 - z) / 200))


def tailoring(cut, side, pocket):
    def front(u, z):
        return jacket(side, pocket, u, z)

    def outward(u, z):
        rx, _, _, edge = coat(z)
        start = np.arcsin(edge / rx)
        angle = start + (pi - start) * u
        return xyz(side * sin(angle), -cos(angle), 0)

    u = np.linspace(0, 1, 101)
    z = np.linspace(795, 1553, 172)[:, None]
    cut.panel('Jacket · side body', front(u, z), cut.coat, reverse=side < 0, thickness=2.1)
    cut.cord('Dart', front(.146 + .009 * sin(z[:, 0] / 86), z[:, 0])[30:122], .53, cut.piping)
    cut.cord('Side seam', front(.53, z[:, 0]), .62, cut.piping)
    cut.cord('Pick stitching', front(.009, z[:, 0])[:82], .38, cut.thread)
    cut.cord('Jacket hem', front(u, 802), .5, cut.thread)
    t = np.linspace(0, 1, 32)
    v = np.linspace(0, 1, 8)[:, None]
    pockets = [('Flap pocket', .086 + .29 * t, 973 + 11 * t, 48)]
    if side == 1:
        pockets.append(('Breast welt', .12 + .19 * t, 1322 + 19 * t, 23))
    for name, u, top, depth in pockets:
        z = top + depth * (v - 1) + 4 * (2 * t - 1) ** 14 * (1 - v)
        cloth = front(u, z) + outward(u, z) * (4 - v + 1.3 * sin(pi * v))[..., None]
        cut.panel(name, cloth, cut.coat, reverse=side < 0, thickness=2)
        cut.cord('Welt', cloth[-1], 1.15, cut.facing)
        cut.cord('Pocket stitching', cloth[1], .45, cut.thread)

    t = np.linspace(0, 1, 28)
    v = np.linspace(0, 1, 77)[:, None]
    roll = ease(v * 2.8)
    z = 1153 + v * (313 + 21 * t)
    u = t * (.003 + roll * (.074 + .057 * v))
    lapel = front(u, z) + outward(u, z) * (3 + roll * (12 * (1 - t) ** 2 + 1.8 * sin(t * pi)))[..., None]
    cut.panel('Notch lapel', lapel, cut.facing, reverse=side < 0, thickness=2.8)
    cut.cord('Lapel edge', lapel[:, -1], 1, cut.facing)
    cut.cord('Lapel stitching', lapel[:, -3], .37, cut.thread)
    if side == 1:
        cut.cord('Lapel buttonhole', lapel[-7, 11:22] + [0, -1.1, 0], 1.2, cut.piping)
        cut.cord('Bound buttonhole', lapel[-7, 11:22] + [0, -1.3, -1.3], .59, cut.thread)
    v = np.linspace(0, 1, 29)[:, None]
    z = 1467 + 34 * t + (88 - 34 * t) * v
    u = t * (.1 + .42 * v ** 3)
    roll = 1 - ease((v - .68) / .32)
    collar = front(u, z) + outward(u, z) * (1.1 + roll * (4 + 9 * (1 - t) ** 2 + 2 * sin(t * pi)))[..., None]
    cut.panel('Collar leaf', collar, cut.facing, reverse=side < 0, thickness=2.6)
    cut.cord('Collar stitching', collar[:, -3], .45, cut.thread)
    z = np.linspace(1482, 1553, 32)[:, None]
    stand = front(0, z) * (1 - t[:, None]) + chest(side * 1.22, z) * t[:, None]
    cut.panel('Inside collar', stand, cut.coat, reverse=side > 0)
    for z in [1136, 1024]:
        normal = outward(.042, z)
        if side < 0:
            cut.button(front(.042, z) + normal * 1.4, normal, 9.5)
        else:
            cut.cord('Buttonhole', front(np.linspace(.017, .065, 11), z) + normal * .8, 1.1, cut.piping)


def trousers(cut, side, ankle, depth, pocket):
    knee = 103 if side < 0 else 118
    reach = depth - (29 if side < 0 else 45)
    leg = section([(55, ankle, depth, 66, 75), (99, ankle, depth - 7, 68, 79),
                   (145, ankle, depth, 64, 69), (216, ankle, depth, 58, 64),
                   (321, knee + 4, depth - 6, 62, 70), (404, knee, reach + 15, 61, 69),
                   (490, knee, reach, 63, 72), (557, knee - 2, reach + 5, 65, 75),
                   (695, 96, reach * .5, 77, 89), (787, 90, reach * .2, 85, 100),
                   (850, 88, 3, 88, 106), (912, 86, 6, 90, 115), (1016, 82, 3, 84, 105)])

    def cloth(a, z):
        cx, cy, rx, ry = leg(z)
        f, s = cos(a), sin(a)
        shin = bell((z - 285) / 170)
        press = 3.1 * bell((s - .13 - .04 * sin(z / 67)) / .12) * ease((845 - z) / 135)
        pleat = (1.7 * sin(a * 5 + z / 92) + 1.1 * cos(a * 8 - z / 130)) * (1 + shin)
        pleat += 8 * fold((z - 105 - 11 * side - s * 31 + 23 * f) / 13) * (.7 + .3 * s)
        pleat -= 7 * fold((z - 136 + s * 27 - 16 * f) / 16) * (.75 + .25 * f)
        pleat += 4 * fold((z - 172 + 23 * side * f + 34 * s) / 22)
        pleat -= 3 * fold((z - 213 - 60 * s) / 27) * (.5 + .5 * f)
        pleat += 6 * fold((z - 442 + side * 16 + 34 * s) / 19) * (1 - .5 * f)
        pleat -= 5 * fold((z - 492 + side * 14 - 29 * s) / 20) * (1 - .53 * f)
        pleat += 4 * fold((z - 515 + 43 * s + 26 * f) / 18) * (.6 - .4 * s)
        pleat -= 4 * fold((z - 586 + side * 39 + 95 * s) / 23) * (.5 + .5 * f)
        pleat += 6 * fold((z - 803 + side * 12 - 36 * s) / 22) * (.55 + .45 * f)
        pleat -= 4 * fold((z - 857 + 38 * s) / 13)
        pleat *= ease((982 - z) / 109) * ease((z - 50) / 52)
        x = cx + (rx + pleat) * s
        y = cy - (ry + pleat + press) * f * (1 + .14 * s * s)
        u = (a + pi / 2) * .5
        seat = ease((z - 825) / 102)
        x = x * (1 - seat) + sin(u) * (rx + cx) * seat
        y = y * (1 - seat) + (cy - ry * cos(u) * (1 + .21 * sin(u) ** 2)) * seat
        rise = (15 + 18 * f + 4 * sin(3 * a + side)) * ease((181 - z) / 126)
        heel = ease((-f - .15) / .7) * ease((185 - z) / 73)
        x -= (13 if side < 0 else 24) * heel
        y += 22 * heel
        return xyz(side * x, y, z + rise)

    a = np.linspace(-pi / 2, 3 * pi / 2, 97)
    z = np.linspace(55, 1016, 233)[:, None]
    cut.panel('Trousers · pressed leg', cloth(a, z), cut.worsted, reverse=side < 0)
    cut.cord('Outseam', cloth(pi * .53, z[:, 0]), .8, cut.piping)
    cut.cord('Outseam stitching', cloth(pi * .515, z[:, 0]), .43, cut.thread)
    cut.cord('Turn-up', cloth(a, 58), 1.4, cut.worsted)
    if pocket:
        t = np.linspace(0, 1, 37)
        z = np.linspace(827, 984, 57)[:, None]
        at = np.interp(z, (827, 864, 890, 918, 940, 967, 984), (-.18, -.19, -.18, .18, .79, 1.38, 1.53))
        opening = cloth(at + (1.55 - at) * t, z)
        x, y, _ = np.moveaxis(opening, -1, 0)
        drape = ease((z - 827) / 43) * ease((984 - z) / 36) * ease((1 - t) / .63)
        cover = -113 - 19 * ease((z - 870) / 75) + 47 * t ** 2
        y -= (np.maximum(0, y - cover) + 3 * sin(4 * pi * t)) * drape
        x += side * (24 * sin(pi * t) + 20 * (1 - t) * ease((z - 901) / 57)) * drape
        cut.panel('Trouser pocket', opening, cut.worsted, reverse=side < 0, thickness=2.3)
        cut.cord('Pocket lip', opening[:, 0], 1.6, cut.worsted)
        cut.cord('Pocket stitching', opening[:, 1], .58, cut.thread)


last = section([(-223, .5, .4), (-221, 12, 8), (-213, 30, 18), (-202, 40, 25),
                (-177, 49, 31), (-133, 55, 36), (-108, 55, 44), (-81, 52, 61),
                (-48, 47, 100), (-15, 42, 127), (21, 41, 136), (53, 38, 118),
                (70, 32, 90), (80, 19, 53), (84, .5, .5)])


def brogues(cut, side, ankle, depth):
    turn = .16 if side < 0 else .32

    def shoe(x, y, z):
        return xyz(side * (ankle + x * cos(turn) - y * sin(turn)), depth + y * cos(turn) + x * sin(turn), z)

    def welt(y):
        return 21 + 11 * ease((-y - 158) / 65) + 3 * ease((y + 60) / 77)

    def upper(a, y):
        w, h = last(y)
        toe = -7 * ease((-y - 137) / 82)
        flex = 2.4 * fold((y + 118 + 9 * sin(a)) / 5) - 1.6 * fold((y + 103 - 12 * sin(a)) / 5)
        return shoe(toe + w * sin(a), y, welt(y) + (h + flex) * np.maximum(0, cos(a)) ** .68)

    a = np.linspace(-pi / 2, pi / 2, 61)
    y = np.linspace(-223, 84, 111)[:, None]
    cut.panel('Calfskin vamp', upper(a, y), cut.calf, reverse=side < 0)
    t = np.linspace(-pi / 2, pi / 2, 116)
    y = np.concatenate((-69.5 + 153.5 * sin(t), -69.5 + 153.5 * sin(t[-2:0:-1])))
    w = last(y)[0] * np.sign(np.gradient(y))
    toe = -7 * ease((-y - 137) / 82)
    edge = np.sign(w) * np.minimum(1, abs(w) / 12)
    lift = 12 * ease((y + 106) / 81) + 11 * ease((-y - 151) / 72)
    profile = np.array([[-.95, 0], [0, 0], [2, .08], [2.4, .58], [3, .64], [3, .92], [2, 1], [-2, 1]])
    x = toe + w + edge * profile[:, :1]
    z = lift + (welt(y) - lift) * profile[:, 1:]
    cut.panel('Stacked leather sole', shoe(x, y, z), cut.sole, wrap=True, reverse=side < 0)
    cut.cord('Welt', shoe(toe + w + edge * 2, y, welt(y)), 1.6, cut.calf)
    cut.cord('Welt thread', shoe(toe + w + edge * 2.6, y, welt(y) - 3), .61, cut.thread)
    a = np.linspace(0, 2 * pi, 72, endpoint=False)
    h = np.array([0, 1, 9, 15, 16])[:, None]
    w = np.array([39, 40, 40, 41, 40])[:, None]
    heel = shoe(w * sin(a), 35 - 48 * np.sign(cos(a)) * abs(cos(a)) ** .55, h)
    cut.panel('Heel', heel, cut.sole, wrap=True, reverse=side < 0)
    a = np.linspace(-1.51, 1.51, 60)
    cut.cord('Cap toe seam', upper(a, -152 + 4 * sin(a)), .95, cut.piping)
    cut.cord('Cap toe stitching', upper(a, -155 + 4 * sin(a)), .5, cut.thread)
    t = np.linspace(0, 1, 26)
    v = np.linspace(0, 1, 21)[:, None]
    for sign in (-1, 1):
        flap = upper(sign * (.16 + 1.3 * t), -94 + 21 * t + 75 * v) + [0, 0, 2.3]
        cut.panel('Quarters', flap, cut.calf, reverse=side * sign < 0, thickness=2.2)
        cut.cord('Quarter stitching', flap[1], .59, cut.thread)
        for k in range(5):
            a = sign * (.3 - .6 * t)
            y = -82 + 10 * k + t * 9
            cut.cord('Waxed laces', upper(a, y) + xyz(0, 0, 5 + sign * .85 + 2 * sin(pi * t)), 1.34, cut.calf)


def sleeve(cut, side, pocket):
    if pocket:
        forearm = [(965, 169, -111, 44, 51), (1025, 194, -79, 45, 54),
                   (1110, 229, -31, 51, 61), (1199, 244, 12, 54, 68)]
    else:
        forearm = [(887, 232, -48, 43, 52), (984, 234, -34, 45, 54),
                   (1081, 237, -4, 51, 61), (1176, 233, 19, 53, 65)]
    arm = section(forearm + [(1293, 222, 13, 54, 65), (1390, 210, 6, 57, 78),
                             (1451, 201, 3, 55, 79), (1481, 199, 5, 50, 71),
                             (1499, 193, 6, 33, 54), (1508, 186, 6, 15, 33), (1512, 179, 6, 1, 2)])
    hem, elbow = forearm[0][0], forearm[-1][0]

    def cloth(a, z):
        x, y, rx, ry = arm(z)
        f, s = cos(a), sin(a)
        d = z - elbow
        pleat = 1.3 * sin(6 * a - z / 53) + .9 * sin(9 * a + z / 97)
        pleat += 3.1 * fold((d - 83 - 29 * s + 17 * side) / 10) * (.5 + .5 * f)
        pleat += 2.4 * fold((d + 54 + 40 * s + 7 * side) / 9) * (.5 + .5 * f)
        pleat -= 5 * fold((d - 156 + 49 * s - 19 * f) / 17) * (.5 + .5 * f)
        pleat += 4 * fold((d - 106 - 56 * s) / 23) * (.5 + .5 * f)
        pleat -= 6 * fold((d - 53 - 23 * s + 25 * f) / 14) * (.66 + .34 * f)
        pleat += 7 * fold((d - 9 + 25 * s + 5 * f) / 15) * (.66 + .34 * f)
        pleat -= 6 * fold((d + 34 - 23 * s - 10 * side) / 16) * (.73 + .27 * f)
        pleat += 5 * fold((d + 88 + 39 * s - 32 * f) / 19)
        pleat += 3 * fold((d + 121 - 31 * s) / 20) * (.5 + .5 * f)
        pleat *= ease((z - hem) / 53) * ease((1498 - z) / 132)
        dx, dy = (rx + pleat) * s, -(ry + pleat) * f
        lean = ease((elbow + 83 - z) / 226)
        tilt_x = (.35 if pocket else .016) * lean
        tilt_y = (.46 if pocket else .19) * lean
        dz = -(tilt_x * dx + tilt_y * dy)
        return xyz(side * (x + dx + tilt_x * dz * .53), y + dy + tilt_y * dz * .53, z + dz)

    a = np.linspace(-pi, pi, 84, endpoint=False)
    z = np.linspace(hem, 1512, 168)[:, None]
    cut.panel('Tailored sleeve', cloth(a, z), cut.coat, wrap=True, reverse=side < 0, thickness=2.4)
    cut.cord('Elbow seam', cloth(2.18, z[:, 0]), .62, cut.piping)
    cut.cord('Sleeve vent', cloth(1.95, np.linspace(hem, hem + 106, 22)), .98, cut.piping)
    cut.cord('Cuff stitching', cloth(a, hem + 4), .47, cut.thread)
    for i in range(4):
        z = hem + 23 + i * 14
        p = cloth(1.73, z)
        axis = np.cross(cloth(1.76, z) - p, cloth(1.73, z + 1) - p)
        cut.button(p, side * axis, 6.35)


def pocket_hand(cut, side):
    a = np.linspace(-pi, pi, 52, endpoint=False)
    wrist = section([(845, 114, -41, 26, 13), (878, 126, -58, 34, 20),
                     (900, 135, -72, 33, 23), (934, 148, -102, 30, 25),
                     (963, 164, -111, 30, 26), (1006, 185, -90, 34, 28)])
    z = np.linspace(845, 1006, 48)[:, None]
    x, y, rx, ry = wrist(z)
    points = xyz(side * (x + rx * sin(a)), y - ry * cos(a), z)
    cut.panel('Wrist in trouser pocket', points, cut.skin, wrap=True, reverse=side < 0)


def relaxed_hand(cut, path):
    with np.load(path, allow_pickle=False) as model:
        joints = dict(zip(model['joint_names'], model['template_joint_positions']))
        wrist = joints['right_hand']
        down = unit(joints['right_hand_middle_1'] - wrist)
        out = unit(np.cross(down, joints['right_hand_index_1'] - joints['right_hand_pinky_1']))
        frame = np.stack((out, np.cross(out, down), down), axis=-1)
        points = (model['template_vertex_positions'] - wrist) @ frame * 1000
        d, f, t = points.T
        hand = model['vertex_groups'][list(model['vertex_group_names']).index('right_hand')] > .5
        hand |= (t >= -63) & (t < 18) & (d * d + f * f < 55 ** 2)
        faces = model['quads']
        faces = (hand.cumsum() - 1)[faces[hand[faces].all(axis=1)]]
    d, f, t = points[hand].T
    nail = np.zeros(len(faces), dtype=bool)
    dx, fx, tx = points[hand][faces].mean(axis=1).T
    dorsal = ease((d + 8) / 12)
    for finger in ['index', 'middle', 'ring', 'pinky']:
        joints_mm = [(joints[f'right_hand_{finger}_{k}'] - wrist) @ frame * 1000 for k in range(1, 5)]
        _, line, base = joints_mm[0]
        d += dorsal * 1.4 * bell((f - line * (.52 + t / 180)) / 5) * bell((t - 49) / 35)
        for (_, line, at), size in zip(joints_mm, [2.4, 1.45, .8]):
            d += dorsal * size * bell((f - line) / 6) * bell((t - at) / 6)
        back, line, end = joints_mm[-1]
        nail |= (dx > back + 3.8) & (abs(fx - line - 1) < 5.3) & (abs(tx - end + 7) < 6.4)
    thumb = ease((f - 19) / 17) * ease((-d - 9) / 18) * ease((t - 15) / 31)
    angle = .42 * thumb
    reach = -.75 * (d + 22) + .66 * (f - 26)
    delta = reach * (cos(angle) - 1) - (t - 34) * sin(angle)
    t = 34 + (t - 34) * cos(angle) + reach * sin(angle)
    d = d - .75 * delta
    f = f + .66 * delta
    radius = 96 + .6 * f
    bend = np.maximum(0, t - 86) / radius * (1 - thumb)
    t = t - radius * bend + (radius + d) * sin(bend)
    d = (radius + d) * cos(bend) - radius
    turn = .76
    x = 232 + d * cos(turn) - f * sin(turn) + 12 * ease(t / 77)
    y = -56 - d * sin(turn) - f * cos(turn) - np.minimum(t, 0) * .17 - 28 * ease(t / 63)
    obj = cut.mesh('Relaxed hand', xyz(-x, y, 860 - t), faces, cut.skin)
    if cut.skin.node_tree and (shader := cut.skin.node_tree.nodes.get('Principled BSDF')):
        color = np.array(shader.inputs['Base Color'].default_value[:3])
        obj.data.materials.append(material('Nail plate', color * .94 + [.087, .054, .05], .35))
        obj.data.polygons.foreach_set('material_index', nail.astype('i'))
    smooth = obj.modifiers.new('Skin', 'SUBSURF')
    smooth.levels = smooth.render_levels = 2


def dress(options, skin):
    """Add static clothing and hands to match collar(). Without GNM Body, both hands rest in pockets."""
    cut = Tailor(options.get('width', 1.), skin)
    model = Path(os.environ.get('GNM_BODY', Path(__file__).resolve().parents[3] / 'work/gnm/gnm_body.npz'))
    undershirt(cut, options.get('outfit') == 'crewneck')
    for side, ankle, depth in [(-1, 109, 17), (1, 136, -41)]:
        pocket = side == 1 or not model.is_file()
        trousers(cut, side, ankle, depth, pocket)
        brogues(cut, side, ankle, depth)
        tailoring(cut, side, pocket)
        sleeve(cut, side, pocket)
        if pocket:
            pocket_hand(cut, side)
        else:
            relaxed_hand(cut, model)
    return cut.objects
