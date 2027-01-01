"""Serve one packed portrait to the private studio. Only the main thread touches Blender."""

import json
import os
from pathlib import Path
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from expressions import bind
from portrait_identity import identity_shapes
from portrait_skin import FOLDS, prepare_skin
from portrait_eyes import prepare_eyes


SCENE = bpy.context.scene
FACE = bpy.data.collections['01   •   Face'].objects[0]
TURN = bpy.data.objects['Head   /   manual turn']
KEYS = FACE.data.shape_keys
OUT = Path(sys.argv[sys.argv.index('--') + 1])
LOOKS = json.loads((Path(__file__).resolve().parents[1] / 'people/studio/looks.json').read_text())
DETAILS = ['Skin tone', 'Warmth', 'Skin texture', 'Freckles', 'Skin pattern', 'Brow density', 'Iris tone', 'Iris size', 'Eye detail']
BROWS = []


def coordinates(data, field='co', size=3):
    points = np.empty((len(data), size), 'f')
    data.foreach_get(field, points.ravel())
    return points


def evaluated_face():
    return FACE.evaluated_get(bpy.context.evaluated_depsgraph_get()).data


def sculpt_head():
    """Build relative keys in the plane of the eyes. Distances are in millimetres, independent of the scan's origin and turn."""
    basis = coordinates(KEYS.key_blocks[0].data)
    indices = sorted({i for face in FACE.data.polygons if face.material_index == 1 for i in face.vertices})
    eyes = basis[indices]
    origin = eyes.mean(axis=0)
    right = eyes[:, 0] > origin[0]
    side = eyes[right].mean(axis=0) - eyes[~right].mean(axis=0)
    side /= np.linalg.norm(side)
    back = np.cross([0, 0, 1], side)
    back /= np.linalg.norm(back)
    axes = np.array([side, back, np.cross(side, back)], dtype='f')
    x, y, z = (1000 * (basis - origin) @ axes.T).T

    def ramp(v):
        t = np.clip(v, 0, 1)
        return t * t * (3 - 2 * t)

    def band(v, center, inner, outer):
        return ramp((outer - np.abs(v - center)) / (outer - inner))

    def shape_key(name, delta):
        shape = FACE.shape_key_add(name=name, from_mix=False)
        shape.slider_min = -1
        shape.value = 0
        shape.data.foreach_set('co', (basis + .001 * delta).astype('f').ravel())
        return shape.name

    def key(name, axis, distance):
        return shape_key(name, distance[:, None] * axes[axis])

    eye = band(abs(x), 32, 16, 33) * band(z, 0, 15, 34) * ramp((44 - y) / 23)
    cheeks = band(abs(x), 48, 5, 28) * band(z, -34, 3, 26) * ramp((28 - y) / 30)
    nose = band(z, -34, 6, 25) * band(x, 0, 15, 32) * ramp((-y - 6) / 18)
    jaw = band(z, -77, 9, 45) * band(abs(x), 46, 10, 39) * ramp((77 - y) / 42)
    chin = ramp((-z - 76) / 24) * band(x, 0, 15, 50) * ramp((25 - y) / 32)
    lips = band(z, -64, 6, 23) * band(x, 0, 23, 48) * ramp((6 - y) / 20)
    shapes = [key('Eye spacing', 0, 3.5 * np.sign(x) * eye),
              key('Cheekbones', 0, 4 * np.sign(x) * cheeks),
              key('Nose width', 0, .22 * x * nose),
              key('Nose projection', 1, -4 * nose * band(x, 0, 6, 22)),
              key('Mouth width', 0, .14 * x * lips),
              key('Jaw width', 0, .13 * x * jaw),
              key('Chin length', 2, -6 * chin),
              key('Chin projection', 1, -5 * chin)]
    if path := os.environ.get('GNM_HEAD'):
        for name, delta in identity_shapes(path, np.column_stack((x, y, z))).items():
            shapes.append(shape_key(name, delta @ axes))
        front = ramp((34 - y) / 32)
        lateral = abs(x)
        brow = band(lateral, 32, 18, 30) * band(z, 17, 4, 13) * front
        arch = band(lateral, 39, 2, 20) - .48 * band(lateral, 18, 4, 19)
        shapes.append(key('Brow height', 2, 2.8 * brow))
        shapes.append(key('Brow arch', 2, 3.4 * arch * brow))
        cheek = band(lateral, 38, 6, 27) * band(z, -35, 7, 27) * front
        jowl = band(lateral, 37, 5, 23) * band(z, -78, 4, 31) * front
        temple = band(lateral, 60, 2, 16) * band(z, 16, 5, 27) * front
        age = np.column_stack((-.002 * x * jowl - 1.8 * np.sign(x) * temple, 2.3 * cheek - 1.2 * jowl,
                               -1.65 * cheek - 2.2 * jowl - .9 * brow))
        shapes.append(shape_key('Age lines', age @ axes))
    else:
        DETAILS.append('Age lines')
    return shapes, origin, axes


