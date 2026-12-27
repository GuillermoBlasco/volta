import { row, cue } from './card.js';
/** The one switch for the day the two people of Remotely agree to be seen: true shows the heads of the private build (their names stand in the table of the cut). Their files never leave this computer. */
const REAL = false;
const CAST = { rosie: 'rosie', ...(REAL ? { lluc: 'm06r', iu: 'sm4r' } : { lluc: 'marc', iu: 'bm5b' }) };

const me = row('interview'), at = name => cue('interview', name), END = me.beats * .6, [ORDER, WHO, NIGHT, IN, HERE] = me.lines.map(l => l.at), [LAY, TAP, LIST, PICK, HIRED, MUG] = ['ticket', 'tap', 'list', 'pick', 'hired', 'mug'].map(at);
/** Where the picture changes: seconds, laid on the thirtieths on which the camera cuts, so that words leave with their picture. */
const [SLIP, WAIT, ROSIE, NOBODY, BUG, IU, SLIDE, DOZEN, CALL, PUNCH] = [1.27, 1.80, PICK + .1, 7.93, 9.47, 11.37, HERE, 13.93, 14.83, 15.20].map(t => Math.round(t * 30) / 30);
/** The recordings, phrase by phrase as they are spoken: [from, to, words], seconds from the start of each line. */
const PHRASES = {
  n1: [[0, 1.14, 'One dozen croissants', [.22, .48]], [1.67, 3.14, 'Our test kitchen got a ticket for', [.15, .37, .67, .85, .97, 1.19]], [3.14, 4.55, 'one hundred and forty four', [.20, .58, .77, 1.14]]],
  n2: [[0, 1.6, 'So who got the croissants', [.28, .66, .84, .96]]],
  n3: [[0, .68, 'The night shift', [.12, .36]], [1.36, 2.92, 'They’ve asked us to leave the bug in', [.22, .46, .64, .78, .96, 1.1, 1.32]]],
  n4: [[0, .52, 'You’re in', [.26]]],
  n5: [[0, .62, 'Here’s your mug', [.22, .34]], [.96, 2.46, 'I ordered a dozen for the team', [.18, .48, .64, .9, 1.1, 1.24]], [2.94, 4.62, 'If we get one hundred and forty four', [.18, .3, .48, .64, .96, 1.07, 1.42]], [4.82, 5.5, 'you’re on call', [.22, .34]]],
};
const key = (t, p, look, mm, focus) => ({ t, p, look, mm, focus });
const said = (who, t, to, text, more) => ({ kind: 'line', who, t, len: to - t, text, ...more });

