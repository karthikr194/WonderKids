/** Sections for older children: English grammar, science, geography & GK, coding & logic. */
import type { QuizQuestion } from '../components/engines/Quiz';
import { RobotCoder } from '../components/games/RobotCoder';
import { windowed } from '../lib/phases';
import { pick, randInt, shuffle } from '../lib/random';
import {
  CAPITALS, INDIAN_STATES, INDIA_GK, LANDMARKS, LOGIC_PUZZLES, PARTS_OF_SPEECH, PAST_TENSE, PLURALS, PUNCTUATION,
  SCIENCE_BODY, SCIENCE_FORCES, SCIENCE_LIFE, SCIENCE_MATTER, SCIENCE_SPACE, VOCABULARY, WORD_PAIRS, WORLD_FACTS,
} from '../data/older';
import type { Level, ModeDef } from '../types';
import { BANK, Display, bankQuiz, quiz } from './bank';

/** Word lists have this many phases, each with its own stretch of the list. */
const LIST_PHASES = 9;
/** The part of a list of [item..., level] rows that a phase practises, easiest rows first. */
const part = <T extends unknown[]>(rows: T[], phase: number) =>
  windowed([...rows].sort((a, b) => (a[a.length - 1] as number) - (b[b.length - 1] as number)), phase, LIST_PHASES, 8);
const choices = (answer: string, pool: string[]) =>
  shuffle([answer, ...shuffle([...new Set(pool)].filter(x => x !== answer)).slice(0, 3)]).map(id => ({ id, label: id }));

// ---------- grammar ----------

function partOfSpeech(_level: Level, phase: number): QuizQuestion {
  const [sentence, kind] = pick(part(PARTS_OF_SPEECH, phase));
  const word = sentence.match(/\b[A-Z]{2,}\b/)![0];
  const shown = sentence.split(word);
  return {
    key: sentence, prompt: `What kind of word is "${word.toLowerCase()}"?`,
    visual: <Display small>{shown[0]}<mark className="rounded-lg bg-sun px-1">{word.toLowerCase()}</mark>{shown[1]}</Display>,
    options: choices(kind, ['noun', 'verb', 'adjective', 'adverb', 'pronoun']), correctId: kind, optionStyle: 'chip',
    explain: { noun: 'A noun names a person, place or thing.', verb: 'A verb is an action word.', adjective: 'An adjective describes a noun.',
      adverb: 'An adverb tells how, when or where something happens.', pronoun: 'A pronoun takes the place of a noun.' }[kind],
  };
}

