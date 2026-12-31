import { Quiz, type QuizQuestion } from '../components/engines/Quiz';
import { WordBuilder, type BuildItem } from '../components/engines/WordBuilder';
import { Explorer } from '../components/engines/Explorer';
import { SpeakPractice, type SpeakItem } from '../components/engines/SpeakPractice';
import { EmojiGroup, NumberVisual, OptionText } from '../components/ui/Visuals';
import { SpeakButton } from '../components/ui/SpeakButton';
import { speak } from '../lib/speech';
import { pick, randInt, shuffle, withDistractors } from '../lib/random';
import { at, windowed } from '../lib/phases';
import { isSpellable, numberToWords, spellableWord, spokenNumber } from '../lib/numberWords';
import type { Level, ModeDef, ModeProps } from '../types';

/** Smallest and largest number in each phase. */
const NUMBER_RANGE: [number, number][] = [
  [0, 5], [1, 7], [3, 10], [0, 10], [5, 12], [8, 15], [11, 17], [13, 20], [0, 20], [20, 30],
  [25, 45], [40, 60], [55, 80], [75, 100], [0, 100],
];
const FRUIT = ['🍎', '🐟', '🍇', '⚽', '🍦', '🥭', '🚐', '🍊'];

/** In the last phase, favour the tricky teens and tens over just random numbers. */
function pickNumber(phase: number): number {
  const [lo, hi] = at(NUMBER_RANGE, phase);
  if (hi - lo < 100) return randInt(lo, hi);
  return Math.random() < 0.5 ? randInt(3, 9) * 10 + (Math.random() < 0.5 ? randInt(1, 9) : 0) : randInt(11, 100);
}

/** Distractors that look similar (e.g. 13 vs 30, 14 vs 40) are the real challenge. */
function numberOptions(n: number, max: number, count: number): number[] {
  const near = new Set<number>();
  const top = Math.max(max, 5);
  if (max > 20 && n >= 13 && n <= 19) near.add((n - 10) * 10); // thirteen / thirty
  if (n % 10 === 0 && n >= 30 && n <= 90) near.add(n / 10 + 10);
  [n - 1, n + 1, n + 10, n - 10, n + 2].forEach(x => { if (x >= 0 && x <= top && x !== n) near.add(x); });
  const picks = shuffle([...near]).slice(0, count - 1);
  while (picks.length < count - 1) {
    const x = randInt(0, top);
    if (x !== n && !picks.includes(x)) picks.push(x);
  }
  return shuffle([n, ...picks]);
}

// ---------- explorer ----------

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const NUMBER_SETS: { label: string; numbers: number[] }[] = [
  { label: '0 – 5', numbers: range(0, 5) }, { label: '6 – 10', numbers: range(6, 10) },
  { label: '11 – 15', numbers: range(11, 15) }, { label: '16 – 20', numbers: range(16, 20) },
  { label: 'Tens', numbers: range(1, 10).map(n => n * 10) },
  ...range(2, 9).map(t => ({ label: `${t * 10 + 1} – ${t * 10 + 10}`, numbers: range(t * 10 + 1, t * 10 + 10) })),
  { label: 'All 0 – 100', numbers: range(0, 100) },
];

function NumberExplorer({ phase, onResult }: Pick<ModeProps, 'phase' | 'onResult'>) {
  return (
      <Explorer
        items={at(NUMBER_SETS, phase).numbers}
        itemKey={n => String(n)}
        gridClass="grid-cols-5 sm:grid-cols-8"
        renderTile={n => n}
        onOpen={n => { onResult(true); void speak(spokenNumber(n)); }}
        renderCard={n => (
          <div>
            <div className={`text-8xl font-black text-accent-deep`}>{n}</div>
            <div className="mb-3 text-4xl font-black text-ink sm:text-5xl">{numberToWords(n)}</div>
            <div className="mb-4 flex min-h-16 justify-center"><NumberVisual n={n} /></div>
            {n > 20 && (
              <p className="mb-3 text-base font-semibold text-ink-soft">
                {Math.floor(n / 10)} {Math.floor(n / 10) === 1 ? 'ten' : 'tens'}{n % 10 ? ` and ${n % 10} ${n % 10 === 1 ? 'one' : 'ones'}` : ''}
              </p>
            )}
            <SpeakButton label="Say it" onClick={() => void speak(spokenNumber(n))} />
          </div>
        )}
      />
  );
}

