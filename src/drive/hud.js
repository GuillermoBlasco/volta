import { holdButton } from '../touch.js';
import { Dash } from './dash.js';
const CSS = `#ui.driving :is(.meter, .points, .spec, .trip) { display: none } #ui.driving .pads { display: none } #ui.driving .wind { bottom: 90px } #ui.driving .hint { bottom: auto; top: 84px } #ui.driving.cabin :is(.gps-box, .speed) { opacity: 0 } #ui.driving.cabin .roadsign.on { display: none }
.carpads { position: absolute; right: 20px; bottom: 154px; display: none; gap: 10px; flex-direction: column; align-items: flex-end } .touch.driving .carpads { display: flex } .carpads button { pointer-events: auto; min-width: 62px; height: 62px; padding: 0 12px; border-radius: 31px; background: #14161ab8; color: #fff; font-weight: 700; font-size: 14px; touch-action: none } .carpads div { display: flex; gap: 10px } .carpads .race-go { background: #ffc21a; color: #14161a } .carpads [hidden] { display: none }
.wiring { position: absolute; left: 50%; top: 58%; transform: translateX(-50%); width: 240px; text-align: center; font: 700 15px/1 var(--font-sans); text-transform: uppercase; letter-spacing: .06em; text-shadow: 0 2px 8px #000c } .wiring i { display: block; height: 8px; margin-top: 9px; background: #000a; border: 1.5px solid #fff9 } .wiring i::after { content: ''; display: block; height: 100%; width: var(--k); background: #ffb21e }
.roadsign { position: absolute; right: 196px; bottom: 92px; width: 42px; height: 42px; border-radius: 50%; background: #fff; border: 6px solid #d4121f; color: #14161a; display: none; place-items: center; font-weight: 800; font-size: 16px; line-height: 1; letter-spacing: -.02em } #ui.driving .roadsign.on { display: grid } #ui.driving .speed.off ~ .roadsign.on { display: none } .roadsign.over { animation: over .5s ease-in-out infinite alternate } @keyframes over { to { background: #ffd9d9 } }
@media (max-width: 640px) { .roadsign { right: 24px; bottom: 132px; width: 38px; height: 38px } .carpads { right: 14px; bottom: 182px } } @media (max-height: 560px) { .roadsign { right: 22px; bottom: 84px } .carpads { flex-direction: row; bottom: 84px; right: 84px } .carpads button { height: 52px } } @media (prefers-reduced-motion: reduce) { .roadsign.over { animation: none } }`;
const make = (tag, name, html, into) => { const e = document.createElement(tag); e.className = name; e.innerHTML = html; into.append(e); return e; };

/** What is written on the screen while one drives: the speed limit of the street beside the speed, and buttons for fingers. */
export class DriveHud {
  constructor(ui, drive) {
    this.root = ui.root; this.drive = drive; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); this.sign = make('b', 'roadsign', '', this.root); this.sign.setAttribute('aria-label', 'Speed limit');
    const p = make('div', 'carpads', '<button class="race-go" hidden>Race!</button><div><button>Horn</button><button>View</button></div><div><button>Get out</button><button>Slide</button></div><div><button>Boost</button><button>Brake</button></div>', this.root), [race, horn, view, out, slide, boost, brake] = p.querySelectorAll('button'); this.race = race; race.onclick = () => drive.races.enter();
    horn.onclick = () => drive.key('bell'); view.onclick = () => drive.key('view'); out.onclick = () => drive.key('use');
    holdButton(slide, down => drive.K.skid = down); holdButton(brake, down => drive.K.brake = down); holdButton(boost, down => drive.K.sprint = down);
    this.dash = new Dash(this.root); this.wires = make('div', 'wiring off', 'Hotwiring<i></i>', this.root); this.t = 0;
  }
  /** How far the car without a key has got, 0 to 1; null when it runs. */
  wiring(k) { this.wires.classList.toggle('off', k === null); if (k !== null) this.wires.style.setProperty('--k', `${(k * 100).toFixed(0)}%`); }
  show(on) { this.root.classList.toggle('driving', on); if (on) this.root.classList.remove('strolling'); else this.sign.classList.remove('on'); }
  /** A race can begin here. */
  raceable(on) { this.race.hidden = !on; }
  inside(on) { this.root.classList.toggle('cabin', on); }
  update(dt, d) {
    if ((this.t += dt) < .25) return; this.t = 0; const S = d.streets, c = d.body, q = S.nearest(c.x, c.z, 16, 7), limit = q && q.d < S.w[q.e] / 2 + 2 ? S.speed[q.e] : 0;
    this.sign.classList.toggle('on', limit > 0); if (limit && limit !== this.limit) this.sign.textContent = limit; this.limit = limit; this.sign.classList.toggle('over', limit > 0 && c.speed * 3.6 > limit + 9);
  }
}
