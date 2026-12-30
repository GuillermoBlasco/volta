"""Turns Linus Ekenstam's model of his studio into what the game loads. See docs/LINUS.md.

    blender -b --python-exit-code 1 -P tools/linus/bake.py -- Studio-OAK-v16.glb public/data/linus [samples]

Writes workshop.bin (all of it, with the light worked out at every corner) and outside.bin (what the city shows from afar).
Blender counts x into the plot, y to the left and z up. The game counts u to the right, height, and w into the plot: game().
"""
import bpy, bmesh, gzip, json, math, os, random, struct, sys
import numpy as np
from mathutils import Matrix, Vector

SRC, OUT, *REST = sys.argv[sys.argv.index('--') + 1:]
SAMPLES = int(REST[0]) if REST else 1536
LONGER, GATE = 2.0, 22.2
GRID = 0.4
random.seed(5)


def game(co):
    """Points of the model in the frame of the plot, whose third axis runs towards the street."""
    return np.stack([4 - co[:, 1], co[:, 2], -(co[:, 0] + GATE)], 1)


PLAIN, WOOD, PLASTER, CLOTH, SLATE, LEAF, PAVING, GLOW, TURF, SCREEN, SKYLIGHT = range(11)
KINDS = [
    ('corrugated rooflight', SKYLIGHT), ('skylight warm', SKYLIGHT), ('warm bulb glass', GLOW), ('festoon glass', GLOW), ('warm diffuser', GLOW), ('Monitor muted', SCREEN), ('patio artificial turf', TURF),
    ('Slate floor', SLATE), ('microcement', SLATE), ('paving', PAVING), ('low roof', PAVING), ('perimeter edging', PAVING), ('walnut', WOOD), ('timber', WOOD), ('oak', WOOD), ('plywood', WOOD), ('teak', WOOD), ('bamboo', WOOD),
    ('Limewash', PLASTER), ('plaster', PLASTER), ('painted walls', PLASTER), ('faded blue', PLASTER),
    ('upholstery', CLOTH), ('cushions', CLOTH), ('pillow', CLOTH), ('Rug', CLOTH), ('rug', CLOTH), ('linen', CLOTH), ('carpet', CLOTH),
    ('oliage', LEAF), ('growth', LEAF), ('paradise green', LEAF), ('Petals', LEAF), ('blooms', LEAF),
]
CLEAR = {'Clear architectural glass': 0.10, 'fluted polycarbonate': 0.55, 'smoked clear glass': 0.35, 'skylight warm translucent': 0.75}
STRUCTURE = (
    'Annex', 'Additional bay', 'Kitchen gable', 'Opposite gable', 'Rear bay', 'Revised entrance', 'Main hall', 'Mezzanine', 'Extended mezzanine', 'Stair', 'Open stair', 'Industrial entrance', 'Personnel', 'Old structural', 'Truss',
    'Longitudinal', 'Corrugated', 'Crane', 'Circular crane', 'Workshop curtain', 'Workshop pod', 'Workshop east', 'Hidden', 'Historic', 'Existing slate', 'Floor structural', 'Rear floor', 'Entrance', 'Roller', 'Island', 'Sink run', 'Run ',
    'Upstairs • fitted', 'Upstairs desk • raised', 'Upstairs sofa', 'Upstairs cabinet', 'Upstairs stair', 'Upstairs TV', 'Dining table', 'Dining bench', 'Dining rug • 260', 'Lounge chair', 'Scaffold', 'Surfboard', 'Long storage', 'Workshop •', 'Decorative',
    'Patio boundary', 'Patio window', 'Patio workshop', 'Patio •', 'Patio neighboring', 'Patio dining', 'Patio plant', 'Patio festoon', 'Blue arched', 'Straight false', 'Tapered false', 'White side-door', 'Open white', 'Green grout', 'Galvanized', 'Plant ', 'Bird', 'Shed',
)
DROPPED = ('Patio • fine artificial', 'Pitched roof backing', 'Mezzanine skylight • ribs', 'Upstairs cabinet • carcass 01', 'Upstairs cabinet • closed door 01')
FEWER = {
    'Workshop curtains': 0.3, 'Dining bouquet • pink': 0.3, 'Patio festoon • 48': 0.45, 'Patio festoon • sagging': 0.4, 'Patio festoon • dark socket': 0.35, 'Patio festoon • pendant': 0.3, 'Patio • woven': 0.45, 'Patio dining • lavender': 0.3, 'Moccamaster wordmark': 0.3,
    'Vitamix wordmark': 0.3, 'Surfboard • SUPWORLD': 0.6, 'Patio plant': 0.65, 'Patio dining • woven': 0.7, 'Circular crane': 0.35, 'Patio planter': 0.6, 'Workshop festoon • hanging': 0.4, 'Scaffold • slotted': 0.5, 'End plate fixing': 0.2, 'Swivel caster • rubber': 0.4, 'Workshop festoon • warm': 0.5, 'Column shallow': 0.4,
}


