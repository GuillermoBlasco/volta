# Shot `window`: the girl of the metro comes close to the window of the running train, breathes on it, draws a small bicycle into the fog and looks round to the man who stands in the car behind her.
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P tools/blender/window.py -- [folder] [--frames 1-252/2,2-252/2] [--size 1920x1080] [--samples 64]
# --data is the folder of the girl (girl.py with the numbers of girl_export.mjs), --bare leaves out the glass. A frame depends on its second alone and is skipped when its picture is there. Lengths are decimetres as in girl.py: x to her left as the picture shows it, -y towards the lens, z up; the pane stands at y = PANE.
import bmesh, bpy, glob, json, math, os, sys, time, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../..')); A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def opt(k, d): return A[A.index('--' + k) + 1] if '--' + k in A else d
OUT = os.path.abspath(A[0]) if A and not A[0].startswith('--') else os.path.join(ROOT, 'work/plates/window'); HEAD = opt('data', os.path.join(ROOT, 'work/blender')); PEOPLE = opt('people', os.path.join(ROOT, 'work/faces-lab/src/rbx')); W, H = map(int, opt('size', '1920x1080').split('x')); SAMPLES = int(opt('samples', 64)); FPS, BEAT = 60, .6
CUE = next(q for q in json.load(open(os.path.join(ROOT, 'tools/score2.cut.json')))['shots'] if q['id'] == 'window')['cues']; BREATH, DRAW, DRAWN, LOOK = (CUE[k] * BEAT for k in ('breath', 'draw', 'drawn', 'look')); BLOWN = BREATH + 1.3 * BEAT
sys.path.insert(0, HERE); import girl as G
Tree, plain = G.Tree, G.plain
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); world = lambda P: np.stack([-np.asarray(P)[..., 0], np.asarray(P)[..., 2], np.asarray(P)[..., 1]], -1) * 10; unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
def spring(t, t0, T, over=.06):
    """0 to 1 from t0 in T seconds, a little past it and back to rest."""
    u = max(0., (t - t0) / T); return 0. if u <= 0 else float(1 - math.exp(-4.2 * u) * (math.cos(3.6 * u * (1 + over)) + 4.2 / 3.6 * math.sin(3.6 * u * (1 + over))))
def noise2(shape, cells, seed, octaves=4):
    g = np.random.default_rng(seed); out = np.zeros(shape); amp = 1.; tot = 0.
    for o in range(octaves):
        n = cells * 2 ** o; a = g.random((n + 2, n + 2)); y, x = np.linspace(0, n, shape[0], endpoint=False), np.linspace(0, n, shape[1], endpoint=False); i, j = y.astype(int), x.astype(int); f, h = (y - i)[:, None], (x - j)[None]; f, h = f * f * (3 - 2 * f), h * h * (3 - 2 * h); out += amp * ((a[i][:, j] * (1 - h) + a[i][:, j + 1] * h) * (1 - f) + (a[i + 1][:, j] * (1 - h) + a[i + 1][:, j + 1] * h) * f); tot += amp; amp *= .5
    return out / tot

MAT = {}

# ---------- places
SCARF = .04; EYE = np.array([0, -.87, 11.57]); PANE = -3.2; BIKE = np.array([1.92, PANE, 10.74]); SIZE = 1.14; MAN = np.array([3.75, 14.5, 13.15]); LOOKS_AT = EYE + [11., -4.7, 3.1]  # his head behind her; the point her eyes seek, as far round as her neck goes
rolled = lambda t: 3.2 * max(0., t + .3) ** 2  # how far the train has gone

# ---------- the drawing: strokes under the fingertip, each with its seconds
def drawing():
    ring = lambda cx, cz, r, a0, seed: [(cx + r * (1 + .06 * math.sin(2 * a + seed) + .035 * math.sin(3 * a + seed * 5) - .13 * k) * math.cos(a), cz + r * (1.02 + .05 * math.cos(2 * a - seed) - .10 * k) * math.sin(a)) for k, a in zip(np.linspace(-.5, .5, 110), a0 + np.linspace(0, 2 * math.pi * 1.09, 110))]
    def line(*P):
        P = np.array(P, float); out = []
        for i in range(len(P) - 1): a, b = P[i], P[i + 1]; u = np.linspace(0, 1, 24, endpoint=i == len(P) - 2)[:, None]; n = np.array([-(b - a)[1], (b - a)[0]]); out.append(a + (b - a) * u + n * (.030 * np.sin(u * math.pi) + .012 * np.sin(u * 8 + i * 2)) * (1 if i % 2 else -1))
        q = np.concatenate(out); return np.stack([np.convolve(np.pad(q[:, k], 2, 'edge'), np.ones(5) / 5, 'valid') for k in range(2)], -1)
    S = [(ring(-.36, -.16, .175, 1.9, .3), .0, .215), (ring(.37, -.19, .19, 1.2, 1.7), .25, .465), (line((.35, -.17), (.12, .16), (-.245, .14), (.01, -.20), (.40, -.205)), .495, .765), (line((-.35, -.19), (-.225, .15), (-.17, .32), (-.35, .30)), .80, .915), (line((.02, .235), (.25, .215)), .955, 1.)]; out = []
    for P, a, b in S:
        P = np.asarray(P) * SIZE; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s = np.linspace(0, d[-1], max(30, int(d[-1] / .008))); u = s / d[-1]; a, b = (DRAW + (DRAWN - DRAW) * k for k in (a, b)); tt = np.linspace(0, 1, 400); e = .72 * tt + .28 * tt * tt * (3 - 2 * tt); out.append((np.stack([np.interp(s, d, P[:, k]) for k in range(2)], -1), a + (b - a) * np.interp(u, e, tt)))
    return out
STROKES = drawing()
def tip(t):
    """Where the fingertip is, and how far off the glass."""
    at = lambda q: np.array([BIKE[0] + q[0], PANE, BIKE[2] + q[1]]); first, last = STROKES[0], STROKES[-1]
    if t <= first[1][0]: u = float(ss(DRAW - .46, DRAW, t)); return at(first[0][0]) + np.array([-.75, 0, -1.55]) * (1 - u), .55 * (1 - u) ** 1.1
    for i, (P, T) in enumerate(STROKES):
        if t <= T[-1]: return at([np.interp(t, T, P[:, 0]), np.interp(t, T, P[:, 1])]), 0.
        if i + 1 < len(STROKES) and t < STROKES[i + 1][1][0]: Q, V = STROKES[i + 1]; u = (t - T[-1]) / (V[0] - T[-1]); e = float(ss(0, 1, u)); return at(P[-1] * (1 - e) + Q[0] * e), .075 * math.sin(math.pi * u)
    u = spring(t, last[1][-1], .62); away = at(np.array([-.55, -.17]) * SIZE) - at(last[0][-1]); return at(last[0][-1]) + away * u, .06 * float(ss(0, .3, u)) + .22 * math.sin(math.pi * min(1., max(0., u))) 
def soft(f, t, s=.075): k = np.linspace(-2, 2, 17); w = np.exp(-k * k / 2); return sum(f(t + a * s) * b for a, b in zip(k, w)) / w.sum()

# ---------- fog and water on the glass as pictures of the moment: N points over SPAN decimetres round MID
SPAN, N, WIDE = 3.6, 1800, .027; MID = BIKE[[0, 2]] + [.02, -.10]; gx, gz = np.meshgrid(MID[0] + (np.arange(N) + .5) / N * SPAN - SPAN / 2, MID[1] + (np.arange(N) + .5) / N * SPAN - SPAN / 2)
LUMP = noise2((N, N), 7, 4) - .5; GRAIN = noise2((N, N), 210, 5, 3) - .5; WOB = noise2((N, N), 60, 6, 3) - .5; RIM = np.hypot((gx - BIKE[0] + .02) / 1.04, (gz - BIKE[2] - .02) / .88) + LUMP * .62
RUNS = [(-.34, -.35, 2.45, .44, .019), (.36, -.385, 3.05, .34, .017)]  # x, z, second, length, half width
def run_at(R, t):
    x, z, t0, L, r = R; u = np.clip((t - t0) / 1.25, 0, 1); go = float(np.interp(u, [0, .12, .30, .42, .62, .72, 1], [0, .02, .30, .33, .72, .75, 1])) ; return lambda f: (BIKE[0] + x * SIZE + .012 * np.sin(f * L * 21 + x * 9), BIKE[2] + z * SIZE - L * f), go
