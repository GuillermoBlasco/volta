import { section, span } from './map-section.js';
import { project } from '../city.js';
import { meta } from '../models/xemeneies.js';
import { density } from '../screen.js';

const places = [
  ['Les Tres Xemeneies', ...project(...meta.at), 'Three heritage markers gave us the positions. Laser scans put the chimney tops about 72 m above the street.'],
  ['Mercat de Sant Antoni', ...project(41.37863, 2.16205), 'The building record gives the market a low, flat roof. In the game a separate model adds the eight gables and octagonal lantern.'],
  ['L’Auditori', 1325, -1246, 'The map estimated one roof at 4.5 m. We measured 24.4 m across 2,088 square metres of laser returns.'],
  ['Teatre Nacional', 1294, -1460, 'The stage tower rises well above the hall. A roof survey changed its estimate from 20.4 m to 37.4 m.'],
];
const layers = [
  ['rail', 'Rail', '#926ccb'], ['land', 'Terrain', '#d2a35a'], ['streets', 'Streets', '#90b9db'],
  ['trees', 'Trees', '#6cba85'], ['houses', 'Buildings', '#e08b57'], ['roofs', 'Laser scan', '#4bdbca'],
];

function notes(data) {
  const { land, count, houses, roofs, trains, chimneys } = data;
  const n = houses.filter(h => h.year).length;
  return {
    all: 'Drag to rotate. Move the slider to pull the block apart, or choose one layer to see how we built it.',
    rail: !trains ? 'Rail data is unavailable.' : trains.lines.length ? `${trains.lines.join(' · ')}. These are the paths trains follow. We draw the tracks on a separate sheet, not at their actual depths.` : 'No rail lines cross this square. Try Sant Antoni to see the tracks under the streets.',
    land: `Ground level ranges from ${Math.round(land.low)} to ${Math.round(land.high)} m above sea level. We fit the ICGC terrain to an 8 m grid and level the streets from kerb to kerb. Darker tones show higher ground.`,
    streets: 'OpenStreetMap gives us the street network. We turn its lines into roads, pavements and paths. Green areas are planted ground.',
    trees: `${count.toLocaleString()} tree positions. We use Barcelona’s inventory for street trees and place woodland and garden trees by rule. Each dot stands for a tree, not its measured canopy.`,
    houses: `${houses.length.toLocaleString()} building parts, ${n.toLocaleString()} with a year. Warm roofs are older, cool roofs newer and grey undated. We estimate heights from floors and check them against scans. Landmark models replace some blocks in the game.` + (chimneys.length ? ' The three red shafts use measured positions and heights.' : ''),
    roofs: !roofs ? 'The roof survey could not be loaded.' : roofs.length ? `${roofs.length.toLocaleString()} samples from ICGC Territorial LiDAR. Each dot is a roof return above the terrain, sampled every 4 m. Slide the layers together to compare. Gaps can mean no coverage, not an empty plot.` : 'No classified roof returns here. Our survey covers only part of Barcelona. Try L’Auditori.',
  };
}

function draw(canvas, data, angle, spread, selected) {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = density(2);
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
  }
  const g = canvas.getContext('2d'), c = Math.cos(angle), s = Math.sin(angle), half = span / 2;
  const all = selected === 'all';
  const stack = layers.filter(([key]) => all ? (key !== 'rail' || data.trains?.lines.length) && (key !== 'roofs' || data.roofs?.length) : key === selected);
  const pitch = all ? .43 : .65, gap = spread * 86;
  const height = Math.max(12, ...data.houses.map(b => b.h), ...data.chimneys.map(b => b[2]), ...((selected === 'roofs' || all) && data.roofs ? data.roofs.map(p => p[2]) : []));
  const headroom = all || selected === 'houses' || selected === 'roofs' ? height : 0;
  const rise = (stack.length - 1) * gap, scale = Math.min((w - 20) / (span * 1.44), (h - 22) / (span * 1.43 * pitch + rise + headroom));
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  g.translate(w / 2, h / 2 + (rise + headroom) * scale / 2); g.scale(scale, scale);
  const depth = (x, z) => s * x + c * z;
  const point = (x, z, y = 0) => [c * x - s * z, pitch * depth(x, z) - y];
  const rim = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([x, z]) => point(x, z));
  function path(points) {
    g.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
    g.closePath();
  }
  if (all && spread > .1) {
    g.beginPath();
    for (const [x, y] of rim) { g.moveTo(x, y); g.lineTo(x, y - rise); }
    g.setLineDash([3, 5]); g.lineWidth = 1 / scale; g.strokeStyle = '#b7c8e36b'; g.stroke(); g.setLineDash([]);
  }
  const images = { rail: data.trains?.image, land: data.land.image, streets: data.streets, trees: data.trees };
  for (const [index, [key, , color]] of stack.entries()) {
    g.save(); g.translate(0, -index * gap);
    g.beginPath(); path(rim);
    g.fillStyle = !all || !index ? '#eaf2f8' : `rgba(213,232,248,${spread * .23})`; g.fill();
    g.strokeStyle = color; g.lineWidth = 1 / scale; g.stroke();
    if (images[key]) {
      g.save(); g.transform(c, s * pitch, -s, c * pitch, 0, 0);
      if (key === 'land' && all && index) g.globalAlpha = .65 + .35 * spread;
      g.drawImage(images[key], -half, -half, span, span); g.restore();
    }
    if (key === 'houses') {
      const sorted = data.houses.slice().sort((a, b) => depth(a.u, a.v) - depth(b.u, b.v));
      for (const b of sorted) {
        const bottom = b.loops[0].map(([x, z]) => point(x, z));
        const roof = bottom.map(([x, y]) => [x, y - b.h]);
        for (let i = 0; i < roof.length; i++) {
          const j = (i + 1) % roof.length;
          g.beginPath(); path([bottom[i], bottom[j], roof[j], roof[i]]);
          g.fillStyle = (bottom[i][0] - bottom[j][0]) * (bottom[i][1] - bottom[j][1]) < 0 ? '#8596a7' : '#acb9c1'; g.fill();
        }
        g.beginPath(); path(roof);
        for (let j = 1; j < b.loops.length; j++) path(b.loops[j].map(([x, z]) => point(x, z, b.h)));
        g.fillStyle = !b.year ? '#dee5ea' : b.year < 1900 ? '#df875c' : b.year < 1940 ? '#f5b781' : b.year < 1980 ? '#f6dfb4' : '#b5d7ed';
        g.fill('evenodd'); g.lineWidth = .55 / scale; g.strokeStyle = '#34415355'; g.stroke();
      }
      for (const [u, v, height] of data.chimneys) {
        const [x, y] = point(u, v);
        g.beginPath(); path([[x - 3.8, y], [x - 2, y - height], [x + 2, y - height], [x + 3.8, y]]); g.fillStyle = '#b43c28'; g.fill();
      }
    }
    if (key === 'roofs' && data.roofs) {
      g.fillStyle = all ? '#0bbda3' : '#006e72';
      const dot = Math.max(1.15 / scale, 1.8);
      for (const [u, v, height] of data.roofs) {
        const [x, y] = point(u, v, height);
        g.fillRect(x - dot / 2, y - dot / 2, dot, dot);
      }
    }
    g.restore();
  }
}

