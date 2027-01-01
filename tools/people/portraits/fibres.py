"""Grow individual hairs at dark roots on the fitted skin and along the eyelid margins."""

import bpy
import numpy as np


def smooth(low, high, values):
    t = np.clip((values - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-10)


def world(points):
    return points[..., [0, 2, 1]] * [.955, -.955, .955] + [0, .01146, 1.43]


def grow(name, points, radius, colour, rng, grey=0):
    count, steps = points.shape[:2]
    if not count:
        return
    curves = bpy.data.hair_curves.new(name)
    curves.add_curves([steps] * count)
    curves.attributes['position'].data.foreach_set('vector', world(points / 1000).astype('f').ravel())
    taper = 1 - .96 * np.linspace(0, 1, steps) ** 1.6
    sizes = rng.uniform(.68, 1.24, (count, 1)) * radius * .001 * taper
    curves.attributes.new('radius', 'FLOAT', 'POINT').data.foreach_set('value', sizes.astype('f').ravel())
    tint = np.where(rng.random((count, 1)) < grey, (.31, .26, .23), colour)
    tint *= .44 + rng.random((count, 1)) ** 2.4 * 3.2
    curves.attributes.new('Root', 'FLOAT_COLOR', 'CURVE').data.foreach_set('color', np.column_stack((tint, np.ones(count))).astype('f').ravel())
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes, wire = material.node_tree.nodes, material.node_tree.links.new
    pigment = nodes.new('ShaderNodeAttribute')
    pigment.attribute_name = 'Root'
    base = nodes['Principled BSDF']
    base.inputs['Specular IOR Level'].default_value = .14
    base.inputs['Roughness'].default_value = .62
    wire(pigment.outputs['Color'], base.inputs['Base Color'])
    strand = nodes.new('ShaderNodeBsdfHairPrincipled')
    wire(pigment.outputs['Color'], strand.inputs['Color'])
    strand.inputs['Roughness'].default_value = .39
    strand.inputs['Radial Roughness'].default_value = .49
    mix = nodes.new('ShaderNodeMixShader')
    mix.inputs[0].default_value = .13
    wire(base.outputs[0], mix.inputs[1])
    wire(strand.outputs[0], mix.inputs[2])
    wire(mix.outputs[0], nodes['Material Output'].inputs['Surface'])
    curves.materials.append(material)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, curves))


