/** Everybody one can be, and the colours to wear. The game, the page's cover and the server read the same lists; over the net a choice travels as its place in the list, so new ones go to the end.
 *  id: who in src/people/head/looks.js, never somebody made for a founder; is: what a screen reader says; cut: 'm' for the broader clothes (tools/hero/wear.mjs); ease: how this face rests while riding, if not as in looks.js; skin: the colour of the hands, if the cheeks, by which they go, are lighter than the rest of the face; top, bottom, shoes: [style, place of the colour]; helmet and bike places in their lists: what they wear until somebody chooses otherwise. */
export const PEOPLE = [
  { id: 'rosie', is: 'Short fair hair', cut: '', top: ['jacket', 0], bottom: ['jeans', 0], shoes: ['trainers', 0], helmet: 0, bike: 0 },
  { id: 'm12', is: 'Close-cropped hair', cut: 'm', top: ['jumper', 3], bottom: ['chinos', 3], shoes: ['boots', 6], helmet: 0, bike: 0, ease: { browInnerUp: .3, browDownLeft: -.4, browDownRight: -.4, mouthSmileLeft: .3, mouthSmileRight: .25 } },
  { id: 'fp2', is: 'Big curls and earrings', cut: '', skin: 0xbf7f58, top: ['tee', 1], bottom: ['jeans', 1], shoes: ['hightops', 1], helmet: 0, bike: 0 },
  { id: 'roger', is: 'Glasses and a short beard', cut: 'm', top: ['jacket', 4], bottom: ['jeans', 2], shoes: ['trainers', 0], helmet: 1, bike: 0 },
  { id: 'sf2', is: 'Black hair, tied', cut: '', top: ['stripes', 3], bottom: ['chinos', 4], shoes: ['trainers', 0], helmet: 0, bike: 0 },
  { id: 'sm3', is: 'Dreadlocks', cut: 'm', skin: 0xa66e4a, top: ['tee', 0], bottom: ['shorts', 4], shoes: ['hightops', 2], helmet: 0, bike: 0 },
  { id: 'bf1', is: 'Dark hair, pinned up', cut: '', skin: 0xa86f48, top: ['jumper', 6], bottom: ['jeans', 1], shoes: ['trainers', 7], helmet: 0, bike: 0 },
  { id: 'm05', is: 'Grey beard', cut: 'm', top: ['jacket', 2], bottom: ['chinos', 6], shoes: ['boots', 1], helmet: 1, bike: 0 },
  { id: 'f12', is: 'Fringe and ponytail', cut: '', top: ['stripes', 1], bottom: ['jeans', 2], shoes: ['boots', 1], helmet: 0, bike: 0 },
  { id: 'm10', is: 'Black hair, swept up', cut: 'm', top: ['stripes', 7], bottom: ['shorts', 0], shoes: ['trainers', 3], helmet: 0, bike: 0 },
  { id: 'f02', is: 'Long ponytail', cut: '', top: ['jacket', 3], bottom: ['chinos', 3], shoes: ['hightops', 0], helmet: 4, bike: 0 },
  { id: 'bm6', is: 'Short dark hair', cut: 'm', top: ['tee', 5], bottom: ['jeans', 0], shoes: ['trainers', 1], helmet: 0, bike: 0 },
];
/** What there is to wear: [name, what it is called]. The names are those of the files in public/data/wear. */
export const TOPS = [['jacket', 'Jacket'], ['jumper', 'Jumper'], ['stripes', 'Striped jumper'], ['tee', 'T-shirt']];
export const BOTTOMS = [['jeans', 'Jeans'], ['chinos', 'Chinos'], ['shorts', 'Shorts']];
export const SHOES = [['trainers', 'Trainers'], ['hightops', 'High-tops'], ['boots', 'Boots']];
/** The colours of each: [name, colour]. The first are Rosie's. */
export const TOP_COLOURS = [['Mustard', 0xd9930f], ['Tomato', 0xb8321f], ['Pine', 0x2f6549], ['Sea', 0x1f6491], ['Bougainvillea', 0xb93a76], ['Chalk', 0xe4dfd2], ['Lilac', 0x8f7fc0], ['Night', 0x24272d]];
export const BOTTOM_COLOURS = [['Indigo', 0x36486b], ['Sky', 0x7f9bb8], ['Night', 0x26292f], ['Sand', 0xb8a17b], ['Olive', 0x5d6345], ['Rust', 0x8f4a32], ['Stone', 0x8c8a84], ['Chalk', 0xd9d3c5]];
export const SHOE_COLOURS = [['Chalk', 0xe4e0d6], ['Night', 0x25272c], ['Tomato', 0xb8321f], ['Sea', 0x1f5f8c], ['Pine', 0x2f5f48], ['Mustard', 0xd0951c], ['Tan', 0x9a683c], ['Lilac', 0x8f7fc0]];
/** The three things to wear, for whoever goes through them: key, name of the page, styles, colours. */
export const CLOTHES = [['top', 'Top', TOPS, TOP_COLOURS], ['bottom', 'Bottoms', BOTTOMS, BOTTOM_COLOURS], ['shoes', 'Shoes', SHOES, SHOE_COLOURS]];
/** Is this a thing to wear? pair: [style, place of the colour]; key as in CLOTHES. */
export const wearable = (key, pair) => { const c = CLOTHES.find(q => q[0] === key); return Array.isArray(pair) && c[2].some(q => q[0] === pair[0]) && Number.isInteger(pair[1]) && pair[1] >= 0 && pair[1] < c[3].length; };
/** The first is none at all. */
export const HELMETS = [['No helmet', null], ['Chalk', 0xe9e5da], ['Night', 0x25282d], ['Tomato', 0xc23a22], ['Sea', 0x2a6f9b], ['Sun', 0xe9b021], ['Mint', 0x8fc7ae]];
/** Paints anybody may ride from the first day. body: null leaves the hire bike as it is; id as in LIVERIES of src/jobs.js, which adds those that are won. */
export const BIKES = [
  { id: 'blue', name: 'White and red', body: null, trim: null },
  { id: 'sea', name: 'Sea', body: 0x1d5f8c, trim: 0xe8e2d2 },
  { id: 'sun', name: 'Sun', body: 0xe0a51c, trim: 0x1d2024 },
  { id: 'mint', name: 'Mint', body: 0x7fb9a0, trim: 0xf0ead9 },
  { id: 'lilac', name: 'Lilac', body: 0x8a78bd, trim: 0xf0ead9 },
  { id: 'night', name: 'Night', body: 0x1e2126, trim: 0xc9ccd0 },
];
export const personOf = id => PEOPLE.find(p => p.id === id) || PEOPLE[0];
