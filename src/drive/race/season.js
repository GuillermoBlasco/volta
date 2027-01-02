import { RACES, RIVALS } from './places.js';
import './season.css';
import './patrol.css';

/** Seconds for a good lap of the old track. */
const LAP = 150;

/** What each rival asks for, by kit: the second race, a third thing, when that is done, the paint one wins with its colour, and the race the third thing is done in, if it is one. The first race is the one at their home. */
const EVENTS = {
  nit: ['arago', 'Win a red-light dare', r => r.dares >= 1, 'Taxi gold', '#ffbf24'],
  corall: ['poblenou', 'Escape the police', (_, c) => c.escapes >= 1, 'Coral', '#fa415d'],
  brasa: ['platja', 'Bank 5,000 bounty in one escape', (_, c) => c.best >= 5000, 'Ember', '#ff6715'],
  pols: ['arago', 'Win two red-light dares', r => r.dares >= 2, 'Pearl', '#fff6db'],
  seda: ['tibidabo', 'Win at the Sagrada Família', r => r.won.includes('sagrada'), 'Silk violet', '#9638df', 'sagrada'],
  ona: ['meridiana', 'Bank 10,000 total bounty', (_, c) => c.bounty >= 10000, 'Electric blue', '#2372fa'],
  fletxa: ['poblenou', 'Escape the police three times', (_, c) => c.escapes >= 3, 'Express lime', '#b6ed24'],
  bruna: ['universitat', 'Win three red-light dares', r => r.dares >= 3, 'Courier red', '#e0202b'],
  camps: ['litoral', 'Bank 15,000 bounty in one escape', (_, c) => c.best >= 15000, 'Patrol blue', '#1f49c4'],
  port: ['glories', 'Escape the police five times', (_, c) => c.escapes >= 5, 'Harbour green', '#0fa39b'],
  xavi: ['montjuic', `Lap of the Montjuïc Circuit in ${LAP / 60 | 0}:${LAP % 60}`, r => r.best.circuit <= LAP, 'Midnight purple', '#5a35b0', 'circuit'],
  greta: ['mig', 'Gold from the university to the sea', r => r.won.includes('mar'), 'Ice grey', '#a9b8c6', 'mar'],
  ernest: ['vallvidrera', 'Gold on the homeward Ronda de Dalt', r => r.won.includes('torna'), 'Old burgundy', '#7d1735', 'torna'],
  comtessa: ['rondadalt', 'Bank 40,000 total bounty', (_, c) => c.bounty >= 40000, 'Carmine', '#c4122c'],
  navalla: ['litoral', 'Win ten different races', r => r.won.length >= 10, 'Razor silver', '#e3e8ec'],
};
/** The list, the one to beat last first. */
const RANKS = ['navalla', 'comtessa', 'greta', 'ernest', 'xavi', 'camps', 'port', 'brasa', 'bruna', 'seda', 'nit', 'pols', 'corall', 'ona', 'fletxa'];
const route = id => RACES.find(r => r.id === id).name;

