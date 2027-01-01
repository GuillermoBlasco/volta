"""Compare two sets of renders with the same file names and cameras, and show what changed on one board."""

import argparse
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from parts import rendered

COLUMNS = ['Before', 'After', 'Change', 'Largest change: before', 'Largest change: after']
PARTS = ['background', 'skin', 'hair', 'clothes', 'accessories']
VISIBLE = 4


def load(path):
    """Return RGB on neutral grey and the coverage. An image without transparency has full coverage."""
    image = cv.imread(str(path), cv.IMREAD_UNCHANGED)
    if image is None:
        raise ValueError(f'Cannot read {path}.')
    image = image.astype('f') / np.iinfo(image.dtype).max
    alpha = image[..., 3:] if image.shape[2] == 4 else np.ones_like(image[..., :1])
    return image[..., 2::-1] * alpha + .5 * (1 - alpha), alpha[..., 0]


def compare(before, after):
    """Return the perceptual difference, its summary and the center and width of the largest changed area."""
    (old, old_cover), (new, new_cover) = before, after
    if old.shape != new.shape:
        raise ValueError(f'Render both sets at the same size. Found {old.shape[:2]} and {new.shape[:2]}.')
    change = np.linalg.norm(cv.cvtColor(new, cv.COLOR_RGB2LAB) - cv.cvtColor(old, cv.COLOR_RGB2LAB), axis=2)
    change = cv.GaussianBlur(change, (0, 0), len(change) / 900)
    person = np.maximum(old_cover, new_cover) > .5
    changed = (change > VISIBLE) & person
    moved = (old_cover > .5) != (new_cover > .5)
    summary = {'changed_percent': round(100 * float(changed.sum() / max(1, person.sum())), 2),
               'mean_change': round(float(change[person].mean()) if person.any() else 0, 2),
               'silhouette_percent': round(100 * float(moved.sum() / max(1, person.sum())), 2)}
    strength = cv.GaussianBlur(change * changed, (0, 0), len(change) / 40)
    y, x = np.unravel_index(strength.argmax(), strength.shape)
    return change, changed, summary, (float(x), float(y)) if changed.any() else None


def tally(changed, paths):
    """Split the changed area by part. Each share is a percentage of that part before or after the edit."""
    labels = [rendered(path) for path in paths]
    shares = {}
    for value, name in enumerate(PARTS[1:], 1):
        area = (labels[0] == value) | (labels[1] == value)
        if area.sum() > 200:
            shares[name] = round(100 * float((changed & area).sum() / area.sum()), 2)
    return shares


def folder_of_views(path):
    return path / 'Views' if (path / 'Views').is_dir() else path


def scores(path):
    """Read landmark scores per view and region, if the folder is a study with scored renders."""
    file = path / 'measurements.json'
    render = json.loads(file.read_text()).get('render') if file.exists() else None
    if not render:
        return {}
    return {(view, region): value['median_px'] for view, report in render['views'].items()
            for region, value in {'all': report, **report['regions']}.items()}


def board(rows, path, cell=380):
    line = cell // 12
    font = ImageFont.load_default(size=line * .62)
    sheet = Image.new('RGB', (len(COLUMNS) * (cell + 2), line + len(rows) * (cell + line + 4)), '#1f2226')
    draw = ImageDraw.Draw(sheet)
    for i, title in enumerate(COLUMNS):
        draw.text((i * (cell + 2) + 8, line // 2), title, fill='#f1f0ed', font=font, anchor='lm')
    for j, (caption, images) in enumerate(rows):
        top = line + j * (cell + line + 4)
        for i, image in enumerate(images):
            picture = Image.fromarray(np.clip(image * 255, 0, 255).round().astype('uint8'))
            picture.thumbnail((cell, cell)) if max(picture.size) > cell else None
            if i > 2:
                picture = picture.resize((cell, cell), Image.Resampling.BICUBIC)
            sheet.paste(picture, (i * (cell + 2) + (cell - picture.width) // 2, top))
        draw.text((8, top + cell + line // 2), caption, fill='#c9cdd2', font=font, anchor='lm')
    sheet.save(path)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('before', type=Path, help='Study or folder of PNG views')
    cli.add_argument('after', type=Path)
    cli.add_argument('board', type=Path, help='New PNG file. The numbers go in a JSON file beside it.')
    args = cli.parse_args()
    if args.board.suffix.lower() != '.png' or args.board.exists():
        cli.error('Choose a new PNG file for the board.')
    old, new = folder_of_views(args.before), folder_of_views(args.after)
    names = [p.stem for p in sorted(new.glob('*.png')) if not p.stem.endswith('-parts') and (old / p.name).exists()]
    if not names:
        cli.error('The two folders have no PNG views with the same names.')
    report, rows = {'views': {}}, []
    for name in names:
        images = [load(folder / f'{name}.png') for folder in (old, new)]
        try:
            change, changed, summary, center = compare(*images)
        except ValueError as error:
            cli.error(f'{name}: {error}')
        masks = [folder / f'{name}-parts.png' for folder in (old, new)]
        if all(mask.exists() for mask in masks):
            summary['parts_percent'] = tally(changed, masks)
        report['views'][name] = summary
        heat = cv.applyColorMap(np.clip(change * 255 / 30, 0, 255).astype('uint8'), cv.COLORMAP_TURBO)[..., ::-1] / 255
        heat = np.where(changed[..., None], heat, images[1][0] * .3)
        side = len(change) // 5
        crops = [cv.getRectSubPix(rgb, (side, side), center) if center else np.full((side, side, 3), .12) for rgb, _ in images]
        caption = f"{name}   ·   changed {summary['changed_percent']}%   ·   silhouette {summary['silhouette_percent']}%"
        caption += ''.join(f'   ·   {part} {share}%' for part, share in summary.get('parts_percent', {}).items())
        rows.append((summary['changed_percent'], caption, [images[0][0], images[1][0], heat, *crops]))
    before, after = scores(args.before), scores(args.after)
    if before and after:
        report['landmark_change_px'] = {f'{view} {region}': round(after[view, region] - before[view, region], 2)
                                        for view, region in before if (view, region) in after}
    rows.sort(key=lambda row: -row[0])
    board([row[1:] for row in rows[:8]], args.board)
    args.board.with_suffix('.json').write_text(json.dumps(report, indent=2) + '\n')
    for name, summary in report['views'].items():
        print(name, json.dumps(summary))
    overall = {key: value for key, value in report.get('landmark_change_px', {}).items() if key.endswith(' all')}
    if overall:
        print('Landmark error change in pixels. Negative is better:', json.dumps(overall))


if __name__ == '__main__':
    main()
