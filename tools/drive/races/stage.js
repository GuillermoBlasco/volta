const RATE = 48000, FRAME = 1000 / 60, SAY = .25;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const tremble = (x, k) => Math.sin(x * 2.1 + k) * .5 + Math.sin(x * 5.3 + k * 2.7) * .3 + Math.sin(x * 11.9 + k * 4.1) * .2;
const TAP = `registerProcessor('tap', class extends AudioWorkletProcessor { process(inputs, [out]) { inputs.forEach((p, i) => { for (let k = 0; k < 2; k++) { const from = p[k] || p[0]; if (from) out[2 * i + k].set(from); } }); return true; } })`;

/** Plays one shot after another in the running game, picture by picture. Needs the clock of clock.js. The fields of a shot are explained in shots.js. */
export class Stage {
  constructor(L) {
    Object.assign(this, { L, D: L.drive, R: L.drive.races, S: L.sound, shot: null, cam: null, pilot: null, tape: null, t: 0, blows: [] });
    const { D } = this, look = L.bike.camera, hands = D.hands, struck = D.struck;
    this.draw = L.finish.render;
    L.finish.shutter = () => clamp((L.finish.look.shutter || 8) * .045, 0, .62);
    L.bike.camera = (camera, dt, keys) => { look(camera, dt, keys); this.film(camera, dt); };
    D.hands = keys => this.hands(hands.call(D, keys));
    D.struck = (blow, at, what) => { this.blows.push([+blow.toFixed(2), what === 'wall' ? 'wall' : 'car']); struck.call(D, blow, at, what); };
  }

  /** A place on the course: metres along the way, metres to the right of the line. */
  on(m, s = 0) {
    const Q = this.R.line, at = Q.findIndex(q => q.way >= m), i = clamp(at < 0 ? Q.length - 1 : at, 1, Q.length - 1), a = Q[i - 1], b = Q[i], k = clamp((m - a.way) / Math.max(.01, b.way - a.way), 0, 1), dx = mix(a.dx, b.dx, k), dz = mix(a.dz, b.dz, k);
    return { i, x: mix(a.x, b.x, k) - dz * s, z: mix(a.z, b.z, k) + dx * s, yaw: Math.atan2(dx, -dz) };
  }
  put(body, m, s, kmh) { const q = this.on(m, s); body.place(q.x, q.z, q.yaw); body.vx = body.fx * kmh / 3.6; body.vz = body.fz * kmh / 3.6; return q; }
  /** What the player's hands do to stay s metres to the right of the line, whoever is in the way. far: metres the eyes look ahead, and share: seconds more. */
  aim(s = 0, far = 7, share = .42) { const c = this.D.body, w = this.on(this.R.line[this.pilot.i].way + far + Math.max(0, c.v) * share, s), dx = w.x - c.x, dz = w.z - c.z, d = Math.hypot(dx, dz) || 1, side = dz * c.fx - dx * c.fz; return { steer: clamp(Math.atan2(2 * c.length * side / d, d) / c.lockAt(Math.max(0, c.v)), -1, 1), stick: true }; }

  hands(own) {
    const { shot, pilot, R, D } = this;
    if (!shot || !pilot) return own;
    if (R.state === 'done') return { ...own, go: 0, steer: pilot.hands(1 / 60, D.body, R.outlines).steer, stick: true, brake: D.body.v > 1 ? 1 : 0, hold: D.body.v <= 1 };
    if (R.state !== 'go') return { ...own, ...shot.hands?.(this.t, own, this) };
    const h = pilot.hands(1 / 60, D.body, R.outlines);
    return { ...own, ...h, boost: false, ...shot.hands?.(this.t, h, this) };
  }

