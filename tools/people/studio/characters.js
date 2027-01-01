import { castFile, generate, readCharacter } from './create/character.mjs';
import { freshSeed, portraitLook } from './create/identity.mjs';
import { originalLook, readRecipe } from './recipe.mjs';

const $ = selector => document.querySelector(selector);
const storageKey = 'volta.character.v1';
const naming = $('#naming'), creation = $('#new-character'), browser = $('#browser');
let noticeTimer;

export function notice(text) {
  const row = $('#notice');
  row.textContent = text;
  row.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { row.hidden = true; }, 6500);
}

function download(text, filename, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

async function library(input) {
  const response = await fetch('/library', input && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(await response.text() || 'Cannot reach the Mac library.');
  return response.json();
}

function lastGenerated() {
  try {
    const last = localStorage.getItem(storageKey);
    if (last) return readCharacter(last);
  } catch { notice('Could not restore the last face. Open a saved recipe to recover it.'); }
  return generate(92011);
}

export function portraitFrame(base, look = {}, pose = 0, strength = 100, yaw = 0, pitch = 0) {
  const { style = base.initialStyle, wet = 0, color = 0, beard = 0 } = look;
  const shape = [...base.sculpts, ...base.details].map(key => look[key] ?? 0);
  const frame = `${base.prefix}frame/${style}_${wet}_${pose}_${strength}_${yaw}_${pitch}?v=${base.version}&color=${color}&beard=${beard}`;
  return shape.some(Boolean) ? frame + '&shape=' + shape.join(',') : frame;
}

function likeness(base, entry) {
  const tile = document.createElement('span');
  tile.className = 'likeness';
  if (base.sculpts || entry?.thumbnail) {
    const image = new Image();
    image.alt = '';
    image.loading = 'lazy';
    image.src = entry?.thumbnail ?? portraitFrame(base, entry?.look) + '&thumb=1';
    tile.append(image);
  } else {
    tile.innerHTML = '<svg viewBox="0 0 32 32"><use href="#gem"/></svg>';
  }
  return tile;
}

function row(parent, name, detail, action, base, entry) {
  const button = document.createElement('button');
  const title = document.createElement('strong');
  title.textContent = name;
  const caption = document.createElement('span');
  caption.textContent = detail;
  button.append(likeness(base, entry), title, caption);
  button.onclick = action;
  parent.append(button);
  return button;
}

const sameLook = (a, b) => Object.keys(a).every(key => a[key] === b[key]);
const dirty = entry => !sameLook(entry.look, entry.recipe.look);

/** Each head, draft and saved character has its own edit history. Only explicit saves write to the Mac. */
export async function characters(bases, { load, change, reset, panel }) {
  const entries = new Map(), tiles = new Map();
  const session = Date.now();
  let current, mode, lastGenerator, depth = 0, serial = 0, saving = false;
  const home = Object.keys(bases)[0];
  const fitted = Object.keys(bases).filter(id => bases[id].sculpts);
  history.scrollRestoration = 'manual';
  window.addEventListener('beforeunload', event => {
    if (![...entries.values()].some(dirty)) return;
    event.preventDefault();
    event.returnValue = true;
  });
  const generated = () => current.recipe.base === 'generated';
  const recipe = () => ({ ...current.recipe, look: current.look });
  function register(record) {
    const entry = { ...record, key: record.id, look: record.recipe.look, undo: [], redo: [], panels: {}, scroll: {} };
    entries.set(entry.key, entry);
    return entry;
  }
  function update() {
    const saved = Boolean(current.revision), changed = dirty(current);
    $('#undo').disabled = !current.undo.length;
    $('#redo').disabled = !current.redo.length;
    $('#save-changes').hidden = !saved;
    $('#save-changes').disabled = saving || !changed;
    $('#save-as').hidden = saved;
    $('#copy').hidden = !saved;
    const source = generated() ? 'Game actor' : 'Base portrait';
    $('#record').textContent = changed ? 'Unsaved changes' : saved ? 'Saved on Mac' : current.base ? source : 'Draft in this tab';
    $('#record').classList.toggle('dirty', changed);
    if (generated()) lastGenerator = current;
    for (const [id, tile] of tiles) {
      const target = id === 'generated' && lastGenerator ? lastGenerator : entries.get(id);
      tile.setAttribute('aria-pressed', target === current);
      tile.classList.toggle('edited', dirty(target));
    }
    if (generated() && !current.revision) {
      try { localStorage.setItem(storageKey, JSON.stringify(current.look)); }
      catch { notice('Browser storage is off. Save to the Mac to keep this character.'); }
    }
  }
  function edit(next, remember = true) {
    if (remember) {
      if (sameLook(current.look, next)) return;
      current.undo.push(current.look);
      if (current.undo.length > 80) current.undo.shift();
      current.redo.length = 0;
    }
    current.look = next;
    update();
    change(next);
  }
  function move(from, to) {
    if (!from.length) return;
    to.push(current.look);
    edit(from.pop(), false);
  }
  $('#undo').onclick = () => move(current.undo, current.redo);
  $('#redo').onclick = () => move(current.redo, current.undo);
  document.addEventListener('keydown', event => {
    if (event.target.matches('input, select') || $('dialog[open]') || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return;
    event.preventDefault();
    $(event.shiftKey ? '#redo' : '#undo').click();
  });
  $('#reset').onclick = () => {
    if (dirty(current)) edit(current.recipe.look);
    reset();
  };
  function rememberPanel() {
    current.scroll[current.panels[mode]] = $('.panels').scrollTop;
    current.expanded = [...document.querySelectorAll('#face details')].map(section => section.open);
    current.galleries = [...document.querySelectorAll('#packed-hair .strip.expanded')].map(strip => strip.id);
  }
  function thumbnail(canvas) {
    current.thumbnail = canvas.toDataURL();
    tiles.get('generated').firstElementChild.replaceWith(likeness(bases.generated, current));
  }
  function tab(id) {
    current.panels[mode] = id;
    panel(id);
    $('.panels').scrollTop = current.scroll[id] ?? 0;
  }
  for (const button of document.querySelectorAll('[data-panel]')) button.onclick = () => {
    rememberPanel();
    tab(button.dataset.panel);
  };

  function select(entry, nextMode, navigation = 'push') {
    const switching = entry !== current;
    if (!switching && mode === nextMode && navigation === 'push') return;
    if (current) {
      if (document.activeElement?.matches('input[type=number]')) document.activeElement.blur();
      rememberPanel();
    }
    current = entry;
    mode = nextMode;
    const base = entry.recipe.base;
    const params = new URLSearchParams();
    if (entry.revision) params.set('character', entry.id);
    else {
      if (base !== 'original' || entry.seed) params.set('base', base);
      if (entry.seed) params.set('generate', entry.seed);
    }
    if (mode === 'inspect') params.set('mode', mode);
    if (navigation === 'push') depth++;
    const state = { session, key: entry.key, mode, depth };
    history[navigation === 'push' ? 'pushState' : 'replaceState'](state, '', params.size ? '/?' + params : '/');
    document.title = `${entry.name} · Portrait Studio`;
    document.body.dataset.mode = mode;
    $('#back').disabled = !depth && entry.id === home && mode === 'create';
    $('#title').textContent = entry.name;
    $('#title').title = entry.name;
    $('#title').classList.toggle('long', entry.name.length > 16);
    $('#export').hidden = !generated();
    $('#library').classList.toggle('selected', !entry.base);
    $('#create').setAttribute('aria-pressed', mode === 'create');
    $('#inspect').setAttribute('aria-pressed', mode === 'inspect');
    $('[data-panel="identity-controls"]').hidden = !generated();
    update();
    if (switching) {
      load(base, entry.look, edit, { galleries: entry.galleries, thumbnail });
      document.querySelectorAll('#face details').forEach((section, i) => { section.open = Boolean(entry.expanded?.[i]); });
    }
    const first = generated() ? 'identity-controls' : 'face-controls';
    tab(entry.panels[mode] ?? (mode === 'inspect' ? 'pose-controls' : first));
  }
  $('#create').onclick = () => select(current, 'create');
  $('#inspect').onclick = () => select(current, 'inspect');
  $('#back').onclick = () => {
    if (depth) history.back();
    else select(mode === 'inspect' ? current : entries.get(home), 'create', 'replace');
  };
  window.addEventListener('popstate', ({ state }) => {
    $('dialog[open]')?.close();
    if (state?.session !== session || !entries.has(state.key)) return location.reload();
    depth = state.depth;
    select(entries.get(state.key), state.mode, 'replace');
  });
  function draft(recipe, seed) {
    creation.close();
    browser.close();
    const number = ++serial;
    const name = seed ? `Portrait ${seed}` : `Untitled ${number}`;
    return register({ id: `draft-${number}`, name, recipe, seed });
  }
  function newPortrait(seed, base = fitted[(seed - 1) % fitted.length]) {
    return draft({ version: 1, base, look: portraitLook(bases[base], seed) }, seed);
  }
  if (fitted.length) {
    const button = document.createElement('button');
    button.id = 'generate';
    button.title = 'Generate a fitted portrait';
    const label = document.createElement('span');
    label.textContent = 'Generate';
    button.append(likeness({}), label);
    button.onclick = () => select(newPortrait(freshSeed()), mode);
    $('#character').append(button);
    row($('#templates'), 'Generate portrait', 'New face and hair from a fitted head', () => select(newPortrait(freshSeed()), 'create'), {});
  }
  for (const [base, catalog] of Object.entries(bases)) {
    const random = base === 'generated';
    const look = random ? lastGenerated() : originalLook(catalog);
    const entry = register({ id: base, base: true, name: catalog.title, recipe: { version: 1, base, look } });
    const tile = document.createElement('button');
    tile.title = catalog.title;
    tile.setAttribute('aria-label', catalog.title);
    const label = document.createElement('span');
    label.textContent = base === 'reference' ? 'Reference' : catalog.title;
    tile.append(likeness(catalog), label);
    tile.onclick = () => select(random && lastGenerator ? lastGenerator : entry, mode);
    $('#character').append(tile);
    tiles.set(base, tile);
    const detail = random ? 'Age, ancestry and game export' : catalog.styles.length === 1 ? catalog.styles[0] : `${catalog.styles.length} haircuts`;
    row($('#templates'), catalog.title, detail, () => {
      const look = random ? generate(freshSeed()) : originalLook(catalog);
      select(draft({ version: 1, base, look }), 'create');
    }, catalog);
  }
  $('#library').onclick = () => {
    const list = $('#entries');
    list.replaceChildren();
    for (const entry of [...entries.values()].reverse()) {
      if (entry.base && !dirty(entry)) continue;
      const source = bases[entry.recipe.base];
      const status = dirty(entry) ? 'Unsaved changes' : entry.revision ? 'Saved on Mac' : 'Draft';
      const button = row(list, entry.name, `${source.title} · ${status}`, () => {
        browser.close();
        select(entry, mode);
      }, source, entry);
      button.setAttribute('aria-pressed', entry === current);
    }
    $('#empty').hidden = Boolean(list.childElementCount);
    browser.showModal();
  };
  for (const button of document.querySelectorAll('[data-close]')) button.onclick = () => button.closest('dialog').close();
  $('#new').onclick = $('#add').onclick = () => { browser.close(); creation.showModal(); };
  $('#copy').onclick = $('#save-as').onclick = () => {
    $('#name').value = current.revision ? `${current.name} copy` : '';
    $('#problem').hidden = true;
    naming.showModal();
    $('#name').select();
  };
  async function save(copy) {
    if (saving) return;
    const source = current;
    const { id, revision, name, look } = source;
    saving = true;
    update();
    try {
      const target = copy ? { name: $('#name').value } : { id, revision, name };
      const saved = await library({ ...target, recipe: recipe() });
      if (copy && (source.base || revision)) {
        const entry = register(saved);
        if (source === current && source.look === look) {
          rememberPanel();
          entry.panels = { ...source.panels };
          entry.scroll = { ...source.scroll };
          entry.expanded = source.expanded;
          entry.galleries = source.galleries;
          entry.thumbnail = source.thumbnail;
          source.thumbnail = null;
          entry.undo = source.undo;
          entry.redo = source.redo;
          source.look = source.recipe.look;
          source.undo = [];
          source.redo = [];
          select(entry, mode);
        }
      } else {
        Object.assign(source, saved);
        if (copy && source === current) select(source, mode, 'replace');
      }
      naming.close();
      notice(`${saved.name} saved on Mac`);
    } catch (error) {
      if (!naming.open) return notice(error.message);
      $('#problem').textContent = error.message;
      $('#problem').hidden = false;
    } finally { saving = false; update(); }
  }
  $('#name-form').onsubmit = event => { event.preventDefault(); save(true); };
  $('#save-changes').onclick = () => save(false);
  $('#open').onclick = $('#import').onclick = () => $('#file-input').click();
  $('#file-input').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    try {
      if (file.size > 16384) throw new Error('Choose a small JSON recipe, not a baked character.');
      select(draft(readRecipe(JSON.parse(await file.text()), bases)), 'create');
    } catch (error) { browser.close(); creation.close(); notice(error.message); }
  };
  const filename = () => generated() ? `film-${current.look.seed}` : current.name;
  $('#recipe').onclick = () => download(JSON.stringify(generated() ? current.look : recipe(), null, 2), filename() + '.json', 'application/json');
  $('#export').onclick = () => {
    $('#command').textContent = `node tools/people/build.mjs ${filename()}`;
    $('#download').returnValue = '';
    $('#download').showModal();
  };
  $('#download').onclose = event => {
    if (event.target.returnValue === 'cast') download(castFile(current.look), filename() + '.mjs', 'text/javascript');
  };
  try { for (const record of await library()) register(record); }
  catch (error) { notice(error.message); }
  const params = new URLSearchParams(location.search);
  const saved = entries.get(params.get('character'));
  if (params.has('character') && !saved) notice('Character unavailable. Check the Mac library and installed heads.');
  const base = params.get('base');
  let start = saved ?? entries.get(base) ?? entries.get(home);
  if (!saved && params.has('generate') && fitted.length) {
    const value = Number(params.get('generate'));
    const seed = Number.isInteger(value) && value > 0 && value <= 999999999 ? value : freshSeed();
    start = newPortrait(seed, fitted.includes(base) ? base : undefined);
  }
  select(start, params.get('mode') === 'inspect' ? 'inspect' : 'create', 'replace');
}
