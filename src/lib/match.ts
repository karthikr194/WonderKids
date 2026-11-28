/**
 * Decide whether what the speech recogniser heard matches what the child was asked to say.
 * Pure functions – no browser APIs – so they are unit-tested.
 *
 * Children's speech is recognised less reliably than adults', so matching is forgiving:
 * any of the recogniser's alternatives may match, small spelling slips in longer words are
 * accepted, and letters/numbers can be said as names ("bee") or digits ("7").
 */

export type SpeakKind = 'word' | 'letter' | 'number' | 'sentence';

export interface SpeakTarget {
  text: string;
  kind: SpeakKind;
}

export interface MatchResult {
  ok: boolean;
  /** The alternative we judged (best one), for "I heard …". */
  heard: string;
  /** For sentences: target words that were not heard. */
  missing: string[];
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function numberWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : '');
  if (n === 100) return 'one hundred';
  return String(n);
}

/** Lower-case, digits spelled out, punctuation and hyphens removed, single spaces. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/\d+/g, d => (Number(d) <= 100 ? numberWords(Number(d)) : d))
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** What recognisers typically return when a child says a letter's name. */
export const LETTER_NAMES: Record<string, string[]> = {
  a: ['a', 'ay', 'eh', 'hey'], b: ['b', 'be', 'bee', 'bea'], c: ['c', 'see', 'sea', 'si'],
  d: ['d', 'dee', 'de'], e: ['e', 'ee', 'he'], f: ['f', 'ef', 'eff'], g: ['g', 'gee', 'jee', 'ji'],
  h: ['h', 'aitch', 'haitch', 'age', 'each'], i: ['i', 'eye', 'aye', 'hi'], j: ['j', 'jay', 'jae'],
  k: ['k', 'kay', 'okay', 'ok', 'cay'], l: ['l', 'el', 'ell', 'elle'], m: ['m', 'em', 'am'],
  n: ['n', 'en', 'in', 'and'], o: ['o', 'oh', 'owe'], p: ['p', 'pee', 'pea'],
  q: ['q', 'queue', 'cue', 'kew', 'que'], r: ['r', 'are', 'ar', 'our'], s: ['s', 'es', 'ess', 'yes'],
  t: ['t', 'tea', 'tee', 'ti'], u: ['u', 'you', 'ewe', 'yu'], v: ['v', 'vee', 'we', 'vi'],
  w: ['w', 'double u', 'double you', 'dub'], x: ['x', 'ex', 'eggs', 'ax'], y: ['y', 'why', 'wye', 'wi'],
  z: ['z', 'zee', 'zed', 'ze'],
};

/** Accept common recogniser spellings of the same word (sounds identical when said). */
const SOUNDS_SAME: Record<string, string[]> = {
  sun: ['son'], bee: ['be', 'b'], two: ['to', 'too', '2'], four: ['for', 'fore'], eight: ['ate'],
  one: ['won'], see: ['sea', 'c'], red: ['read'], blue: ['blew'], ate: ['eight'], hi: ['high'],
  rain: ['reign'], knot: ['not'], pear: ['pair'], deer: ['dear'], flower: ['flour'], whale: ['wail'],
  yolk: ['yoke'], mail: ['male'], night: ['knight'], there: ['their', 'theyre'], too: ['to', 'two'],
  for: ['four'], no: ['know'], new: ['knew'], right: ['write'], cub: ['cup'], dog: ['dogs'],
};

export function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

/** Does one heard word count as the target word? */
export function sameWord(target: string, heard: string): boolean {
  if (target === heard) return true;
  if (SOUNDS_SAME[target]?.includes(heard)) return true;
  if (heard + 's' === target || target + 's' === heard) return true;
  // Short words must be exact (cat vs bat matters); longer words may have one slip.
  return target.length >= 5 && editDistance(target, heard) <= 1;
}

function matchOne(target: SpeakTarget, heardRaw: string): { ok: boolean; missing: string[] } {
  const heard = normalize(heardRaw);
  const words = heard.split(' ').filter(Boolean);
  const goal = normalize(target.text);

  if (target.kind === 'letter') {
    const names = LETTER_NAMES[goal] ?? [goal];
    const phrase = ` ${heard} `;
    return { ok: names.some(n => phrase.includes(` ${n} `)) || words.length === 1 && names.includes(words[0]), missing: [] };
  }

  if (target.kind === 'sentence') {
    const need = goal.split(' ').filter(Boolean);
    const missing = need.filter(w => !words.some(h => sameWord(w, h)));
    // Allow one slip in sentences of four words or more.
    const allowed = need.length >= 4 ? 1 : 0;
    return { ok: missing.length <= allowed, missing };
  }

  // word / number: the target words must appear in order (extra words around them are fine).
  const need = goal.split(' ').filter(Boolean);
  for (let start = 0; start + need.length <= words.length; start++) {
    if (need.every((w, i) => sameWord(w, words[start + i]))) return { ok: true, missing: [] };
  }
  return { ok: false, missing: need };
}

/** Judge all recogniser alternatives; a match on any of them counts. */
export function matchSpoken(target: SpeakTarget, alternatives: string[]): MatchResult {
  const alts = alternatives.map(a => a.trim()).filter(Boolean);
  if (!alts.length) return { ok: false, heard: '', missing: normalize(target.text).split(' ') };
  let best: MatchResult | undefined;
  for (const alt of alts) {
    const r = matchOne(target, alt);
    if (r.ok) return { ok: true, heard: alt, missing: [] };
    if (!best || r.missing.length < best.missing.length) best = { ok: false, heard: alt, missing: r.missing };
  }
  return best!;
}
