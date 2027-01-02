import { Pilot } from './pilot.js';
import { TOP } from './route.js';

/** What a rival does better than elsewhere on the race that is their home (`home` in places.js, and the trick they boast of there). */
export class LocalPilot extends Pilot {
  constructor(line, skill, seed, home) {
    super(line, skill, seed);
    this.home = home;
  }

  watch(car, others, streets) {
    if (this.home === 'granvia') return super.watch(car, others, streets, 4);
    if (this.home === 'lescorts' || this.home === 'glories') return super.watch(car, others, streets, 3, .1);
    super.watch(car, others, streets);
  }

  form(dt) {
    const skill = super.form(dt), { v, bore } = this.line[this.i];
    if (this.home === 'gracia' && v < 14) return skill * 1.1;
    if (this.home === 'gaudi' && v < 20) return skill * 1.09;
    if ((this.home === 'montjuic' || this.home === 'montjuicgp') && v >= 14 && v < 34) return skill * 1.09;
    if (this.home === 'rondadalt' && bore) return skill * 1.07;
    if (this.home === 'diagonal' && v >= TOP - 1) return skill * 1.1;
    return skill;
  }

  power(climb) {
    if (this.home === 'meridiana' && this.m < 110) return 1.22;
    if ((this.home === 'guinardo' || this.home === 'carmel') && climb > .015) return 1.18;
    if ((this.home === 'litoral' || this.home === 'vallvidrera' || this.home === 'rondadalt') && this.line[this.i].bore) return 1.14;
    if (this.home === 'mig' && this.line[this.i].v > TOP) return 1.12;
    if (this.home === 'diagonal' && this.line[this.i].v >= TOP - 1) return 1.16;
    return 1;
  }
}