def cleared(t):
    d = np.full((N, N), 9.); px = SPAN / N; R = int(.085 / px)
    def stamp(x, z, w):
        i, j = int((z - MID[1] + SPAN / 2) / px), int((x - MID[0] + SPAN / 2) / px); a, b, c, e = max(0, i - R), min(N, i + R), max(0, j - R), min(N, j + R)
        if a < b and c < e: s = np.s_[a:b, c:e]; d[s] = np.minimum(d[s], np.hypot(gx[s] - x, gz[s] - z) / w)
    for P, T in STROKES:
        for (x, z), q in zip(P, T):
            if q <= t: stamp(BIKE[0] + x, BIKE[2] + z, WIDE * (1 + .13 * math.sin(q * 31) + .07 * math.sin(q * 83 + 1)))
    for r in RUNS:
        f, go = run_at(r, t)
        if go <= 0: continue
        for u in np.linspace(0, go, int(1 + go * r[3] / .008)): stamp(*f(u), r[4] * (.55 + .25 * math.sin(u * 17 + r[0] * 5)))
    return d + WOB * .5
def bloom(t):
    """How far the fog of her breath has spread: it shoots out from the point before her mouth, slows down, and later dries a little from the rim."""
    u = (t - BREATH - .06) / (BLOWN - BREATH); return 0. if u <= 0 else (1.02 - 1.02 * math.exp(-2.9 * u ** 1.15)) * (1 - .055 * float(ss(BLOWN + .2, 4.2, t)))
def fogged(t, d):
    g = bloom(t); base = ss(1.06, .30 + .36 * min(1., g), RIM / max(g, .02)) * float(ss(0, .45, g)) * (.93 + .5 * LUMP); clear = ss(1.12, .84, d); ridge = np.exp(-((d - 1.13) / .13) ** 2)
    return np.clip(base * (1 + GRAIN * .55 * ss(1, .3, base)), 0, 1) * (1 - clear), clear, ridge * base
def beads(t, d):
    """Drops as places, half widths and heights: mist that has run together at the rim of the breath, pearls along the lines, the heads and trails of the runs."""
    g = np.random.default_rng(11); L = []; n = 15000; x, z = MID[0] + (g.random(n) - .5) * SPAN * .98, MID[1] + (g.random(n) - .5) * SPAN * .98; k = g.random(n); i, j = ((z - MID[1] + SPAN / 2) / SPAN * N).astype(int), ((x - MID[0] + SPAN / 2) / SPAN * N).astype(int); m = RIM[i, j] / max(.05, bloom(t)); r0 = float(ss(BREATH + .35, BLOWN + .3, t)) * .0028 + .0100 * g.random(n) ** 3.2 * (m > .75); dense = np.exp(-((m - .93) / .20) ** 2) * .95 + .10 * (m < .8) + .10 * np.exp(-np.clip(m - 1, 0, 9) * 2.4) * ss(.4, -1.2, z - BIKE[2]); keep = (k < dense) & (d[i, j] > 1.25); L.append(np.stack([x, z, r0, r0 * (1 + .3 * g.random(n))], -1)[keep & (r0 > .0008)])
    for q, (P, T) in enumerate(STROKES):
        m = int(len(P) * .62); u = np.sort(g.integers(1, len(P) - 1, m)); sd = np.where(g.random(m) < .5, 1, -1); tn = P[u + 1] - P[u - 1]; tn /= np.linalg.norm(tn, axis=1, keepdims=True); nn = np.stack([-tn[:, 1], tn[:, 0]], -1) * sd[:, None]; low = ss(.3, -.9, nn[:, 1]); r = (.0034 + .0070 * g.random(m) ** 2) * (.65 + .75 * low); c = P[u] + nn * (WIDE * (1.02 + .22 * g.random(m)))[:, None] + BIKE[[0, 2]]; age = t - T[u]; near = np.min(np.hypot(c[:, None, 0] - BIKE[0] - np.concatenate([p for p, _ in STROKES])[None, :, 0], c[:, None, 1] - BIKE[2] - np.concatenate([p for p, _ in STROKES])[None, :, 1]) + np.where(np.concatenate([v for _, v in STROKES])[None] <= t, 0, 9), axis=1); a = ss(0, .30, age) * ss(.86, .98, near / WIDE); L.append(np.stack([c[:, 0], c[:, 1], r * a, r * a * (1 + .35 * low)], -1)[a > .05])
    for R in RUNS:
        f, go = run_at(R, t)
        if go <= 0 and t < R[2] - .25: continue
        x, z = f(go); e = float(ss(R[2] - .25, R[2] + .1, t)); L.append(np.array([[x, z, R[4] * .80 * e, R[4] * 1.35 * e]])); u = np.arange(.05, go, .055); u = u[g.random(len(u)) < .75] if len(u) else u
        if len(u): x, z = f(u); r = .0045 + .006 * (np.sin(u * 91 + R[0] * 7) * .5 + .5) ** 2; L.append(np.stack([x, z, r, r * 1.35], -1))
    return np.concatenate(L)

# ---------- the girl's pose of this moment
def lean(t): return np.array([.62, -.98, -.10]) * (spring(t, .06, .42, .0) - spring(t, BLOWN - .02, .42, .02)) + np.array([.10, -.12, 0]) * (spring(t, BLOWN - .02, .5, 0) - spring(t, LOOK - .05, .5, 0))
def pose_at(t):
    finger = soft(lambda q: tip(q)[0], t - .05, .09); aim = lambda p, share: np.array([-math.degrees(math.atan2(*((p - EYE - lean(t)) * [1, -1, 1])[:2])) * share[0], math.degrees(math.atan2((p - EYE - lean(t))[2], np.linalg.norm((p - EYE - lean(t))[:2]))) * share[1], share[2]]); close, back, rnd = spring(t, .02, .36, .03), spring(t, BLOWN, .34, .03), spring(t, LOOK - .06, .46, .04); eyes = [spring(t, a, .18, .0) for a in (-.02, BLOWN - .06, LOOK - .14)]; fog = BIKE + [0, 0, -.05]
    turn = np.array([-45., 6., -3.]); look = LOOKS_AT
    for w, e, q, p in ((close, eyes[0], aim(fog, (.80, .30, 3.)), fog), (back, eyes[1], aim(finger, (.72, .80, 4.)), finger), (rnd, eyes[2], np.array([-51., 6., -6.]), LOOKS_AT)): turn = turn * (1 - w) + q * w; look = look * (1 - e) + p * e
    turn[2] += .5 * math.sin(t * 1.7); lid = max(math.exp(-((t - q) / .045) ** 2) for q in (.10, BLOWN + .10, LOOK - .02)); suck = float(ss(.02, .24, t) * ss(BREATH + .16, BREATH, t)); blow = float(ss(BREATH - .10, BREATH + .06, t) * ss(BLOWN + .10, BLOWN - .12, t)); happy = float(ss(LOOK + .16, LOOK + .62, t))
    return dict(turn=tuple(turn), gaze=look, blink=min(1., lid), brows=.30 + .35 * suck + .25 * happy, smile=.10 * (1 - blow) * (1 - suck) + 1. * happy, jaw=.10 + .16 * suck + .02 * blow + .02 * happy, breath=float(ss(.0, .26, t)) * (1 - float(ss(BREATH, BLOWN, t))), pupil=.46, more=dict(MouthFunnel=1. * blow + .15 * suck, MouthPucker=.80 * blow, CheekPuff=.22 * blow))

