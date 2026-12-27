"""Light guides and optical parts, in metres in the car frame."""
import numpy as np
import body_form as B
from body_make import box_line, crease, drawn, mirrored, placed, turned


def end(x, y, sign, depth=0):
    """Meet the nose (-1) or tail (+1) along z. x and y must lie inside its silhouette."""
    x, y = np.broadcast_arrays(x, y)
    p = np.c_[x.ravel(), y.ravel(), x.ravel()]
    lo, hi = np.full(len(p), 1.45), np.full(len(p), 2.40)
    for _ in range(17):
        d = (lo + hi) / 2
        p[:, 2] = sign * d
        inside = B.body(p) < 0
        lo[inside], hi[~inside] = d[inside], d[~inside]
    p[:, 2] -= sign * depth
    return p


def turn(shell, piece):
    shell.car.add('body', 'light_turn_r', piece)
    shell.car.add('body', 'light_turn_l', mirrored(piece))


def housing(shell, piece, offset):
    """A bucket under the transparent face. The edge of its lip follows the lens opening exactly."""
    v = piece.V - piece.N * .002
    back = piece.V + offset
    a, b = piece.edge.T
    n = len(v)
    shell.pair('lamp_housing', crease(np.vstack([v, back]), np.vstack([np.c_[a, b, a + n], np.c_[b, b + n, a + n], piece.T + n])))


def projectors(shell):
    for x, y, z, size in ((.538, .690, -2.104, .86), (.625, .687, -2.042, 1), (.711, .691, -1.955, .95)):
        def ring(mat, profile, count=28):
            part = turned(np.array(profile) * size * .001, count)
            shell.pair(mat, placed(part, (x, y, z), (.16, .08, -1)))
        ring('lamp_housing', [(36, -103), (39, -18), (39, 0), (37, 3), (33, 3), (31, -8), (17, -35), (0, -35)])
        ring('reflector', [(37, 2), (36, 4), (34, 4), (32, 2), (30, -5), (28, -11), (23, -18), (13, -24)])
        ring('light_head', [(17, -17), (16, -12), (13, -9), (0, -8)], 20)
        ring('lens_clear', [(26, -11), (25, -5), (21, -1), (14, 2), (7, 3.5), (0, 4)])


def running_light(shell):
    x = np.linspace(.471, .827, 42 if shell.fine else 14)
    t = (x - x[0]) / (x[-1] - x[0])
    y = .665 - .016 * np.sin(t * np.pi) + .008 * t ** 5
    guide = end(x, y, -1, .019)
    thickness = .62 + .38 * np.sin(t * np.pi) ** .45
    if shell.fine:
        shell.pair('satin', drawn(guide + [0, -.002, .004], box_line(.018, .017, .003, 1), size=thickness))
    shell.pair('light_day', drawn(guide, box_line(.018, .011, .003, 1), size=thickness))
    x = np.linspace(.797, .845, 10)
    path = end(x, .695 + (x - .797) * .42, -1, .027)
    turn(shell, drawn(path, box_line(.011, .009, .002, 1)))
    if shell.fine:
        shell.pair('satin', drawn(path + [-.008, 0, .006], box_line(.012, .018)))
        for p in path:
            shell.pair('lens_clear', drawn([p + [0, -.008, 0], p + [0, .008, 0]], box_line(.011, .016, .002, 1), (1, 0, 0)))


def rear(shell):
    x = np.linspace(0, .865, 53 if shell.fine else 20)
    t = x / x[-1]
    path = end(x, .895 + .021 * t ** 4, 1, .012)
    if shell.fine:
        shell.pair('lens_red', drawn(path - [0, 0, .006], box_line(.014, .030, .004, 1), caps=False))
    shell.pair('light_tail', drawn(path, box_line(.012, .012, .002, 1), caps=False))
    x = np.linspace(.658, .851, 19 if shell.fine else 7)
    brake = end(x, .854 + .021 * (x - x[0]), 1, .017)
    shell.pair('light_brake', drawn(brake, box_line(.014, .023, .004, 1)))
    if shell.fine:
        for a, b in zip(brake[:-1], brake[1:]):
            shell.pair('lens_red', drawn([a - [0, 0, .01], b - [0, 0, .01]], box_line(.017, .031, .002, 1)))
            shell.pair('reflector', drawn([a + [0, -.013, .001], a + [0, .013, .001]], box_line(.0016, .017), (0, 0, 1)))
    x = np.linspace(.733, .841, 12)
    turn(shell, drawn(end(x, .827, 1, .012), box_line(.012, .01)))
    x = np.linspace(.684, .721, 4)
    shell.pair('light_reverse', drawn(end(x, .827, 1, .012), box_line(.012, .010)))
    if shell.fine:
        x = np.linspace(.678, .844, 15)
        shell.pair('lens_clear', drawn(end(x, .827, 1, .009), box_line(.013, .017, .002, 1)))
        shell.panel('lens_red', B.reflex, -.0005, 0, lift=-.001)
        shell.pair('lamp_housing', drawn([[.12, .793, 2.262], [.185, .793, 2.262]], box_line(.030, .011, .003, 1)))
        shell.pair('light_day', drawn([[.128, .787, 2.27], [.177, .787, 2.27]], box_line(.010, .004)))
    x = np.linspace(0, .215, 9)
    shell.pair('light_brake', drawn(end(x, 1.112, 1, .035), box_line(.015, .012), caps=False))


def lamps(shell, front):
    if shell.fine:
        cover = shell.panel('lamp_cover', front, .0008, 0)
        x, y, z = cover.V.T
        depth = np.clip((-z - 1.58) * .54, .018, .31)
        housing(shell, cover, np.c_[-.09 * (x / .88) ** 4, np.full(len(x), -.009), depth])
        projectors(shell)
        cover = shell.panel('lamp_cover', B.tail_lamp, .0008, 0)
        housing(shell, cover, -.041 * cover.N)
    else:
        for shape in (front, B.tail_lamp):
            cover = shell.panel('lamp_cover', shape, -.002, 0)
            housing(shell, cover, -.028 * cover.N)
        for x in (.538, .625, .711):
            centre = end(x, .692, -1)[0]
            axis = shell.skin.normal(centre[None])[0]
            lens = turned([(.024, -.005), (.018, .003), (0, .006)], 12)
            shell.pair('light_head', placed(lens, centre - axis * .012, axis))
    running_light(shell)
    rear(shell)
