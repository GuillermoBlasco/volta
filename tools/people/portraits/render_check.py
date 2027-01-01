"""Measure finished Cycles renders against the photographs from the same cameras."""

from dataclasses import dataclass

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from fit import SIZE, project
from parts import ACCESSORIES, BACKGROUND, HAIR, SKIN, rendered

WIDTH = 896
ANGLES = np.arange(-177, 181, 3)
SECTORS = {
    'crown': (-30, 30), 'upper_left': (-75, -30), 'upper_right': (30, 75), 'side_left': (-120, -75),
    'side_right': (75, 120), 'lower_left': (-150, -120), 'lower_right': (120, 150),
}
COLUMNS = ['Photo', 'Render', 'Outlines: photo red, render blue', 'Color, light removed', 'Landmarks: to photo, x4',
           'Largest error: photo', 'Largest error: render']


@dataclass
class View:
    """One photograph with its solved camera. Coordinates and the visible mask use the 448-pixel crop.

    shift is the expected landmark offset between the baked expression and the one in this photograph.
    """
    name: str
    source: str
    photo: np.ndarray
    pixels: np.ndarray
    sigma: np.ndarray
    camera: np.ndarray
    shift: np.ndarray
    visible: np.ndarray


def regions(head, indices):
    """Subject-relative face regions with enough landmarks to measure."""
    groups = dict(zip(head['vertex_group_names'].tolist(), head['vertex_groups']))
    masks = {name.removesuffix('_region'): groups[name][indices] > .5 for name in groups if name.endswith('_region')}
    return {name: mask for name, mask in masks.items() if mask.sum() >= 8}, groups['hockey_mask'] > .5


def facing(head, vertices, camera):
    """Select vertices on the near side of the head. The detector only guesses the far side."""
    a, b, c = vertices[head['triangles']].transpose(1, 0, 2)
    normal = np.zeros_like(vertices)
    np.add.at(normal, head['triangles'], np.cross(b - a, c - a)[:, None, :])
    toward = np.linalg.solve(camera[:, :3], -camera[:, 3]) - vertices
    return (normal * toward).sum(1) > .15 * np.linalg.norm(normal, axis=1) * np.linalg.norm(toward, axis=1)


def on_skin(mask, pixels):
    """Look up 448-pixel landmarks in a full-size mask. Allow 2 pixels at its edge for the jaw line."""
    near = cv.dilate(mask.astype('uint8'), np.ones((9, 9)))
    x, y = np.clip(np.rint((pixels + .5) * WIDTH / SIZE - .5), 0, WIDTH - 1).astype(int).T
    return near[y, x] > 0


def opaque(path):
    b, g, r, a = cv.imread(str(path), cv.IMREAD_UNCHANGED).astype('f').transpose(2, 0, 1)
    return (np.dstack((r, g, b)) * (a / 255)[..., None] + 128 * (1 - a / 255)[..., None]).round().astype('uint8')


def edges(labels, center, up, hidden):
    """Distance in pixels from the face to the silhouette and hairline along each of ANGLES.

    Zero points to the crown and positive angles go clockwise. An edge outside the frame or behind an object is NaN.
    """
    width = len(labels)
    person = cv.morphologyEx((labels != BACKGROUND).astype('uint8'), cv.MORPH_CLOSE, np.ones((9, 9)))
    person = cv.morphologyEx(person, cv.MORPH_OPEN, np.ones((9, 9)))
    _, blobs, stats, _ = cv.connectedComponentsWithStats(person)
    person = blobs == 1 + stats[1:, cv.CC_STAT_AREA].argmax()
    hair = cv.morphologyEx((labels == HAIR).astype('uint8'), cv.MORPH_OPEN, np.ones((5, 5))) > 0
    hidden = cv.dilate(hidden.astype('uint8'), np.ones((17, 17))) > 0
    radius = np.arange(0, 1.5 * width, .5)
    angle = np.radians(ANGLES)[:, None]
    direction = np.cos(angle) * up + np.sin(angle) * [-up[1], up[0]]
    x, y = np.rint(center[:, None, None] + direction.T[:, :, None] * radius).astype(int)
    inside = (np.minimum(x, y) >= 0) & (np.maximum(x, y) < width)
    limit = inside.sum(1) - 1
    x, y = np.clip(x, 0, width - 1), np.clip(y, 0, width - 1)
    line = np.arange(len(ANGLES))

    def measured(index, found):
        good = found & (index < limit - 4) & ~hidden[y[line, index], x[line, index]]
        return np.where(good, radius[index], np.nan)

    solid = person[y, x] & inside
    outer = len(radius) - 1 - solid[:, ::-1].argmax(1)
    strands = hair[y, x] & inside
    hairline = measured(strands.argmax(1), strands.any(1) & (labels[y, x][:, 0] == SKIN) & (abs(ANGLES) <= 60))
    return {'silhouette': measured(outer, solid.any(1)), 'hairline': hairline}


