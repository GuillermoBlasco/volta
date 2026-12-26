import { me, lookOf } from './me.js';

/** Puts on the rider and the bike what was chosen, whenever it changes: before the start, behind the loading screen, and later from the menu. */
export class Wardrobe {
  /** ready(meshes): makes new things ready on the graphics card, so that nothing stops when they come into the picture. `done` resolves when the rider wears what was asked for last. */
  constructor({ bike, ui, ready }) { Object.assign(this, { bike, ui, ready }); this.done = this.wear(); addEventListener('me', () => { this.done = this.wear(); }); }
  async wear() {
    const { bike, ui } = this; if (bike.livery !== me.bike) { ui.saved.livery = me.bike; bike.dress(me.bike); } if (!bike.hero) return;
    const { person, coat, helmet } = lookOf(me), now = bike.hero.look; if (now.person === person && now.coat === coat && now.helmet === helmet) return bike.hero.coming?.done;
    try { await bike.hero.become({ person, coat, helmet }, this.ready); } catch (e) { console.warn('stays as they are:', e); }
  }
}