export class Season {
  constructor(races) { this.races = races; }
  get store() { return this.races.store.season ??= { podiums: [], legs: {}, paint: null }; }
  status(kit) {
    const first = RIVALS.find(r => r.kit === kit).home, [second, extra, met, paint, colour, third] = EVENTS[kit];
    const r = this.races.store, s = this.store, legs = s.legs[kit] || 0;
    const goals = [
      { label: 'Top three · ' + route(first), id: first, done: s.podiums.includes(first) || r.won.includes(first) },
      { label: 'Win · ' + route(second), id: second, done: r.won.includes(second) },
      { label: extra, id: third ?? null, done: met(r, this.races.saved().chase || {}) }
    ];
    const count = goals.filter(g => g.done).length;
    return { goals, count, legs, paint, colour, next: legs === 1 ? second : first, ready: legs < 2 && (legs > 0 || count >= 2) };
  }
  opponent(id) {
    if (!this.duel || !Object.hasOwn(EVENTS, this.duel)) return null;
    const s = this.status(this.duel);
    if (s.next !== id || !s.ready) return null;
    return RIVALS.find(r => r.kit === this.duel);
  }
  cancel() { this.duel = null; }
  start(kit) {
    const s = this.status(kit), r = this.races;
    if (!s.ready || r.state !== 'done' || r.drive.chase.on) return;
    r.begin(s.next, kit);
  }
  finish(place) {
    const s = this.store, id = this.races.race.id, kit = this.opponent(id)?.kit;
    this.outcome = null;
    this.cancel();
    if (!kit) {
      if (id !== 'dare' && place <= 3 && !s.podiums.includes(id)) s.podiums.push(id);
      return;
    }
    const { legs, paint } = this.status(kit);
    if (place === 1) {
      s.legs[kit] = legs + 1;
      if (legs === 1) s.paint = kit;
    }
    this.outcome = { kit, text: place !== 1 ? `Leg ${legs + 1} lost` : legs === 0 ? 'First leg won' : `${paint} race paint earned` };
  }
  wear(on) {
    const d = this.races.drive, look = d.tesla;
    if (!look || d.car) return;
    const kit = on && this.store.paint;
    if (kit && this.store.legs[kit] === 2) look.racePaint = this.status(kit).colour;
    else if (look.racePaint) look.racePaint = null;
    else return;
    look.paint(look.colour);
  }
  results() {
    const end = this.races.board.end, go = end.querySelector('.go');
    const ready = RIVALS.filter(r => this.status(r.kit).ready);
    const first = this.outcome?.kit || ready[0]?.kit || RANKS.findLast(kit => this.status(kit).legs < 2) || this.store.paint || RANKS[0];
    if (this.outcome) {
      const line = document.createElement('strong');
      line.textContent = this.outcome.text;
      end.querySelector('.sub').append(document.createElement('br'), line);
    }
    const button = document.createElement('button');
    button.textContent = ready.length ? `The list · ${ready.length} ready` : 'The list';
    button.onclick = () => this.open(first);
    go.append(button);
  }
  open(kit) {
    const end = this.races.board.end, s = this.status(kit), selected = this.store.paint === kit;
    const panel = end.querySelector('.season') || document.createElement('section');
    panel.className = 'season';
    panel.style.setProperty('--swatch', s.colour);
    panel.innerHTML = `<header><h3>The list</h3><button data-back>Results</button></header>
      <p>${RIVALS.length} drivers. Complete any two goals for a showdown. Win both legs for race paint.</p>
      <div class="season-grid"><nav>${[...RIVALS].sort((a, b) => RANKS.indexOf(a.kit) - RANKS.indexOf(b.kit)).map(r => {
        const t = this.status(r.kit);
        return `<button data-kit="${r.kit}" aria-pressed="${kit === r.kit}"><span><i>${RANKS.indexOf(r.kit) + 1}</i>${r.name}</span><b>${t.legs === 2 ? 'Won' : t.ready ? 'Leg ' + (t.legs + 1) : t.count + '/2'}</b></button>`;
      }).join('')}</nav><div class="season-goals">
      ${s.goals.map(g => `<button ${g.id ? `data-race="${g.id}"` : 'disabled'}><b>${g.done ? '✓' : '○'}</b> ${g.label}${g.id ? ' →' : ''}</button>`).join('')}
      <p><i></i>${s.paint} · your car in races only</p>
      ${s.legs === 2 ? `<button class="main" data-wear>${selected ? 'Use original paint' : 'Wear ' + s.paint}</button>` : `<button class="main" data-leg ${s.ready ? '' : 'disabled'}>${s.ready ? `Leg ${s.legs + 1}/2 · ${route(s.next)} →` : 'Showdown locked'}</button>`}</div></div>`;
    if (!panel.isConnected) end.append(panel);
    panel.querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest' });
    panel.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      const a = b.dataset;
      if (a.kit) this.open(a.kit);
      if (a.race) this.races.begin(a.race);
      if ('leg' in a) this.start(kit);
      if ('back' in a) panel.remove();
      if ('wear' in a) { this.store.paint = selected ? null : kit; this.races.save(); this.open(kit); }
    };
  }
}
