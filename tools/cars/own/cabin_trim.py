"""What lines the shell from inside: roof, pillars, window seals, sun visors, light console, mirror, door cards, belts, rear shelf."""
import numpy as np
import cabin_skin as skin
from cabin_kit import *

PANES = [(-.655, .974), (-.3, 1.166), (0, 1.323), (.37, 1.336), (.95, 1.297), (1.39, 1.163), (1.525, 1.09), (1.43, 1.012), (.42, .988)]
SILL = .966


def strip(A, B, rows):
    """A panel on the skin between two lines; rows: [(share of the way from A to B, metres inside the skin), ...]."""
    return np.stack([skin.inset(A + (B - A) * t, d) for t, d in rows], 1)


def bulge(d, edge=.012, n=9):
    """The section of a padded panel: turned in at both edges, d deep in the middle."""
    t = np.linspace(0, 1, n); return [(0, .001), (0, edge * .7), (.025, edge)] + [(.04 + .92 * k, edge + (d - edge) * (1 - abs(2 * k - 1) ** 2.6)) for k in t] + [(.975, edge), (1, edge * .7), (1, .001)]


def lines():
    dlo = even(soften(skin.DLO, .035), 400, True); side = skin.flank(dlo); up = [i for i in range(400) if dlo[i, 1] > np.interp(dlo[i, 0], (-.76, 1.6), (.965, 1.1))]
    zy = dlo[up]; order = np.argsort(zy[:, 0]); return side, side[up][order]


def roof(k):
    side, upper = lines(); z = upper[:, 2]; piece = lambda a, b, n: even(upper[(z >= a) & (z <= b)], n)
    front, back = skin.across(-.285, .07), skin.across(1.04, .125); hole = lambda P: skin.inset(np.stack([P[:, 0], skin.top(P[:, 0], P[:, 1]), P[:, 1]], 1))
    ring = even(np.array(soften([(0, -.2), (.515, -.2), (.495, .955), (0, .955)], .07, 8, False)), 400); corner = lambda x, z: int(np.argmin(np.hypot(ring[:, 0] - x, ring[:, 1] - z))); a, b = corner(.515, -.2), corner(.495, .955)
    inner = hole(np.concatenate([even(ring[:a + 1], 24), even(ring[a:b + 1], 60)[1:], even(ring[b:], 24)[1:]]))
    mid = np.concatenate([front[-1:], piece(-.03, 1.22, 200), back[-1:]]); outer = np.concatenate([even(front, 24), even(soften(np.concatenate([mid[:1], mid[1:-1:12], mid[-1:]]), .05, 6, False), 60)[1:], even(back[::-1], 24)[1:]])
    k.sheet('headliner', strip(inner, outer, bulge(.03, .016, 13)), twin=True)
    k.solid('rubber', tube(skin.inset(inner, .012), oval(.005, .005, 8), up=(0, 1, 0), caps=False), twin=True)
    # pillars
    A = skin.pillar(-1.05, -.262, .066, 60); low = upper[(z < .03)]; low = np.concatenate([side[np.argmin(np.hypot(side[:, 2] + .75, side[:, 1] - .955))][None] + (0, -.03, -.02), low]); k.sheet('headliner', strip(even(A, 44), even(low, 44), bulge(.03, .011, 11)), twin=True)
    C = skin.pillar(1.02, 1.99, .12, 60); rear = side[(side[:, 2] > 1.2) & (side[:, 1] > .99)]; rear = rear[np.argsort(rear[:, 2] * .7 - rear[:, 1])]; rear = np.concatenate([rear, [rear[-1] + (.01, -.06, .22)]]); k.sheet('headliner', strip(even(C, 36), even(rear, 36), bulge(.034, .011)), twin=True)
    y = np.linspace(.94, 1.352, 24); post = lambda z: skin.flank(np.stack([np.full(24, z), y], 1)); k.sheet('headliner', strip(post(.352), post(.478), bulge(.04, .014)), twin=True)
    # the black frame between lining and glass, its seal, and the bars that part the panes
    pane = skin.flank(even(soften(PANES, .022), 300, True)); start = lambda P: np.roll(P, -int(np.argmin(P[:, 2] + P[:, 1] * .2)), 0); O, I = even(start(side), 220, True), even(start(pane), 220, True)
    if ((O[20] - I[20]) ** 2).sum() > ((O[20] - I[-20]) ** 2).sum(): I = np.roll(I[::-1], 1, 0)
    band = np.stack([skin.inset(O + (I - O) * t, d) for t, d in ((-.15, .010), (.3, .013), (.8, .012), (1, .009), (1, .002))], 1); k.sheet('rubber', np.concatenate([band, band[:1]]), twin=True)
    k.solid('rubber', tube(skin.inset(O, .014), oval(.0055, .0055, 8), up=skin.grad(O)[0], shut=True), twin=True)
    for z0, z1, y0, y1 in ((-.513, -.477, .96, 1.075), (1.157, 1.198, .985, 1.24)):
        q = lambda z: skin.flank(np.stack([np.full(8, z), np.linspace(y0, y1, 8)], 1)); k.sheet('rubber', strip(q(z0), q(z1), [(0, .002), (0, .012), (.2, .015), (.8, .015), (1, .012), (1, .002)]), twin=True)


