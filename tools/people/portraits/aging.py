"""Apply an adult age change to one static study, always relative to its photographed age."""

import cv2 as cv
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

from surface import Skin, smooth


def age_change(recipe):
    if 'source_age' not in recipe and 'age' not in recipe:
        return 0.
    source = recipe.get('source_age')
    target = recipe.get('age', source)
    if not all(type(value) is int and 18 <= value <= 90 for value in (source, target)):
        raise ValueError('Set source_age and age to whole years from 18 to 90. Use the age in the photos as source_age.')
    change = (target - source) / 20
    if abs(change) <= 1:
        return change
    excess = abs(change) - 1
    taper = .35 if change < 0 else .65
    return float(np.copysign(1 + taper * excess / (taper + excess), change))


def contours(head, points):
    groups = dict(zip(head['vertex_group_names'], head['vertex_groups'] > .5))
    lips = points[groups['upper_lip']] * 1000
    left, right = lips[lips[:, 0].argmin()], lips[lips[:, 0].argmax()]
    eye = points[groups['pupils']].mean(0) * 1000
    return eye, (right[0] - left[0]) / 2, (left[1] + right[1]) / 2


def folds(x, y, width, corner):
    t = np.clip((258 - y) / (264 - corner), 0, 1)
    path = 15 + (width - 11) * (1 - (1 - t) ** 1.66)
    side = x - path - .42 * np.sin(.35 * y)
    length = smooth(261, 251, y) * smooth(corner - 10, corner + 4, y)
    return side, length


def shape(head, points, change):
    """Shift soft tissue in millimetres. Keep the eye globes, lid rims and mouth opening fixed."""
    if not change:
        return points.copy()
    eye, width, corner = contours(head, points)
    x, y, z = (points * 1000).T
    u = abs(x - eye[0])
    h = y - eye[1]
    groups = dict(zip(head['vertex_group_names'], head['vertex_groups'] > .5))
    face = smooth(42, 91, z) * smooth(179, 205, y) * groups['skin_exterior']
    face *= 1 - smooth(12, 6, abs(h + 1)) * smooth(26, 17, abs(u - 31))
    protected = groups['upper_lip'] | groups['lower_lip'] | groups['nose_region'] | groups['ears']
    distance, _ = cKDTree(points[protected]).query(points)
    face *= smooth(.002, .015, distance)

    def oval(cx, cy, rx, ry):
        return np.exp(-((u - cx) / rx) ** 2 - ((h - cy) / ry) ** 2)

    cheek = oval(39, -35, 21, 21)
    hollow = oval(51, -54, 15, 21)
    jaw = oval(44, -91, 20, 20)
    temple = oval(59, 12, 14, 23)
    brow = oval(37, 15, 18, 12)
    trough = oval(28, -15, 16, 5)
    distance, length = folds(u, y, width, corner)
    furrow = np.exp(-(distance / 4.1) ** 2) * length
    pad = np.exp(-((distance - 7) / 7.3) ** 2) * length
    dx = np.sign(x - eye[0]) * (2.1 * jaw - 1.15 * temple - .75 * hollow - .8 * cheek)
    dy = -2.95 * cheek - 2.45 * hollow - 3.05 * jaw - 1.62 * brow - .93 * pad
    dz = -2.35 * cheek - 1.86 * hollow - 1.25 * temple + 1.75 * jaw - 1.12 * furrow + .78 * pad
    dz += 1.34 * oval(32, -10, 15, 4.5) - 1.09 * trough - .81 * brow
    return points + np.column_stack((dx, dy, dz)) * (.001 * change * face[:, None])


