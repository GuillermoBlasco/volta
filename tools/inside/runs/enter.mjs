// In through the Nativity door, out by the Passion door, in again from anywhere.
export default async t => {
  const r = {}, where = () => t.run(async () => { const P = await import('/src/inside/plan.js'), F = LDN.foot, I = LDN.below.temple; return { on: I.on, own: P.toOwn(F.pos.x, F.pos.z).map(v => +v.toFixed(2)), y: +(F.y - I.y).toFixed(2), hint: LDN.ui.h0, floor: !!F.floor, mode: LDN.below.mode, scene: LDN.bike.hero.root.parent.name }; });
  await t.street(1, -47, Math.PI); await t.run(() => LDN.below.temple.need()); await t.sleep(1200); r.before = await where(); await t.pic('walk-door');
  await t.run(() => LDN.act('use')); await t.sleep(1500); r.in = await where(); await t.pic('walk-in');
  await t.run(() => { LDN.K.gaze = true; }); await t.sleep(1500); await t.pic('walk-up'); await t.run(() => { LDN.K.gaze = false; });
  await t.run(() => { LDN.below.temple.stand(1.6, 30.6, Math.PI); }); await t.sleep(600); r.passion = await where(); await t.pic('walk-passion'); await t.run(() => LDN.act('use')); await t.sleep(1500); r.out = await where(); await t.pic('walk-out');
  await t.run(async () => { LDN.A.pause(); await LDN.below.temple.visit('passion'); }); await t.sleep(1000); r.visit = await where(); await t.pic('walk-visit'); return r;
};