def visors(k):
    for x0, x1 in ((-.545, -.165), (.165, .545)):
        t = np.linspace(0, 1, 15); w = np.linspace(0, 1, 9); r = .5 - np.abs(np.linspace(0, 1, 15) - .5); X = x0 + (x1 - x0) * t
        for d, turn in ((.049, 1), (.036, 0)):
            P = np.stack([skin.inset(np.stack([X, skin.top(X, z := skin.bent(X, -.262) + .012 + (.108 - .0) * v), z], 1), .036 + (d - .036) * np.minimum(1, np.minimum(r / .035, min(v, 1 - v) / .12)) ** .4) for v in w], 1); k.sheet('headliner', P, to=(0, .8, 0) if turn else (0, 3, 0))
        e = (x0 + x1) / 2; z = skin.bent(np.array([e]), -.262)[0] + .066; y = skin.top(e, z) - .052; k.solid('gap', put(slab(oblong(.15, .05, .008), .0012, .0005, 1), (e, y + .0005, z), (np.pi / 2 + .32, 0, 0)))
        end = x1 - .02 if x1 < 0 else x0 + .02; k.solid('plastic_smooth', put(box(.03, .014, .018, .005), (end, skin.top(end, -.26) - .04, -.262), (.3, 0, 0)))


def console_above(k):
    """The light console over the mirror: two lamps, their keys, and a small lens for the alarm."""
    rot, at = (np.pi / 2 + .33, 0, 0), np.array([0, skin.top(0, -.255) - .029, -.255]); on = lambda V, x, y, z=0: put(put(V, (x, y, z)), at, rot)
    k.solid('plastic_smooth', on(slab(oblong(.20, .092, .022), .022, .008, 4), 0, 0))
    for s in (-1, 1):
        k.solid('lens_clear', on(slab(oblong(.052, .05, .012), .003, .0015, 2), s * .056, .002, .0205)); k.solid('gap', on(slab(oblong(.056, .054, .014), .0008, .0002, 1), s * .056, .002, .0218))
        k.solid('plastic_grain', on(box(.022, .017, .006, .002), s * .0125, -.018, .022))
    k.solid('plastic_grain', on(box(.046, .02, .006, .002), 0, .014, .022))


def mirror(k):
    """The mirror hangs from the windscreen; its glass is a sheet with a picture of its own (src/drive/cabin.js)."""
    at, rot = (0, 1.262, -.43), (.1, -.3, 0); Q = even(soften([(-.118, -.026), (-.108, -.034), (.108, -.034), (.118, -.026), (.122, .02), (.108, .036), (-.108, .036), (-.122, .02)], .016, 5), 72, True)
    k.solid('plastic_smooth', put(slab(Q, .013, .003, 3, False), at, rot)); G = np.stack([np.concatenate([Q * (1 - .35 * (1 - np.cos(a))) * (1, 1), np.full((72, 1), -.026 * np.sin(a))], 1) for a in np.linspace(0, np.pi / 2, 7)]); k.solid('plastic_smooth', put((np.concatenate([G.reshape(-1, 3), [[0, 0, -.026]]]), quads(7, 72, False, True) + [(6 * 72 + (j + 1) % 72, 6 * 72 + j, 7 * 72) for j in range(72)]), at, rot))
    q = Q * (.955, .885); V, F = put((np.concatenate([np.concatenate([q, np.full((72, 1), .01345)], 1), [[0, 0, .01345]]]), [(j, (j + 1) % 72, 72) for j in range(72)]), at, rot); uv = np.concatenate([q, [[0, 0]]]); k.add('mirror_glass_in', V, F, uv=uv / (.2332, .062) + .5)
    P = through([(0, 1.268, -.452), (0, 1.29, -.468), (0, 1.302, -.44), (0, 1.318, -.38)], np.linspace(0, 3, 14)); k.solid('plastic_smooth', tube(P, oval(.013, .007, 12), up=(0, .5, 1), size=np.linspace(.8, 1.7, 14))); k.solid('plastic_smooth', put(slab(oblong(.012, .008, .003), .004, .001, 1), (.0, 1.225, -.42), rot))


