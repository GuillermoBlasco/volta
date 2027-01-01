import bpy
from mathutils.bvhtree import BVHTree
import numpy as np

from coiffure import _chestnut, _cubic
from fibres import smooth, unit, world
from ponytail import _hairline, _surface


_FAN = [
    [(0,405,-14), (0,400,-28), (0,389,-48), (0,374,-63), (0,356,-74), (0,340,-80), (0,318,-83)],
    [(0,408,16), (12,405,-5), (19,396,-28), (21,382,-49), (19,361,-67), (15,340,-78), (9,318,-83)],
    [(0,406,42), (22,401,21), (33,392,-4), (37,380,-29), (34,362,-53), (28,341,-71), (17,317,-81)],
    [(0,399,71), (25,396,58), (44,387,34), (51,379,2), (50,361,-33), (40,340,-61), (23,314,-79)],
    [(0,389,93), (27,386,83), (47,378,63), (62,365,31), (65,351,-7), (53,335,-49), (27,311,-77)],
    [(0,382,104), (23,380,98), (45,366,91), (62,354,65), (71,340,19), (67,326,-39), (31,308,-76)],
    [(23,379,102), (37,375,93), (55,359,82), (67,344,52), (74,331,10), (67,320,-38), (33,306,-75)],
    [(42,368,93), (53,359,85), (63,348,69), (71,334,39), (75,324,4), (66,315,-40), (34,304,-74)],
    [(54,355,85), (61,346,75), (68,336,56), (73,326,29), (75,318,-3), (65,311,-42), (34,302,-73)],
    [(60,337,82), (66,333,69), (71,324,48), (74,316,23), (75,313,-8), (63,307,-44), (33,300,-72)],
    [(68,316,61), (71,316,50), (74,313,32), (75,309,12), (74,308,-11), (63,303,-45), (33,298,-73)],
    [(72,302,47), (74,307,35), (75,307,20), (75,305,5), (73,304,-15), (62,300,-46), (32,296,-73)],
    [(73,290,32), (74,298,28), (75,303,17), (75,302,3), (73,301,-17), (61,297,-46), (32,294,-72)],
]

_SWEEPS = [
    (1370, .68, [(9,381,103,5), (24,387,103,7), (47,375,94,10), (66,359,77,11), (80,342,41,10), (84,335,3,10), (76,338,-33,9), (57,333,-72,8), (28,314,-96,6), (0,302,-107,5)]),
    (1060, 1.09, [(8,395,79,6), (31,401,75,11), (55,392,53,13), (70,379,22,14), (74,367,-14,14), (68,354,-47,12), (51,344,-75,10), (23,323,-101,7), (1,305,-110,6)]),
    (580, 1.12, [(70,306,50,5), (74,306,38,7), (80,306,23,9), (85,310,6,9), (83,316,-13,7), (72,314,-48,8), (51,305,-80,9), (19,298,-102,6), (-9,288,-105,6)]),
    (1220, .88, [(5,387,94,6), (-17,397,94,9), (-42,389,82,12), (-63,372,59,12), (-79,351,27,11), (-85,334,-4,9), (-75,322,-43,10), (-50,320,-81,7), (-14,305,-104,6), (10,292,-107,6)]),
    (1300, 1.17, [(1,402,55,7), (-23,411,45,11), (-47,404,21,16), (-66,388,-7,15), (-71,367,-41,14), (-62,354,-64,12), (-47,339,-85,8), (-19,320,-104,8), (4,299,-106,6)]),
    (670, .96, [(-70,308,52,5), (-76,308,39,7), (-81,307,25,9), (-87,313,7,9), (-85,319,-10,8), (-72,312,-49,7), (-47,301,-83,9), (-11,294,-104,7), (9,280,-105,6)]),
]