def eyelids(v, mirror, rng, makeup):
    waterline = bpy.data.curves.new('Lower lid meniscus', 'CURVE')
    waterline.dimensions = '3D'
    waterline.resolution_u = 5
    waterline.bevel_depth = .00020 + .00008 * makeup
    waterline.bevel_resolution = 3
    film = bpy.data.materials.new('Wet lid margin')
    film.use_nodes = True
    shader = film.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (.31, .092, .072, 1)
    shader.inputs['Roughness'].default_value = .22 - .075 * makeup
    shader.inputs['Coat Weight'].default_value = .32 + .55 * makeup
    waterline.materials.append(film)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(waterline.name, waterline))
    for side in (-1, 1):
        edge = np.r_[6686, 6680, 6677, 6674, 6673, 6748, 7144:7156, 6561]
        lip = v[edge if side < 0 else mirror[edge]].copy()
        lip[:, 2] += .23 + .28 * makeup
        curve = waterline.splines.new('NURBS')
        curve.points.add(len(lip) - 1)
        curve.use_endpoint_u = True
        for i, (point, xyz) in enumerate(zip(curve.points, world(lip / 1000))):
            point.co = (*xyz, 1)
            point.radius = .32 + .59 * np.sin(i * np.pi / len(lip)) + 2.2 * np.exp(-((i - 3) / 2.3) ** 2)
        for upper, rim in enumerate([np.arange(12227, 12240), np.arange(12240, 12252)]):
            ids = rim if side < 0 else mirror[rim]
            ordered = ids[np.argsort(abs(v[ids, 0]))]
            count = 133 + round(227 * makeup) if upper else 82
            u = np.linspace(.075, .98, count) + rng.normal(0, .012, count)
            pos = np.interp(u, [0, 1], abs(v[ordered[[0, -1]], 0]))
            root = np.stack([np.interp(pos, abs(v[ordered, 0]), axis) for axis in v[ordered].T], axis=1)
            sign = 1 if upper else -1
            root[:, 1] += rng.uniform(-.52, -.24, count) if upper else rng.uniform(-.14, .23, count)
            root[:, 2] += np.interp(pos, [20, 25, 30, 37, 43], [.7, 1.19, 1.78 if upper else 1.19, 1.48, .85])
            t = np.linspace(0, 1, 6)[None, :]
            length = rng.uniform(.68, 1.19, (count, 1)) * (6.6 if upper else 3.9) * np.sin(.17 + np.clip(u[:, None], 0, 1) * 2.6)
            direction = np.column_stack((side * (.98 * u - .21), np.full(count, -.24 if upper else -.54), np.ones(count)))
            direction += rng.normal(0, .125, (count, 3))
            radius = .036 if upper else .024
            if upper and makeup:
                outer = smooth(.08, .74, u)
                root[:, 2] += (.31 + .65 * outer) * makeup
                direction[:, 0] += side * .48 * outer * makeup
                direction[:, 1] += .22 * makeup
                extensions = rng.uniform(.73, 1.13, count) * (4.3 + outer * 5.85)
                length[:, 0] += (extensions - length[:, 0]) * makeup
                radius += .027 * makeup
            elif makeup:
                root[:, 2] += .49 * makeup
                radius += .016 * makeup
                length *= 1 + .26 * makeup
            curl = sign * .71 - (.12 * makeup if upper else 0)
            path = direction[:, None] + t[:, :, None] ** 1.6 * np.array([0, curl, -.22])
            grow('Upper lashes' if upper else 'Lower lashes', root[:, None] + path * (length * t)[:, :, None], radius, (.006, .004, .003), rng)


