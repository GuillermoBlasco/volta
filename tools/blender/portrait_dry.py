"""Prepare the packed portrait's wet and dry textures in a temporary directory."""

from pathlib import Path

import cv2 as cv
import numpy as np


def blur(image, sigma):
    return cv.GaussianBlur(image, (0, 0), sigma)


def disk(size):
    return cv.getStructuringElement(cv.MORPH_ELLIPSE, (size, size))


def restore_ears(wet, dry, surface):
    """Replace projected hair on both 4608² ear patches. The relief atlas encodes fold shading and blend alpha."""
    atlas = cv.imread('portrait_ears.png', cv.IMREAD_UNCHANGED)
    left, right = np.hsplit(atlas, 2)
    rng = np.random.default_rng(1284)
    for patch, columns, base, contrast in [
        (left, slice(460, 1340), [82, 94, 151], [96, 108, 132]),
        (right, slice(4147, 3267, -1), [108, 125, 186], [119, 133, 168]),
    ]:
        patch = cv.resize(patch, (880, 1150), interpolation=cv.INTER_CUBIC).astype(np.float32)
        light = patch[:, :, 0] / 160 - 1
        alpha = patch[:, :, 3] / 255
        grain = rng.standard_normal(light.shape, dtype=np.float32)
        pores = blur(grain, 1.2) * 11 + blur(grain, 6) * 22 + blur(grain, 19) * 72
        tint = base + light[:, :, None] * contrast + pores[:, :, None]
        for skin in (wet, dry):
            color = skin[1250:2400, columns]
            color[:] = np.clip(color + alpha[:, :, None] * (tint - color), 0, 255).round()
        height = surface[1250:2400, columns, 1]
        height[:] = np.clip(height + alpha * (115 + pores + 24 * light - height), 0, 255).round()


def fade(start, end, value):
    t = np.clip((value - start) / (end - start), 0, 1)
    return t * t * (3 - 2 * t)


def shade_nostrils(wet, dry):
    """Replace projected highlights inside the two nostrils on both 4608² Dermis maps, leaving the rims lit."""
    region = np.s_[2090:2250, 2120:2480]
    mask = np.zeros(dry[region].shape[:2], np.uint8)
    cv.fillPoly(mask, [
        np.array([(55, 70), (61, 56), (73, 48), (85, 44), (104, 43), (119, 47), (132, 57),
                  (141, 70), (145, 84), (145, 97), (136, 106), (127, 111), (101, 107), (75, 97), (57, 82)], np.int32),
        np.array([(220, 100), (224, 80), (231, 64), (249, 48), (265, 44), (285, 46), (297, 52),
                  (304, 64), (304, 83), (299, 99), (293, 111), (276, 120), (251, 127), (230, 122), (223, 113)], np.int32),
    ], 1)
    distance = cv.distanceTransform(mask, cv.DIST_L2, 5) - cv.distanceTransform(1 - mask, cv.DIST_L2, 5)
    alpha = fade(-9, 3, distance)[:, :, None]
    depth = fade(-6, 19, distance)[:, :, None]
    shade = [26, 26, 65] + depth * np.array([-14, -16, -42])
    for skin in (wet, dry):
        patch = skin[region]
        detail = patch.astype(np.float32) - cv.GaussianBlur(patch, (13, 13), 2)
        shadow = shade + .1 * detail.clip(-9, 9)
        shadow = np.minimum(shadow, .64 * cv.GaussianBlur(patch, (9, 9), 2.5) + .36 * shadow)
        patch[:] = np.rint(patch + alpha * (shadow - patch))


def remove_projection_streaks(wet, dry, surface):
    """Clear lines from the profile photos on the cheek, neck and shoulder, including their relief."""
    for region, paths in [
        (np.s_[1150:2300, 1375:1775], [
            [(252, 144), (206, 295), (194, 409), (206, 554), (184, 787), (175, 1043)],
            [(196, 352), (200, 510), (218, 660), (215, 710)],
        ]),
        (np.s_[2350:3450, 3000:3400], [[(129, 690), (275, 615), (353, 575)]]),
        (np.s_[3350:3950, 520:1020], [[(130, 438), (196, 353), (269, 357), (356, 192)]]),
    ]:
        mask = np.zeros(dry[region].shape[:2], np.uint8)
        cv.polylines(mask, [np.array(path, np.int32) for path in paths], False, 1, 55)
        alpha = blur(mask.astype(np.float32), 8)[:, :, None]
        for image in (wet, dry, surface):
            pixels = image[region]
            filled = cv.inpaint(pixels, mask, 12, cv.INPAINT_NS)
            pixels[:] = np.rint(pixels + (blur(filled.astype(np.float32), 14) - pixels) * alpha)


