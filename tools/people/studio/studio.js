import { characters, notice } from './characters.js';
import { editor } from './create/editor.js';
import { portraitFrame } from './recipe.mjs';

const $ = selector => document.querySelector(selector);
const stage = $('.stage'), views = document.querySelectorAll('.viewport');
const points = $('#points'), peak = $('#peak'), loading = $('#loading');
const status = $('#status'), save = $('#save'), retry = $('#retry'), compare = $('#compare');
const strength = $('#strength'), angles = $('#angles'), hint = angles.innerHTML;
const initial = { pose: 0, strength: 100, yaw: 0, pitch: 0, points: true };
const state = { ...initial };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const previews = new Map();
const bases = await fetch('/catalog.json').then(r => r.json());
let catalog, generated, look, controls, edit, active, draw, weights, resetLengths;
let canvas = $('#preview'), clay = $('#mannequin'), render = $('#render');
let zoom = 1, holding = false, drag, timer, request, animation, revision = 0;
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const weightsFor = () => catalog.poses.map((_, i) => i === state.pose && !holding ? state.strength / 100 : 0);
const measure = mm => { peak.textContent = `Peak ${mm.toFixed(1)} mm`; };

function message(text, busy = false) {
  status.textContent = text;
  status.classList.toggle('busy', busy);
}

function drawView() {
  if (!draw) return;
  if (generated) return draw.view(state);
  measure(draw.view(look, state, weights, false).peak);
}

function cancel() {
  revision++;
  clearTimeout(timer);
  cancelAnimationFrame(animation);
  request?.abort();
  retry.hidden = save.hidden = true;
  save.removeAttribute('href');
}

function renderUrl(pose, detail) {
  const { yaw, pitch } = state;
  if (generated) {
    const query = new URLSearchParams({ recipe: JSON.stringify(look), expression: catalog.poses[pose], strength: pose ? state.strength / 100 : 0, yaw, pitch, zoom: 1 });
    return '/create/render?' + query;
  }
  return portraitFrame(catalog, look, pose, pose ? state.strength : 100, yaw, pitch) + (detail ? '&detail=1' : '');
}

async function resolvePose() {
  const detail = !generated && zoom > 1;
  const pose = holding || !state.strength ? 0 : state.pose;
  const { signal } = request = new AbortController();
  let src;
  try {
    const response = await fetch(renderUrl(pose, detail), { signal });
    if (!response.ok) throw new Error(`Cycles returned ${response.status}`);
    src = URL.createObjectURL(await response.blob());
    const image = new Image();
    image.src = src;
    await image.decode();
    if (signal.aborted) return;
    if (!generated && !detail && zoom > 1) return resolvePose();
    image.id = 'render';
    const name = generated ? `film-${look.seed}` : [catalog.styles[look.style], catalog.beards[look.beard], catalog.pigments[look.color].name, look.wet ? $('#rain span').textContent : 'Dry'].join(' - ');
    image.alt = `${name}, ${catalog.poses[pose]}`;
    image.draggable = false;
    render.replaceWith(image);
    URL.revokeObjectURL(render.src);
    render = image;
    src = null;
    canvas.hidden = true;
    save.href = image.src;
    save.download = `${name} - ${catalog.poses[pose]}.png`;
    save.hidden = false;
    message(`Cycles · ${image.naturalWidth} px`);
  } catch {
    if (signal.aborted) return;
    retry.hidden = false;
    message(detail ? 'Detail unavailable' : 'Render unavailable');
  } finally {
    if (src) URL.revokeObjectURL(src);
  }
}

async function generatedPreview(id) {
  if (!draw) return;
  draw.view(state);
  try {
    await draw.change(look, catalog.poses[state.pose], holding ? 0 : state.strength / 100);
    if (id !== revision) return;
    loading.hidden = true;
    if (active.thumbnails !== look) {
      active.thumbnails = look;
      clearTimeout(active.timer);
      active.timer = setTimeout(() => thumbnails(active, look).catch(error => notice(error.message)), 450);
    }
    if (catalog.cycles) return;
    canvas.hidden = false;
    message('3D preview');
    save.download = `film-${look.seed}.png`;
    save.href = '#';
    save.hidden = false;
  } catch (error) {
    if (id !== revision) return;
    notice(error.message);
    if (catalog.cycles) return;
    message('Preview unavailable');
    retry.hidden = false;
  }
}

