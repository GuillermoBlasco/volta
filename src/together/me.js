import { PEOPLE, COATS, HELMETS, personOf } from './people.js';
import { nameFor, madeUp } from './names.js';

/** Who sits at this computer: { name, own, person, coat, helmet }, kept in this browser and nowhere else. own: the name was typed, not made up; person is an id, coat and helmet are places in the lists of people.js. The cover of the page and the game share one object; `me` on the window tells that it has changed. */
const KEY = 'volta-me', any = L => Math.floor(Math.random() * L.length), pick = L => L[any(L)], place = (n, L) => Number.isInteger(n) && n >= 0 && n < L.length;
const outfit = p => ({ person: p.id, coat: p.coat, helmet: p.helmet });
const keep = (key, o) => { try { localStorage.setItem(key, JSON.stringify(o)); } catch {} };
const stored = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };

/** Whom chance has made one at the first visit, one stays. */
function start() {
  const query = new URLSearchParams(location.search); if (query.has('film')) return { name: 'Rosie', own: true, ...outfit(PEOPLE[0]) };
  const was = stored(KEY), as = PEOPLE.find(p => p.id === query.get('as')), known = PEOPLE.find(p => p.id === was.person), one = outfit(as || known || pick(PEOPLE));
  const m = { name: nameFor(was.name), own: !!was.own, ...one }; if (known && !as) for (const [k, L] of [['coat', COATS], ['helmet', HELMETS]]) if (place(was[k], L)) m[k] = was[k];
  if (!known && !as) keep(KEY, m); return m;
}
export const me = globalThis.ME ??= start();
/** Takes over what is new in o, keeps it, and tells everybody who listens for `me`. */
export function change(o) { Object.assign(me, o); keep(KEY, me); dispatchEvent(new Event('me')); }
/** Somebody else, by chance, never the same twice running. A typed name stays. */
export function shuffle() {
  change({ person: pick(PEOPLE.filter(q => q.id !== me.person)).id, coat: any(COATS), helmet: Math.random() < .55 ? 0 : 1 + any(HELMETS.slice(1)), ...(me.own ? {} : { name: madeUp() }) });
}
/** What src/hero.js needs to know of a choice: { person, coat, helmet } with colours; helmet null for none. */
export const lookOf = m => ({ person: m.person, coat: COATS[m.coat]?.[1] ?? COATS[0][1], helmet: HELMETS[m.helmet]?.[1] ?? null });
/** The list of files the first ride asks for (src/first.js, made with Rosie) for the person who really rides. */
export const forMe = names => { const cut = personOf(me.person).cut; return names.map(n => n === 'heads/rosie.bin' ? `heads/${me.person}.bin` : cut ? n.replace(/^hero-(play|far)/, `hero-$1-${cut}`) : n); };
