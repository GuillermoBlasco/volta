"""A portrait set with a warm key, cool fill and defocused practical lights on a curved backdrop."""

import numpy as np


def portrait(turn):
    center = (.006 * np.sin(np.deg2rad(turn)), -.043, 1.676)
    return turn, 5.45, .387, center, 1.61, -.22 * turn, 10.5, turn * .76


def lamps(yaw):
    side = 1 if yaw < 0 else -1
    return [
        ('Key', (side * .72, -1.14, 2.52), 49, .85, (1, .921, .853), 1.67),
        ('Bounce', (-side * 1.1, -1.52, 1.78), 18, 1.63, (.729, .819, 1), 1.58),
        ('Rim', (-side * .89, .79, 2.25), 27, .73, (.69, .84, 1), 1.67),
        ('Crown', (side * .54, .87, 2.46), 37, .72, (1, .778, .621), 1.67),
        ('Floor bounce', (-side * .38, -1.37, .5), 19, 1.41, (1, .82, .72), .82),
        ('Catchlight', (side * .08, -.96, 1.86), 5.85, .142, (1, .944, .916), 1.68),
        ('Strip', (-side * .46, -.97, 1.81), 3.15, .076, (.82, .91, 1), 1.7),
    ]


def backdrop(obj, yaw):
    """Shade the studio sweep in world metres. Keep the floor diffuse to receive shoe shadows."""
    mesh = obj.data
    coords = np.empty(3 * len(mesh.vertices), 'f')
    mesh.vertices.foreach_get('co', coords)
    x, y, z = coords.reshape(-1, 3).T
    angle = np.deg2rad(yaw)
    u = (x * np.cos(angle) + (y + .046) * np.sin(angle)) * (1 if yaw < 0 else -1)
    v = z - (1.49 if yaw > 0 else 1.41)
    haze = np.exp(-((u + .25) / .48) ** 2 - ((v - .13) / .52) ** 2)
    windows = .72 + .19 * np.sin(27 * u) + .11 * np.sin(53 * u + .3)
    wall = [.006, .009, .013] + (haze * windows)[:, None] * [.042, .097, .127]
    tungsten = np.exp(-((u - .38) / .23) ** 2 - ((v + .03) / .5) ** 2)
    wall += (tungsten * (.33 + .21 * np.cos(34 * u)))[:, None] * [.225, .116, .053]
    for px, py, radius, brightness in [(.29,.11,.015,2.1), (.353,.096,.011,.88), (.271,-.175,.024,1.1),
                                      (.34,-.16,.014,1.5), (-.367,-.019,.011,.93), (-.304,-.032,.009,.61)]:
        distance = ((u - px) ** 2 + (v - py) ** 2) / radius ** 2
        glow = np.exp(-distance ** 2) + .1 * np.exp(-distance * .062)
        wall += (glow * brightness)[:, None] * [1, .566, .251]
    intensity = np.clip((z - .13) / .72, 0, 1) * np.clip((y - .26) / .59, 0, 1)
    rgba = np.column_stack((wall * intensity[:, None], np.ones(len(z))))
    paint = mesh.color_attributes.new(name='Gallery', type='FLOAT_COLOR', domain='POINT')
    paint.data.foreach_set('color', rgba.astype('f').ravel())
    tree = mesh.materials[0].node_tree
    colour = tree.nodes.new('ShaderNodeVertexColor')
    colour.layer_name = paint.name
    shader = tree.nodes['Principled BSDF']
    shader.inputs['Emission Strength'].default_value = 1
    tree.links.new(colour.outputs[0], shader.inputs['Emission Color'])