SLANTED = ('Truss', 'Rear bay • roof support', 'Scaffold')
WHOLE = ('Existing slate', 'Patio • running', 'Patio • 20 x 8', 'Floor structural', 'Rear floor', 'Additional bay', 'Rear bay • 6', 'Stair clearance • floor', 'Bird', 'Plant', 'Patio plant', 'Patio neighboring', 'Dining bouquet')


def kind_of(name):
    return next((k for word, k in KINDS if word in name), PLAIN)


def finish(m):
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    return dict(color=tuple(b.inputs['Base Color'].default_value)[:3], rough=b.inputs['Roughness'].default_value, metal=b.inputs['Metallic'].default_value, kind=kind_of(m.name), clear=next((v for k, v in CLEAR.items() if k in m.name), None))


def edit(o, f):
    bm = bmesh.new(); bm.from_mesh(o.data); r = f(bm); bm.to_mesh(o.data); bm.free(); return r


def islands(bm):
    seen = set()
    for v in bm.verts:
        if v in seen: continue
        part, todo = [], [v]; seen.add(v)
        while todo:
            q = todo.pop(); part.append(q)
            for e in q.link_edges:
                w = e.other_vert(q)
                if w not in seen: seen.add(w); todo.append(w)
        yield part


def lids(o, inset=0.0):
    """Every loose piece becomes one level sheet as large as its top: tiles, and the threads at the ends of a rug."""
    def f(bm):
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); L = []
        for p in islands(bm):
            a, b = [min(v.co[i] for v in p) for i in range(3)], [max(v.co[i] for v in p) for i in range(3)]
            L.append((a, b, p[0].link_faces[0].material_index))
        bm.clear()
        for a, b, m in L:
            x0, x1, y0, y1 = a[0] + inset, b[0] - inset, a[1] + inset, b[1] - inset
            q = bm.faces.new([bm.verts.new(c) for c in ((x0, y0, b[2]), (x1, y0, b[2]), (x1, y1, b[2]), (x0, y1, b[2]))]); q.material_index = m; q.normal_update()
    edit(o, f)


def chamfered(o):
    """The many boxes with finely rounded edges get one bevel instead of three. Boxes that do not lie along the axes stay as they are."""
    co = np.array([v.co for v in o.data.vertices]); a, b = co.min(0), co.max(0); d = b - a
    if len(o.data.polygons) != 188 or min(d) < 1e-4: return
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); full = abs(bm.calc_volume()); bm.free()
    if full < 0.93 * d[0] * d[1] * d[2]: return
    def f(bm):
        m = bm.faces[:][0].material_index; bm.clear(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector([(a[i] + b[i]) / 2 + v.co[i] * d[i] for i in range(3)])
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(0.012, min(d) * 0.16), segments=1, affect='EDGES', profile=0.5)
        for q in bm.faces: q.material_index = m; q.smooth = True
    edit(o, f)
    w = o.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = False


