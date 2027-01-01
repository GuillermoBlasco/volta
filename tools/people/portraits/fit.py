"""Solve one static GNM Head identity with a separate camera and expression per observation."""

import json

import cv2 as cv
import numpy as np
from scipy.linalg import solve
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components


SIZE = 448
DEFAULT_FOCAL = 3.2


def predictor(folder):
    from ai_edge_litert.interpreter import Interpreter
    model = Interpreter(model_path=str(folder / 'model.tflite'), num_threads=1)
    metadata = json.loads((folder / 'metadata.json').read_text())
    run = model.get_signature_runner(metadata['default_signature'])
    size = metadata['roi_info']['roi_size']['width']
    task = metadata['signatures'][0]['tasks'][0]
    keys = task[task['name']]

    def infer(image):
        rgb = cv.resize(image, (size, size), interpolation=cv.INTER_AREA)
        return {key: value[0] for key, value in run(**{keys['image_key']: rgb[None]}).items()}

    return infer, keys


def observations(images, models, detect, indices):
    regress, _ = predictor(models / 'gmr' / 'head' / 'vit_large')
    points, sigmas, identities, expressions = [], [], [], []
    for i, image in enumerate(images):
        marks = detect(image)
        pose = regress(image)
        points.append(marks['landmarks_pixel'])
        sigmas.append(np.sqrt(np.maximum(marks['landmarks_variances'][:, 0], .25)))
        identities.append(pose['identity.coefficients'])
        expressions.append(pose['expression.coefficients'])
        print(f'View {i + 1}/{len(images)}: median uncertainty {np.median(sigmas[-1]):.2f} px', flush=True)
    return dict(indices=indices, target=np.array(points, float),
                sigma=np.array(sigmas, float), identities=np.array(identities, float),
                expressions=np.array(expressions, float))


def intrinsics(focal):
    """The focal length is relative to the width of the upright square, not the uncropped sensor.

    Landmarks count from the center of the first pixel, so the optical axis is half a pixel short of SIZE / 2.
    """
    middle = (SIZE - 1) / 2
    return np.array([[SIZE * focal, 0, middle], [0, SIZE * focal, middle], [0, 0, 1.]])


def camera(points, pixels, visible, focal, pose=None):
    lens = intrinsics(focal)
    world, image = points[visible], pixels[visible]
    if pose is None:
        ok, rotation, offset = cv.solvePnP(world, image, lens, None, flags=cv.SOLVEPNP_EPNP)
        if not ok:
            raise ValueError('Could not orient head. Check the crop and use just one face.')
    else:
        rotation, offset = pose
    ok, rotation, offset = cv.solvePnP(world, image, lens, None, rotation, offset, True)
    if not ok or offset[2, 0] <= 0:
        raise ValueError('Head is behind the camera. Check the view crop.')
    transform = lens @ np.column_stack((cv.Rodrigues(rotation)[0], offset))
    return transform, (rotation, offset)


def project(points, transform):
    p = points @ transform[:, :3].T + transform[:, 3]
    return p[:, :2] / p[:, 2:], p[:, 2]


