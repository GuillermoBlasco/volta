"""The form of the car: one formula for the skin (negative inside) and the flat shapes that cut it into panels.
Half a car, x >= 0; y up, nose at -z. Above the belt line it follows SEDAN in tools/cars/cars.mjs, which the cabin is built to as well."""
import numpy as np
from body_skin import Curve, Table, both, either, outline, shape, soft, solve_fair, spline_loop, ss

AXLES, HUB, ARCH = (-1.40, 1.475), .345, .382
W = .925

# side view through the middle, (z, y[, metres over which the line is evened out])
SIDE = [(-1.9, .182), (-2.13, .197), (-2.245, .232, .03), (-2.298, .282, .03), (-2.318, .36), (-2.334, .46), (-2.345, .56), (-2.341, .625, .04), (-2.305, .69, .04), (-2.2, .752), (-2.0, .815), (-1.65, .883), (-1.32, .938), (-1.14, .97), (-1.02, 1.007), (-.6, 1.205), (-.25, 1.35), (.05, 1.42), (.4, 1.442), (.75, 1.425), (1.15, 1.355), (1.55, 1.228), (1.9, 1.095),
        (2.12, 1.036, .04), (2.225, 1.024, .02), (2.262, 1.008, .012), (2.262, .97, .02), (2.262, .90), (2.278, .80), (2.303, .69, .04), (2.335, .60, .03), (2.342, .53, .04), (2.335, .43), (2.3, .33), (2.2, .245), (1.95, .195), (0, .178)]


def side_view():
    L = spline_loop([p[:2] for p in SIDE], .005); R = np.full(len(L), .07)
    for p in SIDE:
        if len(p) > 2: d = np.hypot(L[:, 0] - p[0], L[:, 1] - p[1]); R = np.minimum(R, p[2] + np.maximum(0, d - .03) * .5)
    return solve_fair(L, R, .005, True)


LINE = side_view()
PROFILE = Table(outline(LINE), (-2.75, -.1), (2.75, 1.75), .01)
sweep = Curve([(-2.3, .36), (-1.8, .315), (-1.1, .26), (-.3, .16), (.3, 0), (1.2, -.1), (1.9, -.18), (2.3, -.3)]); power = Curve([(-2.3, 3.5), (-1.7, 2.8), (-1.1, 2.1), (-.3, 2), (1.2, 2), (1.9, 2.3), (2.3, 3.4)])
crown = Curve([(-2.3, .05), (-1.6, .085), (-1, .07), (-.2, .055), (1.1, .06), (1.8, .05), (2.3, .03)]); belt = Curve([(-2.3, .87), (-1.4, .91), (0, .93), (1, .955), (2.2, .99)])
plan = Curve([(-2.3, .085), (-1.8, .03), (-1.1, .005), (0, 0), (1, .004), (1.8, .03), (2.3, .085)]); edge = Curve([(-2.3, .13), (-1.7, .1), (-1.1, .08), (-.6, .07), (0, .1), (1.2, .1), (1.9, .08), (2.3, .11)])
shoulder = Curve([(-2.3, .70), (-1.8, .765), (-1.3, .83), (-.6, .868), (.3, .886), (1.4, .916), (2.3, .938)])
flank = Curve([(-.3, .13), (-.12, .085), (0, .045), (.1, .017), (.2, .006), (.28, .005), (.42, .0115), (.6, .0155), (.76, .0125), (.9, .0055), (1, 0), (1.1, 0)], .1)
low_line = Curve([(-1.1, .385), (0, .43), (1.2, .50)]); fold = Curve([(-2.3, .37), (-1.7, .47), (-1.05, .60)])


def wide(y, z):
    """Half the width at height y."""
    b, s = belt(z), shoulder(z); k = .019 / (b - s); up = np.maximum(0, y - b); o = .0125 + plan(z) + k * soft(y - s, .011) + (.44 - k) * soft(y - b, .012) + .3 * up * up
    v = (y - .2) / (s - .2); mid = ss(-1.02, -.62, z) * ss(1.02, .66, z); o += flank(v) * (.35 + .65 * mid * 1.0)
    o += .010 * mid * (soft(y - low_line(z), .010) - soft(y - low_line(z) - .05, .05)) / .05
    for i, a in enumerate(AXLES):
        e = np.hypot(z - a, y - HUB) - ARCH; o -= .0045 * np.exp(-((e - .012) / .03) ** 2) * ss(HUB - .22, HUB - .02, y)
        o -= (.017, .0205)[i] * np.exp(-((z - a) / (.44, .52)[i]) ** 2) * ss(b + .09, s - .06, y) * ss(.05, .5, y)
    return W - o


def bend(x, z): return sweep(z) * np.minimum(1.25, np.abs(x) / W) ** power(z)
def flat(x, z):
    """z with the bend towards the corners taken out."""
    return z - bend(x, z)


def body(P):
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; t = np.minimum(1.25, x / W); hood = ss(-1.16, -1.42, z)
    lift = crown(z) * t ** 2.2 + hood * (.10 * soft(x - fold(z), .012) - .08 * soft(x - fold(z) - .10, .08))
    a = PROFILE(z - bend(x, z), y + lift * ss(.25, .62, y)); b = (x - wide(y, z)) * .93; r = .05 + (edge(z) - .05) * ss(.52, .8, y)
    p, q = np.maximum(a + r, 0), np.maximum(b + r, 0); f = np.minimum(-r, np.maximum(a, b)) + (p ** 2.4 + q ** 2.4 + 1e-30) ** (1 / 2.4)
    back = z > 1.9
    if back.any(): f[back] += .016 * ss(.292, .272, x[back]) * ss(.642, .662, y[back]) * ss(.800, .776, y[back])
    return f