def rod(o):
    """Tubes of forty sides become tubes of ten, with a ring of corners in every metre."""
    if len(o.data.polygons) != 156: return False
    co = np.array([v.co for v in o.data.vertices]); mid = co.mean(0); way = np.linalg.svd(co - mid, full_matrices=False)[2][0]; along = (co - mid) @ way; a, b = along.min(), along.max(); wide = np.linalg.norm(co - mid - along[:, None] * way, axis=1); r0, r1 = wide[along < a + 1e-3].max(), wide[along > b - 1e-3].max()
    if b - a < 5 * max(r0, r1) or max(r0, r1) > 0.09 or wide.max() > 1.02 * max(r0, r1): return False
    def f(bm):
        m = bm.faces[:][0].material_index; bm.clear(); n = math.ceil(b - a); side = Vector(way).to_track_quat('Z', 'Y'); rings = []
        for i in range(n + 1):
            k = i / n; q = Vector(mid + way * (a + (b - a) * k)); rings.append([bm.verts.new(q + side @ Vector((math.cos(t * math.tau / 10), math.sin(t * math.tau / 10), 0)) * (r0 + (r1 - r0) * k)) for t in range(10)])
        for x, y in zip(rings, rings[1:]):
            for t in range(10): q = bm.faces.new([x[t], x[(t + 1) % 10], y[(t + 1) % 10], y[t]]); q.smooth = True; q.material_index = m
        for q in (bm.faces.new(rings[0][::-1]), bm.faces.new(rings[-1])): q.material_index = m; q.smooth = False; [setattr(e, 'smooth', False) for e in q.edges]
    edit(o, f); return True


def fewer(o, k):
    edit(o, lambda bm: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k


def cut(o, step=GRID, ways=(0, 1, 2)):
    """Long faces get corners every half metre, where the light can be kept. What is thin is cut across only, every metre."""
    co = np.array([v.co for v in o.data.vertices]); a, b = co.min(0), co.max(0)
    if sorted(b - a)[1] < 0.16 or o.name.startswith(SLANTED): ways, step = (int(np.argmax(b - a)),), 1
    def f(bm):
        for i in ways:
            if b[i] - a[i] < step * 1.5: continue
            n = Vector([float(i == j) for j in range(3)]); k = math.floor(a[i] / step) + 1
            while k * step < b[i] - 0.03:
                if k * step > a[i] + 0.03: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * (k * step + 0.013), plane_no=n, dist=1e-4)
                k += 1
    edit(o, f)


def turn(o, way):
    """Single sheets face the room, for it is their front that is lit."""
    edit(o, lambda bm: [q.normal_flip() for q in bm.faces if q.normal.dot(Vector(way)) < 0])


def outward(o):
    """Some solid pieces of the model are inside out, which only shows when their light is worked out."""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); wrong = all(e.is_manifold for e in bm.edges) and bm.calc_volume(signed=True) < 0; bm.free()
    if wrong: o.data.flip_normals()
    return wrong


def shape(name, verts, faces, material):
    m = bpy.data.meshes.new(name); m.from_pydata(verts, [], faces); m.materials.append(material); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free(); return o


def slab(name, ring, way, material):
    """A flat ring of points, pushed along way."""
    n, w = len(ring), Vector(way); P = [Vector(p) for p in ring]
    return shape(name, P + [p + w for p in P], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], material)


def box(name, x, y, z, material):
    return slab(name, [(x[0], y[0], z[0]), (x[1], y[0], z[0]), (x[1], y[1], z[0]), (x[0], y[1], z[0])], (0, 0, z[1] - z[0]), material)


def plain(name, color, rough=0.9, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m


bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
scene = bpy.context.scene
objects = [o for o in scene.objects if o.type == 'MESH']
for o in objects:
    M = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(M)
    if M.determinant() < 0: o.data.flip_normals()
    o.matrix_world = Matrix.Identity(4)
for o in list(scene.objects):
    if o.type != 'MESH' or o.name.startswith(DROPPED): bpy.data.objects.remove(o)
objects = [o for o in scene.objects if o.type == 'MESH']
print('inside out:', sorted({o.name.split('.')[0] for o in objects if outward(o)}))
by = lambda *start: [o for o in objects if o.name.startswith(start)]


def patio():
    """Two metres more between the gate and the first door; one leaf of the gate pushed behind the other."""
    for o in by('Patio boundary', 'Patio • 20 x 8', 'Patio neighboring'):
        for v in o.data.vertices:
            if v.co.x < -19: v.co.x -= LONGER
    for o in by('Patio • running bond'):
        def f(bm):
            halves = [q for q in bm.faces if q.calc_center_median().x < -19.85]; row = [q for q in bm.faces if q.calc_center_median().x < -20 + LONGER + 0.15]; more = bmesh.ops.duplicate(bm, geom=row)['geom']
            bmesh.ops.translate(bm, verts=[v for v in more if isinstance(v, bmesh.types.BMVert)], vec=(-LONGER, 0, 0)); bmesh.ops.delete(bm, geom=halves, context='FACES')
        edit(o, f)
    for o in by('Patio neighboring'):
        left = max(v.co.y for v in o.data.vertices) > 4
        edit(o, lambda bm: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 8.42 if left else -0.42, 0), plane_no=(0, 1 if left else -1, 0), clear_outer=True))
    for o in by('Patio boundary • far gate', 'Patio boundary • gate horizontal'):
        for v in o.data.vertices: v.co.y *= 0.5
        leaf = o.copy(); leaf.data = o.data.copy(); leaf.name = o.name + ' pushed'; scene.collection.objects.link(leaf); objects.append(leaf)
        for v in leaf.data.vertices: v.co.x += 0.17


