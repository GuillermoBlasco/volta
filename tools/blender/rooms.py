# The rooms behind the windows of homes: models them, and bakes each into pictures that src/facade/homes.js puts together again.
#   blender -b --factory-startup -P tools/blender/rooms.py -- [room ...] [--fast]     then: node tools/rooms.mjs
# A room is a box 4 m wide, 3 m high and 4.2 m deep (x to the right, y into the house, z up), seen from 5 m in front of the glass. For each one, in work/rooms:
#   <room>-paint   its colours without any light
#   <room>-lamps   the light of one lamp in each of red, green and blue, as if everything were white: 0 the ceiling lamp, 1 the lamp by the sofa, bed or worktop, 2 the screen or strip
#   <room>-depth   how far behind the glass each dot lies (red), and where the walls are painted (green)
# Light adds up, so the game can switch and colour the three lamps as it likes without working out any light.
import bpy, math, os, random, sys
import numpy as np

W, H, D, EYE = 4.0, 3.0, 4.2, 5.0
PX, PY, RANGE = 480, 360, 8.0
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'work', 'rooms')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
FAST = '--fast' in args
wanted = [a for a in args if not a.startswith('--')]
MATS, LIGHTS = {}, []


def lin(h):
    c = [(h >> s & 255) / 255 for s in (16, 8, 0)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)


class Mat:
    """A paint whose colour can be baked by itself. tex: ('wood' | 'tiles' | 'check' | 'stripes' | 'cloth' | 'art', second colour, size, axes). lamp: the number of the lamp it glows with."""
    def __init__(self, name, color, rough=.6, metal=0, tex=None, wall=False, lamp=None, power=1.0):
        self.wall, self.lamp, self.power = wall, lamp, power
        m = self.m = bpy.data.materials.new(name)
        m.use_nodes = True
        t = self.t = m.node_tree
        t.nodes.clear()
        self.out, self.bsdf, self.flat = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeBsdfPrincipled'), t.nodes.new('ShaderNodeEmission')
        self.bsdf.inputs['Roughness'].default_value, self.bsdf.inputs['Metallic'].default_value = rough, metal
        rgb = t.nodes.new('ShaderNodeRGB')
        rgb.outputs[0].default_value = lin(color)
        self.col = self.texture(rgb.outputs[0], *tex) if tex else rgb.outputs[0]
        t.links.new(self.col, self.bsdf.inputs['Base Color'])
        pos, sep, div = t.nodes.new('ShaderNodeNewGeometry'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeMath')
        div.operation, div.inputs[1].default_value = 'DIVIDE', D
        t.links.new(pos.outputs['Position'], sep.inputs[0])
        t.links.new(sep.outputs['Y'], div.inputs[0])
        self.deep = t.nodes.new('ShaderNodeCombineColor')
        t.links.new(div.outputs[0], self.deep.inputs[0])
        self.deep.inputs[1].default_value = 1 if wall else 0

    def texture(self, base, kind, second, size, axes='xy'):
        t = self.t
        two = t.nodes.new('ShaderNodeRGB')
        two.outputs[0].default_value = lin(second)
        pos, sep, com = t.nodes.new('ShaderNodeNewGeometry'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeCombineXYZ')
        t.links.new(pos.outputs['Position'], sep.inputs[0])
        for i, a in enumerate(axes):
            t.links.new(sep.outputs[a.upper()], com.inputs[i])
        mix = t.nodes.new('ShaderNodeMixRGB')
        t.links.new(base, mix.inputs[1])
        t.links.new(two.outputs[0], mix.inputs[2])
        if kind == 'tiles':
            n = t.nodes.new('ShaderNodeTexBrick')
            n.offset = .5 if size[1] < size[0] * .6 else 0
            n.inputs['Scale'].default_value = 1
            n.inputs['Mortar Size'].default_value = .006
            n.inputs['Brick Width'].default_value, n.inputs['Row Height'].default_value = size
            n.inputs['Color1'].default_value = n.inputs['Color2'].default_value = (0, 0, 0, 1)
            n.inputs['Mortar'].default_value = (1, 1, 1, 1)
            t.links.new(com.outputs[0], n.inputs['Vector'])
            t.links.new(n.outputs['Color'], mix.inputs[0])
        elif kind == 'check':
            n = t.nodes.new('ShaderNodeTexChecker')
            n.inputs['Scale'].default_value = 1 / size
            n.inputs['Color1'].default_value, n.inputs['Color2'].default_value = (0, 0, 0, 1), (1, 1, 1, 1)
            t.links.new(com.outputs[0], n.inputs['Vector'])
            t.links.new(n.outputs['Color'], mix.inputs[0])
        else:
            n = t.nodes.new('ShaderNodeTexWave' if kind in ('wood', 'stripes') else 'ShaderNodeTexNoise')
            n.inputs['Scale'].default_value = size
            if kind == 'wood':
                n.inputs['Distortion'].default_value, n.inputs['Detail'].default_value = 5, 3
            if kind == 'art':
                n.inputs['Detail'].default_value = 0
            t.links.new(com.outputs[0], n.inputs['Vector'])
            ramp = t.nodes.new('ShaderNodeValToRGB')
            a, b = {'wood': (.1, .9), 'stripes': (.46, .54), 'cloth': (.3, .7), 'art': (.47, .5)}[kind]
            ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = a, b
            t.links.new(n.outputs[0] if kind in ('wood', 'stripes') else n.outputs[0], ramp.inputs[0])
            t.links.new(ramp.outputs[0], mix.inputs[0])
        return mix.outputs[0]

    def show(self, what):
        t = self.t
        if what in ('paint', 'depth'):
            t.links.new(self.col if what == 'paint' else self.deep.outputs[0], self.flat.inputs['Color'])
            self.flat.inputs['Strength'].default_value = 1
        elif self.lamp == what:
            for q in list(self.flat.inputs['Color'].links):
                t.links.remove(q)
            self.flat.inputs['Color'].default_value, self.flat.inputs['Strength'].default_value = (1, 1, 1, 1), self.power
        glows = what in ('paint', 'depth') or self.lamp == what
        t.links.new((self.flat if glows else self.bsdf).outputs[0], self.out.inputs['Surface'])


def mat(name, *a, **k):
    if name not in MATS:
        MATS[name] = Mat(name, *a, **k)
    return MATS[name]


def give(o, m, smooth=False):
    o.data.materials.clear()
    o.data.materials.append(m.m)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def box(x0, y0, z0, x1, y1, z1, m, bevel=.008, turn=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), rotation=(0, 0, turn))
    o = bpy.context.object
    o.scale = (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))
    bpy.ops.object.transform_apply(location=False, rotation=False)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments = min(bevel, .45 * min(o.dimensions)), 3 if bevel > .02 else 2
    return give(o, m, bevel > .02)


def cyl(x, y, z0, z1, r, m, r2=None, n=28):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=z1 - z0, location=(x, y, (z0 + z1) / 2))
    return give(bpy.context.object, m, True)


def rod(a, b, r, m):
    d = [q - p for p, q in zip(a, b)]
    n = math.sqrt(sum(v * v for v in d))
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=r, depth=n, location=[(p + q) / 2 for p, q in zip(a, b)], rotation=(0, math.acos(d[2] / n), math.atan2(d[1], d[0])))
    return give(bpy.context.object, m, True)


def ball(x, y, z, r, m, flat=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=r, location=(x, y, z))
    bpy.context.object.scale[2] = flat
    return give(bpy.context.object, m, True)


