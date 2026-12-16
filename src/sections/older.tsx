/** Sections for older children: English grammar, science, geography & GK, coding & logic. */
import { Quiz, type QuizQuestion } from '../components/engines/Quiz';
import { RobotCoder } from '../components/games/RobotCoder';
import { pick, shuffle } from '../lib/random';
import {
  CAPITALS, INDIAN_STATES, INDIA_GK, LANDMARKS, LOGIC_PUZZLES, PARTS_OF_SPEECH, PAST_TENSE, PLURALS, PUNCTUATION,
  SCIENCE_BODY, SCIENCE_FORCES, SCIENCE_LIFE, SCIENCE_MATTER, SCIENCE_SPACE, VOCABULARY, WORD_PAIRS, WORLD_FACTS,
} from '../data/older';
import type { Level, ModeDef } from '../types';
import { Display, bankQuiz, type BankItem } from './bank';

const quiz = (make: (l: Level) => QuizQuestion): ModeDef['render'] => p =>
  <Quiz makeQuestion={make} level={p.level} onResult={p.onResult} onExit={p.onExit} />;

/** Build a bank from [item..., level] tuples. */
const upTo = <T extends unknown[]>(rows: T[], level: Level) => {
  const pool = rows.filter(r => (r[r.length - 1] as number) <= level);
  return pool.length ? pool : rows;
};
const choices = (answer: string, pool: string[]) =>
  shuffle([answer, ...shuffle([...new Set(pool)].filter(x => x !== answer)).slice(0, 3)]).map(id => ({ id, label: id }));

// ---------- grammar ----------

function partOfSpeech(level: Level): QuizQuestion {
  const [sentence, part] = pick(upTo(PARTS_OF_SPEECH, level));
  const word = sentence.match(/\b[A-Z]{2,}\b/)![0];
  const shown = sentence.split(word);
  return {
    key: sentence, prompt: `What kind of word is "${word.toLowerCase()}"?`,
    visual: <Display small>{shown[0]}<mark className="rounded-lg bg-sun px-1">{word.toLowerCase()}</mark>{shown[1]}</Display>,
    options: choices(part, ['noun', 'verb', 'adjective', 'adverb', 'pronoun']), correctId: part, optionStyle: 'chip',
    explain: { noun: 'A noun names a person, place or thing.', verb: 'A verb is an action word.', adjective: 'An adjective describes a noun.',
      adverb: 'An adverb tells how, when or where something happens.', pronoun: 'A pronoun takes the place of a noun.' }[part],
  };
}

function synonymOrAntonym(level: Level): QuizQuestion {
  const rows = upTo(WORD_PAIRS, level);
  const [word, same, opposite] = pick(rows);
  const asksOpposite = Math.random() < 0.5;
  const answer = asksOpposite ? opposite : same;
  const pool = rows.flatMap(r => [r[1], r[2]]).filter(w => w !== same && w !== opposite);
  return {
    key: `${word}-${asksOpposite}`, prompt: `Which word means the ${asksOpposite ? 'OPPOSITE of' : 'SAME as'} "${word}"?`,
    visual: <Display>{word}</Display>,
    options: choices(answer, [asksOpposite ? same : opposite, ...pool]), correctId: answer, optionStyle: 'chip',
    explain: `"${word}" means about the same as "${same}"; its opposite is "${opposite}".`,
  };
}

function pastTense(level: Level): QuizQuestion {
  const [now, past] = pick(upTo(PAST_TENSE, level));
  const wrong = [`${now}ed`, `${now}s`, `${now}ing`, now.endsWith('e') ? `${now}d` : `${now}ded`];
  return { key: now, prompt: `Yesterday I ___ (${now}).`, visual: <Display>{now} → ?</Display>,
    options: choices(past, wrong), correctId: past, optionStyle: 'chip', explain: `The past tense of "${now}" is "${past}".` };
}

function plural(level: Level): QuizQuestion {
  const [one, many] = pick(upTo(PLURALS, level));
  const wrong = [`${one}s`, `${one}es`, `${one}ies`, one.replace(/y$/, 'ys'), one.replace(/f(e)?$/, 'fs')];
  return { key: one, prompt: `One ${one}, two…`, visual: <Display>1 {one} → 2 ?</Display>,
    options: choices(many, wrong), correctId: many, optionStyle: 'chip', explain: `One ${one}, two ${many}.` };
}

export const grammarModes: ModeDef[] = [
  { id: 'parts', title: 'Parts of Speech', emoji: '🏷️', desc: 'Nouns, verbs, adjectives, adverbs, pronouns', ages: [7, 12], render: quiz(partOfSpeech) },
  { id: 'synonyms', title: 'Same & Opposite', emoji: '🔁', desc: 'Synonyms and antonyms', ages: [7, 12], render: quiz(synonymOrAntonym) },
  { id: 'tense', title: 'Past Tense', emoji: '⏪', desc: 'play → played, go → went', ages: [7, 11], render: quiz(pastTense) },
  { id: 'plurals', title: 'Plurals', emoji: '👯', desc: 'box → boxes, mouse → mice', ages: [6, 10], render: quiz(plural) },
  { id: 'punctuation', title: 'Punctuation', emoji: '❗', desc: 'Capitals, full stops, question marks, commas', ages: [7, 12], render: quiz(bankQuiz(PUNCTUATION, 'punct')) },
  { id: 'vocab', title: 'Word Power', emoji: '📖', desc: 'Learn new and interesting words', ages: [8, 12], render: quiz(bankQuiz(VOCABULARY, 'vocab')) },
];