patio()
for o in by('Upstairs cabinets • timber top'):
    for v in o.data.vertices:
        if v.co.x < 11: v.co.x += 0.69
for o in by('Original sign letter', 'Sign baseline'): o.data.transform(Matrix.Translation((0, 0.006, 0)))
for o in by('Upstairs round table • glass top'): o.data.materials.clear(); o.data.materials.append(bpy.data.materials['Review Side table light grey'])
JOINT = plain('joint', (0.02, 0.02, 0.018))
for o in by('Floor structural', 'Rear bay • 6', 'Stair clearance • floor', 'Additional bay', 'Rear floor', 'Patio • 20 x 8'): o.data.materials.clear(); o.data.materials.append(JOINT)
for o in by('Existing slate'): lids(o)
for o in by('Dining rug • cotton'): lids(o)
for o in by('Mezzanine • sloped', 'Rear bay • roof continuation', 'Workshop east roof'): turn(o, (0, 0, -1))
for o in by('Kitchen gable upper'): turn(o, (0, 1, 0))
for o in objects:
    k = next((v for p, v in FEWER.items() if o.name.startswith(p)), None)
    if k: fewer(o, k)
    elif not rod(o):
        chamfered(o)
        if 'orrugated metal' in o.name: cut(o, 1, (0,))
        elif 'gate horizontal' in o.name: cut(o, 2, (1,))
        elif not o.name.startswith(WHOLE): cut(o)
for o in by('Workshop curtains'): cut(o, 0.6)
WALL, TOP, STRIP, SHED = plain('render', (0.56, 0.54, 0.48)), plain('sheet', (0.30, 0.31, 0.29), 0.7), plain('strip', (0.52, 0.52, 0.44), 0.35), plain('low roof', (0.30, 0.17, 0.115))
SEAL = plain('party', (0.42, 0.38, 0.32))
UP = (0, 0, 1)


def roof(x0, z0, x1, z1, y0, y1, material=TOP, thick=0.05):
    """A sloping sheet from one eave line to another; y0 and y1 as Blender counts them."""
    return slab('roof', [(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)], (0, 0, thick), material)


