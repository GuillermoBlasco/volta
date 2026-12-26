"""Packs a dumped Rocketbox head for the game: rounded once (Loop), only the movements that are used, three webp pictures.
uv run --with numpy,scipy,pillow tools/people/rocketbox/pack.py dump.npz textures/f005 public/data/people/heads/female-05"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix

KEYS = ['BrowDownLeft', 'BrowDownRight', 'BrowInnerUp', 'BrowOuterUpLeft', 'BrowOuterUpRight', 'CheekSquintLeft', 'CheekSquintRight', 'EyeBlinkLeft', 'EyeBlinkRight', 'EyeSquintLeft', 'EyeSquintRight', 'EyeWideLeft', 'EyeWideRight', 'JawOpen', 'MouthClose', 'MouthDimpleLeft', 'MouthDimpleRight', 'MouthFrownLeft', 'MouthFrownRight', 'MouthFunnel', 'MouthPressLeft', 'MouthPressRight', 'MouthPucker', 'MouthRollLower', 'MouthRollUpper', 'MouthShrugLower', 'MouthSmileLeft', 'MouthSmileRight', 'MouthStretchLeft', 'MouthStretchRight', 'MouthUpperUpLeft', 'MouthUpperUpRight']


def loop(tri, n):
    """One round of Loop's rule: the weights of the new points on the old ones, and the new triangles."""
    edges, first, faces_of = {}, {}, {}
    for t, f in enumerate(tri):
        for i in range(3):
            a, b, c = f[i], f[(i + 1) % 3], f[(i + 2) % 3]
            k = (min(a, b), max(a, b))
            edges.setdefault(k, n + len(edges))
            first.setdefault(k, []).append(c)
    rows, cols, vals = [], [], []

    def add(r, c, v):
        rows.append(r), cols.append(c), vals.append(v)

    near, rim = [set() for _ in range(n)], [[] for _ in range(n)]
    for (a, b), e in edges.items():
        near[a].add(b), near[b].add(a)
        over = first[a, b]
        if len(over) == 2:
            for v, w in ((a, .375), (b, .375), (over[0], .125), (over[1], .125)):
                add(e, v, w)
        else:
            rim[a].append(b), rim[b].append(a)
            add(e, a, .5), add(e, b, .5)
    for v in range(n):
        if len(rim[v]) == 2:
            add(v, v, .75), add(v, rim[v][0], .125), add(v, rim[v][1], .125)
        elif rim[v] or not near[v]:
            add(v, v, 1)
        else:
            k = len(near[v])
            beta = 3 / 16 if k == 3 else 3 / (8 * k)
            add(v, v, 1 - k * beta)
            for w in near[v]:
                add(v, w, beta)
    out = []
    for a, b, c in tri:
        ab, bc, ca = (edges[min(p, q), max(p, q)] for p, q in ((a, b), (b, c), (c, a)))
        out += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
    size = n + len(edges)
    return coo_matrix((vals, (rows, cols)), (size, n)).tocsr(), np.array(out)


def round_off(tri, uv, fields, times=1):
    """tri: corners as points, uv: [triangle, corner, 2], fields: arrays by point. A picture's place is only halved, not rounded."""
    for _ in range(times):
        s, new = loop(tri.tolist(), len(fields[0]))
        a, b, c = uv[:, 0], uv[:, 1], uv[:, 2]
        ab, bc, ca = (a + b) / 2, (b + c) / 2, (c + a) / 2
        uv = np.stack([np.stack(q, 1) for q in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))], 1).reshape(-1, 3, 2)
        tri, fields = new, [s @ f for f in fields]
    return tri, uv, fields


