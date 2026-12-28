import { PEOPLE, CLOTHES, HELMETS } from '../together/people.js';
import { LONGEST, allowed, madeUp } from '../together/names.js';
import { me, change, shuffle } from '../together/me.js';
import { COLOURS, DEFAULT_PAINT } from '../drive/colours.js';

const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, dot = (x, y) => `<circle cx="${x}" cy="${y}" r="1.100" fill="currentColor" stroke="none"/>`;
const DICE = line(`<rect x="3.600" y="3.600" width="16.800" height="16.800" rx="4"/>${dot(8.4, 8.4)}${dot(15.6, 8.4)}${dot(12, 12)}${dot(8.4, 15.6)}${dot(15.6, 15.6)}`);
const hex = c => '#' + c.toString(16).padStart(6, '0'), make = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
/** The picture of one of the people, out of the one sheet that has them all in a row. */
export const portrait = id => `background-image:url(./cover/people.webp);background-position:${PEOPLE.findIndex(p => p.id === id) / (PEOPLE.length - 1) * 100}% 0`;
/** One of several to choose: round buttons that the arrow keys go through. list: [value, what a screen reader says, style, class]. */
function round(name, list, now, pick) {
  const box = make('div', name === 'faces' ? 'round faces' : 'round'); box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', name); const all = list.map(([value, says, style, kind]) => { const b = make('button', kind); b.type = 'button'; b.style.cssText = style; b.title = says; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', says); b.onclick = () => pick(value); box.append(b); return b; });
  const mark = () => all.forEach((b, i) => { const on = list[i][0] === now(); b.setAttribute('aria-checked', on); b.tabIndex = on || !list.some(q => q[0] === now()) && !i ? 0 : -1; });
  box.onkeydown = e => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault(); e.stopPropagation(); const i = (all.indexOf(document.activeElement) + step + all.length) % all.length; all[i].focus(); pick(list[i][0]); }; mark(); return { box, mark };
}
/** The Model 3 is already selected. The sheet has one crop of the cover per paint, in COLOURS order. */
export function carChooser(canvas) {
  const row = make('div', 'paintwork off'), model = make('div', 'model', 'Tesla Model 3'), name = make('span');
  const sheet = new Image();
  let colour = DEFAULT_PAINT;
  try {
    const saved = localStorage.getItem('volta-car-colour');
    const i = COLOURS.findIndex(c => c.name === saved);
    if (i >= 0 && !new URLSearchParams(location.search).has('film')) colour = i;
  } catch {}
  const draw = () => {
    if (colour === DEFAULT_PAINT) { canvas.style.opacity = 0; return; }
    if (!sheet.naturalWidth) return;
    if (canvas.width !== 1920) { canvas.width = 1920; canvas.height = 1080; }
    const w = sheet.naturalWidth, h = sheet.naturalHeight / COLOURS.length;
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(sheet, 0, colour * h, w, h, 768, 384, w, h);
    canvas.style.opacity = 1;
  };
  sheet.onload = draw;
  const swatches = round('Tesla Model 3 colour', COLOURS.map((c, i) => [i, c.name, '--c:' + c.swatch]), () => colour, i => {
    colour = i;
    name.textContent = COLOURS[i].name;
    swatches.mark();
    draw();
    try { localStorage.setItem('volta-car-colour', name.textContent); } catch {}
  });
  name.textContent = COLOURS[colour].name;
  model.append(name);
  row.append(model, swatches.box);
  return {
    row,
    get colour() { return colour; },
    show(on) {
      row.classList.toggle('off', !on);
      if (on) sheet.src ||= './cover/car-paints.webp';
    },
    release() { sheet.removeAttribute('src'); },
  };
}

/** The name, to be typed over. What may not be shown gives way to a made-up one. */
export function nameField() {
  const f = make('input', 'nick'); f.type = 'text'; f.maxLength = LONGEST; f.autocomplete = 'off'; f.spellcheck = false; f.setAttribute('autocapitalize', 'words'); f.setAttribute('enterkeyhint', 'done'); f.setAttribute('aria-label', 'Your name'); f.name = 'nickname'; const fill = () => { if (document.activeElement !== f) f.value = me.name; }, wide = () => { f.style.width = `${Math.max(4, [...f.value].length) + 1.5}ch`; };
  f.oninput = wide; f.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') f.blur(); if (e.key === 'Escape') { f.value = me.name; f.blur(); } }; f.onfocus = () => f.select(); f.onblur = () => { const n = allowed(f.value), good = !!n; if (n !== me.name) change(good ? { name: n, own: true } : { name: madeUp(), own: false }); f.value = me.name; wide(); }; fill(); wide(); return { box: f, mark: () => { fill(); wide(); } };
}
export function choices() {
  const box = make('div', 'choices');
  const faces = round('faces', PEOPLE.map(p => [p.id, p.is, portrait(p.id)]), () => me.person, person => change({ person }));
  const marks = [faces.mark];
  box.append(faces.box);
  const colours = (label, control, list, now, pick) => {
    const row = make('div', 'hue'), swatches = round(label, list.map(([name, c], i) => [i, name, c === null ? '' : '--c:' + hex(c), c === null ? 'none' : '']), now, pick);
    row.append(control, swatches.box);
    box.append(row);
    marks.push(swatches.mark);
  };
  for (const [key, label, styles, palette] of CLOTHES) {
    const style = make('select', 'garment');
    style.setAttribute('aria-label', label);
    for (const [id, name] of styles) style.add(new Option(name, id));
    style.onchange = () => change({ [key]: [style.value, me[key][1]] });
    style.onkeydown = e => { if (e.key !== 'Escape') e.stopPropagation(); };
    marks.push(() => { style.value = me[key][0]; });
    colours(label + ' colour', style, palette, () => me[key][1], i => change({ [key]: [me[key][0], i] }));
  }
  colours('Helmet', make('span', '', 'Helmet'), HELMETS, () => me.helmet, helmet => change({ helmet }));
  const mark = () => marks.forEach(refresh => refresh());
  mark();
  return { box, mark };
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
  const busy = () => host.classList.contains('choosing') || document.activeElement === name.box || !!before.querySelector('input[value="car"]:checked');
  return { get busy() { return busy(); }, verb(text) { say = text; words(); }, free: () => busy() ? new Promise(f => { go = f; host.classList.add('ready'); words(); }) : Promise.resolve() };
}