def skin_maps(head, points, folder, change, seed):
    """Adjust the clean source maps once, before packing. Never use an older render as input."""
    if not change:
        return
    dermis, relief = folder / 'Dermis.png', folder / 'Relief.png'
    with Image.open(dermis) as image:
        color = np.array(image, 'f')
    with Image.open(relief) as image:
        height = np.array(image, 'f')
    size = len(height)
    skin = Skin(head, points, size)
    eye, width, corner = contours(head, points)
    x, y, z = (skin.xyz * 1000).T
    u = abs(x - eye[0])
    h = y - eye[1]
    front = smooth(50, 93, z) * smooth(175, 206, y) * smooth(378, 342, y)
    mask = front * smooth(.9, .18, skin.weight('upper_lip') + skin.weight('lower_lip'))
    orbit = np.hypot((u - 31) / 18, (h + 1) / 9)
    mask *= smooth(.72, 1.22, orbit)
    mask *= 1 - .92 * smooth(9, 3, abs(h - 16)) * smooth(58, 46, u) * smooth(5, 15, u)
    mask *= 1 - smooth(18, 10, u) * smooth(251, 257, y) * smooth(268, 258, y)
    distance, length = folds(u, y, width, corner)
    fold = np.exp(-(distance / 2.1) ** 2) * length
    trough = np.exp(-((h + 14 - .012 * (u - 32) ** 2) / 3.4) ** 2 - ((u - 30) / 14) ** 2)
    rows = (skin.y, skin.x)
    pigment = color[rows]
    detail = height[rows]
    if change < 0:
        wide = cv.GaussianBlur(color, (0, 0), size / 160)[rows]
        fine = cv.GaussianBlur(color, (0, 0), size / 940)[rows]
        weight = -change * mask * smooth(42, 108, pigment[:, 0])
        pigment += (.46 * (wide - fine) + .12 * (fine - pigment)) * weight[:, None]
        pigment += weight[:, None] * ([3, 1, 0] + (fold * 7 + trough * 10)[:, None])
        detail += (132 - detail) * weight * .27
    else:
        rng = np.random.default_rng(seed)
        lines = np.zeros_like(u)
        phase = rng.uniform(-np.pi, np.pi)
        jitter = .29 * np.sin(.64 * x + .19 * y + phase) + .11 * np.sin(1.71 * y + x)
        for i, level in enumerate((29, 36, 44, 51)):
            bend = .0024 * u ** 2 + 1.4 * np.sin(.122 * x + i * .8 + phase) + rng.uniform(-1.3, 1.3)
            line = h - level - bend + jitter
            taper = smooth(44 - i, 19, u) * (.59 + .24 * np.cos(.36 * x + i))
            lines += np.exp(-(line / .49) ** 2) * taper
        for i, slope in enumerate((-.8, -.52, -.29, .02, .38)):
            branch = h + 2.8 - slope * (u - 42) + jitter + .56 * np.sin(u * .57 + i)
            taper = smooth(41, 47, u) * smooth(64 - i, 50, u)
            lines += np.exp(-(branch / .43) ** 2) * taper * .86
        for i in (0, 1, 2):
            arc = h + 11.6 + i * 2.4 - .014 * (u - 31) ** 2 + jitter
            lines += np.exp(-(arc / .48) ** 2 - ((u - 32) / 12) ** 2) * (.8 - .14 * i)
        lines += np.exp(-((u - 3.8 - .09 * (h - 12) + jitter) / .62) ** 2 - ((h - 16) / 8) ** 2) * .81
        lines += .38 * np.exp(-((distance + jitter) / .85) ** 2) * length
        lower = u - width - 3 - (corner - y) * .13 + jitter
        lines += .55 * np.exp(-(lower / 1.1) ** 2 - ((y - corner + 10) / 11) ** 2)
        grain = rng.standard_normal(height.shape, dtype='f')
        mottling = cv.GaussianBlur(grain, (0, 0), size / 310)[rows] * 26
        marks = cv.GaussianBlur((grain > 3.64).astype('f'), (0, 0), size / 820)[rows]
        spots = np.minimum(1, marks * 61) * smooth(17, 45, u)
        weight = change * mask
        pigment += weight[:, None] * (mottling[:, None] * [3, 3.4, 3] - spots[:, None] * [24, 25, 19])
        pigment *= 1 - (weight * (.17 * lines + .064 * fold + .08 * trough))[:, None]
        pigment += weight[:, None] * [-5, -1, 1]
        detail += weight * (.23 * (detail - 132) - 83 * lines - 18 * fold)
    color[rows] = pigment
    height[rows] = detail
    for path, data in [(dermis, color), (relief, height)]:
        Image.fromarray(np.uint8(np.clip(np.rint(data), 0, 255))).save(path)
