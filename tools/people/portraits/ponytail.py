import bpy
from mathutils.bvhtree import BVHTree
import numpy as np

from coiffure import _chestnut, _cubic
from fibres import smooth, unit, world


_CROWN = [
    [(0,389,90), (0,402,60), (0,410,26), (0,410,-3), (0,404,-28), (0,390,-49), (0,371,-65)],
    [(15,391,83), (17,401,56), (18,408,23), (17,407,-7), (15,401,-32), (11,389,-49), (7,370,-65)],
    [(32,387,75), (35,396,47), (36,401,17), (35,401,-11), (30,395,-34), (22,382,-53), (15,368,-65)],
    [(44,382,71), (48,388,45), (50,392,13), (49,391,-14), (43,387,-35), (32,378,-53), (22,364,-65)],
    [(52,368,76), (56,379,50), (59,384,18), (58,384,-10), (52,379,-34), (42,371,-51), (28,358,-66)],
    [(60,354,73), (66,364,48), (68,370,16), (66,372,-12), (59,370,-37), (47,362,-53), (32,351,-67)],
    [(66,340,72), (71,351,42), (73,357,15), (72,359,-12), (64,358,-36), (51,352,-53), (34,345,-68)],
    [(71,329,57), (75,336,34), (76,342,10), (75,345,-12), (67,346,-34), (53,343,-53), (35,339,-68)],
    [(73,317,46), (76,324,26), (77,329,5), (74,334,-16), (67,335,-36), (53,335,-54), (35,334,-68)],
    [(74,300,39), (76,311,23), (77,318,4), (74,322,-16), (67,326,-36), (52,329,-54), (34,329,-68)],
    [(74,289,32), (76,304,23), (77,312,6), (74,315,-14), (67,318,-34), (52,322,-53), (33,325,-68)],
    [(75,292,26), (76,303,18), (77,309,4), (74,311,-14), (66,314,-34), (51,319,-53), (32,322,-68)],
]
_NAPE = [
    [(75,308,0), (74,310,-10), (71,312,-22), (65,314,-36), (56,317,-49), (45,319,-60), (32,322,-68)],
    [(70,293,-6), (69,297,-18), (65,301,-30), (60,305,-41), (52,309,-52), (42,313,-61), (30,317,-68)],
    [(65,273,-5), (64,280,-21), (60,286,-33), (55,293,-45), (48,300,-54), (38,306,-62), (27,313,-69)],
    [(57,250,-4), (55,262,-24), (52,273,-37), (47,283,-49), (41,292,-58), (32,300,-65), (22,309,-70)],
    [(44,231,-12), (43,246,-27), (41,259,-39), (37,272,-50), (32,284,-59), (25,296,-66), (16,306,-71)],
    [(25,218,-22), (26,235,-30), (25,251,-41), (23,266,-52), (19,280,-60), (14,293,-67), (9,304,-72)],
    [(0,222,-32), (0,237,-37), (0,252,-44), (0,266,-54), (0,279,-63), (0,292,-69), (0,303,-73)],
]


def _grow(name, paths, radius, melanin, roughness):
    count, steps = paths.shape[:2]
    curves = bpy.data.hair_curves.new(name)
    curves.add_curves([steps] * count)
    curves.position_data.foreach_set('vector', world(paths * .001).astype('f').ravel())
    sizes = curves.attributes.new('radius', 'FLOAT', 'POINT')
    sizes.data.foreach_set('value', (radius * .000955).astype('f').ravel())
    material = _chestnut(melanin)
    shader = material.node_tree.nodes['Principled Hair BSDF'].inputs
    shader['Roughness'].default_value = roughness
    shader['Melanin Redness'].default_value = .14
    shader['Random Roughness'].default_value = .25
    shader['IOR'].default_value = 1.42
    curves.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new(name, curves))


def _surface(skin, points):
    hits = [skin.find_nearest(p) for p in points.reshape(-1, 3)]
    return (np.array([hit[i] for hit in hits]).reshape(points.shape) for i in (0, 1))


