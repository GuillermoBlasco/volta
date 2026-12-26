// The public copy: PUBLIC=1 npx vite build. Companies keep their names; their founders become invented people with other faces, in the build itself, so that no founder's name, title or face is in any file that goes out.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const HERE = path.resolve(import.meta.dirname, '..'), SCRIPTS = path.join(HERE, 'src/play/interview/scripts'), ROLE = ['Leads the team you would join', 'On the panel today'];
export const NOTICE = 'The people in the interviews and everything they say are invented. The companies are real; they have not taken part or approved.';
const load = f => { globalThis.self ??= globalThis; /* src/net.js, which comes along, expects a page */ return import(pathToFileURL(f).href); };
/** A script as strangers get it. */
export async function veil(script) {
  const { dress } = await load(path.join(HERE, 'src/play/interview/people.js')), o = structuredClone(dress(script, false, undefined, true)); o.role.url = script.role?.url || ''; const faces = new Map(); let n = 0;
  const other = (was, now) => { for (const [k, p] of Object.entries(was || {})) { if (p.invented) continue; if (!faces.has(p.name)) faces.set(p.name, ROLE[n++ % ROLE.length]); Object.assign(now[k], { title: faces.get(p.name), invented: true }); } };
  other(script.people, o.people); other(script.dream?.people, o.dream?.people); delete o.masked;
  const say = x => typeof x === 'string' ? x.replace(/\bI started this\b/g, 'I run this').replace(/\bco-?founder/gi, 'boss').replace(/\bfounders\b/g, 'bosses').replace(/\bfounder\b/g, 'boss').replace(/\bFounder/g, 'Boss') : Array.isArray(x) ? x.map(say) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, ['url', 'then', 'who', 'person', 'gender', 'flag', 'sets', 'needs', 'id'].includes(k) ? v : say(v)])) : x; return say(o); // invented people have founded nothing
}
/** [{ company, names }] of the real people, for the checks. */
export async function founders() { const L = []; for (const f of fs.readdirSync(SCRIPTS).filter(f => f.endsWith('.js'))) { const s = (await load(path.join(SCRIPTS, f))).default, P = [...Object.values(s?.people || {}), ...Object.values(s?.dream?.people || {})].filter(p => !p.invented && s.company !== 'example'); if (P.length) L.push({ company: s.company, names: [...new Set(P.map(p => p.name))] }); } return L; }
export const publicCopy = () => { let out; return { name: 'public-copy', enforce: 'pre', apply: () => !!process.env.PUBLIC, configResolved(c) { out = path.resolve(c.root, c.build.outDir); },
  async load(id) { const f = id.split('?')[0]; if (path.dirname(f) === SCRIPTS && f.endsWith('.js')) { const s = (await load(f)).default; return `export default ${JSON.stringify(s?.people ? await veil(s) : s)};`; } if (f.endsWith('src/play/interview/people.js')) { const t = fs.readFileSync(f, 'utf8'), n = t.replace(/export const NOTICE = '[^']*';/, `export const NOTICE = ${JSON.stringify(NOTICE)};`); if (n === t) throw new Error('NOTICE not found'); return n; } },
  async writeBundle() { const { LOOKS } = await load(path.join(HERE, 'src/people/head/looks.js')); for (const id in LOOKS) if (LOOKS[id].likeness) fs.rmSync(path.join(out, 'data/heads', id + '.bin'), { force: true }); } }; };