def preview_mesh(poses):
    """Export the smoothed face and its actual attachment surface. Leave the nonlinear lid arcs to the browser."""
    mesh = evaluated_face()
    basis = coordinates(mesh.vertices)
    preview_features(mesh)
    triangles = mesh.loop_triangles
    corners = np.empty(len(triangles) * 3, 'i')
    triangles.foreach_get('loops', corners)
    slots = np.empty(len(triangles), 'i')
    triangles.foreach_get('material_index', slots)
    slot = slots.repeat(3)
    index = np.empty(len(mesh.loops), 'i')
    mesh.loops.foreach_get('vertex_index', index)
    skin, lid, eye = [coordinates(mesh.uv_layers[name].data, 'uv', 2)[corners] for name in ('Dermis', 'Mobile lids', 'Eyes')]
    uv = np.where((slot == 1)[:, None], eye, skin)
    attrs = np.column_stack((index[corners], slot, np.clip(np.c_[uv, lid], -2, 2) * 8192))
    vertices, remap = np.unique(np.rint(attrs).astype('<i4'), axis=0, return_inverse=True)
    drivers = list(KEYS.animation_data.drivers)
    arcs = [{'Lid arc L': 1}, {'Lid arc R': 1}]
    delta_scale = 2_000_000
    with (OUT / 'face.bin').open('wb') as stream:
        remap.astype('<u4').tofile(stream)
        vertices.tofile(stream)
        basis.astype('<f4').tofile(stream)
        for driver in drivers:
            driver.mute = True
        try:
            for pose in [*poses, *arcs, *({name: 1} for name in SCULPTS)]:
                for name, value in pose.items():
                    KEYS.key_blocks[name].value = value
                delta = np.rint((coordinates(evaluated_face().vertices) - basis) * delta_scale)
                if np.abs(delta).max() > 32767:
                    raise ValueError(f'Preview offsets out of range: {pose}')
                delta.astype('<i2').tofile(stream)
                for name in pose:
                    KEYS.key_blocks[name].value = 0
        finally:
            for driver in drivers:
                driver.mute = False
            bpy.context.view_layer.update()
    camera = SCENE.camera.data
    return dict(corners=len(corners), vertices=len(vertices), points=len(basis), pivot=list(TURN.matrix_world.translation),
                focal=camera.lens / camera.sensor_width, shift=[camera.shift_x, camera.shift_y],
                deltaScale=delta_scale, sculpts=SCULPTS, details=DETAILS, brows=[span for _, _, span in BROWS],
                skinFrame=SKIN_FRAME, folds=FOLDS, blinks=[[pose['Blink L'], pose['Blink R']] for pose in poses])


def representative_hairs(obj, points):
    """Retain the longest tip and a range of lengths per lock, including finer layers along the silhouette."""
    size = obj['Lock size']
    if size == 1:
        return np.arange(0, len(points), 5 if 'ponytail' in obj.name else 1)
    keep = min(size, {'Hairline': 2, 'Undercoat': 2, 'Forelocks': 7, 'Wisps': 3}.get(obj.name, 4))
    lengths = np.linalg.norm(np.diff(points, axis=1), axis=-1).sum(axis=1).reshape(-1, size)
    order = lengths.argsort(axis=1)
    ids = order[:, np.linspace(.15 * size, size - 1, keep).round().astype(int)]
    return (ids + size * np.arange(len(order))[:, None]).ravel()