def _sweep(skin, guides, side, density, flyaways, rng):
    crown = guides is _CROWN
    count = 510 if crown else 286
    children = max(1, round(23 * density))
    n = count * children
    across = (np.arange(count) + .5) * (len(guides) - 1) / count
    locks = _cubic(np.array(guides, float).swapaxes(0, 1), across[None]).swapaxes(0, 1)
    locks *= [side, 1, 1]
    scalp, normal = _surface(skin, _cubic(locks, np.linspace(0, 6, 31)[None]))
    for _ in range(3):
        normal[:, 1:-1] = .25 * (normal[:, :-2] + 2 * normal[:, 1:-1] + normal[:, 2:])
        scalp[:, 1:-1] = .25 * (scalp[:, :-2] + 2 * scalp[:, 1:-1] + scalp[:, 2:])
    normal = unit(normal)
    t = np.linspace(0, 1, 31)[None, :, None]
    crest = 1 - smooth(2, 7, across[:, None, None]) if crown else 0
    phase = across[:, None, None] * side
    fullness = 4.8 + 5.4 * crest + .79 * np.sin(5.3 * phase + 3 * t) + .53 * np.cos(16 * phase - 3 * t)
    fullness += rng.normal(0, .5, (count, 1, 1)) + .38 * np.sin(31 * phase + 6 * t)
    sideways = unit(np.cross(normal, np.gradient(scalp, axis=1)))
    comb = 1.6 * np.sin(3.2 * phase + t * 5) + rng.normal(0, .65, (count, 1, 1)) - 3.2 * crest
    scalp += sideways * comb * np.sin(np.pi * t)
    depth = rng.uniform(.14, 1, (n, 1, 1))
    stray = (rng.random((n, 1, 1)) < .014 * flyaways) * rng.uniform(1, 6, (n, 1, 1))
    drift = rng.uniform(0, 2*np.pi, (n, 1, 1)) + t * rng.uniform(5, 16, (n, 1, 1))
    offset = rng.normal(0, .58, (n, 1, 1)) + (.69 + .48 * stray) * np.cos(drift)
    path = (scalp + normal * fullness * .13).repeat(children, axis=0)
    path += sideways.repeat(children, axis=0) * offset
    height = fullness.repeat(children, axis=0) * depth + (.45 + stray) * np.sin(drift) * np.sin(np.pi * t)
    path += normal.repeat(children, axis=0) * (height + stray * .82)
    path += rng.normal(size=path.shape) * (.075 + .025 * stray)
    ring = unit(scalp[:, -1] * [1, 1, 0] - [0, 337, 0]).repeat(children, axis=0)
    tie = np.array([0, 337, -100]) + ring * (6 + depth[:, 0] * 9) + rng.normal(0, .83, (n, 3))
    pull = np.linspace(0, 1, 8)[None, 1:, None]
    bridge = path[:, -1:] * (1 - pull) + tie[:, None] * pull
    bridge += np.sin(pull * np.pi) * (rng.normal(size=(n, 1, 3)) * .7 + [0, 0, 1.5])
    path = np.concatenate((path, bridge), axis=1)
    for _ in range(10):
        path[:, 24:-1] = .25 * (path[:, 23:-2] + 2 * path[:, 24:-1] + path[:, 25:])
    spacing = np.linalg.norm(scalp[:, 1] - scalp[:, 0], axis=1).repeat(children)[:, None]
    shift = rng.normal(.85, 2.22, (n, 1)) + rng.exponential(6.6, (n, 1)) + 6.5 * (1 - depth[:, 0])
    shift += (1.25 * np.sin(6.7 * phase[:, 0]) + rng.normal(0, 1.05, (count, 1))).repeat(children, axis=0)
    u = np.clip(shift / spacing, 0, 12)
    t = np.linspace(0, 1, 42)[None]
    path = _cubic(path, u + (37 - u) * t)
    start = path[:, 0] + unit(path[:, 1] - path[:, 0]) * np.minimum(shift, 0)
    roots, normals = _surface(skin, start)
    correction = roots - .35 * normals - path[:, 0]
    path += correction[:, None] * (1 - smooth(-.015, .147, t[..., None]))
    width = rng.uniform(.033, .052, (n, 1)) / (1 + .08 * stray[:, 0])
    radii = width * (1 - .63 * (1 - t)**24 - .68 * t**25)
    return path, radii


def _hairline(skin, guides, side, density, rng):
    n = max(1, round((2020 if guides is _CROWN else 800) * density))
    across = rng.uniform(0, len(guides) - 1, (1, n))
    locks = _cubic(np.array(guides, float).swapaxes(0, 1), across).swapaxes(0, 1)
    locks *= [side, 1, 1]
    direction = unit(locks[:, 1] - locks[:, 0])
    offset = rng.normal(.25, 2.15, (n, 1)) + 1.5 * np.sin(across.T * 5.7 + side * .65)
    roots, normal = _surface(skin, locks[:, 0] + offset * direction)
    along = unit(np.cross(normal, direction))
    t = np.linspace(0, 1, 10)[None, :, None]
    sweep = direction[:, None] * rng.uniform(6, 25, (n, 1, 1))
    curve = along[:, None] * rng.normal(0, 2.8, (n, 1, 1))
    hair, _ = _surface(skin, roots[:, None] + t * sweep + np.sin(t * 4.65) * curve * .5)
    rise = rng.uniform(.5, 2.7, (n, 1, 1)) * (np.sin(t * 2.45) + .36 * t) - .22
    hair += rise * normal[:, None] + rng.normal(0, .05, hair.shape)
    width = rng.uniform(.014, .03, (n, 1)) * (1 - .95 * t[..., 0]**1.5)
    return hair, width


