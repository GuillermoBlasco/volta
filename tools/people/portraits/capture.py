"""Turn several views of one person into a private, static Blender study and Cycles stills."""

import argparse
from contextlib import ExitStack
from functools import partial
from hashlib import sha256
import json
from pathlib import Path
from shutil import copyfile
import subprocess
import tempfile
from zipfile import ZipFile

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

from aging import age_change, shape, skin_maps
from fit import DEFAULT_FOCAL, SIZE, compare, expression, fit, intrinsics, observations, predictor, project, still
from geometry import face_quality
from parts import MODEL, segmenter
from render_check import View, check as check_renders
from surface import atlas, visibility


PHOTOS = {'.png', '.jpeg', '.jpg', '.webp', '.tif', '.tiff'}


def crop(rgb, box):
    x, y, width = box
    if not (type(width) is int and 0 <= x < rgb.shape[1] and 0 <= y < rgb.shape[0] and 128 <= width <= 8192):
        raise ValueError(f'Invalid head crop {box}. Use [center x, center y, width] in upright image pixels.')
    return cv.getRectSubPix(rgb, (width, width), (x - .5, y - .5))


def centered(rgb, locate, head, indices):
    """For one subject near the center, expand an eye-to-chin measurement to a head crop."""
    h, w = rgb.shape[:2]
    box = [w // 2, h // 2, min(h, w, 8192)]
    marks = locate(crop(rgb, box))
    xy = marks['landmarks_pixel']
    uncertainty = np.sqrt(np.maximum(0, marks['landmarks_variances'][:, 0]))
    if np.median(uncertainty) > 6:
        raise ValueError('No clear centered face. Crop the photo or supply the face center and width in a recipe.')
    points = head['template_vertex_positions'][indices]
    eye = xy[(abs(points[:, 1] - .304) < .01) & (points[:, 2] > .09)].mean(0)
    chin = xy[(points[:, 1] < .195) & (points[:, 2] > .08)].mean(0)
    size = int(round(2.64 * np.linalg.norm(eye - chin) * box[2] / SIZE))
    middle = [np.mean(np.percentile(xy[:, 0], [3, 97])), eye[1]]
    center = np.rint(box[:2] + (np.array(middle) / SIZE - .5) * box[2]).astype(int)
    return [int(center[0]), int(center[1]), min(size, round(box[2] * 1.12))]


def frames(source, recipe, count, locate, head, indices):
    with ExitStack() as stack:
        video = archive = None
        if source.is_dir():
            available = sorted(p.name for p in source.iterdir() if p.suffix.lower() in PHOTOS and p.is_file() and not p.is_symlink())
        elif source.suffix.lower() == '.zip':
            archive = stack.enter_context(ZipFile(source))
            available = sorted(p for p in archive.namelist() if Path(p).suffix.lower() in PHOTOS and not p.startswith('__MACOSX/'))
        else:
            video = cv.VideoCapture(str(source))
            stack.callback(video.release)
            fps = video.get(cv.CAP_PROP_FPS)
            duration = video.get(cv.CAP_PROP_FRAME_COUNT) / fps if fps else 0
            if not video.isOpened() or duration <= 0:
                raise ValueError('Use a folder of photos, a ZIP or a readable video with a known duration.')
            available = np.linspace(0, duration * .95, count).round(3).tolist()
        check = recipe.get('check')
        views = recipe.get('views', [[name] for name in available if not check or name != check[0]])
        if not 2 <= len(views) <= 24:
            raise ValueError('Select 2–24 different head views. Put the sharpest frontal photo first.')
        requests = [*views, check] if check else views
        if any(not isinstance(view, list) or len(view) not in (1, 4) for view in requests):
            raise ValueError('Each view needs [source] or [source, center x, center y, width].')
        seen = set()
        crops, selected = [], []
        for name, *box in requests:
            if video is not None:
                if not isinstance(name, (float, int)) or not 0 <= name < duration:
                    raise ValueError(f'Video timestamp {name} is outside the clip.')
                if not video.set(cv.CAP_PROP_POS_MSEC, name * 1000):
                    raise ValueError(f'Cannot seek to {name} seconds.')
                ok, frame = video.read()
                if not ok:
                    raise ValueError(f'Cannot read frame at {name} seconds.')
                rgb = cv.cvtColor(frame, cv.COLOR_BGR2RGB)
            else:
                if name not in available:
                    raise ValueError(f'Choose a photo inside the source: {name}')
                with (archive.open(name) if archive else (source / name).open('rb')) as stream, Image.open(stream) as image:
                    rgb = np.asarray(ImageOps.exif_transpose(image).convert('RGB'))
            key = sha256(rgb).digest()
            if key in seen:
                raise ValueError(f'Repeated input {name}. The check must be a separate view.')
            seen.add(key)
            if not box:
                box = centered(rgb, locate, head, indices)
            crops.append(crop(rgb, box))
            selected.append([name, *box])
        held_out = None
        if check:
            recipe['check'] = selected.pop()
            held_out = crops.pop()
        recipe['views'] = selected
        return crops, held_out


def style_options(style):
    limits = {'lid': (-1, 1), 'lines': (0, 1), 'width': (.8, 1.2), 'grey': (0, 1), 'melanin': (0, 1),
              'flyaways': (0, 4), 'density': (0, 2), 'seed': (0, 2**32 - 1), 'makeup': (0, 1), 'teeth': (0, 1),
              'lipstick': (0, 1), 'lower_teeth_mm': (-4, 2), 'oral_shadow': (0, 1),
              'rounding': (0, 1), 'pupil': (.4, .72), 'gaze': (-25, 25), 'retouch': (0, 1),
              'resting_smile': (0, 1), 'portrait_yaw': (-35, 35), 'volume': (.4, 1.2)}
    colours = {'skin': (1, 255), 'iris': (0, 4), 'fibre': (0, 1)}
    for key, value in style.items():
        if key in ('hair', 'beard', 'drops') and isinstance(value, bool):
            continue
        if key == 'hair' and value in ('ponytail', 'waves'):
            continue
        if key == 'beard' and value == 'trimmed':
            continue
        if key == 'drops' and value == 'crystal':
            continue
        if key == 'outfit' and value in ('suit', 'crewneck', 'evening', 'crosswaist'):
            continue
        if key == 'lighting' and value in ('studio', 'stage', 'softbox', 'cinema'):
            continue
        if key in limits and type(value) in (float, int):
            low, high = limits[key]
            if low <= value <= high and (key != 'seed' or type(value) is int):
                continue
        if key in colours and isinstance(value, list) and len(value) == 3:
            low, high = colours[key]
            if all(type(channel) in (float, int) and low <= channel <= high for channel in value):
                continue
        raise ValueError(f'Invalid style setting: {key} = {value}.')
    if 'volume' in style and style.get('hair', True) is not True:
        raise ValueError('Only swept hair has a volume setting. Remove volume or set hair to true.')
    return style


def fitting_views(recipe, photos, observed, result, points, indices):
    """Pair each fitting photo with its camera and the landmark offset caused by the chosen expression."""
    masks = visibility(recipe.get('occlusions', []), len(photos))
    views = []
    for i, (photo, camera, own) in enumerate(zip(photos, result['cameras'], result['vertices'])):
        shift = project(points[indices], camera)[0] - project(own[indices], camera)[0]
        visible = masks.get(i + 1, np.ones((SIZE, SIZE))) > .5
        views.append(View(f'Fit-{i + 1}', str(recipe['views'][i][0]), photo, observed['target'][i], observed['sigma'][i], camera, shift, visible))
    return views


def prepare(source, recipe, count, cache, directory, ages=None, tune=False):
    """Solve once. Each output starts from the same expression, geometry and source textures.

    Returns the head model and, for each output, its folder, the views to score and a function that scores their renders.
    With tune, the views are the fitting photos and the reserved photo stays unmeasured.
    """
    style = style_options(recipe.get('style', {}))
    if ages and len(set(ages)) != len(ages):
        raise ValueError('Choose distinct target ages.')
    targets = [{'age': age} for age in ages] if ages else [{}]
    changes = [age_change(recipe | target) for target in targets]
    if type(recipe.get('neutral', False)) is not bool:
        raise ValueError('Set neutral to true or false.')
    if recipe.get('neutral') and ('expression_mix' in recipe or style.get('resting_smile')):
        raise ValueError('Remove expression_mix and resting_smile for a neutral study.')
    focal = recipe.get('focal', DEFAULT_FOCAL)
    if type(focal) not in (int, float) or not .8 <= focal <= 100:
        raise ValueError('Set focal between 0.8 and 100 crop widths.')
    predictions = cache / 'prediction/v4_0'
    model = cache / 'models/v4_0/gnm_head.npz'
    head = np.load(model, allow_pickle=False)
    detect, metadata = predictor(predictions / 'landmarks/head/vit_large')
    indices = np.array(metadata['landmark_indices'])
    images, check = frames(source, recipe, count, detect, head, indices)
    observed = observations(images, predictions, detect, indices)
    result = fit(head, **observed, focal=focal)
    points = result['neutral'] if recipe.get('neutral') else expression(result['vertices'], recipe)
    base = still(head, points, recipe)
    summary = {'fit_median_px': np.median(result['residual'], axis=1).round(3).tolist()}
    if 'source_age' in recipe or recipe.get('neutral'):
        summary['source_mesh'] = face_quality(head, base, repair=True)
    pigment = atlas(head, result, images, directory, style, occlusions=recipe.get('occlusions', []))
    seed = int.from_bytes(sha256(images[0]).digest()[:4])
    label = segmenter(cache / MODEL) if (cache / MODEL).exists() else None
    if not label:
        print(f'No segmentation model at {cache / MODEL}. The hair outline will not be measured.')
    score = partial(check_renders, detect=detect, label=label, head=head, indices=indices, focal=focal)
    studies = []
    marks = None
    for target, change in zip(targets, changes, strict=True):
        settings = recipe | target
        folder = directory
        if len(targets) > 1:
            folder = directory / str(target['age'])
            folder.mkdir(mode=0o700)
            for name in ('Dermis.png', 'Relief.png'):
                copyfile(directory / name, folder / name)
        vertices = shape(head, base, change)
        report = summary.copy()
        if 'source_mesh' in summary:
            report['output_mesh'] = face_quality(head, vertices)
        skin_maps(head, base, folder, change, seed)
        data = {'points': vertices, 'pigment': pigment, 'recipe': json.dumps(settings), 'focal': focal, 'age_change': change}
        views = fitting_views(recipe, images, observed, result, points, indices) if tune else []
        if check is not None and not tune:
            if marks is None:
                marks = detect(check)
            data['validation'], report['held_out'] = compare(head, vertices, indices, marks, focal)
            Image.fromarray(check).save(folder / 'Reference.png')
            if not change:
                sigma = np.sqrt(np.maximum(marks['landmarks_variances'][:, 0], .25))
                views = [View('Check', str(recipe['check'][0]), check, marks['landmarks_pixel'], sigma,
                              intrinsics(focal) @ data['validation'], np.zeros((len(indices), 2)), np.ones((SIZE, SIZE), bool))]
        for view in views:
            data[view.name] = np.linalg.solve(intrinsics(focal), view.camera)
        np.savez(folder / 'fit.npz', **data)
        (folder / 'recipe.json').write_text(json.dumps(settings, indent=2) + '\n')
        (folder / 'measurements.json').write_text(json.dumps(report, indent=2) + '\n')
        studies.append((folder, views, partial(score, views, vertices=vertices)))
    if len(targets) > 1:
        for name in ('Dermis.png', 'Relief.png'):
            (directory / name).unlink()
    return model, studies


def comparison(folder):
    with Image.open(folder / 'Reference.png') as photo, Image.open(folder / 'Comparison.png') as render:
        size = min(photo.width, render.width, 1600)
        strip = max(40, size // 11)
        board = Image.new('RGB', (2 * size + 2, size + strip), '#1f2226')
        draw = ImageDraw.Draw(board)
        font = ImageFont.load_default(size=strip // 2)
        for left, label, image in [(0, 'Held-out photo', photo), (size + 2, 'Cycles render', render)]:
            draw.text((left + strip // 3, strip // 2), label, fill='#f1f0ed', font=font, anchor='lm')
            board.paste(image.resize((size, size), Image.Resampling.LANCZOS), (left, strip))
        board.save(folder / 'Side-by-side.png')


def render(args, model, folder, views, fixed):
    script = Path(__file__).with_name('portrait.py').resolve()
    subprocess.run([args.blender, '-b', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1',
                    '-P', str(script), '--', str(folder.resolve()), '--model', str(model.resolve()),
                    '--size', str(args.size), '--samples', str(args.samples), '--views', *views,
                    *([] if fixed is None else ['--fixed', *fixed])], check=True)
    for name in ['Character.blend', *(view + '.png' for view in views), *(f'Views/{view}-parts.png' for view in fixed or [])]:
        if not (folder / name).stat().st_size:
            raise ValueError(f'Empty Blender output: {name}')
    if 'Comparison' in views:
        comparison(folder)
    for name in ('Dermis.png', 'Relief.png', 'fit.npz'):
        (folder / name).unlink()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('source', type=Path, help='Photo directory, ZIP or short single-person video')
    cli.add_argument('output', type=Path, help='New directory for the packed scene and stills')
    cli.add_argument('--recipe', type=Path)
    cli.add_argument('--source-age', type=int, help='Age in the source images, in whole years (18–90)')
    cli.add_argument('--age', type=int, nargs='+', help='One or more target ages (18–90). Requires a source age.')
    cli.add_argument('--neutral', action='store_true', help='Use the fitted identity without expression or added smile')
    cli.add_argument('--portrait-only', action='store_true', help='Keep the packed scene but render only Portrait.png')
    cli.add_argument('--tune', action='store_true', help='Skip the stills and score quick renders against the fitting photos only')
    cli.add_argument('--cache', type=Path, default=Path.home() / '.cache/gnm')
    cli.add_argument('--frames', type=int, default=6, choices=range(2, 25))
    cli.add_argument('--blender', default='blender')
    cli.add_argument('--size', type=int, default=1600, help='Output height in pixels')
    cli.add_argument('--samples', type=int, default=48)
    args = cli.parse_args()
    if args.tune and (args.portrait_only or args.age):
        cli.error('Use --tune without --portrait-only or --age.')
    if args.output.exists() or args.output.is_symlink():
        cli.error('Choose a new output directory. Existing portraits are never overwritten.')
    if not 256 <= args.size <= 8192 or not 1 <= args.samples <= 4096:
        cli.error('Use 256–8192 pixels and 1–4096 samples.')
    if not args.source.exists():
        cli.error(f'No photo directory, ZIP or clip at {args.source}.')
    args.output.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(dir=args.output.parent) as temp:
        folder = Path(temp)
        recipe = json.loads(args.recipe.read_text()) if args.recipe else {}
        if args.source_age is not None:
            recipe['source_age'] = args.source_age
        if args.neutral:
            recipe['neutral'] = True
            recipe.pop('expression_mix', None)
            recipe.get('style', {}).pop('resting_smile', None)
        try:
            if args.tune and age_change(recipe):
                raise ValueError('Remove age from the recipe before tuning. The photos only show the source age.')
            model, studies = prepare(args.source, recipe, args.frames, args.cache, folder, args.age, args.tune)
        except ValueError as error:
            cli.error(str(error))
        stills = [] if args.tune else ['Portrait']
        if not args.tune and not args.portrait_only:
            stills += ['Front', 'Profile', 'Full', *(['Comparison'] if 'check' in recipe else [])]
        for output, views, score in studies:
            render(args, model, output, stills, None if args.portrait_only else [view.name for view in views])
            if views and not args.portrait_only:
                report = json.loads((output / 'measurements.json').read_text())
                report['render'] = score(output / 'Views', path=output / ('Tuning.png' if args.tune else 'Check.png'))
                (output / 'measurements.json').write_text(json.dumps(report, indent=2) + '\n')
        folder.rename(args.output)
    print(f'Finished: {args.output}')


if __name__ == '__main__':
    main()