def outline(photo, render, guess, millimetres):
    """Median render-minus-photo distance per sector, with the segmenter's own error on the same render."""
    rows = [(name, 'silhouette', (ANGLES >= low) & (ANGLES <= high)) for name, (low, high) in SECTORS.items()]
    rows.append(('hairline', 'hairline', abs(ANGLES) <= 60))
    report = {}
    for name, edge, sector in rows:
        difference = (render[edge] - photo[edge])[sector]
        error = (guess[edge] - render[edge])[sector]
        if min(np.isfinite(difference).sum(), np.isfinite(error).sum()) * 2 >= sector.sum():
            report[name] = {'mm': round(float(np.nanmedian(difference) * millimetres), 1),
                            'mask_error_mm': round(float(np.nanmedian(abs(error)) * millimetres), 1)}
    return report


def relit(lab, mask):
    """Remove broad light and exposure, but keep features smaller than about a cheek."""
    weight = mask.astype('f')
    blur = cv.GaussianBlur(lab * weight[..., None], (0, 0), WIDTH / 20)
    return lab - blur / np.maximum(cv.GaussianBlur(weight, (0, 0), WIDTH / 20), 1e-3)[..., None]


def closeup(image, middle, span):
    """Cut a square in 448-pixel coordinates at the full resolution of the image."""
    scale = len(image) / SIZE
    side = max(8, int(round(span * scale)))
    x, y = (middle + .5) * scale - .5
    return cv.getRectSubPix(image, (side, side), (float(x), float(y)))


def inspect(view, folder, detect, label, head, indices, vertices, focal):
    """Return the measurements, landmark offsets and board images for one view."""
    areas, face = regions(head, indices)
    render = opaque(folder / f'{view.name}.png')
    marks = detect(render)
    sigma = np.sqrt(np.maximum(marks['landmarks_variances'][:, 0], .25))
    offset = marks['landmarks_pixel'] - view.pixels - view.shift
    photo = cv.resize(view.photo, (WIDTH, WIDTH), interpolation=cv.INTER_AREA)
    exact = rendered(folder / f'{view.name}-parts.png')
    visible = cv.resize(view.visible.astype('uint8'), (WIDTH, WIDTH), interpolation=cv.INTER_NEAREST) > 0
    seen = label(view.photo, WIDTH) if label else None
    scale = WIDTH / SIZE
    near = facing(head, vertices, view.camera)[indices]
    good = face[indices] & near & (sigma < 4) & (view.sigma < 4) & on_skin(visible, view.pixels)
    good &= on_skin(exact == SKIN, marks['landmarks_pixel'])
    if label:
        good &= on_skin(seen == SKIN, view.pixels)
    if good.sum() < 80:
        raise ValueError(f'{view.source}: too few visible landmarks on the render. Check the view in {view.name}.png.')
    length = np.linalg.norm(offset, axis=1)
    report = {'source': view.source, 'landmarks': int(good.sum()), 'median_px': round(float(np.median(length[good])), 2),
              'p90_px': round(float(np.percentile(length[good], 90)), 2), 'regions': {}}
    for name, mask in areas.items():
        mask = mask & good
        if mask.sum() >= 8:
            x, y = offset[mask].mean(0)
            report['regions'][name] = {'median_px': round(float(np.median(length[mask])), 2), 'x': round(float(x), 2), 'y': round(float(y), 2)}

    hull = np.zeros((WIDTH, WIDTH), 'uint8')
    cv.fillConvexPoly(hull, cv.convexHull(np.rint((view.pixels[good] + .5) * scale - .5).astype('i')), 1)
    skin = (cv.erode(hull, np.ones((9, 9))) > 0) & visible & (exact == SKIN)
    traced = cv.cvtColor(photo, cv.COLOR_RGB2BGR)
    if label:
        skin &= seen == SKIN
        middle, depth = project(vertices[face].mean(0, keepdims=True), view.camera)
        above, _ = project(vertices[face].mean(0, keepdims=True) + [[0, .05, 0]], view.camera)
        up = (above - middle)[0] / np.linalg.norm(above - middle)
        center = (middle[0] + .5) * scale - .5
        hidden = ~visible | (seen == ACCESSORIES)
        nothing = np.zeros_like(hidden)
        report['outline'] = outline(edges(seen, center, up, hidden), edges(exact, center, up, nothing),
                                    edges(label(render, WIDTH), center, up, nothing), 1000 * depth[0] / (focal * WIDTH))
        for labels, color in ((seen, (60, 60, 240)), (exact, (250, 170, 40))):
            for mask in (labels != BACKGROUND, labels == HAIR):
                smooth = cv.morphologyEx(mask.astype('uint8'), cv.MORPH_OPEN, np.ones((7, 7)))
                cv.drawContours(traced, cv.findContours(smooth, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_NONE)[0], -1, color, 3, cv.LINE_AA)
    lab = [relit(cv.cvtColor(image.astype('f') / 255, cv.COLOR_RGB2LAB), skin) for image in (photo, render)]
    difference = np.linalg.norm(lab[1] - lab[0], axis=2)
    report['color_difference'] = round(float(difference[skin].mean()), 1)

    heat = cv.applyColorMap(np.clip(difference * 255 / 40, 0, 255).astype('uint8'), cv.COLORMAP_TURBO)
    heat[~skin] = cv.cvtColor(photo, cv.COLOR_RGB2BGR)[~skin] // 5
    arrows = cv.cvtColor(render, cv.COLOR_RGB2BGR) // 2
    for start, move in zip((view.pixels + offset)[good] * scale, offset[good] * scale):
        cv.arrowedLine(arrows, np.rint(start).astype(int).tolist(), np.rint(start - 4 * move).astype(int).tolist(), (80, 255, 255), 2, cv.LINE_AA, tipLength=.25)
    worst = max(report['regions'], key=lambda name: report['regions'][name]['median_px'])
    report['largest_error'] = worst
    points = view.pixels[areas[worst] & good]
    span = max(72, 1.5 * np.ptp(points, axis=0).max())
    crops = [closeup(image, (points.min(0) + points.max(0)) / 2, span) for image in (view.photo, render)]
    panels = [photo, render, traced[..., ::-1], heat[..., ::-1], arrows[..., ::-1], *crops]
    return report, np.where(good[:, None], offset, np.nan), panels


