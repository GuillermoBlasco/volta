"""Local skin relief shared by the fitted portrait and its live preview."""

import bpy
import numpy as np


SIZE = 1536
SCALE = SIZE / 192
FOLDS = [[0, 0, 0, 0], [0, 0, .88, 1], [.55, .4, .21, .19], [1, 0, 0, 0],
         [0, 1, .25, .15], [0, 0, 0, .19], [.23, 0, .82, .52], [0, 0, .23, 0]]


def smooth(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def atlas(path, reference):
    """The two RGBA layers cover 192 mm in the unposed face. The second holds independent groups of folds."""
    rng = np.random.default_rng(863 if reference else 431)
    grid = (np.arange(SIZE, dtype='f') + .5) / SCALE
    x, z = grid[None, :] - 96, grid[:, None] - 120
    side = abs(x)

    def noise(mm):
        u = grid / mm
        j = u.astype('i')
        f = smooth(u - j.astype('f'))
        cells = rng.standard_normal((j[-1] + 2, j[-1] + 2), dtype='f')
        row = cells[:, j] * (1 - f) + cells[:, j + 1] * f
        return row[j] * (1 - f[:, None]) + row[j + 1] * f[:, None]

    def spot(dx, dy, width, height):
        return np.exp(-((side - dx) / width) ** 2 - ((z - dy) / height) ** 2)

    eyes = spot(31, -1, 17, 7)
    lips = spot(0, -68, 23, 9)
    cheeks = spot(38, -27, 24, 17)
    nose = spot(0, -30, 13, 19)
    mask = smooth((77 - side) / 17) * smooth((68 - z) / 19) * smooth((z + 117) / 18)
    mask *= 1 - np.clip(eyes * 1.65 + lips * 1.65, 0, 1)
    grain = rng.standard_normal(mask.shape, dtype='f')
    pores = noise(.24)
    pits = np.maximum(0, pores - .73) ** 1.4
    relief = (.033 * grain + .048 * noise(.47) + .038 * noise(1.3) - .18 * pits + .024)
    relief *= .56 + .48 * cheeks + .74 * nose
    flush = .12 * noise(6) + .07 * noise(2) + .036 * grain + .31 * cheeks + .2 * nose
    flush += .18 * spot(0, -86, 20, 10) - .22 * spot(31, -10, 15, 5)
    freckles = np.zeros_like(mask)
    for _ in range(1950):
        cx, cz = rng.uniform(-65, 65), rng.normal(-22, 14)
        radius = rng.uniform(.14, .8) ** 1.3
        i, j = round((cx + 96) * SCALE), round((cz + 120) * SCALE)
        if j < 12 or j >= SIZE - 12:
            continue
        area = np.s_[j - 12:j + 12, i - 12:i + 12]
        mark = np.exp(-((x[:, area[1]] - cx) / radius) ** 2 - ((z[area[0]] - cz) / (radius * .86)) ** 2)
        freckles[area] += mark * rng.uniform(.18, .95)
    freckles *= np.clip(.41 + .63 * cheeks + .38 * nose + .18 * noise(5) + .1 * grain, 0, 1)
    layers = np.zeros((2, SIZE, SIZE, 4), dtype='u1')
    for i, layer in enumerate((.5 + relief, .5 + flush, freckles, mask)):
        layers[0, :, :, i] = np.rint(255 * np.clip(layer, 0, 1))

    def fold(channel, points, width, depth, vertical=False):
        a, b = np.array(points, 'f').T
        if vertical:
            a, b = b, a
        if a[0] > a[-1]:
            a, b = a[::-1], b[::-1]
        axis, other = (z[:, 0], x.ravel()) if vertical else (x.ravel(), z[:, 0])
        sl = slice(*np.searchsorted(axis, [a[0], a[-1]]))
        cross = slice(*np.searchsorted(other, [b.min() - 6, b.max() + 6]))
        t = np.linspace(0, 1, len(axis[sl]), dtype='f')
        line = np.interp(axis[sl], a, b)
        for period, amplitude in [(3.1, .24), (1.1, .09), (.32, .032)]:
            knots = np.linspace(0, 1, int((a[-1] - a[0]) / period) + 2)
            line += amplitude * np.interp(t, knots, rng.normal(size=len(knots)))
        taper = np.maximum(0, np.sin(t * np.pi)) ** .63
        distance = (other[cross, None] - line) / (width * (.45 + .62 * taper))
        groove = .64 * np.exp(-distance ** 2) + .36 * np.exp(-.075 * distance ** 2)
        out = layers[1, :, :, channel]
        dest = (out.T if vertical else out)[cross, sl]
        texture = (grain.T if vertical else grain)[cross, sl]
        value = depth * groove * taper * np.clip(.91 + texture * .11, .45, 1)
        np.maximum(dest, np.rint(value * 255).astype('u1'), out=dest)

    for level, length, depth in [(27, 28, .54), (32, 41, .83), (39, 43, .73), (45, 32, .5), (51, 24, .26)]:
        knots = np.linspace(-length, length, 15)
        fold(0, [(u, level + 2.4 * np.sin(.085 * abs(u)) + rng.normal(0, .35)) for u in knots], .24, depth)
    jaw = 22 if reference else 26
    for sign in (-1, 1):
        def arc(ch, knots, width, depth, vertical=False):
            fold(ch, [(sign * a, b + rng.uniform(-.45, .45)) for a, b in knots], width, depth, vertical)
        arc(1, [(3, 5), (4, 12), (4, 18), (6, 25)], .32, .88, True)
        arc(1, [(7, 8), (9, 15), (13, 21)], .2, .51, True)
        for i, end in enumerate((6, 1, -3, -8, -14)):
            arc(2, [(43 + .7 * i, -1 - i), (50, .4 * end - 2), (60 + rng.uniform(-2, 4), end)], .17 + .026 * (i % 3), .61)
        for k in (0, 2.3, 5.5):
            arc(2, [(16 + k, -5 - k), (24, -9 - k), (33, -10.5 - k), (42, -8 - k), (49, -5 - k)], .22, .6 - .048 * k)
        arc(3, [(15, -39), (20, -45), (jaw + 1, -54), (jaw + 5, -63), (jaw + 6, -75)], .8, .83, True)
        arc(3, [(jaw + 2, -54), (jaw + 6, -64), (jaw + 9, -73)], .3, .46, True)
        arc(3, [(jaw - 1, -67), (jaw + 2, -73), (jaw + 3, -83)], .46, .71, True)
        arc(3, [(2, -82), (11, -81), (17, -78)], .37, .65)
    layers.tofile(path)


def prepare_skin(face, out, origin, axes):
    """Attach the maps to the rest mesh, not the camera. Never edit pixels of the actor's packed images."""
    path = out / 'complexion.bin'
    if not path.exists():
        atlas(path, 'Soft shadow' in face.data.attributes)
    skin, folds = np.fromfile(path, 'u1').reshape(2, SIZE, SIZE, 4).astype('f') / 255
    coords = np.empty((len(face.data.vertices), 3), 'f')
    face.data.shape_keys.key_blocks[0].data.foreach_get('co', coords.ravel())
    x, back, up = (1000 * (coords - origin) @ axes.T).T
    uv = np.column_stack((x / 192 + .5, (up + 120) / 192, smooth((42 - back) / 36)))
    attr = face.data.attributes.new('Skin coordinates', 'FLOAT_VECTOR', 'POINT')
    attr.data.foreach_set('vector', uv.ravel())
    tree = face.data.materials[0].node_tree
    node = tree.nodes.new
    link = tree.links.new
    shader = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    coordinate = node('ShaderNodeAttribute')
    coordinate.attribute_name = attr.name
    split = node('ShaderNodeSeparateXYZ')
    link(coordinate.outputs['Vector'], split.inputs[0])
    image = bpy.data.images.new('Epidermal variation', width=SIZE, height=SIZE, alpha=True, float_buffer=True)
    image.colorspace_settings.name = 'Non-Color'
    image.alpha_mode = 'CHANNEL_PACKED'
    texture = node('ShaderNodeTexImage')
    texture.image = image
    texture.extension = 'EXTEND'
    link(coordinate.outputs['Vector'], texture.inputs['Vector'])
    base = shader.inputs['Base Color'].links[0].from_socket
    destinations = [edge.to_socket for edge in base.links]
    local = node('ShaderNodeMixRGB')
    local.blend_type = 'MULTIPLY'
    link(split.outputs['Z'], local.inputs[0])
    link(base, local.inputs[1])
    link(texture.outputs['Color'], local.inputs[2])
    tone = node('ShaderNodeVectorMath')
    tone.operation = 'MULTIPLY'
    link(local.outputs[0], tone.inputs[0])
    normal = shader.inputs['Normal'].links[0].from_socket
    bump = node('ShaderNodeBump')
    link(split.outputs['Z'], bump.inputs['Strength'])
    link(texture.outputs['Alpha'], bump.inputs['Height'])
    link(normal, bump.inputs['Normal'])
    pixels = np.empty_like(skin)
    previous = None
    active = False

    def update(look, pose, strength):
        nonlocal previous, active
        d = look['Skin tone'] / 100
        warmth = look['Warmth'] / 100
        age, detail = look['Age lines'] / 100, look['Skin texture'] / 100
        pattern, freckles = look['Skin pattern'], look['Freckles'] / 100
        enabled = any((d, warmth, age, detail, freckles))
        if enabled != active:
            for socket in destinations:
                link(tone.outputs[0] if enabled else base, socket)
            link(bump.outputs[0] if enabled else normal, shader.inputs['Normal'])
            active = enabled
        if not active:
            return
        d *= .23 if d < 0 else 1
        tone.inputs[1].default_value = np.exp([-.91 * d + .066 * warmth, -1.08 * d - .033 * warmth, -1.22 * d - .19 * warmth])
        signature = (pattern, freckles, age, detail, pose, strength)
        if signature == previous:
            return
        previous = signature
        wrinkles = np.array(FOLDS[pose], 'f')
        weights = age * .78 + wrinkles * strength / 100 * (.54 * detail + .3 * age)
        crease = folds @ weights
        micro, flush, spots, mask = np.moveaxis(skin, 2, 0)
        shift = (pattern, 2 * pattern)
        pore = (np.roll(micro, shift, axis=(0, 1)) - .5) * mask * detail
        blood = (flush - .5) * mask * detail
        spot = np.roll(spots, shift, axis=(0, 1)) * mask * freckles
        luminance = 1 + pore * .56 - crease * .33
        pixels[:, :, 0] = luminance + .07 * blood - .39 * spot
        pixels[:, :, 1] = luminance - .19 * blood - .57 * spot
        pixels[:, :, 2] = luminance - .16 * blood - .62 * spot
        pixels[:, :, 3] = .5 + pore * .46 - crease * .48
        image.pixels.foreach_set(pixels.ravel())
        image.update()
        image.update_tag()
        bump.inputs['Distance'].default_value = .00039 if age or detail else 0

    return update