_TENDRILS = [
    (660, .51, [(7,381,102,5), (-6,388,109,6), (-27,382,115,7), (-46,364,115,7), (-57,336,115,7), (-61,307,116,7), (-61,276,122,7), (-68,250,122,6), (-80,228,108,5), (-82,208,96,4), (-72,189,93,3), (-56,174,102,2), (-49,154,106,1)]),
    (230, .81, [(-11,380,104,4), (-30,379,111,5), (-49,360,109,6), (-63,330,107,6), (-67,295,104,5), (-71,265,105,5), (-81,239,90,4), (-79,219,75,3), (-69,195,77,2), (-72,168,88,2)]),
    (130, .67, [(70,297,42,3), (76,282,39,3), (82,265,38,3), (87,246,37,3), (84,226,40,3), (76,205,47,2), (78,185,57,1)]),
    (220, 1.03, [(-52,352,89,6), (-64,344,87,7), (-71,320,78,8), (-75,294,75,8), (-76,269,75,7), (-82,245,73,6), (-85,222,62,4), (-78,201,60,3), (-80,178,65,2)]),
]

_SHOULDERS = [
    (2320, 1.19, [(-53,306,-53,12), (-68,278,-36,15), (-74,245,-22,17), (-72,215,-4,19), (-66,182,28,17), (-65,141,62,16), (-58,106,85,15), (-54,57,107,17), (-64,18,132,19), (-82,-18,158,17), (-88,-53,169,14), (-75,-79,170,10), (-68,-82,163,6)]),
    (2580, .95, [(-68,304,-32,11), (-79,274,-30,14), (-89,245,-16,17), (-92,211,8,17), (-85,180,44,17), (-79,142,73,18), (-86,94,88,18), (-81,53,108,20), (-84,10,140,18), (-105,-26,161,13), (-101,-65,168,11), (-91,-88,165,9), (-77,-94,158,7)]),
    (1810, .81, [(-70,308,-26,10), (-83,281,-22,12), (-95,244,-8,14), (-102,208,27,12), (-94,171,54,13), (-102,131,77,14), (-115,102,83,11), (-108,74,95,10), (-93,40,120,14), (-81,8,152,16), (-99,-23,174,13), (-112,-56,172,11), (-107,-84,165,7), (-99,-91,158,4)]),
    (880, 1.07, [(-65,310,-41,8), (-84,265,-33,12), (-106,232,-20,12), (-115,203,8,11), (-108,170,32,10), (-118,143,50,9), (-129,112,62,8), (-126,79,76,7), (-114,44,105,8), (-112,9,131,6), (-120,-23,140,5)]),
    (1900, 1.22, [(52,300,-52,11), (68,262,-34,14), (72,232,-19,16), (68,197,7,16), (70,168,40,15), (64,128,70,16), (57,88,94,16), (59,51,110,17), (65,19,133,14), (70,-20,152,13), (78,-47,171,11), (69,-68,175,8), (57,-72,177,5)]),
    (2670, 1.04, [(65,305,-40,11), (78,273,-21,14), (87,242,-8,16), (94,210,10,18), (86,180,37,18), (81,146,63,18), (87,107,89,18), (85,57,108,18), (89,24,139,17), (109,-4,150,15), (108,-34,157,13), (88,-63,167,10), (94,-76,163,7)]),
    (1850, .77, [(71,304,-28,8), (84,268,-21,12), (93,240,-6,12), (96,207,24,13), (90,177,51,14), (94,137,79,14), (87,97,100,15), (73,54,123,15), (79,24,148,15), (98,-5,166,14), (95,-37,177,12), (78,-65,175,9), (85,-83,167,7)]),
    (890, 1.11, [(66,304,-42,10), (83,265,-37,11), (104,234,-21,12), (115,200,5,10), (112,180,26,10), (104,150,44,8), (110,120,72,9), (106,80,89,10), (99,46,118,10), (109,16,137,9), (120,-15,144,8), (110,-48,152,6)]),
    (400, .68, [(72,303,-21,5), (86,266,-12,6), (99,229,16,5), (102,192,42,5), (103,152,66,6), (94,114,92,6), (85,71,122,6), (95,34,142,5), (114,8,157,6), (121,-16,157,5), (112,-35,159,4), (104,-51,170,3), (107,-66,170,2)]),
    (380, .67, [(-68,304,-33,6), (-86,263,-10,7), (-103,232,11,6), (-112,204,36,6), (-104,170,58,6), (-114,144,70,6), (-132,125,74,5), (-137,104,75,4), (-130,73,88,4), (-125,43,105,3), (-130,24,114,2)]),
]

