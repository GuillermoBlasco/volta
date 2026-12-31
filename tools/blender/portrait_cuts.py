"""Clipper lengths, loose lengths and the high folded knot on the portrait scalp chart."""

import numpy as np

from portrait_groom import follicles, rim, scalp, smooth
from portrait_hair import HEAD_AXES, interpolate, unit


def layers(skin, name):
    if name == 'Samurai knot':
        yield 'High sweep', gathered(skin), 15
        yield 'Folded knot', knot(), 16
        yield 'High ponytail', tail(), 12
    elif name in ['Curtains', 'Wavy shag', 'Long waves']:
        yield name, lengths(skin, name), 16
    elif name != 'Bald':
        yield name, short(skin, name), 10
    if name in ['Curtains', 'Wavy shag', 'Long waves', 'Samurai knot']:
        yield name + ' / Tendrils', loose_locks(skin, name), 12


def attachments(skin, roots):
    spread, normal = scalp(skin, roots)
    points = np.array([skin.find_nearest(p)[0][:] for p in spread.reshape(-1, 3)])
    return points.reshape(spread.shape) - .12 * normal, normal


def pack(curves, radius, wet):
    n = curves.shape[2]
    return (curves.reshape(-1, n, 3) @ HEAD_AXES, radius.reshape(-1, n), wet.reshape(-1, n, 3) @ HEAD_AXES)


def short(skin, name):
    """Clip against a continuous fade. For gel, gather the top into irregular, pointed tufts above the fade."""
    rng = np.random.default_rng(855)
    q, roots = follicles(582, 2.28 if name == 'Buzz cut' else 2.85, 10)
    roots += rng.normal(0, 1.22, roots.shape)
    if name == 'Receding':
        x, y = q.T
        keep = (np.hypot(x, np.minimum(0, y) * .81) > 61) & (y < 82)
        q, roots = q[keep], roots[keep]
    pos, normal = attachments(skin, roots)
    x, y = roots.transpose(2, 0, 1)
    r = np.linalg.norm(roots, axis=2)
    margin = rim(roots.reshape(-1, 2)).reshape(x.shape) - r
    crown = smooth((121 - r) / 58) * smooth((y + 90) / 45)
    front = smooth((y + 10) / 74) * smooth((82 - abs(x)) / 38)
    top = np.maximum(crown, front)
    fade = smooth(margin / 38) * smooth((184 - r) / 64)
    taper = smooth((margin + rng.normal(4.5, 1.7, x.shape)) / 11)
    hairline = smooth((y - 24) / 46) * (1 - taper)
    variation = np.sin(.20 * x + .087 * y) + .57 * np.cos(.21 * y - .125 * x)
    outward = unit(roots - [13, -38])
    whorl = outward + np.stack((-outward[:, :, 1], outward[:, :, 0]), axis=-1) * .34
    down = np.dstack((whorl[:, :, 0], whorl[:, :, 1] - .28, -r / 80))
    down = unit(down - (down * normal).sum(axis=2, keepdims=True) * normal)
    sweep = unit(down + .6 * normal)
    length = 1.6 + 8.5 * fade
    samples = 14
    if name == 'Receding':
        edge = np.hypot(x, np.minimum(0, y) * .81) - 91 - 4 * np.sin(.081 * x) - 7 * np.sin(.039 * y)
        taper *= smooth((edge + 20) / 39) * smooth((82 - y) / 33)
        length = (6 + 16 * smooth(margin / 52)) * (.64 + .36 * taper)
        sweep = unit(down + .22 * normal + [0, -.63, -.32])
    elif name == 'Buzz cut':
        length = 2.4 + 3.6 * fade + 3.8 * top
        sweep = unit(down + .42 * normal + [0, .08, -.13])
    elif name == 'Crew fade':
        length += top * (13 + 6 * front + variation * 1.4)
        sweep = unit(sweep + top[:, :, None] * [-.42, .03, 1.4])
    elif name == 'Gel spikes':
        length += 18 * top
    elif name == 'Quiff':
        length += top * (32 + 28 * front)
        samples = 23
    else:
        raise ValueError(name)
    t = np.linspace(0, 1, samples)[None, None, :]
    u = t * rng.uniform(.78, 1.17, (*x.shape, 1))
    direction = unit(sweep + rng.normal(0, .14, pos.shape))
    move = direction[:, :, None] * (length[:, :, None] * u)[:, :, :, None]
    bend = np.sin(u * np.pi) * length[:, :, None] * .10
    move += normal[:, :, None] * bend[:, :, :, None]
    if name == 'Gel spikes':
        centers, _ = follicles(718, 10, 1)
        index = np.linalg.norm(q[:, None] - centers, axis=-1).argmin(axis=1)
        head, axis = scalp(skin, centers)
        pitch = rng.normal([-.20, -.31, 1.15], [.28, .31, .18], axis.shape)
        pitch[:, 0] -= head[:, 0] * .008
        tips = head + unit(axis * .29 + pitch) * rng.uniform(14, 33, (len(head), 1))
        split = rng.normal(0, 1.23, (len(q), 1, 3)) + rng.normal(0, .42, pos.shape)
        spike = (tips[index, None] + split - pos)[:, :, None] * u[:, :, :, None]
        arc = normal[:, :, None] * (np.sin(u * np.pi) * 2.3)[:, :, :, None]
        move += top[:, :, None, None] * (spike + arc - move)
    elif name == 'Quiff':
        amount = smooth((top - .08) / .86)[:, :, None]
        crest = 13 + 19 * front + 1.4 * variation + rng.normal(0, 1.9, x.shape)
        arch = np.sin(2.71 * u) * crest[:, :, None]
        side = u * (24 + 6 * variation + rng.normal(0, 2.4, x.shape))[:, :, None]
        back = -u ** 1.72 * (43 + 22 * front)[:, :, None] + arch * .23
        fall = smooth((57 - y) / 88)[:, :, None] * 30 * u ** 2.5
        roll = np.stack((side - .32 * fall, back + .49 * fall, arch + 10 * u - fall), axis=-1)
        move += amount[:, :, :, None] * (roll - move)
    if name in ['Crew fade', 'Gel spikes', 'Quiff']:
        angle = rng.normal(0, .47, x.shape) + .43 * variation
        bend = np.stack((angle, -np.ones_like(x), .21 + .11 * variation), axis=-1)
        brushed = unit(bend + 1.1 * normal)[:, :, None] * (u * rng.uniform(4, 17, (*x.shape, 1)))[:, :, :, None]
        brushed[:, :, :, 2] += 1.9 * np.sin(np.pi * u)
        move += (brushed - move) * hairline[:, :, None, None]
    fuzz = rng.normal(0, .35, pos.shape)[:, :, None] * np.sin(u * 7)[:, :, :, None]
    move += fuzz
    wet = -move * np.array([.055, .045, .12 if name == 'Gel spikes' else .22])
    wet[:, :, :, 2] -= np.minimum(length, 28)[:, :, None] * .066 * t ** 2
    curves = pos[:, :, None] + move
    radius = rng.uniform(.032, .055, (*x.shape, 1)) * (1 - (.57 if name == 'Buzz cut' else .93) * t ** 3.8)
    radius *= (.18 + .82 * taper[:, :, None])
    return pack(curves, radius, wet)