# ---------- people: the Microsoft Rocketbox avatars (MIT), taken apart into numbers and moved here
def rot(ax, a): return np.array(Matrix.Rotation(a, 3, Vector(ax)))
class Avatar:
    """V points at rest, keys what each shape key adds, W a column of weights for every bone, at the joints; skins copies parts of the mesh with their pictures."""
    def __init__(s, sc, fbx):
        had = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=fbx, use_anim=False); new = [o for o in bpy.data.objects if o not in had]; s.sc, s.o, arm = sc, next(o for o in new if o.type == 'MESH'), next(o for o in new if o.type == 'ARMATURE'); me = s.o.data; n = len(me.vertices); M = np.array(s.o.matrix_world); B = np.array(arm.matrix_world)
        def co(d): q = np.empty(n * 3, np.float32); d.foreach_get('co', q); return (q.reshape(-1, 3).astype(float) @ M[:3, :3].T + M[:3, 3]) * 10
        K = me.shape_keys.key_blocks; s.V = co(K[0].data); s.keys = {k.name.split('_', 2)[2]: co(k.data) - s.V for k in K if k.name.startswith('AK_')}; s.bones = [b.name.replace('Bip01 ', '') for b in arm.data.bones]; s.up = {b.name.replace('Bip01 ', ''): b.parent and b.parent.name.replace('Bip01 ', '') for b in arm.data.bones}; s.at = {b.name.replace('Bip01 ', ''): (B @ np.array([*b.head_local, 1]))[:3] * 10 for b in arm.data.bones}; s.W = np.zeros((n, len(s.bones))); name = [g.name.replace('Bip01 ', '') for g in s.o.vertex_groups]
        for v in me.vertices:
            for g in v.groups: s.W[v.index, s.bones.index(name[g.group])] = g.weight
        s.o.shape_key_clear(); s.o.modifiers.clear(); s.o.parent = None; s.o.matrix_world = Matrix(); me.vertices.foreach_set('co', s.V.astype(np.float32).ravel()); me.attributes.new('id', 'INT', 'POINT').data.foreach_set('value', np.arange(n, dtype=np.int32)); bpy.data.objects.remove(arm); s.o.hide_render = True; s.mats = [m.name for m in me.materials]
    def part(s, name, want, mats):
        """The faces whose points and material are wanted, as an object of its own; returns it and the numbers of its points."""
        me = s.o.data.copy(); me.name = name; bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not want(f.material_index, [v.index for v in f.verts])], context='FACES'); bmesh.ops.join_triangles(bm, faces=bm.faces[:], cmp_seam=False, cmp_sharp=False, cmp_uvs=True, cmp_vcols=False, cmp_materials=True, angle_face_threshold=.7, angle_shape_threshold=.8); [setattr(f, 'smooth', True) for f in bm.faces]; bm.to_mesh(me); bm.free(); [me.materials.__setitem__(k, mats[min(k, len(mats) - 1)]) for k in range(len(me.materials))]; o = bpy.data.objects.new(name, me); s.sc.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 2; i = np.empty(len(me.vertices), np.int32); me.attributes['id'].data.foreach_get('value', i); return o, i
    def faces(s, part):
        """Corners of the triangles of one material, the last one twice."""
        m = next(i for i, n in enumerate(s.mats) if part in n); return np.array([[*f.vertices, f.vertices[2]] for f in s.o.data.polygons if f.material_index == m])
    def teeth(s):
        """Points of teeth, gums and tongue: the pieces of the mesh that hang at nothing else and lie behind the lips."""
        up = np.arange(len(s.V)); E = np.array([e.vertices[:] for e in s.o.data.edges])
        while True:
            low = np.minimum(up[E[:, 0]], up[E[:, 1]]); new = up.copy(); np.minimum.at(new, E[:, 0], low); np.minimum.at(new, E[:, 1], low); new = new[new]
            if (new == up).all(): break
            up = new
        e, out = (s.at['LEye'] + s.at['REye']) / 2, np.zeros(len(s.V), bool)
        for k in np.unique(up): m = up == k; c = s.V[m].mean(0) - e; out |= m & (m.sum() < 900 and -1.1 < c[2] < -.35 and abs(c[0]) < .35)
        return out
    def hair(s, line):
        """1 where the head carries hair: above a line that starts so far over the brow and falls towards the ears; ears and mouth stay free."""
        e = s.at['MMiddleEyebrow']; x, y, z = np.abs(s.V[:, 0]), s.V[:, 1] - e[1], s.V[:, 2] - e[2]; head = s.W[:, s.bones.index('Head')] > .3; wide = x[head & (z > .35)].max(); return ss(line - .10, line + .06, z + 1.05 * np.clip(y - .18, 0, .85)) * np.maximum(ss(-.35, -.2, z), ss(1.25, 1.4, y)) * (1 - ss(.86, .92, x / wide) * ss(.50, .40, z)) * head
    def shaped(s, **k): return s.V + sum(s.keys[n] * w for n, w in k.items() if w)
    def frames(s, turns):
        """Where every bone goes when the named ones turn about their joints (in the axes of the rest)."""
        M = {}
        for b in s.bones: T = np.eye(4); R = turns.get(b); T = T if R is None else np.block([[R, (s.at[b] - R @ s.at[b])[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]]); M[b] = M[s.up[b]] @ T if s.up[b] else T
        return M
    def posed(s, P, M): A_ = np.stack([M[b] for b in s.bones]); return np.einsum('vb,bij,vj->vi', s.W, A_[:, :3, :3], P) + s.W @ A_[:, :3, 3]
    def lids(s, side, gaze, M):
        """Yaw and pitch of an eye for a point, seen from its own centre inside the turned head."""
        c = s.at[side + 'Eye']; Q = np.linalg.inv(M['Head']); g = (Q @ np.array([*gaze, 1]))[:3] - c; y, p = G.angles(g); return float(np.clip(y, -32, 32)), float(np.clip(p, -26, 24))
def skinmat(name, folder, part, grey=None, dye=None):
    """The avatar's own pictures; grey turns the dark hair white, dye the clothes."""
    f = lambda k: next(iter(glob.glob(f'{folder}/*{part}_{k}.tga')), None); T = Tree(name); im = T.n('TexImage', image=bpy.data.images.load(f('color')), interpolation='Cubic'); c = im.outputs['Color']; lum = T.n('RGBToBW', {0: c}).outputs[0]; kw = {}
    if grey: m = T.math('MULTIPLY', T.range(lum, .22, .09), T.attr('hair')); c = T.mix(m, c, T.mix(T.range(lum, .004, .10), (.10, .095, .088), (.36, .35, .33))); c = T.mix(T.math('MULTIPLY', T.attr('lid'), T.range(lum, .38, .22)), c, (.42, .235, .160))
    if dye: c = T.mix(T.attr('cloth'), c, T.mix(T.math('POWER', lum, .8), tuple(v * .12 for v in dye), dye))
    if part.endswith('head') or part == 'cf001_body': c = T.mix(1., c, (.94, 1., 1.10), 'MULTIPLY')
    if f('normal'): nm = T.n('TexImage', image=bpy.data.images.load(f('normal')), interpolation='Cubic'); nm.image.colorspace_settings.name = 'Non-Color'; kw['Normal'] = T.n('NormalMap', {'Color': nm.outputs[0], 'Strength': .9}).outputs[0]
    if part == 'opacity': kw['Alpha'] = im.outputs['Alpha']
    return T.end(T.n('BsdfPrincipled', {'Base Color': c, 'Roughness': .52, 'Subsurface Weight': 0. if grey or 'head' not in part else 1., 'Subsurface Radius': (1, .35, .2), 'Subsurface Scale': .035, 'Specular IOR Level': .4, **kw}).outputs[0])

def combed(P, Q, mask, knot, mid, n, L, lift, wave, seed):
    """Strands from the masked part of a head, combed over the skull to a knot; P and Q the head at rest, L the length."""
    g = np.random.default_rng(seed); bv = BVHTree.FromPolygons(P.tolist(), Q.tolist()); tri = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); w = mask[tri].mean(1); tri = tri[w > .25]; w = w[w > .25]; ar = np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1) * w
    def roots(m): k = g.choice(len(tri), m, p=ar / ar.sum()); u, v = g.random((2, m)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; a, b, c = (P[tri[k, i]] for i in range(3)); return a + (b - a) * u[:, None] + (c - a) * v[:, None]
    STEPS, R, out = 24, roots(1100), []
    for q in R:
        pts = [q.copy()]; full = np.linalg.norm(knot - q) * 1.22; l = min(L, full); up = lift * (.45 + 1.1 * g.random()); ph = q[0] * 5 + q[2] * 3; last = None; q = q.copy()
        for k in range(1, STEPS):
            t = k / (STEPS - 1); h = np.array(bv.find_nearest(Vector(q))[0]); o = unit(h - mid); d = unit(knot - q); d = d - o * np.dot(d, o) * (1 - t ** 3); e = np.cross(o, d); d = unit(unit(d) + unit(e) * wave * math.sin(9 * t + ph)); d = d if last is None else unit(last * .5 + d * .5); last = d; q = q + d * l / (STEPS - 1); h = np.array(bv.find_nearest(Vector(q))[0]); o = unit(h - mid); q = q if np.linalg.norm(q - knot) < .30 else h + o * (.018 + up * math.sin(math.pi * min(1., t * 1.1 + .02)) ** .6); pts.append(q.copy())
        out.append(pts)
    out, C = np.array(out), roots(n); near = np.concatenate([np.argmin(((c[:, None] - R[None]) ** 2).sum(-1), 1) for c in np.array_split(C, 1 + n // 1000)]); t = np.linspace(0, 1, STEPS)[None, :, None]; lead = np.argmin(((R[:, None] - R[None, ::9]) ** 2).sum(-1), 1) * 9; bend = np.sin(np.pi * t); return out[near] * (1 - .55 * bend) + out[lead[near]] * .55 * bend + (C - R[near])[:, None] * (1 - .72 * t) + g.normal(0, .016, (n, 1, 3)) * t + (g.normal(0, .20, (n, 1, 3)) + unit(C - mid)[:, None] * .12) * t ** 1.5 * (g.random((n, 1, 1)) < .09)

# ---------- her right hand and sleeve, from the avatar of the child
class Hand:
    def __init__(s, av, folder, scale):
        cols = ['R Forearm', 'R Hand'] + [f'R Finger{f}{k}' for f in range(5) for k in ('', '1', '2')]; w = av.W[:, [av.bones.index(c) for c in cols]]; keep = w.sum(1) > .5; body = av.mats.index(next(m for m in av.mats if 'body' in m)); s.o, i = av.part('hand', lambda m, v: m == body and keep[v].all(), [handmat(folder)]); w = w[i]; s.W = w / w.sum(1, keepdims=True); s.wrist = av.at['R Hand']; s.P = (av.V[i] - s.wrist) * scale; at = lambda b: (av.at[b] - s.wrist) * scale; s.elbow = at('R Forearm'); s.F = []
        for f in range(5): a, b, c = (at(f'R Finger{f}{k}') for k in ('', '1', '2')); d = unit(c - b); mine = s.W[:, 4 + f * 3] > .6; s.F.append([a, b, c, c + d * ((s.P[mine] - c) @ d).max()])
        F = s.F = np.array(s.F); s.along_ = unit(F[2][0]); n = np.cross(F[1][0], F[4][0]); bent = np.mean([F[k][3] - F[k][0] for k in (1, 2, 3, 4)], 0); s.palm = unit(n) * np.sign(np.dot(n, bent - s.along_ * np.dot(s.along_, bent))); s.thumb = unit(F[1][0] - F[4][0])
        me = s.o.data; N_ = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_set('co', s.P.astype(np.float32).ravel()); me.update(); me.vertices.foreach_get('normal', N_); s.N = N_.reshape(-1, 3).astype(float); s.along, up = np.full(len(s.P), -3.), np.tile(-s.palm, (len(s.P), 1))
        for f in range(5): q = s.W[:, 2 + f * 3:5 + f * 3]; mine = q.sum(1) > .45; k = np.argmax(q, 1); a, d = F[f][k], F[f][k + 1] - F[f][k]; s.along[mine] = (k + np.einsum('ij,ij->i', s.P - a, d) / (d * d).sum(1))[mine]; up[mine] = s.dorsal(f)
        s.back = (s.N * up).sum(1); u = (s.P - F[1][2]) @ unit(F[1][3] - F[1][2]); s.pad = int(np.argmax(np.where(s.W[:, 7] > .8, u * .75 + (s.P - F[1][2]) @ s.palm, -9)))
        for k, v in (('rest', s.P), ('along', s.along), ('back', s.back), ('pale', np.zeros(len(s.P)))): me.attributes.new(k, 'FLOAT_VECTOR' if v.ndim > 1 else 'FLOAT', 'POINT').data.foreach_set('vector' if v.ndim > 1 else 'value', v.astype(np.float32).ravel())
    def dorsal(s, f): d = unit(s.F[f][3] - s.F[f][2]); u = -s.palm if f else unit(s.thumb * .55 - s.palm * .8); return unit(u - d * np.dot(u, d))
    def fingers(s, bend):
        """Every joint bent by so many radians towards the palm, from the relaxed hand of the avatar; the thumb first."""
        M = [np.eye(4)] * 17
        for f in range(5):
            T = np.eye(4)
            for k in range(3):
                c, d = s.F[f][k], unit(s.F[f][k + 1] - s.F[f][k]); a = bend[f][k]; R = rot(unit(np.cross(d, s.palm)), a) if f else rot(s.along_, bend[0][3] if k == 0 else 0) @ rot(unit(np.cross(d, unit(s.palm - s.thumb * .6))), a)
                if f and k == 0: R = R @ rot(s.palm, bend[f][3])
                J = np.eye(4); J[:3, :3] = R; J[:3, 3] = c - R @ c; T = T @ J; M[2 + f * 3 + k] = T.copy()
        return np.stack(M)
    def skinned(s, M, i=slice(None)): return np.einsum('vb,bij,vj->vi', s.W[i], M[:, :3, :3], s.P[i]) + s.W[i] @ M[:, :3, 3]
    def place(s, t):
        """The index fingertip on the glass where the line grows, the wrist a stretched hand away; returns wrist and the way to the elbow."""
        p, off = tip(t); slow = soft(lambda q: tip(q)[0], t - .015, .085); slow = slow * .72 + (BIKE + [0, 0, -.05]) * .28 if DRAW < t < DRAWN else slow; gone = spring(t, DRAWN, .62); D = unit(np.array([.62, -.56, .50]) + np.array([-.06, .10, .02]) * gone); goal = p + np.array([0, off, 0]); curl = lambda c: [BEND[0], [INDEX[0] + c * .55, INDEX[1] + c * .7, INDEX[2] + c * .2, INDEX[3]], *BEND[1:]]; pad = lambda c: s.skinned(s.fingers(curl(c)), [s.pad])[0]; full = np.linalg.norm(pad(0)); wrist = slow - D * full * .985 + [0, off * .8, 0] - goal; need = float(np.clip(np.linalg.norm(wrist), full * .945, full * .998)); wrist = goal + unit(wrist) * need; lo, hi = 0., 1.
        for _ in range(12):
            c = (lo + hi) / 2; q = pad(c)
            if np.linalg.norm(q) > need: lo = c
            else: hi = c
        a = unit(q); n = unit(s.palm - a * np.dot(a, s.palm)); u = unit(goal - wrist); m = np.array(FACING); m = unit(m - u * np.dot(u, m)); R = np.stack([u, m, np.cross(u, m)], 1) @ np.stack([a, n, np.cross(a, n)], 1).T; P = (s.skinned(s.fingers(curl(c))) - q) @ R.T + goal; deep = np.clip(PANE + .004 - P[:, 1] + .035 * (off < .02), 0, None); P[:, 1] = np.maximum(P[:, 1], PANE + .004); G.moveto(s.o, P); s.o.data.attributes['pale'].data.foreach_set('value', ss(.0, .035, deep).astype(np.float32)); return goal - R @ q, R @ unit(s.elbow)
FACING = (.25, -.50, -1.)  # where her palm looks
INDEX = [.02, .0, -.06, 0]  # the stretched finger, before it gives way
BEND = [[.10, .25, .30, -.45], [.80, 1.05, .55, .02], [.95, 1.12, .58, .0], [1.0, 1.12, .58, -.04]]  # thumb, middle, ring and little finger: three joints and the spread or roll
def handmat(folder):
    """The skin of the avatar's picture; folds at the joints, redder knuckles and the pale pressed tip come on top."""
    T = Tree('handskin'); c = T.n('TexImage', image=bpy.data.images.load(glob.glob(folder + '/cf001_body_color.tga')[0]), interpolation='Cubic').outputs['Color']; ob = T.attr('rest', 'Vector'); al, bk, pale = T.attr('along'), T.attr('back'), T.attr('pale'); G1 = lambda c, w: T.math('POWER', 2.718, T.math('MULTIPLY', T.math('POWER', T.math('DIVIDE', T.math('SUBTRACT', al, c), w), 2.), -1.)); add = lambda *v: v[0] if len(v) == 1 else T.math('ADD', v[0], add(*v[1:])); mul = lambda a, b: T.math('MULTIPLY', a, b); wav = T.n('TexNoise', {'Vector': ob, 'Scale': 14., 'Detail': 3}).outputs['Fac']; al = T.math('ADD', al, mul(T.math('SUBTRACT', wav, .5), .09)); inner, outer = T.range(bk, .25, -.35), T.range(bk, .2, .75)
    fold = mul(add(G1(1.02, .030), G1(1.10, .024), G1(2.0, .032)), inner); wrink = mul(mul(add(G1(1., .15), G1(2., .12)), T.math('ADD', mul(T.math('SINE', mul(al, 62.)), .5), .5)), outer); red = mul(add(G1(0., .20), G1(1., .20), G1(2., .16)), outer); times = lambda f, m: T.mix(f, c, T.mix(1., c, m, 'MULTIPLY'))
    c = T.mix(1., c, (.94, 1., 1.10), 'MULTIPLY'); c = times(mul(red, .35), (1., .72, .66)); c = times(mul(fold, .5), (.75, .5, .45)); c = times(mul(wrink, .2), (.8, .6, .55)); c = T.mix(mul(pale, .6), c, T.mix(1., c, (1.25, 1.32, 1.34), 'MULTIPLY')); cell = T.n('TexVoronoi', {'Vector': ob, 'Scale': 70.}, feature='DISTANCE_TO_EDGE').outputs['Distance']; hgt = T.math('SUBTRACT', mul(T.range(cell, 0, .12), .10), T.math('ADD', mul(fold, 1.), mul(wrink, .45))); bump = T.n('Bump', {'Strength': .6, 'Distance': .012, 'Height': hgt}).outputs[0]; return T.end(T.n('BsdfPrincipled', {'Base Color': c, 'Roughness': .47, 'Subsurface Weight': .7, 'Subsurface Radius': (1., .38, .24), 'Subsurface Scale': .012, 'Normal': bump}).outputs[0])
def arm(st, t):
    W0, back = MAT['arm'].place(t)
    # the sleeve: shoulder, elbow, cuff, with the folds of thick wool
    fore = unit(back * .55 + unit(np.array([.15, -1.35, 8.35]) - W0) * .45); cuff = W0 + fore * .16; elbow = W0 + fore * 1.85; sh = np.array([-1.18, .10, 9.62 - SCARF]) + lean(t); path = [cuff - fore * .12, cuff + fore * .5, cuff + fore * 1.1, elbow, elbow * .5 + sh * .5 + [-.15, -.12, -.12], sh]; path = np.array(path); u = np.linspace(0, len(path) - 1, 90); i = np.clip(u.astype(int), 0, len(path) - 2); f = (u - i)[:, None]; g = lambda j: path[np.clip(j, 0, len(path) - 1)]; q0, q1, q2, q3 = g(i - 1), g(i), g(i + 1), g(i + 2); C = .5 * (2 * q1 + (q2 - q0) * f + (2 * q0 - 5 * q1 + 4 * q2 - q3) * f ** 2 + (3 * q1 - q0 - 3 * q2 + q3) * f ** 3)
    tn = np.gradient(C, axis=0); tn /= np.linalg.norm(tn, axis=1, keepdims=True); s1 = np.cross(tn, [.2, 1., .1]); s1 /= np.linalg.norm(s1, axis=1, keepdims=True); s2 = np.cross(tn, s1); n = 72; an = np.arange(n) / n * 2 * math.pi; rad = np.interp(u, [0, .15, 2, 3, 4, 5], [.375, .395, .47, .53, .60, .60]); fold = 1 + .055 * np.sin(u[:, None] * 9.5 + 1.3 * np.sin(an[None] * 1 + 1)) * ss(.5, 1.6, u)[:, None] + .03 * np.sin(u[:, None] * 5 + an[None] * 2); ring = lambda k: C[:, None] + ((s1[:, None] * np.cos(an)[None, :, None] + s2[:, None] * np.sin(an)[None, :, None]) * (rad[:, None] * fold)[..., None] * k); S = np.concatenate([ring(.84)[14::-1], ring(1.0)]); m = len(S); v = np.arange(m * n).reshape(m, n); r1 = np.roll(v, -1, 1); Q = np.stack([v[:-1], r1[:-1], r1[1:], v[1:]], -1).reshape(-1, 4); S = S.reshape(-1, 3); st.mesh('sleeve', S, Q, MAT['coat']); tri = np.concatenate([Q[:, [0, 2, 1]], Q[:, [0, 3, 2]]]); mid = S[tri].mean(1); axis = C[np.argmin(((mid[:, None] - C[None, ::6]) ** 2).sum(-1), 1) * 6]; nn = np.cross(S[tri[:, 1]] - S[tri[:, 0]], S[tri[:, 2]] - S[tri[:, 0]]); tri = tri if (np.einsum('ij,ij->i', nn, mid - axis)[15 * n * 2:] > 0).mean() > .5 else tri[:, [0, 2, 1]]; st.curves('sleevefuzz', G.fuzz(S, tri, 90000, .055, .55, 5), .0011, MAT['coatwool'], tip=.5)

# ---------- the grandmother asleep, out of focus
def iaia(sc):
    F = PEOPLE + '/adult/Female_Adult_02'; av = Avatar(sc, F + '/p.fbx'); hair = av.hair(.46); hands = ss(.3, .6, sum(av.W[:, k] for k, b in enumerate(av.bones) if 'Hand' in b or 'Finger' in b or b in ('Neck', 'Head'))); M = [skinmat('iaia_' + k, F, k, **kw) for k, kw in (('body', dict(dye=(.115, .026, .125))), ('head', dict(grey=True)), ('opacity', dict(grey=True)))]
    lid = np.linalg.norm(av.keys['EyeBlinkLeft'] + av.keys['EyeBlinkRight'], axis=1); lid = lid / np.quantile(lid[lid > 0], .98); lid = ss(.05, .22, lid); mouth = av.teeth(); o, i = av.part('iaia', lambda m, v: av.V[v][:, 2].min() > av.at['Spine'][2] and not mouth[v].any(), M); [o.data.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', v[i].astype(np.float32)) for k, v in (('hair', hair), ('cloth', 1 - hands), ('lid', lid))]; T = av.frames({'Neck': G.turned(3, -19, 17), 'Head': G.turned(5, -19, 23), 'L UpperArm': rot((0, 1, 0), .62), 'R UpperArm': rot((0, 1, 0), -.62)}); P = av.posed(av.shaped(EyeBlinkLeft=1, EyeBlinkRight=1, JawOpen=.24, BrowInnerUp=.35, MouthFrownLeft=.10, MouthFrownRight=.10), T); eye = (av.at['LEye'] + av.at['REye']) / 2; K = 1.10; put = lambda P: (P - eye) @ rot((0, 0, 1), math.radians(-10)).T * K + IAIA; G.moveto(o, put(P)[i]); st = G.Stage(sc, 'iaiahair'); Q, head = av.faces('head'), av.at['Head'] + [0, .15, .75]; knot = av.at['Head'] + [0, 1.25, 1.15]; H = combed(av.V, Q, hair, knot, head, 15000, 2.6, .24, .62, 3); g = np.random.default_rng(5); b = g.normal(0, 1, (5000, 3)); b /= np.linalg.norm(b, axis=1, keepdims=True); e = np.cross(b, [.4, .2, 1]); e /= np.linalg.norm(e, axis=1, keepdims=True); w = np.linspace(-1., 1., 12)[None, :, None]; bun = knot + [0, .12, .02] + (b[:, None] * np.cos(w) + e[:, None] * np.sin(w)) * (.30 + .06 * g.random((5000, 1, 1))) * [1.1, .8, 1.]; grey = G.hairmat('iaiahair', rough=.40, dark=(.13, .125, .115), light=(.80, .78, .74)); turn = lambda X: put((np.c_[X.reshape(-1, 3), np.ones(X.size // 3)] @ T['Head'].T)[:, :3]).reshape(X.shape); st.curves('iaiahair', turn(H), .0024, grey, tip=.4); st.curves('iaiabun', turn(bun), .0045, grey, tip=.6)
IAIA = np.array([4.35, 4.2, 12.05])  # where her eyes would be if she held her head up

# ---------- car, window frame, station
def box(st, name, lo, hi, mat, soft_=0.):
    lo, hi = np.array(lo, float), np.array(hi, float); V = np.array([[lo[0] if i & 1 == 0 else hi[0], lo[1] if i & 2 == 0 else hi[1], lo[2] if i & 4 == 0 else hi[2]] for i in range(8)]); o = st.mesh(name, V, [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]], mat, smooth=soft_ > 0)
    if soft_: m = o.modifiers.new('b', 'BEVEL'); m.width = soft_; m.segments = 5
    return o
def glow(name, col, k): T = Tree(name); return T.end(T.n('Emission', {'Color': (*col, 1), 'Strength': k}).outputs[0])
def tiles(name, k, sx, sz, dim=.35):
    """The yellow panels of the line: large plates with dark joints, lit from above."""
    T = Tree(name); sp = T.n('SeparateXYZ', {0: T.n('TexCoord').outputs['Object']}); jo = lambda v, s, w: T.range(T.math('ABSOLUTE', T.math('SUBTRACT', T.math('FRACT', T.math('DIVIDE', v, s)), .5)), .5 - w, .5 - w * .5); j = T.math('MAXIMUM', jo(sp.outputs[0], sx, .035), jo(sp.outputs[2], sz, .05)); n = T.n('TexNoise', {'Vector': T.n('CombineXYZ', {0: T.math('MULTIPLY', sp.outputs[0], .13), 1: 0., 2: T.math('MULTIPLY', sp.outputs[2], .3)}).outputs[0], 'Scale': 1.}).outputs['Fac']; c = T.mix(T.range(n, .3, .7), (.86, .38, .030), (1., .52, .055)); c = T.mix(j, c, (.10, .05, .01)); return T.end(T.n('Emission', {'Color': c, 'Strength': T.math('MULTIPLY', T.range(sp.outputs[2], 3., 17., dim, 1.), k)}).outputs[0])
def car(st):
    """The inside of the car, all of it out of focus. Returns what stands outside its far windows."""
    Z, out = EYE[2], []; blue = plain('seat', (.012, .034, .17), .42); cream = plain('cream', (.20, .17, .135), .5); dark = plain('dark', (.02, .018, .017), .5); steel = plain('steel', (.65, .60, .52), .22, Metallic=1.); lamp = glow('tube', (1., .84, .62), 5)
    for x, y in ((-5., 2.55), (-.2, 2.55), (4.8, 6.6), (9.6, 6.6)): box(st, 'back', (x - 2.2, y + .3, Z - 9), (x + 2.2, y + .75, Z - 1.25), blue, .2)
    for x in (-9., -4.4, .2, 4.8, 9.4, 14.): box(st, 'far', (x - 2.1, 18.2, Z - 9), (x + 2.1, 18.8, Z - 1.6), blue, .2)
    box(st, 'floor', (-60, PANE + .3, Z - 13), (60, 24, Z - 12.6), dark); box(st, 'lowwall', (-60, 20, Z - 12), (60, 21, Z - 2.6), cream); box(st, 'highwall', (-60, 20, Z + 5.6), (60, 21, Z + 10), cream); box(st, 'roof', (-60, PANE + .3, Z + 9.6), (60, 21, Z + 10), cream); box(st, 'line', (-60, 19.9, Z + 6.3), (60, 19.98, Z + 7.2), glow('line', (1., .62, .05), .8))
    for x in range(-53, 60, 16): box(st, 'post', (x - 1.3, 20, Z - 3), (x + 1.3, 21, Z + 6), cream, .3)
    for y, z in ((6.5, 9.2), (14.5, 9.2)):
        for x in range(-42, 60, 14): box(st, 'lamp', (x - 5.2, y - .5, Z + z), (x + 5.2, y + .5, Z + z + .2), lamp)
    for x, y in ((-3.9, 9.), (7.6, 8.2), (15., 9.)): box(st, 'pole', (x - .17, y - .17, Z - 12), (x + .17, y + .17, Z + 9), steel, .15)
    box(st, 'bar', (-60, 8.0, Z + 6.0), (60, 8.3, Z + 6.3), steel, .12); o = box(st, 'wall', (-300, 40, 0), (300, 40.5, 30), tiles('wall', .05, 9., 6., .35)); out.append(o); mos = box(st, 'band', (-300, 39.8, Z + 1.6), (300, 39.9, Z + 3.0), glow('band', (.62, .60, .52), .06)); out.append(mos)
    for x in range(-214, 200, 31): o = box(st, 'lampfar', (x - 3.4, 36, Z + 4.5), (x + 3.4, 36.5, Z + 4.9), glow('tubefar', (1., .80, .52), 6)); out.append(o)
    cloth = [plain('p1', (.03, .035, .05), .9), plain('p2', (.09, .03, .025), .9), plain('p3', (.10, .085, .06), .9)]; face = plain('pf', (.45, .27, .19), .6); hair = plain('ph', (.03, .02, .015), .6)
    for x, y, z, m in ((-6.4, 16.6, -.3, 0), (10.5, 16.4, .1, 1), (-9.8, 13., 4.6, 0)): ball(st, (x + .42, y - .1, Z + z), (.72, .85, 1.05), face); ball(st, (x, y + .2, Z + z + .32), (.95, 1.0, 1.1), hair); ball(st, (x, y + .3, Z + z - 4.0), (2.15, 1.5, 3.1), cloth[m])
    return out
def man(st):
    """He stands in the aisle behind her, arms down: dark coat, scarf over the face, white helmet; only a shape."""
    av = Avatar(st.sc, PEOPLE + '/adult/Business_Male_05/p.fbx'); coat, cloth = plain('mancoat', (.022, .030, .062), .85), plain('manscarf', (.016, .017, .022), .95); o, i = av.part('man', lambda m, v: True, [cloth if 'head' in n else coat for n in av.mats]); eye = (av.at['LEye'] + av.at['REye']) / 2; P = av.posed(av.V, av.frames({'L UpperArm': rot((0, 1, 0), .70), 'R UpperArm': rot((0, 1, 0), -.70), 'Head': G.turned(0, -10, 0)})); low = np.clip(eye[2] - 1.2 - P[:, 2], 0, 1.4) / 1.4; P = eye + (P - eye) * np.stack([1 + .16 * low, 1 + .25 * low, np.ones(len(P))], -1); G.moveto(o, (P - eye + MAN)[i])
    x, y, z = MAN; ball(st, (x, y + .55, z + .52), (.98, 1.32, .80), plain('manhelmet', (.50, .495, .48), .35)); ball(st, (x, y + .35, z - 1.25), (.92, .95, .62), cloth)
def ball(st, at, r, mat):
    n, m = 16, 28; a, b = np.linspace(0, math.pi, n + 1), np.arange(m) / m * 2 * math.pi; V = np.stack([np.outer(np.sin(a), np.cos(b)), np.outer(np.sin(a), np.sin(b)), np.outer(np.cos(a), np.ones(m))], -1).reshape(-1, 3) * r + at; i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); v = lambda i, j: i * m + j % m; return st.mesh('ball', V, np.stack([v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)], -1).reshape(-1, 4), mat)
HOLE = (-.98, 13., 10.0, 17.5, .62)  # left, right, bottom, top, round of the corners
def haze(st):
    """More blur behind the girl than her lens could give: a sheet that scatters what is seen through it."""
    T = Tree('haze'); o = st.mesh('haze', np.array([[-60, 2.1, 0], [60, 2.1, 0], [60, 2.1, 30], [-60, 2.1, 30]], float), [[0, 1, 2, 3]], T.end(T.n('BsdfRefraction', {'Color': (1, 1, 1, 1), 'IOR': 1.12, 'Roughness': .22}).outputs[0]), smooth=False); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
def frame(st):
    x0, x1, z0, z1, r = HOLE; q = np.linspace(0, math.pi / 2, 24); loop = []; nor = []
    for cx, cz, a in ((x1 - r, z1 - r, 0), (x0 + r, z1 - r, 1), (x0 + r, z0 + r, 2), (x1 - r, z0 + r, 3)):
        for k in q: d = np.array([math.cos(k + a * math.pi / 2), math.sin(k + a * math.pi / 2)]); loop.append(np.array([cx, cz]) + d * r); nor.append(d)
    loop, nor = np.array(loop), np.array(nor); n = len(loop)
    def sweep(name, prof, mat): V = np.concatenate([np.stack([loop[:, 0] + nor[:, 0] * o, np.full(n, y), loop[:, 1] + nor[:, 1] * o], -1) for o, y in prof]); m = len(prof); v = np.arange(m * n).reshape(m, n); r1 = np.roll(v, -1, 1); return st.mesh(name, V, np.stack([v[:-1], r1[:-1], r1[1:], v[1:]], -1).reshape(-1, 4), mat)
    arc = lambda o, y, a, b, k=9: [(o - math.cos(u) * a, y - math.sin(u) * b) for u in np.linspace(0, math.pi, k)]; rubber = plain('rubber', (.012, .011, .011), .42); seal = sweep('gasket', [(-.02, PANE + .02)] + arc(.05, PANE - .03, .07, .10) + arc(.23, PANE - .05, .10, .13), rubber); T = Tree('red'); sp = T.n('TexNoise', {'Vector': T.n('TexCoord').outputs['Object'], 'Scale': 60., 'Detail': 2}).outputs['Fac']; red = T.end(T.n('BsdfPrincipled', {'Base Color': (.46, .010, .012, 1), 'Roughness': .30, 'Coat Weight': .6, 'Coat Roughness': .08, 'Normal': T.n('Bump', {'Strength': .05, 'Distance': .01, 'Height': sp}).outputs[0]}).outputs[0]); skin = sweep('body', [(.31, PANE + .02)] + [(.33 + .10 * (1 - math.cos(u)), PANE - .02 - .13 * math.sin(u)) for u in np.linspace(0, math.pi / 2, 9)] + [(12., PANE - .15)], red)
    for o in (seal, skin): o.visible_shadow = False
def panemat():
    """Glass whose fog, wet lines and ridges come from one picture, drawn anew for every frame."""
    im = bpy.data.images.new('fog', N, N, float_buffer=True, is_data=True); T = Tree('pane'); ob = T.n('NewGeometry').outputs['Position']; pos = T.n('SeparateXYZ', {0: ob}); uv = T.n('CombineXYZ', {0: T.math('DIVIDE', T.math('SUBTRACT', pos.outputs[0], MID[0] - SPAN / 2), SPAN), 1: T.math('DIVIDE', T.math('SUBTRACT', pos.outputs[2], MID[1] - SPAN / 2), SPAN), 2: 0.}).outputs[0]; f, c, r = T.n('SeparateColor', {0: T.n('TexImage', {'Vector': uv}, image=im, extension='CLIP', interpolation='Cubic').outputs['Color']}).outputs
    mist = T.range(T.n('TexVoronoi', {'Vector': ob, 'Scale': 58.}, feature='F1').outputs['Distance'], .55, .15); far = T.math('MULTIPLY', T.range(pos.outputs[0], 2.25, 2.95), T.math('SUBTRACT', 1., c)); rough = T.math('MAXIMUM', T.math('MULTIPLY', T.range(f, .0, .55), .62), T.math('MULTIPLY', far, .22)); bump = T.n('Bump', {'Strength': T.math('MULTIPLY', f, .5), 'Distance': .010, 'Height': mist}).outputs[0]
    thru = T.n('BsdfRefraction', {'Color': (.97, .98, .97, 1), 'IOR': 1.09, 'Roughness': rough}); white = T.n('MixShader', {0: .55, 1: T.n('BsdfDiffuse', {'Color': (.80, .80, .79, 1), 'Normal': bump}).outputs[0], 2: T.n('BsdfTranslucent', {'Color': (.90, .86, .80, 1), 'Normal': bump}).outputs[0]}); milk = T.math('ADD', T.math('MULTIPLY', f, T.math('ADD', .46, T.math('MULTIPLY', mist, .18))), T.math('MULTIPLY', far, .03)); body = T.n('MixShader', {0: milk, 1: thru.outputs[0], 2: white.outputs[0]}); fr = T.n('Fresnel', {'IOR': 1.5}).outputs[0]; shine = T.n('BsdfGlossy', {'Color': (1, 1, 1, 1), 'Roughness': T.math('MULTIPLY', f, .35)})
    return T.end(T.n('MixShader', {0: T.math('MULTIPLY', fr, T.math('SUBTRACT', 3.1, T.math('MULTIPLY', f, 2.4))), 1: body.outputs[0], 2: shine.outputs[0]}).outputs[0]), im
def dropmat():
    T = Tree('drop'); g = T.n('BsdfRefraction', {'IOR': 1.12, 'Roughness': 0.}); s = T.n('BsdfGlossy', {'Roughness': .10}); c = T.n('MixShader', {0: .55, 1: g.outputs[0], 2: T.n('BsdfTransparent').outputs[0]}); return T.end(T.n('MixShader', {0: T.math('MULTIPLY', T.n('Fresnel', {'IOR': 1.33}).outputs[0], 3.4), 1: c.outputs[0], 2: s.outputs[0]}).outputs[0])
def pane(st, t):
    x0, x1, z0, z1, _ = HOLE; d = cleared(t); a = np.ones((N, N, 4), np.float32); a[..., :3] = np.stack(fogged(t, d), -1); MAT['fog'].pixels.foreach_set(a.ravel()); MAT['fog'].update(); o = st.mesh('pane', np.array([[x0 - .1, PANE, z0 - .1], [x1 + .1, PANE, z0 - .1], [x1 + .1, PANE, z1 + .1], [x0 - .1, PANE, z1 + .1]]), [[0, 1, 2, 3]], MAT['pane'], smooth=False)
    B = beads(t, d); n, m = 5, 12; a, b = np.linspace(0, math.pi / 2, n), np.arange(m) / m * 2 * math.pi; cap = np.stack([np.outer(np.sin(a), np.cos(b)), -np.outer(np.cos(a), np.ones(m)) * .55, np.outer(np.sin(a), np.sin(b))], -1).reshape(-1, 3); i, j = np.meshgrid(np.arange(n - 1), np.arange(m), indexing='ij'); v = lambda i, j: i * m + j % m; Q = np.stack([v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j)], -1).reshape(-1, 4); P = cap[None] * np.stack([B[:, 2], B[:, 2], B[:, 3]], -1)[:, None]; P[..., 2] *= 1 + .25 * (P[..., 2] < 0); P += np.stack([B[:, 0], np.full(len(B), PANE - .003), B[:, 1]], -1)[:, None]; Q = (Q[None] + np.arange(len(B))[:, None, None] * len(cap)).reshape(-1, 4); q = st.mesh('drops', P.reshape(-1, 3), Q, MAT['drop'])
    for k in (o, q): k.visible_shadow = k.visible_diffuse = k.visible_glossy = False
def station(st):
    """What the glass gives back while the train rolls: panels, pillars and lamps of the station."""
    Z, L = EYE[2], []; yellow = tiles('panel', .07, 8., 5.5, .25); [L.append(box(st, 's', (x, -44, 0), (x + 26, -43.5, 30), yellow)) for x in range(-216, 200, 48)]
    for x in range(-213, 200, 24): L.append(box(st, 's', (x - 5.5, -30, Z + 4.35), (x + 5.5, -29.7, Z + 4.55), glow('tubes', (1., .88, .68), 5)))
    for x in range(-210, 200, 48): L.append(box(st, 's', (x - 1.6, -40, 0), (x + 1.6, -37, 30), plain('pillar', (.02, .017, .014), .6)))
    L.append(box(st, 's', (-300, -48, Z + 9.2), (300, -14, Z + 9.6), plain('ceil', (.05, .045, .04), .7)))
    for o in L: o.visible_diffuse = o.visible_transmission = o.visible_shadow = False
    return L

# ---------- light and lens
def light(st):
    """Lamps of car and platform. The two from behind light only hair and wool: through the thin shell of the face they would shine red."""
    wool = bpy.data.collections.new('wool'); [wool.objects.link(o) for o in bpy.data.objects if o.name in ('hair', 'plaits', 'ties', 'tienap', 'coat', 'coatfuzz', 'core', 'yarn', 'fluff')]
    F, link = EYE, st.link
    def area(name, at, size, power, col, to=(0, 0, 0)): l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = col; o = link(bpy.data.objects.new(name, l)); o.location = Vector(F + np.array(at)); o.rotation_euler = (Vector(F + np.array(to)) - o.location).to_track_quat('-Z', 'Y').to_euler(); o.visible_glossy = o.visible_transmission = o.visible_camera = False; return o
    area('key', (-3.6, -7.0, 4.8), (22., 18.), 2600, (1., .96, .90)); bpy.data.lights['key'].specular_factor = .25; area('fill', (8, -12, 1), (9, 9), 560, (1., .97, .93)); area('rim', (4.5, 4.2, 7.0), (6, 4), 1300, (1., .80, .54)); area('rim2', (-5.5, 3.6, 5.), (4, 5), 1100, (1., .60, .28)); area('iaia', (10., -3.0, 7.), (3, 3), 420, (1., .92, .80), (5.4, 2.4, 0)); area('breath', (6.5, 2.0, 3.5), (3, 3), 420, (1., .92, .82), (2.1, -2.33, -1.1)); area('car', (3, 12, 8.8), (30, 6), 2400, (1., .85, .64), (3, 14, -8))
    for n in ('rim', 'rim2'): bpy.data.objects[n].light_linking.receiver_collection = wool
    w = bpy.data.worlds.new('w'); sc = bpy.context.scene; sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.60, .47, .34, 1); b.inputs[1].default_value = .14
