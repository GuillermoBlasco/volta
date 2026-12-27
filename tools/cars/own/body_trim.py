"""Mirrors, air inlets, seals and windscreen wipers."""
import numpy as np
import body_form as B
from body_lamps import end, turn
from body_make import box_line, drawn, grid, mirrored, placed, turned
from body_skin import resample, rounded


def mirror(shell):
    n = 36 if shell.fine else 14
    angle = np.arange(n) * 2 * np.pi / n
    def oval(v): return np.sign(v) * np.abs(v) ** .68
    x, y = oval(np.cos(angle)), oval(np.sin(angle))
    centre, axis = (.997, 1.036, -.516), (-.34, .055, 1)
    def ring(scale, d):
        u = .111 * x * scale
        return np.c_[u, .061 * y * scale * (1 - .13 * x) + .086 * u, np.full(n, d)]
    def cap(section):
        return placed(grid([ring(s, z) for s, z in section], around=True, flip=True, sharp=50), centre, axis)
    fairing = [(0, -.12), (.28, -.116), (.55, -.105), (.74, -.088), (.87, -.069), (.96, -.044), (1, -.017), (1, -.013)]
    bezel = [(1, -.013), (1.004, -.012), (1.01, -.004), (1, .004), (.979, .007), (.933, .007), (.913, .005), (.903, -.004)]
    shell.pair('paint', cap(fairing if shell.fine else fairing[::2] + fairing[-1:]))
    shell.pair('plastic_smooth', cap(bezel if shell.fine else [bezel[i] for i in (0, 3, 5, 7)]))
    glass = cap([(.914, -.004), (.55, -.002), (0, -.001)])
    shell.car.add('body', 'mirror_glass_r', glass)
    shell.car.add('body', 'mirror_glass_l', mirrored(glass))
    neck = [[.836, .953, -.629], [.871, .949, -.625], [.899, .957, -.619], [.920, .974, -.603], [.940, .999, -.58]]
    shell.pair('plastic_smooth', drawn(neck, box_line(.084, .041, .019, 3 if shell.fine else 1), size=[1.29, 1.12, .91, .94, 1.11]))
    if shell.fine:
        shell.pair('rubber', drawn(neck[:2], box_line(.12, .059, .027)))
        path = [[1.016, 1.046, -.637], [1.052, 1.049, -.627], [1.082, 1.050, -.608], [1.099, 1.05, -.587], [1.107, 1.049, -.562], [1.110, 1.047, -.534], [1.107, 1.045, -.507]]
        shell.pair('lamp_housing', drawn(path, box_line(.012, .015, .003), size=[.3, .7, .96, 1, 1, .95, .6]))
        turn(shell, drawn(path, box_line(.016, .007, .003), size=[.18, .69, .96, 1, 1, .9, .51]))


def inlet(shell):
    x = np.linspace(0, .508, 23)
    for y, stop in ((.279, .445), (.304, .464), (.329, .477), (.354, .457), (.379, .394)):
        path = end(x[x <= stop], y, -1, .009)
        shell.pair('plastic_smooth', drawn(path, box_line(.009, .0045), caps=False))
    for x in np.arange(.009, .470, .018):
        lo = .266 + max(0, x - .415) * 1.32
        hi = .389 - max(0, x - .367) * .43
        if hi > lo: shell.pair('plastic_grain', drawn(end(x, np.linspace(lo, hi, 4), -1, .012), box_line(.003, .007), (0, 0, 1)))
    for z in np.linspace(.331, .433, 4):
        path = end(np.linspace(.683 + (z - .331) * .13, .740, 6), z, -1, .011)
        shell.pair('plastic_smooth', drawn(path, box_line(.012, .006)))
    for x in (.238, .444, .637):
        path = end(x, np.linspace(.219, .339 if x < .444 else .302, 8), 1, -.006)
        shell.pair('plastic_smooth', drawn(path, box_line(.013, .020, .003, 1), (0, 0, 1), size=[.35, 1, 1, 1, 1, 1, .8, .15]))


def surround(shell):
    z, y = resample(rounded(B.SIDE_WINDOW, .035), .018).T
    p = np.c_[B.wide(y, z), y, z]
    for _ in range(10): p[:, 0] -= B.body(p) / .93
    n = shell.skin.normal(p)
    shell.pair('rubber', drawn(p - .0025 * n, box_line(.015, .009, .003, 1), up=n, closed=True))
    shell.pair('satin', drawn(p + .002 * n, box_line(.008, .003), up=n, closed=True))


def wipers(shell):
    def top(x, z, h):
        x, z = np.broadcast_arrays(x, z)
        p = np.c_[x, np.ones(len(x)), z]
        for _ in range(4): p[:, 2] = z + B.bend(x, p[:, 2])
        for _ in range(7): p[:, 1] -= B.body(p)
        return p + h * shell.skin.normal(p)
    for pivot, start, stop, z in ((-.64, -.55, .132, -1.017), (.061, .139, .752, -1.043)):
        x = np.linspace(start, stop, 23)
        path = top(x, z + .021 * np.linspace(0, 1, len(x)), .004)
        shell.car.add('body', 'rubber', drawn(path, box_line(.007, .009)))
        shell.car.add('body', 'plastic_smooth', drawn(path + [0, .007, 0], box_line(.017, .007), size=.51 + .49 * np.sin(np.linspace(0, np.pi, len(x)))))
        base = top(np.array([pivot]), -1.105, .005)[0]
        arm = top(np.linspace(pivot, x[11], 12), np.linspace(-1.105, z - .008, 12), .019)
        shell.car.add('body', 'plastic_smooth', placed(turned([(.019, -.014), (.018, .013), (.015, .020), (0, .020)], 16), base, (0, 1, -.25)), drawn(arm, box_line(.013, .010)), drawn([arm[-1], path[11] + [0, .015, .01]], box_line(.028, .013)))
