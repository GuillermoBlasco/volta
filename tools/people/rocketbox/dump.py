"""Takes head, hair cards and face movements out of a Rocketbox person (Microsoft Rocketbox avatar library, MIT).
blender -b --factory-startup --python tools/people/rocketbox/dump.py -- p.fbx out.npz"""
import sys

import bpy
import numpy as np

source, target = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=source)
person = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
mesh, world = person.data, np.array(person.matrix_world)


def metres(points):
    """Blender's axes to the game's: y up, the face looks to -z, the person's right is +x."""
    p = points @ world[:3, :3].T + world[:3, 3]
    return np.stack([-p[:, 0], p[:, 2], p[:, 1]], 1)


def read(items):
    flat = np.empty(len(items) * 3)
    items.foreach_get('co', flat)
    return metres(flat.reshape(-1, 3))


out = {'rest': read(mesh.vertices)}
out['tri'] = np.array([p.vertices[:] for p in mesh.polygons])
out['part'] = np.array([p.material_index for p in mesh.polygons])
uv = np.empty(len(mesh.loops) * 2)
mesh.uv_layers[0].data.foreach_get('uv', uv)
out['uv'] = uv.reshape(-1, 2)[np.array([p.loop_indices[:] for p in mesh.polygons])]
names = [g.name for g in person.vertex_groups]
bone = np.array([1 if n.endswith('Neck') else 2 if any(k in n for k in ('Spine', 'Clavicle', 'Arm', 'Pelvis', 'Hand', 'Finger')) else 0 for n in names])  # head, neck, chest
weights = np.zeros((len(mesh.vertices), 3))
for i, v in enumerate(mesh.vertices):
    for g in v.groups:
        weights[i, bone[g.group]] += g.weight
out['weights'] = weights / np.maximum(weights.sum(1, keepdims=True), 1e-6)
base = read(mesh.shape_keys.key_blocks[0].data)
for key in mesh.shape_keys.key_blocks:
    if '_AK_' in key.name or key.name.startswith('AK_'):
        out['key_' + key.name[key.name.index('AK_') + 6:]] = read(key.data) - base
for bone in rig.data.bones:
    if bone.name in ('Bip01 Neck', 'Bip01 Head', 'Bip01 LEye', 'Bip01 REye'):
        out['bone_' + bone.name[6:]] = metres((np.linalg.inv(world) @ np.array(rig.matrix_world @ bone.head_local.to_4d()))[None, :3])[0]
np.savez_compressed(target, **out)
print('DUMPED', len(out['rest']), [k for k in out if k[:4] == 'key_'][:4], sum(k[:4] == 'key_' for k in out), {k: v.round(3).tolist() for k, v in out.items() if k[:5] == 'bone_'})