def outside():
    L = []; add = L.append
    fall, ridge = 0.3455, 6.80
    left, right = (lambda x: ridge - (5.5 - x) * fall), (lambda x: ridge - (x - 5.5) * fall)
    add(roof(-0.5, left(-0.5), 5.5, ridge, -1.12, 11.45)); add(roof(4.5, left(4.5), 5.5, ridge, 11.45, 17.45))
    add(roof(5.5, ridge, 9.98, right(9.98), -1.12, 6.0)); add(roof(5.5, ridge, 11, right(11), 6.0, 17.45)); add(roof(11, right(11), 12.2, 4.84, 6.3, 17.45))
    for y in (3.32, 7.17):
        add(roof(0.4, left(0.4) + 0.05, 5.3, left(5.3) + 0.05, y - 0.5, y + 0.5, STRIP, 0.02)); add(roof(5.7, right(5.7) + 0.05, 9.7, right(9.7) + 0.05, y - 0.5, y + 0.5, STRIP, 0.02))
    office = lambda x: 5.17 - (x - 9.9) * 0.1507
    for x0, x1, y0, y1 in ((9.86, 12.5, -0.6, 6.4), (14.9, 17.4, 1.6, 6.4), (14.9, 15.8, -0.6, 1.6), (9.86, 11.27, -1.12, -0.6), (12.5, 14.9, -0.6, 2.3), (12.5, 14.9, 4.7, 6.4)): add(roof(x0, office(x0), x1, office(x1), y0, y1, WALL, 0.07))
    add(roof(12.45, office(12.45) + 0.08, 14.95, office(14.95) + 0.08, 2.25, 4.75, STRIP, 0.03))
    side = [(-0.36, 0), (11.2, 0), (11.2, 4.95), (9.9, 5.26), (5.5, 6.84), (-0.36, 4.82)]
    add(slab('side', [(x, -0.94, z) for x, z in side], (0, -0.07, 0), WALL))
    add(slab('annex right', [(x, -0.51, z) for x, z in ((11.2, 0), (15.76, 0), (15.76, 4.32), (11.2, 5.02))], (0, -0.06, 0), WALL)); add(box('annex step', (11.2, 11.26), (-1.0, -0.5), (0, 4.95), WALL))
    add(box('annex far', (17.31, 17.37), (1.64, 6.37), (0, 4.06), WALL)); add(box('annex notch', (15.71, 15.77), (-0.57, 1.7), (0, 4.3), WALL)); add(box('annex return', (15.71, 17.37), (1.63, 1.69), (0, 4.05), WALL))
    add(slab('annex left', [(x, 6.31, z) for x, z in ((12.06, 0), (17.37, 0), (17.37, 4.05), (12.06, 4.86))], (0, 0.06, 0), WALL)); add(box('hall far', (12.06, 12.12), (6.31, 17.37), (0, 4.86), WALL))
    back = [(4.63, 0), (12.12, 0), (12.12, 4.86), (11, 4.9), (5.5, 6.8), (4.63, 6.5)]
    add(slab('rear', [(x, 17.31, z) for x, z in back], (0, 0.06, 0), WALL)); add(box('rear left', (4.63, 4.69), (11.31, 17.37), (0, 6.5), WALL))
    add(slab('left', [(x, 11.31, z) for x, z in ((-0.36, 0), (4.69, 0), (4.69, 6.5), (-0.36, 4.82))], (0, 0.06, 0), WALL)); add(box('brow', (-0.37, -0.29), (-1.0, 11.37), (4.68, 4.95), WALL)); add(box('corner', (-0.36, 0), (-1.0, 0.02), (0, 4.8), WALL)); add(box('front left', (-0.36, -0.31), (8.2, 11.37), (0, 4.8), WALL))
    add(box('party right', (-GATE + 0.1, -0.36), (-0.52, -0.46), (0, 4.6), SEAL)); add(box('party left', (-GATE + 0.1, -0.36), (8.44, 8.5), (0, 4.6), SEAL))
    for ring in (
        [(-0.35, -1.05), (16.39, -1.3), (16.42, -8.27), (16.92, -8.21), (17.06, -17.2), (0.54, -17.73), (0.61, -7.94), (-0.39, -7.99)],
        [(9.2, 21.54), (18.96, 21.68), (19.59, -1.45), (16.39, -1.3), (15.82, -1.2), (15.82, 1.58), (17.42, 1.58), (17.42, 6.42), (12.17, 6.42), (12.17, 17.42), (9.2, 17.42)],
        [(-0.1, 16.89), (0.96, 17.26), (4.6, 17.35), (4.6, 11.42), (-0.4, 11.42)],
    ):
        n = len(ring); area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])); ring = ring if area > 0 else ring[::-1]
        add(slab('shed', [(x, y, -0.3) for x, y in ring], (0, 0, 4.0), SEAL)); add(slab('shed top', [(x, y, 3.7) for x, y in ring], (0, 0, 0.04), SHED))
        for (ax, ay), (bx, by_) in zip(ring, ring[1:] + ring[:1]):
            d = Vector((bx - ax, by_ - ay, 0)); l = d.length; e = Vector((-d.y, d.x, 0)) / l * 0.18
            if l > 0.3: add(slab('rim', [Vector((ax, ay, 3.7)), Vector((bx, by_, 3.7)), Vector((bx, by_, 3.7)) + e, Vector((ax, ay, 3.7)) + e], (0, 0, 0.42), WALL))
    for o in L:
        if o.name.startswith(('shed', 'side', 'party', 'roof')): cut(o, 1.5)
    return L


