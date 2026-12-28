import numpy as np

import body_wheel as wheel
from badges import WORD, emblem, letters
from body_make import box_line, drawn, grid, join, lid, placed, turned
from plaid_x import (AXLES, B, COWL, END, FRONT, RADII, REAR, TRACKS, belt, ease, flank, mix,
                     net, patch, roof, shifted, side, spline, strip, tube, xyz)


front_z = spline((.135, -2.302), (.185, -2.406), (.224, -2.447), (.261, -2.487), (.278, -2.493),
                 (.288, -2.491), (.302, -2.467), (.338, -2.439), (.407, -2.443), (.456, -2.472),
                 (.501, -2.503), (.533, -2.517), (.567, -2.518), (.608, -2.503), (.691, -2.501),
                 (.741, -2.503), (.792, -2.501), (.823, -2.489), (.845, -2.454))
rear_z = spline((.135, 2.123), (.205, 2.274), (.285, 2.394), (.358, 2.464), (.463, 2.509),
                (.551, 2.518), (.606, 2.505), (.664, 2.472), (.713, 2.441), (.86, 2.443),
                (.969, 2.47), (1.076, 2.482), (1.151, 2.471), (1.197, 2.462), (1.23, 2.439))
plan = spline((0, 0), (.23, .267), (.5, .576), (.665, .762), (.781, .879), (.87, .953),
              (.926, .985), (.968, .998), (1, 1))
turn = spline((0, 0), (.21, .018), (.38, .065), (.57, .169), (.71, .313),
              (.825, .495), (.92, .726), (1, 1))
brow = spline((0, .844), (.16, .839), (.305, .827), (.406, .802), (.51, .87), (.616, .914),
              (.746, .947), (.864, .965), (.947, .955), (1., .934))


def face(q, h, rear=False):
    z = REAR if rear else FRONT
    top = 1.23 if rear else .844
    swell = 1.23 - .01 * q ** 2 - .062 * q ** 8 if rear else brow(q)
    t = ease(.66, top, h) if rear else np.maximum(0, (h - .614) / .23)
    y = h + (swell - top) * t
    depth = rear_z(h) if rear else front_z(h)
    curve = turn(q)
    if rear:
        depth -= .045 * ease(.994, .884, y) * ease(.661, .801, y) * ease(.479, .208, q)
    else:
        depth += .027 * ease(.357, .497, q) * np.exp(-((h - .695) / .091) ** 2)
    x = flank(z, y)[..., 0] * plan(q)
    x += (.042 if rear else .024) * ease(.657, .857, h) * np.sin(np.pi * q) * q ** 2
    return xyz(x, y, mix(depth, z, curve))


def nose(q, h):
    return face(q, h)


def tail(q, h):
    return face(q, h, True)


def raised(fn, u, v, lift):
    p = fn(u, v)
    d = fn(u + .0002, v) - fn(u - .0002, v)
    n = xyz(d[..., 2], 0, -d[..., 0]) * (1 if fn == nose else -1)
    n /= np.maximum(1e-10, np.linalg.norm(n, axis=-1, keepdims=True))
    return p + lift * n


def bonnet(q, w):
    p = nose(q, .844)
    b = roof(q, COWL)
    u = w[..., None]
    a = mix(p, b, u)
    z = mix(FRONT, COWL, w)
    s = np.sin(np.pi * w)
    ridge = np.exp(-((q - (.435 + .369 * w)) / .064) ** 2)
    a[..., 1] += .034 * s - (.011 + .003 * w) * ridge * s + .011 * s * ease(.62, .83, q)
    k = ease(.745, 1., q) * s
    a[..., 0] += k * .031
    margin = flank(z, belt(z))
    edge = mix(nose(1., .844), roof(1., COWL), u) + xyz(.031 * s, .045 * s, 0)
    return a + (margin - edge) * ease(.83, 1., q)[..., None]


def deck(q, w):
    z = mix(END, REAR, w)
    u = w[..., None]
    a = mix(roof(q, END), tail(q, 1.23), u)
    a[..., 1] += .014 * np.sin(np.pi * w)
    edge = mix(roof(1., END), tail(1., 1.23), u) + xyz(0, .014 * np.sin(np.pi * w), 0)
    return a + (roof(1., z) - edge) * ease(.805, 1., q)[..., None]


