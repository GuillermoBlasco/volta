"""Check a static GNM head before making its skin, groom and comparison camera."""

import numpy as np


def face_quality(head, points, repair=False):
    """Optionally project folded triangles back onto the positive side of their template normal, in place."""
    template = head['template_vertex_positions'].astype(float)
    if points.shape != template.shape or not np.isfinite(points).all():
        raise ValueError('The head must have finite GNM Head 4.0 vertex positions.')
    groups = dict(zip(head['vertex_group_names'], head['vertex_groups'] > .5))
    faces = head['triangles']
    faces = faces[groups['skin_exterior'][faces].all(1)]
    a, b, c = template[faces].transpose(1, 0, 2)
    axis = np.cross(b - a, c - a)
    axis /= (axis * axis).sum(1, keepdims=True)
    before = points.copy()
    for step in range(9):
        a, b, c = points[faces].transpose(1, 0, 2)
        area = (np.cross(b - a, c - a) * axis).sum(1)
        if not repair or area.min() > .02 or step == 8:
            break
        for i in np.flatnonzero(area <= .02):
            a, b, c = points[faces[i]]
            ratio = np.dot(np.cross(b - a, c - a), axis[i])
            if ratio < .1:
                gradient = np.cross([b - c, c - a, a - b], axis[i])
                points[faces[i]] += (.1 - ratio) * gradient / max((gradient ** 2).sum(), 1e-12)
    correction = 1000 * np.linalg.norm(points - before, axis=1).max()
    if area.min() <= 0 or correction > .65:
        raise ValueError('Unsafe fold in the facial surface. Reduce feature extremes or replace unclear views.')
    lids = np.array([12245, 12234])
    gaps = [1000 * (points[top, 1] - points[bottom, 1]) for top, bottom in (lids, head['mirror_indices'][lids])]
    if min(gaps) <= 0:
        raise ValueError('The lids cross. Reduce lid closure or select open-eyed views.')
    return {'skin_triangles': len(faces), 'minimum_oriented_area_ratio': round(float(area.min()), 5),
            'max_repair_mm': round(float(correction), 5), 'lid_openings_mm': np.round(gaps, 2).tolist(),
            'lip_separation_mm': round(float((points[12275, 1] - points[12281, 1]) * 1000), 2)}
