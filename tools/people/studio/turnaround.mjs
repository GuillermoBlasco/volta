import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { portraitFrame, readRecipe } from './recipe.mjs';

const [file, folder, origin = 'http://127.0.0.1:4784'] = process.argv.slice(2);
if (!folder) throw new Error('Usage: node tools/people/studio/turnaround.mjs RECIPE.json NEW-DIRECTORY [STUDIO-URL]');

async function load(path) {
  const response = await fetch(new URL(path, origin)).catch(() => { throw new Error(`No portrait studio at ${origin}. Start tools/people/studio/serve.mjs.`); });
  if (!response.ok) throw new Error(`The studio returned ${response.status} for ${path.split('?')[0]}. For a game actor, start it with CREATOR_CYCLES=1.`);
  return response;
}

const bases = await (await load('/catalog.json')).json();
const character = JSON.parse(await readFile(file, 'utf8'));
const { base, look } = readRecipe(character.recipe ?? character, bases);
const { poses, turnLimit } = bases[base];
const angles = Object.entries({ Front: 0, Quarter: Math.min(45, turnLimit), Side: 90, Back: 180 }).filter(([, yaw]) => yaw <= turnLimit);

const images = [];
for (const [name, yaw] of angles) {
  const path = base === 'generated'
    ? '/create/render?' + new URLSearchParams({ recipe: JSON.stringify(look), expression: poses[0], strength: 0, yaw, pitch: 0, zoom: 1 })
    : portraitFrame(bases[base], look, 0, 100, yaw);
  images.push([name, Buffer.from(await (await load(path)).arrayBuffer())]);
  console.log(`${name}: ${yaw}°`);
}
await mkdir(folder);
await Promise.all(images.map(([name, data]) => writeFile(join(folder, name + '.png'), data)));
