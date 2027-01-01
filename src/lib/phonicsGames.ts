/** The questions of the phonics games, without any drawing or sound, so they can be tested. */
import { pick, sample, shuffle } from './random';
import { stepInLevel, windowed } from './phases';
import { CVC_WORDS, LETTER_SOUNDS, PHONEME_BY_GRAPHEME, TEAM_WORDS, splitUnits, type BlendWord } from '../data/phonics';
import { FAMILY_WORDS, MAGIC_E, SILLY_WORDS, WORD_FAMILIES } from '../data/wordFamilies';

export const VOWELS = ['a', 'e', 'i', 'o', 'u'];

/** Every word that can be sounded out, once each, fewest sounds first. */
export const SOUND_WORDS: BlendWord[] = [...new Map([...CVC_WORDS, ...FAMILY_WORDS, ...TEAM_WORDS].map(w => [w.word, w])).values()]
  .sort((a, b) => a.units.length - b.units.length || a.word.length - b.word.length);

export const sameSounds = (a: string, b: string) => PHONEME_BY_GRAPHEME[a]?.ipa === PHONEME_BY_GRAPHEME[b]?.ipa;

export interface PictureWord { word: string; emoji: string }

/** The word shares its ending with the target; the others do not. */
export function rhymeRound(phase: number) {
  const families = windowed(WORD_FAMILIES, phase, 15, 14);
  const [home, ...away] = shuffle(families);
  const [target, ...mates] = shuffle(home.words);
  const odd = phase > 10; // the tricky part asks for the one that does NOT rhyme
  const others = away.map(f => pick(f.words)).filter(w => w.emoji !== target.emoji);
  const options: PictureWord[] = odd ? [others[0], ...mates.slice(0, 2)] : [mates[0], ...others.slice(0, phase > 5 ? 3 : 2)];
  return { target: target as PictureWord, odd, answer: options[0].word, options: shuffle(options), ending: home.rime };
}

export interface Swap { from: BlendWord; to: BlendWord; at: number }

/** All pairs of words that differ in exactly one sound, by the place of that sound. */
const SWAPS: Swap[][] = (() => {
  const words = SOUND_WORDS.filter(w => w.units.length === 3 || w.units.length === 4);
  const byPlace: Swap[][] = [[], [], []];
  for (const from of words) for (const to of words) {
    if (from.word === to.word || from.units.length !== to.units.length) continue;
    const changed = from.units.flatMap((u, i) => (u === to.units[i] ? [] : [i]));
    if (changed.length !== 1 || sameSounds(from.units[changed[0]], to.units[changed[0]])) continue;
    const at = changed[0];
    byPlace[at === 0 ? 0 : at === from.units.length - 1 ? 1 : 2].push({ from, to, at });
  }
  return byPlace;
})();

/** Swap the first sound (easy), the last (medium) or one in the middle (tricky). */
export function swapRound(phase: number) {
  const place = Math.min(2, Math.floor((phase - 1) / 5));
  const swap = pick(windowed(SWAPS[place], stepInLevel(phase), 5, 24));
  const near = SOUND_WORDS.filter(w => w.word !== swap.to.word && w.word !== swap.from.word && w.units.length === swap.to.units.length
    && w.units.some((u, i) => u === swap.to.units[i]));
  return { ...swap, options: shuffle([swap.to, ...sample(near, 2)]) };
}

export function countRound(phase: number) {
  const word = pick(windowed(SOUND_WORDS.filter(w => !w.units.includes('x')), phase, 15, 24));
  return { word, count: word.units.length };
}

export function vowelRound(phase: number) {
  const words = SOUND_WORDS.filter(w => w.units.filter(u => VOWELS.includes(u)).length === 1 && !VOWELS.includes(w.units[0]));
  // Vowels that are easy to tell apart first, then the tricky neighbours a / e / i and o / u.
  const sets = [['a', 'o', 'i'], ['a', 'i', 'u'], ['e', 'o', 'u'], ['a', 'e', 'i'], VOWELS];
  const vowels = sets[stepInLevel(phase) - 1];
  const pool = words.filter(w => vowels.some(v => w.units.includes(v)) && (phase <= 5 ? w.units.length === 3 : phase <= 10 ? w.units.length >= 3 : w.units.length >= 4));
  const want = pick(vowels);
  const word = pick(pool.filter(w => w.units.includes(want)));
  return { word, answer: want, vowels };
}

