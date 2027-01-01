"""Drop earrings attached to the GNM 4.0 lobes."""

import bpy
import numpy as np

from fibres import world


def metal(name, rgb, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Metallic'].default_value = 1
    shader.inputs['Roughness'].default_value = roughness
    return mat


def pair(vertices, mirror, crystal=False):
    if crystal:
        frame = metal('White gold', (.83, .822, .796), .19)
        facets = metal('Crystal facets', (.905, .955, 1), .07)
    else:
        frame = metal('Polished gold', (.97, .59, .24), .18)
        facets = metal('Champagne facets', (.99, .88, .68), .105)
    up = np.array([0, 0, 1.])
    for side in (-1, 1):
        def anchor(i):
            return world(vertices[i if side == -1 else mirror[i]]) * 1000

        outward = np.array([.76 * side, -.65, 0])
        across = np.cross(up, outward)
        points, quads, slots = [], [], []

        def surface(grid, slot=0):
            rows, columns, _ = grid.shape
            ids = np.arange(rows * columns).reshape(rows, columns) + len(points)
            nxt = np.roll(ids, -1, axis=1)
            faces = np.stack((ids[:-1], nxt[:-1], nxt[1:], ids[1:]), axis=2)
            points.extend((grid.reshape(-1, 3) * .001).tolist())
            quads.extend(faces.reshape(-1, 4).tolist())
            slots.extend([slot] * ((rows - 1) * columns))

        def bead(center, radius, length, slot=0):
            az = np.linspace(0, 2 * np.pi, 16 if slot else 32, endpoint=False)[:, None]
            lat = np.linspace(-1.569, 1.569, 10 if slot else 19)[:, None, None]
            rays = outward * np.cos(az) + across * np.sin(az)
            surface(center + length * np.sin(lat) * up + radius * np.cos(lat) * rays, slot)

        def hoop(center, axis, radius, gauge):
            t = np.linspace(0, 2 * np.pi, 49)[:, None, None]
            s = np.linspace(0, 2 * np.pi, 10, endpoint=False)[:, None]
            ray = np.cos(t) * axis + np.sin(t) * up
            surface(center + (radius + gauge * np.cos(s)) * ray + gauge * np.sin(s) * np.cross(axis, up))

        root = anchor(10481) + outward * .85
        if crystal:
            root += outward * .61
            for i, length in enumerate([8, 10, 9, 12]):
                direction = 1 if i % 2 else -1
                center = root - up * length / 2
                t = np.linspace(0, 1, 21)[:, None, None]
                ring = np.linspace(0, 2 * np.pi, 12, endpoint=False)[:, None]
                width = .33 + (1 - t) * 2.44
                axis = center + direction * up * (length * (.5 - t))
                surface(axis + width * np.cos(ring) * across + .79 * np.sin(ring) * outward)
                for row in range(5):
                    for column in range(5 - row):
                        along = (row + .62) / 5.46
                        stud = center + direction * up * (length * (.5 - along))
                        bead(stud + outward * .646 + across * (column - 2 + row * .5) * 1.01, .53, .76, 1)
                root -= up * (length + 1.92)
                if i < 3:
                    hoop(root + up * .96, across, 1.34, .27)
        else:
            hoop(anchor(8963) - up * 3.8, outward, 5.1, .63)
            bead(anchor(8963) + outward * .88, .92, .92)
            bead(anchor(10494) + outward * .62, .83, .83)
            bead(root, 1.58, 1.54)
            bead(root + outward * 1.07, .96, .91, 1)
            hoop(root - up * 2.48, across, 1.5, .35)
            hoop(root - up * 5.04, outward, 1.72, .36)
            hoop(root - up * 7.72, across, 1.68, .36)
            center = root - up * 13.42
            bead(center, 3.86, 4.26)
            bead(center + up * 3.88, 1.45, .8)
            bead(center - up * 3.96, 1.37, .66)
            for angle in np.linspace(0, 2 * np.pi, 15, endpoint=False):
                ray = np.cos(angle) * outward + np.sin(angle) * across
                bead(center + ray * 3.49, .56, 1.42, 1)
        mesh = bpy.data.meshes.new('Pendant and hoops')
        mesh.from_pydata(points, [], quads)
        mesh.materials.append(frame)
        mesh.materials.append(facets)
        mesh.polygons.foreach_set('material_index', np.asarray(slots, 'i'))
        mesh.polygons.foreach_set('use_smooth', np.asarray(slots) == 0)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(mesh.name, mesh))
