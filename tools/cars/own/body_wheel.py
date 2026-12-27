"""One wheel, made facing z (outwards), then turned to face x. Tyre 235/40 R20 on a rim of five split spokes."""
import numpy as np
from body_skin import Skin, either, soft, ss
from body_make import grid, join, lid, placed, turned

R, RIM, WIDE = .345, .262, .1175
PAIR, HUB_R, RING = (.150, .300), .071, .2375
BOLTS, SECTOR = .049, np.pi / 5


def spoke_line(r):
    """Angle of the middle of a spoke beside the middle of its pair, and half its width, at radius r."""
    t = np.clip((r - .05) / .2, 0, 1.1); slope = r * (PAIR[1] - PAIR[0]) * 1.25 * t ** .25 / .2
    return PAIR[0] + (PAIR[1] - PAIR[0]) * t ** 1.25, (.0205 - .0085 * t) * np.sqrt(1 + slope ** 2) / r


def open_at(P):
    """Negative on spokes, hub and ring, positive in the windows between them."""
    r, a = np.hypot(P[:, 0], P[:, 1]), np.arctan2(P[:, 0], P[:, 1]); a = np.abs((a + SECTOR) % (2 * SECTOR) - SECTOR); mid, half = spoke_line(r)
    return either((np.abs(a - mid) - half) * r * .93, r - HUB_R, RING - r, r=.011)


def bolt_holes(P):
    r, a = np.hypot(P[:, 0], P[:, 1]), np.arctan2(P[:, 0], P[:, 1]) - SECTOR; a = (a + SECTOR) % (2 * SECTOR) - SECTOR; return .0115 - np.hypot(r * np.sin(a), r * np.cos(a) - BOLTS)


def face_height(P):
    """The rim seen from the side: hollow towards the middle, each spoke with a flat back and two bevels."""
    r, a = np.hypot(P[:, 0], P[:, 1]), np.arctan2(P[:, 0], P[:, 1]); a = np.abs((a + SECTOR) % (2 * SECTOR) - SECTOR); mid, half = spoke_line(r)
    return .066 + .034 * np.clip((r - .06) / .19, 0, 1.2) ** 1.6 - soft(np.abs(a - mid) / half - .34, .09) * .0125 * ss(.070, .125, r) * ss(.2475, .215, r)


def rim_net():
    """Points along the lines of the spokes, so that every bevel is one clean edge."""
    rows = np.array([.0305, .035, .039, .046, .054, .061, .065, .071, .084, .099, .12, .148, .175, .20, .216, .231, .240, .2478])
    ks = np.array([-1.25, -1.04, -.70, -.43, -.26, 0, .26, .43, .70, 1.04, 1.25]); n = len(ks); j = np.arange(1, n + 1); mid, half = spoke_line(rows); A = mid[:, None] + half[:, None] * ks; eps = SECTOR / (n + 1) * .35
    A = np.maximum(A, j * eps); A = np.minimum(A, SECTOR - (n + 1 - j) * eps); A = np.c_[np.zeros(len(rows)), A, np.full(len(rows), SECTOR)]; A = np.c_[A, 2 * SECTOR - A[:, -2:0:-1]]; A = np.hstack([A + i * 2 * SECTOR for i in range(5)])
    V = np.stack([np.sin(A) * rows[:, None], np.cos(A) * rows[:, None], np.zeros_like(A)], -1); m, c = A.shape; V = V.reshape(-1, 3); V[:, 2] = face_height(V); I = np.arange(m * c).reshape(m, c); I = np.hstack([I, I[:, :1]]); a, b, d, e = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel()
    return V, np.vstack([np.stack([a, d, b], 1), np.stack([a, e, d], 1)])


def simple_rim():
    rim = [turned([(.259, .097), (.253, .104), (.231, .096), (.222, .02), (.231, -.1)], 32),
           turned([(.071, .028), (.070, .061), (.029, .066)], 20)]
    r = np.array([.055, .105, .17, .245]); a, half = spoke_line(r)
    for i in range(5):
        for sign in (-1, 1):
            angle = i * 2 * SECTOR + sign * a[:, None] + half[:, None] * np.array([-1, -.33, .33, 1, 1, -1])
            z = .066 + .033 * ((r - .055) / .19) ** 1.6
            P = np.stack([r[:, None] * np.sin(angle), r[:, None] * np.cos(angle), z[:, None] - np.array([.008, 0, 0, .008, .028, .028])], -1)
            rim.append(grid(P, around=True, flip=True))
    return join(*rim)