def preview_hair(style, objects):
    """Each of 14 samples occupies two RGBA16I texels: xyz, tone, rain offset and effective radius in microns."""
    with (OUT / f'hair{style}.bin').open('wb') as stream:
        for obj in objects:
            if obj.type != 'CURVES':
                continue
            curves = obj.data
            count = len(curves.curves)
            points = coordinates(curves.attributes['position'].data, 'vector').reshape(count, -1, 3)
            strands = representative_hairs(obj, points)
            ids = np.ix_(strands, np.linspace(0, points.shape[1] - 1, 14).round().astype(int))
            xyz = points[ids]
            delta = np.zeros_like(xyz)
            if 'Wet offset' in curves.attributes:
                delta = coordinates(curves.attributes['Wet offset'].data, 'vector').reshape(points.shape)[ids]
            tone = coordinates(curves.attributes['Fibre'].data, 'value', 1).reshape(points.shape[:2])[ids]
            radius = coordinates(curves.attributes['radius'].data, 'value', 1).reshape(points.shape[:2])[ids]
            width = radius * 1e6 * np.sqrt(count / len(strands))
            scale = -1024 if 'ringlets' in obj.name else 1024
            np.rint(np.dstack((xyz * 100000, tone * scale, delta * 100000, width))).astype('<i2').tofile(stream)


