// The people of the cover: the same two key pictures (src/film/shots/key_bike.js, key_street.js) with everybody of src/together/people.js in Rosie's place, cut out so that the page can lay them over the picture it has and dye jacket and helmet. The bike is red for everybody and stays the picture's.
//   node tools/together/cover.mjs draw [bike,walk] [ids]     takes them, raw, to work/together/cover (needs the graphics card; four pictures each)
//   node tools/together/cover.mjs pack                       public/cover/who/<way>-<id>.webp and the measures in src/cover/who.js
// Each is taken in white, then with the jacket black, a white and a black helmet: what is left of the light when a thing is black says how much of a dot belongs to it, soft edges, blur and all.
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import { serve, ROOT } from '../serve.mjs'; import { open } from '../chrome.mjs'; import { PEOPLE, COATS, HELMETS } from '../../src/together/people.js';
export const WAYS = { bike: { shot: 'key_bike', at: 1.5, box: [812, 130, 676, 900] }, walk: { shot: 'key_street', at: 1.1, box: [1060, 280, 440, 800] } }, HEAD = 230;
/** How far from the middle of the head, in dots. */
const HALO = { bike: 104, walk: 128 };
const RAW = path.join(ROOT, 'work/together/cover'), [what, ways = 'bike,walk', ids = PEOPLE.map(p => p.id).join()] = process.argv.slice(2); fs.mkdirSync(RAW, { recursive: true });
async function rig() {
  process.env.DATA = path.join(ROOT, 'work/hero/data'); const s = await serve(), b = await open('about:blank', { w: 1280, h: 720 }); b.p.setDefaultTimeout(400000);
  await b.c.addInitScript(() => { let s = 1; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await b.p.goto(`http://127.0.0.1:${s.port}/index.html?film=render`); await b.p.waitForFunction(() => window.FILM || document.querySelector('.err')); await b.p.waitForLoadState('networkidle').catch(() => {}); return { ...b, close: async () => { await b.close(); s.close(); } };
}
if (what === 'draw') {
  const g = await rig(), t0 = Date.now(), say = m => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s ${m}`); say('there');
  for (const way of ways.split(',')) {
    const W = WAYS[way]; await g.p.evaluate(id => FILM.stage(id), W.shot); say(W.shot);
    /** One picture, or the part of it in the box, as RGB. */
    const take = async (name, o, box = W.box) => { const u = await g.p.evaluate(async ({ o, at, box: [x, y, w, h] }) => { const F = window.FILM, star = F.lead; await star.h.become({ person: o.id, coat: o.coat, helmet: o.helmet }); const S = { w: 1920, h: 1080, fps: 240, subs: 32, ss: 1.5, msaa: 4 }; F.draw(Math.round(at * S.fps), S); const all = new Uint8Array(S.w * S.h * 4); F.print.read(all); const out = new Uint8Array(w * h * 3); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let k = 0; k < 3; k++) out[(j * w + i) * 3 + k] = all[((S.h - 1 - y - j) * S.w + x + i) * 4 + k]; let t = ''; for (let i = 0; i < out.length; i += 32768) t += String.fromCharCode(...out.subarray(i, i + 32768)); return btoa(t); }, { o, at: W.at, box }); await sharp(Buffer.from(u, 'base64'), { raw: { width: box[2], height: box[3], channels: 3 } }).png({ compressionLevel: 4 }).toFile(path.join(RAW, `${way}-${name}.png`)); say(`${way} ${name}`); };
    const N = 0xffffff, K = 0x000000; if (ids.includes('rosie')) { await take('plate', { id: 'rosie', coat: COATS[0][1], helmet: null }, [0, 0, 1920, 1080]); if (!process.argv.includes('--few')) { for (const [i, c] of COATS.entries()) await take(`coat${i}`, { id: 'rosie', coat: c[1], helmet: null }); for (const [i, c] of HELMETS.entries()) if (i) await take(`helmet${i}`, { id: 'rosie', coat: N, helmet: c[1] }); } }
    for (const id of ids.split(',')) { const o = { id, coat: N, helmet: null }; await take(`${id}-w`, o); await take(`${id}-c`, { ...o, coat: K }); await take(`${id}-h`, { ...o, helmet: N }); await take(`${id}-k`, { ...o, helmet: K }); }
  }
  if (g.errors.length) console.log([...new Set(g.errors)].slice(0, 5)); await g.close(); process.exit();
}
if (what === 'pack') {
  const OUT = path.join(ROOT, 'public/cover/who'); fs.mkdirSync(OUT, { recursive: true }); const tints = {}, heads = {};
  const raw = async (f, box) => { let s = sharp(f); if (box) s = s.extract({ left: box[0], top: box[1], width: box[2], height: box[3] }); const { data } = await s.removeAlpha().raw().toBuffer({ resolveWithObject: true }); return data; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), grey = (D, w, h) => sharp(D, { raw: { width: w, height: h, channels: 1 } });
  /** The filter tools/keyart.mjs lays over the logo's side of the picture, for a dot of the whole. */
  const filter = (x, y) => { const t = clamp((x / 1920 * .62 + y / 1080 * .22) / (.62 ** 2 + .22 ** 2), 0, 1), a = .30 * (.5 + .5 * Math.cos(Math.PI * t)); return [0x1c, 0x32, 0x70].map(c => 1 - a + a * c / 255); };
  /** How much of each dot belongs to a thing: what goes missing when white becomes black. */
  const share = (W, K, n) => { const A = new Uint8Array(n); for (let i = 0; i < n; i++) { const w = W[i * 3] + W[i * 3 + 1] * 2 + W[i * 3 + 2], k = K[i * 3] + K[i * 3 + 1] * 2 + K[i * 3 + 2]; A[i] = w > 40 ? clamp(Math.round((1 - k / w) * 255), 0, 255) : 0; } for (let i = 0; i < n; i++) if (A[i] < 10) A[i] = 0; return A; };
  /** The colour that turns the white picture into the one really taken, as a share of each channel: the light of the hour and the grading of the picture are in it, so it may lie under 0 or over 1. */
  const tint = (W, P, A, n) => { const s = [0, 0, 0], c = [0, 0, 0]; for (let i = 0; i < n; i++) { const a = A[i] / 255; if (a < .55) continue; for (let k = 0; k < 3; k++) { const w = W[i * 3 + k]; if (w < 40) continue; s[k] += P[i * 3 + k] - w * (1 - a); c[k] += w * a; } } return s.map((v, k) => +clamp(v / c[k], -.8, 1.4).toFixed(3)); };
  for (const way of ways.split(',')) {
    const { box } = WAYS[way], [x0, y0, w, h] = box, n = w * h, at = name => path.join(RAW, `${way}-${name}.png`), plate = await raw(at('plate'), box); heads[way] = {}; const T = tints[way] = { coats: [], helmets: [null] };
    for (const id of ids.split(',')) {
      const W = await raw(at(id + '-w')), C = share(W, await raw(at(id + '-c')), n), H = await raw(at(id + '-h')), K = share(H, await raw(at(id + '-k')), n);
      let sx = 0, sy = 0, s = 0; for (let i = 0; i < n; i++) if (K[i] > 200) { sx += i % w; sy += Math.floor(i / w); s++; } const hw = way === 'walk' ? 260 : HEAD, hx = Math.round(clamp(sx / s - hw / 2, 0, w - hw)), hy = Math.round(clamp(sy / s - hw * .36, 0, h - hw));
      if (id === 'rosie') { for (let i = 0; i < COATS.length; i++) T.coats.push(tint(W, await raw(at('coat' + i)), C, n)); for (let i = 1; i < HELMETS.length; i++) T.helmets.push(tint(H, await raw(at('helmet' + i)), K, n)); }
      /** Only what differs from the same picture with Rosie as she comes, and what lies between: the light a mustard jacket throws on trousers goes too, but not the last shimmer on the ground far from it. Round the head all is taken, for Rosie's fair hair glows into the air about it. */
      const own = async (P, ...parts) => {
        const D = Buffer.alloc(n), Z = Buffer.alloc(n), F = Buffer.alloc(n * 4); for (let i = 0; i < n; i++) { const f = filter(x0 + i % w, y0 + Math.floor(i / w)); let d = 0; for (let k = 0; k < 3; k++) { F[i * 4 + k] = Math.round(P[i * 3 + k] * f[k]); d = Math.max(d, Math.abs(P[i * 3 + k] - plate[i * 3 + k])); } D[i] = d > 5 ? 255 : 0; Z[i] = d > 60 || parts.some(q => q?.[i] > 120) ? 255 : 0; }
        const soft = await grey(D, w, h).median(3).blur(5).linear(9, -380).blur(1.5).raw().toBuffer(), close = await grey(Z, w, h).blur(9).linear(5, -30).raw().toBuffer(), ch = soft.length / n, cz = close.length / n; for (let i = 0; i < n; i++) { const x = i % w, y = Math.floor(i / w), e = Math.min(x, y, w - 1 - x, h - 1 - y), round = id === 'rosie' ? 0 : clamp((HALO[way] - Math.hypot(x - hx - hw / 2, y - hy - hw * .42)) / 22, 0, 1) * 255; F[i * 4 + 3] = Math.round(Math.max(round, soft[i * ch] * close[i * cz] / 255, ...parts.map(q => q?.[i] ?? 0)) * clamp(e / 8, 0, 1)); } return sharp(F, { raw: { width: w, height: h, channels: 4 } });
      };
      const main = await (await own(W, C)).png().toBuffer(), cut = b => b.extract({ left: hx, top: hy, width: hw, height: hw }), head = await cut(await own(H, C, K)).png().toBuffer();
      const tile = async D => grey(Buffer.from(D), w, h).toColourspace('srgb').png().toBuffer(), tiles = [{ input: main, left: 0, top: 0 }, { input: await tile(C), left: w, top: 0 }], right = w * 2; tiles.push({ input: head, left: right, top: 0 }, { input: await cut(grey(Buffer.from(K), w, h)).toColourspace('srgb').png().toBuffer(), left: right, top: hw });
      const sheet = await sharp({ create: { width: right + hw, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(tiles).webp({ quality: 87, alphaQuality: 80, effort: 6, smartSubsample: true }).toFile(path.join(OUT, `${way}-${id}.webp`)); heads[way][id] = [hx, hy]; console.log(way, id, sheet.width, sheet.height, (sheet.size / 1024).toFixed(0) + ' kB');
    }
  }
  fs.writeFileSync(path.join(ROOT, 'src/cover/who.js'), `/** The people cut out of the cover's pictures, public/cover/who, as tools/together/cover.mjs has laid them out: side by side the person in white, how much of each dot is jacket, then the head with a helmet and over which dots it goes. box: where in the picture of 1920 x 1080; head: where in the box, by person; size: of the piece with the head; coats, helmets: what each colour does to white in this light. */\nexport const WHO = {\n${Object.keys(tints).map(way => `  ${way}: { box: ${JSON.stringify(WAYS[way].box)}, size: ${way === 'walk' ? 260 : HEAD}, coats: ${JSON.stringify(tints[way].coats)}, helmets: ${JSON.stringify(tints[way].helmets)},\n    head: ${JSON.stringify(heads[way])} },`).join('\n')}\n};\n`);
}
