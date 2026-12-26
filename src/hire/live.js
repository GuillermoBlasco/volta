// Where Cooltra's bikes really stand, once a minute. The company publishes it (GBFS 3.0, CC BY 4.0); our own server passes it on, because the company's lets no other page read it (deploy/live.js).
// Lime and Bolt publish nothing for Barcelona. Without an answer, or with an empty one, the draw of the day stays.
import { project } from '../city.js';
const EVERY = 60, WAIT = 2500;
export class Live {
  constructor(racks) { this.racks = racks; this.t = 0; this.n = 0; }
  async ask(ms = 15000) {
    this.t = 0; if (/[?&](film|still)/.test(location.search)) return 0; const stop = new AbortController(), bell = setTimeout(() => stop.abort(), ms);
    try { const r = await fetch('./live/cooltra.json', { signal: stop.signal }); if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) throw new Error(`${r.status}`); const { bikes } = await r.json(); this.n = this.racks.report(bikes.filter(b => b[3]).map(([id, lat, lon]) => [id, ...project(lat, lon)])); this.failed = null; } catch (e) { this.failed = String(e.message ?? e); } finally { clearTimeout(bell); }
    return this.n;
  }
  /** Before the first street is built the answer may take a moment, not longer. */
  first() { return this.ask(WAIT); }
  step(dt) { if ((this.t += dt) > EVERY && !document.hidden) this.ask(); }
}