def lengths(skin, name):
    """Comb around the cranium to the temples, then let separated locks fall freely past the ears."""
    rng = np.random.default_rng(318)
    q, roots = follicles(427, 4.25, 16)
    n, children = roots.shape[:2]
    x, y = q.T[:, :, None]
    start = np.linalg.norm(q, axis=1, keepdims=True) / 96
    part = 3 + .046 * y + 1.5 * np.sin(y * .14)
    bank = np.sign(x - part)
    origin = np.arctan2(bank * x, y)
    origin = np.where(origin < -np.pi / 2, origin + 2 * np.pi, origin)
    fringe = smooth((y - 28) / 54) * smooth((77 - abs(x)) / 38)
    crown = smooth((1.6 - start) / 1.15)
    wave = np.sin(.12 * x - .075 * y) + .56 * np.sin(.14 * y + .12 * x)
    shag = name == 'Wavy shag'
    long = name == 'Long waves'
    if shag:
        fringe = smooth((y - 10) / 55) * smooth((91 - abs(x)) / 41)
    t = np.linspace(0, 1, 16)[None, :]
    target = np.maximum(origin, .60 + .18 * wave + .29 * crown)
    target += .19 * np.sin(origin * 1.5) + rng.normal(0, .055, x.shape)
    if shag:
        target = np.maximum(origin * .94 + .14 * wave + .17 * crown, .19 * fringe)
    if long:
        target = np.maximum(target, .98 + .24 * wave)
    fall = rng.normal(4, 17, x.shape) + 32 * fringe + 15 * crown
    if shag:
        fall = rng.normal(-33, 14, x.shape) + 72 * fringe + 21 * crown + 9 * wave
        fall = np.maximum(fall, 44 - 99 * smooth((target - .32) / .64))
    if long:
        fall = rng.normal(-135, 23, x.shape) + 38 * fringe + 20 * crown
    end = np.maximum(1.56 + (45 - fall) / 96, start + .38)
    arc = start + (end - start) * t
    fraction = smooth(t / (.36 if long else .65))
    angle = origin + (target - origin) * fraction
    angle += (.076 + .05 * shag) * wave * np.sin(t * np.pi * 2)
    heading = np.stack((bank * np.sin(angle), np.cos(angle)), axis=-1)
    chart = heading * (96 * np.minimum(arc, np.maximum(start, 1.59)))[..., None]
    base, normal = scalp(skin, chart)
    free = smooth((arc - 1.23) / .62)
    flow = np.concatenate((heading, np.zeros_like(arc[:, :, None])), axis=-1)
    normal = unit(normal + free[:, :, None] * (flow - normal))
    phase = .07 * x + .08 * y + rng.normal(0, .52, x.shape)
    frequency = 9 + 3.7 * long + 3.5 * shag
    swell = np.sin(phase + frequency * t) + .34 * np.sin(.32 * x - 11 * t)
    crest = (10 + 3.7 * wave + 15 * crown) * rng.uniform(.78, 1.14, x.shape)
    lift = (crest + swell * (2.5 + shag * 2)) * np.sin(2.9 * t)
    lift += free * (5.7 + 4.1 * swell + 2 * shag) * smooth(t * 5)
    lift += smooth((1.17 - arc) / .86) * (15 + 7 * long) * smooth(t * 7)
    if long:
        lift += free * (3 + 8 * np.sin(.045 * y + t * 10)) - 24 * t ** 3
    guides = base + normal * lift[:, :, None]
    guides[:, :, 2] -= 96 * np.maximum(arc - np.maximum(1.59, start), 0)
    guides[:, :, 1] -= (4 + 10 * long) * free * t
    if long:
        guides[:, :, 1] += 36 * t ** 2 * fringe
    return finish(skin, roots, guides, normal, rng, 42 if long else 32)


