/** Everybody one can be, and the colours to wear. The game, the page's cover and the server read the same lists; over the net a choice travels as its place in the list, so new ones go to the end.
 *  id: who in src/people/head/looks.js, never somebody made for a founder; is: what a screen reader says; cut: 'm' for the broader clothes (tools/hero/wear.mjs); ease: how this face rests while riding, if not as in looks.js; skin: the colour of the hands, if the cheeks, by which they go, are lighter than the rest of the face; coat, helmet, bike: what they wear until somebody chooses otherwise. */
export const PEOPLE = [
  { id: 'rosie', is: 'Short fair hair', cut: '', coat: 0, helmet: 0, bike: 0 },
  { id: 'm12', is: 'Close-cropped hair', cut: 'm', coat: 3, helmet: 0, bike: 0, ease: { browInnerUp: .3, browDownLeft: -.4, browDownRight: -.4, mouthSmileLeft: .3, mouthSmileRight: .25 } },
  { id: 'fp2', is: 'Big curls and earrings', cut: '', skin: 0xbf7f58, coat: 1, helmet: 0, bike: 0 },
  { id: 'roger', is: 'Glasses and a short beard', cut: 'm', coat: 4, helmet: 1, bike: 0 },
  { id: 'sf2', is: 'Black hair, tied', cut: '', coat: 5, helmet: 0, bike: 0 },
  { id: 'sm3', is: 'Dreadlocks', cut: 'm', skin: 0xa66e4a, coat: 0, helmet: 0, bike: 0 },
  { id: 'bf1', is: 'Dark hair, pinned up', cut: '', skin: 0xa86f48, coat: 6, helmet: 0, bike: 0 },
  { id: 'm05', is: 'Grey beard', cut: 'm', coat: 2, helmet: 1, bike: 0 },
  { id: 'f12', is: 'Fringe and ponytail', cut: '', coat: 2, helmet: 0, bike: 0 },
  { id: 'm10', is: 'Black hair, swept up', cut: 'm', coat: 1, helmet: 0, bike: 0 },
  { id: 'f02', is: 'Long ponytail', cut: '', coat: 3, helmet: 4, bike: 0 },
  { id: 'bm6', is: 'Short dark hair', cut: 'm', coat: 5, helmet: 0, bike: 0 },
];
/** [name, colour]. The first coat is Rosie's. */
export const COATS = [['Mustard', 0xd9930f], ['Tomato', 0xb8321f], ['Pine', 0x2f6549], ['Sea', 0x1f6491], ['Bougainvillea', 0xb93a76], ['Chalk', 0xe4dfd2], ['Lilac', 0x8f7fc0], ['Night', 0x24272d]];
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
