// Makes a built copy ready for this host: its headers, and a word in the page that there are rooms here, without which the game never asks for one. node deploy/stamp.mjs <folder>
import fs from 'node:fs'; import path from 'node:path';
export function stamp(folder) { fs.copyFileSync(path.join(import.meta.dirname, 'headers.txt'), path.join(folder, '_headers')); const f = path.join(folder, 'index.html'), h = fs.readFileSync(f, 'utf8'); if (!h.includes('<meta name="rooms">')) fs.writeFileSync(f, h.replace('<head>', '<head><meta name="rooms">')); }
if (process.argv[1] === import.meta.filename) stamp(path.resolve(process.argv[2]));