X0 = lambda y: skin.wide(y, .2)


def card(k, rows, mat, z0, z1, n, arm=lambda z: 1., tuck=.014, rise=lambda z: 0., fine=5):
    """A panel of the door. rows: [(y, metres inside the skin, the same where there is an armrest), ...]."""
    Z = np.linspace(z0, z1, n); R = np.array([(r[0], r[1], r[-1]) for r in rows], float); L = through(R, np.linspace(0, len(R) - 1, (len(R) - 1) * fine + 1)); L = np.concatenate([[L[0] - (0, tuck, tuck)], L, [L[-1] - (0, tuck, tuck)]])
    a = np.array([arm(z) for z in Z]); up = np.array([rise(z) for z in Z]); D = L[:, 1] + (L[:, 2] - L[:, 1]) * a[:, None]; Y = L[:, 0] + up[:, None]; P = np.stack([X0(Y) - D, Y, np.broadcast_to(Z[:, None], Y.shape)], -1)
    ends = [P[:1] + (tuck, 0, 0), P, P[-1:] + (tuck, 0, 0)]; k.sheet(mat, np.concatenate(ends), twin=True); return P


def doors(k):
    for front, z0, z1, n in ((True, -.95, .352, 64), (False, .478, 1.26, 40)):
        arm = (lambda z: float(skin.ss(-.62, -.36, z))) if front else (lambda z: float(skin.ss(1.12, .92, z)) * .92); lift = (lambda z: .035 * float(skin.ss(-.2, -.7, z))) if front else (lambda z: 0.)
        P = card(k, [(SILL + .012, .034), (SILL + .009, .058), (SILL - .006, .079), (.930, .092), (.895, .097), (.868, .094)], 'dash_soft', z0, z1, n)
        for j in (9, ): k.solid('fabric', stitches(P[1:-1, j], (-1, .5, 0)), twin=True)
        card(k, [(.861, .090), (.856, .0945), (.832, .096), (.808, .0945), (.803, .090)], 'wood', z0, z1, n, fine=2); Z = np.linspace(z0, z1, n); edge = np.stack([X0(.7985) - np.full(n, .0935), np.full(n, .7985), Z], 1); k.solid('satin', tube(edge, oval(.003, .0024, 8)), twin=True)
        glow(k, edge + (.0005, -.0055, 0), (-1, -.35, 0), twin=True)
        card(k, [(.788, .088), (.778, .0905), (.745, .083), (.712, .079), (.690, .083, .086)], 'fabric', z0, z1, n, rise=lift, arm=arm)
        A = card(k, [(.690, .078, .080), (.6885, .081, .110), (.6875, .083, .150), (.683, .084, .180), (.667, .085, .196), (.645, .086, .194), (.628, .086, .172), (.616, .085, .135), (.606, .083, .100)], 'leather', z0, z1, n, arm=arm, rise=lift, fine=4)
        k.solid('fabric', stitches(A[int(n * .3):-3, 13], (-1, .6, 0)), twin=True)
        card(k, [(.600, .079), (.590, .086), (.54, .090), (.47, .094), (.44, .118), (.425, .126), (.38, .124), (.32, .112), (.285, .09), (.24, .07)], 'plastic_grain', z0, z1, n)
        # speaker, latch and keys
        zs = -.60 if front else .60; face = lambda V, y, z, d, tip=0.: put(V, (X0(y) - d, y, z), (0, -np.pi / 2, tip)); r = .074 if front else .058; ys = .53
        k.solid('satin', face(lathe([(r, -.004), (r + .004, .002), (r + .001, .0055), (r - .003, .004), (r - .003, -.002)], 48), 0, 0, 0) if 0 else put(lathe([(r, -.006), (r + .004, .002), (r + .001, .0055), (r - .003, .004), (r - .003, -.002)], 48), (X0(ys) - .092, ys, zs), (0, 0, np.pi / 2)), twin=True)
        k.solid('plastic_smooth', put(lathe([(0, .0045), (r * .5, .004), (r - .002, .001), (r - .002, -.004)], 48), (X0(ys) - .092, ys, zs), (0, 0, np.pi / 2)), twin=True); V, F = [], []
        for i in range(1, 9):
            for j in range(6 * i):
                a, q = j / (6 * i) * 2 * np.pi, i / 8.6 * r; F.append(tuple(range(len(V), len(V) + 6))); V += [(X0(ys) - .0965 - .0002 + .003 * (q / r) ** 2, ys + np.sin(a) * q + np.sin(b) * .0024, zs + np.cos(a) * q + np.cos(b) * .0024) for b in np.arange(6) * np.pi / 3]
        c, m = facing(V, F); k.add('gap', V, F if (m[:, 0] < 0).all() else [f[::-1] for f in F], twin=True)
        zh = -.33 if front else .70; yh = .738 + lift(zh); plate = lambda w, h, r_, t, b: slab(oblong(w, h, r_), t, b, 2); wall = lambda V, d, tip=0.: put(V, (X0(yh) - d, yh, zh), (0, -np.pi / 2, tip))
        k.solid('plastic_smooth', wall(plate(.165, .046, .02, .004, .0015), .0795), twin=True); k.solid('gap', wall(plate(.15, .034, .015, .0006, .0002), .0836), twin=True); lever = tube(np.stack([X0(yh) - .090 - .008 * np.sin(np.linspace(0, np.pi, 16) * .9), np.full(16, yh + .004), np.linspace(zh - .066, zh + .05, 16)], 1), oval(.0035, .010, 12, 3), size=np.linspace(1.05, .8, 16)); k.solid('satin', lever, twin=True)
        zk = np.linspace(-.27, -.09, 9) if front else np.linspace(.62, .69, 5); bed = np.stack([np.stack([X0(.688) - np.full(len(zk), d), np.full(len(zk), .6905 + lift(-.18)) + y, zk], 1) for d, y in ((.112, -.004), (.112, .001), (.115, .0025), (.160, .0018), (.163, .0003), (.163, -.004))], 1); bed = np.concatenate([bed[:1] - (0, .005, 0), bed, bed[-1:] - (0, .005, 0)]); k.sheet('plastic_smooth', bed, to=(0, 3, 0), twin=True)
        for q, (d, z) in enumerate([(.125, -.225), (.149, -.225), (.125, -.19), (.149, -.19), (.137, -.13)] if front else [(.137, .655)]):
            y = .6925 + lift(z); k.solid('plastic_grain', put(box(.018, .007, .024, .0025), (X0(.688) - d, y + .0022, z), (.16, 0, 0)), twin=True); icon(k, 2 if q < 4 else 1, (X0(.688) - d, y + .0065, z - .001), (-np.pi / 2 + .16, 0, 0), .009, twin=True)
        for z in ((-.905, z1 + .004) if front else (z0 - .004,)):
            y = np.linspace(.25, .955, 24); k.solid('rubber', tube(np.stack([X0(y) - .052, y, np.full(24, z)], 1), oval(.009, .009, 8), up=(0, 0, 1)), twin=True)
    y = np.linspace(.22, .975, 20); k.sheet('plastic_grain', np.stack([np.stack([X0(y) - d, y, np.full(20, z)], 1) for z, d in ((.352, .03), (.356, .052), (.37, .066), (.415, .07), (.46, .066), (.474, .052), (.478, .03))]), twin=True)
    Z = np.linspace(-.97, 1.6, 40); k.sheet('satin', np.stack([np.stack([X0(.3) - np.full(40, d), np.full(40, y), Z], 1) for d, y in ((.03, .262), (.035, .270), (.10, .270), (.108, .262), (.11, .235))], 1), to=(0, 3, 0), twin=True)


