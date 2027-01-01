"""Square-neck dress with a gathered skirt and crossed waist straps. Dimensions in millimetres."""

import bpy
from mathutils.bvhtree import BVHTree
import numpy as np
from numpy import cos, pi, sin

import evening
from outfit import bell, ease, fold, material, section, unit, xyz


def collar(vertices, quads, width):
    """Join the fitted neck in world metres and relax the arms alongside the skirt."""
    points, faces = evening.collar(vertices, quads, width)
    x, y, z = points.T
    neck = ease((z - 1.537) / .036) * ease((1.609 - z) / .034) * ease((y + .071) / .018)
    x *= 1 - (.45 + .072 * bell((z - 1.591) / .014)) * neck
    nape = bell((z - 1.555) / .039) * ease((y - .044) / .033) * ease((.12 - abs(x)) / .048)
    y -= .018 * nape * ease((1.61 - z) / .03)
    blend = ease((z - 1.496) / .05) * ease((1.609 - z) / .027) * ease((.136 - abs(x)) / .043) * ease((y + .071) / .018)
    rings = faces[(blend[faces] > 0).any(1)]
    start, end = rings.ravel(), np.roll(rings, 1, 1).ravel()
    ids, index = np.unique(start, return_inverse=True)
    weight = .62 * blend[ids] / np.bincount(index)
    for _ in range(32):
        edges = points[end] - points[start]
        points[ids] += np.stack([np.bincount(index, axis) for axis in edges.T], axis=1) * weight[:, None]
    clavicle = 1.483 + .028 * np.tanh(abs(x) / .08) - .006 * bell((abs(x) - .125) / .026)
    ridge = .0028 * fold((z - clavicle) / .009) * bell((abs(x) - .074) / .064)
    tendon = .0026 * bell((abs(x) - .014 - .31 * (z - 1.499)) / .009) * bell((z - 1.545) / .047)
    y -= (ridge + tendon) * ease(-y / .035) * ease((1.59 - z) / .025)
    arm = ease((abs(x) / width - .128) / .025) * ease((1.438 - z) / .064)
    x += width * np.sign(x) * arm * (.006 * bell((z - 1.335) / .112) - .021 * (x > 0) * ease((1.18 - z) / .32))
    y += .012 * arm * (x > 0) * ease((1.16 - z) / .28)
    palm = z - .022 * (x > 0)
    thumb = ease((.19 - abs(x) / width) / .022) * ease((.886 - palm) / .055) * ease((palm - .798) / .017)
    x += width * np.sign(x) * .009 * thumb
    y += .003 * thumb
    return points, faces


outline = section([
    (395, 249, 183, 6), (515, 238, 172, 5), (712, 201, 140, 11), (876, 182, 128, 12),
    (943, 178, 126, 8), (1006, 167, 118, 1), (1070, 149, 104, -5), (1136, 128, 93, -10),
    (1170, 124, 92, -11), (1218, 131, 96, -12), (1260, 142, 104, -15), (1300, 147, 113, -20),
    (1340, 148, 118, -22)])


def manicure(body):
    """Project short nail plates onto the posed GNM 4.0 fingertips after the neck weld."""
    anchors = np.array([[22268, 22272, 22275], [22573, 22157, 22699], [22770, 22924, 22925],
                        [22978, 23125, 23135], [23301, 23192, 23350]])
    enamel = material('Rose nail lacquer', (.554, .259, .218), .26)
    enamel.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = .51
    edge = material('Free edge', (.68, .449, .361), .25)
    skin = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
    verts = body.data.vertices
    vertices, faces, slots = [], [], []
    for hand in (anchors, anchors + 5657):
        for (root, mid, tip), radius in zip(hand, (4.72, 3.68, 3.57, 3.28, 2.94)):
            base, point = np.array(verts[root].co), np.array(verts[tip].co)
            length = point - base
            normal = unit(np.array(verts[mid].normal) + np.array(verts[root].normal))
            lateral = unit(np.cross(normal, length))
            for i, t in enumerate(np.linspace(-1, 1, 23)):
                for j, u in enumerate(np.linspace(-1, 1, 17)):
                    along = t * (1 - (.21 if t < 0 else .13) * u ** 4)
                    span = u * radius * (1 - .16 * t ** 4)
                    sample = base + (.63 + .61 * along) * length + .001 * span * lateral
                    surface, outward, _, _ = skin.find_nearest(sample)
                    height = .00008 + .00031 * (1 - u ** 4) * (1 - t ** 4)
                    vertices.append(surface + outward * float(height))
                    k = len(vertices) - 1
                    if i and j:
                        faces.append((k - 18, k - 1, k, k - 17))
                        slots.append(int(t > .86))
    mesh = bpy.data.meshes.new('Nail plates')
    mesh.from_pydata(vertices, [], faces, shade_flat=False)
    mesh.materials.append(enamel)
    mesh.materials.append(edge)
    mesh.polygons.foreach_set('material_index', np.asarray(slots, 'i'))
    nails = bpy.data.objects.new(mesh.name, mesh)
    nails.modifiers.new('Nail thickness', 'SOLIDIFY').thickness = .00038
    bpy.context.scene.collection.objects.link(nails)


