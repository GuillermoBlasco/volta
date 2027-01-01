import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { readRecipe } from './recipe.mjs';

const run = promisify(execFile);
const cli = process.env.TAILSCALE || (process.platform === 'darwin' ? '/Applications/Tailscale.app/Contents/MacOS/Tailscale' : 'tailscale');

async function owner(ip) {
  const { stdout } = await run(cli, ['whois', '--json', ip], { timeout: 5000 });
  const { Node } = JSON.parse(stdout);
  return !Node.Tags?.length && Node.User;
}

async function authorized(req) {
  const { remoteAddress, localAddress, localPort } = req.socket;
  const local = localAddress === '127.0.0.1';
  const host = req.headers.host;
  if (host !== `${localAddress}:${localPort}` && !(local && host === `localhost:${localPort}`)) return false;
  if (req.method === 'POST' && req.headers.origin !== `http://${host}`) return false;
  if (local) return remoteAddress === localAddress;
  if (!/^100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(localAddress)) return false;
  try {
    const [mac, device] = await Promise.all([owner(localAddress), owner(remoteAddress)]);
    return Boolean(mac && mac === device);
  } catch { return false; }
}

/** A single studio process owns the directory. Only a matching revision can replace a named character. */
export function library(directory, bases) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const characters = new Map();
  for (const file of readdirSync(directory)) {
    if (!/^[\da-f-]{36}\.json$/.test(file)) continue;
    try {
      const { name, revision, recipe } = JSON.parse(readFileSync(resolve(directory, file), 'utf8'));
      const id = file.slice(0, -5);
      characters.set(id, { id, name, revision, recipe: readRecipe(recipe, bases) });
    } catch { console.warn(`Skipped ${file}: check the recipe and installed bases.`); }
  }
  return async (req, res) => {
    if (!['GET', 'POST'].includes(req.method)) return res.writeHead(405).end();
    if (!await authorized(req)) return res.writeHead(403).end('Use the Mac or a Tailscale device signed in to the same account.');
    const json = data => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
    if (req.method === 'GET') return json([...characters.values()]);
    if (req.headers['content-type'] !== 'application/json') return res.writeHead(415).end('Send a JSON recipe.');
    if (!(Number(req.headers['content-length']) <= 16384)) return res.writeHead(413).end('Choose a smaller recipe.');
    let input, recipe;
    try {
      let text = '';
      req.setEncoding('utf8');
      for await (const chunk of req) text += chunk;
      input = JSON.parse(text);
      recipe = readRecipe(input.recipe, bases);
    } catch { return res.writeHead(400).end('Invalid character recipe.'); }
    const name = typeof input.name === 'string' && input.name.trim().normalize('NFC');
    if (!name || name.length > 64 || /[\x00-\x1f]/.test(name)) return res.writeHead(400).end('Use a name with 1 to 64 characters.');
    const saved = characters.get(input.id);
    if (input.id != null && (!saved || saved.revision !== input.revision || saved.recipe.base !== recipe.base)) {
      return res.writeHead(409).end('This character changed on another device. Save as a new name or reload.');
    }
    if ([...characters.values()].some(entry => entry !== saved && entry.name.toLowerCase() === name.toLowerCase())) {
      return res.writeHead(409).end('That name is in use. Choose another.');
    }
    const id = saved?.id ?? randomUUID();
    const record = { id, name, revision: randomUUID(), recipe };
    const temp = resolve(directory, record.revision + '.tmp');
    try {
      writeFileSync(temp, JSON.stringify(record, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
      renameSync(temp, resolve(directory, id + '.json'));
    } catch { return res.writeHead(500).end('Cannot save. Check the Mac library permissions and free space.'); }
    characters.set(id, record);
    return json(record);
  };
}