STANDS_IN = ('Patio boundary', 'Patio window', 'Patio workshop', 'Patio • 20', 'Patio • 4 m', 'Revised entrance', 'Industrial entrance', 'Personnel door lintel', 'Entrance steel', 'Patio planter')
copies = []
for o in by(*STANDS_IN):
    if 'ribs' in o.name: continue
    q = o.copy(); q.data = q.data.copy(); q.name = 'far ' + o.name; scene.collection.objects.link(q); m = q.modifiers.new('p', 'DECIMATE'); m.decimate_type = 'DISSOLVE'; copies.append(q)
dark = plain('room behind glass', (0.03, 0.032, 0.03), 0.12); copies.append(box('far pane', (-0.1, -0.06), (0.75, 4.25), (0, 4.2), dark)); copies.append(box('far door', (-0.1, -0.06), (4.75, 5.7), (0, 2.2), dark))
skins = outside()
def lamp(at, watts, size=0.05, kind='POINT', down=False):
    l = bpy.data.lights.new('lamp', kind); l.energy = watts
    if kind == 'SPOT': l.spot_size, l.spot_blend = math.radians(140), 0.6
    l.shadow_soft_size = size; o = bpy.data.objects.new('lamp', l); o.location = at; scene.collection.objects.link(o); lamps.append(o)


lamps = []
middle = lambda o: sum((Vector(c) for c in o.bound_box), Vector()) / 8
for o in by('Patio festoon • 48'):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    for p in islands(bm): lamp(sum((v.co for v in p), Vector()) / len(p), 5)
    bm.free()
for o in by('Workshop festoon • warm bulb'): lamp(middle(o), 6)
for o in by('Galvanized industrial pendant'): lamp(middle(o) + Vector((0, 0, -0.25)), 520, 0.08, 'SPOT')
for o in by('Upstairs floor lamp • shade'): lamp(middle(o), 60, 0.1)
for o in by('Upstairs cabinet lamp • glowing'): lamp(middle(o) + Vector((0, 0, 0.1)), 8)
for o in by('Dining lamp • warm'): lamp(middle(o) + Vector((0, 0, -0.1)), 5)
for at in ((13.2, 2.6, 2.1), (8.5, 0.4, 2.0), (13.2, 5.2, 2.1)): lamp(at, 14)
lamp((8.2, 13.6, 4.2), 45); lamp((7.8, 14.6, 2.2), 6); lamp((3.1, 9.4, 2.3), 6)


def shaded(m, f):
    """For the bake every surface is dull and every pane an opening, whatever it is in the game."""
    t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial')
    if f['clear'] is not None: b = t.nodes.new('ShaderNodeBsdfTransparent'); b.inputs[0].default_value = (*[1 - f['clear'] * 0.6] * 3, 1)
    elif f['kind'] == GLOW: b = t.nodes.new('ShaderNodeBsdfTransparent')
    else: b = t.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value = (*[max(0.02, c) for c in f['color']], 1)
    t.links.new(b.outputs[0], out.inputs[0]); return t, b, out


finishes = {m.name: finish(m) for m in bpy.data.materials if m.use_nodes and any(n.type == 'BSDF_PRINCIPLED' for n in m.node_tree.nodes)}
strips = []
for m in bpy.data.materials:
    if m.name not in finishes: continue
    t, b, out = shaded(m, finishes[m.name])
    if 'corrugated rooflight' in m.name or m.name == 'strip':
        e, s = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeAddShader'); t.links.new(b.outputs[0], s.inputs[0]); t.links.new(e.outputs[0], s.inputs[1]); t.links.new(s.outputs[0], out.inputs[0]); strips.append(e)
town = plain('town', (0.4, 0.37, 0.32)); shaded(town, dict(clear=None, kind=PLAIN, color=(0.4, 0.37, 0.32)))
houses = [box('Shed town', x, y, z, town) for x, y, z in (((-22.05, -5.45), (8.42, 17), (-0.2, 15.4)), ((-5.45, -0.4), (8.42, 17), (-0.2, 4.4)), ((-22.2, -0.4), (-9, -0.55), (-0.2, 4.4)), ((-50, -30), (-30, 30), (-0.2, 12)))]
houses.append(box('Shed ground', (-60, 40), (-40, 40), (-0.6, -0.4), town))

BAKED = 'baked'