  body(who) { return who === 'me' ? this.D.body : this.R.rivals[who].body; }
  /** Beside the road at m, s and `up`: turns after a car, `lead` seconds ahead of it. */
  side({ m, s, up = .7, lens, who = 'me', lead = 0, lag = 9, high = .7, shake = 0 }) {
    const q = this.on(m, s); let at = null;
    return (t, dt) => {
      const c = this.body(who), want = [c.x + c.vx * lead, high, c.z + c.vz * lead], fresh = !at, n = shake * clamp(14 / (Math.hypot(c.x - q.x, c.z - q.z) + 4), 0, 1.4);
      at = fresh ? want : mix3(at, want, 1 - Math.exp(-dt * lag));
      return { eye: [q.x + tremble(t * 9, 1) * n, up + tremble(t * 11, 2) * n, q.z + tremble(t * 9, 3) * n], at, lens: mix(...lens, ease(0, this.shot.sec, t)), fresh };
    };
  }
  /** Goes with a car: eye and at are [right, up, ahead] of it, each at the start and at the end of the shot. */
  with({ eye, at, lens, who = 'me', shake = .012, loose = 14, level = false }) {
    let yaw = null;
    return (t, dt) => {
      const c = this.body(who), fresh = yaw === null, k = ease(0, this.shot.sec, t), v = shake * clamp(c.speed / 40, 0, 1.2);
      yaw = fresh ? c.yaw : yaw + Math.atan2(Math.sin(c.yaw - yaw), Math.cos(c.yaw - yaw)) * (1 - Math.exp(-dt * loose));
      const fx = Math.sin(yaw), fz = -Math.cos(yaw), place = ([r, u, f]) => [c.x + fx * f - fz * r, u, c.z + fz * f + fx * r], e = place(mix3(...eye, k));
      return { eye: [e[0] + tremble(t * 13, 1) * v, e[1] + tremble(t * 17, 2) * v, e[2] + tremble(t * 13, 3) * v], at: place(mix3(...at, k)), lens: mix(...lens, k), fresh, roll: level ? 0 : clamp(-(c.side2 || 0) * .0022, -.05, .05) };
    };
  }
  /** Puts the eye where the shot wants it, with the means of src/drive/shots.js, which knows slopes and kerbs. */
  film(camera, dt) {
    const q = this.cam?.(this.t, dt); if (!q) return;
    const c = this.D.body, s = this.D.shots, fits = s.fits, seen = ([x, y, z]) => { const p = [-(x - c.x) * c.fz + (z - c.z) * c.fx, y, (x - c.x) * c.fx + (z - c.z) * c.fz]; return [p, p]; };
    s.fits = () => true; s.now = { eye: seen(q.eye), at: seen(q.at), lens: [q.lens, q.lens], side: 1, ahead: 0, high: true, sec: 9 }; s.cut = false;
    s.put(camera, 0); s.now = null; s.fits = fits; this.D.looks.seat(false);
    if (q.roll) camera.rotation.z = q.roll;
    if (q.fresh) camera.userData.cut = true;
  }