def soft(x, y, z, w, d, h, m, turn=0, tilt=0):
    """A cushion, mattress or quilt; z is its underside."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=(tilt, 0, turn))
    o = bpy.context.object
    o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False)
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments = h * .42, 5
    return give(o, m, True)


def light(kind, at, power, lamp, size=.1, to=None, angle=1.2):
    q = bpy.data.lights.new('l', kind)
    q.energy = 0
    if kind == 'AREA':
        q.shape, q.size, q.size_y = 'RECTANGLE', size if not isinstance(size, tuple) else size[0], size if not isinstance(size, tuple) else size[1]
    else:
        q.shadow_soft_size = size
    if kind == 'SPOT':
        q.spot_size, q.spot_blend = angle, .7
    o = bpy.data.objects.new('l', q)
    o.location = at
    if to:
        from mathutils import Vector
        o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    bpy.context.collection.objects.link(o)
    LIGHTS.append((q, lamp, power))


# ---- paints that several rooms share
def white(): return mat('white', 0xece9e2, .5)
def black(): return mat('black', 0x1c1c1e, .4)
def steel(): return mat('steel', 0xb9bbbc, .3, 1)
def brass(): return mat('brass', 0xb48a45, .3, 1)
def oak(): return mat('oak', 0xb98f5f, .5, tex=('wood', 0x9b7147, 2.2, 'yxz'))
def pine(): return mat('pine', 0xd9b98a, .5, tex=('wood', 0xc49f6c, 2.6, 'xzy'))
def walnut(): return mat('walnut', 0x6b472d, .45, tex=('wood', 0x4d311f, 2.4, 'xzy'))
def leaf(): return mat('leaf', 0x3f6a34, .5, tex=('cloth', 0x27471f, 9, 'xyz'))
def clay(): return mat('clay', 0xb0643f, .8)


def shell(floor, wall=None, ceiling=None, back=None, side=None, rose=False, skirting=True):
    """The box itself. back, side: tiles or paper instead of the paint that the game may change."""
    w = wall or mat('wall', 0xdedad0, .9, wall=True)
    box(-W / 2, 0, -.1, W / 2, D, 0, floor, 0)
    box(-W / 2, 0, H, W / 2, D, H + .1, ceiling or mat('ceiling', 0xf0eee8, .95), 0)
    box(-W / 2, D, 0, W / 2, D + .1, H, back or w, 0)
    box(-W / 2 - .1, 0, 0, -W / 2, D, H, side or w, 0)
    box(W / 2, 0, 0, W / 2 + .1, D, H, side or w, 0)
    if skirting:
        for q in ((-W / 2, D - .015, 0, W / 2, D, .09), (-W / 2, 0, 0, -W / 2 + .015, D, .09), (W / 2 - .015, 0, 0, W / 2, D, .09)):
            box(*q, white(), 0)
    if rose:  # the plaster cornice of an old flat
        for q in ((-W / 2, D - .09, H - .1, W / 2, D, H), (-W / 2, -.2, H - .1, -W / 2 + .09, D, H), (W / 2 - .09, -.2, H - .1, W / 2, D, H)):
            box(*q, mat('ceiling', 0xf0eee8, .95), .03)
        cyl(0, 2.1, H - .035, H, .34, mat('ceiling', 0xf0eee8, .95))


def door(x, m, wide=.82):
    box(x - wide / 2 - .07, D - .03, 0, x + wide / 2 + .07, D, 2.14, white())
    box(x - wide / 2, D - .05, 0, x + wide / 2, D - .02, 2.06, m)
    for z in (.25, 1.12):
        box(x - wide / 2 + .12, D - .06, z, x + wide / 2 - .12, D - .045, z + (.72 if z < 1 else .8), m, .02)
    ball(x + wide / 2 - .09, D - .1, 1.02, .028, brass())


def picture(x, z, w, h, a, b, wall='back', at=0, frame=None):
    f, art = frame or black(), mat(f'art{a}{b}', a, .8, tex=('art', b, 2.1 + (a % 7) * .3, 'xzy' if wall == 'back' else 'yzx'))
    if wall == 'back':
        box(x - w / 2, D - .03, z, x + w / 2, D, z + h, f)
        box(x - w / 2 + .025, D - .036, z + .025, x + w / 2 - .025, D - .028, z + h - .025, art, 0)
    else:
        s = -1 if wall == 'left' else 1
        box(s * W / 2, at - w / 2, z, s * (W / 2 - .03), at + w / 2, z + h, f)
        box(s * (W / 2 - .036), at - w / 2 + .025, z + .025, s * (W / 2 - .028), at + w / 2 - .025, z + h - .025, art, 0)


def books(x0, x1, y0, z, tall, seed, deep=.2, gap=.12, along='x'):
    """A row of books; along 'y' it stands on a side wall, and x0, x1 are measured into the room."""
    r, x = random.Random(seed), x0
    hues = (0x8c3b2a, 0x2f4a63, 0xd8cdb6, 0x3c5a45, 0xc99a3f, 0x24262b, 0xa8553a, 0x6f7f8c, 0xe6e0d2, 0x5b3a55, 0xb8c0b4, 0x1f3550)
    while x < x1 - .02:
        w = r.uniform(.016, .045)
        if r.random() < gap:
            x += r.uniform(.04, .2)
            continue
        c, h, d = r.choice(hues), tall * r.uniform(.68, .97), deep * r.uniform(.7, 1)
        b = mat(f'book{c}', c, .7)
        if along == 'x':
            box(x, y0 - d, z, min(x + w, x1), y0, z + h, b, 0)
        else:
            s = 1 if y0 < 0 else -1
            box(y0, x, z, y0 + s * d, min(x + w, x1), z + h, b, 0)
        x += w + .002


def plant(x, y, z, tall, seed=1, pot=None, wide=1.0):
    r = random.Random(seed)
    cyl(x, y, z, z + tall * .22, tall * .12 * wide, pot or clay(), tall * .15 * wide)
    for _ in range(26):
        a, up, out = r.uniform(0, 6.28), r.uniform(.35, 1), r.uniform(.1, .34) * wide
        p = (x + math.cos(a) * out * tall, y + math.sin(a) * out * tall, z + up * tall)
        rod((x, y, z + tall * .2), p, .004, leaf())
        o = ball(*p, tall * .1, leaf(), .16)
        o.rotation_euler, o.scale = (r.uniform(-.9, .9), r.uniform(-.9, .9), a), (1.25, .62, .16)


def shelves(x0, x1, z0, z1, cols, rows, m, seed, deep=.32, y1=D, fill=.75):
    """An open rack of square compartments, with books, boxes and odd things in them."""
    r, t = random.Random(seed), .035
    for i in range(cols + 1):
        x = x0 + (x1 - x0 - t) * i / cols
        box(x, y1 - deep, z0, x + t, y1 - .005, z1, m, .003)
    for j in range(rows + 1):
        z = z0 + (z1 - z0 - t) * j / rows
        box(x0, y1 - deep, z, x1, y1 - .005, z + t, m, .003)
    cw, ch = (x1 - x0 - t) / cols, (z1 - z0 - t) / rows
    for i in range(cols):
        for j in range(rows):
            x, z, k = x0 + cw * i + t, z0 + ch * j + t, r.random()
            if k < fill * .7:
                books(x, x + cw * r.uniform(.5, 1) - t, y1 - .02, z, ch - t - .03, seed * 100 + i * 10 + j)
            elif k < fill * .9:
                c = r.choice((0xc9b48c, 0x5d6b62, 0xd7d2c6, 0xa65b3c))
                box(x + .015, y1 - deep + .02, z, x + cw - t - .015, y1 - .02, z + ch - t - .05, mat(f'crate{c}', c, .85, tex=('stripes', c - 0x101010, 18, 'zxy')))
            elif k < fill:
                cyl(x + cw * .45, y1 - .16, z, z + ch * .5, ch * .16, mat('vase', 0x4f7480, .35), ch * .08)


# ---- lamps
def globe(x, y, z, r, lamp=0, power=9, rice=True):
    rod((x, y, z + r * .95), (x, y, H), .004, black())
    ball(x, y, z, r, mat(f'paper{lamp}', 0xf4efe2, .9, lamp=lamp, power=3.2 if rice else 7), .92 if rice else 1)
    light('POINT', (x, y, z), power * 10, lamp, r * 1.02)


def dome(x, y, z, r, m, lamp=0, power=9):
    """A metal shade: the light falls down in a cone, and the ceiling stays dim."""
    rod((x, y, z + r * .7), (x, y, H), .005, black())
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=(x, y, z))
    o = bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.bisect(plane_co=(x, y, z), plane_no=(0, 0, 1), clear_inner=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    o.scale[2] = .8
    o.modifiers.new('s', 'SOLIDIFY').thickness = .008
    give(o, m, True)
    ball(x, y, z + r * .22, r * .3, mat(f'bulb{lamp}', 0xffffff, lamp=lamp, power=22))
    light('SPOT', (x, y, z + r * .3), power * 26, lamp, .05, (x, y, 0), 2.5)


def disc(x, y, r, lamp=0, power=9):
    cyl(x, y, H - .075, H - .002, r, mat(f'disc{lamp}', 0xf6f4ee, lamp=lamp, power=6))
    light('AREA', (x, y, H - .09), power * 7, lamp, r * 1.7, (x, y, 0))


def rail(x0, x1, y, lamp=0, power=9, n=4):
    box(x0, y - .018, H - .05, x1, y + .018, H - .02, black())
    for i in range(n):
        x = x0 + (x1 - x0) * (i + .5) / n
        to = (x + (-.7 if i % 2 else .5), D if i % 3 else y + .6, .9 if i % 3 else 0)
        rod((x, y, H - .05), (x + (to[0] - x) * .05, y + .06, H - .19), .04, black())
        ball(x + (to[0] - x) * .055, y + .07, H - .2, .03, mat(f'spot{lamp}', 0xffffff, lamp=lamp, power=40))
        light('SPOT', (x + (to[0] - x) * .06, y + .09, H - .23), power * 9, lamp, .02, to, 1.15)


def tube(x0, x1, y, lamp=0, power=9):
    box(x0 - .04, y - .05, H - .06, x1 + .04, y + .05, H - .01, white())
    o = rod((x0, y, H - .085), (x1, y, H - .085), .018, mat(f'tube{lamp}', 0xffffff, lamp=lamp, power=26))
    light('AREA', ((x0 + x1) / 2, y, H - .11), power * 7, lamp, (x1 - x0, .06), ((x0 + x1) / 2, y, 0))
    return o


def shade(x, y, z, r, tall, lamp=1, power=5):
    """A cloth shade, open above and below: a bright patch on the ceiling and a pool under it."""
    bpy.ops.mesh.primitive_cone_add(vertices=36, radius1=r, radius2=r * .78, depth=tall, end_fill_type='NOTHING', location=(x, y, z + tall / 2))
    give(bpy.context.object, mat(f'shade{lamp}', 0xefe2c6, .9, lamp=lamp, power=2.6), True)
    light('SPOT', (x, y, z + tall * .5), power * 14, lamp, .04, (x, y, 9), 2.0)
    light('SPOT', (x, y, z + tall * .5), power * 14, lamp, .04, (x, y, -9), 2.2)
    light('POINT', (x, y, z + tall * .5), power * 2.2, lamp, r * 1.05)


def floorlamp(x, y, tall=1.6, lamp=1, power=5):
    cyl(x, y, 0, .03, .14, black())
    rod((x, y, 0), (x, y, tall), .011, black())
    shade(x, y, tall - .12, .2, .27, lamp, power)


def tablelamp(x, y, z, lamp=1, power=3, m=None):
    cyl(x, y, z, z + .2, .055, m or mat('glaze', 0x5f7f86, .25), .03)
    shade(x, y, z + .2, .12, .17, lamp, power)


def strip(a, b, lamp=2, power=4, to=None):
    rod(a, b, .008, mat(f'strip{lamp}', 0xffffff, lamp=lamp, power=20))
    m = [(p + q) / 2 for p, q in zip(a, b)]
    n = math.dist(a, b)
    light('AREA', m, power * 5, lamp, (n, .03) if abs(a[0] - b[0]) > .1 else (.03, n), to or (m[0], m[1], -9))


def screen(at, w, h, side='left', z=.95, lamp=2, power=5):
    """A television on a side wall: side 'left' looks to the right."""
    s = -1 if side == 'left' else 1
    x = s * (W / 2 - .07)
    box(s * (W / 2 - .02), at - w / 2, z, x, at + w / 2, z + h, black(), .006)
    box(x - s * .004, at - w / 2 + .012, z + .014, x, at + w / 2 - .012, z + h - .012, mat(f'screen{lamp}', 0x9fb2c8, .3, lamp=lamp, power=5, tex=('cloth', 0x31465f, 3, 'yzx')), 0)
    light('AREA', (x - s * .03, at, z + h / 2), power * 5, lamp, (w, h), (0, at, z + h / 2 - .1))


# ---- furniture, in plain shapes of its own
def sofa(x, y, w, m, turn=0, seats=2, cushions=(), legs=None):
    """Turned to -y, towards the window, when turn is 0; with turn +-pi/2 it stands along a side wall."""
    c, s = math.cos(turn), math.sin(turn)
    P = lambda u, v: (x + u * c - v * s, y + u * s + v * c)
    def slab(u0, v0, z0, u1, v1, z1, b):
        p = P((u0 + u1) / 2, (v0 + v1) / 2)
        soft(p[0], p[1], z0, u1 - u0, v1 - v0, z1 - z0, b, turn)
    slab(-w / 2, -.42, .12, w / 2, .42, .3, m)
    slab(-w / 2, .2, .2, w / 2, .44, .8, m)
    for q in (-1, 1):
        slab(q * w / 2 - .09, -.42, .14, q * w / 2 + .09, .42, .6, m)
    for i in range(seats):
        u = (w - .2) / seats
        slab(-w / 2 + .1 + u * i + .005, -.44, .29, -w / 2 + .1 + u * (i + 1) - .005, .22, .45, m)
        slab(-w / 2 + .12 + u * i, .08, .44, -w / 2 + .08 + u * (i + 1), .26, .82, m)
    for i, (u, hue) in enumerate(cushions):
        p = P(u, -.02)
        soft(p[0], p[1], .46, .42, .13, .4, mat(f'cushion{hue}', hue, .95, tex=('cloth', hue ^ 0x0a0a0a, 30, 'xyz')), turn + (.25 if i % 2 else -.2), -.25 * c)
    for u in (-w / 2 + .1, w / 2 - .1):
        for v in (-.34, .34):
            p = P(u, v)
            cyl(p[0], p[1], 0, .13, .018, legs or oak(), .024)


def chair(x, y, m, turn=0, legs=None):
    c, s = math.cos(turn), math.sin(turn)
    P = lambda u, v, z: (x + u * c - v * s, y + u * s + v * c, z)
    for u in (-.18, .18):
        rod(P(u, -.18, 0), P(u * .9, -.16, .44), .013, legs or m)
        rod(P(u * 1.05, .2, 0), P(u, .17, .84), .013, legs or m)
    p = P(0, 0, 0)
    box(p[0] - .21, p[1] - .2, .43, p[0] + .21, p[1] + .2, .465, m, .02, turn)
    p = P(0, .185, 0)
    box(p[0] - .2, p[1] - .012, .62, p[0] + .2, p[1] + .012, .84, m, .012, turn)


def table(x, y, w, d, h, m, legs=None, t=.035):
    box(x - w / 2, y - d / 2, h - t, x + w / 2, y + d / 2, h, m)
    for a in (-1, 1):
        for b in (-1, 1):
            rod((x + a * (w / 2 - .06), y + b * (d / 2 - .06), h - t), (x + a * (w / 2 - .04), y + b * (d / 2 - .04), 0), .018, legs or m)


def bed(x, y, w, sheet, quilt, frame, head='back', tall=.95):
    """head 'back': the headboard stands against the back wall; 'left' or 'right': against that side."""
    if head == 'back':
        box(x - w / 2 - .04, y, .12, x + w / 2 + .04, D - .06, .32, frame, .02)
        box(x - w / 2 - .06, D - .1, 0, x + w / 2 + .06, D - .03, tall, frame, .02)
        soft(x, (y + D - .1) / 2, .3, w, D - .14 - y, .22, sheet)
        soft(x, y + .72, .36, w + .16, 1.42, .22, quilt)
        for q in (-w / 4, w / 4):
            soft(x + q, D - .4, .5, w * .43, .42, .15, sheet, 0, .35)
    else:
        s = -1 if head == 'left' else 1
        a, b = s * (W / 2 - .06), s * (W / 2 - 2.06)
        box(min(a, b), y - w / 2 - .04, .12, max(a, b), y + w / 2 + .04, .32, frame, .02)
        box(s * (W / 2 - .02), y - w / 2 - .06, 0, s * (W / 2 - .09), y + w / 2 + .06, tall, frame, .02)
        soft((a + b) / 2, y, .3, 1.96, w, .22, sheet)
        soft(b + s * .7, y, .36, 1.42, w + .16, .22, quilt)
        for q in (-w / 4, w / 4):
            soft(a - s * .32, y + q, .5, .42, w * .43, .15, sheet, 0, 0)


def wardrobe(x0, x1, tall, m, knob=None, deep=.58, doors=2):
    box(x0, D - deep, 0, x1, D - .01, tall, m)
    for i in range(doors):
        w = (x1 - x0) / doors
        box(x0 + w * i + .006, D - deep - .02, .07, x0 + w * (i + 1) - .006, D - deep, tall - .02, m, .006)
        x = x0 + w * (i + (.92 if i % 2 == 0 else .08))
        rod((x, D - deep - .04, tall * .46), (x, D - deep - .04, tall * .6), .008, knob or steel())


def rug(x, y, w, d, a, b, kind='stripes', size=3.2):
    box(x - w / 2, y - d / 2, 0, x + w / 2, y + d / 2, .014, mat(f'rug{a}{b}', a, 1, tex=(kind, b, size, 'yxz')), .005)


def units(x0, x1, top, front, m_top, high=True, tiles=None, hob=None, sink=None, oven=False, y=D, gap=None):
    """Kitchen units along the back wall: cupboards below and above, a worktop, a hob, a sink."""
    n = round((x1 - x0) / .6)
    w = (x1 - x0) / n
    box(x0, y - .58, .1, x1, y - .01, top - .04, front)
    box(x0, y - .54, 0, x1, y - .1, .1, black(), 0)
    box(x0 - .01, y - .62, top - .04, x1 + .01, y - .005, top, m_top)
    for i in range(n):
        a, b = x0 + w * i + .004, x0 + w * (i + 1) - .004
        if oven and i == round((hob - x0) / w - .5):
            box(a, y - .605, .16, b, y - .58, top - .07, mat('ovenglass', 0x17181b, .15))
            rod((a + .06, y - .635, top - .17), (b - .06, y - .635, top - .17), .009, steel())
        else:
            box(a, y - .6, .12, b, y - .58, top - .3, front, .004)
            box(a, y - .6, top - .292, b, y - .58, top - .06, front, .004)
            rod((a + w * .3, y - .615, top - .1), (b - w * .3, y - .615, top - .1), .006, steel())
    if tiles:
        box(x0, y - .012, top, x1, y - .002, 1.48, tiles, 0)
    if high:
        for i in range(n):
            a, b = x0 + w * i + .004, x0 + w * (i + 1) - .004
            if gap is not None and abs((a + b) / 2 - gap) < w * .6:
                continue
            box(a, y - .34, 1.48, b, y - .005, 2.2, front, .004)
            rod((b - .05, y - .355, 1.54), (b - .05, y - .355, 1.7), .006, steel())
    if hob is not None:
        box(hob - .28, y - .55, top, hob + .28, y - .08, top + .008, mat('hob', 0x111214, .1))
        cyl(hob - .11, y - .4, top + .01, top + .15, .1, steel())
        cyl(hob + .13, y - .22, top + .01, top + .08, .12, mat('pan', 0xa8402c, .4))
        box(hob - .29, y - .46, 1.62, hob + .29, y - .005, 1.7, steel())
        box(hob - .11, y - .26, 1.7, hob + .11, y - .005, 2.55, steel())
    if sink is not None:
        box(sink - .26, y - .5, top - .001, sink + .26, y - .14, top + .004, steel())
        rod((sink, y - .09, top), (sink, y - .09, top + .26), .012, steel())
        rod((sink, y - .09, top + .26), (sink, y - .27, top + .24), .011, steel())


def fridge(x, m, tall=1.86, y=D):
    box(x - .3, y - .64, .02, x + .3, y - .01, tall, m, .02)
    box(x - .3, y - .645, tall * .36, x + .3, y - .636, tall * .36 + .008, black(), 0)
    for a, b in ((.4, .62), (.2, .33)):
        rod((x - .25, y - .67, tall * a), (x - .25, y - .67, tall * b), .009, steel())


def basin(x, m, top=.84, w=.9):
    box(x - w / 2, D - .46, .3, x + w / 2, D - .01, top - .08, m)
    box(x - w / 2 - .01, D - .48, top - .08, x + w / 2 + .01, D - .005, top, mat('china', 0xf3f3f0, .15), .015)
    rod((x, D - .08, top), (x, D - .08, top + .16), .013, steel())
    rod((x, D - .08, top + .16), (x, D - .22, top + .14), .011, steel())
    cyl(x + w * .35, D - .16, top, top + .13, .03, mat('glaze', 0x5f7f86, .25))


def toilet(x, y=D):
    c = mat('china', 0xf3f3f0, .15)
    box(x - .19, y - .18, .38, x + .19, y - .01, .8, c, .03)
    cyl(x, y - .42, 0, .36, .13, c, .19)
    cyl(x, y - .44, .36, .41, .21, c)


ROOMS = {}
def room(f):
    ROOMS[f.__name__] = f
    return f


@room
def living1():  # a rented flat of today: grey sofa along the wall, white cubes full of things, a paper globe
    shell(oak())
    door(1.45, white())
    shelves(-1.92, .55, 0, 1.52, 5, 3, white(), 4)
    plant(-1.6, D - .18, 1.52, .5, 3)
    cyl(-.75, D - .16, 1.52, 1.82, .07, mat('vase', 0x4f7480, .35), .03)
    picture(.1, 1.72, .5, .7, 0xe8dcc4, 0xc2563a)
    picture(-.62, 1.86, .34, .46, 0x2c4a5c, 0xe7d9b9)
    sofa(1.5, 2.15, 1.9, mat('grey', 0x7d8184, .95, tex=('cloth', 0x6c7073, 40, 'xyz')), -math.pi / 2, 2, ((-.55, 0xd9a441), (.5, 0x35566b)))
    rug(.25, 2.1, 1.9, 2.1, 0xd9d2c2, 0x4a5a62)
    table(.2, 2.05, .62, 1.0, .4, white())
    cyl(.12, 2.25, .4, .43, .1, mat('pan', 0xa8402c, .4))
    box(.1, 1.72, .4, .32, 1.95, .43, mat('book2', 0x2f4a63, .7), 0)
    box(-1.98, 1.2, 0, -1.6, 2.9, .42, white())
    screen(2.05, 1.2, .68, 'left', .56)
    picture(0, 1.45, .7, .5, 0xb9c7bd, 0x2d4437, 'right', 2.1)
    globe(.1, 2.1, 2.2, .3)
    floorlamp(1.66, 3.55, 1.62)


@room
def kitchen1():  # white units, metro tiles, a ceiling disc and a strip under the cupboards
    shell(mat('floor_k1', 0xb7b2a6, .4, tex=('tiles', 0x8f8a7f, (.4, .4), 'xy')))
    units(-1.9, 1.1, .9, white(), pine(), tiles=mat('metro', 0xf1f1ec, .15, tex=('tiles', 0xb4b2aa, (.2, .1), 'xzy')), hob=-.1, sink=-1.3, oven=True, gap=-.1)
    fridge(1.52, mat('fridge', 0xd4d7d8, .35))
    table(.55, 1.75, 1.3, .8, .75, pine(), white())
    chair(.1, 1.2, mat('chairred', 0xb4472f, .5), math.pi)
    chair(.95, 1.2, mat('chairred', 0xb4472f, .5), math.pi)
    chair(.55, 2.4, white())
    cyl(.55, 1.75, .75, .83, .16, mat('bowl', 0x3f6f78, .3), .2)
    for i, h in enumerate((0xd6902f, 0xc2452d, 0x88a03c)):
        ball(.48 + i * .08, 1.72 + (i % 2) * .08, .86, .045, mat(f'fruit{h}', h, .5))
    for i in range(4):
        cyl(.55 + i * .13, D - .2, .9, 1.02 + (i % 2) * .05, .045, mat(f'jar{i}', (0xd8cdb6, 0xa8553a, 0x6f7f8c, 0xd9a441)[i], .4))
    box(-.75, D - .2, .9, -.5, D - .06, 1.2, mat('kettle', 0x2b2d30, .3), .03)
    picture(0, 1.5, .5, .7, 0xf0e2bf, 0x8c3b2a, 'left', 1.7)
    box(-1.98, .9, 1.55, -1.75, 2.4, 1.585, pine())
    books(1.0, 1.9, -1.98, 1.585, .24, 9, .18, .15, 'y')
    plant(-1.86, 2.2, 1.585, .34, 5)
    disc(-.1, 2.1, .26)
    dome(.55, 1.75, 1.72, .19, mat('shadeblack', 0x222326, .4), 1, 3.4)
    strip((-1.85, D - .3, 1.472), (-.45, D - .3, 1.472))


@room
def bedroom1():  # a double bed against the back wall, bedside lamps, a strip behind the headboard
    shell(oak())
    bed(-.35, 2.05, 1.5, white(), mat('quilt', 0x8fa3a8, .95, tex=('cloth', 0x7b9096, 5, 'xyz')), pine())
    soft(-.35, 2.5, .56, 1.7, .42, .06, mat('throw', 0xc27a4a, .95, tex=('stripes', 0xdcb48c, 9, 'yxz')))
    for x in (-1.45, .75):
        box(x - .2, D - .42, 0, x + .2, D - .03, .5, pine())
        box(x - .185, D - .435, .28, x + .185, D - .42, .46, white(), .004)
    tablelamp(-1.45, D - .2, .5)
    tablelamp(.75, D - .2, .5, power=2)
    box(.62, D - .3, .5, .72, D - .12, .56, mat('book2', 0x2f4a63, .7), 0)
    wardrobe(1.12, 1.98, 2.3, white(), deep=.6)
    picture(-.62, 1.5, .46, .62, 0xe9e1d0, 0x5f7f6b, frame=pine())
    picture(-.06, 1.5, .46, .62, 0xe9e1d0, 0xb4663c, frame=pine())
    rug(-.3, 1.45, 2.3, 1.3, 0xe2dccd, 0xa9a292, 'cloth', 14)
    box(-1.98, .7, .72, -1.62, 1.75, .76, pine())
    chair(-1.35, 1.2, white(), math.pi / 2)
    picture(0, 1.1, .6, .85, 0xc7d4da, 0xf3f1ea, 'left', 1.22, brass())
    plant(1.65, .95, 0, 1.05, 7, mat('pot', 0xded8cb, .8))
    globe(-.2, 2.0, 2.3, .24, power=7)
    strip((-1.05, D - .06, .97), (.35, D - .06, .97), to=(-.35, D, 9), power=3)


@room
def bathroom1():  # white and sea-green tiles, a glass shower, a lit mirror
    t = mat('bathtile', 0xe9ece8, .15, tex=('tiles', 0xb9c0bb, (.2, .2), 'xzy'))
    shell(mat('floor_b1', 0x6e8a86, .3, tex=('check', 0xd9ddd6, .2)), back=t, side=mat('bathside', 0x7fa8a0, .15, tex=('tiles', 0xc5d6d0, (.15, .15), 'yzx')), skirting=False)
    basin(.1, walnut(), w=1.0)
    toilet(1.25)
    box(-1.98, D - 1.0, 0, -.72, D - .01, .06, mat('china', 0xf3f3f0, .15), .02)
    for z0, z1 in ((.06, 2.05),):
        for a, b in (((-.72, D - 1.0), (-.72, D - .02)), ((-1.98, D - 1.0), (-.72, D - 1.0))):
            rod((*a, z1), (*b, z1), .012, steel())
    rod((-.72, D - 1.0, .06), (-.72, D - 1.0, 2.05), .012, steel())
    rod((-1.35, D - .06, 1.0), (-1.35, D - .06, 2.15), .011, steel())
    rod((-1.35, D - .06, 2.15), (-1.35, D - .35, 2.15), .011, steel())
    cyl(-1.35, D - .35, 2.1, 2.13, .11, steel())
    box(-.38, D - .03, 1.12, .58, D - .008, 1.85, mat('mirror', 0xa9b6b9, .05), .004)
    for i, h in enumerate((0xd98f6c, 0xf0ece2)):
        box(1.96, 2.2 + i * .5, .8, 1.985, 2.6 + i * .5, 1.5, mat(f'towel{h}', h, 1, tex=('cloth', h - 0x0c0c0c, 60, 'xyz')), .01)
    rod((1.94, 2.1, 1.5), (1.94, 3.2, 1.5), .01, steel())
    cyl(1.5, 1.5, 0, .55, .2, mat('basket', 0xb8925f, .9, tex=('stripes', 0x97744a, 22, 'zxy')), .23)
    plant(.95, D - .2, 1.5, .3, 8)
    box(.8, D - .22, 1.46, 1.75, D - .01, 1.5, walnut())
    disc(.1, 2.0, .2, power=8)
    strip((-.36, D - .08, 1.9), (.56, D - .08, 1.9), 1, 4, (.1, 2.6, 1.0))
    strip((-.36, D - .05, 1.08), (.56, D - .05, 1.08), 2, 2)


@room
def study1():  # a desk under a wall of books, a screen that is still on
    shell(mat('parquet', 0x9a6f45, .45, tex=('tiles', 0x6e4b2c, (.5, .09), 'yxz')))
    shelves(-1.95, .15, 0, 2.52, 4, 6, walnut(), 21, fill=.95)
    box(.45, D - .75, .72, 1.95, D - .02, .755, pine())
    for x in (.5, 1.9):
        box(x - .02, D - .72, 0, x + .02, D - .06, .72, black())
    box(.85, D - .2, .92, 1.5, D - .165, 1.32, black())
    box(.862, D - .204, .932, 1.488, D - .2, 1.308, mat('screen2', 0x9fb2c8, .3, lamp=2, power=5, tex=('cloth', 0x31465f, 4, 'xzy')), 0)
    light('AREA', (1.175, D - .24, 1.12), 14, 2, (.62, .37), (1.175, 1.5, .9))
    cyl(1.175, D - .16, .755, .93, .03, black())
    box(.95, D - .52, .755, 1.38, D - .38, .775, white())
    rod((1.8, D - .2, .755), (1.8, D - .28, 1.2), .009, black())
    rod((1.8, D - .28, 1.2), (1.58, D - .4, 1.32), .009, black())
    cyl(1.56, D - .41, 1.22, 1.33, .085, mat('desklamp', 0xc9a02c, .4), .03)
    ball(1.56, D - .41, 1.225, .035, mat('bulb1', 0xffffff, lamp=1, power=22))
    light('SPOT', (1.56, D - .41, 1.21), 60, 1, .03, (1.45, D - .45, .7), 2.3)
    chair(1.15, D - 1.15, black(), math.pi, steel())
    picture(.75, 1.62, .4, .56, 0xe6e0d2, 0x24262b)
    picture(1.25, 1.6, .5, .66, 0xd9a441, 0x2f4a63)
    picture(1.72, 1.7, .3, .4, 0x8c3b2a, 0xe6e0d2)
    soft(-1.1, 1.55, .2, .8, .8, .24, mat('armchair', 0x3d5f4c, .95), .5)
    soft(-1.36, 1.86, .3, .82, .2, .66, mat('armchair', 0x3d5f4c, .95), .5)
    rug(-.2, 1.9, 2.2, 1.6, 0x8a3a2c, 0xd2b48a, 'art', 5)
    plant(1.65, 1.2, 0, 1.2, 12, mat('pot', 0xded8cb, .8))
    picture(0, 1.3, .8, .6, 0xcfd8d2, 0x3c5a45, 'right', 2.0)
    disc(.1, 2.1, .24)


@room
def living2():  # an old Eixample flat: patterned tiles, a cornice, a dome lamp over the dining table
    shell(mat('hydraulic', 0xc9a27c, .45, tex=('check', 0x7d4a3a, .2)), rose=True)
    door(-1.42, mat('olddoor', 0xcfc6b2, .5), .8)
    box(-.75, D - .46, 0, .75, D - .03, .86, walnut())
    for i in range(3):
        box(-.74 + i * .497, D - .475, .1, -.26 + i * .497, D - .46, .8, walnut(), .006)
        ball(-.5 + i * .497, D - .485, .55, .018, brass())
    tablelamp(-.5, D - .24, .86, power=4)
    plant(.5, D - .24, .86, .44, 31, mat('glaze', 0x5f7f86, .25))
    picture(0, 1.42, .95, .66, 0xd7c08c, 0x54705f, frame=brass())
    books(-.2, .25, D - .1, .86, .23, 71)
    table(.1, 2.0, 1.55, .9, .75, walnut())
    for x in (-.35, .5):
        chair(x, 1.36, walnut(), math.pi)
        chair(x, 2.64, walnut())
    chair(1.12, 2.0, walnut(), -math.pi / 2)
    cyl(.1, 2.0, .75, .79, .19, mat('plate', 0xe9e4d6, .3), .22)
    for i, h in enumerate((0xd6902f, 0xd6902f, 0x88a03c, 0xc2452d)):
        ball(.04 + (i % 2) * .11, 1.95 + (i // 2) * .1, .84, .05, mat(f'fruit{h}', h, .5))
    cyl(.55, 2.1, .75, 1.02, .036, mat('bottle', 0x2f4a33, .15), .03)
    box(1.62, 2.5, 0, 1.97, 3.7, 2.05, walnut())
    for z in (.72, 1.12, 1.52):
        books(2.55, 3.65, 1.66, z, .3, int(z * 100), .04, .1, 'y')
    box(-1.98, 1.3, 0, -1.62, 2.5, .5, walnut())
    screen(1.9, 1.05, .6, 'left', .62)
    dome(.1, 2.0, 1.72, .27, mat('shadegreen', 0x2f5a47, .35), 0, 9)


@room
def living3():  # a wall of books, a green sofa under it, a brass ball lamp
    dark = mat('racks', 0xe6e2d8, .5)
    shell(mat('parquet', 0x9a6f45, .45, tex=('tiles', 0x6e4b2c, (.5, .09), 'yxz')))
    shelves(-1.96, 1.96, .84, 2.74, 8, 5, dark, 55, .3, fill=1)
    box(-1.96, D - .34, 0, 1.96, D - .01, .84, dark)
    sofa(-.35, 2.95, 2.1, mat('moss', 0x47634a, .95, tex=('cloth', 0x3c5640, 40, 'xyz')), 0, 3, ((-.7, 0xc9a13f), (-.25, 0xb5563c), (.72, 0xe2d8c3)), walnut())
    rug(-.2, 1.75, 2.7, 1.9, 0x7e2f2a, 0xd8c39c, 'art', 4)
    cyl(-.35, 1.95, .36, .4, .42, walnut())
    for a in (0, 2.1, 4.2):
        rod((-.35 + .3 * math.cos(a), 1.95 + .3 * math.sin(a), 0), (-.35 + .24 * math.cos(a), 1.95 + .24 * math.sin(a), .36), .016, walnut())
    box(-.5, 1.86, .4, -.24, 2.06, .44, mat('book3', 0xc99a3f, .7), .003, .3)
    soft(1.42, 2.2, .24, .72, .72, .22, mat('rust', 0xa9583a, .95), .6)
    soft(1.6, 2.42, .34, .74, .2, .62, mat('rust', 0xa9583a, .95), .6)
    floorlamp(1.72, 3.2, 1.66)
    box(-1.98, 1.1, 0, -1.6, 2.3, .46, walnut())
    screen(1.7, 1.1, .62, 'left', .58)
    plant(-1.62, .75, 0, 1.25, 41, mat('pot', 0xded8cb, .8))
    globe(-.1, 2.2, 2.3, .17, power=9, rice=False)


@room
def living4():  # a small shared flat: a worn sofa, crates, fairy lights and posters
    shell(mat('greyfloor', 0xa9a59b, .5, tex=('tiles', 0x8c887f, (.33, .33), 'xy')))
    door(1.5, white(), .78)
    sofa(-.45, 3.55, 1.9, mat('sand', 0xb7a27e, .95, tex=('cloth', 0xa48f6b, 30, 'xyz')), 0, 2, ((-.6, 0x3d6f86), (.55, 0xc9603f)))
    for i, (x, z, w, h, a, b) in enumerate(((-1.35, 1.35, .5, .7, 0xe6b83c, 0x24262b), (-.72, 1.42, .42, .6, 0xe9e1d0, 0xb23b34), (-.2, 1.28, .56, .78, 0x2f6f73, 0xf0dfc0), (.42, 1.45, .4, .54, 0xd98a9c, 0x3a3550))):
        picture(x, z, w, h, a, b)
    n = 26
    for i in range(n):
        x = -1.9 + 2.75 * i / (n - 1)
        ball(x, D - .05, 2.42 - .13 * math.sin(math.pi * ((i * 3 / (n - 1)) % 1)), .017, mat('fairy', 0xffffff, lamp=1, power=60))
    light('AREA', (-.5, D - .12, 2.32), 30, 1, (2.7, .1), (-.5, D - .4, 0))
    table(-.35, 2.35, .95, .55, .38, pine())
    for i, h in enumerate((0x4f7480, 0xc2452d, 0xe8dcc4)):
        cyl(-.6 + i * .2, 2.3 + (i % 2) * .12, .38, .47, .036, mat(f'mug{h}', h, .4))
    rug(-.35, 2.2, 2.3, 1.7, 0x31556b, 0xe3d6b8, 'stripes', 1.6)
    for j in range(3):
        for i in range(2):
            box(1.62, 1.5 + i * .5, j * .36, 1.97, 1.96 + i * .5, j * .36 + .34, pine(), .004)
            books(1.54 + i * .5, 1.9 + i * .5, 1.6, j * .36 + .05, .24, 81 + i + j * 2, .03, .1, 'y')
    plant(1.78, 1.75, 1.08, .5, 51)
    box(-1.98, 1.4, 0, -1.6, 2.5, .4, white())
    screen(1.95, .95, .56, 'left', .52)
    box(.75, 3.75, 0, .95, 4.05, .92, mat('amp', 0x2a2a2c, .7))
    disc(0, 2.1, .2)


@room
def kitchen2():  # wooden fronts, green tiles, a rail of spots, an island with stools
    shell(mat('terracotta', 0xb4714c, .5, tex=('tiles', 0x8a5236, (.3, .3), 'xy')))
    units(-1.9, 1.9, .92, oak(), mat('stone', 0xd9d6ce, .25), high=False, tiles=mat('greentile', 0x5f8a6f, .15, tex=('tiles', 0x9db8a4, (.075, .15), 'xzy')), hob=.95, sink=-.65, oven=True)
    box(-1.9, D - .26, 1.62, .45, D - .005, 1.66, oak())
    for i in range(9):
        c = (0xd8cdb6, 0x5f7f86, 0xe9e4d6, 0xa8553a, 0x88a03c)[i % 5]
        cyl(-1.75 + i * .25, D - .14, 1.66, 1.76 + (i * 7 % 4) * .035, .05 + (i % 3) * .012, mat(f'crock{c}', c, .35), .06)
    plant(.3, D - .14, 1.66, .36, 61)
    fridge(-1.6, mat('fridgegreen', 0xa9c0ae, .3), 1.62, D - .0)
    box(-.75, 1.75, .06, .95, 2.35, .9, mat('island', 0x3e5a52, .5))
    box(-.8, 1.55, .9, 1.0, 2.4, .94, mat('stone', 0xd9d6ce, .25))
    for x in (-.45, .1, .65):
        cyl(x, 1.3, .62, .66, .17, oak())
        for a in (.8, 2.4, 3.9, 5.5):
            rod((x + .17 * math.cos(a), 1.3 + .17 * math.sin(a), 0), (x + .1 * math.cos(a), 1.3 + .1 * math.sin(a), .62), .011, black())
    cyl(.45, 2.0, .94, 1.03, .17, mat('bowl2', 0xe9e4d6, .3), .22)
    for i, h in enumerate((0xc2452d, 0xd6902f, 0x88a03c)):
        ball(.4 + i * .07, 1.98 + (i % 2) * .08, 1.05, .045, mat(f'fruit{h}', h, .5))
    box(-.5, 1.85, .94, -.12, 2.1, .965, pine())
    rail(-1.2, 1.3, 2.7)
    for x in (-.35, .55):
        globe(x, 1.95, 1.95, .1, 1, 2.2, False)
    strip((-1.25, D - .23, 1.612), (.4, D - .23, 1.612))


@room
def bedroom2():  # a blue room: an iron bed along the side, a dome lamp, a string of small lights
    shell(oak(), rose=True)
    q = mat('mustard', 0xc7963b, .95, tex=('cloth', 0xb1812c, 6, 'xyz'))
    bed(0, 2.75, 1.05, white(), q, white(), 'left', .9)
    for y in (2.2, 2.48, 2.76, 3.04, 3.3):
        rod((-1.95, y, .3), (-1.95, y, 1.02), .012, black())
    box(-1.96, 3.42, 0, -1.55, 3.8, .52, walnut())
    tablelamp(-1.76, 3.6, .52, power=3, m=mat('lampred', 0xa8402c, .3))
    wardrobe(-1.0, .3, 2.15, walnut(), brass(), .55, 2)
    door(1.05, white())
    table(1.55, 1.75, .8, 1.1, .74, pine(), white())
    chair(.98, 1.75, white(), math.pi / 2)
    box(1.5, 1.6, .74, 1.8, 1.95, .765, mat('book2', 0x2f4a63, .7), .003, .2)
    books(1.95, 2.25, 1.94, .74, .23, 93, .18, .05, 'y')
    picture(0, 1.35, .7, .95, 0xe8c7b0, 0x2f5d73, 'right', 1.75, white())
    picture(0, 1.4, .8, .6, 0x2f4a63, 0xe7dcc2, 'left', 2.7, brass())
    n = 20
    for i in range(n):
        ball(-1.93, 1.9 + 1.7 * i / (n - 1), 2.16 - .16 * math.sin(math.pi * ((i * 2 / (n - 1)) % 1)), .016, mat('fairy2', 0xffffff, lamp=2, power=55))
    light('AREA', (-1.86, 2.75, 2.08), 14, 2, (.06, 1.6), (0, 2.75, .6))
    rug(.1, 2.1, 1.5, 1.7, 0xe2d5bd, 0x7e2f2a, 'stripes', 2.4)
    dome(.1, 2.1, 2.0, .24, mat('shadewhite', 0xe7e3da, .4), 0, 8)


@room
def bedroom3():  # a child's room: bunk beds, a kite of colours, a moon lamp
    shell(mat('palefloor', 0xd6bd98, .5, tex=('wood', 0xc4a87f, 2.0, 'yxz')))
    for z, h in ((.32, 0x4f8aa3), (1.42, 0xd9793f)):
        box(-1.94, D - 1.02, z, .1, D - .06, z + .12, pine())
        soft(-.92, D - .54, z + .1, 1.96, .88, .16, white())
        soft(-.62, D - .54, z + .16, 1.3, .94, .16, mat(f'duvet{h}', h, .95, tex=('stripes', h + 0x1a1a1a, 5, 'xyz')))
        soft(-1.62, D - .54, z + .27, .42, .6, .13, white())
    for x in (-1.92, .07):
        for y in (D - 1.0, D - .1):
            box(x - .035, y - .035, 0, x + .035, y + .035, 1.95, pine())
    box(-1.94, D - 1.03, 1.68, -.35, D - 1.0, 1.76, pine())
    for i in range(6):
        box(-.28, D - 1.04, .35 + i * .27, .06, D - 1.0, .39 + i * .27, pine())
    shelves(.55, 1.92, 0, 1.12, 3, 3, white(), 103, .34, fill=.95)
    for i, h in enumerate((0xc9603f, 0x3d6f86, 0xe6b83c, 0x6f9a62)):
        box(.68 + i * .16, D - .28, 1.12, .8 + i * .16, D - .16, 1.24 + (i % 2) * .1, mat(f'toy{h}', h, .5), .006, i * .3)
    ball(1.62, D - .2, 1.27, .14, mat('moon', 0xf6f0dc, lamp=1, power=5))
    light('POINT', (1.62, D - .22, 1.27), 22, 1, .16)
    picture(1.2, 1.62, .85, .6, 0x9ec7cf, 0x5f8a56, frame=white())
    rug(.1, 1.8, 1.9, 1.5, 0x5b8f8a, 0xf0dfb4, 'check', .24)
    ball(-.7, 1.35, .13, .13, mat('ballred', 0xc2452d, .4))
    box(.5, 1.5, 0, .85, 1.75, .28, mat('truck', 0xe6b83c, .4), .03, .5)
    table(-1.5, 1.35, .8, .6, .5, white())
    soft(1.3, 1.5, 0, .8, .8, .34, mat('pouf', 0x7a6a9a, .95))
    strip((-1.9, D - .08, 1.38), (.02, D - .08, 1.38), 2, 2.5)
    globe(.1, 2.1, 2.3, .26, power=8)


@room
def bathroom2():  # a bath behind a curtain, green tiles to shoulder height
    t = mat('halftile', 0x7d9c7a, .15, tex=('tiles', 0xc8d4c2, (.15, .15), 'xzy'))
    shell(mat('floor_b2', 0x2e3033, .35, tex=('check', 0xe6e3da, .25)), skirting=False)
    box(-W / 2, D - .02, 0, W / 2, D - .001, 1.45, t, 0)
    side = mat('halftile2', 0x7d9c7a, .15, tex=('tiles', 0xc8d4c2, (.15, .15), 'yzx'))
    for x in (-W / 2, W / 2 - .02):
        box(x, 0, 0, x + .02, D, 1.45, side, 0)
    box(-1.97, D - .82, 0, -.25, D - .03, .56, mat('china', 0xf3f3f0, .15), .04)
    box(-1.88, D - .74, .5, -.34, D - .11, .565, mat('water', 0xb8cfd0, .05), .02)
    rod((-1.97, D - .84, 2.05), (-.22, D - .84, 2.05), .012, steel())
    for i in range(12):
        cyl(-1.92 + i * .062, D - .84 + (i % 2) * .03, .2, 2.04, .036, mat('curtain', 0xe9d8c0, .9), n=10)
    basin(.55, white(), w=.72)
    toilet(1.4)
    cyl(.55, D - .02, 1.5, 1.505, .3, mat('mirror', 0xa9b6b9, .05))
    o = bpy.context.object
    o.rotation_euler[0], o.location = math.pi / 2, (.55, D - .03, 1.62)
    for x in (.12, .98):
        ball(x, D - .1, 1.66, .065, mat('ball1', 0xffffff, lamp=1, power=9))
        light('POINT', (x, D - .12, 1.66), 15, 1, .07)
    box(1.96, 1.9, 1.0, 1.985, 2.5, 1.7, mat('towel3', 0xc9603f, 1, tex=('cloth', 0xb5522f, 60, 'xyz')), .01)
    plant(1.62, 1.35, 0, .95, 111, mat('pot', 0xded8cb, .8))
    globe(.1, 2.2, 2.62, .15, power=8, rice=False)
    strip((.24, D - .3, .275), (.86, D - .3, .275), power=3)


# ---- baking
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    LIGHTS.clear()


def stage():
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    try:
        p = bpy.context.preferences.addons['cycles'].preferences
        p.compute_device_type = 'METAL'
        p.get_devices()
        for d in p.devices:
            d.use = True
        s.cycles.device = 'GPU'
    except Exception as e:
        print('no graphics card for baking:', e)
    c = bpy.data.cameras.new('c')
    c.sensor_fit, c.angle_x, c.clip_start = 'HORIZONTAL', 2 * math.atan(W / 2 / EYE), .1
    o = bpy.data.objects.new('c', c)
    o.location, o.rotation_euler = (0, -EYE, H / 2), (math.pi / 2, 0, 0)
    bpy.context.collection.objects.link(o)
    s.camera = o
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[1].default_value = 0
    s.view_settings.view_transform = 'Raw'
    s.render.image_settings.file_format, s.render.image_settings.color_depth = 'OPEN_EXR', '32'
    s.cycles.max_bounces, s.cycles.diffuse_bounces, s.cycles.sample_clamp_indirect = 8, 6, 8
    return s


def shoot(s, what, scale, samples, soften=1.5, clean=False):
    for m in MATS.values():
        m.show(what)
    for q, lamp, power in LIGHTS:
        q.energy = power if lamp == what else 0
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = PX * scale, PY * scale, 100
    s.cycles.samples, s.cycles.use_denoising, s.cycles.pixel_filter_type, s.cycles.filter_width = samples, clean, 'BLACKMAN_HARRIS', soften
    s.render.filepath = f = os.path.join(OUT, 'tmp.exr')
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f, check_existing=False)
    im.colorspace_settings.name = 'Non-Color'
    a = np.empty(PX * scale * PY * scale * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    a = a.reshape(PY * scale, PX * scale, 4)[..., :3]
    return a.reshape(PY, scale, PX, scale, 3).mean((1, 3)) if scale > 1 else a


def save(name, a):
    im = bpy.data.images.new('o', PX, PY, alpha=False, float_buffer=False)
    im.colorspace_settings.name = 'Non-Color'
    q = np.ones((PY, PX, 4), np.float32)
    q[..., :3] = np.clip(a, 0, 1)
    im.pixels.foreach_set(q.ravel())
    im.filepath_raw, im.file_format = os.path.join(OUT, name + '.png'), 'PNG'
    im.save()
    bpy.data.images.remove(im)


os.makedirs(OUT, exist_ok=True)
for name, make in ROOMS.items():
    if wanted and name not in wanted:
        continue
    clear()
    make()
    s = stage()
    paint, depth = shoot(s, 'paint', 2, 16), shoot(s, 'depth', 1, 1, .01)
    grey, lamps = np.maximum(paint, .04), []
    for k in range(3):
        r = shoot(s, k, 1, 64 if FAST else 256, clean=True)
        l = (r / grey).mean(2)
        print(name, 'lamp', k, 'mean', round(float(l.mean()), 3))
        lamps.append(np.sqrt(l / max(float(np.minimum(l, l.mean() * RANGE).mean()), 1e-6) / RANGE))
    save(name + '-paint', np.sqrt(paint))
    save(name + '-lamps', np.stack(lamps, 2))
    save(name + '-depth', depth)
    print('baked', name)
os.path.exists(os.path.join(OUT, 'tmp.exr')) and os.remove(os.path.join(OUT, 'tmp.exr'))