def preview_features(mesh):
    """Mirror Follow surface: subtract the subdivided anchor here, add the posed vertex in the browser."""
    anchors = coordinates(mesh.attributes['Anchor'].data, 'vector')
    layers = {}
    for obj in bpy.data.collections['03   •   Facial hair'].objects:
        if 'Cheek down' in obj.name:
            continue
        curves = obj.data
        if len(curves.points) != 6 * len(curves.curves):
            raise ValueError(f'Expected six control points per facial hair: {obj.name}')
        index = np.empty(len(curves.points), 'i')
        curves.attributes['Binding'].data.foreach_get('value', index)
        delta = coordinates(curves.attributes['position'].data, 'vector') - anchors[index]
        radius = coordinates(curves.attributes['radius'].data, 'value', 1)
        tone = coordinates(curves.attributes['Fibre'].data, 'value', 1) if 'Fibre' in curves.attributes else np.ones_like(radius)
        record = np.c_[delta * 100000, index % 256, index // 256, radius * 1e6, tone * 1024]
        beard = obj.get('Facial hair')
        name = 'features' if beard is None else f'beard{beard}'
        layers.setdefault(name, []).append(np.rint(record).astype('<i2'))
    for name, layer in layers.items():
        np.concatenate(layer).tofile(OUT / f'{name}.bin')


def export(poses):
    meta = preview_mesh(poses)
    preview_hair('Roots', bpy.data.collections['02   •   Roots'].objects)
    for style, name in enumerate(LOOKS['styles']):
        if name != 'Bald':
            group = {'Tied back': 'Tied hair', 'Crop': 'Textured crop'}.get(name, name)
            preview_hair(style, bpy.data.collections['02   •   ' + group].objects)
    settings = SCENE.render.image_settings
    settings.file_format = 'JPEG'
    settings.color_mode = 'RGB'
    settings.quality = 94
    for i, name in enumerate(['Dry skin.png', 'Skin.png', 'Dry shave.png', 'Wet shave.png']):
        copy = bpy.data.images[name].copy()
        copy.scale(2304, 2304)
        copy.save_render(str(OUT / f'skin{i}.jpg'), scene=SCENE)
        bpy.data.images.remove(copy)
    for name, path in [('Irises', 'eyes'), ('Dry lids', 'lids0'), ('Lids', 'lids1')]:
        (OUT / f'{path}.png').write_bytes(bpy.data.images[name + '.png'].packed_file.data)
    (OUT / 'mesh.json').write_text(json.dumps(meta))


def prepare(channels):
    global SCULPTS, SKIN_FRAME, apply_skin, apply_eyes
    SCENE.frame_set(1)
    KEYS.animation_data.action = None
    TURN.parent.animation_data_clear()
    tracks = bind(KEYS, {key: np.asarray(track) for key, track in channels.items()})
    poses = [{} for _ in next(iter(tracks.values()))]
    for key in KEYS.key_blocks:
        path = key.path_from_id('value')
        if path not in tracks:
            continue
        key.value = 0
        if not key.name.startswith('Detail'):
            for pose, value in zip(poses, tracks[path]):
                pose[key.name] = float(value)
    SCULPTS, origin, axes = sculpt_head()
    SKIN_FRAME = [origin.tolist(), *axes.tolist()]
    offset = 0
    for obj in bpy.data.collections['03   •   Facial hair'].objects:
        if 'Cheek down' in obj.name or 'Facial hair' in obj:
            continue
        end = offset + len(obj.data.points)
        if 'brows' in obj.name.lower():
            radii = obj.data.attributes['radius'].data
            BROWS.append((obj.data, coordinates(radii, 'value', 1).ravel(), [offset, end]))
        offset = end
    bpy.context.view_layer.update()
    if not (OUT / 'mesh.json').exists():
        export(poses)
    apply_skin = prepare_skin(FACE, OUT, origin, axes)
    apply_eyes = prepare_eyes(FACE, OUT)
    prefs = bpy.context.preferences.addons['cycles'].preferences
    devices = prefs.get_devices_for_type('METAL')
    if any(device.type == 'METAL' for device in devices):
        prefs.compute_device_type = 'METAL'
        for device in devices:
            device.use = device.type == 'METAL'
        SCENE.cycles.device = 'GPU'
        SCENE.cycles.denoising_use_gpu = True
    else:
        SCENE.cycles.device = 'CPU'
    SCENE.render.use_persistent_data = True
    SCENE.render.resolution_percentage = 100
    SCENE.render.film_transparent = True
    SCENE.render.image_settings.file_format = 'PNG'
    SCENE.render.image_settings.color_mode = 'RGBA'
    SCENE.render.image_settings.color_depth = '8'
    SCENE.render.image_settings.compression = 20
    SCENE.cycles.samples = 18
    SCENE.cycles.use_denoising = True
    SCENE.cycles.denoising_quality = 'FAST'
    return poses


def render(poses, style, wet, pose, strength, yaw, pitch, detail, color, beard, *sculpts):
    SCENE.render.resolution_x = SCENE.render.resolution_y = 2400 if detail else 1080
    FACE['Hairstyle'] = style
    FACE['Hair color'] = color
    FACE['Facial hair'] = beard
    FACE['Rain'] = bool(wet)
    FACE.update_tag()
    TURN.rotation_euler = np.radians([pitch, 0, yaw])
    look = dict.fromkeys(SCULPTS + DETAILS, 0)
    look.update(zip(look, sculpts))
    for name in SCULPTS:
        KEYS.key_blocks[name].value = look[name] / 100
    for curves, widths, _ in BROWS:
        density = look['Brow density'] / 100
        curves.attributes['radius'].data.foreach_set('value', widths * (1 + density * .84))
        curves.update_tag()
    apply_skin(look, pose, strength)
    apply_eyes(look)
    for name, value in poses[pose].items():
        KEYS.key_blocks[name].value = value * strength / 100
    bpy.context.view_layer.update()
    SCENE.render.filepath = str(OUT / 'current.png')
    bpy.ops.render.render(write_still=True)
    if not detail and yaw == pitch == 0 and strength == 100:
        thumb = bpy.data.images.load(SCENE.render.filepath)
        thumb.scale(224, 224)
        thumb.save_render(str(OUT / 'thumb.png'), scene=SCENE)
        bpy.data.images.remove(thumb)


if __name__ == '__main__':
    poses = prepare(json.loads(sys.stdin.readline()))
    print('studio:ready', flush=True)
    for line in sys.stdin:
        render(poses, *json.loads(line))
        print('studio:frame', flush=True)
