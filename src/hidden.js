// Map buildings that stand wholly inside another one, found by tools/overlap.py: drawing both makes their walls flicker.
// The Cadastre's pieces never overlap, and landmarks name what they replace by outline (`covers`).
// 48603 and 48607 are the breakwater of Marina Vela and the square beside Hotel W, no houses: src/port/quay/ builds the raised walk.
export const HIDDEN = [48603, 48607];
