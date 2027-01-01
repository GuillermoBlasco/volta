"""Fuse the visible skin of each exposure on the same head UVs, not in camera space."""

import cv2 as cv
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from fit import SIZE, project


def smooth(low, high, values):
    t = np.clip((values - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def raster(triangles, width, order=None):
    screen = np.zeros((width, width), 'i')
    integer = np.rint(triangles).astype('i')
    for i in range(len(integer)) if order is None else order:
        cv.fillConvexPoly(screen, integer[i], int(i + 1))
    y, x = np.nonzero(screen)
    index = screen[y, x] - 1
    corners = triangles[index].astype('f')
    a, b, c = corners.transpose(1, 2, 0)
    u, v = b - a
    s, t = c - a
    dx, dy = np.array([x, y], 'f') - a
    area = u * t - s * v
    area[np.abs(area) < 1e-8] = 1
    p = np.clip((dx * t - dy * s) / area, 0, 1)
    q = np.clip((dy * u - dx * v) / area, 0, 1 - p)
    return y, x, index, np.stack((1 - p - q, p, q), axis=1)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-10)


def sample(image, coords):
    return cv.remap(image, np.ascontiguousarray(coords[:, None, :], 'f'), None, cv.INTER_LINEAR)[:, 0]


def exposure(photo, vertices, faces, camera, tone):
    width = min(len(photo), 2400)
    if width != len(photo):
        photo = cv.resize(photo, (width, width), interpolation=cv.INTER_AREA)
    uv, depth = project(vertices, camera)
    uv = (uv + .5) * width / SIZE - .5
    tri_z = depth[faces]
    y, x, index, weights = raster(uv[faces], width, np.argsort(-tri_z.mean(1)))
    z = np.zeros((width, width), 'f')
    z[y, x] = (tri_z[index] * weights).sum(1)
    depth_map = cv.dilate(z, np.ones((3, 3), 'uint8'))
    a, b, c = vertices[faces].transpose(1, 0, 2)
    normal = np.zeros_like(vertices)
    np.add.at(normal, faces, np.cross(b - a, c - a)[:, None, :])
    eye = np.linalg.solve(camera[:, :3], -camera[:, 3])
    alignment = (unit(normal) * unit(eye - vertices)).sum(1)
    u, v, w = vertices.T
    cheeks = (np.abs(u) > .018) & (v > .265) & (v < .289)
    skin = (np.abs(u) < .053) & (cheeks | ((v > .334) & (v < .357))) & (w > .095) & (alignment > .4)
    if not skin.any():
        raise ValueError('No front-facing cheek or forehead. Check the head crops.')
    ref = np.median(sample(photo, uv[skin]), axis=0)
    if tone is None:
        tone = np.clip(ref * .88, 18, 245).astype('f')
    scale = np.clip(tone * 1.12 / np.maximum(ref, 8), .52, 2.2)
    rgb = photo.astype('f') * scale.astype('f')
    fine = cv.cvtColor(rgb, cv.COLOR_RGB2GRAY)
    fine -= cv.GaussianBlur(fine, (0, 0), max(1.3, width / 380))
    return rgb, fine, depth_map, uv.astype('f'), depth.astype('f'), alignment.astype('f'), tone


def lids(positions, vertices, mirror):
    """Return lid margin, upper fold and lower crease weights in the primary fitted expression."""
    x, y, z = (positions * 1000).T
    bands = np.zeros((3, len(x)), 'f')
    for side in (-1, 1):
        local = (x * side > 13) & (x * side < 56) & (y > 284) & (y < 320) & (z > 88)
        u, h = x[local] * side, y[local]
        arc = np.clip((u - 19) / 24, 0, 1)
        span = np.maximum(0, np.sin(np.pi * arc))
        for upper, ids in enumerate([np.arange(12227, 12240), np.arange(12240, 12252)]):
            points = vertices[ids if side < 0 else mirror[ids]] * 1000
            rim = points[np.argsort(abs(points[:, 0]))]
            distance = (h - np.interp(u, abs(rim[:, 0]), rim[:, 1])) * (1 if upper else -1)
            bands[0, local] += np.exp(-((distance - .36) / .77) ** 2) * span ** .5
            crease = 1.8 + 1.35 * span if upper else 2.8 + 2.05 * span
            bands[1 + upper, local] = np.exp(-((distance - crease) / (.47 if upper else .72)) ** 2) * span
    return bands


def cosmetics(positions, vertices, mirror, pigment, strength):
    x, y, z = (positions * 1000).T
    for side in (-1, 1):
        local = (x * side > 13) & (x * side < 61) & (y > 283) & (y < 327) & (z > 77)
        u, h = x[local] * side, y[local]
        rim = np.arange(12240, 12252)
        points = vertices[rim if side < 0 else mirror[rim]] * 1000
        line = points[np.argsort(abs(points[:, 0]))]
        outside = u - abs(line[-1, 0])
        distance = h - np.interp(u, abs(line[:, 0]), line[:, 1]) - .34 * np.maximum(0, outside)
        fade = smooth(17, 26, u) * smooth(11, 0, outside)
        shadow = np.exp(-((distance - 2.4) / 6.1) ** 2) * fade
        crease = np.exp(-((distance - 5.7) / .86) ** 2) * fade
        liner = smooth(3.3, 1.2, abs(distance - .48)) * fade
        rim = np.arange(12227, 12240)
        points = vertices[rim if side < 0 else mirror[rim]] * 1000
        line = points[np.argsort(abs(points[:, 0]))]
        lower = h - np.interp(u, abs(line[:, 0]), line[:, 1])
        kohl = np.exp(-((lower + 1.15) / 1.4) ** 2) * smooth(17, 35, u) * smooth(9, 0, outside)
        weight = 1 - (1 - .66 * shadow) * (1 - .98 * liner) * (1 - .42 * crease) * (1 - .43 * kohl)
        pigment[local] += (np.array([12, 9, 18]) - pigment[local]) * (weight * strength)[:, None]
    local = (abs(x) < 36) & (y > 201) & (y < 253) & (z > 105)
    u, h = abs(x[local]), y[local]
    upper = smooth(5.5, 2.4, abs(h - 240 + .0021 * u ** 2))
    lower = smooth(9, 4, abs(h - 218 - .016 * u ** 2))
    lip = np.maximum(upper, lower) * smooth(34, 24, u) * strength
    pigment[local] *= 1 + lip[:, None] * [.016, -.135, -.038]


def creases(positions, intensity):
    relief = np.zeros(len(positions), 'f')
    if not intensity:
        return relief
    x, y, z = (positions * 1000).T
    outer = (abs(x) > 40) & (abs(x) < 64) & (abs(y - 301) < 16) & (z > 68)
    u = abs(x[outer]) - 41
    h = y[outer] - 301 + .4 * np.sign(x[outer])
    for i, slope in enumerate([-.55, -.29, .08, .39]):
        ridge = h - slope * u - (i - 1.6) * 1.2 + .31 * np.sin(.63 * u + i)
        taper = smooth(1 + i, 8, u) * smooth(21 - i, 11, u)
        relief[outer] += np.exp(-(ridge / .37) ** 2) * taper
    forehead = (abs(x) < 49) & (y > 333) & (y < 366) & (z > 85)
    u, h = x[forehead], y[forehead]
    for i, level in enumerate([341, 348, 355]):
        ridge = h - level - 1.1 * np.sin(.12 * u + .7 * i) - .002 * u ** 2 - .23 * np.sin(u * .54 + i)
        taper = smooth(43 - 3 * i, 12, abs(u)) * (.63 + .28 * np.cos(u * .31 + i))
        relief[forehead] += np.exp(-(ridge / .42) ** 2) * taper
    return relief * intensity


def visibility(occlusions, count):
    """Feather excluded regions in 448-pixel fitting crops. View numbers start at one."""
    if not isinstance(occlusions, (list, tuple)):
        raise ValueError('List view numbers and polygons for the occlusions.')
    masks = {}
    for outline in occlusions:
        if not isinstance(outline, list) or not 4 <= len(outline) <= 129:
            raise ValueError('Each occlusion needs a view number and 3–128 points.')
        view, *points = outline
        if type(view) is not int or not 1 <= view <= count:
            raise ValueError('Occlusions can only refer to fitting views, numbered from one.')
        for point in points:
            if not isinstance(point, list) or len(point) != 2 or not all(type(v) is int and 0 <= v <= SIZE for v in point):
                raise ValueError(f'Use [x, y] coordinates from 0 to {SIZE} for each occlusion point.')
        if view not in masks:
            masks[view] = np.ones((SIZE, SIZE), 'f')
        cv.fillPoly(masks[view], [np.array(points, 'i')], 0)
    for view, mask in masks.items():
        distance = cv.distanceTransform(mask.astype('uint8'), cv.DIST_L2, 5)
        masks[view] = smooth(0, 14, distance)
    return masks


class Skin:
    """Map each covered texel to the same triangle on every GNM observation."""

    def __init__(self, head, vertices, resolution):
        self.resolution = resolution
        self.vertices = vertices.astype('f')
        self.groups = dict(zip(head['vertex_group_names'], head['vertex_groups']))
        self.mirror = head['mirror_indices']
        skin = (self.groups['skin'][head['triangles']] > .5).all(1)
        self.faces = head['triangles'][skin]
        uv = head['triangle_uvs'][skin] * [resolution, -resolution] + [-.5, resolution - .5]
        self.y, self.x, self.index, self.bary = raster(uv, resolution)
        self.xyz = np.zeros((len(self.y), 3), 'f')
        for k in range(3):
            self.xyz += self.vertices[self.faces[self.index, k]] * self.bary[:, k, None]

    def weight(self, group):
        return (self.groups[group][self.faces[self.index]] * self.bary).sum(1)


def atlas(head, fit, photos, folder, style, resolution=2560, occlusions=()):
    masks = visibility(occlusions, len(photos))
    size = (resolution, resolution)
    skin = Skin(head, fit['vertices'][0], resolution)
    x, y, xyz = skin.x, skin.y, skin.xyz
    faces, index, bary = skin.faces, skin.index, skin.bary
    side, height, front = xyz.T
    colour = np.zeros_like(xyz)
    total = np.zeros(len(y), 'f')
    detail = np.zeros_like(total)
    samples = np.zeros_like(total)
    tone = np.array(style['skin'], 'f') if 'skin' in style else None
    for i, (photo, verts, cam) in enumerate(zip(photos, fit['vertices'], fit['cameras'], strict=True)):
        rgb, high, visible, pixels, z, alignment, tone = exposure(photo, verts, faces, cam, tone)
        corners = np.column_stack((pixels * z[:, None], z, alignment))[faces]
        for start in range(0, len(y), 28000):
            at = slice(start, start + 28000)
            coords = np.einsum('ijk,ij->ik', corners[index[at]], bary[at])
            depth = coords[:, 2]
            location = coords[:, :2] / depth[:, None]
            facing = smooth(.06, .98, coords[:, 3])
            mask = smooth(.004, .0005, depth - sample(visible, location)) * facing ** 2
            mask *= smooth(0, len(photo) * .03, np.minimum(location, len(rgb) - 1 - location).min(1))
            if i + 1 in masks:
                mask *= sample(masks[i + 1], (location + .5) * (SIZE / len(rgb)) - .5)
            rgb_here = sample(rgb, location)
            if not style.get('beard'):
                jaw = smooth(.216, .186, height[at])
                mask *= 1 - jaw * smooth(.7, .31, rgb_here[:, 0] / tone[0])
            local = mask * (2 if i == 0 else .7)
            if i:
                eye = np.hypot((np.abs(side[at]) - .031) / .025, (height[at] - .304) / .017)
                local *= .01 + .99 * smooth(.77, 1.65, eye)
                if style.get('makeup'):
                    local += mask * .26 * smooth(1.46, .74, eye)
                local *= .05 + .95 * smooth(.022, .044, np.hypot(side[at] * .7, height[at] - .228))
            colour[at] += local[:, None] * rgb_here
            total[at] += local
            weight = mask * (len(rgb) / 1000) ** 2
            detail[at] += weight * sample(high, location)
            samples[at] += weight
    colour /= np.maximum(1e-6, total[:, None])
    detail /= np.maximum(1e-6, samples)
    blend = smooth(.0008, .052, total) * smooth(.015, .062, front) * smooth(.115, .193, height)
    blend *= smooth(.406, .354, height)
    temple = smooth(.049, .072, abs(side)) * smooth(.267, .304, height)
    blend *= 1 - .95 * temple
    socket = smooth(1.72, .68, np.hypot((abs(side) - .031) / .025, (height - .303) / .012))
    nostril = smooth(.24, .252, height) * smooth(.27, .259, height) * smooth(.019, .011, abs(side))
    columella = smooth(.008, .002, abs(side)) * smooth(.137, .147, front) * smooth(.265, .259, height)
    blend *= 1 - .91 * columella
    nostril *= 1 - smooth(.007, .003, abs(side))
    mouth = smooth(.003, .001, abs(height - .229)) * smooth(.031, .019, abs(side)) * smooth(.112, .124, front)
    beard = smooth(.21, .182, height) * smooth(.15, .175, height) * smooth(.05, .09, front) if style.get('beard') else 0
    blend *= 1 - .46 * socket
    if masks:
        cheek = smooth(.032, .057, abs(side)) * smooth(.05, .095, front) * smooth(.193, .235, height)
        trust = smooth(.08, .74, total)
        other = np.zeros(size, 'i')
        other[y, x] = np.arange(len(y)) + 1
        opposite = other[y, resolution - 1 - x] - 1
        missing = cheek * (1 - trust)
        coverage = missing * (opposite >= 0) * trust[opposite]
        blend = blend * (1 - missing) + coverage
        share = coverage / np.maximum(blend, 1e-6)
        colour += (colour[opposite] - colour) * share[:, None]
        detail += (detail[opposite] - detail) * share
    if not style.get('beard'):
        jawline = .187 + .052 * smooth(.115, .022, front)
        blend *= smooth(jawline - .01, jawline + .026, height) * (1 - smooth(.352, .381, height))
        blend *= 1 - smooth(.254, .189, height) * smooth(.58, .04, total)
    pigment = tone + (colour - tone) * blend[:, None]
    if style.get('beard') == 'trimmed':
        jaw = smooth(.271, .21, height) * smooth(.019, .042, abs(side)) + smooth(.221, .198, height)
        undercoat = smooth(.208, .191, height) * smooth(.037, .079, front) * smooth(.158, .181, height)
        pigment += (tone - pigment) * (.16 * np.minimum(1, jaw) * smooth(.056, .1, front))[:, None]
        pigment += (tone * [.43, .46, .45] - pigment) * (.86 * undercoat)[:, None]
    if not style.get('beard'):
        ear = (abs(side) > .063) & (abs(height - .28) < .036) & (abs(front - .007) < .022)
        weight = (skin.groups['ears'][faces[index[ear]]] * bary[ear]).sum(1) * smooth(.063, .073, abs(side[ear]))
        canal = np.exp(-((height[ear] - .275) / .006) ** 2 - ((front[ear] - .013) / .006) ** 2)
        hollow = smooth(.084, .073, abs(side[ear])) * smooth(.251, .28, height[ear]) * smooth(.313, .293, height[ear])
        pigment[ear] *= 1 - weight[:, None] * ([0, .046, .075] + (.295 * canal + .16 * hollow)[:, None] * [.83, 1, .97])
    pigment *= 1 - (.48 * nostril * smooth(1, .2, total) + .54 * beard * smooth(.2, 0, total) + .8 * mouth * smooth(.13, .01, total))[:, None]
    return finish_atlas(skin, folder, style, tone, pigment, detail * blend)


def finish_atlas(skin, folder, style, tone, pigment, detail, seed=None):
    """Write packed-scene skin maps. Only photographed pigment needs exposure correction."""
    resolution = skin.resolution
    size = (resolution, resolution)
    x, y, xyz = skin.x, skin.y, skin.xyz
    side, height, front = xyz.T
    margin, lower, upper = lids(xyz, skin.vertices, skin.mirror)
    if style.get('beard') == 'trimmed':
        pigment *= 1 - (.19 * margin + .11 * upper + .08 * lower)[:, None]
    pigment += margin[:, None] * (tone * [.92, .74, .82] - pigment) * .46
    if style.get('makeup'):
        blush = np.exp(-((abs(side) - .047) / .022) ** 2 - ((height - .268) / .024) ** 2)
        pigment *= 1 + (blush * smooth(.05, .09, front) * style['makeup'])[:, None] * [.02, -.025, -.018]
        cosmetics(xyz, skin.vertices, skin.mirror, pigment, style['makeup'])
    lines = creases(xyz, style.get('lines', 0))
    pigment *= 1 - (.19 * upper + .105 * lower + .10 * lines)[:, None]
    valid = np.zeros(size, bool)
    valid[y, x] = True
    nearest = distance_transform_edt(~valid, return_distances=False, return_indices=True)
    def padded(values):
        result = np.zeros(size + values.shape[1:], 'f')
        result[y, x] = values
        return result[tuple(nearest)]
    raw = padded(pigment)
    if seed is None:
        small = cv.resize(raw, (512, 512), interpolation=cv.INTER_AREA)
        light = cv.resize(cv.GaussianBlur(small, (0, 0), 12), size)
        ambient = np.clip(tone[0] / np.maximum(light[:, :, :1], 20), .68, 1.65)
        raw *= .30 + .70 * ambient
        reflected = smooth(1.02, 1.55, raw[:, :, 1] / tone[1]) * .86
        raw += reflected[:, :, None] * (tone - raw)
    raw = raw * .81 + raw.mean(2, keepdims=True) * .19
    if style.get('beard') == 'trimmed' or style.get('lipstick'):
        lips = np.maximum(skin.groups['upper_lip'], skin.groups['lower_lip'])
        stain = padded((lips[skin.faces[skin.index]] * skin.bary).sum(1))
        stain = cv.GaussianBlur(stain, (0, 0), resolution / 680)[:, :, None]
        if style.get('beard') == 'trimmed':
            natural = tone * [.74, .65, .71] * np.clip(raw[:, :, :1] / 163, .65, 1.14)
            raw += (natural - raw) * (.67 * stain)
        if style.get('lipstick'):
            tint = np.array([161, 52, 74]) * np.clip(raw[:, :, :1] / 162, .46, 1.36)
            raw += (tint - raw) * (stain * style['lipstick'])
    finish = style.get('retouch', 0)
    if finish:
        plane = smooth(.044, .093, front) * smooth(.194, .221, height)
        socket = smooth(1.72, .68, np.hypot((abs(side) - .031) / .025, (height - .303) / .012))
        preserve = np.maximum(socket, smooth(.306, .318, height) * smooth(.333, .323, height))
        preserve = np.maximum(preserve, smooth(.045, .031, np.hypot(side, height - .23)))
        amount = padded(plane * (1 - preserve) * finish)
        mid = cv.GaussianBlur(raw, (0, 0), resolution / 310)
        wide = cv.resize(cv.GaussianBlur(cv.resize(mid, (512, 512)), (0, 0), 9), size)
        raw += (wide - mid) * (.57 * amount[:, :, None])
        raw += (tone - raw) * (.15 * amount[:, :, None])
    fine = np.clip(padded(detail), -22, 22)
    raw += fine[:, :, None] * (.68 - .36 * finish)
    rng = np.random.default_rng(128 if seed is None else seed)
    grain = rng.standard_normal(size, dtype='f')
    pore = cv.GaussianBlur(grain, (3, 3), .66)
    pigment_noise = cv.GaussianBlur(grain, (0, 0), 6) * 33
    freckles = 18 * cv.GaussianBlur((grain > 2.95).astype('f'), (0, 0), 1.1) * 6
    raw += (grain * 1.9 + pore * 4.1 + pigment_noise - freckles)[:, :, None] * (1 - .51 * finish)
    relief = 133 + np.clip(fine * 2.45, -49, 49) + 10 * grain + 27 * pore - 32 * smooth(.56, 1.12, -pore)
    relief += padded(38 * margin - 72 * upper - 33 * lower - 57 * lines)
    for name, image in [('Dermis', raw), ('Relief', relief)]:
        Image.fromarray(np.uint8(np.clip(image, 0, 255))).save(folder / (name + '.png'))
    return .81 * tone + .19 * tone.mean()
