"""Build a packed, static Cycles study from a fitted head and its surface atlas."""

import argparse
import json
from math import cos, radians, sin
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[1] / 'blender')]
import cinema
from fibres import facial_hair, smooth, world
from portrait_eyes import stroma


def material(name, rgb, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    shader = tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Roughness'].default_value = roughness
    return mat, tree, shader


def skin(folder, base, makeup, finish):
    mat, tree, shader = material('Complexion', base, .408)
    fields = shader.inputs
    shader.subsurface_method = 'RANDOM_WALK_SKIN'
    fields['Subsurface Weight'].default_value = .29 + .12 * finish
    fields['Subsurface Radius'].default_value = (1, .41, .21)
    fields['Subsurface Scale'].default_value = .00135
    fields['IOR'].default_value = 1.39
    fields['Specular IOR Level'].default_value = .44 + .084 * makeup
    new, link = tree.nodes.new, tree.links.new
    pigment = new('ShaderNodeTexImage')
    pigment.image = bpy.data.images.load(str(folder / 'Dermis.png'))
    geometry = new('ShaderNodeNewGeometry')
    axis = new('ShaderNodeSeparateXYZ')
    link(geometry.outputs['Position'], axis.inputs[0])
    transition = new('ShaderNodeMapRange')
    transition.interpolation_type = 'SMOOTHERSTEP'
    transition.inputs['From Min'].default_value = 1.557
    transition.inputs['From Max'].default_value = 1.606
    link(axis.outputs['Z'], transition.inputs[0])
    blend = new('ShaderNodeMixRGB')
    link(transition.outputs[0], blend.inputs[0])
    mottling = new('ShaderNodeTexNoise')
    link(geometry.outputs['Position'], mottling.inputs[0])
    mottling.inputs['Scale'].default_value = 93
    mottling.inputs['Detail'].default_value = 7
    tones = new('ShaderNodeMixRGB')
    tones.inputs[1].default_value = (*(.69 * base), 1)
    tones.inputs[2].default_value = (*(1.14 * base), 1)
    link(mottling.outputs['Fac'], tones.inputs[0])
    link(tones.outputs['Color'], blend.inputs[1])
    link(pigment.outputs['Color'], blend.inputs[2])
    link(blend.outputs[0], fields['Base Color'])
    surface = tree.nodes.new('ShaderNodeTexImage')
    surface.image = bpy.data.images.load(str(folder / 'Relief.png'))
    surface.image.colorspace_settings.name = 'Non-Color'
    bump = tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .56 - .18 * finish
    bump.inputs['Distance'].default_value = .00052
    noise = new('ShaderNodeTexNoise')
    link(geometry.outputs['Position'], noise.inputs[0])
    noise.inputs['Scale'].default_value = 1750
    relief = new('ShaderNodeMixRGB')
    link(transition.outputs[0], relief.inputs[0])
    roughness = new('ShaderNodeMapRange')
    roughness.inputs['To Min'].default_value = .295 - .106 * makeup - .024 * finish
    roughness.inputs['To Max'].default_value = .537 - .029 * makeup - .062 * finish
    link(mottling.outputs['Fac'], roughness.inputs[0])
    if makeup:
        lips = new('ShaderNodeAttribute')
        lips.attribute_name = 'Lip gloss'
        gloss = new('ShaderNodeMixRGB')
        link(lips.outputs['Fac'], gloss.inputs[0])
        link(roughness.outputs[0], gloss.inputs[1])
        gloss.inputs[2].default_value = (.247, .247, .247, 1)
        link(gloss.outputs[0], fields['Roughness'])
        link(lips.outputs['Fac'], fields['Coat Weight'])
        fields['Coat Roughness'].default_value = .226
        link(bump.outputs[0], fields['Coat Normal'])
    else:
        link(roughness.outputs[0], fields['Roughness'])
    link(noise.outputs[0], relief.inputs[1])
    link(surface.outputs[0], relief.inputs[2])
    link(relief.outputs[0], bump.inputs['Height'])
    tree.links.new(bump.outputs[0], fields['Normal'])
    return mat, pigment.image


def eyes(options):
    mat, tree, shader = material('Iris and sclera', (.52, .43, .395), .48)
    shader.inputs['Specular IOR Level'].default_value = .04
    albedo = tree.nodes.new('ShaderNodeTexImage')
    size = 768
    image = bpy.data.images.new('Radial iris', width=size, height=size)
    y, x = np.mgrid[-1:1:complex(size), -1:1:complex(size)] * 2.85
    radius = np.hypot(x, y)
    tint = np.array(options.get('iris', [1.26, 1.16, 1.10]))
    ring = stroma(x, y, radius, 0, False) * tint
    pale = smooth(1.46, 2.6, tint.max())
    if pale:
        ring += .63 * pale * (ring.mean(2, keepdims=True) - ring)
        ring += pale * (1 - smooth(.72, 1, radius))[..., None] * 6
        ring *= 1 - pale * (.16 + .14 * smooth(.16, .86, -y))[..., None]
        pupil = smooth(.428, .358, radius)
        ring += pale * pupil[..., None] * ([8, 8, 10] - ring)
    if 'pupil' in options:
        pupil = smooth(options['pupil'] + .03, options['pupil'] - .03, radius)
        ring += pupil[..., None] * ([5, 6, 9] - ring)
    ivory = np.array([149, 124, 114]) * (1 - .37 * smooth(-.21, .71, y) - .40 * smooth(.96, 2.3, radius))[..., None]
    finish = options.get('retouch', 0)
    ivory *= 1 + (.13 + .15 * finish) * pale
    if finish:
        iris_light = np.exp(-((radius - .68) / .2) ** 2) * smooth(.48, -.4, y)
        ring *= 1 + (1.13 * finish * iris_light)[..., None]
    vessels = np.exp(-1050 * (y + .24 + .22 * np.sin(x * 5 + .12 * np.sin(x * 27))) ** 2)
    ivory -= (vessels * smooth(1.12, 1.75, radius))[..., None] * [2, 20, 17]
    colour = ring + smooth(.91 - .13 * pale, 1.1 + .075 * pale, radius)[..., None] * (ivory - ring)
    image.pixels.foreach_set(np.dstack((colour / 255, np.ones_like(radius))).astype('f').ravel())
    image.update()
    image.pack()
    albedo.image = image
    tree.links.new(albedo.outputs[0], shader.inputs['Base Color'])
    cornea, tree, _ = material('Tear film', (1, 1, 1), .07)
    new, link = tree.nodes.new, tree.links.new
    clear = new('ShaderNodeBsdfTransparent')
    reflection = new('ShaderNodeBsdfGlossy')
    polish = min(1, finish * 2.5)
    reflection.inputs['Roughness'].default_value = .044 + (.025 - .022 * pale) * (1 - polish)
    if polish:
        reflection.inputs['Color'].default_value = (1 + .46 * polish, 1 + .49 * polish, 1 + .53 * polish, 1)
    fresnel = new('ShaderNodeFresnel')
    fresnel.inputs['IOR'].default_value = 1.376
    surface = new('ShaderNodeMixShader')
    link(fresnel.outputs[0], surface.inputs[0])
    link(clear.outputs[0], surface.inputs[1])
    link(reflection.outputs[0], surface.inputs[2])
    link(surface.outputs[0], tree.nodes['Material Output'].inputs['Surface'])
    return mat, cornea


def silver(curves, change, seed):
    """Reduce pigment strand by strand, starting at the temples. Keep the same roots and guides."""
    rng = np.random.default_rng(seed)
    for hair in curves:
        offsets = np.empty(len(hair.curve_offset_data), 'i')
        hair.curve_offset_data.foreach_get('value', offsets)
        coordinates = np.empty((len(hair.position_data), 3), 'f')
        hair.position_data.foreach_get('vector', coordinates.ravel())
        x, _, z = coordinates[offsets[:-1]].T
        temple = smooth(.038, .068, abs(x)) * smooth(1.81, 1.736, z)
        fraction = change * (.37 + .46 * temple)
        pale = rng.random(len(x)) < fraction
        level = pale * rng.uniform(.87, .998, len(x))
        hair.attributes.new('Silver', 'FLOAT', 'CURVE').data.foreach_set('value', level.astype('f'))
    for material in {hair.materials[0] for hair in curves}:
        tree = material.node_tree
        melanin = tree.nodes['Principled Hair BSDF'].inputs['Melanin']
        mask = tree.nodes.new('ShaderNodeAttribute')
        mask.attribute_name = 'Silver'
        mix = tree.nodes.new('ShaderNodeMixRGB')
        tree.links.new(mask.outputs['Fac'], mix.inputs[0])
        if melanin.is_linked:
            tree.links.new(melanin.links[0].from_socket, mix.inputs[1])
        else:
            mix.inputs[1].default_value = (*([melanin.default_value] * 3), 1)
        mix.inputs[2].default_value = (.012, .012, .012, 1)
        tree.links.new(mix.outputs[0], melanin)


def fitted_head(model, vertices, folder, options, base, collar):
    groups = dict(zip(model['vertex_group_names'], model['vertex_groups'] > .5))
    faces = model['quads']
    uv = model['quad_uvs'].copy()
    slots = np.zeros(len(faces), 'i')
    slots[~groups['skin'][faces].all(1) | groups['mouth_sock'][faces].all(1)] = 1
    slots[groups['teeth'][faces].all(1)] = 2
    for eye in ('right_eye', 'left_eye'):
        pupil = vertices[groups[eye] & groups['pupils']].mean(0)
        inside = (groups[eye] & groups['eye_interiors'])[faces].all(1)
        coords = vertices[faces[inside]] - pupil
        if 'gaze' in options:
            yaw = radians(options['gaze']) - pupil[0] / 1.55
            u = cos(yaw) * coords[:, :, 0] - sin(yaw) * (coords[:, :, 2] + .0134)
            v = coords[:, :, 1] + .00036
            uv[inside] = .5 + np.stack((u, v), axis=-1) / .0331
        else:
            uv[inside] = .5 + (coords[:, :, :2] - [.00025, -.00078]) / .0328
        slots[inside] = 3
    slots[groups['eye_exteriors'][faces].all(1)] = 4
    positions, body = collar(world(vertices), faces, options.get('width', 1))
    data = bpy.data.meshes.new('Fitted topology')
    data.from_pydata(positions.tolist(), [], body.tolist(), shade_flat=False)
    obj = bpy.data.objects.new('Fitted head', data)
    bpy.context.scene.collection.objects.link(obj)
    makeup = options.get('makeup', 0)
    if makeup:
        gloss = data.attributes.new('Lip gloss', 'FLOAT', 'POINT')
        lips = groups['upper_lip'] | groups['lower_lip']
        gloss.data.foreach_set('value', np.pad(lips.astype('f') * makeup * .64, (0, len(positions) - len(lips))))
    dermis, pigment = skin(folder, base, makeup, options.get('retouch', 0))
    enamel, tree, shader = material('Enamel', (.52, .42, .335), .29)
    if options.get('teeth'):
        shader.inputs['Base Color'].default_value = (.64, .562, .438, 1)
        shader.inputs['Subsurface Weight'].default_value = .48
        shader.inputs['Subsurface Scale'].default_value = .00158
        shader.inputs['Coat Weight'].default_value = .37
        shader.inputs['Coat Roughness'].default_value = .168
    shadow = options.get('oral_shadow', 0)
    if shadow:
        x, y, z = (vertices * 1000).T
        rear = smooth(128, 104, z)
        gum = smooth(230.5, 237.8, y) * groups['upper_teeth_and_gums']
        dim = shadow * (1 - .92 * (1 - .85 * rear) * (1 - .91 * gum))
        colour = shader.inputs['Base Color']
        ivory = np.array(colour.default_value[:3])
        tint = ivory + dim[:, None] * ([.051, .009, .013] - ivory)
        if options.get('retouch'):
            edge = smooth(231, 227, y) * groups['upper_teeth_and_gums']
            canine = np.exp(-((abs(x) - 17) / 4.2) ** 2)
            depth = .08 + .04 * np.sin(.38 * x) + .21 * canine + .24 * rear
            contrast = shadow * min(1, options['retouch'] * 2)
            tint *= 1 - contrast * (depth[:, None] + edge[:, None] * [.23, .17, .08])
        shade = data.color_attributes.new(name='Dental arch', type='FLOAT_COLOR', domain='POINT')
        rgba = np.ones((len(positions), 4), 'f')
        rgba[:len(tint), :3] = tint
        shade.data.foreach_set('color', rgba.ravel())
        attribute = tree.nodes.new('ShaderNodeVertexColor')
        attribute.layer_name = shade.name
        tree.links.new(attribute.outputs[0], colour)
    for mat in [dermis, material('Oral cavity', (.058, .009, .008), .48)[0], enamel, *eyes(options)]:
        data.materials.append(mat)
    data.polygons.foreach_set('material_index', np.pad(slots, (0, len(body) - len(faces))))
    coords = np.zeros((len(data.loops), 2), 'f')
    coords[:uv.size // 2] = uv.reshape(-1, 2)
    data.uv_layers.new(name='Surface').data.foreach_set('uv', coords.ravel())
    data.update()
    obj.modifiers.new('Skin continuity', 'SUBSURF').render_levels = 2
    facial_hair(vertices, model, pigment, options)
    return obj


def lights(scene, lighting, yaw):
    scene.world = bpy.data.worlds.new('Studio ambient')
    scene.world.color = (.061, .072, .102)
    setup = [
        ('Key', (-.93, -1.06, 2.47), 43, .87, (1, .965, .93), 1.59),
        ('Bounce', (1.22, -1.09, 1.65), 17, 1.49, (.83, .91, 1), 1.45),
        ('Rim', (1.14, .62, 2.37), 46, .71, (.72, .87, 1), 1.59),
        ('Crown', (-.8, .72, 2.39), 30, .67, (1, .93, .86), 1.59),
        ('Floor bounce', (-.7, -1.41, .31), 19, 1.35, (1, .89, .78), .6),
        ('Catchlight', (.31, -.94, 1.81), 7, .14, (1, .98, .93), 1.71),
    ]
    if lighting == 'stage':
        setup = [
            ('Key', (.91, -1.32, 2.44), 60, .51, (1, .955, .86), 1.63),
            ('Bounce', (-1.22, -1.2, 1.94), 28, 1.57, (.78, .87, 1), 1.52),
            ('Rim', (-.98, .51, 2.19), 43, .69, (1, .86, .71), 1.58),
            ('Crown', (.62, .68, 2.69), 47, .8, (.81, .92, 1), 1.59),
            ('Floor bounce', (-.57, -1.35, .39), 18, 1.42, (1, .96, .91), .76),
            ('Catchlight', (-.25, -.86, 1.83), 6.2, .095, (1, .99, .98), 1.7),
            ('Strip', (.16, -.99, 1.82), 4.65, .094, (1, 1, 1), 1.7),
        ]
    if lighting == 'softbox':
        setup = [
            ('Key', (.73, -1.34, 2.61), 49, .655, (1, .97, .963), 1.63),
            ('Bounce', (-1.12, -1.35, 1.86), 16, 1.61, (.84, .89, 1), 1.47),
            ('Rim', (1.14, .77, 2.06), 31, .76, (.82, .88, 1), 1.57),
            ('Crown', (-.54, .58, 2.66), 48, .77, (1, .867, .739), 1.58),
            ('Floor bounce', (.86, -1.42, .33), 28, 1.45, (1, .944, .91), .78),
            ('Hair light', (-.91, .42, 1.69), 8.5, .47, (1, .85, .701), 1.474),
            ('Catchlight', (-.15, -.88, 1.78), 2.8, .082, (1, .99, .98), 1.7),
            ('Strip', (.25, -.87, 1.8), 3.75, .058, (1, .99, .96), 1.7),
        ]
    if lighting == 'cinema':
        setup = cinema.lamps(yaw)
    for name, pos, watts, size, colour, aim in setup:
        lamp = bpy.data.lights.new(name, 'AREA')
        lamp.energy, lamp.color, lamp.shape, lamp.size = watts, colour, 'DISK', size
        if name == 'Catchlight':
            lamp.shape, lamp.size_y = 'RECTANGLE', .185
        obj = bpy.data.objects.new(name, lamp)
        scene.collection.objects.link(obj)
        obj.location = pos
        obj.visible_glossy = name not in ('Bounce', 'Floor bounce')
        obj.rotation_euler = (Vector((0, 0, aim)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    rows = [(1, 0)] + [(1 + sin(t), 1 - cos(t)) for t in np.linspace(.05, np.pi / 2, 36)] + [(2, 8)]
    columns = 96
    if lighting == 'cinema':
        columns = 641
        rows[-1:-1] = [(2, z) for z in np.linspace(1.02, 2.24, 155)]
    angles = np.linspace(-np.pi / 2, np.pi / 2, columns)
    points = [(r * sin(a), r * cos(a), z) for r, z in rows for a in angles]
    faces = [(j, j + 1, j + columns + 1, j + columns) for j in range(len(points) - columns) if (j + 1) % columns]
    faces.append(tuple(reversed(range(columns))))
    for i, sign in ((0, -1), (columns - 1, 1)):
        start = len(points)
        points.extend((sign * r, -8, z) for r, z in rows)
        for j in range(len(rows) - 1):
            end = i + columns * j
            faces.append((end, start + j, start + j + 1, end + columns)[::sign])
    faces.append((len(points) - 2 * len(rows), len(points) - len(rows), columns - 1, 0))
    data = bpy.data.meshes.new('Seamless paper')
    data.from_pydata(points, [], faces)
    data.polygons.foreach_set('use_smooth', np.ones(len(data.polygons), bool))
    obj = bpy.data.objects.new('Studio sweep', data)
    scene.collection.objects.link(obj)
    paper = (.124, .143, .166) if lighting == 'softbox' else (.082, .097, .112)
    if lighting == 'cinema':
        paper = (.014, .016, .021)
    obj.data.materials.append(material('Slate', paper, .91)[0])
    if lighting == 'cinema':
        cinema.backdrop(obj, yaw)


def settings(scene, samples):
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.adaptive_threshold = .012
    scene.cycles.max_bounces = 5
    scene.cycles.sample_clamp_indirect = 2.4
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.color_depth = '16'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = -.88
    prefs = bpy.context.preferences.addons['cycles'].preferences
    devices = prefs.get_devices_for_type('METAL') if sys.platform == 'darwin' else []
    if any(d.type == 'METAL' for d in devices):
        prefs.compute_device_type = 'METAL'
        for device in devices:
            device.use = device.type == 'METAL'
        scene.cycles.device = 'GPU'


def lens(scene, name, yaw=0, angle=0, size=.385, center=(0, -.035, 1.69), distance=1.38):
    data = bpy.data.cameras.new(name)
    cam = bpy.data.objects.new(name, data)
    scene.collection.objects.link(cam)
    theta, phi = radians(yaw), radians(angle)
    offset = Vector([sin(theta) * cos(phi), -cos(theta) * cos(phi), sin(phi)])
    cam.location = Vector(center) + distance * offset
    cam.rotation_euler = offset.to_track_quat('Z', 'Y').to_euler()
    data.lens = 36 * distance / size
    data.sensor_fit = 'VERTICAL'
    data.sensor_height = 36
    if name in ('Portrait', 'Front'):
        data.dof.use_dof = True
        data.dof.aperture_fstop = 8.5 if yaw else 13
        data.dof.focus_distance = (cam.location - Vector((.024 if yaw > 0 else -.024, -.098, 1.718))).length
    return cam


def reference_camera(scene, calibration, focal):
    cam = lens(scene, 'Comparison')
    p = np.array(calibration)
    rotation = p[:, :3]
    origin = np.linalg.solve(rotation, -p[:, 3])
    axes = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]])
    orient = axes @ rotation.T @ np.diag([1, -1, -1])
    cam.location = world(origin)
    cam.rotation_euler = Matrix(orient.tolist()).to_euler()
    cam.data.lens = 36 * focal
    cam.data.clip_start = max(.01, (cam.location - Vector((0, 0, 1.7))).length - .5)
    return cam


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path)
    cli.add_argument('--model', type=Path, default=Path.home() / '.cache/gnm/models/v4_0/gnm_head.npz')
    cli.add_argument('--size', type=int, default=1600)
    cli.add_argument('--samples', type=int, default=48)
    cli.add_argument('--views', nargs='*', default=['Portrait', 'Front', 'Profile', 'Full'])
    args = cli.parse_args(sys.argv[sys.argv.index('--') + 1:])
    folder = args.folder.resolve()
    data = np.load(folder / 'fit.npz', allow_pickle=False)
    options = json.loads(str(data['recipe'])).get('style', {})
    change = float(data['age_change']) if 'age_change' in data else 0.
    if change:
        options['grey'] = np.clip(options.get('grey', .018) + change * .53, 0, .88)
    head = np.load(args.model, allow_pickle=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    settings(scene, args.samples)
    vertices = data['points']
    base = ((data['pigment'] / 255 + .055) / 1.055) ** 2.4
    if options.get('outfit') == 'crosswaist':
        from crosswaist import collar, dress, manicure
    elif options.get('outfit') == 'evening':
        from evening import collar, dress
    else:
        from outfit import collar, dress
    obj = fitted_head(head, vertices, folder, options, base, collar)
    if options.get('outfit') == 'crosswaist':
        manicure(obj)
    if options.get('hair', True):
        if options.get('hair') == 'waves':
            from waves import scalp
        elif options.get('hair') == 'ponytail':
            from ponytail import scalp
        else:
            from coiffure import scalp
        facial_curves = set(bpy.data.hair_curves)
        scalp(vertices, head['triangles'], options)
        if change > 0:
            silver([hair for hair in bpy.data.hair_curves if hair not in facial_curves], change, options.get('seed', 0))
    if options.get('drops'):
        from earrings import pair
        pair(vertices, head['mirror_indices'], options['drops'] == 'crystal')
    dress(options, material('Hands', base, .52)[0])
    lighting = options.get('lighting', 'studio')
    yaw, pitch, size, center, distance, roll, aperture, turn = {
        'cinema': cinema.portrait(options.get('portrait_yaw', -18)),
        'studio': (-21, 3.2, .375, (0, -.029, 1.688), 1.14, 2.8, 8.5, -9),
        'stage': (-26, .8, .369, (0, -.024, 1.676), 2.42, 2.8, 12, -19),
        'softbox': (22, -1.85, .411, (0, -.034, 1.658), 2.21, -6.3, 10.5, 14),
    }[lighting]
    lights(scene, lighting, yaw)
    profile = (.412, (0, -.003, 1.691))
    if options.get('hair') == 'ponytail':
        profile = (.47, (0, .013, 1.669))
    elif options.get('hair') == 'waves':
        profile = (.489, (0, -.007, 1.655))
    cameras = {
        'Portrait': lens(scene, 'Portrait', yaw, pitch, size, center, distance),
        'Front': lens(scene, 'Front', 0, .8, .425 if options.get('hair') == 'waves' else .385),
        'Profile': lens(scene, 'Profile', 88, 1.4, *profile),
        'Full': lens(scene, 'Full', turn, 2, 2.105, (0, 0, .94), 5.2),
    }
    cameras['Portrait'].data.dof.aperture_fstop = aperture
    cameras['Portrait'].rotation_euler.rotate_axis('Z', radians(roll))
    if 'validation' in data:
        cameras['Comparison'] = reference_camera(scene, data['validation'], float(data['focal']))
    scene.camera = cameras['Portrait']
    scene.render.resolution_y = args.size
    scene.render.resolution_x = int(.80 * args.size)
    scene.render.filepath = '//Portrait.png'
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_perspective = 'CAMERA'
            area.spaces.active.overlay.show_overlays = False
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'Character.blend'), compress=True)
    for name in args.views:
        scene.camera = cameras[name]
        scene.render.resolution_x = int(args.size * {'Full': .58, 'Comparison': 1}.get(name, .8))
        scene.render.filepath = str(folder / (name + '.png'))
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
