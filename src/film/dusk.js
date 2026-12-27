import { clamp } from '../data.js';
import { fitText } from '../type.js';

const settle = (t, seconds) => 1 - (1 - clamp(t / seconds, 0, 1)) ** 3;

function ink(g, size) {
  g.fillStyle = '#fff';
  g.shadowColor = 'rgba(0, 0, 0, .65)';
  g.shadowBlur = size * .24;
  g.shadowOffsetY = size * .045;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'center';
}

export const DUSK = {
  dusk(g, q, t, _, X) {
    const [x, y] = q.at, whole = q.whole ?? q.text, k = settle(t, .26);
    const size = fitText(g, whole, X(q.size), X(.286), 700, -.045);
    ink(g, size);
    g.textAlign = 'left';
    const left = X(x) - g.measureText(q.center ? q.text : whole).width / 2, base = X(.5625 * y);
    const kept = q.text.slice(0, q.kept ?? 0);
    if (kept) g.fillText(kept, left, base);
    g.globalAlpha *= k;
    g.fillText(q.text.slice(kept.length), left + g.measureText(kept).width, base + (1 - k) * size * .13);
  },
  note(g, q, t, _, X) {
    const [x, y] = q.at, k = settle(t, .25);
    const size = fitText(g, q.text, X(q.size), X(q.lamp ? .262 : .286), 500, -.02);
    g.globalAlpha *= k;
    if (q.lamp) {
      const h = X(.5625), shade = g.createLinearGradient(0, h * .74, 0, h);
      shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      shade.addColorStop(1, 'rgba(0, 0, 0, .75)');
      g.fillStyle = shade;
      g.fillRect(0, h * .74, X(1), h * .26);
    }
    ink(g, size);
    g.translate(X(x), X(.5625 * y) + (1 - k) * size * .15);
    g.fillText(q.text, 0, 0);
    if (q.lamp) {
      const on = t >= q.lamp;
      g.fillStyle = on ? '#5dffae' : 'rgba(255, 255, 255, .4)';
      g.beginPath();
      g.arc(-g.measureText(q.text).width / 2 - size * .65, -size * .33, size * .19, 0, 2 * Math.PI);
      g.fill();
    }
  },
  place(g, q, t, _, X) {
    const [x, y] = typeof q.at === 'function' ? q.at(q.t + t) : q.at;
    const size = fitText(g, q.text, X(q.size), X(.28), 700, .015);
    const k = settle(t, .22), up = q.dot ? size * 1.5 : 0;
    ink(g, size);
    g.globalAlpha *= k;
    g.translate(X(x), X(.5625 * y));
    if (q.dot) {
      g.strokeStyle = '#fff';
      g.lineWidth = size * .1;
      g.beginPath();
      g.moveTo(0, -size * .3);
      g.lineTo(0, -size * .3 - up * .55 * k);
      g.stroke();
      g.beginPath();
      g.arc(0, 0, size * .23 * (2 - k), 0, 2 * Math.PI);
      g.stroke();
    }
    g.fillText(q.text, 0, -up);
  },
};