def join(name, L):
    """Modifiers are carried out, then all becomes one mesh."""
    g = bpy.context.evaluated_depsgraph_get(); M = []
    for o in L:
        m = bpy.data.meshes.new_from_object(o.evaluated_get(g), preserve_all_data_layers=True, depsgraph=g)
        q = bpy.data.objects.new(o.name, m); scene.collection.objects.link(q); M.append(q)
    for o in L: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for q in M: q.select_set(True)
    bpy.context.view_layer.objects.active = M[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o


panes = [o for o in objects if any(finishes[s.material.name]['clear'] is not None for s in o.material_slots)]
solid = [o for o in objects if o not in panes]
big = [o for o in solid if o.name.startswith(STRUCTURE)]
small = [o for o in solid if o not in big]
print('objects', len(big), len(small), len(panes))
parts = {'big': join('big', big), 'small': join('small', small), 'glass': join('glass', panes)}
far = join('far', copies); far.hide_render = True
skin = join('skin', skins)

scene.render.engine = 'CYCLES'; prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'METAL' if sys.platform == 'darwin' else 'NONE'; prefs.get_devices()
for d in prefs.devices: d.use = True
C = scene.cycles; C.device = 'GPU' if sys.platform == 'darwin' else 'CPU'; C.samples = SAMPLES; C.use_denoising = False; C.max_bounces = 10; C.diffuse_bounces = 8; C.transparent_max_bounces = 24; C.sample_clamp_indirect = 8
world = bpy.data.worlds.new('sky'); scene.world = world; world.use_nodes = True; sky = world.node_tree.nodes['Background']; sky.inputs[0].default_value = (1, 1, 1, 1)
suns = []
for azimuth, height in ((105, 28), (140, 44), (175, 50), (210, 42), (245, 26)):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = math.pi / 5; l.angle = 0.02; o = bpy.data.objects.new('sun', l); scene.collection.objects.link(o)
    a, h = math.radians(azimuth - 28.13), math.radians(height); way = Vector((math.cos(a) * math.cos(h), -math.sin(a) * math.cos(h), math.sin(h))); o.rotation_euler = way.to_track_quat('Z', 'Y').to_euler(); suns.append(o)

BOTH = {'DIRECT', 'INDIRECT'}
PASSES = {'day': (1.0, 0.42, (), BOTH), 'sun': (0.0, 0.0, suns, {'INDIRECT'}), 'lamp': (0.0, 0.0, lamps, BOTH), 'sheets': (0.0, 0.2, (), BOTH)}
light = {}
for name, (bright, through, on, what) in PASSES.items():
    sky.inputs[1].default_value = bright
    for e in strips: e.inputs[1].default_value = through
    for o in suns + lamps: o.hide_render = o not in on
    for part in [parts['big'], parts['small'], skin, far]:
        me = part.data; far.hide_render = part is not far
        for q in parts.values(): q.hide_render = part is far
        if BAKED in me.color_attributes: me.color_attributes.remove(me.color_attributes[BAKED])
        me.color_attributes.new(BAKED, 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = me.color_attributes[BAKED]
        bpy.ops.object.select_all(action='DESELECT'); part.select_set(True); bpy.context.view_layer.objects.active = part
        bpy.ops.object.bake(type='DIFFUSE', pass_filter=what, target='VERTEX_COLORS')
        v = np.empty(len(me.loops) * 4, np.float32); me.color_attributes[BAKED].data.foreach_get('color', v); light[part.name, name] = v.reshape(-1, 4)[:, :3].mean(1)
        print(name, part.name, 'corners', len(me.loops), 'middle', np.round(np.percentile(light[part.name, name], [10, 50, 90, 99]), 3))

for o in (parts['big'], parts['small'], skin, far): light[o.name, 'sun'] += light.pop((o.name, 'sheets'))
KEPT = 'day', 'sun', 'lamp'
LAMPS = 1.0 / max(1e-6, float(np.percentile(light['big', 'lamp'], 97)))


def corners(o):
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles); T = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('loops', T); M = np.empty(n, np.int32); me.loop_triangles.foreach_get('material_index', M)
    V = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', V); P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); N = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', N)
    F = [finishes.get(s.name) for s in me.materials]; M = np.repeat(M, 3); pick = lambda k: np.array([f[k] for f in F], np.float32)[M]
    tile = np.repeat(np.isin([f['kind'] for f in F], (SLATE, PAVING))[np.array([q.material_index for q in me.polygons])], [q.loop_total for q in me.polygons])[:, None]
    K = np.concatenate([np.round(P.reshape(-1, 3)[V] * np.where(tile, 25, 2000)), np.round(N.reshape(-1, 3) * 8)], 1).astype(np.int32); _, same = np.unique(K, axis=0, return_inverse=True); same = same.ravel(); many = np.bincount(same)
    light_at = [np.bincount(same, light[o.name, k]) / many for k in KEPT] if (o.name, 'day') in light else None
    if light_at:
        t = same[T].reshape(-1, 3); a, b = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]], t[:, [1, 0]], t[:, [2, 1]], t[:, [0, 2]]]).T; known = sum(light_at) > 2e-4
        for _ in range(8):
            use = known[b] & ~known[a]; n = np.bincount(a[use], minlength=len(known)); new = n > 0
            for l in light_at: l[new] = np.bincount(a[use], l[b[use]], minlength=len(known))[new] / n[new]
            known |= new
        light_at = [l[same] for l in light_at]
        if o.name == 'skin': light_at = [np.maximum(l, least) for l, least in zip(light_at, (0.15, 0.03, 0))]
    N = N.reshape(-1, 3)[T]; normal = np.stack([-N[:, 1], N[:, 2], -N[:, 0]], 1); L = light_at or [np.full(len(V), dim) for dim in (0.12, 0.02, 0.1 / LAMPS)]
    return dict(position=game(P.reshape(-1, 3)[V[T]]), normal=normal, color=np.array([f['color'] for f in F], np.float32)[M], rough=pick('rough'), metal=pick('metal'), kind=pick('kind'), clear=np.array([f['clear'] or 0 for f in F], np.float32)[M], light=np.stack([l[T] for l in L], 1))


