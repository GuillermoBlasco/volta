import { PEOPLE, CLOTHES, HELMETS, BIKES, personOf, wearable } from './people.js';
import { nameFor, madeUp } from './names.js';

/** Who sits at this computer: { name, own, person, top, bottom, shoes, helmet, bike, paint }, kept in this browser and nowhere else. own: the name was typed, not made up; person and bike are ids, top, bottom and shoes [style, place of the colour], helmet a place in the list of people.js, paint the colour of a bike that was won. The cover of the page and the game share one object; `me` on the window tells that it has changed. */
const KEY = 'volta-me', pick = L => L[Math.floor(Math.random() * L.length)], place = (n, L) => Number.isInteger(n) && n >= 0 && n < L.length;
const outfit = p => ({ person: p.id, top: p.top, bottom: p.bottom, shoes: p.shoes, helmet: p.helmet, bike: BIKES[p.bike].id });
const keep = (key, o) => { try { localStorage.setItem(key, JSON.stringify(o)); } catch {} };
const stored = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };

/** Whom chance has made one at the first visit, one stays. The bike is kept only once it is chosen, for a game saved before there was a choice may know another. */
function start() {
  const query = new URLSearchParams(location.search); if (query.has('film')) return { name: 'Rosie', own: true, ...outfit(PEOPLE[0]) };
  const was = stored(KEY), as = PEOPLE.find(p => p.id === query.get('as')), known = PEOPLE.find(p => p.id === was.person), one = outfit(as || known || pick(PEOPLE)), earlier = stored('barcelona-by-bike').livery;
  const m = { name: nameFor(was.name), own: !!was.own, ...one }; if (known && !as) { for (const [k] of CLOTHES) if (wearable(k, was[k])) m[k] = was[k]; if (place(was.helmet, HELMETS)) m.helmet = was.helmet; }
  if (typeof was.bike === 'string') Object.assign(m, { bike: was.bike, paint: was.paint }); else if (earlier && earlier !== 'blue') m.bike = earlier;
  if (!known && !as) keep(KEY, { ...m, bike: undefined }); return m;
}
export const me = globalThis.ME ??= start();
/** Takes over what is new in o, keeps it, and tells everybody who listens for `me`. */
export function change(o) { Object.assign(me, o); keep(KEY, me); dispatchEvent(new Event('me')); }
/** Somebody else, by chance, never the same twice running, in clothes whose colours differ from each other and from the bike's. A typed name stays. */
export function shuffle() {
  const p = pick(PEOPLE.filter(q => q.id !== me.person)), bike = pick(BIKES), worn = {}, used = new Set([bike.name]); for (const [k, , styles, colours] of CLOTHES) { const i = pick(colours.map((c, i) => i).filter(i => !used.has(colours[i][0]))); used.add(colours[i][0]); worn[k] = [pick(styles)[0], i]; }
  change({ person: p.id, ...worn, helmet: Math.random() < .55 ? 0 : 1 + Math.floor(Math.random() * (HELMETS.length - 1)), bike: bike.id, ...(me.own ? {} : { name: madeUp() }) });
}
/** What src/hero.js needs to know of a choice: { person, top, bottom, shoes, helmet } with the colours themselves; helmet null for none. */
export const lookOf = m => ({ person: m.person, ...Object.fromEntries(CLOTHES.map(([k, , , colours]) => [k, [m[k][0], colours[m[k][1]][1]]])), helmet: HELMETS[m.helmet]?.[1] ?? null });
/** The list of files the first ride asks for (src/first.js, made with Rosie) for the person who really rides. */
export const forMe = names => { const cut = personOf(me.person).cut ? '-m' : '', mine = { jacket: me.top[0], jeans: me.bottom[0], trainers: me.shoes[0] }; return names.map(n => n === 'heads/rosie.bin' ? `heads/${me.person}.bin` : n.replace(/^wear\/(jacket|jeans|trainers)(-n)?(\.\w+)$/, (w, piece, n = '', end) => { const c = piece === 'trainers' ? '' : cut, to = mine[piece]; return `wear/${to === 'stripes' && (n || end === '.json') ? 'jumper' : to}${c}${n}${end}`; })); };
