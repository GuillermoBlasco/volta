import bpy
import numpy as np


def fade(start, end, value):
    t = np.clip((value - start) / (end - start), 0, 1)
    return t * t * (3 - 2 * t)


def stroma(x, y, radius, side, reference):
    rng = np.random.default_rng(741 + side)
    offset = 0 if reference else (.062, .085)[side]
    u = x - offset * fade(1, .34, radius)
    angle = np.arctan2(y, u) / (2 * np.pi)
    depth = np.hypot(u, y)

    def strands(count, bend=0):
        samples = rng.standard_normal(count, dtype='f')
        u = (angle + bend) * count
        i = np.floor(u).astype('i')
        return samples[i % count] * (1 - (u - i)) + samples[(i + 1) % count] * (u - i)

    folds = strands(23)
    bend = .009 * folds * (depth - .55) + .003 * np.sin(22 * depth + strands(38))
    spokes = strands(93, bend)
    silk = strands(341, bend) * np.sin(13 * depth + strands(76))
    collar = depth - .48 - .035 * folds - .018 * spokes
    amber = np.exp(-75 * collar ** 2)
    crypts = np.exp(-360 * collar ** 2) * strands(126, bend)
    furrows = np.sin(165 * radius + 2 * folds) * fade(.7, .86, radius)
    light = 1 + .09 * folds + .13 * spokes + .2 * silk + .29 * crypts + .055 * furrows
    light *= 1 - .29 * y - .31 * fade(.12, .68, y) - .18 * fade(.48, .34, depth)
    pigment = np.array([42, 30, 26], 'f') + amber[..., None] * [16, 7, 1]
    pigment += strands(41, bend)[..., None] * [3, 0, -2]
    color = pigment * np.clip(light, .36, 1.94)[..., None]
    rim = fade(.79, .966, radius + .014 * spokes)
    color += rim[..., None] * ([21, 17, 21] - color)
    pupil = fade(.37, .31, depth + .006 * spokes)
    return color + pupil[..., None] * ([9, 7, 11] - color)


def optics(stock, x, y, radius, reference):
    plate = stock.copy()
    for side, half in enumerate(np.hsplit(plate, 2)):
        iris = stroma(x, y, radius, side, reference)
        ivory = np.array([171, 162, 162] if reference else [155, 141, 132], 'f')
        shade = 1 - .51 * fade(-.1, .67, y + .13 * x ** 2) - .22 * fade(1, 2, radius)
        sclera = .38 * half * 255 + .62 * ivory * shade[..., None]
        for branch in (-1, 1):
            v = y + .18 + branch * (.18 * (radius - 1) + .037 * np.sin(x * 13 + side + np.sin(x * 24)))
            vessels = np.exp(-1550 * v ** 2) * fade(1.13, 1.77, radius)
            sclera -= vessels[..., None] * [1, 14, 11]
        sclera *= (1 - .15 * np.exp(-74 * (radius - 1) ** 2))[..., None]
        edge = fade(.942, 1.055, radius)
        surface = iris + edge[..., None] * (sclera - iris)
        half += fade(2.36, 1.34, radius)[..., None] * (surface / 255 - half)
    return plate