def lens(t):
    sc = bpy.context.scene; o = sc.camera; cam = o.data; cam.lens = 62; u = t / 4.2; e = .8 * u + .2 * float(ss(0, 1, u)); shake = np.array([math.sin(t * 9.1) + .6 * math.sin(t * 14.3 + 1), 0, math.sin(t * 11.7 + 2) + .5 * math.sin(t * 17.9)]) * .0045; p = Vector(shake) + Vector((.55 + .30 * e, -10.9 + .55 * e, 11.30 - .10 * e)); at = Vector((.98 - .06 * e, PANE, 11.05 + .07 * e)); o.location = p; o.rotation_euler = ((at - p).to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(math.radians(-1.6), 3, 'Z')).to_euler(); ax = o.rotation_euler.to_matrix() @ Vector((0, 0, -1)); near, far = (Vector(BIKE) - p).dot(ax), (Vector(EYE + lean(t) + [0, -.25, 0]) - p).dot(ax); k = 1 - spring(t, BLOWN - .1, .4, 0) + spring(t, LOOK - .12, .34, 0); q = near + (far - near) * (.40 + .52 * k); cam.dof.use_dof = True; cam.dof.focus_distance = q; cam.dof.aperture_fstop = 4.4 / 10
def stage():
    """Everything that stays from frame to frame; the hand, the sleeve and the water are made anew."""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; girl = G.girl(sc, pose_at, HEAD, iris=.42, white=.66); child = Avatar(sc, PEOPLE + '/child/01.fbx'); st = G.Stage(sc, 'car'); MAT.update(arm=Hand(child, PEOPLE + '/child', np.linalg.norm(girl.eyes[0] - girl.eyes[1]) / np.linalg.norm(child.at['LEye'] - child.at['REye'])), coat=bpy.data.materials['coat'], coatwool=bpy.data.materials['coatwool'], drop=dropmat()); MAT['pane'], MAT['fog'] = panemat(); iaia(sc); car_ = car(st); haze(st); frame(st); passing = car_ + station(st); man(st); light(st); cam = bpy.data.cameras.new('cam'); cam.sensor_width = 36; sc.camera = st.link(bpy.data.objects.new('cam', cam))
    r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'METAL'
    cy.device = 'GPU'; cy.samples = SAMPLES; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_prefilter = 'ACCURATE'; cy.max_bounces = 10; cy.transmission_bounces = 10; cy.transparent_max_bounces = 16; cy.sample_clamp_indirect = 2.5; cy.sample_clamp_direct = 12; cy.caustics_refractive = cy.caustics_reflective = False; cy.seed = 7; sc.cycles_curves.shape = 'RIBBONS'
    r.resolution_x, r.resolution_y = W, H; r.image_settings.file_format = 'PNG'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(opt('ev', .35))
    if '--crop' in A: r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = map(float, opt('crop', '').split(','))
    return sc, girl, passing
