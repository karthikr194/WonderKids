/**
 * Collect every fixed text WonderKids speaks, for the voice bank (see build.py next to this file).
 * Writes JSON { en: [{ key, say }], ta: [{ key, say }] }: `key` is the text as the app speaks it,
 * `say` what the voice should read (Tamil consonants with pulli are read as "இக்", "இங்", …).
 *
 *   node scripts/voice/collect.mjs > texts.json
 */
import { build } from 'esbuild';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * as phonics from './src/data/phonics';
      export * as reading from './src/data/reading';
      export * as world from './src/data/world';
      export * as calendar from './src/data/calendar';
      export * as shapes from './src/data/shapesColors';
      export * as brain from './src/data/brain';
      export * as extra from './src/data/voiceExtras';
      export { courses } from './src/learning/curriculum';
      export { numberToWords } from './src/lib/numberWords';
    `,
    loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent',
  loader: { '.tsx': 'tsx', '.ts': 'ts' }, jsx: 'automatic',
  external: ['react', 'react-dom', 'framer-motion', 'lucide-react', 'three', 'canvas-confetti', '@capacitor/*', '@capacitor-community/*'],
});
const m = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

const EDGES = /^[\s"'“”‘’.,!?;:।…–—-]+|[\s"'“”‘’.,!?;:।…–—-]+$/g;
const norm = t => { const s = t.normalize('NFC').replace(/\s+/g, ' ').replace(EDGES, ''); return s.length > 1 ? s.toLowerCase() : s; };
const out = { en: new Map(), ta: new Map() };
const add = (lang, key, say = key) => {
  if (typeof key !== 'string') return;
  const k = norm(key);
  if (!k || k.length > 90 || out[lang].has(k)) return;
  // Lone lowercase letters are tiles or sounds, never spoken as names; a voice would say "see" for c.
  if (lang === 'en' && /^[a-z]$/.test(k)) return;
  out[lang].set(k, { key: k, say: say.trim() });
};

// English: words and phrases from the data modules (fields that hold words, never ids/emoji/respellings).
const SKIP = new Set(['id', 'emoji', 'say', 'ipa', 'path', 'hex', 'color', 'grapheme', 'display', 'key', 'picture']);
const englishish = s => /^[A-Za-z][A-Za-z0-9 ,.'’!?&-]*$/.test(s) && s.length <= 90;
function walk(v, key) {
  if (typeof v === 'string') { if (!SKIP.has(key) && englishish(v)) add('en', v); return; }
  if (Array.isArray(v)) { v.forEach(x => walk(x, key)); return; }
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
}
for (const name of ['phonics', 'reading', 'world', 'calendar', 'shapes', 'brain', 'extra']) walk(m[name], '');
for (let n = 0; n <= 100; n++) add('en', m.numberToWords(n));
for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') add('en', l);
for (const lesson of m.courses.en) { add('en', lesson.letter); add('en', lesson.word); add('en', lesson.sentence); }

// English: fixed sentences in the code, e.g. speak('Well said!') or prompt: 'How many can you count?'.
const files = [];
const scan = d => readdirSync(d).forEach(f => { const p = join(d, f); statSync(p).isDirectory() ? scan(p) : /\.tsx?$/.test(f) && files.push(p); });
scan('src');
const literal = /(?:speak\(\s*|speakSequence\(\s*\[\s*|prompt:\s*|explain:\s*|title=|PRAISE = \[|RETRY = \[|, )(['"])((?:(?!\1)[^\\\n]){2,90})\1/g;
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  for (const [, , text] of src.matchAll(literal)) if (/[a-z]/.test(text) && /\s/.test(text) && englishish(text)) add('en', text);
}

// Tamil: every lesson's letter, word and sentence, plus extra vocabulary.
const tamilSay = letter => {
  if (letter === 'ஃ') return 'அஃகேனம்';
  // A consonant with pulli (க்) is read as இக், the way Tamil children learn it.
  if (/^[க-ஹ]்$/.test(letter)) return `இ${letter}`;
  return letter;
};
for (const lesson of m.courses.ta) {
  add('ta', lesson.letter, tamilSay(lesson.letter));
  add('ta', lesson.word, tamilSay(lesson.word));
  add('ta', lesson.sentence);
}
for (const t of m.extra.TAMIL_PHRASES ?? []) add('ta', t);

console.log(JSON.stringify({ en: [...out.en.values()], ta: [...out.ta.values()] }, null, 1));
