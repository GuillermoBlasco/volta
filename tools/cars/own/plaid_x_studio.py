from pathlib import Path

import bpy
from mathutils import Vector


FINISH = {
    'paint': ((.505, .021, .034), .24, .61), 'chrome': ((.8, .83, .91), .17, .9),
    'alloy_dark': ((.085, .098, .123), .23, .79), 'tyre': ((.016, .017, .019), .65, .05),
    'disc': ((.38, .36, .34), .43, .86), 'caliper_red': ((.68, .01, .01), .31, .3),
    'plate': ((.86, .86, .88), .3, .05), 'satin': ((.46, .475, .52), .23, .67),
    'light_day': ((.74, .94, 1.), .13, .26), 'light_tail': ((.66, .006, .004), .16, .3),
    'light_brake': ((.4, .005, .006), .15, .16), 'light_turn_l': ((.29, .17, .11), .18, .4),
    'light_turn_r': ((.29, .17, .11), .18, .4), 'light_head': ((.087, .13, .21), .11, .52),
    'light_reverse': ((.57, .58, .63), .2, .5), 'reflector': ((.74, .76, .77), .13, .92),
    'frit': ((.005, .006, .01), .18, .1), 'gap': ((.002, .002, .003), .87, .1),
    'leather': ((.037, .039, .042), .54, .02), 'fabric': ((.084, .087, .096), .74, .03),
    'headliner': ((.52, .534, .541), .72, .01), 'screen': ((.025, .049, .095), .13, .23),
    'wood': ((.17, .086, .047), .49, .08), 'steel': ((.39, .419, .461), .28, .81),
    'plastic_smooth': ((.015, .015, .018), .36, .03), 'carpet': ((.015, .016, .02), .94, .01),
    'lamp_housing': ((.012, .014, .022), .21, .29), 'floor_studio': ((.153, .16, .18), .42, .04)
}
PANES = {'glass_tinted': .35, 'glass_roof': .19, 'glass_clear': .71, 'lamp_cover': .92, 'lens_red': .75, 'lens_clear': .85}


def decorate(mat):
    name = mat.name.split('.')[0]
    rgb, rough, metallic = FINISH.get(name, ((.018, .02, .024), .46, .03))
    if name.startswith('mirror_glass_'):
        rgb, rough, metallic = (.7, .74, .8), .04, .94
    if name in PANES:
        rgb, rough, metallic = (.002, .004, .008), .078, .02
    mat.diffuse_color = (*rgb, PANES.get(name, 1.))
    mat.use_nodes = True
    tree = mat.node_tree
    links = tree.links
    nodes = tree.nodes
    nodes.clear()
    root = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Base Color'].default_value = (*rgb, 1.)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metallic
    if name == 'paint':
        bsdf.inputs['Coat Weight'].default_value = .77
        bsdf.inputs['Coat Roughness'].default_value = .139
    if name in ('light_day', 'light_tail', 'screen'):
        bsdf.inputs['Emission Color'].default_value = (*rgb, 1.)
        bsdf.inputs['Emission Strength'].default_value = 3.2 if name == 'light_day' else .87
    if name in PANES:
        clear = nodes.new('ShaderNodeBsdfTransparent')
        fresnel = nodes.new('ShaderNodeLayerWeight')
        mix = nodes.new('ShaderNodeMixShader')
        fresnel.inputs[0].default_value = .37
        clear.inputs[0].default_value = (*((PANES[name],) * 3), 1.)
        bsdf.inputs['Base Color'].default_value = (1, 1, 1, 1)
        bsdf.inputs['Metallic'].default_value = 1.
        weight = nodes.new('ShaderNodeMath')
        weight.operation = 'POWER'
        weight.inputs[1].default_value = 2.8
        links.new(fresnel.outputs['Facing'], weight.inputs[0])
        links.new(weight.outputs[0], mix.inputs[0])
        links.new(clear.outputs[0], mix.inputs[1])
        links.new(bsdf.outputs[0], mix.inputs[2])
        links.new(mix.outputs[0], root.inputs['Surface'])
    else:
        links.new(bsdf.outputs[0], root.inputs['Surface'])


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def stage():
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio light')
    scene.world.color = (.4, .44, .53)
    scene.render.engine = 'CYCLES'
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 6
    scene.cycles.samples = 8
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.cycles.transparent_max_bounces = 12
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 752
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.002))
    plane = bpy.context.object
    plane.name = 'Cyclorama'
    plane.data.materials.append(bpy.data.materials.new('floor_studio'))
    for mat in bpy.data.materials:
        decorate(mat)
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.camera.data.clip_start = .016
    for pos, power, w, h in [((-3.9, 3.2, 6.8), 930, 6, 2.3), ((3.1, 5.2, 3.4), 550, 4.7, 2),
                              ((-3.1, -3.1, 4.9), 760, 7, .79), ((3.5, -1.3, 5.1), 890, 6, 1.2)]:
        bpy.ops.object.light_add(type='AREA', location=pos)
        lamp = bpy.context.object
        lamp.data.shape = 'RECTANGLE'
        lamp.data.size = w
        lamp.data.size_y = h
        lamp.data.energy = power
        aim(lamp, (0, 0, .6))
    return scene


def view(scene, pos, target, lens):
    camera = scene.camera
    camera.location = pos
    camera.data.lens = lens
    aim(camera, target)


def pose(opened):
    for side, sign in [('l', -1), ('r', 1)]:
        for part, axis, theta in [('door_f', 2, 1.14), ('wing_r', 1, -1.50), ('door_r', 1, .42)]:
            obj = bpy.data.objects[part + side]
            obj.rotation_mode = 'XYZ'
            obj.rotation_euler[axis] = theta * sign * opened


def studio(folder):
    scene = stage()
    view(scene, (-6.7, 7.83, 2.92), (0, .19, .79), 62)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'car.blend'))


if __name__ == '__main__':
    import sys
    scene = bpy.context.scene
    folder = Path(bpy.data.filepath).parent
    cameras = {
        'front': ((-6.7, 7.83, 2.92), (0, .19, .79), 62),
        'wings': ((6.71, -7.859, 2.135), (0, -.065, 1.083), 56),
        'rear': ((-5.3, -8.9, 2.95), (0, -.24, .845), 62),
        'side': ((-15.5, .15, 1.863), (0, 0, .82), 91),
        'interior': ((-.06, -.344, 1.363), (0, .62, .988), 17),
        'open': ((-8.67, .99, 2.99), (0, 0, 1.09), 48),
        'eye': ((-.395, -.036, 1.296), (-.21, .62, 1.092), 19),
        'nose': ((.0, 7.87, 1.07), (.0, 1.6, .84), 79),
        'roof': ((-3.2, 1.73, 7.69), (0, 0, 1.01), 47),
    }
    for name in sys.argv[sys.argv.index('--') + 1:]:
        pose(name in ('wings', 'open'))
        view(scene, *cameras[name])
        scene.render.filepath = str(folder / (name + '.png'))
        bpy.ops.render.render(write_still=True)
