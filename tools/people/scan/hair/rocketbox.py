"""Takes one person out of the Rocketbox library (MIT): blender -b -P rocketbox.py -- <folder of the person> <folder to write to>"""
import bpy, json, os, sys, numpy as np

source, target = sys.argv[-2:]
os.makedirs(target, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.join(source, 'p.fbx'))
body = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
mesh = body.data
mesh.calc_loop_triangles()
turn = np.array(body.matrix_world)


def game(points):
    """Metres, y up, the face to -z."""
    w = points @ turn[:3, :3].T
    return np.stack([-w[:, 0], w[:, 2], w[:, 1]], 1).astype(np.float32)


def read(block):
    out = np.empty(len(mesh.vertices) * 3, np.float32)
    block.foreach_get('co', out)
    return out.reshape(-1, 3)


rest = read(mesh.shape_keys.key_blocks[0].data)
points = game(rest) + np.array([-turn[0, 3], turn[2, 3], turn[1, 3]], np.float32)
points.tofile(os.path.join(target, 'points.f32'))
tri = np.array([t.vertices[:] for t in mesh.loop_triangles], np.uint32)
uv = np.array([[mesh.uv_layers[0].data[l].uv[:] for l in t.loops] for t in mesh.loop_triangles], np.float32)
part = np.array([t.material_index for t in mesh.loop_triangles], np.uint8)
names = [m.name.split('_')[-1] for m in mesh.materials]
info = {'n': len(points), 'parts': {}, 'moves': {}, 'bones': {}}
for i, name in enumerate(names):
    tri[part == i].tofile(os.path.join(target, name + '.u32'))
    uv[part == i].tofile(os.path.join(target, name + '.uv.f32'))
    info['parts'][name] = int((part == i).sum())
with open(os.path.join(target, 'moves.f32'), 'wb') as f:
    at = 0
    for key in mesh.shape_keys.key_blocks[1:]:
        move = game(read(key.data) - rest)
        ids = np.nonzero(np.linalg.norm(move, axis=1) > 2e-5)[0].astype(np.uint32)
        f.write(ids.tobytes()); f.write(move[ids].tobytes())
        info['moves'][key.name] = [at, len(ids)]; at += len(ids) * 16
for bone in rig.data.bones:
    p = rig.matrix_world @ bone.head_local
    info['bones'][bone.name] = [-p.x, p.z, p.y]
json.dump(info, open(os.path.join(target, 'info.json'), 'w'))
print('DONE', info['n'], info['parts'])