// ---------- quizzes ----------

const wordOption = (n: number) => ({ id: String(n), label: numberToWords(n), speak: spokenNumber(n) });
const numeralOption = (n: number) => ({ id: String(n), visual: <OptionText>{n}</OptionText>, speak: spokenNumber(n) });

function makeMatch(level: Level, phase: number): QuizQuestion {
  const kind = pick(level === 3 ? ['toWord', 'toNumber'] : ['toWord', 'toNumber', 'count']);
  const n = pickNumber(phase);
  const max = at(NUMBER_RANGE, phase)[1];

  if (kind === 'toWord') {
    return {
      key: `w-${n}`,
      prompt: 'Which word matches the number?',
      visual: <span className="text-8xl font-black text-ink">{n}</span>,
      options: numberOptions(n, max, level === 1 ? 3 : 4).map(wordOption),
      correctId: String(n),
      optionStyle: 'chip',
      explain: `${n} is written "${numberToWords(n)}".`,
    };
  }
  if (kind === 'toNumber') {
    return {
      key: `n-${n}`,
      prompt: 'Which number is this word?',
      audio: () => speak(spokenNumber(n)),
      visual: <span className="text-6xl font-black text-ink sm:text-7xl">{numberToWords(n)}</span>,
      options: numberOptions(n, max, level === 1 ? 3 : 4).map(numeralOption),
      correctId: String(n),
      optionStyle: 'big',
      explain: `"${numberToWords(n)}" is the number ${n}.`,
    };
  }
  const c = randInt(1, Math.min(20, max));
  return {
    key: `c-${c}`,
    prompt: 'How many? Pick the word.',
    audio: () => speak('How many are there?'),
    visual: <EmojiGroup emoji={pick(FRUIT)} count={c} size={c > 10 ? 'text-3xl' : 'text-5xl'} />,
    options: numberOptions(c, Math.min(20, max), 4).map(wordOption),
    correctId: String(c),
    optionStyle: 'chip',
    explain: `There are ${numberToWords(c)}.`,
  };
}

/** Shortest words first in each part: one, two, six… up to seventeen and hundred. */
const SPELLABLE = Array.from({ length: 101 }, (_, i) => i).filter(isSpellable)
  .sort((a, b) => Number(a > 10) - Number(b > 10) || spellableWord(a).length - spellableWord(b).length);

function makeSpell(_level: Level, phase: number): BuildItem {
  const n = pick(windowed(SPELLABLE, phase, 15, 7));
  const word = spellableWord(n);
  return {
    key: String(n),
    units: word.split(''),
    display: String(n),
    say: spokenNumber(n),
    prompt: 'Spell the number word!',
  };
}

const MATH_OP = ['plus', 'minus'] as const;

const WORD_MATH_TO = [4, 5, 6, 7, 8, 8, 10, 10, 12, 15, 20, 20, 30, 40, 50];

function makeWordMath(_level: Level, phase: number): QuizQuestion {
  const op = phase <= 3 ? 'plus' : phase === 6 ? 'minus' : pick(MATH_OP);
  const top = at(WORD_MATH_TO, phase);
  let a: number, b: number, answer: number;
  if (op === 'plus') {
    a = randInt(0, top - 1); b = randInt(1, top - a); answer = a + b;
  } else {
    a = randInt(2, top); b = randInt(1, a); answer = a - b;
  }
  const sentence = `${numberToWords(a)} ${op} ${numberToWords(b)} equals what?`;
  const pool = Array.from({ length: top + 1 }, (_, i) => i);
  const options = withDistractors(answer, pool.filter(x => Math.abs(x - answer) <= 3), 4);
  return {
    key: `${a}${op}${b}`,
    prompt: sentence.charAt(0).toUpperCase() + sentence.slice(1),
    audio: () => speak(sentence.replace('minus', 'take away')),
    visual: (
      <div className="text-5xl font-black text-ink">
        {a} {op === 'plus' ? '+' : '−'} {b} = ?
      </div>
    ),
    options: options.map(wordOption),
    correctId: String(answer),
    optionStyle: 'chip',
    explain: `${numberToWords(a)} ${op === 'plus' ? 'plus' : 'minus'} ${numberToWords(b)} equals ${numberToWords(answer)}.`,
  };
}