def facial_hair(vertices, head, pigment, options):
    rng = np.random.default_rng(815)
    v = vertices * 1000
    eyelids(v, head['mirror_indices'], rng, options.get('makeup', 0))
    groups = dict(zip(head['vertex_group_names'], head['vertex_groups']))
    tri = head['triangles']
    center = v[tri].mean(1)
    active = (groups['skin_exterior'][tri] > .5).all(1) & (center[:, 2] > 28) & (center[:, 1] > 143) & (center[:, 1] < 337)
    triangles = tri[active]
    a, b, c = v[triangles].transpose(1, 0, 2)
    normals = np.cross(b - a, c - a)
    area = np.linalg.norm(normals, axis=1) * .5
    area[center[active, 1] > 305] *= 2.5
    indices = rng.choice(len(area), int(area.sum() * 4.1), p=area / area.sum())
    weights = rng.dirichlet(np.ones(3), len(indices))
    roots = np.einsum('ijk,ij->ik', v[triangles[indices]], weights)
    uv = np.einsum('ijk,ij->ik', head['triangle_uvs'][active][indices], weights)
    normal = unit(normals[indices])
    w, h = pigment.size
    pixels = np.empty(w * h * 4, 'f')
    pigment.pixels.foreach_get(pixels)
    u, t = np.clip(uv * [w, h], 0, [w - 1, h - 1]).astype('i').T
    red = pixels.reshape(h, w, 4)[t, u, 0]
    x, y, z = roots.T
    span = abs(x)
    side = np.sign(x)
    brows = smooth(.46 + .12 * options.get('makeup', 0), .10, red) * smooth(8, 15, span) * smooth(59, 49, span)
    arch = 317 + 4.1 * np.sin((span - 15) / 39 * np.pi)
    brows *= smooth(7, 3, abs(y - arch)) * smooth(78, 99, z)
    crown = np.interp(span, [0, 8, 18, 26, 34, 48, 62, 72], [206, 204, 196, 218, 210, 242, 259, 283])
    jaw = smooth(crown + 4, crown - 7, y) * smooth(151, 174, y) * smooth(33, 54, z)
    lip = smooth(251, 242, y) * smooth(232 - .008 * span ** 2, 237 - .008 * span ** 2, y) * smooth(31, 23, span)
    soul = smooth(13, 7, span) * smooth(220, 213, y) * smooth(196, 201, y)
    fringe = smooth(201, 188, y) * smooth(147, 161, y) * smooth(41, 79, z) * smooth(64, 56, span)
    density = np.maximum.reduce((lip, jaw, soul)) * (.11 + .89 * smooth(.56, .06, red))
    density *= smooth(10, 15, abs(y - 228) + span * .22) + lip * .56
    density = np.maximum(density, .64 * fringe)
    density *= 1 - smooth(279, 300, y)
    trimmed = options.get('beard') == 'trimmed'
    if trimmed:
        patch = .87 + .12 * np.cos(x * .33 + y * .21) + .09 * np.sin(y * .57 - x * .14)
        cheek = smooth(247, 215, y - .77 * (span - 38)) * smooth(23, 41, span) * smooth(27, 57, z)
        bridge = smooth(12, 4, abs(span - 25)) * smooth(201, 217, y) * smooth(245, 228, y)
        chin_fill = smooth(210, 192, y) * smooth(54, 72, z) * smooth(51, 35, span)
        density *= .87
        density = np.maximum(density, np.maximum.reduce((cheek * .72, .84 * bridge, .92 * chin_fill, lip)) * patch)
        density *= smooth(148, 174, y) * smooth(66, 48, span - .46 * (y - 166))
        lips = np.maximum(groups['upper_lip'], groups['lower_lip'])
        bare = np.einsum('ij,ij->i', lips[triangles[indices]], weights)
        density *= smooth(.72, .12, bare)
        brows = np.minimum(1, brows * 2.1)
    elif not options.get('beard', False):
        density *= 0
    selected = rng.random(len(x)) < np.maximum(brows * .71, density * .45)
    n = selected.sum()
    root, normals = roots[selected], normal[selected]
    sign, span, height = side[selected], span[selected], y[selected]
    moustache, brow = lip[selected] > .2, brows[selected] > 0
    chin = smooth(58, 12, span) * smooth(230, 181, height)
    drift = np.sin(root[:, 0] * .38) * .17 + np.cos(height * .53) * .13
    outward = np.where(moustache, .57 * smooth(0, 18, span), -.22 - .16 * chin)
    sweep = np.column_stack((sign * outward + drift, -np.ones(n), np.full(n, -.12)))
    sweep[brow] = np.column_stack((sign, .84 - .030 * span, -.25 * np.ones(n)))[brow]
    sweep += rng.normal(0, .21, sweep.shape)
    tangent = unit(sweep - normals * (sweep * normals).sum(1, keepdims=True))
    cross = np.cross(tangent, normals)
    lengths = np.where(brow, 5.7, np.where(moustache, 7.8, 6.2 + 3.8 * chin)) * rng.uniform(.51, 1.34, n)
    if trimmed:
        lengths[~brow] *= (.76 + .105 * chin - .19 * moustache)[~brow]
    t = np.linspace(0, 1, 7)[None, :, None]
    wave = t * rng.uniform(2, 8, (n, 1, 1)) + rng.uniform(0, 6.28, (n, 1, 1))
    lift = rng.uniform(.3, .85, (n, 1, 1)) - .31 * t
    lift[brow] *= .55
    comb = tangent[:, None] + normals[:, None] * (lift + .05 * np.cos(wave)) + .15 * cross[:, None] * np.sin(wave)
    comb[~brow, :, 1] -= .34 * t[:, :, 0]
    path = root[:, None] - normals[:, None] * .063 + unit(comb) * lengths[:, None, None] * t
    pigment = options.get('fibre', (.015, .008, .005))
    grow('Brows', path[brow], .037, np.asarray(pigment) * 1.55, rng)
    grow('Beard', path[~brow], .043 if trimmed else .044, pigment, rng, options.get('grey', .018))
