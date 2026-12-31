const $ = selector => document.querySelector(selector);
const catalog = await fetch('studio.json').then(r => r.json());
const { styles, beards, poses, pigments, version, initialStyle = 1, turnLimit = 40 } = catalog;
if (catalog.title) {
  $('#portrait-title').textContent = catalog.title;
  document.title = `Expression studio · ${catalog.title}`;
}
const hasBeardChoices = beards.length > 1;
const wetLabel = catalog.singleSkin ? 'Wet hair' : 'Rain';
$('#whiskers').hidden = !hasBeardChoices;
$('#rain span').textContent = wetLabel;
if (catalog.singleSkin) $('#color-help').textContent = 'Hair color and wet styling affect only the hair, not the skin or eyes.';
const stage = $('.stage'), views = document.querySelectorAll('.viewport');
if (turnLimit >= 90) stage.style.setProperty('--frame-width', '113cqw');
const canvas = $('#preview'), clay = $('#mannequin'), points = $('#points'), peak = $('#peak');
const status = $('#status'), save = $('#save'), retry = $('#retry'), compare = $('#compare');
const strength = $('#strength'), angles = $('#angles'), hint = angles.innerHTML;
const initial = { style: initialStyle, beard: 0, color: 0, wet: 0, pose: 0, strength: 100, yaw: 0, pitch: 0, points: true };
const state = { ...initial };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let render = $('#render'), zoom = 1, holding = false, draw, drag, timer, request, animation;
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const frame = (style, wet, pose, strength, yaw, pitch, color = 0, beard = 0) =>
  `frame/${style}_${wet}_${pose}_${strength}_${yaw}_${pitch}?v=${version}&color=${color}&beard=${beard}`;
const weightsFor = () => poses.map((_, i) => i === state.pose && !holding ? state.strength / 100 : 0);
let weights = weightsFor();

function message(text, busy = false) {
  status.textContent = text;
  status.classList.toggle('busy', busy);
}

function showPreview() {
  if (!draw) return;
  const result = draw(state, weights, save.hidden);
  peak.textContent = `Peak ${result.peak.toFixed(1)} mm`;
  if (result.ready) {
    canvas.hidden = false;
    render.hidden = true;
  }
}

function cancel() {
  clearTimeout(timer);
  request?.abort();
  save.hidden = retry.hidden = true;
}

function refineZoom() {
  if (zoom === 1 || save.hidden || render.naturalWidth > 1080 || render.dataset.refining) return;
  render.dataset.refining = 'true';
  timer = setTimeout(() => {
    if (zoom > 1) resolvePose(true);
    else delete render.dataset.refining;
  }, 200);
}