def glow(k, P, to, twin=False, high=.0028):
    """A thin line of light: a ribbon on the part of the screen's picture that is one colour."""
    n = len(P); S, _ = frame(P, to); G = np.stack([P + S * high / 2, P - S * high / 2], 1); V, F = G.reshape(-1, 3), quads(n, 2); c, m = facing(V, F); k.add('screen', V, F if (m @ np.asarray(to)).sum() > 0 else [f[::-1] for f in F], twin=twin, uv=np.tile([[.8, 1 - 754 / 768]], (2 * n, 1)))


def icon(k, i, at, rot, size, node='body', twin=False):
    """A sign from the small signs in the picture of the screen (src/drive/screen.js), eight in a row."""
    c, r = i % 8, i // 8; u = lambda a, b: ((622 + 50 * (c + a)) / 1024, 1 - (582 + 50 * (r + b)) / 768); s = size / 2; V, F = put(([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [(0, 1, 2, 3)]), at, rot); uv = [u(.04, .96), u(.96, .96), u(.96, .04), u(.04, .04)]
    if not twin: return k.add('screen', V, F, node, uv=uv)
    k.add('screen', V, F, node, uv=uv); k.add('screen', V * (-1, 1, 1), [(3, 2, 1, 0)], node, uv=[uv[1], uv[0], uv[3], uv[2]])