def cheek_color_offset(half):
    """Sample one dry cheek and return a BGR correction for both weathers. Columns run from nose to ear."""
    sample = cv.resize(half, (288, 576), interpolation=cv.INTER_AREA).astype(np.float32) / 255
    lab = cv.cvtColor(sample, cv.COLOR_BGR2LAB)
    light, red, yellow = np.median(lab[248:313, 52:67], axis=(0, 1))
    local = blur(lab, 6)
    luminance = local[:, :, 0]
    y, x = np.indices(luminance.shape, dtype=np.float32) * 8 + 4
    cheek = fade(1800, 1970, y)
    side = fade(710 - 175 * cheek, 840 - 128 * cheek, x)
    neck = fade(2850, 3270, y) * fade(130, 620, x)
    ear = fade(925, 1290, x) * fade(2560, 2100, y)
    mask = np.maximum(side, neck) * fade(1230, 1720, y) * fade(2100, 1630, x)
    mask *= fade(4280, 3750, y) * fade(15, 35, luminance)
    shade = np.clip((luminance - light) / light, -.5, .15)
    target = local.copy()
    target[:, :, 1] = red + 2.2 * ear + 1.1 * neck - 1.8 * shade
    target[:, :, 2] = yellow + 8 * shade - 2.4 * ear - 3.5 * fade(2160, 1710, y)
    falloff = np.clip(light - 3 - .005 * (x - 680) - luminance, -4, 8)
    target[:, :, 0] += .72 * falloff * fade(2780, 2340, y) * fade(1300, 890, x) * fade(1570, 2000, y)
    corrected = local + (target - local) * mask[:, :, None] * np.array([1, .9, .87], np.float32)
    delta = cv.cvtColor(corrected, cv.COLOR_LAB2BGR) - cv.cvtColor(local, cv.COLOR_LAB2BGR)
    return cv.resize(delta * 255, half.shape[:2][::-1], interpolation=cv.INTER_CUBIC)


def cheek_detail(wet, dry, surface):
    """Make a seamless tile of pores, rain highlights and matching surface channels without the cheek's base color."""
    region = np.s_[1870:2300, 2590:2820]
    skin = cv.cvtColor(dry[region], cv.COLOR_BGR2GRAY).astype(np.float32)
    shine = wet[region].astype(np.float32) - dry[region]
    relief = surface[region].astype(np.float32)
    relief[:, :, 1] -= blur(relief[:, :, 1], 12)
    tile = np.dstack([skin - blur(skin, 6), shine - blur(shine, 18), relief])
    overlap = 36
    mix = fade(0, overlap - 1, np.arange(overlap, dtype=np.float32))[:, None, None]
    for axis in (0, 1):
        rows = tile.swapaxes(0, axis)
        rows[:overlap] = rows[-overlap:] + mix * (rows[:overlap] - rows[-overlap:])
        tile = rows[:-overlap].swapaxes(0, axis)
    return tile


def extend_skin(wet, dry, surface):
    """Carry the frontal reference out to the profiles in place. Keep the central face and both eye areas intact."""
    remove_projection_streaks(wet, dry, surface)
    tile = cheek_detail(wet, dry, surface)
    rng = np.random.default_rng(814)
    for side, columns in [(-1, slice(2303, None, -1)), (1, slice(2304, None))]:
        region = np.s_[1280:3920, 512:1650]
        matte, rain, relief = [image[:, columns][region] for image in (dry, wet, surface)]
        v, u = np.indices(matte.shape[:2], dtype=np.float32)
        x, y = u + 512, v + 1280
        uv = cv.merge([.78 * u + .21 * v + 110, .87 * v - .29 * u - 167])
        jitter = rng.standard_normal((22, 11, 2), dtype=np.float32) * 11
        uv += cv.resize(jitter, uv.shape[:2][::-1], interpolation=cv.INTER_CUBIC)
        uv %= np.array(tile.shape[:2][::-1], np.float32)

        def sample(data):
            return cv.remap(data, uv, None, cv.INTER_CUBIC, borderMode=cv.BORDER_WRAP)

        cheek = fade(1820, 1980, y)
        blend = fade(710 - 175 * cheek, 820 - 154 * cheek, x) * fade(1340, 1760, y) * fade(3900, 3420, y)
        amount = blend * fade(2700, 2100, y) * fade(1190, 640, x) * (.79 if side > 0 else .38)
        grain = sample(tile[:, :, 0]).clip(-17, 13) * blend * fade(1600, 970, x) * (.93 if side > 0 else .71)
        edge = rain.astype(np.float32) - matte
        edge = (edge - blur(edge, 16)) * blend[:, :, None] * .72
        glints = blur(sample(tile[:, :, 1:4]), .8) * amount[:, :, None]
        matte[:] = np.rint(matte + grain[:, :, None]).clip(0, 255)
        rain[:] = np.rint(rain - edge + grain[:, :, None] + glints).clip(0, 255)
        bumps = blur(sample(tile[:, :, 4:]), .8)
        bumps[:, :, 0] -= relief[:, :, 0]
        relief[:] = np.rint(relief + bumps * amount[:, :, None]).clip(0, 255)
        offset = cheek_color_offset(dry[:, columns])
        for image in (wet, dry):
            pixels = image[:, columns]
            pixels[:] = np.clip(pixels + offset, 0, 255).round()