def _wrap(density, rng):
    n = max(1, round(670 * density))
    t = np.linspace(0, 1, 36)[None]
    a = rng.uniform(0, 2*np.pi, (n, 1)) + t * 2.35 * np.pi
    r = rng.uniform(15, 17.3, (n, 1)) + .16 * np.cos(5 * a) - 4 * (2 * t - 1)**8
    z = rng.uniform(-102, -94, (n, 1)) + 1.5 * np.cos(a) + rng.normal(0, 1, (n, 1)) * t
    return np.stack((r * np.cos(a), 337 + r * np.sin(a), z), axis=-1), .045 * (1 - .88 * (2 * t - 1)**8).repeat(n, axis=0)


def _tail(density, flyaways, rng):
    count = 460
    children = max(1, round(34 * density))
    n = children * count
    angle = rng.uniform(0, 2*np.pi, (count, 1))
    disk = np.column_stack((np.cos(angle), np.sin(angle))) * np.sqrt(rng.random((count, 1)))
    centres = np.array([(0,337,-94), (0,338,-108), (0,327,-124), (2,296,-131), (4,257,-128),
                        (9,212,-122), (17,169,-126), (18,126,-139), (10,80,-145), (4,34,-145),
                        (9,-9,-151), (15,-48,-154)], float)
    span = np.array([14, 16, 23, 29, 36, 42, 47, 47, 46, 42, 37, 34])
    tilt = np.array([0, 12, 58, 84, 95, 92, 83, 80, 78, 89, 84, 76]) * np.pi / 180
    axis = np.stack((np.zeros_like(tilt), np.cos(tilt), -np.sin(tilt)), axis=-1)
    station = np.arange(len(centres))
    release = smooth(0, 4, station)[None, :, None]
    fan = span * (1 - .35 * release[0, :, 0])
    locks = centres + disk[:, 0, None, None] * span[:, None] * [1, 0, 0] + disk[:, 1, None, None] * axis * fan[:, None]
    wave = angle + station * rng.uniform(.9, 1.45, (count, 1))
    locks += np.stack((np.sin(wave), .3 * np.sin(wave), np.cos(wave)), axis=-1) * 7 * release
    locks += rng.normal(size=locks.shape) * [3.4, 2, 3.2] * release
    locks += rng.normal(size=(count, 1, 3)) * [8, 6, 5] * release**2
    stray = (rng.random((n, 1, 1)) < .016 * flyaways) * rng.uniform(2, 9, (n, 1, 1))
    paths = locks.repeat(children, axis=0)
    paths += rng.normal(size=(n, 1, 3)) * (.88 + (.77 + stray) * release)
    paths += rng.normal(size=paths.shape) * (.27 + (1.23 + .62 * stray) * release)
    length = rng.triangular(7.5, 9.7, 11, (count, 1)).repeat(children, axis=0) + rng.normal(0, .27, (n, 1))
    t = np.linspace(0, 1, 53)[None]
    path = _cubic(paths, np.minimum(length, 11) * t)
    wave = rng.uniform(0, 6.28, (n, 1, 3)) + t[..., None] * rng.uniform(16, 41, (n, 1, 1))
    path += (.43 + .24 * stray) * np.sin(wave) + rng.normal(0, .095, path.shape)
    return path, rng.uniform(.033, .052, (n, 1)) * (1 - .96 * t**5) / (1 + .05 * stray[:, 0])


def scalp(vertices, triangles, options):
    """Grow a tied ponytail in the active collection on a fitted GNM v4 head in metres.

    Set density to zero to skip it. The seed, melanin and flyaways options control
    strand variation, dark pigment and the frequency of loose hairs.
    """
    density = options.get('density', 1.)
    if density <= 0:
        return
    rng = np.random.default_rng(options.get('seed', 2019))
    melanin = options.get('melanin', .875)
    flyaways = options.get('flyaways', 1.)
    skin = BVHTree.FromPolygons(vertices * 1000, triangles, all_triangles=True)
    for guides, name in ((_CROWN, 'Gathered crown'), (_NAPE, 'Nape')):
        halves = [_sweep(skin, guides, side, density, flyaways, rng) for side in (-1, 1)]
        _grow(name, *(np.concatenate(pair) for pair in zip(*halves)), melanin, .275)
    fine = [_hairline(skin, guides, side, density, rng) for guides in (_CROWN, _NAPE) for side in (-1, 1)]
    _grow('Hairline', *(np.concatenate(part) for part in zip(*fine)), melanin * .79, .39)
    _grow('Hair wrap', *_wrap(density, rng), melanin, .32)
    _grow('Ponytail', *_tail(density, flyaways, rng), melanin * .825, .315)