_BACK = [
    (2840, 1.27, [(14,310,-80,16), (16,294,-103,18), (25,264,-109,25), (29,225,-99,28), (20,184,-96,30), (19,139,-105,29), (31,89,-112,26), (35,46,-122,27), (24,-2,-128,24), (15,-44,-122,19), (22,-88,-116,15)]),
    (2250, 1.32, [(39,311,-63,14), (52,285,-78,18), (63,251,-77,23), (59,208,-76,24), (54,177,-83,24), (60,142,-97,23), (69,101,-107,24), (72,49,-119,22), (64,12,-120,22), (64,-34,-112,20), (81,-73,-105,11)]),
    (1420, 1.04, [(61,303,-49,9), (76,275,-55,14), (87,240,-53,16), (92,210,-47,19), (86,180,-62,21), (89,145,-85,20), (101,112,-92,17), (106,68,-99,15), (95,32,-111,14), (91,-9,-114,13), (103,-47,-102,10)]),
]


def _blonde():
    material = _chestnut(.23)
    material.name = 'Honey blonde'
    tree = material.node_tree
    hair = tree.nodes['Principled Hair BSDF']
    hair.inputs['Melanin Redness'].default_value = .18
    hair.inputs['Roughness'].default_value = .286
    hair.inputs['Radial Roughness'].default_value = .37
    hair.inputs['Random Roughness'].default_value = .21
    hair.inputs['IOR'].default_value = 1.47
    colour = tree.nodes.new('ShaderNodeAttribute')
    colour.attribute_name = 'Pigment'
    tree.links.new(colour.outputs['Fac'], hair.inputs['Melanin'])
    return material


def _grow(name, groups, material):
    paths, radius, pigment = (np.concatenate(part) for part in zip(*groups))
    curves = bpy.data.hair_curves.new(name)
    curves.add_curves([paths.shape[1]] * len(paths))
    curves.position_data.foreach_set('vector', world(paths * .001).astype('f').ravel())
    for key, values in [('radius', radius * .000955), ('Pigment', pigment)]:
        data = curves.attributes.new(key, 'FLOAT', 'POINT')
        data.data.foreach_set('value', values.astype('f').ravel())
    curves.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new(name, curves))


def _plant(skin, paths, t):
    roots, normals = _surface(skin, paths[:, 0])
    shift = roots - .35 * normals - paths[:, 0]
    paths += shift[:, None] * (1 - smooth(0, .12, t[..., None]))


def _strands(paths, t, tone, melanin, flyaways, rng, pinned=False):
    n = len(paths)
    loose = (rng.random((n, 1)) < .038 * flyaways) * rng.uniform(.8, 6, (n, 1))
    wave = rng.uniform(19, 51, (n, 1, 1)) * t[..., None] + rng.uniform(0, 6.28, (n, 1, 3))
    spread = rng.uniform(.1, .49, (n, 1)) + .61 * loose
    lift = np.sin(np.pi * t) if pinned else smooth(0, .25, t)
    paths += np.sin(wave) * (lift * spread)[..., None]
    arc = rng.uniform(3, 10, (n, 1, 1)) * t[..., None] + rng.uniform(0, 6.28, (n, 1, 3))
    paths += np.sin(arc) * (lift * loose * 3.3)[..., None]
    paths += rng.normal(0, .081, paths.shape)
    width = rng.uniform(.032, .05, (n, 1)) / (1 + .063 * loose)
    radii = width * (1 - .78 * (1 - t)**26 - .94 * t**(15 if pinned else 4))
    base = tone * rng.lognormal(0, .24, (n, 1))
    fade = smooth(0, rng.uniform(.13, .43, (n, 1)), t)
    pigment = .645 * (1 - fade) + base * fade
    if not pinned:
        pigment *= 1 - .54 * smooth(.18, .86, t)
    return paths.astype('f'), radii.astype('f'), np.clip(pigment * melanin / .23, 0, .99).astype('f')