def skin_detail(tile, shape, seed):
    rng = np.random.default_rng(seed)
    y, x = np.indices(shape, dtype=np.float32)
    uv = cv.merge([.89 * x + .21 * y, .93 * y - .27 * x])
    uv += cv.resize(rng.standard_normal((26, 34, 2), dtype=np.float32) * 9, shape[::-1], interpolation=cv.INTER_CUBIC)
    uv %= np.array(tile.shape[:2][::-1], np.float32)
    return np.dstack([cv.remap(layer, uv, None, cv.INTER_CUBIC, borderMode=cv.BORDER_WRAP)
                      for layer in (tile[:, :, :4], tile[:, :, 4:])])


def restore_scalp(wet, dry, surface):
    """Replace the projected temples and painted cap, stopping above the brows and around the ear shells."""
    tile = cheek_detail(wet, dry, surface)
    for side, columns in [(-1, slice(2303, None, -1)), (1, slice(2304, None))]:
        y, x = np.indices((1860, 2304), dtype=np.float32)
        boundary = np.interp(x, [0, 260, 440, 556, 685, 870, 996, 1095, 1195, 1360, 1490, 1620, 1780, 2304],
                             [1145, 1200, 1260, 1314, 1510, 1630, 1760, 1700, 1520, 1441, 1428, 1491, 1660, 1710])
        edge = 50 + 68 * fade(640, 200, x) + 77 * fade(650, 920, x) * fade(1420, 1000, x) + 40 * fade(1080, 1370, x)
        mask = fade(boundary + edge, boundary - edge, y).astype(np.float32)[:, :, None]
        detail = skin_detail(tile, y.shape, 57 + side)
        front = fade(1780, 210, x)
        temple = fade(240, 1180, x) * fade(1700, 1340, x)
        light = (front * .55 + .45) * (1 + side * (.45 + .40 * temple) * fade(0, 470, x))
        base = np.array([73, 89, 147], 'f') + light[:, :, None] * np.array([42, 48, 44], 'f')
        grain = detail[:, :, 0].clip(-17, 15) * .92
        rng = np.random.default_rng(515 + side)
        for size, amplitude in [(27, 2.4), (104, 1.8), (492, 3.1)]:
            grain += cv.resize(rng.standard_normal((size, size), dtype=np.float32), x.shape[::-1], interpolation=cv.INTER_CUBIC) * amplitude
        base += grain[:, :, None]
        bumps = detail[:, :, 4:].copy()
        bumps[:, :, 1] += 115
        shine = blur(detail[:, :, 1:4], .7)
        for image, fill in [(dry, base), (wet, base + shine), (surface, bumps)]:
            roi = image[:len(y), columns]
            roi[:] = np.rint(roi + (fill - roi) * mask).clip(0, 255)