def cornea(tree, reference):
    nodes = tree.nodes
    link = tree.links.new
    surface = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL').inputs['Surface']
    original = surface.links[0].from_socket
    geometry = nodes.new('ShaderNodeNewGeometry')
    light = nodes.new('ShaderNodeEmission')
    combine = nodes.new('ShaderNodeAddShader')
    link(original, combine.inputs[0])
    link(light.outputs[0], combine.inputs[1])
    offset = -.115 if reference else .265
    spots = nodes.new('ShaderNodeMath')
    spots.operation = 'ADD'
    for i, (x, z, width) in enumerate([(offset, .133, .092), (offset + .102, .113, .043)]):
        distance = nodes.new('ShaderNodeVectorMath')
        distance.operation = 'DISTANCE'
        distance.inputs[1].default_value = (x, -np.sqrt(1 - x * x - z * z), z)
        link(geometry.outputs['Normal'], distance.inputs[0])
        spot = nodes.new('ShaderNodeMapRange')
        spot.interpolation_type = 'SMOOTHERSTEP'
        spot.inputs[1].default_value = .005
        spot.inputs[2].default_value = width
        spot.inputs[3].default_value = .65 if i else 1.65
        spot.inputs[4].default_value = 0
        link(distance.outputs['Value'], spot.inputs[0])
        link(spot.outputs[0], spots.inputs[i])
    link(spots.outputs[0], light.inputs['Strength'])

    def reflect(detail):
        light.inputs['Color'].default_value = (.86 * detail, .93 * detail, detail, 1)
        link(combine.outputs[0] if detail else original, surface)

    return reflect


def prepare_eyes(face, out):
    """Export the fitted optical plate and return a look setter. Zero restores the packed material."""
    nodes = face.data.materials[1].node_tree.nodes
    texture = next(node for node in nodes if node.type == 'TEX_IMAGE')
    shader = next(node for node in nodes if node.type == 'BSDF_PRINCIPLED')
    source = texture.image
    reference = source.size[0] == 1280
    height = 640
    y, x = np.indices((height, height), dtype='f') + .5 - height / 2
    scale = 94 if reference else 121
    radius = np.hypot(x, y) / scale
    image = source.copy()
    image.scale(2 * height, height)
    pixels = np.empty((height, 2 * height, 4), 'f')
    image.pixels.foreach_get(pixels.ravel())
    stock = pixels[:, :, :3].copy()
    plate = optics(stock, x / scale, y / scale, radius, reference)
    pixels[:, :, :3] = plate
    image.pixels.foreach_set(pixels.ravel())
    image.save(filepath=str(out / 'optics.png'))
    coat = shader.inputs['Coat Weight']
    weight = coat.default_value
    reflect = cornea(face.data.materials[1].node_tree, reference)
    pupil = np.tile(fade(.65, .49, radius), (1, 2))[..., None]
    pigment = np.tile(fade(.32, .405, radius) * fade(.963, .79, radius), (1, 2))[..., None]
    previous = None

    def update(look):
        nonlocal previous
        tone, size, detail = values = tuple(look.get(key, 0) / 100 for key in ('Iris tone', 'Iris size', 'Eye detail'))
        if values == previous:
            return
        previous = values
        coat.default_value = weight + (.46 - weight) * detail
        reflect(fade(.23, .95, detail))
        if not any(values):
            texture.image = source
            return
        blend = np.maximum(fade(0, .8, detail), pupil * fade(0, .32, detail))
        rgb = stock + (plate - stock) * blend
        if tone:
            iris = pigment * fade(.58, .22, rgb[:, :, 2:3])
            if tone > 0:
                rgb += tone * iris * (plate * np.array([1.66, 2.4, 1.92], 'f') - rgb)
            else:
                rgb *= 1 + tone * iris * np.array([.39, .33, .24], 'f')
        if size:
            factor = 1 / (1 + .075 * size * fade(1.7, 1.08, radius))
            for half in np.hsplit(rgb, 2):
                u = (x * factor + height / 2 - .5).clip(0, height - 1)
                v = (y * factor + height / 2 - .5).clip(0, height - 1)
                i, j = u.astype('i'), v.astype('i')
                k, l = np.minimum(i + 1, height - 1), np.minimum(j + 1, height - 1)
                a, b = (u - i)[..., None], (v - j)[..., None]
                half[:] = (1 - b) * ((1 - a) * half[j, i] + a * half[j, k]) + b * ((1 - a) * half[l, i] + a * half[l, k])
        pixels[:, :, :3] = rgb
        image.pixels.foreach_set(pixels.ravel())
        image.update()
        image.update_tag()
        texture.image = image

    return update