const ORDER_KINDS = [
  ['next'], ['next'], ['next'], ['before'], ['next', 'before'], ['between'], ['between', 'next'], ['before', 'between'], ['next', 'before', 'between'], ['tens', 'next'],
];

function makeOrder(_level: Level, phase: number): QuizQuestion {
  const [from, top] = at(NUMBER_RANGE, phase);
  const low = phase > 10 ? Math.max(from, 11) : from; // no easy "?, five" in the tricky phases
  const kind = pick(ORDER_KINDS[phase - 1] ?? ['next', 'before', 'between', 'tens']);
  const w = numberToWords;
  let missing: number;
  let line: string;

  if (kind === 'tens') {
    const start = randInt(1, 6) * 10;
    missing = start + 30;
    line = `${w(start)}, ${w(start + 10)}, ${w(start + 20)}, ___`;
  } else if (kind === 'before') {
    const n = randInt(low + 1, top);
    missing = n - 1;
    line = `___, ${w(n)}`;
  } else if (kind === 'between') {
    const n = randInt(low + 1, top - 1);
    missing = n;
    line = `${w(n - 1)}, ___, ${w(n + 1)}`;
  } else {
    const n = randInt(low, top - 2);
    missing = n + 2;
    line = `${w(n)}, ${w(n + 1)}, ___`;
  }

  const pool = kind === 'tens' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(t => t * 10).filter(x => Math.abs(x - missing) <= 20)
    : Array.from({ length: top + 4 }, (_, i) => i).filter(x => Math.abs(x - missing) <= 3);
  return {
    key: line,
    prompt: 'Which number word fits the blank?',
    audio: () => speak(line.replace('___', 'what comes here?').replace(/-/g, ' ')),
    visual: <p className="text-3xl font-black text-ink sm:text-4xl">{line.replace('___', '❓')}</p>,
    options: withDistractors(missing, pool, 4).map(wordOption),
    correctId: String(missing),
    optionStyle: 'chip',
    explain: line.replace('___', w(missing).toUpperCase()),
  };
}

function makeSayNumber(_level: Level, phase: number): SpeakItem {
  const n = pickNumber(phase);
  return {
    key: String(n),
    target: { text: String(n), kind: 'number' },
    prompt: 'Say this number out loud!',
    visual: n <= 20 ? <NumberVisual n={n} /> : undefined,
    model: () => speak(spokenNumber(n), { rate: 0.8 }),
  };
}

export const numberWordModes: ModeDef[] = [
  {
    id: 'learn', title: 'Numbers & Words', emoji: '🔢', desc: 'See, hear and read numbers up to 100',
    phases: NUMBER_SETS.length, openPhases: true, phaseLabel: p => NUMBER_SETS[p - 1].label,
    render: p => <NumberExplorer phase={p.phase} onResult={p.onResult} />,
  },
  {
    id: 'say', title: 'Say the Number', emoji: '🎤', desc: 'Say it out loud – Ollie listens',
    render: p => <SpeakPractice makeItem={makeSayNumber} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'match', title: 'Word Match', emoji: '🔗', desc: '7 = seven. Match numbers to words',
    render: p => <Quiz makeQuestion={makeMatch} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'spell', title: 'Spell the Number', emoji: '✏️', desc: 'Build number words letter by letter',
    render: p => <WordBuilder makeItem={makeSpell} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'word-math', title: 'Word Math', emoji: '➕', desc: 'Two plus three equals…?',
    render: p => <Quiz makeQuestion={makeWordMath} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'order', title: 'What Comes Next?', emoji: '🪜', desc: 'Fill the gap in number words',
    render: p => <Quiz makeQuestion={makeOrder} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
];

