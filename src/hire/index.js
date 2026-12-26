// The choice of a hire scheme at work in the game: another bike under the rider, other signs on the maps, and a word at a bike that is not for her. The rules themselves are in docs/HIRE.md.
import { ICONS } from '../play/blips.js';
import { BRANDS, hire, mine, rideWith } from './brands.js';
const SUNK = -80, ROOM = 170; // where src/play/walk.js keeps a bike that nobody rides; metres round her in which stands with room show on the maps

export class Schemes {
  /** o: { bike, game, foot, ui, props, A, gps(), mode(), camera, again() } */
  constructor(o) {
    Object.assign(this, o); this.was = hire.brand; this.drawn = new Set(); this.near = new Set(); this.t = 0; this.A.scheme = id => this.choose(id); addEventListener('brand', () => this.change()); const word = this.foot.hint.bind(this.foot), key = this.foot.key.bind(this.foot);
    this.foot.hint = () => word() || this.word(); this.foot.key = k => k === 'use' && this.foot.active && !word() && this.word(true) || key(k); const beat = this.game.update.bind(this.game); this.game.update = (dt, ...a) => { this.step(dt); return beat(dt, ...a); };
  }
  /** From the menu. A bike that stands in the street, on the meter, ties her to its scheme. */
  choose(id) {
    if (!BRANDS[id] || id === hire.brand) return false; const L = this.foot.left; if (this.foot.active && L && !L.dock) { this.ui.toast('End this hire first', `Your ${mine().name} is still out there, and the meter runs.`, '', 3600); return false; } rideWith(id); return true;
  }
  change() {
    const G = this.game, F = this.foot, now = hire.brand, was = this.was; if (now === was) return; this.was = now; const back = s => { if (s.rack) this.props.racks.hand(s, was); else { s.b.gone = false; s.p.state.light = 0; for (const f of [this.props.dockPosts, this.props.dockBikes]) if (f) f.dirty = true; } };
    if (G.docked) { const s = G.docked.slot; this.again(); back(s); } else if (F.active) { if (F.left?.slot) { back(F.left.slot); F.left = null; F.meter = false; this.bike.root.position.y = SUNK; } this.bike.locked = false; } else G.trip = { from: 'the street', t: 0, m: 0 };
    this.bike.saddle(now); this.signs(true); this.ui.toast(BRANDS[now].name, now === 'bicing' ? 'Hire and return at the red docks.' : 'Take one and leave it at the bike stands, never at a Bicing dock.', now === 'bicing' ? '' : 'Only bikes of this company open for you.', 5200);
  }
  /** What somebody on foot is told beside a bike that is not hers to take. aloud: she tried. */
  word(aloud) {
    const F = this.foot, p = F.pos; if (F.away || F.busy || F.ask.open || F.left && !F.left.dock) return ''; let b = null, bd = 1.5; const fx = Math.sin(F.yaw), fz = -Math.cos(F.yaw); for (const s of this.props.racks.near(p.x, p.z, 2)) { if (s.b.gone || s.hers) continue; const x = s.b.x - p.x, z = s.b.z - p.z, d = Math.hypot(x, z), at = d - .6 * (x * fx + z * fz) / d; /* they stand close: the one she looks at */ if (at < bd) { bd = at; b = s; } }
    const other = b && BRANDS[b.b.brand], dock = !b && hire.brand !== 'bicing' && this.props.docks.some(d => Math.abs(d.x - p.x) < 30 && Math.abs(d.z - p.z) < 30 && d.slots.some(q => !q.b.gone && Math.hypot(q.b.x - p.x, q.b.z - p.z) < 1.9)); if (!b && !dock) return ''; const name = other?.name || (dock ? 'Bicing' : '');
    if (aloud) { this.ui.toast(name ? `This one is a ${name}` : 'Somebody’s own bicycle', name ? `You ride with ${mine().name}. Change it in the menu, under Ride.` : 'Locked. As it should be.', '', 3200); this.foot.sound.one('gear', .12, { rate: .7 }); return true; } return name ? `A ${name}. You ride with ${mine().name}` : '';
  }
  step(dt) { if ((this.t -= dt) > 0) return; this.t = .5; this.signs(); }
  /** Every bike of her scheme in the city, and the stands with room round about. Bicing has its docks on the maps already. */
  signs(anew) {
    const G = this.gps(), R = this.props.racks; if (!G) return; const shared = hire.brand !== 'bicing';
    if (anew || this.of !== hire.brand || this.seen !== R.version && performance.now() - this.when > 3000) { this.seen = R.version; this.when = performance.now(); if (this.of !== hire.brand) { this.of = hire.brand; Object.assign(ICONS.share, { c: mine().colour, name: `${mine().name} bikes` }); G.blips.sprites.clear(); } const old = this.drawn, all = this.drawn = new Set(); if (shared) for (const { x, z, n } of R.standing(hire.brand)) { const id = `share ${x} ${z}`; all.add(id); if (G.blips.get(id)?.count !== n) G.add({ id, x, z, icon: 'share', label: `${mine().name}, bike stands`, count: n, least: .13, data: { text: n === 1 ? 'One bike.' : `${n} bikes.` } }); } for (const id of old) if (!all.has(id)) G.remove(id); }
    const p = this.bike.pos, old = this.near, now = this.near = new Set(); if (shared && !this.foot.active) for (const d of R.here) { const n = d.slots.filter(q => q.b.gone && !q.hers).length; if (!n || Math.hypot(d.x - p.x, d.z - p.z) > ROOM) continue; const id = 'stands ' + d.id; now.add(id); if (G.blips.get(id)?.count !== n) G.add({ id, x: d.x, z: d.z, icon: 'stands', label: d.name, count: n, data: { text: `Room for ${n}.` } }); } for (const id of old) if (!now.has(id)) G.remove(id);
  }
}