function synonymOrAntonym(_level: Level, phase: number): QuizQuestion {
  const rows = part(WORD_PAIRS, phase);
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

function pastTense(_level: Level, phase: number): QuizQuestion {
  const [now, past] = pick(part(PAST_TENSE, phase));
  const wrong = [`${now}ed`, `${now}s`, `${now}ing`, now.endsWith('e') ? `${now}d` : `${now}ded`];
  return { key: now, prompt: `Yesterday I ___ (${now}).`, visual: <Display>{now} → ?</Display>,
    options: choices(past, wrong), correctId: past, optionStyle: 'chip', explain: `The past tense of "${now}" is "${past}".` };
}

function plural(_level: Level, phase: number): QuizQuestion {
  const [one, many] = pick(part(PLURALS, phase));
  const wrong = [`${one}s`, `${one}es`, `${one}ies`, one.replace(/y$/, 'ys'), one.replace(/f(e)?$/, 'fs')];
  return { key: one, prompt: `One ${one}, two…`, visual: <Display>1 {one} → 2 ?</Display>,
    options: choices(many, wrong), correctId: many, optionStyle: 'chip', explain: `One ${one}, two ${many}.` };
}

export const grammarModes: ModeDef[] = [
  { id: 'parts', title: 'Parts of Speech', emoji: '🏷️', desc: 'Nouns, verbs, adjectives, adverbs, pronouns', ages: [7, 12], phases: LIST_PHASES, render: quiz(partOfSpeech) },
  { id: 'synonyms', title: 'Same & Opposite', emoji: '🔁', desc: 'Synonyms and antonyms', ages: [7, 12], phases: LIST_PHASES, render: quiz(synonymOrAntonym) },
  { id: 'tense', title: 'Past Tense', emoji: '⏪', desc: 'play → played, go → went', ages: [7, 11], phases: LIST_PHASES, render: quiz(pastTense) },
  { id: 'plurals', title: 'Plurals', emoji: '👯', desc: 'box → boxes, mouse → mice', ages: [6, 10], phases: LIST_PHASES, render: quiz(plural) },
  { id: 'punctuation', title: 'Punctuation', emoji: '❗', desc: 'Capitals, full stops, question marks, commas', ages: [7, 12], phases: BANK.phases, render: quiz(bankQuiz(PUNCTUATION, 'punct'), BANK.rounds) },
  { id: 'vocab', title: 'Word Power', emoji: '📖', desc: 'Learn new and interesting words', ages: [8, 12], phases: BANK.phases, render: quiz(bankQuiz(VOCABULARY, 'vocab'), BANK.rounds) },
];

// ---------- science ----------

export const scienceModes: ModeDef[] = [
  { id: 'life', title: 'Plants & Animals', emoji: '🌱', desc: 'Living things, food chains, life cycles', ages: [6, 12], phases: BANK.phases, render: quiz(bankQuiz(SCIENCE_LIFE, 'life'), BANK.rounds) },
  { id: 'body', title: 'Human Body', emoji: '🫀', desc: 'Organs, bones, senses and health', ages: [6, 12], phases: BANK.phases, render: quiz(bankQuiz(SCIENCE_BODY, 'body'), BANK.rounds) },
  { id: 'matter', title: 'Materials & Matter', emoji: '🧪', desc: 'Solids, liquids, gases and changes', ages: [7, 12], phases: BANK.phases, render: quiz(bankQuiz(SCIENCE_MATTER, 'matter'), BANK.rounds) },
  { id: 'space', title: 'Earth & Space', emoji: '🔭', desc: 'Planets, day and night, gravity', ages: [6, 12], phases: BANK.phases, render: quiz(bankQuiz(SCIENCE_SPACE, 'space'), BANK.rounds) },
  { id: 'forces', title: 'Forces & Energy', emoji: '⚡', desc: 'Push, pull, light, sound and energy', ages: [7, 12], phases: BANK.phases, render: quiz(bankQuiz(SCIENCE_FORCES, 'forces'), BANK.rounds) },
];

// ---------- geography & GK ----------

function capitals(_level: Level, phase: number): QuizQuestion {
  const rows = part(CAPITALS, phase);
  const [country, capital, flag] = pick(rows);
  return { key: country, prompt: `What is the capital of ${country}?`, visual: <span className="text-8xl" aria-hidden>{flag}</span>,
    options: choices(capital, CAPITALS.map(r => r[1])), correctId: capital, optionStyle: 'chip', explain: `The capital of ${country} is ${capital}.` };
}
function flags(_level: Level, phase: number): QuizQuestion {
  const rows = part(CAPITALS, phase);
  const [country, , flag] = pick(rows);
  return { key: `flag-${country}`, prompt: 'Which country has this flag?', visual: <span className="text-9xl" aria-hidden>{flag}</span>,
    options: choices(country, CAPITALS.map(r => r[0])), correctId: country, optionStyle: 'chip', explain: `This is the flag of ${country}.` };
}
function states(_level: Level, phase: number): QuizQuestion {
  const [state, capital] = pick(part(INDIAN_STATES, phase));
  return { key: state, prompt: `What is the capital of ${state}?`, visual: <span className="text-7xl" aria-hidden>🇮🇳</span>,
    options: choices(capital, INDIAN_STATES.map(r => r[1])), correctId: capital, optionStyle: 'chip', explain: `The capital of ${state} is ${capital}.` };
}

export const geographyModes: ModeDef[] = [
  { id: 'world', title: 'Our World', emoji: '🌍', desc: 'Continents, oceans, rivers and mountains', ages: [7, 12], phases: BANK.phases, render: quiz(bankQuiz(WORLD_FACTS, 'world'), BANK.rounds) },
  { id: 'flags', title: 'Flags', emoji: '🏳️', desc: 'Which country has this flag?', ages: [6, 12], phases: LIST_PHASES, render: quiz(flags) },
  { id: 'capitals', title: 'World Capitals', emoji: '🏙️', desc: 'Countries and their capital cities', ages: [8, 12], phases: LIST_PHASES, render: quiz(capitals) },
  { id: 'states', title: 'Indian States', emoji: '🗺️', desc: 'States of India and their capitals', ages: [8, 12], phases: LIST_PHASES, render: quiz(states) },
  { id: 'landmarks', title: 'Famous Places', emoji: '🗼', desc: 'Landmarks around the world', ages: [7, 12], phases: BANK.phases, render: quiz(bankQuiz(LANDMARKS, 'landmarks'), BANK.rounds) },
  { id: 'india', title: 'Know India', emoji: '🇮🇳', desc: 'National symbols, festivals and famous people', ages: [6, 12], phases: BANK.phases, render: quiz(bankQuiz(INDIA_GK, 'india'), BANK.rounds) },
];

// ---------- coding & logic ----------

/** Number patterns: bigger steps, then counting down, then doubling and growing steps. */
function sequence(level: Level, phase: number): QuizQuestion {
  const kind = level === 1 ? 'up' : level === 2 ? pick(['up', 'down']) : pick(['down', 'double', 'grow']);
  const step = randInt(2, 3 + phase), start = randInt(1, 5 + phase * 2);
  const seq = [0, 1, 2, 3, 4].map(k => kind === 'up' ? start + k * step : kind === 'down' ? start + (6 - k) * step
    : kind === 'double' ? (start % 9 + 1) * 2 ** k : start + (k * (k + 1)) / 2 * (step % 4 + 1));
  const answer = seq[4], last = seq[3];
  const rule = { up: `Add ${step} each time.`, down: `Take away ${step} each time.`, double: 'Double it each time.', grow: 'The jumps get bigger each time.' }[kind];
  const wrong = [answer + 1, answer - 1, last + (last - seq[2]) + 2, answer + 3, answer + 10].filter(n => n !== answer && n >= 0).map(String);
  return { key: seq.join(), prompt: 'What comes next?', visual: <Display small>{seq.slice(0, 4).join(', ')}, …</Display>,
    options: choices(String(answer), wrong), correctId: String(answer), optionStyle: 'chip', explain: `${rule} The next number is ${answer}.` };
}

export const codingModes: ModeDef[] = [
  { id: 'robot', title: 'Robot Coder', emoji: '🤖', desc: 'Program the robot with arrows to reach the star', ages: [5, 12],
    render: p => <RobotCoder level={p.level} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'logic', title: 'Logic Puzzles', emoji: '🧩', desc: 'If-then, order and loops', ages: [7, 12], phases: BANK.phases, render: quiz(bankQuiz(LOGIC_PUZZLES, 'logic'), BANK.rounds) },
  { id: 'sequences', title: 'Number Patterns', emoji: '📈', desc: 'Find the rule, find the next number', ages: [7, 12], render: quiz(sequence) },
];
