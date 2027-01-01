/**
 * Everything the phonics games say that is recorded in advance (public/audio/words), so they sound right
 * on every device, even one with no speaking voice. scripts/phonics-audio/words.py makes the recordings.
 */
import { guidedLessons } from './guidedLessons';
import { CVC_WORDS, DIGRAPHS, LETTER_SOUNDS, TEAM_WORDS } from './phonics';
import { LITTLE_BOOKS, MAGIC_E, SILLY_WORDS, WORD_FAMILIES } from './wordFamilies';

export const SAY = {
  rhymes: 'Which word rhymes with',
  noRhyme: 'Which word does not rhyme with',
  middle: 'Which sound is in the middle of',
  first: 'What sound does it start with?',
  last: 'What sound does it end with?',
  count: 'How many sounds can you hear in',
  swap: 'What word do we make when we swap in',
  magic: 'Add a magic e!',
  whichWord: 'Which word says',
  silly: 'Read the word. Is it real or silly?',
  realWord: 'It is a real word!',
  sillyWord: 'That is a silly word!',
  huntStart: 'Find all the pictures that start with',
  huntEnd: 'Find all the pictures that end with',
  huntIn: 'Find all the pictures that have the sound',
  meetFamily: 'Meet the word family',
  slide: 'Slide the sounds together.',
  makeWords: 'Tap a letter to make a new word!',
  listen: 'Listen, and tap the word you hear.',
  missing: 'Which sound is missing?',
  readTogether: 'Now read the silly sentence!',
  allRead: 'You read them all!',
  tryAgain: 'Try again.',
} as const;

export const PRAISE = ['Awesome!', 'Great job!', 'You’re a star!', 'Fantastic!', 'Super smart!', 'Brilliant!', 'Yes, that’s it!'];
export const RETRY = ['Not quite!', 'Almost!', 'Oops!', 'So close!'];

export interface SpeechItem {
  text: string;
  /** Sounds to say exactly, for endings and silly words that no dictionary has. */
  sounds?: string[];
}

export const PHONICS_SPEECH: SpeechItem[] = (() => {
  const items = new Map<string, SpeechItem>();
  const add = (text: string, sounds?: string[]) => { if (!items.has(text.toLowerCase())) items.set(text.toLowerCase(), { text, sounds }); };
  for (const f of WORD_FAMILIES) {
    add(f.rime, f.parts.flatMap(p => p.sound ?? []));
    f.words.forEach(w => add(w.word));
    add(f.sentence);
    f.sentence.match(/[a-z]+/gi)!.forEach(w => add(w));
  }
  for (const w of [...LETTER_SOUNDS, ...DIGRAPHS].flatMap(p => p.words)) add(w.word);
  for (const w of [...CVC_WORDS, ...TEAM_WORDS]) add(w.word);
  for (const m of MAGIC_E) { add(m.short); add(m.long); }
  for (const w of SILLY_WORDS) add(w.join(''), w);
  for (const b of LITTLE_BOOKS) {
    add(b.title);
    add(b.question);
    b.pages.forEach(([, text]) => { add(text); text.match(/[a-z]+/gi)!.forEach(w => add(w)); });
    b.options.forEach(([, word]) => add(word));
  }
  for (const l of guidedLessons.phonics) [l.example, ...l.options].forEach(w => add(w));
  [...Object.values(SAY), ...PRAISE, ...RETRY, 'Say it with me!', 'You did it!', 'Listen, and try again.', 'Well said!', 'I heard you! Well said!'].forEach(t => add(t));
  ['one', 'two', 'three', 'four', 'five', 'six'].forEach(w => add(w));
  return [...items.values()];
})();