def _crown(skin, side, density, melanin, flyaways, rng):
    guides = np.array(_FAN, float)
    guides[..., 0] *= side
    guides[1:7, :3, 0] += np.outer([3, 6, 8, 8, 8, 2], [1, .62, .18])
    count, children = 540, max(1, round(21 * density))
    n = count * children
    across = (np.arange(count) + .5) * (len(guides) - 1) / count
    locks = _cubic(guides.swapaxes(0, 1), across[None]).swapaxes(0, 1)
    scalp, normal = _surface(skin, _cubic(locks, np.linspace(0, 6, 33)[None]))
    for _ in range(3):
        for values in (normal, scalp):
            values[:, 1:-1] = .25 * (values[:, :-2] + 2 * values[:, 1:-1] + values[:, 2:])
    normal = unit(normal)
    cross = unit(np.cross(normal, np.gradient(scalp, axis=1)))
    t = np.linspace(0, 1, 33)[None, :, None]
    a = across[:, None, None]
    crest = 1 - smooth(2, 8, a)
    ridge = np.sin(a * 4.7 + 4 * t + side) + .46 * np.sin(13 * a - 5 * t)
    fullness = 6.1 + 3.2 * crest + (4 + 8 * crest) * smooth(.18, .86, t) + 1.9 * ridge
    fullness += rng.normal(0, .83, (count, 1, 1))
    drift = np.sin(np.pi * t) * (3.4 * np.sin(2.4 * a + t * 7) + rng.normal(0, 1, (count, 1, 1)))
    depth = rng.uniform(.11, 1.13, (n, 1, 1))
    paths = (scalp + cross * drift).repeat(children, axis=0)
    paths += (normal * fullness).repeat(children, axis=0) * depth
    paths += cross.repeat(children, axis=0) * rng.normal(0, .88, (n, 1, 1))
    tie = np.array([4 * side, 300, -106]) + rng.normal(size=(n, 1, 3)) * [7, 6, 3]
    pull = np.linspace(0, 1, 7)[None, 1:, None]
    paths = np.concatenate((paths, paths[:, -1:] * (1 - pull) + tie * pull), axis=1)
    for _ in range(7):
        paths[:, 27:-1] = .25 * (paths[:, 26:-2] + 2 * paths[:, 27:-1] + paths[:, 28:])
    delay = rng.normal(.7, 3.6, (n, 1)) + rng.exponential(6.7, (n, 1)) + 6 * (1 - depth[:, 0])
    delay += (1.5 * np.sin(5.6 * a[:, 0]) + rng.normal(0, 1.3, (count, 1))).repeat(children, axis=0)
    delay *= (.11 + .89 * smooth(4.5, 6, a[:, 0])).repeat(children, axis=0)
    spacing = np.linalg.norm(scalp[:, 1] - scalp[:, 0], axis=1).repeat(children)[:, None]
    start = np.clip(delay / spacing, -.25, 10)
    t = np.linspace(0, 1, 43)[None]
    paths = _cubic(paths, start + t * (38 - start))
    roots = np.minimum(delay, 0) * unit(paths[:, 1] - paths[:, 0])
    paths[:, 0] += roots
    _plant(skin, paths, t)
    tone = .34 + .076 * np.cos(3.7 * across + side) + rng.normal(0, .054, count)
    crown = _strands(paths, t, tone.repeat(children)[:, None], melanin, flyaways, rng, True)
    guides[5:, 0] += [-side, -3, 4]
    guides[5:, 1] += [0, -1, 2]
    short, radius = _hairline(skin, guides[2:], 1, density * 2.9, rng)
    return crown, (short, radius, np.full_like(radius, min(.9, melanin * 1.56)))