def byte(a): return np.clip(np.round(a * 255), 0, 255).astype(np.uint8)




def pack(c, box):
    lo, size = box; q = np.clip(np.round((c['position'] - lo) / size * 65535), 0, 65535).astype(np.uint16); n = np.clip(np.round(c['normal'] * 127), -127, 127).astype(np.int8)
    light = np.sqrt(np.clip(c['light'] * [1, 2, LAMPS], 0, 1)); k = c['kind'].astype(np.int16)
    row = np.concatenate([q.view(np.uint8).reshape(-1, 6), k.view(np.uint8).reshape(-1, 2), n.view(np.uint8).reshape(-1, 3), byte(c['clear'])[:, None], byte(np.sqrt(np.clip(c['color'], 0, 1))), byte(c['rough'])[:, None], byte(light), byte(c['metal'])[:, None]], 1)
    rows, at = np.unique(row, axis=0, return_inverse=True); T = at.reshape(-1, 3); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    first = np.full(len(rows), len(T) * 3, np.int64); np.minimum.at(first, T.ravel(), np.arange(T.size)); order = np.argsort(first, kind='stable'); rank = np.empty_like(order); rank[order] = np.arange(len(order)); used = int((first < T.size).sum())
    return rows[order][:used], rank[T].astype(np.uint32)


def write(name, L):
    """Header length, header, then for each mesh its corners (position 3 x uint16, kind uint16; normal 3 x int8, clearness; root of the colour, roughness; roots of day, sun and lamps, metal) byte by byte, and its triangles. All zipped."""
    P = np.concatenate([c['position'] for _, c in L]); lo, size = P.min(0) - 0.001, np.ptp(P, 0) + 0.002; body, head = b'', dict(lo=lo.tolist(), size=size.tolist(), meshes={})
    for key, c in L:
        rows, T = pack(c, (lo, size)); head['meshes'][key] = dict(corners=len(rows), triangles=len(T), at=len(body)); steps = np.diff(T.ravel().astype(np.int64), prepend=0).astype(np.int32)
        body += np.ascontiguousarray(rows.T).tobytes() + np.ascontiguousarray(steps.view(np.uint8).reshape(-1, 4).T).tobytes(); print(name, key, head['meshes'][key])
    h = json.dumps(head).encode(); os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, name)
    with open(path, 'wb') as f: f.write(gzip.compress(struct.pack('<I', len(h)) + h + body, 9, mtime=0))
    print(path, os.path.getsize(path))


write('workshop.bin', [(k, corners(parts[k])) for k in ('big', 'small', 'glass')])
write('outside.bin', [('skin', corners(skin)), ('far', corners(far))])
