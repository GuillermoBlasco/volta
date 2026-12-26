import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { serve, ROOT } from '../../../serve.mjs';
import { open } from '../../../chrome.mjs';

/** node shots.mjs out.png '{"ids":["berta"],"size":[900,1000],"cols":2,"shots":[{"id":"berta","az":30}],"cost":["berta"]}' : the bench of the heads (../bench.js) with hair put on. A shot may have `hide`: names of hair parts to leave out. `as`: { "id of the head": "id of the hair" } */
const [out, text] = process.argv.slice(2), job = JSON.parse(text.startsWith('{') ? text : fs.readFileSync(text, 'utf8')), [w, h] = job.size || [900, 1000], cols = job.cols || job.shots?.length;
const server = await serve(), page = await open(`http://127.0.0.1:${server.port}/tools/people/scan/bench.html`), p = page.p; let code = 0;
p.on('console', m => { if (/error|warn/i.test(m.type())) console.log(m.text().slice(0, 1200)); }); p.on('pageerror', e => console.log('page', e.message));
try {
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 }); await p.evaluate(i => BENCH.load(i), job.ids);
  console.log(JSON.stringify(await p.evaluate(async ([ids, as]) => { const { wear } = await import('/src/people/head/hair.js'), out = {}; for (const id of ids) if (as[id] !== null) { await (await import('/src/people/head/hair.js')).hair(as[id] || id).ready; const t = performance.now(), w = await wear(BENCH.heads[id], as[id] || id); out[id] = { ...w.cost, putOn: Math.round(performance.now() - t) }; } return out; }, [job.ids, job.as || {}])));
  const tiles = []; for (const [i, s] of (job.shots || []).entries()) { const u = await p.evaluate(([s, w, h]) => { const r = BENCH.heads[s.id].hair?.root; r?.traverse(o => { if (o.isMesh) o.visible = !(s.hide || []).includes(o.name); }); return BENCH.shot(s, w, h); }, [s, w, h]); tiles.push({ input: Buffer.from(u.split(',')[1], 'base64'), left: i % cols * w, top: Math.floor(i / cols) * h }); }
  if (tiles.length) await sharp({ create: { width: cols * w, height: Math.ceil(tiles.length / cols) * h, channels: 3, background: '#222' } }).composite(tiles).png().toFile(path.resolve(out));
  if (job.cost) console.log(JSON.stringify(await p.evaluate(i => BENCH.cost(i), job.cost)));
} catch (e) { console.log(String(e.stack || e).slice(0, 1500), page.errors.join('\n').slice(0, 1500)); code = 1; }
await page.close(); process.exit(code);
