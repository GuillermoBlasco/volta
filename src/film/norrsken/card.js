// Stands in for a shot that is not filmed yet: its title on black, for as long as the table says.
import cut from '../../../tools/norrsken.cut.json' with { type: 'json' };
/** The row of a shot in the table. */
export const row = id => cut.shots.find(s => s.id === id);
/** Seconds of a cue from the start of its shot. */
export const cue = (id, name) => row(id).cues[name] * cut.beat;
export const card = (id, file) => { const { beats, title, who } = row(id); return { id, file, beats, set: 'plates', play: { plates: [] }, cam: { f: 0, keys: [{ t: 0, p: [0, 2, 5], look: [0, 2, 0], mm: 35 }] }, words: [{ kind: 'title', t: 0, len: beats * cut.beat, hold: 1, text: title, under: who, y: .5, size: .05 }] }; };
