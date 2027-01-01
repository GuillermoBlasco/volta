"""Fit controls to GNM Head's identity space without transferring a performance or changing a packed scene."""

import numpy as np


def identity_shapes(path, points):
    """Return local millimetre offsets for the fitted head, in the same vertex order as GNM Head 4.0."""
    with np.load(path, allow_pickle=False) as model:
        regions = dict(zip(model['vertex_group_names'], model['vertex_groups'] > .5))
        head = np.char.startswith(model['identity_names'], 'head_')
        basis = model['vertex_identity_basis'][head] * 1000
        template = model['template_vertex_positions'] * 1000
        mirror = model['mirror_indices']
    if template.shape != points.shape:
        raise ValueError('This scene does not use GNM Head topology.')
    basis -= basis[:, regions['eyes']].mean(1, keepdims=True)
    basis = (basis + basis[:, mirror] * np.array([-1, 1, 1], 'f')) / 2
    x, height, _ = (template - template[regions['eyes']].mean(0)).T

    def movement(region, axis):
        return basis[:, region, axis].mean(1)

    cheek = regions['left_cheek_region'] & (height > -75)
    nose = regions['nose_region'] & (height < -32)
    upper = regions['upper_lip'] & (abs(x) < 14)
    lower = regions['lower_lip'] & (abs(x) < 14)
    controls = {
        'Face length': (-movement(regions['chin_region'], 1), 9),
        'Face width': (movement(regions['left_parotid_region'], 0), 5),
        'Cheek fullness': (movement(cheek, 2), 4),
        'Brow ridge': (movement(regions['left_brow_region'], 2), 3),
        'Nose length': (-movement(nose, 1), 4),
        'Mouth height': (movement(upper | lower, 1), 4),
        'Lip fullness': (movement(upper, 1) - movement(lower, 1), 1.2),
    }
    measurements, travel = map(np.array, zip(*controls.values()))
    scale = np.linalg.norm(measurements, axis=1, keepdims=True)
    design = measurements / scale
    coefficients = np.linalg.solve(design @ design.T + .055 * np.eye(len(design)), design)
    coefficients *= travel[:, None] / scale
    offsets = (coefficients.astype('f') @ basis.reshape(len(basis), -1)).reshape(len(controls), -1, 3)
    offsets = offsets[:, :, [0, 2, 1]]
    offsets[:, :, 1] *= -1

    def fade(t):
        t = np.clip(t, 0, 1)
        return t * t * (3 - 2 * t)

    side, back, up = points.T
    lips = regions['upper_lip'] | regions['lower_lip']
    mouth = points - points[lips].mean(0)
    distance = np.linalg.norm(mouth / [34, 15, 17], axis=1)
    influence = fade((1.6 - distance) / 1.15)
    local = np.column_stack((mouth, np.ones(len(points), 'f')))
    for delta in offsets:
        transform = np.linalg.lstsq(local[lips], delta[lips], rcond=None)[0]
        transform[:3] = np.clip(transform[:3], -.12, .12)
        delta += (local @ transform - delta) * influence[:, None]

    mobile = fade((48 - up) / 30) * fade((up + 152) / 40) * fade((66 - back) / 42)
    lateral = abs(side) - 31
    orbit = (lateral / 18) ** 2 + (up / 12) ** 2
    socket = (1 - fade((orbit - 1) / 2.4)) * fade((42 - back) / 20)
    socket[regions['eyes']] = 1
    mobile[regions['ears']] = 0
    offsets *= (mobile * (1 - socket))[None, :, None]
    shapes = dict(zip(controls, offsets))
    shapes['Eye tilt'] = np.outer(.095 * lateral * socket, [0, 0, 1])
    shapes['Eye width'] = np.outer(.095 * lateral * np.sign(side) * socket, [1, 0, 0])

    depth = socket * fade((18 - up) / 11)
    depth[regions['eyes']] = 1
    shapes['Eye depth'] = np.outer(depth, [0, 2.5, 0])
    rim = up[regions['eye_sockets']].max()
    hood = fade((up - rim) / 4) * fade((18 - up) / 8) * fade((20 - abs(lateral)) / 10)
    hood[regions['eyes']] = 0
    shapes['Upper lid'] = np.outer(hood * fade((-back - 1) / 7), [0, -1.3, -.8])

    folded = np.column_stack((abs(side), back, up))

    def falloff(center, radii):
        relative = (folded - center) / radii
        return fade(1 - (relative ** 2).sum(1))

    arch = regions['left_zygomatic_region'] | regions['right_zygomatic_region']
    apex = folded[arch & (back < np.quantile(back[arch], .3)) & (up < -17)].mean(0) - [6, 4, 4]
    front = fade((59 - abs(side)) / 18)
    malar = falloff(apex, [27, 24, 34]) * fade((-up - 10) / 22) * front
    malar[regions['eyes']] = 0
    shapes['Malar height'] = np.outer(malar, [0, 0, 3.8])
    shapes['Malar height'][:, 1] = -.12 * (up - apex[2]) * malar

    chin_x, chin_back, chin_up = points[regions['chin_region']].mean(0)
    jaw = regions['left_parotid_region'] | regions['right_parotid_region']
    corner = folded[jaw & (up < np.quantile(up[jaw], .2))].mean(0) - [5, 13, 3]
    angle = falloff(corner, [29, 29, 35]) * front * fade((32 - back) / 22) * fade((up - chin_up - 3) / 18)
    shapes['Jaw angle'] = np.outer(angle, [0, 1.2, -4.5])
    shapes['Jaw angle'][:, 0] = -1.3 * np.sign(side) * angle

    lip = up[regions['lower_lip']].min() - 3
    chin = fade((lip - up) / (lip - chin_up)) * fade((chin_back + 36 - back) / 28)
    chin *= fade((48 - abs(side - chin_x)) / 30) * mobile
    shapes['Chin width'] = np.outer(.18 * (side - chin_x) * chin, [1, 0, 0])
    _, tip_back, tip_up = points[nose][back[nose].argmin()]
    tip = falloff([0, tip_back, tip_up], [24, 26, 19])
    shapes['Asymmetry'] = np.column_stack((
        1.7 * chin - 1.1 * tip,
        -.7 * np.sign(side) * malar,
        np.sign(side) * (.9 * socket + .6 * malar),
    ))
    return shapes