/** Pauses map motion while the section is open. Does not change the route or map centre. */
export function showMaking(map) {
  const dialog = document.createElement('dialog');
  dialog.className = 'gps-section';
  dialog.setAttribute('aria-labelledby', 'making-title');
  dialog.innerHTML = `<header><h2 id="making-title">How is this made?</h2><button class="back" autofocus>Back to map</button></header>
    <div class="block"><canvas tabindex="0" aria-label="Layers of a 400 metre square. Drag or use left and right arrows to rotate."></canvas><div class="notice" role="status"></div></div>
    <aside><select aria-label="Area to inspect"></select><div class="sheets" role="group" aria-label="Inspect a layer"></div>
    <div class="split"><button data-gap="0">Together</button><input type="range" min="0" max="100" value="85" aria-label="Layer separation"><button data-gap="100">Split</button></div>
    <p aria-live="polite"></p><small>400 × 400 m · © OpenStreetMap contributors<br>Catastro · Open Data BCN · ICGC (CC BY 4.0)</small></aside>`;
  map.el.append(dialog);
  const canvas = dialog.querySelector('canvas'), notice = dialog.querySelector('.notice'), select = dialog.querySelector('select'), range = dialog.querySelector('input');
  const options = [['Map centre', map.x, map.z], ...places];
  for (const [label] of options) select.add(new Option(label));
  let data, selected = 'all', angle = -.49, request = 0, frame, drag;
  const redraw = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { if (data) draw(canvas, data, angle, range.valueAsNumber / 100, selected); });
  };
  const choose = key => {
    selected = key;
    for (const b of dialog.querySelectorAll('.sheets button')) b.setAttribute('aria-pressed', b.dataset.key === key);
    const example = options[select.selectedIndex][3];
    dialog.querySelector('p').textContent = data ? key === 'all' && example ? `${example} Drag to rotate.` : notes(data)[key] : '';
    redraw();
  };
  for (const [key, text, color] of [['all', 'All layers', '#fff'], ...layers.slice().reverse()]) {
    const button = document.createElement('button');
    button.dataset.key = key; button.textContent = text; button.style.setProperty('--swatch', color);
    button.onclick = () => choose(key === selected ? 'all' : key);
    dialog.querySelector('.sheets').append(button);
  }
  const load = async () => {
    const [, x, z] = options[select.selectedIndex], seq = ++request;
    data = null; canvas.hidden = true; notice.textContent = 'Drawing this block…'; choose('all');
    try {
      const block = await section(map.gps, x, z);
      if (seq !== request) return;
      if (!block) { notice.textContent = 'Outside the playable city. Choose another area.'; return; }
      data = block; canvas.hidden = false; notice.textContent = ''; choose('all');
    } catch (error) {
      if (seq !== request) return;
      notice.textContent = 'This block did not load. Choose another area or reopen the map.';
      console.error('Map section', error);
    }
  };
  select.onchange = load;
  range.oninput = () => choose('all');
  for (const b of dialog.querySelectorAll('[data-gap]')) b.onclick = () => { range.value = b.dataset.gap; choose('all'); };
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); drag = e.clientX; };
  canvas.onpointermove = e => { if (drag == null) return; angle += (e.clientX - drag) * .009; drag = e.clientX; redraw(); };
  canvas.onlostpointercapture = () => { drag = null; };
  dialog.onkeydown = e => {
    e.stopPropagation();
    if (e.code === 'KeyM') dialog.close();
    if (e.target === canvas && ['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); angle += e.key === 'ArrowLeft' ? -.15 : .15; redraw(); }
  };
  const resize = new ResizeObserver(redraw);
  resize.observe(canvas);
  dialog.querySelector('.back').onclick = () => dialog.close();
  dialog.onclose = () => { request++; cancelAnimationFrame(frame); resize.disconnect(); dialog.remove(); map.making = null; map.dirty = true; };
  dialog.showModal(); load();
  return dialog;
}