export function magicRound(phase: number) {
  const pair = pick(windowed(MAGIC_E, phase, 15, 8));
  return { pair, ask: phase <= 5 ? 'add' as const : phase <= 10 ? 'hear' as const : pick(['hear', 'picture'] as const) };
}

const REAL = SOUND_WORDS.filter(w => w.units.every(u => PHONEME_BY_GRAPHEME[u]));
export function sillyRound(phase: number) {
  const silly = Math.random() < 0.5;
  const units = silly ? pick(windowed(SILLY_WORDS, phase, 15, 10)) : pick(windowed(REAL, phase, 15, 24)).units;
  return { units, word: units.join(''), silly };
}

/** Words whose picture has one obvious name. (A picture of a hole is no good for "pit": a child would say "hole".) */
const CLEAR = new Set(`cat hat bat rat can van pan fan map cap pin bin bag flag jam chip ship pig wig pot box fox dog log frog net jet hen pen
  bed sled bell shell bug mug hug jug plug slug sun bun nut hut tub hill grill sack brick sock rock lock clock duck truck chick ring king wing swing
  sink drink fish dish nest vest ball wall jeep sheep rain train brain boat goat coat cake lake snake six ten bus egg moon spoon star car fork corn
  tree bee feet tooth boot book cloud house mouse chair shark bath tail snail soap toast road queen leaf seal peach coin boy toy crown cow owl
  bird girl shirt nurse surf paw claw straw hair ear light night green three teeth park barn horn storm`.split(/\s+/));

/** q (kw) and x (ks) have other sounds inside them, so they would be unfair wrong answers. */
const hides = (unit: string, sound: string) => (unit === 'q' || unit === 'qu' ? ['k', 'c', 'ck', 'w'] : unit === 'x' ? ['k', 'c', 'ck', 's', 'ss'] : []).includes(sound);

/** Which sound to hunt for, and nine pictures of which three have it at the start, the end or inside. */
export function huntRound(phase: number) {
  const place = phase <= 6 ? 'start' as const : phase <= 11 ? 'end' as const : 'in' as const;
  const known = new Set(SOUND_WORDS.map(w => w.word));
  const letterWords = LETTER_SOUNDS.filter(l => l.id !== 'x').flatMap(l => l.words)
    .filter(w => !known.has(w.word)).map(w => ({ ...w, units: splitUnits(w.word) }));
  // Letter words are split letter by letter, which is only right for the first sound.
  const all = [...(place === 'start' ? letterWords : []), ...SOUND_WORDS.filter(w => CLEAR.has(w.word))];
  const pool = [...new Map(all.map(w => [w.emoji, w])).values()].filter(w => w.units.every(u => PHONEME_BY_GRAPHEME[u]));
  const soundAt = (w: BlendWord) => (place === 'start' ? [w.units[0]] : place === 'end' ? [w.units[w.units.length - 1]] : w.units.slice(1, -1));
  const sounds = place === 'in' ? ['a', 'i', 'o', 'e', 'u', 'ee', 'ai', 'oa', 'oo']
    : [...new Set(pool.flatMap(soundAt))].filter(u => !VOWELS.includes(u) || place === 'start');
  const has = (w: BlendWord, sound: string) => soundAt(w).some(u => sameSounds(u, sound));
  const ready = sounds.filter(s => pool.filter(w => has(w, s)).length >= 3);
  const sound = pick(ready);
  const right = sample(pool.filter(w => has(w, sound)), 3);
  const wrong = sample(pool.filter(w => !w.units.some(u => sameSounds(u, sound) || hides(u, sound))), 6);
  return { sound, place, items: shuffle([...right, ...wrong]).map(w => ({ word: w.word, emoji: w.emoji, hit: right.includes(w) })) };
}