def rim(fine):
    if not fine: return simple_rim()
    S = Skin(lambda P: P[:, 2] - face_height(P), False); S.V, S.T = rim_net(); S.flip(); shape = lambda P: np.maximum(np.maximum(open_at(P), bolt_holes(P)), np.maximum(np.hypot(P[:, 0], P[:, 1]) - .2478, .0305 - np.hypot(P[:, 0], P[:, 1])))
    p = S.part(shape, w=.0016, least=.0038, fit=.00028, near=.08); deep = lambda V: .024 + .016 * ss(.2, .06, np.hypot(V[:, 0], V[:, 1]))
    face = p.solid(r=.0016, deep=deep, steps=2); n = 80
    lip = [(.2440, .070), (.2462, .0935), (.2478, .0985), (.2500, .1010), (.2535, .1032), (.2590, .1046), (.2625, .1040), (.2642, .1015), (.2642, .097)]
    barrel = [(.264, -.096), (.253, -.105), (.2350, -.104), (.2310, -.080), (.2230, -.060), (.2215, .030), (.2290, .052), (.2400, .064), (.2440, .070)]
    return join(face, turned(lip[::-1], n, sharp=50), turned(barrel[::-1], n, sharp=50))


def fittings(fine):
    """Cap and bolts in their pockets."""
    if not fine: return turned([(.0001, .0675), (.028, .0665), (.032, .06)][::-1], 14)
    out = [turned([(.0001, .0676), (.012, .0674), (.0215, .0660), (.0222, .0650), (.0232, .0650), (.0240, .0660), (.0278, .0652), (.0288, .0640), (.0290, .058), (.0312, .058)][::-1], 40)]
    for i in range(5):
        a = SECTOR * (1 + 2 * i); c = np.array([BOLTS * np.sin(a), BOLTS * np.cos(a), 0]); hexa = np.arange(6) * np.pi / 3 + a; ring = lambda r, z: np.c_[np.cos(hexa) * r, np.sin(hexa) * r, np.full(6, z)] + c
        V, N, T = turned([(.0118, .0640), (.0113, .0520), (.0104, .0505), (.0100, .0520), (.0088, .0535), (.0070, .0535)], 14); out += [(V + c, N, T)]
        out += [grid(np.stack([ring(.0078, .053), ring(.0078, .0632), ring(.0070, .0640)]), around=True, sharp=25, flip=True), lid(ring(.0070, .0640), (0, 0, 1))]
    return join(*out)


def valve():
    c = np.array([0, 1, 0]); return placed(turned([(.0062, 0), (.0062, .006), (.0040, .008), (.0040, .026), (.0044, .027), (.0044, .036), (.0036, .0375), (0, .0378)], 10), c * .236 + [0, 0, .066], -c * .72 + [0, 0, .7], (1, 0, 0))


SIDEWALL = [(.2585, .0950), (.2620, .1015), (.2662, .1066), (.2702, .1090), (.2714, .1106), (.2734, .1107), (.2746, .1094), (.2880, .1155), (.3040, .1175), (.3052, .1184), (.3068, .1184), (.3080, .1171), (.3200, .1140), (.3320, .1070)]
SHOULDER = [(.3378, .1008), (.3418, .0920)]
GROOVES = ((.060, .0045), (.021, .0055), (-.021, .0055), (-.060, .0045))
crown = lambda z: .345 - .0016 * (z / .086) ** 2


def tyre(fine):
    """Sidewalls with raised rings, rounded shoulders cut by slots, four long grooves and thin slits across the ribs."""
    if not fine:
        L = [(.2585, .095), (.272, .1095), (.303, .1175), (.330, .108), (.3432, .086)]; L = L + [(.345, 0)] + [(r, -z) for r, z in L[::-1]]; return turned(L[::-1], 30, sharp=60)
    pitch = 54; step = 2 * np.pi / pitch; out = []; slot = .0034 / R / 2
    for s in (1, -1):
        L = SIDEWALL if s > 0 else SIDEWALL[::3] + SIDEWALL[-1:]; out.append(turned([(r, z * s) for r, z in (L[::-1] if s > 0 else L)], 108 if s > 0 else 54, sharp=50))
        rows = [SIDEWALL[-1], *SHOULDER, (crown(.0665), .0665), (crown(.0653), .0653)]; cut = [0, .0050, .0062, .0062, .0062]; a = (np.arange(pitch)[:, None] * step + np.array([-slot - .0012 / R, -slot, slot, slot + .0012 / R])).ravel(); deep = np.tile([0, 1, 1, 0], pitch); lean = [0, .25, .8, 1.9, 1.95]
        P = np.stack([np.stack([np.cos(a + s * l * .0055) * (r - c * deep), np.sin(a + s * l * .0055) * (r - c * deep), np.full(len(a), z * s)], 1) for (r, z), c, l in zip(rows, cut, lean)]); out.append(grid(P, around=True, flip=s < 0, sharp=42))
    lines = [(crown(.0653), .0653)]
    for z, w in GROOVES: lines += [(crown(z), z + w), (crown(z) - .0070, z + w - .0016), (crown(z) - .0070, z - w + .0016), (crown(z), z - w)]
    lines += [(crown(.0653), -.0653)]; out.append(turned(lines[::-1], 108, sharp=30))
    for i in range(pitch):
        for z0, z1 in ((.0535, .0275), (-.0275, -.0535)):
            b = i * step + (step / 2 if z0 > 0 else 0); zz = np.array([z0, z1]); aa = b + np.array([0, .010]); r = crown(zz) + .0002; e = np.array([-.0008, .0008]) / R
            q = np.array([[np.cos(aa[k] + d) * r[k], np.sin(aa[k] + d) * r[k], zz[k]] for k, d in ((0, e[0]), (0, e[1]), (1, e[1]), (1, e[0]))]); n = np.array([-np.sin(b), np.cos(b), 0]); out.append((q, np.array([n, -n, -n, n]), np.array([[0, 2, 1], [0, 3, 2]])))
    return join(*out)