function present(animate = false, delay = 0) {
  cancel();
  if (generated && !catalog.cycles) {
    message('Preparing portrait', true);
  } else {
    message('Rendering in Cycles', true);
    timer = setTimeout(resolvePose, generated && delay ? 650 : delay);
  }
  if (generated) return generatedPreview(revision);
  const from = weights, to = weightsFor();
  const duration = animate && draw && !reduced.matches ? 360 : 0;
  const start = performance.now();
  function update(now) {
    const t = duration ? clamp((now - start) / duration, 0, 1) : 1;
    weights = to.map((value, i) => from[i] + (value - from[i]) * t * t * (3 - 2 * t));
    drawView();
    if (t < 1) animation = requestAnimationFrame(update);
  }
  update(start);
}

function choices(parent, names, key) {
  parent.replaceChildren();
  names.forEach((name, i) => {
    const button = document.createElement('button');
    if (key === 'color') {
      button.style.setProperty('--color', catalog.pigments[i].color);
      button.setAttribute('aria-label', name);
      button.title = name;
    } else {
      const thumb = document.createElement('span');
      thumb.className = 'thumb';
      if (!generated) {
        const image = new Image();
        image.alt = '';
        image.draggable = false;
        image.fetchPriority = 'low';
        image.loading = 'lazy';
        if (key === 'pose') image.src = portraitFrame(catalog, {}, i) + '&thumb=1';
        if (key === 'beard') image.src = portraitFrame(catalog, { beard: i }) + '&thumb=1';
        thumb.append(image);
      }
      button.append(thumb, name);
    }
    button.onclick = () => {
      if (key === 'pose') {
        if (state.pose === i) return;
        state.pose = i;
        if (!i || !state.strength) state.strength = 100;
        refresh();
        present(true);
      } else if (look[key] !== i) edit({ ...look, [key]: i });
    };
    parent.append(button);
  });
}

function reveal(strip) {
  const button = strip.querySelector('[aria-pressed=true]');
  if (!button || strip.classList.contains('expanded')) return;
  const left = button.offsetLeft + (button.offsetWidth - strip.clientWidth) / 2;
  strip.scrollTo({ left, behavior: reduced.matches ? 'instant' : 'smooth' });
}

function hairLengths(strip, lengths) {
  const filters = document.createElement('div');
  filters.className = 'lengths';
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Hair length');
  strip.before(filters);
  function select(length) {
    const styles = lengths[length];
    for (const button of filters.children) button.setAttribute('aria-pressed', button.textContent === length);
    [...strip.children].forEach((button, i) => button.hidden = Boolean(styles && !styles.includes(i)));
  }
  for (const length of ['All', ...Object.keys(lengths)]) {
    const button = document.createElement('button');
    button.textContent = length;
    button.onclick = () => select(length);
    filters.append(button);
  }
  select('All');
  return () => select('All');
}

