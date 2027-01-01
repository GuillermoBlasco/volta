"""Render a study from fixed cameras. Every view gets a color image and an exact mask of its parts.

Run on a saved scene: blender -b Character.blend -P views.py -- OUTPUT [--size 896] [--samples 32]
"""

import argparse
from math import cos, radians, sin
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector
import numpy as np

HERE = str(Path(__file__).resolve().parent)
if HERE not in sys.path:
    sys.path.insert(0, HERE)
from fibres import world

TURNAROUND = {'Front': 0, 'Quarter': 45, 'Side': 90, 'Back': 180}
SKIN, HAIR, CLOTHES, ACCESSORIES = (1, 0, 0, 1), (0, 1, 0, 1), (0, 0, 1, 1), (0, 0, 0, 1)
BARE = ('Complexion', 'Hands', 'Nail plate', 'Rose nail lacquer', 'Free edge')
FACIAL = ('Brows', 'Beard', 'Upper lashes', 'Lower lashes')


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


def reference_camera(scene, name, calibration, focal):
    cam = lens(scene, name)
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


def part(obj):
    """Brows, lashes and beard count as skin, so that hair means the hair on the scalp."""
    name = obj.name.split('.')[0]
    material = obj.data.materials[0].name.split('.')[0] if obj.data.materials else ''
    if obj.type == 'CURVE' or name in FACIAL or material in BARE:
        return SKIN
    if obj.type == 'CURVES':
        return HAIR
    return ACCESSORIES if name == 'Pendant and hoops' else CLOTHES


def part_material():
    material = bpy.data.materials.new('Part')
    material.use_nodes = True
    tree = material.node_tree
    info = tree.nodes.new('ShaderNodeObjectInfo')
    flat = tree.nodes.new('ShaderNodeEmission')
    tree.links.new(info.outputs['Color'], flat.inputs['Color'])
    tree.links.new(flat.outputs[0], tree.nodes['Material Output'].inputs['Surface'])
    return material


def capture(scene, folder, cameras, size, samples):
    """Write NAME.png on transparency and NAME-parts.png for each camera. Changes the open scene: save it first."""
    folder.mkdir(mode=0o700, exist_ok=True)
    sweep = bpy.data.objects['Studio sweep']
    solid = [obj for obj in scene.objects if obj.type not in ('LIGHT', 'CAMERA') and obj != sweep]
    for obj in [sweep, *(obj for obj in scene.objects if obj.type == 'LIGHT')]:
        obj.visible_camera = False
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.use_persistent_data = True
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.color_depth = '8'
    scene.cycles.samples = samples
    scene.cycles.seed = 0

    def shoot(suffix=''):
        for name, camera in cameras.items():
            scene.camera = camera
            scene.render.filepath = str(folder / (name + suffix + '.png'))
            bpy.ops.render.render(write_still=True)

    for camera in cameras.values():
        camera.data.dof.use_dof = False
    shoot()
    for obj in solid:
        obj.color = part(obj)
    sweep.hide_render = True
    scene.view_layers[0].material_override = part_material()
    scene.cycles.use_denoising = False
    scene.cycles.samples = 16
    scene.cycles.max_bounces = 0
    scene.view_settings.view_transform = 'Raw'
    scene.view_settings.look = 'None'
    scene.view_settings.exposure = 0
    shoot('-parts')


def turnaround(scene):
    return {name: lens(scene, name, yaw, 1, .62, (0, 0, 1.64), 2.4) for name, yaw in TURNAROUND.items()}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('output', type=Path, help='New directory for the views')
    cli.add_argument('--size', type=int, default=896)
    cli.add_argument('--samples', type=int, default=32)
    args = cli.parse_args(sys.argv[sys.argv.index('--') + 1:])
    if args.output.exists():
        cli.error('Choose a new output directory.')
    if 'Studio sweep' not in bpy.data.objects:
        cli.error('Open the Character.blend of a static study.')
    scene = bpy.context.scene
    capture(scene, args.output.resolve(), turnaround(scene), args.size, args.samples)


if __name__ == '__main__':
    main()
