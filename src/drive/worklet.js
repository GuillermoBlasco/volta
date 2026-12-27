import { CarSynth } from './synth.js';

registerProcessor('volta-car', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o }) { super(); this.car = new CarSynth(sampleRate, o.character); this.port.onmessage = ({ data: d }) => { if (d.length) this.car.tell(d); else if (d.blow) this.car.strike(...d.blow); else if (d.character) this.car.choose(d.character); }; }
  process(_, [[left, right]]) { this.car.render(left, right); return true; }
});
