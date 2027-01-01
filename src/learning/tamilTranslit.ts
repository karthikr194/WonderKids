/**
 * Tamil → an easy Latin spelling for grown-ups who don't read Tamil, following how Tamil is
 * actually spoken: a stop is hard at the start of a word or when doubled (க்க kk), soft between
 * vowels or after a nasal (ஆடு aadu, பந்து pandhu, பசு pasu, மஞ்சள் manjal).
 */
const VOWELS: Record<string, string> = {
  'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ee', 'உ': 'u', 'ஊ': 'oo', 'எ': 'e', 'ஏ': 'ē', 'ஐ': 'ai', 'ஒ': 'o', 'ஓ': 'ō', 'ஔ': 'au',
};
const SIGNS: Record<string, string> = {
  'ா': 'aa', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo', 'ெ': 'e', 'ே': 'ē', 'ை': 'ai', 'ொ': 'o', 'ோ': 'ō', 'ௌ': 'au',
};
const PULLI = '்';
const CONSONANTS: Record<string, string> = {
  'ங': 'ng', 'ஞ': 'nj', 'ண': 'n', 'ந': 'n', 'ம': 'm', 'ய': 'y', 'ர': 'r', 'ல': 'l', 'வ': 'v', 'ழ': 'zh', 'ள': 'l', 'ன': 'n',
  'ஜ': 'j', 'ஷ': 'sh', 'ஸ': 's', 'ஹ': 'h',
};
/** Stops: [word start, soft (between vowels), after a nasal, doubled]. */
const STOPS: Record<string, [string, string, string, string]> = {
  'க': ['k', 'g', 'g', 'k'], 'ச': ['s', 's', 'j', 'ch'], 'ட': ['t', 'd', 'd', 't'],
  'த': ['th', 'dh', 'dh', 'th'], 'ப': ['p', 'b', 'b', 'p'], 'ற': ['r', 'r', 'dr', 'tr'],
};
const NASALS = new Set(['ங', 'ஞ', 'ண', 'ந', 'ம', 'ன']);

interface Unit { base: string; vowel: string | null; consonant: boolean }

function units(word: string): Unit[] {
  const out: Unit[] = [];
  const chars = Array.from(word.normalize('NFC'));
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (VOWELS[c]) { out.push({ base: c, vowel: VOWELS[c], consonant: false }); continue; }
    if (STOPS[c] || CONSONANTS[c]) {
      const next = chars[i + 1];
      if (next === PULLI) { out.push({ base: c, vowel: null, consonant: true }); i++; }
      else if (next && SIGNS[next]) { out.push({ base: c, vowel: SIGNS[next], consonant: true }); i++; }
      else out.push({ base: c, vowel: 'a', consonant: true });
      continue;
    }
    if (c === 'ஃ') { out.push({ base: c, vowel: null, consonant: true }); continue; }
    if (c >= '௦' && c <= '௯') { out.push({ base: c, vowel: String(c.charCodeAt(0) - 0xbe6), consonant: false }); continue; }
    out.push({ base: c, vowel: c, consonant: false });
  }
  return out;
}

function word(w: string): string {
  if (w === 'ஸ்ரீ') return 'shree';
  const us = units(w);
  return us.map((u, i) => {
    if (!u.consonant) return u.vowel;
    if (u.base === 'ஃ') return 'h';
    // ங் and ஞ் before a stop are just "n": சிங்கம் singam, மஞ்சள் manjal
    if (u.vowel === null && (u.base === 'ங' || u.base === 'ஞ') && STOPS[us[i + 1]?.base]) return 'n';
    const prev = us[i - 1];
    let sound = CONSONANTS[u.base];
    const stop = STOPS[u.base];
    if (stop) {
      if (!prev || !/\p{L}/u.test(prev.base)) sound = stop[0];
      else if (prev.consonant && prev.vowel === null && prev.base === u.base) sound = stop[3];
      else if (prev.consonant && prev.vowel === null && NASALS.has(prev.base)) sound = stop[2];
      else if (prev.vowel !== null) sound = stop[1];
      else sound = stop[3];
      // The first half of a doubled stop: க்க kk, த்த tth, ப்ப pp; ச்ச is just "ch", ற்ற "tr".
      if (us[i + 1]?.base === u.base && u.vowel === null) return u.base === 'ச' || u.base === 'ற' ? '' : stop[3][0];
    }
    return sound + (u.vowel ?? '');
  }).join('');
}

/** "ஆடு" → "aadu"; keeps spaces and punctuation. */
export function tamilToLatin(text: string): string {
  return text.split(/(\s+|[.,!?·–-]+)/).map(part => (/[஀-௿]/.test(part) ? word(part) : part)).join('');
}