def belts(k):
    """Belts at rest: from the ring on the pillar down to the floor, and the buckles beside the seats."""
    for z, back in ((.415, False), (1.32, True)):
        y0 = 1.17 if not back else 1.03; x = float(X0(y0)) - (.052 if not back else .13); y = np.linspace(y0, .36 if not back else .62, 22); X = np.interp(y, (.36, .62, .95, y0), (.785, .79, .775, x - .012)); P = np.stack([X, y, z - .02 * np.sin((y - y0) * 4)], 1)
        k.solid('fabric', tube(P, [(-.0235, 0), (-.022, .0008), (.022, .0008), (.0235, 0), (.022, -.0008), (-.022, -.0008)], up=(-1, .2, 0)), twin=True)
        k.solid('plastic_smooth', put(slab(oblong(.075, .05, .02), .014, .005, 3), (x + .008, y0 + .012, z), (0, -np.pi / 2, .2)), twin=True); k.solid('gap', put(slab(oblong(.05, .008, .003), .0008, .0002, 1), (x - .0065, y0 + .004, z), (0, -np.pi / 2, .2)), twin=True)
        k.solid('steel', put(slab(oblong(.05, .036, .008), .003, .001, 1), (float(np.interp(.70, y[::-1], X[::-1])) - .003, .70, z), (0, -np.pi / 2, 0)), twin=True); k.solid('plastic_smooth', put(slab(oblong(.052, .024, .006), .010, .003, 2), (float(np.interp(.72, y[::-1], X[::-1])) - .001, .728, z), (0, -np.pi / 2, 0)), twin=True)
    for x, z in ((.128, .27), (.13, 1.02), (.62, 1.02)):
        k.solid('plastic_smooth', put(box(.026, .085, .05, .008, 3), (x, .575 if z < .5 else .535, z), (.25, 0, 0)), twin=True); k.solid('lens_red', put(box(.014, .004, .026, .0015), (x, .6165 if z < .5 else .5765, z + .0105), (.25, 0, 0)), twin=True)


def shelf(k):
    x = np.linspace(-.80, .80, 33); rows = [(1.33, .90), (1.345, .935), (1.37, .95), (1.5, .962), (1.7, .972), (1.93, .98)]; k.sheet('carpet', np.stack([np.stack([x, np.full(33, y) + (z > 1.4) * .012 * (1 - (x / .8) ** 2), z - .06 * (np.abs(x) / .8) ** 2 * (z > 1.4)], 1) for z, y in rows], 1), to=(0, 3, 1.6))
    z = np.linspace(1.24, 1.98, 12); y = np.linspace(.6, .995, 8); k.sheet('plastic_grain', np.stack([np.stack([skin.wide(y, np.full(8, q)) - .05 - .04 * skin.ss(.99, .9, y), y, np.full(8, q)], 1) for q in z]), twin=True)


def build(k):
    roof(k); visors(k); console_above(k); mirror(k); doors(k); belts(k); shelf(k)
