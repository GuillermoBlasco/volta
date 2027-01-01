import json
from math import atan2, cos, radians, sin, tan
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Color, Matrix, Vector
from mathutils.bvhtree import BVHTree
import numpy as np


folder = Path(sys.argv[sys.argv.index('--') + 1])
config = json.loads((folder / 'scene.json').read_text())
rng = np.random.default_rng(config['seed'])
scene = bpy.context.scene


def values(name, dtype='f'):
    return np.fromfile(folder / name, dtype=dtype)


def linear(rgb):
    return tuple(Color([(rgb >> k & 255) / 255 for k in (16, 8, 0)]).from_srgb_to_scene_linear())


def material(name, color, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    shader = tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    return mat, tree, shader


def mesh(name, coords, triangles, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(coords.tolist(), [], triangles.tolist())
    data.polygons.foreach_set('use_smooth', np.ones(len(triangles), dtype=bool))
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    data.materials.append(mat)
    return obj


def texture(tree, name, space='sRGB'):
    node = tree.nodes.new('ShaderNodeTexImage')
    node.image = bpy.data.images.load(str(folder / name))
    node.image.colorspace_settings.name = space
    return node.outputs['Color']


def face(points):
    mat, tree, shader = material('Skin', (.5, .25, .16), .46)
    nodes, link = tree.nodes, tree.links.new
    shader.subsurface_method = 'RANDOM_WALK_SKIN'
    shader.inputs['Subsurface Weight'].default_value = .39
    shader.inputs['Subsurface Radius'].default_value = (1, .39, .21)
    shader.inputs['Subsurface Scale'].default_value = .0015
    shader.inputs['IOR'].default_value = 1.39
    base = nodes.new('ShaderNodeMixRGB')
    roots = nodes.new('ShaderNodeAttribute')
    roots.attribute_name = 'Roots'
    link(roots.outputs['Fac'], base.inputs[0])
    link(texture(tree, 'skin.png'), base.inputs[1])
    base.inputs[2].default_value = (*hair_color, 1)
    link(base.outputs[0], shader.inputs['Base Color'])
    surface = nodes.new('ShaderNodeSeparateXYZ')
    link(texture(tree, 'surface.png', 'Non-Color'), surface.inputs[0])
    normal = nodes.new('ShaderNodeCombineXYZ')
    link(surface.outputs[0], normal.inputs[0])
    link(surface.outputs[1], normal.inputs[1])
    normal.inputs[2].default_value = 1
    link(surface.outputs[2], shader.inputs['Roughness'])
    folds = nodes.new('ShaderNodeNormalMap')
    folds.inputs['Strength'].default_value = 1.17
    link(normal.outputs[0], folds.inputs['Color'])
    pores = nodes.new('ShaderNodeTexNoise')
    link(nodes.new('ShaderNodeTexCoord').outputs['Object'], pores.inputs['Vector'])
    pores.inputs['Scale'].default_value = 1420
    pores.inputs['Detail'].default_value = 2.5
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = .00024
    bump.inputs['Strength'].default_value = .54
    link(pores.outputs['Fac'], bump.inputs['Height'])
    link(folds.outputs[0], bump.inputs['Normal'])
    link(bump.outputs[0], shader.inputs['Normal'])
    indices = values('faces', 'H')
    triangles = values('original', 'H')[indices].reshape(-1, 3)
    obj = mesh('Face', points, triangles, mat)
    uv = values('uv', 'H').reshape(-1, 2)[indices].astype('f') / 65535
    uv[:, 1] = 1 - uv[:, 1]
    obj.data.uv_layers.new().data.foreach_set('uv', uv.ravel())
    mask = np.maximum(values('hair-roots', 'B'), values('beard-roots', 'B') * .72)
    attr = obj.data.attributes.new('Roots', 'FLOAT', 'POINT')
    attr.data.foreach_set('value', (mask / 255).astype('f'))
    smooth = obj.modifiers.new('Silhouette', 'SUBSURF')
    smooth.levels = smooth.render_levels = 1
    return BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())


def enamel():
    mat, tree, shader = material('Enamel', (.57, .48, .41), .33)
    nodes, link = tree.nodes, tree.links.new
    position = nodes.new('ShaderNodeSeparateXYZ')
    link(nodes.new('ShaderNodeNewGeometry').outputs['Position'], position.inputs[0])
    scale = nodes.new('ShaderNodeMath')
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = np.pi / .0082
    link(position.outputs[0], scale.inputs[0])
    arch = nodes.new('ShaderNodeMath')
    arch.operation = 'SINE'
    link(scale.outputs[0], arch.inputs[0])
    distance = nodes.new('ShaderNodeMath')
    distance.operation = 'ABSOLUTE'
    link(arch.outputs[0], distance.inputs[0])
    color = nodes.new('ShaderNodeValToRGB')
    color.color_ramp.elements[0].color = (.12, .085, .06, 1)
    color.color_ramp.elements[1].color = (.62, .53, .47, 1)
    color.color_ramp.elements.new(.18).color = (.43, .34, .27, 1)
    link(distance.outputs[0], color.inputs[0])
    link(color.outputs[0], shader.inputs['Base Color'])
    link(color.outputs[0], shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = .18
    return mat


def iris_map():
    pixels = 512
    y, x = np.mgrid[-1:1:complex(pixels), -1:1:complex(pixels)]
    d = np.hypot(x, y)
    angle = np.arctan2(y, x) / (2 * np.pi)

    def spokes(count, turn):
        knots = rng.normal(0, 1, count)
        return np.interp((angle + turn * d) * count, np.arange(count), knots, period=count)

    grain = spokes(210, .032) * .22 + spokes(97, -.025) * .21 + spokes(34, 0) * .18
    collar = np.exp(-((d - .238 - spokes(53, 0) * .023) / .047) ** 2)
    pigment = np.array(linear(config['eyes']))
    iris = (pigment * .74 + pigment.mean() * .26) * np.maximum(.22, .98 + grain - y * .82)[:, :, None]
    iris *= np.clip((d - .115) / .12, .48, 1)[:, :, None]
    iris += np.array([.056, .031, .012]) * collar[:, :, None]
    iris *= np.clip((.431 - d) / .108, .22, 1)[:, :, None]
    pupil = np.clip((.165 - d) / .018, 0, 1)[:, :, None]
    iris = iris * (1 - pupil) + np.array([.003, .002, .002]) * pupil
    sclera = np.array([.32, .293, .278]) - np.array([.126, .19, .186]) * np.clip((d - .47) * 2.65, 0, 1)[:, :, None]
    mix = np.clip((d - .384) / .067, 0, 1)[:, :, None]
    rgb = iris * (1 - mix) + sclera * mix
    image = bpy.data.images.new('Iris', pixels, pixels, float_buffer=True)
    image.pixels.foreach_set(np.dstack([rgb, np.ones_like(x)]).astype('f').ravel())
    return image


def eyes(pair, surface):
    mat, tree, shader = material('Iris and sclera', (.35, .29, .25), .54)
    shader.inputs['Specular IOR Level'].default_value = 0
    node = tree.nodes.new('ShaderNodeTexImage')
    node.image = iris_map()
    contact = tree.nodes.new('ShaderNodeAttribute')
    contact.attribute_name = 'Lid contact'
    shade = tree.nodes.new('ShaderNodeMixRGB')
    shade.blend_type = 'MULTIPLY'
    shade.inputs[2].default_value = (.4, .29, .26, 1)
    tree.links.new(contact.outputs['Fac'], shade.inputs[0])
    tree.links.new(node.outputs[0], shade.inputs[1])
    tree.links.new(shade.outputs[0], shader.inputs['Base Color'])
    cornea, film, glass = material('Cornea', (1, 1, 1), .105)
    glass.inputs['Transmission Weight'].default_value = 1
    glass.inputs['IOR'].default_value = 1.376
    tear = film.nodes.new('ShaderNodeAttribute')
    tear.attribute_name = 'Tear film'
    glass.inputs['Emission Color'].default_value = (.20, .187, .17, 1)
    film.links.new(tear.outputs['Fac'], glass.inputs['Emission Strength'])
    for x, y, z, radius, front in pair:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=112, ring_count=80, radius=1, location=(x, y, z))
        eye = bpy.context.object
        eye.scale = (radius, radius, z - front)
        eye.rotation_euler.y = config['glance'] + atan2(x, .83)
        eye.rotation_euler.x = -.038
        bpy.ops.object.shade_smooth()
        shell = eye.copy()
        shell.data = eye.data.copy()
        scene.collection.objects.link(shell)
        shell.visible_shadow = False
        shell.data.materials.append(cornea)
        eye.data.materials.append(mat)
        coords = np.array([v.co[:] for v in eye.data.vertices])
        indices = np.array([loop.vertex_index for loop in eye.data.loops])
        uv = coords[indices, :2] * .5 + .5
        eye.data.uv_layers.active.data.foreach_set('uv', uv.astype('f').ravel())
        cap = np.clip(1 - (coords[:, 0] ** 2 + coords[:, 1] ** 2) / .46 ** 2, 0, 1) * (coords[:, 2] < 0)
        coords[:, 2] -= .044 * cap ** 1.22
        shell.data.vertices.foreach_set('co', coords.astype('f').ravel())
        coords[:, 2] += .153 * cap
        eye.data.vertices.foreach_set('co', (coords * .997).astype('f').ravel())
        occlusion = np.zeros(len(coords), dtype='f')
        wet = np.zeros_like(occlusion)
        highlight = sin(radians(config['yaw']) + eye.rotation_euler.y + .26)
        for vertex in shell.data.vertices:
            if vertex.co.z > -.4:
                continue
            point = eye.matrix_world @ vertex.co
            closest, _, _, distance = surface.find_nearest(point, .006)
            if closest is None:
                continue
            above = closest.y - point.y
            reach = .0058 if above > 0 else .0027
            occlusion[vertex.index] = max(0, 1 - distance / reach) ** 1.35
            if above <= 0 and distance < .00085:
                glint = max(.13, 1 - abs(vertex.co.x - highlight) / .53)
                wet[vertex.index] = glint * (1 - abs(distance - .00024) / .00061)
        eye.data.attributes.new('Lid contact', 'FLOAT', 'POINT').data.foreach_set('value', occlusion)
        shell.data.attributes.new('Tear film', 'FLOAT', 'POINT').data.foreach_set('value', wet)


def groom(name, steps, surface):
    guides = values(name).reshape(-1, steps, 3)
    count = len(guides)
    copies, width, spread = {'hair': (max(8, 82000 // count), .00005, .0011), 'brows': (4, .000033, .00038),
                             'lashes': (2, .000046, .000075), 'beard': (6, .000047, .00065)}[name]
    t = np.linspace(0, 1, steps, dtype='f')[None, :, None]
    points = np.repeat(guides, copies, axis=0)
    n = len(points)
    offset = rng.normal(0, spread, (n, 1, 3))
    drift = rng.normal(0, spread * 1.15, (n, 1, 3))
    curl = rng.uniform(0, 2 * np.pi, (n, 1, 3))
    radius = width * rng.uniform(.64, 1.33, (n, 1)) * (1 - .96 * t[:, :, 0] ** 2.1)
    if name == 'hair':
        wisps = rng.random(n) < .14
        roots = points[wisps, :1]
        length = rng.uniform(.32, 1.1, (len(roots), 1, 1))
        points[wisps] = roots + (points[wisps, 1:2] - roots) * length * t
        offset[wisps] = np.clip(3.2 * offset[wisps], -.005, .005)
        radius[wisps] *= .7
        drift[rng.random(n) < .035] *= 3.2
    elif name in ('beard', 'brows'):
        points += (points - points[:, :1]) * rng.uniform(-.43, .14, (n, 1, 1))
    points += offset * (1 - .68 * t) + drift * t + np.sin(curl + t * 9) * spread * .42 * t
    if name != 'lashes':
        for root in points[:, 0]:
            hit, normal, _, _ = surface.find_nearest(root, .01)
            if hit is not None:
                root[:] = hit - normal * .000045
    curves = bpy.data.hair_curves.new(name)
    curves.add_curves([steps] * n)
    curves.attributes['position'].data.foreach_set('vector', points.astype('f').ravel())
    curves.attributes.new('radius', 'FLOAT', 'POINT').data.foreach_set('value', radius.astype('f').ravel())
    obj = bpy.data.objects.new(name, curves)
    scene.collection.objects.link(obj)
    mat, tree, base = material(name, hair_color, .42)
    base.inputs['Specular IOR Level'].default_value = .08
    base.inputs['Roughness'].default_value = .68
    hair = tree.nodes.new('ShaderNodeBsdfHairPrincipled')
    hair.inputs['Roughness'].default_value = .34
    hair.inputs['Radial Roughness'].default_value = .38
    hair.inputs['Random Roughness'].default_value = .24
    pigment = linear(config['hair']) if name != 'lashes' else (.006, .004, .003)
    grey = config['grey'] * {'hair': 1, 'beard': 1, 'brows': .4, 'lashes': 0}[name]
    shades = np.where(rng.random((n, 1)) < grey, (.32, .30, .27), pigment)
    lock = rng.uniform(.74, 1.26, (count, 1)).repeat(copies, axis=0)
    shades *= lock * (.47 + 1.67 * rng.random((n, 1)) ** 2.6)
    attr = curves.attributes.new('Fibre', 'FLOAT_COLOR', 'CURVE')
    attr.data.foreach_set('color', np.column_stack((shades, np.ones(n))).astype('f').ravel())
    color = tree.nodes.new('ShaderNodeAttribute')
    color.attribute_name = 'Fibre'
    tree.links.new(color.outputs['Color'], hair.inputs['Color'])
    tree.links.new(color.outputs['Color'], base.inputs['Base Color'])
    blend = tree.nodes.new('ShaderNodeMixShader')
    blend.inputs[0].default_value = .21 if name == 'hair' else .08
    tree.links.new(base.outputs[0], blend.inputs[1])
    tree.links.new(hair.outputs[0], blend.inputs[2])
    tree.links.new(blend.outputs[0], tree.nodes.get('Material Output').inputs[0])
    curves.materials.append(mat)


def wardrobe(points):
    shirt = material('Charcoal knit', (.023, .034, .04), .86)[0]
    triangles = values('shirt', 'H').reshape(-1, 3)
    obj = mesh('Shirt', points, triangles, shirt)
    normals = np.empty_like(points)
    obj.data.vertices.foreach_get('normal', normals.ravel())
    obj.data.vertices.foreach_set('co', (points + normals * .005).ravel())
    cloth = bmesh.new()
    cloth.from_mesh(obj.data)
    bmesh.ops.bisect_plane(cloth, geom=[*cloth.verts, *cloth.edges, *cloth.faces],
                           plane_co=(0, -.146, 0), plane_no=(0, 1, -.2), clear_outer=True)
    cloth.to_mesh(obj.data)
    cloth.free()
    obj.modifiers.new('Neckline', 'SUBSURF').render_levels = 1
    obj.modifiers.new('Hem', 'SOLIDIFY').thickness = .002


def preserve_detail():
    scene.cycles.use_denoising = True
    bpy.context.view_layer.cycles.denoising_store_passes = True
    tree = bpy.data.node_groups.new('Portrait', 'CompositorNodeTree')
    scene.compositing_node_group = tree
    tree.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    layers = tree.nodes.new('CompositorNodeRLayers')
    mix = tree.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs[0].default_value = .16
    tree.links.new(layers.outputs['Image'], mix.inputs[6])
    tree.links.new(layers.outputs['Noisy Image'], mix.inputs[7])
    tree.links.new(mix.outputs[2], tree.nodes.new('NodeGroupOutput').inputs['Image'])


def photograph():
    yaw, pitch = radians(config['yaw']), radians(config['pitch'])
    zoom = config['zoom']
    target = Vector((0, -.025 / zoom, .052))
    back = Vector((sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch)))
    right = Vector((0, 1, 0)).cross(back).normalized()
    up = back.cross(right)
    bpy.ops.object.camera_add(location=target + back * .83)
    camera = scene.camera = bpy.context.object
    camera.rotation_euler = Matrix([right, up, back]).transposed().to_euler()
    camera.data.lens = 18 * zoom * 1.09 / tan(radians(13))
    for offset, watts, size, color in [(right * -.49 + up * .42 + back * .54, 10.1, .51, (1, .94, .9)),
                                       (right * .47 - up * .045 + back * .54, 2.4, .74, (.76, .86, 1)),
                                       (right * .38 + up * .32 - back * .35, 5.8, .46, (.84, .93, 1)),
                                       (right * -.095 + up * .112 + back * .59, .82, .09, (1, .97, .91))]:
        location = target + offset
        bpy.ops.object.light_add(type='AREA', location=location)
        light = bpy.context.object
        light.rotation_euler = (target - location).to_track_quat('-Z', 'Y').to_euler()
        light.data.energy = watts
        light.data.shape = 'DISK'
        light.data.size = size
        light.data.color = color
    scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value = (.052, .061, .082, 1)
    scene.view_settings.exposure = -.4
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    devices = prefs.get_devices_for_type('METAL') if sys.platform == 'darwin' else []
    if any(d.type == 'METAL' for d in devices):
        prefs.compute_device_type = 'METAL'
        for device in devices:
            device.use = device.type == 'METAL'
        scene.cycles.device = 'GPU'
    scene.cycles.samples = 16
    scene.cycles.max_bounces = 4
    preserve_detail()
    scene.cycles.sample_clamp_indirect = 2.0
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = scene.render.resolution_y = 1200
    scene.render.filepath = str(folder / 'portrait.png')
    bpy.ops.render.render(write_still=True)


bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
points = values('points')
start = config['skinCount'] * 3
end = start + config['mouthCount'] * 3
hair_color = np.array(linear(config['hair'])) * (1 - config['grey']) + config['grey'] * .23
surface = face(points[:start].reshape(-1, 3))
mouth = mesh('Mouth', points[start:end].reshape(-1, 3), values('teeth', 'H').reshape(-1, 3), enamel())
mouth.data.materials.append(material('Tongue', (.23, .046, .044), .32)[0])
tongue = set(values('tongue', 'H'))
for polygon in mouth.data.polygons:
    polygon.material_index = int(polygon.vertices[0] in tongue)
eyes(points[-10:].reshape(2, 5), surface)
wardrobe(points[end:-10].reshape(-1, 3))
for name, steps in config['steps'].items():
    groom(name, steps, surface)
photograph()