def _lock(skin, guide, count, tint, density, melanin, flyaways, rng, pinned=False):
    children = max(1, round((19 if pinned else 14) * density))
    bundles = max(1, round(count / 20))
    n = bundles * children
    guide = np.asarray(guide, dtype=float)
    centre, width = guide[:, :3], guide[:, 3]
    tangent = unit(np.gradient(centre, axis=0))
    outward = centre - [0, 310, 12] if pinned else [0, 0, 1]
    across = unit(np.cross(tangent, outward))
    up = np.cross(across, tangent)
    t = np.linspace(0, 1, len(centre))[None, :, None]
    groups = max(3, round(bundles / 10))
    index = np.arange(bundles) % groups
    theta = (np.arange(groups) + rng.uniform(0, 1, groups))[:, None, None] * 2 * np.pi / groups
    r = rng.uniform(.28, 1.07, (groups, 1, 1)) * width[None, :, None]
    if not pinned:
        theta = theta + t * rng.uniform(-4, 4, (groups, 1, 1)) + .92 * np.sin(12 * t + theta * .57)
    depth = .46 if pinned else .81
    locks = centre + r * (across * np.cos(theta) + up * depth * np.sin(theta))
    locks += rng.normal(size=(groups, 1, 3)) * (1.5 if pinned else 6) * t**2
    locks = locks[index] + rng.normal(size=(bundles, 1, 3)) * width[None, :, None] * .18
    locks += rng.normal(size=locks.shape) * (.73 if pinned else .11 * width[None, :, None])
    length = rng.triangular(.93, 1, 1.04, (groups, 1)) if pinned else rng.triangular(.75, .99, 1.04, (groups, 1))
    tone = tint * rng.lognormal(0, .43, (groups, 1))[index] * rng.lognormal(0, .21, (bundles, 1))
    paths = locks.repeat(children, axis=0)
    paths += rng.normal(size=(n, 1, 3)) * (1.05 if pinned else 1.16)
    paths += rng.normal(size=paths.shape) * (.44 if pinned else .6 + .6 * t)
    length = length[index].repeat(children, axis=0) + rng.normal(0, .019, (n, 1))
    start = rng.uniform(0, 1.05 if pinned else .56, (n, 1))
    t = np.linspace(0, 1, 43 if pinned else 70)[None]
    paths = _cubic(paths, start * (1 - t) + t * np.minimum(1.05, length) * (len(guide) - 1))
    _plant(skin, paths, t)
    return _strands(paths, t, .23 * tone.repeat(children, axis=0), melanin, flyaways, rng, pinned)


def scalp(vertices, triangles, options):
    """Grow half-up waves in the active collection on a fitted GNM v4 head in metres.

    Set density to zero to skip the groom. Seed controls variation, melanin sets
    the mid-length pigment (.23 for blonde) and flyaways scales the stray count.
    """
    density = options.get('density', 1.)
    if density <= 0:
        return
    skin = BVHTree.FromPolygons(vertices * 1000, triangles, all_triangles=True)
    seed = np.random.SeedSequence(options.get('seed', 2015))
    settings = density, options.get('melanin', .23), options.get('flyaways', 1.)
    material = _blonde()
    halves = [_crown(skin, side, *settings, np.random.default_rng(s)) for side, s in zip((-1, 1), seed.spawn(2))]
    crown, hairline = zip(*halves)
    _grow('Parted crown', crown, material)
    _grow('Hairline', hairline, material)
    back = [(count, tint, np.array(guide) * [side, 1, 1, 1]) for side in (-1, 1) for count, tint, guide in _BACK]
    for name, sections in [('Pinned waves', _SWEEPS), ('Face framing', _TENDRILS),
                           ('Over the shoulders', _SHOULDERS), ('Loose waves', back)]:
        groups = [_lock(skin, guide, count, tint, *settings, np.random.default_rng(s), pinned=sections is _SWEEPS)
                  for (count, tint, guide), s in zip(sections, seed.spawn(len(sections)))]
        for paths, _, _ in groups:
            x, y, z = np.moveaxis(paths, -1, 0)
            if sections is _SHOULDERS:
                neck = smooth(256, 218, y) * smooth(84, 150, y)
                x += np.sign(x) * neck * np.logaddexp(0, 65 - abs(x))
                chest = 46 + 113 * smooth(181, -59, y) - .25 * np.maximum(0, abs(x) - 75)
                z += smooth(185, 110, y) * 4 * np.logaddexp(0, (chest - z) / 4)
            elif sections is back:
                z -= smooth(95, 28, y) * np.logaddexp(0, z + 104)
        _grow(name, groups, material)
