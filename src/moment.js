// The time of day and the weather, to choose at the top right of the picture while playing.
import { text } from './transit/clock.js'; import { on } from './play/bus.js';
const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, RAYS = '<path d="M12 2.6v2.200M12 19.200v2.200M2.600 12h2.200M19.200 12h2.200M5.400 5.400l1.500 1.500M17.100 17.100l1.500 1.500M18.600 5.400l-1.500 1.500M6.900 17.100l-1.500 1.500"/>', CLOUD = 'M7 15.500a4 4 0 0 1 .300-8 5.500 5.500 0 0 1 10.500 1.400 3.400 3.400 0 0 1-.300 6.600z';
export const TIMES = [
  ['now', 'Now', icon('<circle cx="12" cy="12" r="8.600"/><path d="M12 7v5l3.400 2"/>')],
  ['morning', 'Morning', icon('<path d="M2.600 18.500h18.800M6 18.500a6 6 0 0 1 12 0M12 3v5M9.700 5.200 12 3l2.300 2.200M3.600 11.500l1.600 1M20.400 11.500l-1.600 1"/>')],
  ['noon', 'Midday', icon('<circle cx="12" cy="12" r="4.200"/>' + RAYS)],
  ['golden', 'Golden hour', icon('<path d="M2.600 18.500h18.800M6 18.500a6 6 0 0 1 12 0M12 8V3M9.700 5.800 12 8l2.300-2.200M3.600 11.500l1.600 1M20.400 11.500l-1.600 1"/>')],
  ['night', 'Night', icon('<path d="M19.800 14.600A8.400 8.400 0 0 1 9.400 4.200a8.400 8.400 0 1 0 10.400 10.400z"/>')],
];
export const SKIES = [[0, 'Dry', icon(`<path d="${CLOUD}"/>`)], [1, 'Rain', icon(`<path d="${CLOUD}"/><path d="M8.500 18.500l-.800 2.300M12.500 18.500l-.800 2.300M16.500 18.500l-.800 2.300"/>`)]];
const CSS = `.top { position: absolute; right: 20px; top: 20px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px }
.top .pick { pointer-events: auto; display: flex; padding: 4px; border-radius: 22px; background: #14161ac9 } .top .pick button { height: 36px; min-width: 36px; padding: 0 13px; border-radius: 18px; color: #fff; font-weight: 600; font-size: 15px; white-space: nowrap; display: flex; align-items: center; justify-content: center; gap: 6px } .top .pick button:hover { background: #ffffff24 } .top .pick button[aria-pressed=true] { background: #fff; color: #14161a } .top .pick svg { width: 21px; height: 21px; display: none } .top .pick i { font-style: normal; font-weight: 500; font-variant-numeric: tabular-nums } .top .pick button:not([aria-pressed=true]) i { display: none }
@media (min-width: 1500px) { .top { flex-direction: row } }
@media (max-width: 1240px) { .top .pick button { padding: 0 9px } }
@media (max-width: 700px) { .top .pick svg { display: block } .top .pick span, .top .pick i { display: none } }
@media (max-width: 640px) { .top { right: 12px; top: 12px; gap: 6px } .top .pick { padding: 3px } .top .pick button { height: 34px; min-width: 34px; padding: 0 6px } }
.touch .top .pick button { height: 40px; min-width: 40px } @media (max-width: 640px) { .touch .top .pick { padding: 2px } .touch .top .pick button { padding: 0 } }
.top.under { opacity: 0; visibility: hidden }`;

export class Moment {
  /** Down in the metro it is away. root: the empty element at the top right; saved: `clock` and `rain` are read from it; when(key), sky(0 or 1): what a press does. */
  constructor(root, saved, { when, sky }) {
    this.saved = saved; const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
    const row = (name, list, press) => { const e = document.createElement('div'); e.className = 'pick'; e.setAttribute('role', 'group'); e.setAttribute('aria-label', name); e.innerHTML = list.map(([, label, svg]) => `<button title="${label}" aria-label="${label}">${svg}<span>${label}</span></button>`).join(''); [...e.children].forEach((b, i) => { b.onclick = () => { press(list[i][0]); b.blur(); }; }); root.append(e); return list.map(([key], i) => [key, e.children[i]]); };
    this.times = row('Time of day', TIMES, when); this.skies = row('Weather', SKIES, sky); this.clock = document.createElement('i'); this.times[0][1].append(this.clock); on('below', d => root.classList.toggle('under', !!d.on)); this.show();
  }
  /** Marks what is chosen; the hour stands beside "Now". */
  show() {
    for (const [list, chosen] of [[this.times, this.saved.clock ?? 'now'], [this.skies, +this.saved.rain]]) for (const [key, b] of list) b.setAttribute('aria-pressed', key === chosen);
    const t = text(); if (t !== this.t) this.clock.textContent = this.t = t;
  }
}
