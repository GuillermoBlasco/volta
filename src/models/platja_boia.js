// The yellow buoy that ends the bathing water, two hundred metres out.
export const meta = { id: 'platja_boia', name: 'Bathing buoy', kind: 'street', about: 'Up to here the sea belongs to swimmers.' };
export function build(k, detail) { const n = detail ? 8 : 24, P = { paint: [k.lathe([[0, -.3], [.24, -.26], [.38, -.05], [.4, .1], [.33, .32], [.16, .46], [.05, .5], [.05, .58], [0, .58]], 0xe8b80e, n)], matte: [k.torus(.4, .02, 0x3f4a2a, 0, .02, 0, Math.PI / 2)], metal: [] }; if (!detail) P.metal.push(k.torus(.05, .01, 0x8f9494, 0, .62)); return { parts: P }; }
