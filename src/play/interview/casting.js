/** Who plays whom: everybody in an interview gets a person of the library (src/people/head/looks.js) who fits in sex, years and trade, always the same one for the same company, and never two alike in one room. */
import { LOOKS } from '../../people/head/looks.js';

const YOU = 'rosie';
/** What people of a trade wear to work, in the order of preference. */
const WEARS = { lab: ['lab', 'smart'], factory: ['free', 'smart'], glass: ['suit', 'smart'], garden: ['free', 'smart'], loft: ['free', 'smart'] };
const number = text => [...String(text)].reduce((sum, c) => Math.imul(sum ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const sexOf = person => /^f/i.test(person.voice?.gender || '') ? 'f' : /^m/i.test(person.voice?.gender || '') ? 'm' : null;

/** The one nobody else in the room is, nearest in years and clothes; among equals `key` decides. */
function fitting({ sex, years = 34, wears = [] }, key, taken) {
  const free = Object.entries(LOOKS).filter(([id, q]) => id !== YOU && !taken.has(id) && !q.named && (!sex || q.sex === sex));
  const far = ([id, q]) => Math.max(0, Math.abs(q.years - years) - 3) / 6 + (wears.length ? [0, .6][wears.indexOf(q.wears)] ?? 1.5 : 0) + (number(key + id) % 1000) / 1000 * 1.6;
  const [id] = free.reduce((best, one) => far(one) < far(best) ? one : best);
  taken.add(id);
  return id;
}

/** script: as play() gets it. Gives every person in it `person`, the name in looks.js; a `cast` that is one of these names stays who it is. Also the receptionist and the colleague at the bar. */
export function castAll(script) {
  const taken = new Set([YOU]), firm = script.company || script.name, wears = WEARS[script.room] || WEARS.loft, dream = script.dream?.people || {}, all = [...Object.values(script.people), ...Object.values(dream)];
  const desk = script.receptionist || { cast: 'recep_woman', name: 'Laia' }, mate = script.colleague || { cast: 'eng_man', name: 'Guillem' };
  for (const p of [...all, desk, mate]) if (LOOKS[p.person || p.cast]) taken.add(p.person || p.cast);
  const same = new Map(), give = (p, want, key) => {
    if (LOOKS[p.person || p.cast]) return { ...p, person: p.person || p.cast };
    if (!same.has(key)) same.set(key, fitting(want, firm + key, taken));
    return { ...p, person: same.get(key) };
  };
  const cast = people => Object.fromEntries(Object.entries(people).map(([id, p]) => [id, give(p, { sex: sexOf(p), years: p.voice?.age, wears }, p.name)]));
  return { ...script, people: cast(script.people), ...(script.dream?.people ? { dream: { ...script.dream, people: cast(dream) } } : {}), receptionist: give(desk, { sex: /(_man|_m|dad|old_man|waiter|guardia|sweeper)$/.test(desk.cast) ? 'm' : 'f', years: 27, wears: ['smart', 'free'] }, desk.name), colleague: give(mate, { sex: /(_woman|_f|mum)$/.test(mate.cast) ? 'f' : 'm', years: 31, wears: ['free'] }, mate.name) };
}
