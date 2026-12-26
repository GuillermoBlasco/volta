/** Names people may ride under. The page, the game and the server all ask the same questions. */
export const LONGEST = 16;
const KINDS = ['Colom', 'Gavina', 'Panot', 'Vermut', 'Croqueta', 'Ensaïmada', 'Bunyol', 'Calçot', 'Barretina', 'Cargol', 'Fanalet', 'Xurro', 'Orxata', 'Trencadís', 'Tramuntana', 'Garbí', 'Llevant', 'Drac', 'Gegant', 'Sardana', 'Pebrot', 'Cigronet', 'Musclo', 'Botifarra', 'Panellet', 'Neula'];
/** Words for shouting at others in Catalan, Spanish and English, each letter moved on by 13 places so that nobody has to read them here. WHOLE: only as a word by itself; WITHIN: anywhere, also spread out or written with numbers. */
const WHOLE = 'nff nefr nahf nany phz phag phagf pbpx pbpxf qvpx qvpxf gvg gvgf fyhg fyhgf fuvg fuvgf fuvggl cvff anmv anmvf snt sntf gjng jnax encr encvfg cbea frk obbof pbba xvxr tbbx puvax genaal cnxv ergneq xxx wvunq vfvf uqc chgn chgb chgnf chgbf phyb cbyyn cbyynf cbyyrf iretn pbab pbal wbqre wbqrgr sbeavpne znevpba znevpn znevpb znevpban mbeen mbeenf thneen sbyyne sbyynzr crar frzra grgnf zreqn pnoeb pnoebaf zbeb zbebf kneartb puneartb kneartbf zbatbyb vzorpvy vqvbgn vqvbgrf gbagb gbagn ergenfnqb cnwreb obyyren geniryb ontnffn onewnhyn rhahpb pbyybaf';
const WITHIN = 'shpx sipx cuhpx avttre avttn snttbg juber jnaxre onfgneq ovgpu ohyyfuvg fuvgurnq nffubyr nefrubyr qvpxurnq zbgures uvgyre fvrturvy tnfpunzore cnrqbcuvy crqbcuvy crqbsvy crqrenfg encrlbh xvyylbh xvyynyy uvwbchgn uvwbqrchgn uvwnqrchgn chgnznqer chgbfzbebf svyyqrchgn svyynqrchgn zvreqn tvyvcbyy pnoeba pbwbarf pbzrcbyynf puhcncbyy puhcnzryn znevpba znycnevg fhoabezny artengn fhqnpn qrftenpvng qrftenpvnq ivbynqbe';
const back = t => t.split(' ').map(w => w.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)));
let whole, within;
const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[013457@$!|]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '|': 'i' })[c]);
/** Is there an insult in it? */
export function rude(text) {
  whole ??= new Set(back(WHOLE)); within ??= back(WITHIN); const words = plain(text).split(/[^a-z]+/), letters = words.join(''), once = w => w.replace(/(.)\1+/g, '$1');
  return /1488/.test(text) || [...words, letters].some(w => whole.has(w) || whole.has(once(w))) || within.some(w => letters.includes(w) || once(letters).includes(once(w)));
}
/** What a name looks like after the rules: letters of any alphabet, numbers, spaces and - . ' only, at most 16. '' if nothing is left. */
export const tidy = text => [...String(text ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'’·-]/gu, '').replace(/\s+/g, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim()].slice(0, LONGEST).join('').trim();
/** A cheerful made-up one, such as "Colom 27". */
export const madeUp = (chance = Math.random) => KINDS[Math.floor(chance() * KINDS.length)] + ' ' + (2 + Math.floor(chance() * 97));
/** The name to ride under: the wish if it may be shown, or a made-up one. */
export const nameFor = (wish, chance) => { const n = tidy(wish); return n && /[\p{L}\p{N}]/u.test(n) && !rude(n) ? n : madeUp(chance); };
