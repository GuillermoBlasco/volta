"""Facial follicles on the evaluated Dermis surface. All lengths are in millimetres."""

import numpy as np

from portrait_groom import smooth
from portrait_hair import HEAD_AXES, unit


def follicles(mesh):
    """Distribute by triangle area, not UV area. Store the closest corner for the existing Follow surface modifier."""
    rng = np.random.default_rng(451)
    rest = np.empty((len(mesh.vertices), 3), 'f')
    mesh.attributes['Anchor'].data.foreach_get('vector', rest.ravel())
    rest = rest @ HEAD_AXES * 1000
    uv = np.empty((len(mesh.loops), 2), 'f')
    mesh.uv_layers['Dermis'].data.foreach_get('uv', uv.ravel())
    uv = uv * [4608, -4608] + [-2304, 4608]
    triangles = mesh.loop_triangles
    corners = np.empty((len(triangles), 3), 'i')
    triangles.foreach_get('loops', corners.ravel())
    slots = np.empty(len(triangles), 'i')
    triangles.foreach_get('material_index', slots)
    x, y = uv[corners].mean(axis=1).T
    corners = corners[(slots == 0) & (abs(x) < 1210) & (y > 1610) & (y < 3280)]
    indices = np.empty(len(mesh.loops), 'i')
    mesh.loops.foreach_get('vertex_index', indices)
    triangles = indices[corners]
    a, b, c = rest[triangles].transpose(1, 0, 2)
    normal = np.cross(c - a, b - a)
    area = np.linalg.norm(normal, axis=1) * .5
    ids = rng.choice(len(area), round(area.sum() * 2.45), p=area / area.sum())
    weights = rng.dirichlet(np.ones(3), len(ids))[:, :, None]
    pts = rest[triangles[ids]]
    pos = (pts * weights).sum(axis=1)
    anchor = np.linalg.norm(pts - pos[:, None], axis=-1).argmin(axis=1)
    binding = triangles[ids, anchor]
    u, v = (uv[corners[ids]] * weights).sum(axis=1).T
    return pos, unit(normal[ids]), binding, u, v, rng.random(len(ids))


def growth(u, v, style):
    """Separate the lip, connectors, soul patch, chin, cheeks and neck. Keep hair off the lip vermilion."""
    x = abs(u)
    lip = np.interp(x, [0, 60, 130, 205, 244, 310], [2341, 2336, 2345, 2369, 2406, 2438])
    start = 2254 + 56 * (x / 312) ** 2 + 6 * np.sin(.081 * u)
    moustache = smooth((v - start) / 28) * smooth((lip + 3 - v) / 17) * smooth((347 - x) / 67)
    moustache *= .76 + .24 * smooth(x / 32)
    soul = smooth((v - 2498) / 30) * smooth((140 - x - .26 * (v - 2500)) / 65) * smooth((2690 - v) / 78)
    chin = smooth((v - 2553 - .21 * x) / 140) * smooth((3230 - v - .11 * x) / 148)
    link = smooth((x - 217) / 44) * smooth((396 - x) / 87) * smooth((v - 2315) / 66) * smooth((2740 - v) / 120)
    if style == 'Chevron':
        return moustache, moustache > 0
    if style == 'Van Dyke':
        jaw = chin * smooth((285 - x - .16 * (v - 2600)) / 100)
    elif style == 'Goatee':
        jaw = np.maximum(chin * smooth((404 - x) / 101), link * .7)
    else:
        box = style == 'Short box'
        cheek = np.interp(x, [240, 382, 600, 805, 935, 1030, 1130], [2480, 2410, 2260, 2095, 1855, 1675, 1650])
        cheek += 9 * np.sin(.036 * u) + (84 if box else 0)
        sides = smooth((v - cheek) / (52 if box else 128)) * smooth((x - 280) / 118)
        neckline = 3170 - .28 * x - (100 if box else 0)
        jaw = np.maximum.reduce([chin * smooth((615 - x) / 218), .84 * link, sides * .92])
        jaw *= smooth((neckline - v) / 85) * smooth((1140 - x) / 96)
    return np.maximum.reduce([moustache, jaw * .59, soul * .72]), (moustache > jaw * .59)


def strands(roots, style):
    pos, normal, binding, u, v, sample = roots
    density, lip = growth(u, v, style)
    mottling = np.sin(u * .054 + v * .032) + np.cos(u * .026 - v * .064)
    keep = sample < density * (.92 + .10 * mottling)
    pos, normal, binding, u, v, lip = [a[keep] for a in (pos, normal, binding, u, v, lip)]
    rng = np.random.default_rng(15)
    n = len(pos)
    side = np.sign(u)
    x = abs(u)
    chin = smooth((860 - x) / 720) * smooth((v - 2490) / 320)
    wave = np.sin(u * .067 + v * .033) + .57 * np.sin(u * .117 - v * .047)
    sweep = np.where(lip, (.22 + .62 * smooth(x / 250)) * smooth(x / 100), -.18 - .14 * chin)
    downward = np.where(lip, -.85, -1.)
    direction = np.stack((side * sweep, np.where(lip, -.14, .23), downward), axis=-1)
    direction += rng.normal(0, .17, pos.shape)
    direction[:, 0] += .13 * wave
    tangent = unit(direction - normal * (direction * normal).sum(axis=1, keepdims=True))
    across = unit(np.cross(tangent, normal))
    length = {'Stubble': 2.65, 'Chevron': 18, 'Goatee': 14, 'Van Dyke': 21, 'Short box': 11, 'Full beard': 29}[style]
    span = length * np.where(lip, .70, .69 + .68 * chin)
    if style == 'Full beard':
        span *= np.where(lip, .68, 1 + .07 * chin)
    if style == 'Van Dyke':
        span *= np.where(lip, .83 + .4 * smooth(x / 220), .72 + .65 * chin)
    span *= rng.uniform(.72, 1.15, n) * (1 + .092 * wave)
    span *= 1 - .41 * smooth((v - 2910) / 270)
    t = np.linspace(0, 1, 6)[None, :]
    travel = span[:, None] * t
    lift = rng.uniform(.41, .92, n)[:, None] - t * .38
    comb = tangent[:, None] + normal[:, None] * lift[:, :, None]
    comb[:, :, 2] -= .54 * t * (~lip)[:, None] + .69 * smooth((v - 2820) / 200)[:, None]
    if style == 'Van Dyke':
        comb[:, :, 2] += 1.28 * t ** 2 * (lip * smooth((x - 130) / 95))[:, None]
    curl = rng.uniform(0, 6.28, (n, 1)) + t * rng.uniform(3.2, 8.6, (n, 1))
    comb += across[:, None] * (.14 * np.sin(curl))[:, :, None]
    comb += normal[:, None] * (.075 * np.cos(curl))[:, :, None]
    points = pos[:, None] - .07 * normal[:, None] + unit(comb) * travel[:, :, None]
    radius = rng.uniform(.032, .068, (n, 1)) * (1 - (.6 if style == 'Stubble' else .94) * t ** 2.8)
    return points @ HEAD_AXES, radius, binding