def skirt_surface(a, z, offset=0):
    radius, depth, center = outline(z)
    fall = np.clip((1115 - z) / 680, 0, 1)
    front = ease((cos(a) - .1) / .65)
    ripple = a + .055 * sin(4 * a + fall) + .043 * sin(7 * a - 2 * fall) + .08 * fall
    drape = (8.5 * sin(13 * ripple) + 5.2 * cos(19 * ripple - fall) + 3.8 * sin(23 * a + .6)) * fall
    drape += 5 * sin(5 * a + 1.8 * fall) * ease(fall * 1.6)
    gather = ease((1118 - 56 * abs(sin(a)) - z) / 49)
    for origin, lean, amplitude in ((-.16, -.58, 9), (-.055, -.26, 13), (.045, .12, 12), (.13, .52, 9)):
        pleat = (a - origin - lean * fall - .032 * sin(5 * fall)) / (.049 + .123 * fall)
        drape += amplitude * fold(pleat) * gather * (.54 + .46 * ease(fall * 4))
    drape += 4.1 * fold((z - 1018 + 43 * sin(a) - 74 * cos(a)) / 18) * bell((sin(a) - .69) / .35) * front
    drape += 3.4 * fold((z - 998 - 44 * sin(a) - 80 * cos(a)) / 17) * bell((sin(a) + .58) / .4) * front
    drape += offset
    return xyz((radius + drape) * sin(a), center - (depth + drape) * cos(a), z)


def skirt(cut):
    a = np.linspace(-pi, pi, 320, endpoint=False)
    hem = 450 + 12 * cos(a) + 8 * sin(3 * a + .8) - 5 * cos(7 * a) + 2.4 * sin(13 * a)
    cloth = skirt_surface(a, np.linspace(hem, 1170, 196))
    cut.panel('Flared skirt', cloth, cut.silk, wrap=True, thickness=1.6)
    cut.cord('Turned hem', skirt_surface(a, hem + 6, .18), .52, cut.silk)
    cut.cord('Skirt seams', cloth[:, [0, 80, 240]].transpose(1, 0, 2), .63, cut.silk)


neckline = section([
    (0, 0, -97, 1423), (18, 45, -98, 1424), (36, 84, -93, 1427), (47, 105, -87, 1423),
    (58, 123, -81, 1414), (66, 134, -66, 1392), (74, 141, -46, 1374), (82, 144, -22, 1366),
    (92, 145, 12, 1361), (102, 143, 45, 1367), (111, 137, 71, 1387), (122, 128, 89, 1427),
    (133, 109, 96, 1434), (144, 86, 101, 1436), (156, 59, 97, 1435), (168, 30, 89, 1434), (180, 0, 85, 1434)])


shoulder = section([
    (0, 84, -93, 1427, 123, -81, 1414), (.12, 90, -73, 1458, 130, -60, 1456),
    (.23, 98, -53, 1486, 137, -42, 1488), (.34, 105, -33, 1515, 143, -29, 1510),
    (.43, 109, -13, 1534, 147, -10, 1531), (.52, 111, 15, 1546, 148, 15, 1538),
    (.61, 110, 44, 1540, 146, 41, 1532), (.7, 105, 63, 1523, 141, 59, 1515),
    (.81, 98, 82, 1493, 135, 77, 1486), (.92, 91, 93, 1460, 130, 85, 1450),
    (1, 86, 101, 1436, 128, 89, 1427)])


def strap(cut, side, front, back):
    t = np.linspace(0, 1, 100)[:, None]
    u = np.linspace(0, 1, len(front))
    x0, y0, z0, x1, y1, z1 = shoulder(t)
    roll = .88 * sin(pi * u) + .38 * sin(9 * u + 2 * t)
    x = x0 + u * (x1 - x0)
    y = y0 + u * (y1 - y0) - roll * cos(pi * t)
    z = z0 + u * (z1 - z0) + roll * sin(pi * t)
    panel = xyz(side * x, y, z)
    panel += (front - panel[0]) * ease(1 - t / .15)[..., None] + (back - panel[-1]) * ease((t - .85) / .15)[..., None]
    cut.panel('Shoulder strap', panel, cut.silk, reverse=side < 0, thickness=2.1)
    cut.cord('Strap binding', panel[:, [0, -1]].transpose(1, 0, 2), .92, cut.silk)
    cut.cord('Shoulder seam', panel[53], .57, cut.silk)


