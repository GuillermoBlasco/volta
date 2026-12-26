const W = 1024, H = 596;
let made = null;

/** The wide screen in the middle of the car, as a picture that src/drive/index.js draws on: { canvas, g, material, dirty() }. One for the whole game. */
export function screen(k) {
  if (made) return made; const T = k.THREE, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const g = canvas.getContext('2d', { alpha: false }); g.fillStyle = '#e9ecee'; g.fillRect(0, 0, W, H);
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.generateMipmaps = true;
  const material = new T.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: map, roughness: .16 }); material.name = 'car screen'; material.userData.noShadow = true;
  material.onBeforeCompile = s => { s.uniforms.uNight = k.U.uNight; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(.85, .2, uNight);'); }; material.customProgramCacheKey = () => 'car-screen';
  return made = { canvas, g, material, dirty() { map.needsUpdate = true; } };
}
export const theScreen = () => made;

const LEFT = 300, INK = '#1b1d20', DIM = '#7c8288', round = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/** Draws the live screen: speed, limit and gear on the left, the map of the game on the right, turned with the car. map: the small map of src/play/minimap.js. */
export function drawScreen(map, { kmh, limit, gear, street, hour, night, goal, turn, line }) {
  const S = made; if (!S) return; const g = S.g, ink = night ? '#e8eaec' : INK, paper = night ? '#15171a' : '#f1f3f4', dim = night ? '#8b9197' : DIM; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = paper; g.fillRect(0, 0, W, H);
  const sheet = map?.sheet, B = map?.at, p = map?.p; g.save(); g.beginPath(); g.rect(LEFT, 0, W - LEFT, H); g.clip(); g.fillStyle = night ? '#1c1f23' : '#e3e2dc'; g.fillRect(LEFT, 0, W - LEFT, H); const cx = LEFT + (W - LEFT) / 2, cy = H * .68;
  if (sheet && B && p) { const k = 2.6 * map.k / B.k / map.d, a = -line.yaw; g.translate(cx, cy); g.rotate(a); g.scale(k, k); g.drawImage(sheet, (B.x - p.x) * B.k * map.d - sheet.width / 2, (B.z - p.z) * B.k * map.d - sheet.height / 2); }
  g.restore(); g.save(); g.translate(cx, cy); g.fillStyle = '#d4121f'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -30); g.lineTo(21, 21); g.lineTo(0, 9); g.lineTo(-21, 21); g.closePath(); g.stroke(); g.fill(); g.restore();
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = ink; g.font = "700 148px 'Archivo Narrow', sans-serif"; g.fillText(kmh, LEFT / 2, 178); g.font = "500 30px 'Cabin', sans-serif"; g.fillStyle = dim; g.fillText('km/h', LEFT / 2, 216);
  g.font = "700 40px 'Cabin', sans-serif"; ['P', 'R', 'N', 'D'].forEach((c, i) => { g.fillStyle = c === gear ? ink : night ? '#4a4f55' : '#c3c8cc'; g.fillText(c, 66 + i * 56, 282); });
  if (limit) { g.beginPath(); g.arc(LEFT / 2, 378, 52, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 13; g.strokeStyle = '#d4121f'; g.stroke(); g.fillStyle = INK; g.font = "800 50px 'Archivo Narrow', sans-serif"; g.fillText(limit, LEFT / 2, 396); }
  g.fillStyle = dim; g.font = "600 32px 'Cabin', sans-serif"; g.fillText(hour, LEFT / 2, 554);
  if (goal) { round(g, LEFT + 22, 20, W - LEFT - 44, 92, 20, night ? '#24282dee' : '#ffffffee'); g.textAlign = 'left'; g.fillStyle = ink; g.font = "700 42px 'Cabin', sans-serif"; g.fillText(turn, LEFT + 48, 80, 210); g.font = "600 34px 'Cabin', sans-serif"; g.fillStyle = dim; g.fillText(goal, LEFT + 270, 78, W - LEFT - 320); }
  else if (street) { g.font = "700 34px 'Cabin', sans-serif"; const w = Math.min(g.measureText(street).width + 52, W - LEFT - 44); round(g, LEFT + 22, 20, w, 62, 16, night ? '#24282dee' : '#ffffffee'); g.textAlign = 'left'; g.fillStyle = ink; g.fillText(street, LEFT + 48, 63, w - 52); }
  S.dirty();
}