def ribbon(m, fn, mat, data, lift, n=26, k=3):
    a, lo, hi = np.array(data, float).T
    k = max(k, int(np.max(hi - lo) / .012))
    u, v = np.meshgrid(m.line(a[0], a[-1], n), m.line(0, 1, k))
    h = mix(spline(*zip(a, lo))(u), spline(*zip(a, hi))(u), v)
    p = raised(fn, u, h, lift)
    m.add('body', mat, strip(p, (.54, 0, -1 if fn == nose else 1)))
    if mat in ('gap', 'frit', 'plastic_smooth'):
        m.add('body', mat, strip([p[0], fn(u[0], h[0])], (0, -1, 0)), strip([p[-1], fn(u[-1], h[-1])], (0, 1, 0)))


def headlights(m):
    def band(mat, data, lift, n=24):
        ribbon(m, nose, mat, data, lift, n)

    outline = [(.456, .783, .784), (.493, .762, .807), (.562, .730, .826), (.637, .724, .834),
               (.753, .726, .836), (.852, .734, .837), (.882, .745, .838), (.896, .769, .836), (.905, .831, .833)]
    band('gap', outline, .005)
    band('lamp_housing', [(.472, .781, .783), (.566, .736, .818), (.735, .73, .833), (.862, .744, .832), (.89, .82, .831)], .008)
    band('light_day', [(.47, .782, .785), (.511, .755, .766), (.568, .733, .746), (.619, .731, .744),
                       (.737, .732, .752), (.794, .737, .761), (.824, .74, .779), (.852, .745, .819),
                       (.863, .748, .833), (.879, .757, .834), (.891, .785, .833), (.897, .828, .832)], .014, 42)
    band('reflector', [(.51, .793, .795), (.65, .799, .806), (.779, .807, .814), (.839, .818, .82)], .011)
    band('light_head', [(.538, .791, .792), (.577, .775, .797), (.692, .771, .802), (.776, .779, .808), (.821, .809, .814)], .012)
    if m.fine:
        for q in np.arange(.608, .79, .035):
            v = np.linspace(.777, .797, 5) + .038 * (q - .62)
            m.add('body', 'frit', tube(raised(nose, q - .006 + .33 * (v - .775), v, .014), .0015, (0, 0, 1)))
        band('lamp_cover', outline, .018)
    band('light_turn_*', [(.875, .793, .795), (.888, .79, .813), (.895, .813, .818)], .016, 7)
    band('frit', [(0, .69, .843), (.045, .757, .843), (.079, .776, .843), (.351, .788, .843), (.405, .842, .843)], .006, 40)
    q = m.line(0, .406, 18)
    m.add('body', 'gap', tube(nose(q, .844), .004, (0, 1, 0)))
    m.car.add('body', 'chrome', emblem(.096, lambda x, y, h: xyz(-x, .779 + y, -2.517 - h + .14 * y)))
    band('gap', [(0, .296, .458), (.389, .296, .455), (.465, .296, .447), (.5, .296, .427), (.573, .296, .323), (.58, .299, .303)], .004, 36)
    band('plastic_smooth', [(0, .298, .317), (.549, .298, .313), (.582, .299, .302)], .009)
    for h in (.331, .353, .375, .397, .419, .441):
        p = raised(nose, m.line(0, .55 - (h - .33) * .75, 22), h, .009)
        m.add('body', 'plastic_grain', drawn(p, box_line(.008, .004)))
    if m.fine:
        for q in np.linspace(.05, .458, 6):
            p = raised(nose, q, m.line(.311, .446, 11), .008)
            m.add('body', 'plastic_grain', tube(p, .0032, (0, 0, 1)))
    band('gap', [(.581, .516, .519), (.632, .519, .55), (.783, .536, .582), (.85, .541, .59), (.889, .542, .594)], .006)
    band('plastic_smooth', [(.561, .296, .298), (.744, .296, .307), (.819, .304, .324), (.85, .312, .371), (.871, .327, .587), (.889, .372, .594), (.892, .548, .59)], .009, 38)
    band('light_turn_*', [(.69, .535, .54), (.827, .549, .568), (.852, .553, .57)], .011, 14)
    band('lens_clear', [(.82, .542, .543), (.863, .547, .566), (.874, .552, .562)], .013, 8)
    p = raised(nose, m.line(0, .965, 54), .281, .004)
    m.add('body', 'plastic_smooth', drawn(p, box_line(.022, .017, .006, 2)))