def finish(skin, roots, guides, normal, rng, samples):
    n, children = roots.shape[:2]
    pos, _ = attachments(skin, roots)
    u = np.linspace(0, 1, samples)[None, None, :]
    fraction = u * rng.uniform(.83, 1.044, (n, children, 1))
    base = interpolate(guides, fraction)
    outward = unit(interpolate(normal, fraction))
    lateral = unit(np.cross(outward, np.gradient(base, axis=2)))
    drift = (pos - guides[:, :1])[:, :, None] * (1 - .93 * u[:, :, :, None])
    fine = rng.random((n, children, 1)) < .035
    phase = rng.uniform(0, 6.28, (n, children, 1)) + u * rng.uniform(5, 17, (n, 1, 1))
    spread = rng.normal(0, 1.9, (n, children, 1)) + (.6 + fine * 2) * np.sin(phase)
    rise = rng.normal(0, 1, (n, children, 1)) + (.57 + fine * 1.62) * np.cos(phase) + 3.5 * fine
    drift += (lateral * spread[:, :, :, None] + outward * rise[:, :, :, None]) * (u * (2 - u))[:, :, :, None]
    wet = -drift * (.69 * smooth(u * 6))[:, :, :, None] - outward * (4.6 * np.sin(u * 2.5))[:, :, :, None]
    wet[:, :, :, 2] -= 6 * u ** 2
    radius = rng.uniform(.028, .054, (n, children, 1)) * (1 - .96 * u ** 3.4) * (1 - .37 * fine)
    return pack(base + drift, radius, wet)


def gathered(skin):
    """Follow the scalp to a high binding point. The knot above it is a separate folded bundle."""
    rng = np.random.default_rng(956)
    q, roots = follicles(375, 3.8, 15)
    t = np.linspace(0, 1, 12)[None, :]
    knot = np.array([4, -48])
    path = q[:, None] + (knot - q)[:, None] * t[:, :, None]
    sway = np.sin(.113 * q[:, :1] - .082 * q[:, 1:])
    path[:, :, 0] += 9 * sway * np.sin(t * np.pi)
    base, normal = scalp(skin, path)
    lift = (9 + 3.5 * sway) * np.sin(t * np.pi) + 16 * t ** 6
    guides = base + normal * lift[:, :, None]
    guides[:, -1] = rng.normal([4, -52, 151], [4, 3, 2], (len(q), 3))
    return finish(skin, roots, guides, normal, rng, 32)