def shared(offsets, views, head, indices, vertices):
    """Find one 3D move per region that explains the offsets in all views.

    The move runs from the photos to the render in millimetres. Agreement is the share of the squared error it explains.
    """
    combined = {}
    for name, mask in regions(head, indices)[0].items():
        rows, targets, seen = [], [], 0
        for offset, view in zip(offsets, views):
            used = mask & np.isfinite(offset[:, 0])
            if used.sum() < 8:
                continue
            seen += 1
            uv, depth = project(vertices[indices[used]], view.camera)
            rows.append(((view.camera[None, :2, :3] - uv[:, :, None] * view.camera[2, :3]) / depth[:, None, None] / 1000).reshape(-1, 3))
            targets.append(offset[used].ravel())
        if seen < 2:
            continue
        design, target = np.concatenate(rows), np.concatenate(targets)
        normal = design.T @ design
        move = np.linalg.solve(normal + np.eye(3) * .02 * np.trace(normal), design.T @ target)
        explained = 1 - ((target - design @ move) ** 2).sum() / (target ** 2).sum()
        combined[name] = {'views': seen, **dict(zip(('subject_left_mm', 'up_mm', 'forward_mm'), move.round(2).tolist())),
                          'agreement': round(float(max(0, explained)), 2)}
    return dict(sorted(combined.items(), key=lambda item: -np.linalg.norm(list(item[1].values())[1:4])))


def board(reports, panels, path, cell=340, limit=6):
    """Show the views with the largest landmark errors, worst first."""
    order = sorted(range(len(reports)), key=lambda i: -reports[i]['median_px'])[:limit]
    line = cell // 11
    font = ImageFont.load_default(size=line * .62)
    sheet = Image.new('RGB', (len(COLUMNS) * (cell + 2), line + len(order) * (cell + line + 4)), '#1f2226')
    draw = ImageDraw.Draw(sheet)
    for i, title in enumerate(COLUMNS):
        draw.text((i * (cell + 2) + 8, line // 2), title, fill='#f1f0ed', font=font, anchor='lm')
    for j, index in enumerate(order):
        report, top = reports[index], line + j * (cell + line + 4)
        for i, image in enumerate(panels[index]):
            method = Image.Resampling.LANCZOS if len(image) > cell else Image.Resampling.BICUBIC
            sheet.paste(Image.fromarray(image).resize((cell, cell), method), (i * (cell + 2), top))
        far = sorted(report.get('outline', {}).items(), key=lambda item: -abs(item[1]['mm']) / (1 + item[1]['mask_error_mm']))
        words = [str(report['source']), f"landmarks {report['median_px']} px", f"worst {report['largest_error']} {report['regions'][report['largest_error']]['median_px']} px",
                 f"color {report['color_difference']}", *(f"{name} {value['mm']:+} ±{value['mask_error_mm']} mm" for name, value in far[:4])]
        draw.text((8, top + cell + line // 2), '   ·   '.join(words).replace('_', ' '), fill='#c9cdd2', font=font, anchor='lm')
    sheet.save(path)


def check(views, folder, detect, label, head, indices, vertices, focal, path):
    """Score every view, save one board and return the report."""
    results = [inspect(view, folder, detect, label, head, indices, vertices, focal) for view in views]
    reports, offsets, panels = zip(*results)
    board(reports, panels, path)
    summary = {'crop_px': SIZE, 'views': {view.name: report for view, report in zip(views, reports)}}
    if len(views) > 1:
        summary['shared_moves'] = shared(offsets, views, head, indices, vertices)
    return summary
