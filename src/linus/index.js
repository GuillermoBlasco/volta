import { OpenHouse } from '../villa/house.js';
import { GATE, NAME, PATIO, ROOMS, RISE, STREET, TURN, UPPER, toPlot, toWorld } from './site.js';

const PLAN = {
  name: NAME, line: 'The workshop of Linus Ekenstam, from his own model.', text: 'Cross the patio: the white door stands open. The stairs lead to his office.',
  TURN, toWorld, toHouse: toPlot, mid: [0, 20], corner: [0, 0], rise: RISE, bring: 130, drop: 190, seats: [], piano: { u: 1e3, w: 1e3 }, ground: 0, upper: UPPER, roof: ROOMS, trees() {},
  async load() { const [{ furnish }, { floorsOf, SEATS }] = await Promise.all([import('./rooms.js'), import('./floors.js')]); PLAN.seats = SEATS; return { furnish, floors: floorsOf }; },
  gate: (u, w) => u > GATE.left + 0.25 && u < GATE.right - 0.25 && w > -0.4 && w < 1.2, away: (u, w) => w < -0.65,
};
const MIDDLE = (GATE.left + GATE.right) / 2;

export class Studio extends OpenHouse {
  constructor(below) {
    super(below, PLAN); this.trees = []; const [x, z] = toWorld(MIDDLE, -0.8);
    this.G.gps?.add({ id: 'studio', x, z, icon: 'door', label: `${NAME} · Linus Ekenstam`, data: { text: 'His workshop, from his own model. Walk in through the open gate.', address: STREET, search: ['linus', 'ekenstam', 'workshop', 'taller', 'studio oak', 'talleres morlan'], visit: () => this.visit() } });
  }
  /** What the plate above the small map says. */
  get place() { const [, w] = toPlot(this.foot.pos.x, this.foot.pos.z); return { street: NAME, hood: w < PATIO ? 'Patio' : this.foot.y > this.floors.fy + 1.2 ? 'Office' : 'Workshop', cross: '', two: true }; }
  /** Puts her before the gate, then on the patio once the rooms are loaded (8 s at most). Does nothing while she is busy elsewhere. */
  async visit() {
    const { foot, G } = this, { walk, drive, ui } = G; if (foot.tied()) return; if (foot.away || drive?.races.on) return ui.toast(NAME, 'Return to the street first.', '', 2600);
    if (drive?.on) drive.leave(false); await walk.set(...toWorld(MIDDLE, -0.9), -TURN); walk.glide(0);
    for (let i = 0; i < 80 && !this.rooms && !this.failed; i++) await new Promise(r => setTimeout(r, 100));
    const [u, w] = toPlot(foot.pos.x, foot.pos.z); if (this.rooms && foot.on && !foot.floor && Math.hypot(u - MIDDLE, w) < 2) { foot.land(this.floors, ...toWorld(MIDDLE, 2.4), this.base, -TURN); this.enter(); }
  }
}