def loose_locks(skin, name):
    """Use explicit guides to frame the face rather than extrapolating scalp flow across the cheeks."""
    rng = np.random.default_rng(413)
    samurai = name == 'Samurai knot'
    long = name == 'Long waves'
    shag = name == 'Wavy shag'
    n = 45 if samurai else 242
    bank = rng.choice([-1, 1], (n, 1))
    roots = rng.normal([43, 74] if samurai else [12, 72], [3, 5], (n, 1, 2))
    roots[:, :, 0] *= bank
    roots += [3, 0]
    roots = roots + rng.normal(0, 1.65, (n, 12, 2))
    points, _ = scalp(skin, roots[:, 0])
    if samurai:
        profile = [(53, 78, 99), (61, 77, 73), (68, 77, 43), (67, 74, 19), (64, 75, -11), (71, 71, -51)]
    elif shag:
        profile = [(14, 94, 117), (22, 107, 101), (17, 114, 85), (17, 114, 71), (25, 112, 62), (29, 109, 53)]
    elif long:
        profile = [(24, 93, 124), (46, 104, 96), (70, 91, 53), (84, 75, 12), (78, 70, -21), (83, 61, -82)]
    else:
        profile = [(18, 97, 122), (29, 110, 97), (42, 114, 75), (59, 102, 57), (71, 84, 49), (82, 62, 33)]
    guides = np.tile(np.array(profile, 'f')[None], (n, 1, 1))
    guides[:, :, 0] *= bank
    guides[:, :, 2] += rng.normal(0, 5 if shag else 9, (n, 1)) * np.linspace(.31, 1.78, len(profile))
    guides[:, :, 0] += rng.normal(0, 11 if shag else 4.7, (n, 1)) + rng.normal(0, 1.8, (n, len(profile)))
    if name == 'Curtains':
        guides[:, :, 0] += bank * rng.uniform(0, 19, (n, 1))
        guides[:, :, 1] -= rng.uniform(0, 16, (n, 1))
    guides[:, :, 1] += rng.normal(0, 3.2, (n, 1))
    guides = np.concatenate((points[:, None], guides), axis=1)
    normal = unit(guides - [0, 0, 50])
    return finish(skin, roots, guides, normal, rng, 28)


def tail():
    rng = np.random.default_rng(519)
    n, children = 620, 12
    guide = [[4, -52, 148], [8, -82, 166], [10, -118, 144], [12, -136, 91],
             [10, -128, 40], [13, -119, -9], [9, -126, -59], [1, -119, -107]]
    center = np.tile(np.array(guide, 'f')[None], (n, 1, 1))
    center[:, :, 0] += rng.normal(0, 1, (n, 1)) * [4, 8, 11, 12, 13, 14, 15, 19]
    center[:, :, 1] += rng.normal(0, 1, (n, 1)) * [3, 7, 9, 10, 11, 13, 16, 18]
    center[:, 1:, 2] += rng.normal(0, 6, (n, 1))
    t = np.linspace(0, 1, 35)[None, None, :]
    curves = interpolate(center, t * rng.uniform(.72, 1.06, (n, children, 1)))
    drift = rng.normal(0, 1.8, (n, children, 1, 3)) + np.sin(rng.uniform(0, 6.28, (n, 1, 1, 3)) + t[:, :, :, None] * 14) * 2.2
    radius = rng.uniform(.028, .053, (n, children, 1)) * (1 - .95 * t ** 3.3)
    wet = -(.7 * drift + [0, 0, 7]) * t[:, :, :, None]
    return pack(curves + drift, radius, wet)


def knot():
    rng = np.random.default_rng(891)
    n, children = 510, 16
    paths = np.array([[4, -52, 143], [5, -53, 154], [4, -38, 173], [1, -25, 182],
                      [1, -39, 188], [4, -68, 182], [4, -78, 168], [5, -60, 154], [7, -47, 150]], 'f')
    t = np.linspace(0, 1, 28)[None, None, :]
    phase = rng.uniform(0, 2 * np.pi, (n, 1))
    size = rng.uniform(.33, 1.1, (n, 1))
    center = np.tile(paths[None], (n, 1, 1))
    center[:, :, 2] -= 4
    center[:, :, 0] += size * np.sin(phase) * [9, 10, 22, 23, 24, 21, 21, 14, 11]
    center[:, :, 1] += size * np.cos(phase) * [7, 6, 12, 14, 5, -7, -13, -5, 4]
    center[:, :, 2] += size * np.cos(phase) * [0, 0, 6, 11, 12, 9, 3, -6, -7]
    curves = interpolate(center, t * rng.uniform(.90, 1.03, (n, children, 1)))
    drift = rng.normal(0, 1.5, (n, children, 1, 3)) + .7 * np.sin(phase[:, :, None, None] + 8 * t[:, :, :, None])
    radius = rng.uniform(.030, .055, (n, children, 1)) * (1 - .92 * t ** 5)
    return pack(curves + drift, radius, -drift * (.61 * t)[:, :, :, None])