export default {
  id: 'interview', file: '12_interview', beats: me.beats, set: 'remotely', time: [[0, 'dawn']], ev: .8, halation: .35,
  look: { con: 1.5, sat: 1.07, cool: .2, warm: .22, bloom: .06, key: .42 },
  play: {
    cast: CAST, lines: me.lines.map(l => ({ ...l, phrases: PHRASES[l.id] })), env: .5, bright: 1.6,
    ticket: { from: [.24, 0, -.28], to: [.055, 0, -.150], lay: LAY, rest: .86 }, tap: TAP, tap2: at('tap2'), mug: { stand: [.45, 0, -.33], from: [.28, 0, -.43], to: [.185, 0, .22], push: MUG, free: MUG + .44, stop: at('stop'), take: CALL, held: [-.05, 1.05, .68], low: HERE + 4.85, sink: .018 },
    people: {
      lluc: { voice: 'Lluc', energy: 1.15,
        look: [[0, 'ticket'], [TAP - .35, 'ticket'], [WAIT - .2, 'rosie'], [NIGHT + 1.02, 'iu'], [NIGHT + 1.75, 'rosie'], [MUG - .2, 'mug'], [MUG + .75, 'rosie']],
        mood: [[-1, 'listening', .7], [WAIT, 'didYouSee', .35], [ROSIE + 1.2, 'noComment', .35, .4], [NIGHT + .1, 'listening', .35], [NIGHT + 1.0, 'heldSmile', .40, .5], [BUG + 1.6, 'noComment', .5, .3], [MUG, 'politeSmile', .6], [HERE + .9, 'listening', .5, .3], [HERE + 1.75, 'heldSmile', .75, .45]],
        do: [[-1, 'overTheTable', 1.25], [SLIP - .18, 'overTheTable', 1.8, .2], [WAIT - .12, 'attentive', 1, .8], [NIGHT + .55, 'smallNod', .5], [NIGHT + 2.6, 'shrug', .35], [MUG - 1, 'overTheTable', 1.45, .2], [MUG + .5, 'attentive', 1, .8]],
        arms: [[-9, 'desk', 'L'], [-9, 'lay', 'R'], [SLIP - .3, 'tap', 'R', { seconds: .25 }], [WAIT, 'foldLow', 'L', { seconds: .8 }], [WAIT - .05, 'foldHigh', 'R', { seconds: .7 }], [MUG - 1, 'desk', 'L', { seconds: .1 }], [MUG - 1, 'cup', 'R', { seconds: .1 }], [MUG + .75, 'foldHigh', 'R'], [MUG + .70, 'foldLow', 'L']],
        blink: [.92, 2.47, WAIT + .35, NIGHT - .28, BUG + 1.15, MUG + .45, HERE + 2.40] },
      iu: { voice: 'Iu', energy: 1.1,
        look: [[0, 'rosie'], [.5, 'ticket'], [WAIT + .1, 'rosie'], [NIGHT + 1.30, 'lluc'], [NIGHT + 2.35, 'rosie'], [MUG + .1, 'mug'], [MUG + 1.5, 'rosie']],
        mood: [[-1, 'listening', .5], [WHO + .9, 'oneBrow', .35, .4], [NIGHT + 1.5, 'noComment', .5, .4], [IN - .3, 'heldSmile', .35, .4], [IN + .45, 'politeSmile', .7, .5]],
        do: [[-1, 'upright'], [WAIT, 'attentive', .8], [NIGHT + 1.6, 'upright'], [IN - .10, 'smallNod', .9], [IN + .3, 'attentive']], arms: [[-9, ['tableCalm', 'folded'], 'both', { from: 2 }]],
        blink: [1.1, 3.4, WAIT + .8, NIGHT - .6, BUG + .25, IN + .75] },
      rosie: { voice: 'you', energy: 1.05, lids: 1,
        look: [[0, 'ticket'], [WAIT, 'lluc'], [WHO - .45, 'lluc'], [NIGHT + .5, 'lluc'], [IN - .1, 'iu'], [MUG, 'mug'], [CALL - .2, 'lluc'], [HERE + 3.98, 'ticket'], [HERE + 4.42, 'lluc'], [HERE + 4.92, 'mug']],
        mood: [[-1, 'listening', .4], [WHO - .5, 'thinking', .28, .3], [WHO + .1, 'listening', .15, .3], [WHO + 1.5, 'didYouSee', .3, .4], [IN + .4, 'smile', .5], [CALL - 1, 'smile', .85, .5], [HERE + 3.80, { smile: .45, didYouSee: .6 }, 1, .45], [HERE + 4.45, { politeSmile: .35, worry: .40 }, 1, .35], [HERE + 4.95, { noComment: .65, worry: .50 }, 1, .25]],
        do: [[-1, 'upright'], [WHO - .4, 'attentive', 1.1], [WHO + .2, 'chinUp', .3], [CALL - 1, 'upright'], [HERE + 4.40, 'headTilt', .5, .5]], arms: [[-9, 'lap'], [CALL - 1, 'warm', 'both', { seconds: .1 }]],
        blink: [.45, SLIP + .3, WHO - .65, WHO + 1.52, NIGHT + 1.2, IU, SLIDE + .8, CALL + .5] },
    },
  },
  words: [
    said('Lluc', ORDER, ORDER + 1.25, 'One dozen croissants.'), said('Lluc', ORDER + 1.67, LIST, 'Our test kitchen got a ticket for 144.'), said('Lluc', LIST, ROSIE, 'Our test kitchen got a ticket for 144.', { aside: 1 }),
    { kind: 'choice', t: LIST, pick: PICK - LIST, len: ROSIE - LIST, hold: 1, live: 9, steps: [at('move') - LIST, at('move2') - LIST], list: [['What did Lucía get besides a raise?', 'honest'], ['Which part would you build without AI?', 'bold'], ['So who got the croissants?', 'funny']] },
    said('You', WHO, WHO + 1.75, 'So who got the croissants?'), said('Lluc', NIGHT, NIGHT + 1.0, 'The night shift.'), said('Lluc', NIGHT + 1.36, NIGHT + 3.0, 'They’ve asked us to leave the bug in.'),
    said('Iu', IN, IN + .56, 'You’re in.'), { kind: 'mission', t: HIRED, len: SLIDE - HIRED, hold: 1, live: 9, y: .72, text: 'Mission passed', under: 'Respect +75' },
    said('Lluc', HERE, HERE + .95, 'Here’s your mug.'), said('Lluc', HERE + .96, HERE + 2.52, 'I ordered a dozen for the team.'), said('Lluc', HERE + 2.94, HERE + 4.68, 'If we get 144,'), said('Lluc', HERE + 4.78, END, 'you’re on call.', { hold: 1 }),
  ],
  cam: { f: 3.2, fine: 3, hand: .10, close: .05, without: ['rosie'], lit: { face: 'lluc' }, keys: [key(0, [.30, 1.33, 1.03], [.55, 1.19, -.80], 59), key(SLIP, [.31, 1.33, .95], [.55, 1.20, -.80], 64)] },
  cuts: [
    { t: SLIP, cam: { f: 4, fine: 2, close: .05, hand: .06, without: ['rosie'], lit: { key: .8, sun: .6 }, keys: [key(0, [-.04, .975, .26], [.055, .755, -.128], 55), key(1.5, [-.03, .965, .23], [.055, .755, -.128], 55)] } },
    { t: WAIT, cam: { f: 2.8, fine: 3, close: .05, hand: .10, without: ['rosie'], lit: { face: 'lluc' }, keys: [key(0, [.30, 1.33, 1.03], [.57, 1.285, -.80], 72), key(LIST - WAIT, [.31, 1.33, .95], [.57, 1.285, -.80], 72)] } },
    { t: LIST, cam: { f: 3.2, close: .05, hand: .10, without: ['rosie'], keys: [key(0, [.56, 1.40, 2.00], [.53, 1.12, -.82], 42), key(1.5, [.56, 1.40, 1.90], [.53, 1.12, -.82], 43)] } },
    { t: ROSIE, cam: { f: 2.4, fine: 3, close: .05, hand: .10, without: ['lluc', 'iu'], lit: { face: 'rosie' }, keys: [key(0, [.80, 1.27, -.68], [0, 1.195, .935], 72), key(1.9, [.77, 1.27, -.60], [0, 1.195, .935], 72)] } },
    { t: NOBODY, cam: { f: 2.4, fine: 3, close: .05, hand: .10, without: ['rosie'], lit: { face: 'lluc' }, keys: [key(0, [.33, 1.33, .72], [.575, 1.30, -.80], 80), key(1.6, [.34, 1.33, .64], [.575, 1.30, -.80], 80)] } },
    { t: BUG, cam: { f: 2.8, fine: 3, close: .05, hand: .10, without: ['rosie'], lit: { face: 'lluc' }, keys: [key(0, [.08, 1.35, 1.34], [.56, 1.25, -.82], 72), key(1.9, [.10, 1.35, 1.25], [.56, 1.25, -.82], 74)] } },
    { t: IU, cam: { f: 2.4, fine: 3, close: .05, hand: .10, without: ['rosie'], lit: { face: 'iu' }, keys: [key(0, [.18, 1.34, .80], [-.52, 1.225, -.825], 60), key(1.35, [.16, 1.34, .72], [-.52, 1.225, -.825], 60)] } },
    { t: SLIDE, cam: { f: 6, fine: 3, close: .03, hand: .08, without: ['rosie'], lit: { face: 'lluc' }, keys: [key(0, [-.16, 1.26, 1.31], [.48, 1.10, -.68], 44), key(1.6, [-.11, 1.26, 1.23], [.49, 1.10, -.68], 43)] } },
    { t: DOZEN, cam: { f: 2.8, fine: 3, close: .05, hand: .10, lit: { face: 'lluc' }, keys: [key(0, [.24, 1.42, 1.80], [.58, 1.255, -.80], 80, 2.62), key(1.6, [.24, 1.42, 1.72], [.58, 1.255, -.80], 80, 2.54)] } },
    { t: CALL, cam: { f: 2.4, fine: 3, close: .05, hand: .10, without: ['lluc', 'iu'], lit: { face: 'rosie' }, keys: [key(0, [.72, 1.27, -.64], [.02, 1.165, .90], 64), key(2.4, [.64, 1.27, -.46], [.015, 1.172, .90], 64)] } },
    { t: PUNCH, cam: { f: 2.8, fine: 3, close: .05, hand: .10, without: ['rosie'], lit: { face: 'lluc' }, keys: [key(0, [.30, 1.33, 1.03], [.57, 1.285, -.80], 71), key(END - PUNCH, [.32, 1.33, .88], [.57, 1.285, -.80], 76)] } },
  ],
};