def rear_lights(m):
    def band(mat, data, lift, n=30):
        ribbon(m, tail, mat, data, lift, n)

    outline = [(.333, 1.006, 1.01), (.369, .967, 1.07), (.467, .946, 1.101), (.665, .938, 1.102),
               (.784, .937, 1.086), (.884, .943, 1.038), (.963, .956, .988), (.979, .966, .969)]
    band('frit', outline, .004)
    band('light_brake', [(.362, .997, 1.003), (.423, .989, 1.012), (.553, .983, 1.01), (.75, .979, 1.009), (.815, .981, .998), (.826, .989, .994)], .011)
    band('light_tail', [(.356, 1.028, 1.031), (.444, 1.059, 1.083), (.661, 1.061, 1.092), (.722, 1.052, 1.088),
                        (.751, 1.033, 1.08), (.771, .996, 1.071), (.804, .994, 1.059), (.825, .991, 1.038), (.835, .993, .999)], .012)
    band('light_tail', [(.851, .965, .972), (.89, .962, .994), (.951, .965, .98), (.961, .968, .972)], .011)
    band('light_reverse', [(.379, 1.023, 1.03), (.442, 1.019, 1.041), (.629, 1.017, 1.044), (.65, 1.02, 1.042)], .011)
    band('light_turn_*', [(.643, .948, .969), (.78, .947, .968), (.833, .954, .965)], .012, 16)
    if m.fine:
        band('lamp_cover', outline, .017)
    band('plastic_smooth', [(0, .982, 1.04), (.3, .979, 1.042), (.432, 1.015, 1.045), (.691, 1.019, 1.027)], .008)
    m.car.add('body', 'chrome', letters(WORD, .026, .111, lambda x, y: raised(tail, abs(x) / 1.104, 1.013 + y, .014) * xyz(np.sign(x), 1, 1)))
    h = m.line(.678, 1.184, 48)
    q = .452 + .125 * ease(.678, .974, h) + .022 * ease(1., 1.18, h)
    m.add('body', 'gap', tube(raised(tail, q, h, .003), .003, (0, 0, 1)),
          tube(raised(tail, m.line(0, .453, 26), .678, .003), .003, (0, 1, 0)))
    band('gap', [(0, .982, .987), (.242, .977, .982), (.331, .963, .969), (.371, .93, .934)], .003)
    band('plastic_grain', [(0, .197, .431), (.478, .193, .424), (.688, .194, .409), (.874, .18, .371), (.994, .179, .248)], .006)
    band('light_brake', [(.306, .401, .405), (.436, .39, .415), (.638, .378, .4), (.683, .376, .378)], .016)
    p = raised(tail, m.line(0, .74, 31), .26, .029)
    m.add('body', 'plastic_grain', drawn(p, box_line(.061, .031, .012)))
    if m.fine:
        centre = raised(tail, .414, .814, .008)
        normal = raised(tail, .414, .814, 1.008) - centre
        m.car.add('body', 'gap', drawn([centre - .009 * normal, centre], box_line(.102, .048, .004)))
        for i in range(-4, 5):
            x = i * .008
            p = np.array([[x + a * (.71 + .03 * i), a, .002] for a in [-.019, .019]])
            m.car.add('body', 'light_brake' if i < -1 else 'satin', placed(tube(p, .0018, (0, 0, 1), 4), centre, normal))
            m.car.add('body', 'satin', placed(tube(p * [1, -1, 1], .001, (0, 0, 1), 4), centre, normal))
    u = m.line(0, 1, 28)
    centre = xyz(.734 * u, 1.343 - .049 * u ** 3, 2.356 - .14 * u ** 2 - .032 * u ** 6)
    blade = [centre + xyz(0, h, z * (1 - .82 * u ** 5)) for z, h in [(-.127, -.019), (-.045, -.006), (.035, .009), (.04, .014), (.035, .021), (-.076, .012), (-.131, -.004), (-.127, -.019)]]
    m.add('body', 'paint', strip(blade, (0, 1, 0)), lid(np.array(blade)[:-1, -1], (1, 0, 0)))
    m.add('body', 'plastic_smooth', drawn([(.502, 1.211, 2.213), (.502, 1.316, 2.241)], box_line(.052, .085, .017), (0, 0, 1)))
    m.add('body', 'light_brake', tube(centre[:len(u) // 2] + [0, .009, .04], .006, (0, 1, 0)))


def fascia(m):
    q = m.line(0, 1, 58)
    for fn, h, normal in [(nose, np.array([.146, .185, .224, .242, .261, .278, .288, .302, .323, .36, .409, .433, .456, .481, .501, .531, .567, .608, .63, .665, .708, .738, .767, .796, .812, .825, .835, .844]), -1),
                          (tail, np.array([.146, .185, .224, .253, .282, .32, .358, .417, .46, .504, .551, .59, .606, .644, .664, .686, .713, .762, .803, .861, .91, .94, .97, .996, 1.035, 1.071, 1.11, 1.151, 1.195, 1.215, 1.23]), 1)]:
        if not m.fine:
            h = np.unique(np.r_[h[::2], h[-1], .224])
        for group, mat in [(h[h <= .224], 'plastic_grain'), (h[h >= .224], 'paint')]:
            m.add('body', mat, net(fn, q, group, (0, 0, normal)))
        p = fn(q, .146)
        m.add('body', 'liner', strip([p, xyz(.625 * q, .147, normal * 2.026)], (0, -1, 0)))
    m.add('body', 'paint', net(bonnet, q, m.line(0, 1, 35), (0, 1, 0)), net(deck, q, m.line(0, 1, 10), (0, 1, 0)))
    w = m.line(0, 1, 37)
    m.add('body', 'gap', tube(bonnet(.409 + .496 * w ** .83, w), .003, (0, 1, 0)),
          tube(roof(q, COWL), .005, (0, 1, 0)), tube(deck(.76 - .169 * w, w), .003, (0, 1, 0)))
    headlights(m)
    rear_lights(m)


def fittings(m):
    for i, node in enumerate(['door_f', 'door_r']):
        z = m.line(B + .007 + (.008 if i == 0 else .211) * (2 * i - 1), B + .007 + (.211 if i == 0 else .008) * (2 * i - 1), 9)
        z.sort()
        p = flank(z, .989 + .038 * z) + [.0035, 0, 0]
        width = np.ones(len(z))
        width[0 if not i else -1] = .42
        m.add(node, 'gap', drawn(p, box_line(.011, .036, .005), size=width))
        m.add(node, 'alloy_dark', drawn(p + [.004, 0, 0], box_line(.01, .029, .004), size=width))
    blade = np.array([[-1.262, .958], [-1.089, .957], [-1.197, .893], [-1.227, .898]])
    panel = flank(*blade.T)
    m.add('body', 'alloy_dark', lid(panel + [.008, 0, 0], (1, 0, 0)), grid([panel, panel + [.008, 0, 0]], around=True))
    m.add('body', 'frit', placed(turned([(.015, -.009), (.015, 0), (0, 0)], 18), flank(-1.201, .924) + [.015, 0, 0], (.81, 0, .59)))
    m.add('door_f', 'plastic_smooth', drawn([(.889, 1.091, -.893), (.993, 1.095, -.857), (1.049, 1.148, -.843)], box_line(.082, .049, .019), size=[1.8, 1, .77]))
    normal = np.array([-.314, .039, .949])
    pos = np.array([1.0225, 1.176, -.793])
    ring = box_line(.206, .115, .042, 5 if m.fine else 2)
    ring[:, 1] += .043 * ring[:, 0]
    shell = [np.c_[ring * size, np.full(len(ring), depth)] for depth, size in [(-.137, .12), (-.12, .57), (-.09, .84), (-.051, .99), (-.018, 1), (0, .949), (.003, .889), (-.007, .859)]]
    m.add('door_f', 'paint', placed(grid(shell[:5], around=True, flip=True), pos, normal), placed(lid(shell[0], (0, 0, -1)), pos, normal))
    m.add('door_f', 'plastic_smooth', placed(grid(shell[4:], around=True, flip=True), pos, normal))
    m.add('door_f', 'mirror_glass_*', placed(lid(shell[-1], (0, 0, 1)), pos, normal))
    from plaid_x_cabin import cards
    cards(m)


def wheels(m):
    for i, (z, r, half) in enumerate(zip(AXLES, RADII, (.1325, .1425))):
        n = 72 if m.fine else 36
        rubber = [(.278, -.84), (.293, -.966), (.32, -1), (r - .025, -.941), (r - .009, -.854), (r - .003, -.749)]
        if m.fine:
            for k in (-.528, -.18, .18, .528):
                rubber.extend([(r, k - .037), (r - .009, k - .027), (r - .009, k + .027), (r, k + .037)])
        rubber = rubber + [(a, -b) for a, b in reversed(rubber[:6])] + [(.278, -.84)]
        tyre = turned([(a, half * b) for a, b in rubber], n)
        lip = half - .012
        rim = [turned([(.26, -.095), (.277, -.095), (.281, lip), (.279, lip + .003), (.265, lip + .003), (.259, lip - .002), (.258, -.09), (.26, -.095)], n),
               turned([(.013, .024), (.083, .046), (.083, .076), (.061, .087), (.033, .089), (0, .09)], 40 if m.fine else 20)]
        detail = []
        rim.append(turned([(.031, .089), (.031, .093), (0, .093)], 24))
        for j in range(10):
            a = j * np.pi * .2
            rows = []
            for radius, angle, depth, width in [(.056, -.076, .081, .016), (.102, -.076, .094, .023), (.172, -.052, lip - .007, .032), (.235, .006, lip + .001, .039), (.269, .065, lip, .047)]:
                sect = np.array([[-1, -.019], [-1, -.004], [-.81, .001], [.46, .004], [.94, -.003], [1, -.024], [.81, -.038], [-.79, -.038]] if m.fine else [[-1, -.024], [-1, 0], [.65, .004], [1, -.027]])
                theta = a + angle + sect[:, 0] * width / radius
                rows.append(xyz(radius * np.cos(theta), radius * np.sin(theta), depth + sect[:, 1]))
            rim.append(strip(rows, (0, 0, 1), around=True, sharp=36))
            if m.fine:
                facet = np.array(rows)[:, 2]
                rim.append(drawn(facet, box_line(.004, .003), up=(0, 0, 1)))
                inset = mix(facet, np.array(rows)[:, 3], .37) + [0, 0, .002]
                rim.append(strip([facet + [0, 0, .002], inset], (0, 0, 1)))
                if j % 2 == 0:
                    detail.append(shifted(turned([(.01, 0), (.01, .004), (.007, .006), (0, .006)], 6), [.049 * np.cos(a), .049 * np.sin(a), .087]))
        detail.append(emblem(.033, lambda x, y, dz: xyz(x, y, .094 + dz)))
        scale = (.178 if not i else .183) / .166
        disc, caliper = wheel.disc(m.fine), wheel.caliper(m.fine, bool(i))
        for suffix, sign in [('l', -1), ('r', 1)]:
            tag = 'fr'[i] + suffix
            hub, spin = 'hub_' + tag, 'spin_' + tag
            m.car.node(hub, (sign * TRACKS[i], r, z))
            m.car.node(spin, parent=hub)
            for name, part in [('tyre', tyre), ('alloy_dark', join(*rim)), ('satin', join(*detail)),
                               ('disc', (disc[0] * scale, *disc[1:]))]:
                m.car.add(spin, name, wheel.facing(part, sign))
            brake = (caliper[0] * scale, *caliper[1:])
            m.car.add(hub, 'caliper_red', wheel.facing(wheel.leaning(brake, sign * (1.5 if not i else -1.5)), sign))


def plates(m):
    for name, y, z, sign, pitch in [('front', .543, -2.529, -1, -.063), ('rear', .855, 2.44, 1, -.243)]:
        point = np.array([0, y, z])
        normal = np.array([0, -sign * np.sin(pitch), sign * np.cos(pitch)])
        p = box_line(.52, .111, .007)
        node = 'plate_' + name
        m.car.node(node, parent='body')
        m.car.add('body', 'plastic_smooth', drawn([point - normal * .046, point], box_line(.535, .129, .012)))
        m.car.add(node, 'plate', placed(lid(np.c_[p, np.full(len(p), .001)], (0, 0, 1)), point, normal))


def plate_uv(v):
    rear = v[:, 2] > 0
    u = (np.where(rear, 1., -1.) * v[:, 0] / .52 * .9985 + .5 + rear) / 2
    return np.c_[u, (v[:, 1].max() - v[:, 1]) / np.ptp(v[:, 1])].astype('f')