function gallery(strip, names, key, expanded) {
  choices(strip, names, key);
  const toggle = $(`[aria-controls="${strip.id}"]`);
  toggle.hidden = names.length <= 3;
  function expand(open) {
    strip.classList.toggle('expanded', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Show less' : `Show all ${names.length}`;
  }
  expand(expanded);
  toggle.onclick = () => {
    expand(!strip.classList.contains('expanded'));
    if (strip.classList.contains('expanded')) return;
    if (key === 'style') resetLengths?.();
    reveal(strip);
  };
}

function hair(galleries = []) {
  $('#rain').hidden = $('#packed-hair').hidden = generated;
  $('#groom').hidden = !generated;
  $('.lengths')?.remove();
  resetLengths = null;
  if (generated) return;
  const { singleSkin, styles, beards, lengths, pigments } = catalog;
  $('#whiskers').hidden = beards.length <= 1;
  $('#rain span').textContent = singleSkin ? 'Wet hair' : 'Rain';
  $('#color-help').textContent = singleSkin ? 'Hair color and wet styling affect only the hair, not the skin or eyes.' : 'Applies to the haircut and new facial hair. Original keeps its natural color.';
  gallery($('#hair'), styles, 'style', galleries.includes('hair'));
  if (lengths) resetLengths = hairLengths($('#hair'), lengths);
  gallery($('#beards'), beards, 'beard', galleries.includes('beards'));
  choices($('#colors'), pigments.map(p => p.name), 'color');
}

function highlight(selector, value) {
  [...$(selector).children].forEach((el, i) => el.setAttribute('aria-pressed', i === value));
}

function appearance() {
  controls.refresh(look);
  if (generated) return;
  $('#color-name').textContent = catalog.pigments[look.color].name;
  $('#hair').querySelectorAll('img').forEach((image, i) => {
    const src = portraitFrame(catalog, { style: i, wet: look.wet, color: look.color }) + '&thumb=1';
    if (image.getAttribute('src') !== src) image.src = src;
  });
  highlight('#hair', look.style);
  highlight('#beards', look.beard);
  highlight('#colors', look.color);
  $('#rain').setAttribute('aria-checked', Boolean(look.wet));
}

function refresh() {
  highlight('#expressions', state.pose);
  $('#pose-name').textContent = catalog.poses[state.pose];
  strength.style.setProperty('--value', `${state.strength}%`);
  strength.disabled = compare.disabled = !state.pose;
  strength.value = state.strength;
  $('output').value = `${state.strength}%`;
  points.setAttribute('aria-checked', state.points);
  $('#meter').classList.toggle('off', !state.points || points.disabled);
  if (zoom > 1) angles.textContent = 'Drag to pan';
  else if (state.yaw || state.pitch) angles.textContent = `Turn ${state.yaw}°  ·  Tilt ${state.pitch}°`;
  else angles.innerHTML = hint;
}

function turn(x, y, delay) {
  const limit = catalog.turnLimit;
  state.yaw = generated ? (Math.round(x) % 360 + 540) % 360 - 180 : clamp(Math.round(x), -limit, limit);
  state.pitch = clamp(Math.round(y), generated ? -35 : -12, generated ? 35 : 12);
  refresh();
  if (!drag) return present(false, delay);
  cancel();
  weights = weightsFor();
  drawView();
  message(generated && !catalog.cycles ? '3D preview' : 'Release to render');
}

let focus = [.5, .5];
function pan(x, y) {
  focus = [clamp(x, 0, 1), clamp(y, 0, 1)];
  stage.style.setProperty('--origin', `${100 * focus[0]}% ${100 * focus[1]}%`);
}

function magnify(value, anchor = focus) {
  zoom = Math.round(clamp(value, 1, 2.5) * 10) / 10;
  if (zoom === 1) pan(.5, .5);
  else pan(...anchor);
  stage.style.setProperty('--zoom', zoom);
  $('#zoom').textContent = `${zoom}×`;
  $('#out').disabled = zoom === 1;
  $('#in').disabled = zoom === 2.5;
  stage.classList.toggle('zoomed', zoom > 1);
  const instructions = zoom > 1 ? 'Drag to pan. Shift-drag or use arrows to turn.' : 'Drag or use arrows to turn.';
  for (const view of views) view.setAttribute('aria-label', `${view === views[0] ? 'Mannequin' : 'Portrait'}. ${instructions} Double-click to reset.`);
  refresh();
  if (!generated && zoom > 1 && !save.hidden && render.naturalWidth <= 1080) present(false, 200);
}

function center() {
  magnify(1);
  turn(0, 0);
}

for (const viewport of views) {
  const picture = viewport.querySelector('.picture');
  viewport.onpointerdown = e => {
    if (drag || e.button !== 0) return;
    viewport.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch, pan: zoom > 1 && !e.shiftKey, focus };
  };
  viewport.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    if (drag.pan) {
      const scale = Math.max(1, (zoom - 1) * picture.clientWidth);
      return pan(drag.focus[0] - (e.clientX - drag.x) / scale, drag.focus[1] - (e.clientY - drag.y) / scale);
    }
    const scale = (generated ? 220 : 116) / picture.clientWidth;
    turn(drag.yaw + (e.clientX - drag.x) * scale, drag.pitch + (e.clientY - drag.y) * scale);
  };
  viewport.onlostpointercapture = e => {
    if (drag?.id !== e.pointerId) return;
    const movedHead = !drag.pan;
    drag = null;
    if (movedHead) present();
  };
  viewport.ondblclick = center;
  viewport.onkeydown = e => {
    const step = { ArrowRight: [4, 0], ArrowLeft: [-4, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
    if (!step) return;
    e.preventDefault();
    turn(state.yaw + step[0], state.pitch + step[1], 230);
  };
  viewport.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const box = picture.getBoundingClientRect();
    const origin = [(e.clientX - box.x) / box.width, (e.clientY - box.y) / box.height];
    magnify(zoom - Math.sign(e.deltaY) * .1, zoom === 1 ? origin : focus);
  }, { passive: false });
}
$('#left').onclick = () => turn(state.yaw - 15, state.pitch, 180);
$('#right').onclick = () => turn(state.yaw + 15, state.pitch, 180);
$('#in').onclick = () => magnify(zoom + .3);
$('#out').onclick = () => magnify(zoom - .3);
$('#zoom').onclick = () => magnify(1);
$('#center').onclick = center;
points.onclick = () => {
  state.points = !state.points;
  refresh();
  drawView();
};
$('#rain').onclick = () => edit({ ...look, wet: 1 - look.wet });
strength.oninput = () => {
  state.strength = strength.valueAsNumber;
  refresh();
  present(false, 260);
};
function hold(value) {
  if (holding === value) return;
  holding = value;
  present();
}
compare.onpointerdown = e => {
  compare.setPointerCapture(e.pointerId);
  hold(true);
};
compare.onlostpointercapture = () => hold(false);
compare.onkeydown = e => {
  if ([' ', 'Enter'].includes(e.key)) hold(true);
};
compare.onkeyup = compare.onblur = () => hold(false);
retry.onclick = () => present();
save.onclick = event => {
  if (!generated || catalog.cycles) return;
  event.preventDefault();
  const link = document.createElement('a');
  link.download = save.download;
  link.href = canvas.toDataURL();
  link.click();
};

