import { PEOPLE, COATS, HELMETS, BIKES } from '../together/people.js';
import { LONGEST, tidy, rude, madeUp } from '../together/names.js';
import { me, change, shuffle } from '../together/me.js';

const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, dot = (x, y) => `<circle cx="${x}" cy="${y}" r="1.100" fill="currentColor" stroke="none"/>`;
const DICE = line(`<rect x="3.600" y="3.600" width="16.800" height="16.800" rx="4"/>${dot(8.4, 8.4)}${dot(15.6, 8.4)}${dot(12, 12)}${dot(8.4, 15.6)}${dot(15.6, 15.6)}`);
const hex = c => '#' + c.toString(16).padStart(6, '0'), make = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
/** The picture of one of the people, out of the one sheet that has them all in a row. */
export const portrait = id => `background-image:url(./cover/people.webp);background-position:${PEOPLE.findIndex(p => p.id === id) / (PEOPLE.length - 1) * 100}% 0`;
/** One of several to choose: round buttons that the arrow keys go through. list: [value, what a screen reader says, style, class]. */
function round(name, list, now, pick) {
  const box = make('div', 'round ' + name); box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', name); const all = list.map(([value, says, style, kind]) => { const b = make('button', kind); b.type = 'button'; b.style.cssText = style; b.title = says; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', says); b.onclick = () => pick(value); box.append(b); return b; });
  const mark = () => all.forEach((b, i) => { const on = list[i][0] === now(); b.setAttribute('aria-checked', on); b.tabIndex = on || !list.some(q => q[0] === now()) && !i ? 0 : -1; });
  box.onkeydown = e => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault(); e.stopPropagation(); const i = (all.indexOf(document.activeElement) + step + all.length) % all.length; all[i].focus(); pick(list[i][0]); }; mark(); return { box, mark };
}
/** The name, to be typed over. What may not be shown gives way to a made-up one. */
export function nameField() {
  const f = make('input', 'nick'); f.type = 'text'; f.maxLength = LONGEST; f.autocomplete = 'off'; f.spellcheck = false; f.setAttribute('autocapitalize', 'words'); f.setAttribute('enterkeyhint', 'done'); f.setAttribute('aria-label', 'Your name'); f.name = 'nickname'; const fill = () => { if (document.activeElement !== f) f.value = me.name; }, wide = () => { f.style.width = `${Math.max(4, [...f.value].length) + 1.5}ch`; };
  f.oninput = wide; f.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') f.blur(); if (e.key === 'Escape') { f.value = me.name; f.blur(); } }; f.onfocus = () => f.select(); f.onblur = () => { const n = tidy(f.value), good = n && !rude(n); if (n !== me.name || !good) change(good ? { name: n, own: true } : { name: madeUp(), own: false }); f.value = me.name; wide(); }; fill(); wide(); return { box: f, mark: () => { fill(); wide(); } };
}
/** Everything there is to choose, in one block: faces, jacket, helmet and bike. paints: more bikes than everybody has, [{ id, name, body }]. */
export function choices(paints = []) {
  const box = make('div', 'choices'), bikes = [...BIKES, ...paints], rows = [round('faces', PEOPLE.map(p => [p.id, p.is, portrait(p.id)]), () => me.person, person => change({ person }))];
  const row = (name, list, now, pick) => { const r = round(name, list, now, pick), line = make('div', 'hue', `<span>${name}</span>`); line.append(r.box); rows.push(r); return line; };
  box.append(rows[0].box, row('Jacket', COATS.map(([n, c], i) => [i, n, `--c:${hex(c)}`]), () => me.coat, coat => change({ coat })), row('Helmet', HELMETS.map(([n, c], i) => [i, n, c === null ? '' : `--c:${hex(c)}`, c === null ? 'none' : '']), () => me.helmet, helmet => change({ helmet })), row('Bike', bikes.map(b => [b.id, b.name, `--c:${hex(b.body ?? 0xd8251f)}`]), () => me.bike, bike => change({ bike })));
  return { box, mark: () => rows.forEach(r => r.mark()) };
}
export const randomButton = () => { const b = make('button', 'pill', `${DICE}<span>Random</span>`); b.type = 'button'; b.onclick = shuffle; return b; };

/** On the cover: a small picture of oneself with the name and two buttons; the choices open over the menu and close with a press outside. host: the column of the cover; foot: its last line, where the button to begin appears. free() resolves at once if nobody is choosing or typing; if somebody is, the game waits from then on until the button is pressed, so that they can take their time. verb(text): what the button says. */
export function coverChooser(host, before, line) {
  const who = make('div', 'who'), face = make('button', 'face'), name = nameField(), side = make('div', 'side'), change_ = make('button', 'pill', '<span>Change</span>'), sheet = make('div', 'sheet'), all = choices(), done = make('button', 'pill go', '<span>Done</span>'), foot = make('div', 'ends'), begin = make('button', 'pill go', '<span></span>'); let go = null, say = '';
  face.type = change_.type = done.type = begin.type = 'button'; line.append(begin); face.setAttribute('aria-label', 'Choose who you are'); sheet.setAttribute('role', 'group'); sheet.setAttribute('aria-label', 'Who you are'); const top = make('div', 'pills'); top.append(randomButton(), change_); side.append(name.box, top); who.append(face, side); foot.append(randomButton(), done); sheet.append(all.box, foot); host.insertBefore(who, before); host.append(sheet);
  const words = () => { done.firstChild.textContent = go ? say : 'Done'; begin.firstChild.textContent = say; }, start = () => { open(false); go?.(); };
  const open = on => { host.classList.toggle('choosing', on); face.setAttribute('aria-expanded', on); change_.setAttribute('aria-expanded', on); if (on) setTimeout(() => all.box.querySelector('[aria-checked=true]')?.focus({ preventScroll: true }), 50); else if (host.contains(document.activeElement)) { setTimeout(() => (go ? begin : change_).focus({ preventScroll: true }), 50); } };
  const mark = () => { face.style.cssText = portrait(me.person); name.mark(); all.mark(); }; mark(); addEventListener('me', mark); face.onclick = change_.onclick = () => open(!host.classList.contains('choosing')); done.onclick = () => go ? start() : open(false); begin.onclick = start; name.box.addEventListener('keydown', e => { if (e.key === 'Enter' && go) begin.focus({ preventScroll: true }); }); host.addEventListener('keydown', e => { if (e.key === 'Escape' && host.classList.contains('choosing')) open(false); });
  document.addEventListener('pointerdown', e => { if (host.classList.contains('choosing') && !sheet.contains(e.target) && !who.contains(e.target)) open(false); });
  const busy = () => host.classList.contains('choosing') || document.activeElement === name.box;
  return { get busy() { return busy(); }, verb(text) { say = text; words(); }, free: () => busy() ? new Promise(f => { go = f; host.classList.add('ready'); words(); }) : Promise.resolve() };
}
