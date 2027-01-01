import { ancestry, beards, cuts, dyes, features, generate, irises, shapes, tones } from './character.mjs';
import { freshSeed, minimum, portraitLook, regions, startingShapes } from './identity.mjs';

const starts = [92011, 597313, 36918, 44771, 32278, 330281].map(seed => generate(seed));

function element(parent, tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  parent.append(node);
  return node;
}

export function editor(catalog, initial, edit) {
  const face = document.querySelector('#face'), groom = document.querySelector('#groom');
  const identity = document.querySelector('#identity-controls');
  face.replaceChildren();
  groom.replaceChildren();
  identity.replaceChildren();
  const sync = [], thumbnails = [];
  let person = initial;
  function update(key, value, remember) {
    edit({ ...person, [key]: value }, remember);
  }
  function choices(parent, key, title, labels, columns = 3) {
    if (title) element(parent, 'h2', title);
    const group = element(parent, 'div', '', 'choices');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', title || 'Base');
    group.style.setProperty('--columns', columns);
    for (const [i, label] of labels.entries()) {
      const button = element(group, 'button', label);
      button.onclick = () => update(key, i);
      sync.push(() => button.setAttribute('aria-pressed', person[key] === i));
    }
  }
  function swatches(parent, key, name, options) {
    const value = element(element(parent, 'h2', name), 'span');
    const group = element(parent, 'div', '', 'swatches');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', name);
    for (const [i, [label, hex]] of options.entries()) {
      const button = element(group, 'button');
      button.title = label;
      button.setAttribute('aria-label', `${name}: ${label}`);
      button.style.setProperty('--color', '#' + hex.toString(16).padStart(6, '0'));
      button.onclick = () => update(key, i);
      sync.push(() => button.setAttribute('aria-pressed', person[key] === i));
    }
    sync.push(() => { value.textContent = options[person[key]][0]; });
  }
  function slider(parent, label, key, min = -100, max = 100, unit = '') {
    const row = element(parent, 'div', '', 'slider');
    const id = key.replaceAll(' ', '-');
    element(row, 'label', label).htmlFor = id;
    const input = element(row, 'input');
    Object.assign(input, { type: 'range', id, min, max });
    const value = element(row, 'input');
    Object.assign(value, { type: 'number', min, max, inputMode: min < 0 ? 'decimal' : 'numeric' });
    value.setAttribute('aria-label', label + ' value' + (unit === '%' ? ' in percent' : ''));
    let dragging = false;
    input.oninput = () => {
      if (input.valueAsNumber === person[key]) return;
      update(key, input.valueAsNumber, !dragging);
      dragging = true;
    };
    input.onchange = input.onblur = () => { dragging = false; };
    value.onfocus = () => value.select();
    value.onkeydown = event => {
      if (event.key === 'Escape') value.value = person[key];
      if (event.key === 'Enter' || event.key === 'Escape') value.blur();
    };
    value.onblur = () => {
      const n = value.valueAsNumber;
      if (Number.isFinite(n)) update(key, Math.min(max, Math.max(min, Math.round(n))));
      value.value = person[key];
    };
    sync.push(() => {
      input.value = value.value = person[key];
      input.setAttribute('aria-valuetext', person[key] + unit);
      input.style.setProperty('--value', `${100 * (person[key] - min) / (max - min)}%`);
    });
  }
  if (catalog.sculpts) {
    const controls = [...catalog.sculpts, ...catalog.details];
    const reshape = (values, keys = controls) => {
      const next = { ...person };
      for (const key of keys) next[key] = values[key] ?? 0;
      edit(next);
    };
    element(face, 'h2', 'Starting shape');
    const strip = element(face, 'div', '', 'starts');
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', 'Starting shape');
    const shape = catalog.sculpts.filter(key => key !== 'Age lines');
    for (const start of startingShapes(catalog)) {
      const button = element(strip, 'button', start.name);
      button.title = start.name;
      button.setAttribute('aria-label', start.name);
      button.onclick = () => reshape(start.face, shape);
      sync.push(() => button.setAttribute('aria-pressed', shape.every(key => person[key] === start.face[key])));
      thumbnails.push({ ...start, button });
    }
    const tools = element(face, 'div', '', 'face-tools');
    element(tools, 'button', 'Vary face').onclick = () => reshape(portraitLook(catalog, freshSeed()));
    element(tools, 'button', 'Original face').onclick = () => reshape({});
    for (const [title, keys] of Object.entries(regions)) {
      const group = title === 'Proportions' ? face : element(face, 'details');
      element(group, group === face ? 'h2' : 'summary', title);
      for (const key of keys) if (controls.includes(key)) slider(group, key === 'Malar height' ? 'Cheek height' : key, key, minimum(key));
    }
  } else {
    const tools = element(identity, 'div', '', 'face-tools');
    const form = element(tools, 'form');
    element(form, 'label', 'Seed').htmlFor = 'seed';
    const seed = element(form, 'input');
    Object.assign(seed, { id: 'seed', type: 'number', min: 1, max: 999999999, required: true });
    element(form, 'button', 'Go').setAttribute('aria-label', 'Generate from seed');
    form.onsubmit = event => { event.preventDefault(); edit(generate(seed.valueAsNumber)); };
    sync.push(() => { seed.value = person.seed; });
    element(tools, 'button', 'Relative').onclick = () => edit(generate(freshSeed(), person));
    element(tools, 'button', 'Randomize').onclick = () => edit(generate(freshSeed()));
    element(identity, 'h2', 'Starting faces');
    const strip = element(identity, 'div', '', 'starts');
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', 'Starting faces');
    for (const [i, start] of starts.entries()) {
      const button = element(strip, 'button', `${i + 1}`);
      button.title = `Face ${i + 1} · ${start.age} years`;
      button.setAttribute('aria-label', button.title);
      button.onclick = () => edit(start);
      sync.push(() => button.setAttribute('aria-pressed', person.seed === start.seed));
      thumbnails.push({ start, button });
    }
    choices(identity, 'male', '', ['Female', 'Male'], 2);
    slider(identity, 'Age', 'age', 18, 90);
    swatches(identity, 'skin', 'Skin tone', tones);
    swatches(identity, 'iris', 'Eye color', irises);
    element(identity, 'h2', 'Ancestry blend');
    for (const [key, name] of Object.entries(ancestry)) slider(identity, name, key, 0, 100, '%');
    element(identity, 'p', 'Set each influence independently. At zero for all three, the face uses the average shape.');
    choices(face, 'shape', 'Face shape', shapes.map(s => s[0].toUpperCase() + s.slice(1)));
    slider(face, 'Age lines', 'lines', -50, 50);
    slider(face, 'Freckles', 'freckles', 0, 100, '%');
    for (const [title, list] of Object.entries(features)) {
      const group = element(face, 'details');
      element(group, 'summary', title);
      for (const [name, key] of list) slider(group, name, key);
    }
    choices(groom, 'hair', 'Haircut', Object.keys(cuts));
    swatches(groom, 'dye', 'Hair color', dyes);
    slider(groom, 'Grey strands', 'grey', 0, 100, '%');
    choices(groom, 'beard', 'Facial hair', Object.keys(beards));
  }
  function refresh(look) {
    person = look;
    for (const draw of sync) draw();
  }
  refresh(person);
  return { refresh, thumbnails };
}