function reset() {
  holding = false;
  Object.assign(state, initial);
  resetLengths?.();
  center();
  if (!generated) { reveal($('#hair')); reveal($('#beards')); }
}

function change(next) {
  const previous = look;
  if (generated && next.seed !== previous.seed) render.hidden = true;
  look = next;
  appearance();
  if (!generated && look.style !== previous.style) reveal($('#hair'));
  if (!generated && look.beard !== previous.beard) reveal($('#beards'));
  present(false, 280);
}

async function thumbnails(session, identity) {
  const targets = [...$('#expressions').children].map((button, i) => ({ button, start: identity, expression: catalog.poses[i] }));
  const missing = controls.thumbnails.filter(({ button }) => !button.firstElementChild);
  for (const { start, button, expression } of [...targets, ...missing]) {
    if (session !== active || identity !== look) return;
    const tile = document.createElement('canvas');
    tile.width = 136;
    tile.height = expression ? 136 : 172;
    await draw.thumbnail(start, tile, expression);
    if (session !== active || identity !== look) return;
    if (expression === 'Neutral') session.thumbnail(tile);
    if (expression) button.firstElementChild.replaceChildren(tile);
    else button.replaceChildren(tile);
    await new Promise(requestAnimationFrame);
  }
}

function prepare(base, initial) {
  if (previews.has(base)) return previews.get(base);
  const portrait = canvas.cloneNode(), mannequin = clay.cloneNode();
  const source = bases[base];
  const ready = base === 'generated'
    ? import('./create/portrait.js').then(module => module.portrait(portrait, mannequin, mm => { if (catalog === source) measure(mm); }))
    : import('./preview.js').then(module => module.preview(portrait, mannequin, source, initial, () => { if (catalog === source) drawView(); }));
  const session = { portrait, mannequin, ready };
  previews.set(base, session);
  return session;
}

async function load(base, next, update, { galleries, thumbnail }) {
  cancel();
  catalog = bases[base];
  look = next;
  edit = update;
  generated = base === 'generated';
  stage.classList.toggle('generated', generated);
  holding = false;
  state.yaw = clamp(state.yaw, -catalog.turnLimit, catalog.turnLimit);
  if (!generated) state.pitch = clamp(state.pitch, -12, 12);
  weights = weightsFor();
  stage.style.setProperty('--frame-width', catalog.turnLimit >= 90 ? '113cqw' : '133cqw');
  clearTimeout(active?.timer);
  const session = active = { thumbnail };
  const cached = prepare(base, look);
  draw = null;
  points.disabled = false;
  canvas.replaceWith(cached.portrait);
  clay.replaceWith(cached.mannequin);
  canvas = cached.portrait;
  clay = cached.mannequin;
  clay.hidden = render.hidden = canvas.hidden = true;
  loading.textContent = 'Preparing mannequin…';
  loading.hidden = false;
  measure(0);
  controls = editor(catalog, look, edit);
  hair(galleries);
  choices($('#expressions'), catalog.poses, 'pose');
  appearance();
  magnify(zoom);
  present();
  try {
    const preview = await cached.ready;
    if (session !== active) return;
    draw = preview;
    clay.hidden = false;
    if (generated) {
      generatedPreview(revision);
    } else {
      for (const { name, face, button } of controls.thumbnails) button.replaceChildren(draw.thumbnail(name, face));
      drawView();
      loading.hidden = true;
    }
  } catch (error) {
    previews.delete(base);
    if (session !== active) return;
    loading.textContent = 'Could not load the mesh. Check WebGL and the local head data, then reload.';
    if (generated && !catalog.cycles) message('Preview unavailable. Check WebGL and reload.');
    points.disabled = true;
    $('#meter').classList.add('off');
    console.warn('3D preview unavailable.', error);
  }
}

function panel(id) {
  for (const button of document.querySelectorAll('[data-panel]')) {
    const selected = id === button.dataset.panel;
    button.setAttribute('aria-pressed', selected);
    document.getElementById(button.dataset.panel).hidden = !selected;
  }
  if (!generated && id === 'hair-controls') {
    reveal($('#hair'));
    reveal($('#beards'));
  }
}

await characters(bases, { load, change, reset, panel });