def fit(head, indices, target, sigma, identities, expressions, focal=DEFAULT_FOCAL):
    """Alternate camera fits and robust regularized shape updates. Images need not share a camera."""
    groups = dict(zip(head['vertex_group_names'], head['vertex_groups']))
    skin = (groups['skin_exterior'][indices] > .5) & (head['template_vertex_positions'][indices, 1] > .18)
    center = groups['hockey_mask'][indices] > .5
    base = head['template_vertex_positions'].astype(float)
    identity = head['vertex_identity_basis'].reshape(len(identities[0]), -1).T.astype(float)
    expression = head['expression_basis'].reshape(len(expressions[0]), -1).T.astype(float)
    vertex = (indices[:, None] * 3 + np.arange(3)).ravel()
    design = np.column_stack((identity[vertex, :170], expression[vertex, :350]))
    prior = np.median(identities, axis=0)
    shared, local = prior.copy(), expressions.copy()
    cameras, poses = [], [None] * len(target)
    for step in range(10):
        common = base[indices] + (identity[vertex] @ shared).reshape(-1, 3)
        cameras = []
        lhs = np.eye(170) * 2.5
        rhs = 2.5 * (prior[:170] - shared[:170])
        corrections = []
        for i, (pixels, uncertainty) in enumerate(zip(target, sigma)):
            xyz = common + (expression[vertex] @ local[i]).reshape(-1, 3)
            mask = skin & (uncertainty < 4)
            if mask.sum() < 150:
                raise ValueError(f'View {i + 1}: only {mask.sum()} reliable landmarks. Check the face crop.')
            transform, poses[i] = camera(xyz, pixels, mask, focal, poses[i])
            cameras.append(transform)
            uv, z = project(xyz, transform)
            error = pixels - uv
            weight = skin / np.maximum(.8, uncertainty) / np.sqrt(1 + (error ** 2).sum(1) / 25)
            jac = (transform[None, :2, :3] - uv[:, :, None] * transform[2, :3]) / z[:, None, None]
            a = (jac * weight[:, None, None] @ design.reshape(-1, 3, 520)).reshape(-1, 520)
            normal = a.T @ a
            b = a.T @ (error * weight[:, None]).ravel()
            regularizer = 1.7
            normal[170:, 170:] += regularizer * np.eye(350)
            b[170:] += regularizer * (expressions[i, :350] - local[i, :350])
            update = solve(normal[170:, 170:], np.column_stack((normal[170:, :170], b[170:])), assume_a='pos')
            lhs += normal[:170, :170] - normal[:170, 170:] @ update[:, :-1]
            rhs += b[:170] - normal[:170, 170:] @ update[:, -1]
            corrections.append(update)
        if step == 9:
            break
        delta = solve(lhs, rhs, assume_a='pos')
        shared[:170] += delta
        for i, correction in enumerate(corrections):
            local[i, :350] += correction[:, -1] - correction[:, :-1] @ delta
    neutral = base + (identity @ shared).reshape(-1, 3)
    vertices = neutral + (local @ expression.T).reshape(len(local), -1, 3)
    projected = np.stack([project(v[indices], c)[0] for v, c in zip(vertices, cameras)])
    residual = np.linalg.norm(projected - target, axis=2)[:, center]
    print('Median central error per view (px on 448):', np.median(residual, axis=1).round(2))
    return dict(neutral=neutral, vertices=vertices, cameras=np.array(cameras), residual=residual)


def dental_arch(head, vertices, strength, rounding):
    """Adjust visible crowns individually; do not move the lips or change the measured smile."""
    groups = dict(zip(head['vertex_group_names'], head['vertex_groups'] > .5))
    quads = head['quads']
    teeth = quads[groups['teeth'][quads].all(axis=1)]
    edges = (teeth.ravel(), np.roll(teeth, 1, axis=1).ravel())
    graph = csr_matrix((np.ones(teeth.size), edges), shape=(len(vertices), len(vertices)))
    _, ids = connected_components(graph, directed=False)
    for tooth in np.unique(ids[groups['teeth']]):
        mask = ids == tooth
        points = vertices[mask] * 1000
        center = points.mean(axis=0)
        x, y, z = center
        if z < 94:
            continue
        upper = groups['upper_teeth_and_gums'][mask].all()
        angle = np.clip(x * .046, -1.32, 1.32)
        tangent = np.array([np.cos(angle), 0, -np.sin(angle)])
        across = (points - center) @ tangent
        distance = np.clip((points[:, 1] - y) * (-1 if upper else 1) / 4, 0, 1)
        expansion = .10 + .14 * distance ** 2
        if upper:
            root = np.clip((points[:, 1] - y) / 3, 0, 1)
            expansion += .14 * root + .072 * np.exp(-((abs(x) - 12) / 4.7) ** 2)
            down = np.interp(abs(x), [4, 11, 16, 21, 24, 28], [2.28, 1.94, .08, 3.32, 2.69, 0])
            points[:, 1] -= down * (.42 + .58 * distance - .47 * root) + .29 * (across / 3) ** 2 * distance
            points[:, 2] += 1.05 * np.exp(-((abs(x) - 18) / 8) ** 2) + .62 * root
            if rounding:
                edge = np.clip(np.abs(across) / (4.6 if abs(x) < 8 else 3.8), 0, 1)
                lift = np.interp(abs(x), [4, 11, 16, 20, 24], [.14, -.48, .54, .82, 1.38])
                points[:, 1] += rounding * (lift + 1.2 * edge ** 2) * distance
                expansion += rounding * (.052 * root - .092 * distance * edge ** 2)
        else:
            expansion += .055
            points[:, 1] -= np.interp(abs(x), [3, 9, 15, 22], [.63, .87, 2.04, 2.1])
        points += (across * expansion)[:, None] * tangent
        vertices[mask] += strength * (points / 1000 - vertices[mask])