  /** Lets the game play into a tape instead of a speaker. The tape has four pairs of tracks: all together, the cars of the race, the town, and the signals, which carry the town too once the echo of src/transit/echo.js is up. */
  async listen(frames) {
    const { S, D, L } = this, quantum = 128 / RATE, tape = new OfflineAudioContext(8, Math.ceil((frames + 3) / 60 * RATE), RATE); await S.cooked;
    S.c = tape; S.taping = true; S.open(tape); S.ears.update(.03, L.bike, true, 'ride'); S.m.out.gain.value = S.m.out.gain.was = 1;
    D.motor.on = true; D.motor.plug(S.m); for (let i = 0; i < 400 && !D.motor.desks.get(S.m)?.node; i++) await this.rest(10);
    const desk = D.motor.desks.get(S.m); if (!desk?.node) throw new Error('The car has no sound: src/drive/speaker.js did not start');
    desk.character = null;
    const code = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })); await tape.audioWorklet.addModule(code); URL.revokeObjectURL(code);
    const tap = new AudioWorkletNode(tape, 'tap', { numberOfInputs: 4, numberOfOutputs: 1, outputChannelCount: [8], channelCount: 2, channelCountMode: 'explicit' });
    S.m.out.disconnect(); [S.m.out, desk.node, S.m.town, S.m.ui].forEach((n, i) => n.connect(tap, 0, i)); tape.destination.channelCount = 8; tape.destination.channelInterpretation = 'discrete'; tap.connect(tape.destination);
    let n = 0, all = null;
    this.tape = {
      next() { const p = tape.suspend(Math.round(++n / 60 / quantum) * quantum); if (all) tape.resume(); else all = tape.startRendering(); return p; },
      async end() { tape.resume(); const b = await all, a = new Float32Array(Math.round(frames / 60 * RATE) * 8); for (let k = 0; k < 8; k++) { const d = b.getChannelData(k); for (let i = 0; i * 8 < a.length; i++) a[i * 8 + k] = d[i]; } return a; },
    };
  }

  /** Hands bytes to the tool. As a blob: Chrome takes thirty times as long over a bare array the size of a 4K picture. It keeps every blob until the page is cleared up, which needs Chrome started with --expose-gc. */
  async post(url, bytes) {
    const body = new Blob([bytes]), send = () => fetch(url, { method: 'POST', mode: 'no-cors', body });
    this.posts = (this.posts || 0) + 1; if (this.posts % 12 === 0) globalThis.gc?.();
    return send().catch(async () => { globalThis.gc?.(); await this.rest(300); return send(); });
  }
  rest(ms) { return new Promise(r => TIME.later(r, ms)); }
  /** Whatever counts on from shot to shot begins anew, so that a shot does not depend on the one before it. */
  forget() { const T = this.L.traffic; for (const q of [T, T.people, this.L.street, this.L.life]) q.k = 1; if (T.buses) Object.assign(T.buses, { cur: 0, age: 9, runs: [], rails: [], was: undefined }); T.loose.length = 0; T.clear(); }

  /** Builds the place, puts everybody where the shot begins and stops the clock, `warm` seconds before the first picture. frames: how long the tape is. */
  async set(s, frames) {
    const { L, D, R } = this;
    if (TIME.on) TIME.run();
    this.shot = this.cam = this.pilot = null; L.finish.render = this.draw;
    if (R.on) R.giveUp();
    R.close(); L.play.dares.wait = 1e9; L.play.dares.now = null; L.ui.saved.rain = 0; L.A.when(s.light || 'golden'); L.A.weather(); D.mine.damage?.mend(D.mine); D.view.choose('behind'); D.shots.end(); D.shots.skip = null; R.turn = 3; L.traffic.density = s.traffic ?? .7;
    if (s.map) await this.unfold(s.map);
    if (s.race) { await R.begin(s.race); for (let i = 0; i < 600 && (R.state !== 'red' || D.busy()); i++) await this.rest(20); if (R.state !== 'red') throw new Error('No race to film: ' + s.race); }
    if (s.at !== undefined) { const q = this.on(s.at, s.s); D.stand(q.x, q.z, q.yaw); await this.rest(120); await L.cells.whole(q.x, q.z, 2); L.city.relief.fill(q.x, q.z); }
    await this.rest(1200); await this.listen(frames); await TIME.stop(11);
    L.clock = 40; this.forget(); L.ui.hint(''); L.ui.toastEl?.classList.add('off'); D.boost.gas = D.boost.focus = 1; D.motor.gauge.forget(); L.finish.render = () => {}; this.t = -(s.warm || 0);
    if (s.at !== undefined) this.race(s);
    if (s.red !== undefined) { R.t = s.red - (s.warm || 0); D.shots.skip = D.shots.seen = R.start; D.shots.end(); D.view.reset(D.body.yaw); this.drive(s, R.start.at); }
    if (s.view) D.view.choose(s.view);
    this.shot = s; s.go?.(this);
  }
  /** Somebody for the wheel of the player's car, who makes no mistakes. */
  drive(s, i) { const { R } = this, P = R.rivals[0].pilot.constructor, p = this.pilot = new P(R.line, s.skill ?? 1.03, 13); p.start(i); for (const q of [this, ...R.rivals]) q.pilot.calm = 1e9; return p; }
  /** In the middle of a race: s.at metres along the way at s.kmh. s.cars: each rival as [metres ahead, metres right of the line, km/h, skill]. */
  race(s) {
    const { D, R } = this, gate = m => { const k = R.gates.findIndex(g => g.m > m + 20); return k < 0 ? R.gates.length - 1 : k; };
    R.t = -.0001; TIME.step(FRAME); R.board.start(null); D.view.off = 0;
    const q = this.put(D.body, s.at, s.s, s.kmh), p = this.drive(s, q.i); p.aside = p.want = s.s || 0; if (s.prefer !== undefined) p.prefer = s.prefer;
    D.view.reset(D.body.yaw); D.looks.park(D.body); D.tell(); R.t = R.time = s.time ?? s.at / 30; R.gate = gate(s.at); R.mark(); R.guide.pilot.start(q.i);
    R.rivals.forEach((r, i) => { const [ahead, side, kmh, skill] = s.cars?.[i] || [-260 - 30 * i, 0, 90], w = this.put(r.body, Math.max(2, s.at + ahead), side, kmh); r.pilot.start(w.i); r.pilot.aside = r.pilot.want = side; if (s.cars?.[i]) r.pilot.prefer = side; if (skill) r.pilot.skill = skill; r.gate = gate(s.at + ahead); });
    this.forget();
  }
  /** Opens the map of the city with nothing on it but the races. */
  async unfold({ from, style }) {
    const { L, D } = this, G = D.gps(); G.saved.hide = [...new Set([...G.blips.all.values()].map(b => b.kind))].filter(k => k !== 'race'); for (const k in G.saved.layers) G.saved.layers[k] = false;
    L.go(...from); L.fly = null; await L.there(); L.A.map(); await this.rest(1500); if (G.big.live) G.big.live.on = G.big.live.buses = false;
    document.head.append(Object.assign(document.createElement('style'), { id: 'mapstyle', textContent: style }));
  }

  /** One sixtieth of a second. shown: whether a picture is drawn. url: where its dots go, bottom row first. Gives what there was to see. */
  async step(shown, url) {
    const { L, shot } = this, here = at => Math.abs(this.t - at) < 1 / 120;
    L.finish.render = shown ? this.draw : () => {};
    if (here(-SAY) && shot.cam) this.cam = this[shot.cam[0]](shot.cam[1]);
    for (const [at, f] of shot.cues || []) if (here(at)) f(this);
    shot.each?.(this.t, this); TIME.step(FRAME);
    const sent = url && this.post(url, this.dots()), seen = this.seen();
    await this.tape.next(); this.t += 1 / 60; await sent; return seen;
  }
  dots() { const { renderer } = this.L, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, all = this.all?.length === w * h * 4 ? this.all : this.all = new Uint8Array(w * h * 4); renderer.setRenderTarget(null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, all); return all; }
  seen() { const { L, D, R } = this, c = D.body, e = L.camera.position, k = R.line?.[R.closest(c)]; return { t: +this.t.toFixed(3), state: R.state, way: k && Math.round(k.way), kmh: Math.round(c.speed * 3.6), place: R.on ? R.order().findIndex(q => q.me) + 1 : 0, x: +c.x.toFixed(2), z: +c.z.toFixed(2), wear: +(c.damage?.wear || 0).toFixed(3), eye: [e.x, e.y, e.z].map(v => +v.toFixed(2)), turn: +L.camera.rotation.y.toFixed(4), d: +Math.hypot(e.x - c.x, e.z - c.z).toFixed(2), blows: this.blows.splice(0) }; }
  async end(url) {
    const a = await this.tape.end(); await this.post(url, a);
    if (this.shot.map) { this.D.gps().big.leave(); for (const e of document.querySelectorAll('#mapstyle, #arrow, .pulse')) e.remove(); }
    this.S.taping = false; this.tape = this.cam = this.shot = this.pilot = null; TIME.run(); this.L.finish.render = this.draw;
  }
}