async function resolvePose(detail = false) {
  const { style, wet, yaw, pitch, color, beard } = state;
  const pose = holding || !state.strength ? 0 : state.pose;
  const url = frame(style, wet, pose, pose ? state.strength : 100, yaw, pitch, color, beard) + (detail ? '&detail=1' : '');
  const { signal } = request = new AbortController();
  message(detail ? 'Refining detail' : 'Rendering in Cycles', true);
  let src;
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Cycles returned ${response.status}`);
    src = URL.createObjectURL(await response.blob());
    const image = new Image();
    image.src = src;
    await image.decode();
    if (signal.aborted) return;
    image.id = 'render';
    const look = [styles[style], ...(hasBeardChoices ? [beards[beard]] : []), pigments[color].name];
    const weather = wet ? wetLabel : 'Dry';
    image.alt = [poses[pose], ...look, weather.toLowerCase()].join(', ');
    image.draggable = false;
    render.replaceWith(image);
    URL.revokeObjectURL(render.src);
    render = image;
    src = null;
    canvas.hidden = true;
    save.href = image.src;
    save.download = [...look, poses[pose], weather].join(' - ') + '.png';
    save.hidden = false;
    message(image.naturalWidth > 1080 ? 'Cycles · 2400 px' : 'Cycles');
    if (!detail) refineZoom();
  } catch (error) {
    if (signal.aborted) return;
    delete render.dataset.refining;
    retry.hidden = false;
    message(detail ? 'Detail unavailable' : 'Render unavailable');
  } finally {
    if (src) URL.revokeObjectURL(src);
  }
}

function present(animate = false, delay = 0) {
  cancel();
  cancelAnimationFrame(animation);
  const from = weights, to = weightsFor();
  const duration = animate && draw && !reduced.matches ? 360 : 0;
  const start = performance.now();
  function update(now) {
    const t = duration ? clamp((now - start) / duration, 0, 1) : 1;
    weights = to.map((value, i) => from[i] + (value - from[i]) * t * t * (3 - 2 * t));
    showPreview();
    if (t < 1) animation = requestAnimationFrame(update);
    else timer = setTimeout(resolvePose, delay);
  }
  message(draw ? '3D preview' : 'Preparing render', true);
  update(start);
}

function choices(parent, names, key) {
  names.forEach((name, i) => {
    const button = document.createElement('button');
    if (key === 'color') {
      button.style.setProperty('--color', pigments[i].color);
      button.setAttribute('aria-label', name);
      button.title = name;
    } else {
      const thumb = document.createElement('span');
      thumb.className = 'thumb';
      const image = new Image();
      image.alt = '';
      image.draggable = false;
      image.fetchPriority = 'low';
      image.loading = 'lazy';
      if (key === 'pose') image.src = frame(initial.style, 0, i, 100, 0, 0) + '&thumb=1';
      if (key === 'beard') image.src = frame(initial.style, 0, 0, 100, 0, 0, 0, i) + '&thumb=1';
      thumb.append(image);
      button.append(thumb, name);
    }
    button.addEventListener('click', () => {
      if (state[key] === i) return;
      state[key] = i;
      if (key === 'pose' && (!i || !state.strength)) state.strength = 100;
      refresh();
      if (parent.matches('.strip')) reveal(parent);
      present(key === 'pose');
    });
    parent.append(button);
  });
}

function reveal(strip) {
  const button = strip.querySelector('[aria-pressed=true]');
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
  const reset = () => select('All');
  $('#reset').addEventListener('click', reset);
  reset();
  return reset;
}

function gallery(strip, names, key) {
  choices(strip, names, key);
  const toggle = $(`[aria-controls="${strip.id}"]`);
  if (names.length <= 3) {
    toggle.hidden = true;
    return;
  }
  const resetLengths = key === 'style' && catalog.lengths ? hairLengths(strip, catalog.lengths) : null;
  const label = `Show all ${names.length}`;
  toggle.textContent = label;
  toggle.onclick = () => {
    const expanded = strip.classList.toggle('expanded');
    toggle.setAttribute('aria-expanded', expanded);
    toggle.textContent = expanded ? 'Show less' : label;
    if (!expanded) {
      resetLengths?.();
      reveal(strip);
    }
  };
}

function refresh() {
  $('#color-name').textContent = pigments[state.color].name;
  $('#hair').querySelectorAll('img').forEach((image, i) => {
    const src = frame(i, state.wet, 0, 100, 0, 0, state.color) + '&thumb=1';
    if (image.getAttribute('src') !== src) image.src = src;
  });
  for (const [selector, value] of [['#hair', state.style], ['#beards', state.beard], ['#colors', state.color], ['#expressions', state.pose]]) {
    [...$(selector).children].forEach((el, i) => el.setAttribute('aria-pressed', i === value));
  }
  $('#rain').setAttribute('aria-checked', Boolean(state.wet));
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
  state.yaw = clamp(Math.round(x), -turnLimit, turnLimit);
  state.pitch = clamp(Math.round(y), -12, 12);
  refresh();
  if (!drag) return present(false, delay);
  cancel();
  cancelAnimationFrame(animation);
  weights = weightsFor();
  showPreview();
  message(draw ? '3D preview' : 'Release to render');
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
  const instructions = zoom > 1 ? 'Drag to pan. Shift-drag or use arrows to turn.' : 'Drag or use arrows to turn.';
  for (const view of views) view.setAttribute('aria-label', `${view === views[0] ? 'Mannequin' : 'Portrait'}. ${instructions} Double-click to reset.`);
  refresh();
  refineZoom();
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
    const scale = 116 / picture.clientWidth;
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
$('#in').onclick = () => magnify(zoom + .3);
$('#out').onclick = () => magnify(zoom - .3);
$('#zoom').onclick = () => magnify(1);
$('#center').onclick = center;
points.onclick = () => {
  state.points = !state.points;
  refresh();
  showPreview();
};
$('#rain').onclick = () => {
  state.wet = 1 - state.wet;
  refresh();
  present();
};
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
$('#reset').onclick = () => {
  holding = false;
  Object.assign(state, initial);
  center();
  for (const strip of document.querySelectorAll('.strip')) if (strip.childElementCount) reveal(strip);
};
retry.onclick = () => present();
resolvePose();
gallery($('#hair'), styles, 'style');
if (hasBeardChoices) gallery($('#beards'), beards, 'beard');
choices($('#colors'), pigments.map(p => p.name), 'color');
choices($('#expressions'), poses, 'pose');
refresh();
magnify(1);
try {
  const { preview } = await import('./preview.js');
  draw = await preview(canvas, clay, catalog, state, showPreview);
  showPreview();
  $('#loading').hidden = true;
} catch (error) {
  $('#loading').textContent = 'Could not load the mesh. Check WebGL and reload.';
  points.disabled = true;
  $('#meter').classList.add('off');
  console.warn('3D preview unavailable. Using Cycles on release.', error);
}