def finish(head, vertices, lid, teeth=0, lower_teeth_mm=0, rounding=0):
    """Adjust lids and dental visibility on a copy before camera validation. Positive offsets raise the lower teeth."""
    groups = dict(zip(head['vertex_group_names'], head['vertex_groups'] > .5))
    points = vertices.copy()
    x, y, z = points.T
    def falloff(a, b, values):
        t = np.clip((values - a) / (b - a), 0, 1)
        return t * t * (3 - 2 * t)
    orbit = (np.abs(x) - .031) / .014
    edge = falloff(1.38, .56, abs(orbit)) * falloff(.017, .005, abs(y - .303)) * falloff(.091, .105, z) * groups['skin']
    closing = lid * edge
    y -= closing * (.00152 * np.tanh((y - .303) / .002) + .00019)
    x += .00095 * np.sign(x) * orbit * closing
    z += .00056 * closing
    y[groups['eyes']] -= lid * .00068
    if teeth:
        dental_arch(head, points, teeth, rounding)
    y[groups['lower_teeth_and_gums']] += lower_teeth_mm * .001
    return points


def resting_smile(head, points, amount):
    """Bring the two lip margins into contact for a slightly open smile, without scaling the jaw."""
    groups = dict(zip(head['vertex_group_names'], head['vertex_groups'] > .5))
    x, y, z = (points * 1000).T
    width = np.max(abs(x[groups['upper_lip']]))
    lateral = np.abs(x) / width
    spans = np.linspace(0, .86, 9)
    gap, seam = [], []
    for t in spans:
        near = abs(lateral - t) < .13
        top = y[near & groups['upper_lip']].min()
        bottom = y[near & groups['lower_lip']].max()
        gap.append(np.clip(top - bottom + .92, 0, 5))
        seam.append((top + bottom) / 2)
    height = y - np.interp(lateral, spans, seam)
    close = np.interp(lateral, spans, gap) * np.clip((1 - lateral) / .32, 0, 1)
    contact = np.where(groups['lower_lip'], .68, -.32) * np.exp(-((height / 9) ** 2))
    corners = np.exp(-((lateral - .88) / .52) ** 2 - (height / 16) ** 2)
    dimple = np.exp(-((lateral - 1.09) / .22) ** 2 - ((height - 5) / 8) ** 2)
    cheek = np.exp(-((lateral - 1.29) / .69) ** 2 - ((y - 274) / 21) ** 2)
    face = groups['skin'] * np.clip((z - 78) / 22, 0, 1)
    lift = 3.94 + .71 * np.tanh(x / 23)
    points[:, 0] += amount * .00131 * face * corners * np.tanh(x / 8)
    points[:, 1] += amount * .001 * face * (lift * corners + close * contact + 1.24 * cheek)
    points[:, 2] += amount * .001 * face * (.96 * cheek - 1.25 * dimple)
    points[:, 2] += amount * .00053 * close * groups['lower_lip'] * np.exp(-(height / 6) ** 2)


def expression(views, recipe):
    """Combine the fitted views of the same identity. A missing mix selects the first view."""
    if 'expression_mix' in recipe:
        weights = recipe['expression_mix']
        if (not isinstance(weights, list) or len(weights) != len(views) or
                not all(type(w) in (float, int) and 0 <= w <= 1 for w in weights) or abs(sum(weights) - 1) > 1e-6):
            raise ValueError('Use one nonnegative expression weight per fitting view, adding up to one.')
        return np.average(views, axis=0, weights=weights)
    return views[0]


def still(head, points, recipe):
    """Apply the manual corrections to a fitted expression. The input stays unchanged."""
    style = recipe.get('style', {})
    vertices = finish(head, points, style.get('lid', 0), style.get('teeth', 0),
                      style.get('lower_teeth_mm', 0), style.get('rounding', 0))
    if style.get('resting_smile'):
        resting_smile(head, vertices, style['resting_smile'])
    return vertices


def compare(head, measured, indices, marks, focal=DEFAULT_FOCAL):
    """Estimate only the check camera. Score different points from those used for its alignment."""
    groups = dict(zip(head['vertex_group_names'], head['vertex_groups']))
    visible = (groups['hockey_mask'][indices] > .5) & (marks['landmarks_variances'][:, 0] < 16)
    anchors = visible & (np.arange(len(indices)) % 3 == 0)
    score = visible & ~anchors
    if anchors.sum() < 40 or score.sum() < 80:
        raise ValueError('Too few visible landmarks for the check. Supply a clearer photograph.')
    target = marks['landmarks_pixel'].astype(float)
    result = {'crop_px': SIZE, 'camera_points': int(anchors.sum()), 'check_points': int(score.sum())}
    for key, vertices in [('mean_head', head['template_vertex_positions']), ('fitted_head', measured)]:
        points = vertices[indices].astype(float)
        transform, _ = camera(points, target, anchors, focal)
        uv, _ = project(points, transform)
        errors = np.linalg.norm(uv[score] - target[score], axis=1)
        result[key] = {'median_px': round(float(np.median(errors)), 3), 'p90_px': round(float(np.percentile(errors, 90)), 3)}
    return np.linalg.solve(intrinsics(focal), transform), result
