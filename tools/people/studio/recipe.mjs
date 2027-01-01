import { readCharacter } from './create/character.mjs';
import { minimum } from './create/identity.mjs';

export function originalLook({ initialStyle, sculpts, details }) {
  return { style: initialStyle, beard: 0, color: 0, wet: 0, ...Object.fromEntries([...sculpts, ...details].map(key => [key, 0])) };
}

export function portraitFrame(base, look = {}, pose = 0, strength = 100, yaw = 0, pitch = 0) {
  const { style = base.initialStyle, wet = 0, color = 0, beard = 0 } = look;
  const shape = [...base.sculpts, ...base.details].map(key => look[key] ?? 0);
  const frame = `${base.prefix}frame/${style}_${wet}_${pose}_${strength}_${yaw}_${pitch}?v=${base.version}&color=${color}&beard=${beard}`;
  return shape.some(Boolean) ? frame + '&shape=' + shape.join(',') : frame;
}

/** A version 1 file without a base is a standalone generator recipe. Never accept a file path or Blender code. */
export function readRecipe(data, bases) {
  if (data?.version !== 1) throw new Error('Choose a character recipe from this studio.');
  const base = data.base ?? 'generated';
  if (typeof base !== 'string' || !Object.hasOwn(bases, base)) throw new Error('This base head is not installed.');
  if (base === 'generated') return { version: 1, base, look: readCharacter(JSON.stringify(data.look ?? data)) };
  const { styles, beards, pigments, sculpts, details } = bases[base];
  const look = {};
  function read(key, min, max) {
    const value = data.look?.[key];
    if (!Number.isInteger(value) || value < min || value > max) throw new Error(`Invalid ${key} in recipe.`);
    look[key] = value;
  }
  read('style', 0, styles.length - 1);
  read('beard', 0, beards.length - 1);
  read('color', 0, pigments.length - 1);
  read('wet', 0, 1);
  for (const [i, key] of [...sculpts, ...details].entries()) {
    if (i >= 8 && !Object.hasOwn(data.look, key)) look[key] = 0;
    else read(key, minimum(key), 100);
  }
  if (sculpts.length === 8 && Object.keys(data.look).some(key => !(key in look) && data.look[key] !== 0)) {
    throw new Error('Install GNM Head 4.0 to open this portrait.');
  }
  return { version: 1, base, look };
}