def raised_ribs():
    r = np.array([.278, .288, .300])
    z = np.interp(r, *np.array(SIDEWALL).T)
    out = []
    for i in range(6):
        for j in range(7):
            a = i * np.pi / 3 + .024 * j + (r[:, None] - .288) * 2.8 + np.array([-.006, -.003, .003, .006])
            p = np.stack([np.cos(a) * r[:, None], np.sin(a) * r[:, None], z[:, None] + [-.0003, .0009, .0009, -.0003]], -1)
            out.append(grid(p))
    return join(*out)


def disc(fine):
    """Two plates with drilled holes, the bell in the middle and the air gap between them."""
    r0, r1 = .098, .182
    if not fine: return turned([(.045, .030), (.09, .030), (.095, .006), (r1, .006), (r1, -.02)][::-1], 24)
    u, v = np.array([[-1,-1], [1,-1], [1,-.5], [1,0], [1,.5], [1,1], [-1,1], [-1,.5], [-1,0], [-1,-.5]]).T
    tiles = []
    for i in range(16):
        for j in range(4):
            r = r0 + (r1 - r0) * (j + .5) / 4
            a = i * np.pi / 8 + .064 * j
            b = a + v * np.pi / 16 + u * .032
            outer = np.c_[np.cos(b), np.sin(b)] * (r + u * (r1 - r0) / 8)[:, None]
            c = np.array([np.cos(a), np.sin(a)]) * r
            d = a + np.arange(10) * np.pi / 5 - .6 * np.pi
            hole = c + np.c_[np.cos(d), np.sin(d)] * .0036
            tiles.append(grid([np.c_[hole, np.full(10, -.001)], np.c_[hole, np.full(10, .006)], np.c_[outer, np.full(10, .006)]], around=True))
    plate = join(*tiles)
    return join(plate, turned([(0, .036), (.074, .036), (.0790, .0345), (.0830, .030), (.0850, .004)][::-1], 40), turned([(.0845, .0045), (r0 + .001, .0045)][::-1], 40), turned([(r0, -.0012), (r1 - .003, -.0012)][::-1], 64), turned([(r1, .006), (r1, -.002), (r1 - .003, -.002), (r1 - .003, -.012), (r1, -.012), (r1, -.020), (.09, -.020)][::-1], 64))


def caliper(fine):
    """Sits over the disc at angle 0 (up): a bridge drawn along the arc, two piston covers, bolts and a spring plate."""
    half = np.array([(.1240, .034), (.1300, .0395), (.1560, .0425), (.1840, .0380), (.1985, .0270), (.2040, .0120), (.2040, -.0420), (.1980, -.0500), (.1300, -.0500), (.1240, -.0440)]) if fine else np.array([(.125, .038), (.18, .038), (.203, .015), (.203, -.05), (.125, -.05)])
    a = np.radians([-36, -35, -33, -22, -20.5, -12, 0, 12, 20.5, 22, 33, 35, 36] if fine else [-36, 0, 36]); low = [.86, .95, 1, 1, .93, .93, .93, .93, .93, 1, 1, .95, .86] if fine else [.95, 1, .95]; mid = half.mean(0); rows = []
    for q, k in zip(a, low): L = mid + (half - mid) * k; rows.append(np.c_[np.sin(q) * L[:, 0], np.cos(q) * L[:, 0], L[:, 1]])
    M = [grid(np.array(rows), around=True, sharp=28), lid(rows[0], (-1, -.6, 0)), lid(rows[-1], (1, -.6, 0))]
    if fine:
        for q, r, k in ((-27.5, .150, 1), (27.5, .150, 1), (-11, .158, 1.35), (11, .158, 1.35)):
            q = np.radians(q); V, N, T = turned([(.0001, .0040), (.0050, .0040), (.0054, .0028), (.0080, .0028), (.0090, .0018), (.0090, -.006)][::-1], 16); M.append((V * k + [np.sin(q) * r, np.cos(q) * r, .0425 if k == 1 else .0385], N, T))
    return join(*M)


def facing(M, side): V, N, T = M; Q = np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]]) * [[side], [1], [side]]; return V @ Q, N @ Q, T


def leaning(M, a): V, N, T = M; c, s = np.cos(a), np.sin(a); Q = np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]); return V @ Q, N @ Q, T