def bodice(cut):
    degrees = np.arange(-180, 180)
    a = np.radians(degrees)
    s, c = sin(a), cos(a)
    top_x, top_y, top_z = neckline(abs(degrees))
    z = np.linspace(1158, top_z, 124)
    radius, depth, center = outline(z)
    tension = ease((z - 1215) / 110)
    rise = np.clip((z - 1340) / (top_z - 1340), 0, 1)
    x = radius * s + (top_x * np.sign(a) - radius * s) * ease(rise)
    y = center - depth * c * (1 + .38 * s ** 2 * tension)
    y += (top_y - y) * rise ** 1.52 + 15 * sin(pi * rise) * ease(-c / .47) * ease(abs(s) / .76)
    shaping = ease((z - 1195) / 32) * ease((top_z - z) / 33)
    front = ease((c + .18) / .47)
    drape = 4.2 * fold((z - 1251 - 20 * s + 18 * c) / 13) * bell((s + .63) / .48)
    drape += 6.5 * fold((z - 1246 + 37 * s - 25 * c) / 12) * bell((s - .7) / .37)
    drape += 4.7 * fold((z - 1277 + 34 * s - 30 * c) / 14) * bell((s - .8) / .36)
    drape += 5.2 * fold((z - 1268 - 30 * s - 8 * c) / 16) * bell((s + .84) / .41)
    drape += 2.2 * fold((z - 1316 + 34 * c) / 17) * s ** 4
    drape += (1.7 * sin(28 * a + z / 32) + 1.2 * sin(39 * a - z / 29)) * bell((z - 1216) / 46) * s ** 2
    dart = abs(a) - .45 - .18 * ease((z - 1310) / 118)
    drape -= 1.6 * bell(dart / .043) + 2.3 * bell(s / .26) * tension * front
    drape *= shaping
    panel = xyz(x + drape * s, y - drape * c, z)
    cut.panel('Fitted bodice', panel, cut.silk, wrap=True, thickness=1.9)
    cut.cord('Square neckline', panel[-1], 1, cut.silk)
    cut.cord('Centre back seam', panel[:, 0], .72, cut.silk)
    for side in (-1, 1):
        angles = np.arange(36, 59)
        start = 180 + side * angles
        end = 180 + side * (180 - angles)
        strap(cut, side, panel[-1, start], panel[-1, end])
        index = 180 + side * np.degrees(.45 + .18 * ease((panel[:, start[0], 2] - 1310) / 118))
        i = index.astype(int)
        rows = np.arange(len(panel))
        seam = panel[rows, i] + (index - i)[:, None] * (panel[rows, i + 1] - panel[rows, i])
        cut.cord('Princess seam', seam, .62, cut.silk)
    band = np.linspace(1155, 1206, 29)[:, None] + 4 * sin(2 * a + .52)
    cut.panel('Faced waist', skirt_surface(a, band, 3.3), cut.satin, wrap=True, thickness=2.4)


def belts(cut, metal):
    for side in (-1, 1):
        a = np.linspace(-.75, pi, 260)
        t = np.linspace(-1, 1, 23)[:, None]
        height = 1134 - 73 * sin(np.minimum(a, pi / 2)) + 7 * ease((a - 1.74) / 1.4)
        z = height + 21 * t
        rise = 3.4 + (3.1 if side > 0 else 0) * bell(a / .52) + .65 * (1 - t ** 2)
        panel = skirt_surface(side * a, z, rise * ease((1165 - z) / 18))
        cut.panel('Crossed waist strap', panel, cut.satin, reverse=side < 0, thickness=2.7)
        cut.cord('Belt edges', panel[[0, -1]], .72, cut.satin)
        i = np.argmin(abs(a - .97))
        center = panel[11, i]
        along = unit(panel[11, i + 1] - center)
        normal = side * unit(np.cross(along, panel[12, i] - center))
        theta = np.linspace(0, 2 * pi, 32, endpoint=False)[:, None]
        phi = np.linspace(-.4, pi / 2, 14)[:, None, None]
        ring = cos(theta) * along + sin(theta) * np.cross(normal, along)
        cut.panel('Silver stud', center + 3.1 * cos(phi) * ring + 2.9 * sin(phi) * normal, metal, wrap=True)


class Atelier(evening.Atelier):
    def mesh(self, name, points, faces, mat, thickness=0):
        if mat == self.skin:
            center = points.mean(axis=1, keepdims=True)
            heel = .5 - .5 * cos(np.linspace(0, 2 * pi, points.shape[1], endpoint=False))
            arch = .31 * bell((points[..., 2] - 76) / 32) * heel
            points = points + (center - points) * arch[..., None]
        return super().mesh(name, points, faces, mat, thickness)


def dress(options, skin):
    """Add the dress, bangle, lower legs and heels to the upper body returned by collar()."""
    cut = Atelier(options.get('width', 1.), skin)
    metal = material('Pale silver', (.68, .59, .49), .23)
    metal.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1
    skirt(cut)
    bodice(cut)
    belts(cut, metal)
    a = np.linspace(0, 2 * pi, 112)
    wrist = xyz(-220 + 23.8 * sin(a), -31 - 27.1 * cos(a), 946 + 5 * sin(a) + 6 * cos(a))
    cut.cord('Slim bangle', wrist, 1.9, metal)
    for side in (-1, 1):
        evening.shoes(cut, side)
    return cut.objects