def shaved_maps(wet, dry, surface):
    """Keep the source whiskers on the original look only. Reconstruct the skin below each new beard."""
    region = np.s_[2190:3270, 1624:2984]
    y, x = np.indices(dry[region].shape[:2], dtype=np.float32)
    x = abs(x - 680)
    y += 2190
    top = 2242 + 77 * (x / 312) ** 2
    lip = np.interp(x, [0, 55, 134, 200, 230, 268, 320], [2345, 2340, 2350, 2374, 2400, 2450, 2470])
    moustache = fade(top - 16, top + 16, y) * fade(lip + 9, lip - 15, y) * fade(391, 298, x)
    patch = fade(2494, 2516, y) * fade(2624, 2555, y) * fade(186, 98, x)
    jaw = fade(2585 + .13 * x, 2660 + .12 * x, y) * fade(3210, 3010, y) * fade(667, 474, x)
    mask = np.maximum.reduce([moustache, patch, jaw]).astype(np.float32)
    detail = skin_detail(cheek_detail(wet, dry, surface), mask.shape, 112)
    color = dry[region].astype(np.float32)
    small = cv.resize(color, (170, 135), interpolation=cv.INTER_AREA)
    repair = cv.resize(mask, (170, 135), interpolation=cv.INTER_AREA) > .09
    for _ in range(72):
        small[repair] = blur(small, 3)[repair]
    smooth = cv.resize(small, mask.shape[::-1], interpolation=cv.INTER_CUBIC)
    relief = (blur(color, 12) - smooth).clip(-42, 17) * .34
    base = smooth + relief + detail[:, :, :1].clip(-16, 15)
    bumps = detail[:, :, 4:].copy()
    bumps[:, :, 1] += 115
    for name, image, fill in [('Dry shave', dry, base), ('Wet shave', wet, base + blur(detail[:, :, 1:4], .65)),
                              ('Shave surface', surface, bumps)]:
        clean = image.copy()
        clean[region] = np.rint(clean[region] + (fill - clean[region]) * mask[:, :, None]).clip(0, 255)
        cv.imwrite(f'Maps/{name}.png', clean)


def dry_skin(skin, surface):
    """Repair the forehead, cheeks and neck in the 4608² Dermis atlas, not the eye or mouth islands."""
    region = np.s_[850:3740, 1220:3410]
    color = skin[region]
    beads = surface[:, :, 2][region]
    blue = color[:, :, 0]
    glints = cv.subtract(blue, cv.medianBlur(blue, 21))
    water = ((beads > 6) | (glints > 16)).astype(np.uint8)
    protected = [
        (755, 864, 171, 120, 0), (1423, 864, 180, 118, 0),
        (801, 654, 211, 59, 12), (1390, 650, 200, 61, -12),
        (1083, 1550, 336, 156, 0), (1086, 1326, 177, 70, 0),
        (1118, 2017, 453, 187, 0),
    ]
    for x, y, w, h, angle in protected:
        cv.ellipse(water, (x, y), (w, h), angle, 0, 360, 0, -1)
    water[beads > 18] = 1
    water = cv.dilate(water, disk(13))
    patch = np.zeros_like(water)
    cv.ellipse(patch, (1254, 2335), (40, 59), -20, 0, 360, 1, -1)
    color[:] = cv.inpaint(color, patch, 8, cv.INPAINT_NS)
    repair = blur(cv.medianBlur(color, 27), 5).astype(np.float32)
    rng = np.random.default_rng(855)
    pores = blur(rng.standard_normal(blue.shape, dtype=np.float32), 0.95)
    alpha = blur(water.astype(np.float32), 2)
    clean = color + (repair - color + (pores * 15)[:, :, None]) * alpha[:, :, None]
    glare = np.maximum(blur(clean[:, :, 0], 10) - 103, 0)
    clean -= glare[:, :, None] * np.array([0.32, 0.30, 0.17], np.float32)
    color[:] = np.clip(clean, 0, 255).astype(np.uint8)
    return skin


def dry_lids(lids):
    color = np.ascontiguousarray(lids[:, :, :3])
    mask = np.zeros(lids.shape[:2], np.uint8)
    for x, y in [(844, 489), (893, 553), (936, 589)]:
        cv.circle(mask, (x, y), 9, 1, -1)
    lids[:, :, :3] = cv.inpaint(color, mask, 4, cv.INPAINT_NS)
    return lids


if __name__ == '__main__':
    night = cv.imread('Night.png')
    clear = blur(cv.morphologyEx(night, cv.MORPH_OPEN, disk(13)), 3)
    wet = cv.imread('Skin.png')
    surface = cv.imread('Surface.png')
    dry = dry_skin(wet.copy(), surface)
    restore_ears(wet, dry, surface)
    extend_skin(wet, dry, surface)
    shade_nostrils(wet, dry)
    restore_scalp(wet, dry, surface)
    Path('Maps').mkdir(exist_ok=True)
    shaved_maps(wet, dry, surface)
    cv.imwrite('Maps/Skin.png', wet)
    cv.imwrite('Maps/Surface.png', surface)
    cv.imwrite('Maps/Clear.png', clear)
    cv.imwrite('Maps/Dry skin.png', dry)
    cv.imwrite('Maps/Dry lids.png', dry_lids(cv.imread('Lids.png', cv.IMREAD_UNCHANGED)))