# ---- where the panels meet. Each is a function of points, negative inside.
def turn(z0, way): return lambda P: (np.arctan2(P[:, 0], (P[:, 2] - z0) * way), P[:, 1])
NOSE, TAIL = turn(-1.25, -1), turn(1.25, 1)
def seen(axes, f):
    if axes == 'side': return lambda P: f(P[:, 2], P[:, 1])
    if axes == 'top': return lambda P: f(P[:, 0], P[:, 2])
    where = NOSE if axes == 'nose' else TAIL; return lambda P: f(*where(P))
def under(line, axis=1): return lambda P: P[:, axis] - line


arch = lambda P: either(*(np.where(P[:, 0] > .42, np.hypot(P[:, 2] - a, P[:, 1] - HUB) - ARCH, .3) for a in AXLES))
hood = seen('top', shape([(-.5, -2.225, .3), (.1, -2.228, .8), (.40, -2.175, .4), (.60, -2.03, .22), (.683, -1.8, .8), (.735, -1.45, 1), (.752, -1.12), (.752, -.7), (-.5, -.7)], .03, .005, .06))
door_f = seen('side', shape([(-.862, .318, .03), (-.892, .62, 1), (-.868, .90, .2), (-.80, 1.02), (.415, 1.02), (.415, .318, .012)], .02))
door_r = seen('side', shape([(.415, .318, .012), (.415, 1.02), (1.50, 1.02), (1.47, .935, .1), (1.31, .82, .5), (1.13, .655, .5), (1.035, .49, .3), (1.012, .318, .03)], .02))
dlo = seen('side', shape([(-.775, .952, .012), (-.62, 1.045, .8), (-.02, 1.348, .5), (.42, 1.362, 1.2), (.95, 1.322, 1.2), (1.4, 1.187, .6), (1.612, 1.092, .02), (1.46, .994, .05), (.95, .981, 2), (.42, .971, 2)], .035))
PANES = [seen('side', shape(p, .02)) for p in ([(-.655, .972, .012), (-.51, 1.044), (-.51, .974)], [(-.482, .975), (-.482, 1.07), (-.015, 1.322, .4), (.372, 1.338), (.372, .984)], [(.458, .986), (.458, 1.338), (.95, 1.3, 1), (1.16, 1.238), (1.16, 1.002)], [(1.192, 1.004), (1.192, 1.228), (1.39, 1.165, .8), (1.545, 1.088), (1.44, 1.012, .03)])]
inset = Curve([(-1.4, .05), (.6, .05), (1.15, .09), (2.2, .09)], .3)
def between(z0, z1, more=0., r=.03): return lambda P: both(z0 - flat(P[:, 0], P[:, 2]), flat(P[:, 0], P[:, 2]) - z1, (P[:, 0] - wide(P[:, 1], P[:, 2]) + inset(P[:, 2]) + more) * .9, r=r)
SCREEN, ROOF, REAR = (-1.075, -.285), (-.285, 1.03), (1.03, 1.98)
cowl = between(-1.168, -1.0, 0, .02); top_glass = between(-1.075, 1.98, 0, .05); top_all = between(-1.168, 1.98, 0, .045)
front_part = seen('side', shape([(-3, -.2), (-3, 1.4), (-.985, 1.4), (-.925, 1.03, .03), (-.84, .95, .01), (-.80, -.2)], .01, .008))
nose_part = seen('nose', shape([(-.4, -.2), (-.4, 1.2), (1.0, 1.2), (1.0, .70, .02), (1.09, .648, .06), (1.7, .612), (1.7, -.2)], .02, .005))
lamp = seen('nose', shape([(.40, .660, .014), (.62, .632, .4), (.86, .645, .5), (1.06, .695, .3), (1.215, .785, .012), (1.1, .86), (.6, .80), (.42, .70)], .02))
sill_line = lambda P: P[:, 1] - .318
floor_line = Curve([(-2.4, .245), (-1.75, .222), (-1, .215), (1, .215), (1.85, .235), (2.4, .26)]); floor = lambda P: P[:, 1] - floor_line(P[:, 2])
boot = lambda P: both(P[:, 0] - .668, .607 - P[:, 1], 1.98 - flat(P[:, 0], P[:, 2]), r=.05)
tail_part = lambda P: both(P[:, 1] - .607, 1.62 - P[:, 2], r=.004)
tail_lamp = seen('tail', shape([(-.4, .872), (-.4, .918), (.45, .918, .5), (.70, .936, .6), (1.02, .945, .006), (.94, .872, .06), (.86, .806, .02), (.63, .806, .025), (.56, .872, .03)], .008))
diffuser = seen('tail', shape([(-.4, .1), (-.4, .365), (.50, .365, .05), (.60, .318, .05), (1.5, .305), (1.5, .1)], .02, .005))
reflex = seen('tail', shape([(.56, .432), (.56, .450), (.86, .458), (.86, .440)], .007))
flap = seen('side', shape([(1.66, .73), (1.66, .865), (1.80, .865), (1.80, .73)], .03))
intake = seen('nose', shape([(-.4, .262), (-.4, .392), (.36, .392, .05), (.47, .345, .02), (.40, .262, .03)], .02))
duct = seen('nose', shape([(.70, .30), (.735, .47), (.80, .485), (.80, .30)], .018))
grip_f, grip_r = (seen('side', shape([(z - .105, y - .0165), (z - .105, y + .0165), (z + .105, y + .0165 + .003), (z + .105, y - .0165 + .003)], .0155)) for z, y in ((.245, .812), (1.105, .834)))