def draw(n, sc, girl, passing):
    path = os.path.join(OUT, f'{n:04d}.png')
    if os.path.exists(path): return
    t0 = time.time(); t = (n - 1) / FPS; s = rolled(t); girl.root.location = lean(t); sc.view_layers[0].update(); turn = pose_at(t)['turn'][0]; lift = .16 * pose_at(t)['breath']; girl.snug = lift - SCARF; girl.at(t); now = G.Stage(sc, 'now'); arm(now, t); lens(t)
    if '--bare' not in A: pane(now, t)
    for o in girl.cloth: a = math.radians(-.22 * turn); R = Matrix.Rotation(a, 3, 'Z'); c = Vector(girl.neck); o.rotation_euler = (0, 0, a); o.location = c - R @ c + Vector((0, -.05 * lift, lift - SCARF))
    for o in passing: o.location.x = s
    t1 = time.time(); tmp = os.path.join(OUT, f'.{n:04d}.{os.getpid()}.png'); sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, path); print(f'frame {n}: built {t1 - t0:.1f} s, drawn {time.time() - t1:.1f} s', flush=True)
    for o in list(now.root.children) + [now.root]:
        d = o.data; bpy.data.objects.remove(o)
        if d: bpy.data.batch_remove([d])
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); S = stage()
    for part in opt('frames', '1-252/2,2-252/2').split(','): a, _, step = part.partition('/'); a, _, b = a.partition('-'); [draw(n, *S) for n in range(int(a), int(b or a) + 1, int(step or 1))]
    print('complete', flush=True)