def normals(p, tri):
    n = np.zeros_like(p)
    c = np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]])
    for i in range(3):
        np.add.at(n, tri[:, i], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def compact(tri, fields):
    used, back = np.unique(tri, return_inverse=True)
    return back.reshape(-1, 3), [f[used] for f in fields]


def islands(tri, n):
    parent = list(range(n))

    def root(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    for a, b, c in tri.tolist():
        parent[root(b)] = root(a)
        parent[root(c)] = root(a)
    return np.array([root(t[0]) for t in tri.tolist()])


def part(d, tri, uv, times, middle):
    moves = [d['key_' + k] for k in KEYS]
    tri, fields = compact(tri, [d['rest'] - middle, d['weights'], *moves])
    tri, uv, fields = round_off(tri, uv, fields, times)
    return tri, uv, fields[0], fields[1], fields[2:]


def store(blob, name, tri, uv, p, weights, moves):
    """Points split where the picture is cut; moves only where something moves."""
    corner = np.concatenate([tri.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 65535)], 1).astype(np.int64)
    points, index = np.unique(corner, axis=0, return_inverse=True)
    at, n0 = points[:, 0], normals(p, tri)
    lo, span = p.min(0), float((p.max(0) - p.min(0)).max())
    info = {'n': len(points), 'ni': tri.size, 'lo': lo.round(6).tolist(), 'span': span, 'moves': []}
    blob(name + '.p', np.round((p[at] - lo) / span * 65535).astype(np.uint16))
    blob(name + '.nm', np.round(n0[at] * 127).astype(np.int8))
    blob(name + '.uv', np.clip(points[:, 1:], 0, 65535).astype(np.uint16))
    blob(name + '.w', np.round(weights[at] * 255).astype(np.uint8))
    blob(name + '.i', index.reshape(-1).astype(np.uint16 if len(points) < 65536 else np.uint32))
    for k, m in zip(KEYS, moves):
        far = np.linalg.norm(m, axis=1)
        turn = normals(p + m, tri) - n0
        on = np.flatnonzero((far[at] > 6e-5) | (np.linalg.norm(turn[at], axis=1) > .03))
        size = max(float(np.abs(m).max()), 1e-6)
        info['moves'].append([len(on), size])
        blob(f'{name}.{k}.i', on.astype(np.uint16))
        blob(f'{name}.{k}.d', np.round(m[at[on]] / size * 32767).astype(np.int16))
        blob(f'{name}.{k}.n', np.round(np.clip(turn[at[on]], -2, 2) * 63).astype(np.int8))
    return info


def main():
    dump, textures, target = sys.argv[1:4]
    size = int(sys.argv[4]) if len(sys.argv) > 4 else 2048
    d = dict(np.load(dump))
    eyes = np.stack([d['bone_LEye'], d['bone_REye']])
    middle = eyes.mean(0)
    uv = d['uv'].copy()
    uv[..., 1] = 1 - uv[..., 1]
    parts, buffers, table, length = {}, [], {}, 0

    def blob(name, a):
        nonlocal length
        table[name] = [length, a.size]
        raw = a.tobytes()
        raw += b'\0' * (-len(raw) % 4)
        buffers.append(raw)
        length += len(raw)

    head = d['part'] == 1
    tri, tuv = d['tri'][head], uv[head]
    own = islands(tri, len(d['rest']))
    names, count = np.unique(own, return_counts=True)
    balls = [k for k, c in zip(names, count) if np.ptp(d['rest'][np.unique(tri[own == k])], 0).max() < .05]
    radius = [float(np.linalg.norm(d['rest'][np.unique(tri[own == k])] - eyes[np.argmin(np.linalg.norm(eyes - d['rest'][np.unique(tri[own == k])].mean(0), axis=1))], axis=1).max()) for k in balls]
    keep = ~np.isin(own, balls)
    tri, tuv = tri[keep], tuv[keep]
    q = d['rest'][tri] - middle
    keep = ~((q[..., 1] < -.225).all(1))
    parts['skin'] = store(blob, 'skin', *part(d, tri[keep], tuv[keep], 1, middle))
    cards = d['part'] == 2
    tri, tuv = d['tri'][cards], uv[cards]
    seen, once = set(), []
    for t in tri:  # every card is there twice, back to back
        k = tuple(sorted(map(tuple, np.round(d['rest'][t], 5))))
        once.append(k not in seen)
        seen.add(k)
    tri, tuv = tri[once], tuv[once]
    middle_of = d['rest'][tri].mean(1) - middle
    own = islands(tri, len(d['rest']))
    lash = np.zeros(len(tri), bool)
    for k in np.unique(own):
        g = own == k
        e = np.ptp((d['rest'][tri[g]]).reshape(-1, 3), 0)
        lash[g] = e.max() < .045 and abs(middle_of[g][:, 1].mean()) < .02 and middle_of[g][:, 2].mean() < 0
    print('cards', len(tri), 'of them lashes', int(lash.sum()))
    parts['hair'] = store(blob, 'hair', *part(d, tri[~lash], tuv[~lash], 2, middle))
    if lash.any():
        parts['lash'] = store(blob, 'lash', *part(d, tri[lash], tuv[lash], 2, middle))
    meta = {'keys': KEYS, 'eyes': (eyes - middle).round(6).tolist(), 'ball': radius, 'neck': (d['bone_Neck'] - middle).round(5).tolist(), 'parts': parts, 'table': table}
    text = json.dumps(meta, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    Path(target).parent.mkdir(parents=True, exist_ok=True)
    Path(target + '.bin').write_bytes(struct.pack('<I', len(text)) + text + b''.join(buffers))

    def picture(kind):
        return Image.open(f'{textures}_{kind}.tga')

    colour = np.asarray(picture('head_color').convert('RGB').resize((size // 2, size // 2), Image.BOX), float) / 255
    painted = np.clip((.24 - colour.max(2)) / .10, 0, 1)  # hair painted on the skull: it must not shine like skin
    painted[size * 3 // 10:, :size // 6] = 0  # but teeth and eyes may
    picture('head_color').convert('RGB').resize((size, size), Image.LANCZOS).save(target + '-colour.webp', quality=90, method=6)
    n = np.asarray(picture('head_normal').convert('RGB'), float) / 127.5 - 1
    shine = np.asarray(picture('head_specular').convert('L'), float) / 255
    n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-6)
    relief = np.stack([n[..., 0] / 2.6 + .50196, n[..., 1] / 2.6 + .50196, np.clip(.60 - 1.1 * shine, .30, .62)], 2)
    relief = np.asarray(Image.fromarray(np.uint8(np.clip(relief * 255 + .5, 0, 255))).resize((size // 2, size // 2), Image.BOX), float) / 255
    relief[..., 2] = relief[..., 2] * (1 - painted) + painted
    relief = np.concatenate([relief, (1 - .92 * painted)[..., None]], 2)
    Image.fromarray(np.uint8(relief * 255 + .5), 'RGBA').save(target + '-relief.webp', quality=92, method=6, exact=True)
    hair = np.asarray(picture('opacity_color').convert('RGBA'), float)
    a = hair[..., 3:] / 255
    small, weight = hair[..., :3] * a, a.copy()  # colour bleeds over the edge, so that no dark rim shows
    fill = (small.reshape(-1, 3).sum(0) / weight.sum())[None, None]
    for step in (1, 2, 4, 8, 16):
        for axis in (0, 1):
            for s in (-step, step):
                grown = np.roll(small, s, axis), np.roll(weight, s, axis)
                small, weight = small + grown[0] * .5 * (weight < .5), weight + grown[1] * .5 * (weight < .5)
    rgb = np.where(weight > .01, small / np.maximum(weight, .01), fill)
    Image.fromarray(np.uint8(np.clip(np.concatenate([rgb, hair[..., 3:]], 2), 0, 255)), 'RGBA').save(target + '-hair.webp', quality=88, method=6, exact=True)
    files = {f.name: f.stat().st_size // 1000 for f in Path(target).parent.glob(Path(target).name + '*')}
    print(target, 'kB', files, {k: (v['n'], v['ni'] // 3) for k, v in parts.items()}, 'ball', [round(r, 4) for r in radius])


main()