// ---------- science ----------

export const scienceModes: ModeDef[] = [
  { id: 'life', title: 'Plants & Animals', emoji: '🌱', desc: 'Living things, food chains, life cycles', ages: [6, 12], render: quiz(bankQuiz(SCIENCE_LIFE, 'life')) },
  { id: 'body', title: 'Human Body', emoji: '🫀', desc: 'Organs, bones, senses and health', ages: [6, 12], render: quiz(bankQuiz(SCIENCE_BODY, 'body')) },
  { id: 'matter', title: 'Materials & Matter', emoji: '🧪', desc: 'Solids, liquids, gases and changes', ages: [7, 12], render: quiz(bankQuiz(SCIENCE_MATTER, 'matter')) },
  { id: 'space', title: 'Earth & Space', emoji: '🔭', desc: 'Planets, day and night, gravity', ages: [6, 12], render: quiz(bankQuiz(SCIENCE_SPACE, 'space')) },
  { id: 'forces', title: 'Forces & Energy', emoji: '⚡', desc: 'Push, pull, light, sound and energy', ages: [7, 12], render: quiz(bankQuiz(SCIENCE_FORCES, 'forces')) },
];

// ---------- geography & GK ----------

function capitals(level: Level): QuizQuestion {
  const rows = upTo(CAPITALS, level);
  const [country, capital, flag] = pick(rows);
  return { key: country, prompt: `What is the capital of ${country}?`, visual: <span className="text-8xl" aria-hidden>{flag}</span>,
    options: choices(capital, CAPITALS.map(r => r[1])), correctId: capital, optionStyle: 'chip' };
}
function flags(level: Level): QuizQuestion {
  const rows = upTo(CAPITALS, level);
  const [country, , flag] = pick(rows);
  return { key: `flag-${country}`, prompt: 'Which country has this flag?', visual: <span className="text-9xl" aria-hidden>{flag}</span>,
    options: choices(country, CAPITALS.map(r => r[0])), correctId: country, optionStyle: 'chip' };
}
function states(level: Level): QuizQuestion {
  const [state, capital] = pick(upTo(INDIAN_STATES, level));
  return { key: state, prompt: `What is the capital of ${state}?`, visual: <span className="text-7xl" aria-hidden>🇮🇳</span>,
    options: choices(capital, INDIAN_STATES.map(r => r[1])), correctId: capital, optionStyle: 'chip' };
}

export const geographyModes: ModeDef[] = [
  { id: 'world', title: 'Our World', emoji: '🌍', desc: 'Continents, oceans, rivers and mountains', ages: [7, 12], render: quiz(bankQuiz(WORLD_FACTS, 'world')) },
  { id: 'flags', title: 'Flags', emoji: '🏳️', desc: 'Which country has this flag?', ages: [6, 12], render: quiz(flags) },
  { id: 'capitals', title: 'World Capitals', emoji: '🏙️', desc: 'Countries and their capital cities', ages: [8, 12], render: quiz(capitals) },
  { id: 'states', title: 'Indian States', emoji: '🗺️', desc: 'States of India and their capitals', ages: [8, 12], render: quiz(states) },
  { id: 'landmarks', title: 'Famous Places', emoji: '🗼', desc: 'Landmarks around the world', ages: [7, 12], render: quiz(bankQuiz(LANDMARKS, 'landmarks')) },
  { id: 'india', title: 'Know India', emoji: '🇮🇳', desc: 'National symbols, festivals and famous people', ages: [6, 12], render: quiz(bankQuiz(INDIA_GK, 'india')) },
];

// ---------- coding & logic ----------

const SEQUENCES: BankItem[] = Array.from({ length: 12 }, (_, i) => {
  const step = (i % 4) + 2, start = i + 1;
  const seq = [0, 1, 2, 3].map(k => start + k * step);
  return { q: `What comes next: ${seq.join(', ')}, …`, a: String(start + 4 * step),
    wrong: [String(start + 4 * step + 1), String(start + 3 * step + 1), String(start + 5 * step)], emoji: '🔢', level: 1 as Level };
});

export const codingModes: ModeDef[] = [
  { id: 'robot', title: 'Robot Coder', emoji: '🤖', desc: 'Program the robot with arrows to reach the star', ages: [5, 12],
    render: p => <RobotCoder level={p.level} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'logic', title: 'Logic Puzzles', emoji: '🧩', desc: 'If-then, order and loops', ages: [7, 12], render: quiz(bankQuiz(LOGIC_PUZZLES, 'logic')) },
  { id: 'sequences', title: 'Number Patterns', emoji: '📈', desc: 'Find the rule, find the next number', ages: [7, 12], render: quiz(bankQuiz(SEQUENCES, 'seq')) },
];
