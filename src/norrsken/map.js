import { DEEP, FIRMS, FRAME, LIFTS, TIP, endAt, toWorld } from './plan.js';

const labels = {
  '-1': [['Spa', 48, 9]],
  0: [['FIKA', 29, 4], ['Exit', 17.6, 26], ['NFC', 23, 14], ['Inner Flow', 53, 12]],
  1: [['Orbit', 53, 10]],
  3: [['Town Hall', 54, 6]],
  4: [['Club', 51, 10]],
};

export function floorMap({ id, floors, walls, y }) {
  const points = [['Lifts', LIFTS[1].x, 11], ...(labels[id] || [])];
  for (const f of FIRMS) if (f.level === id) points.push([f.name, f.at.x, f.at.z]);
  const lines = walls.filter(w => w.y0 < y + 1.65 && w.y1 > y + 0.6 && Math.hypot(w.a[0] - w.b[0], w.a[1] - w.b[1]) > 0.7);
  return {
    names: points.map(([text, a, b]) => {
      const [x, z] = toWorld(a, b);
      const across = id === 2 && text !== 'Lifts';
      return { x, z, turn: FRAME.yaw + (across ? Math.PI / 2 : 0), text };
    }),
    draw(g, x, z, k, cx, cy, w, h, night) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = night ? '#192b39' : '#cddedd';
      g.fillRect(0, 0, w, h);
      const c = Math.cos(FRAME.yaw) * k, s = Math.sin(FRAME.yaw) * k;
      g.setTransform(c, s, -s, c, cx + (FRAME.x - x) * k, cy + (FRAME.z - z) * k);
      g.save();
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(TIP, 0);
      g.lineTo(endAt(DEEP), DEEP);
      g.lineTo(0, DEEP);
      g.closePath();
      g.clip();
      g.fillStyle = night ? '#3d424c' : '#fbf5ed';
      for (const f of floors) if (f.kind === 'flat') g.fillRect(f.x0, f.z0, f.x1 - f.x0, f.z1 - f.z0);
      g.restore();
      g.strokeStyle = night ? '#d2b696' : '#a58569';
      g.lineWidth = 0.46;
      g.beginPath();
      for (const l of lines) {
        g.moveTo(...l.a);
        g.lineTo(...l.b);
      }
      g.stroke();
      g.fillStyle = night ? '#7dd5be' : '#007569';
      for (const [, a, b] of points) {
        g.beginPath();
        g.arc(a, b, 1.18, 0, Math.PI * 2);
        g.fill();
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
}
