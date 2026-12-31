import { Quiz, type QuizQuestion } from '../components/engines/Quiz';
import { ClockFace, OptionEmoji, BigEmoji } from '../components/ui/Visuals';
import { pick, randInt, shuffle } from '../lib/random';
import { windowed } from '../lib/phases';
import { numberToWords } from '../lib/numberWords';
import { DAYS, DAY_PARTS, MONTHS, SEASONS } from '../data/calendar';
import type { Level, ModeDef } from '../types';

const digital = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;

function timeInWords(h: number, m: number): string {
  const nextH = (h % 12) + 1;
  const hw = numberToWords(h);
  const nw = numberToWords(nextH);
  if (m === 0) return `${hw} o'clock`;
  if (m === 15) return `quarter past ${hw}`;
  if (m === 30) return `half past ${hw}`;
  if (m === 45) return `quarter to ${nw}`;
  if (m < 30) return `${numberToWords(m)} past ${hw}`;
  return `${numberToWords(60 - m)} to ${nw}`;
}

/** Minutes used in each phase: o'clock, half past, quarters, tens, then every five minutes. */
const CLOCK_MINUTES = [
  [0], [0], [0], [30], [0, 30], [0, 30], [15], [15, 45], [0, 15, 30, 45], [10, 20],
  [40, 50], [10, 20, 40, 50], [5, 25, 35, 55], [5, 10, 20, 25, 35, 40, 50, 55], [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55],
];
/** The first phases use only some of the hours. */
const CLOCK_HOURS = [[1, 6], [5, 12]];

function makeClock(level: Level, phase: number): QuizQuestion {
  const minutes = CLOCK_MINUTES[phase - 1];
  const h = randInt(...((CLOCK_HOURS[phase - 1] ?? [1, 12]) as [number, number]));
  const m = pick(minutes);
  const answer = digital(h, m);
  const options = new Set([answer]);
  while (options.size < (level === 1 ? 3 : 4)) {
    const oh = Math.random() < 0.6 ? h : randInt(1, 12);
    const om = Math.random() < 0.5 ? m : pick(minutes);
    options.add(digital(oh, om));
  }
  return {
    key: answer,
    prompt: 'What time does the clock show?',
    visual: <ClockFace hour={h} minute={m} />,
    options: shuffle([...options]).map(o => ({ id: o, label: o, speak: o.replace(':', ' ') })),
    correctId: answer,
    optionStyle: 'chip',
    explain: `It is ${timeInWords(h, m)}. That is ${answer}.`,
  };
}

const CALENDAR_KINDS = [
  ['dayAfter', 'season'], ['dayAfter'], ['dayAfter', 'dayBefore'], ['dayBefore'], ['dayAfter', 'dayBefore', 'season'],
  ['monthAfter'], ['monthAfter', 'season'], ['monthAfter', 'monthBefore'], ['monthBefore'], ['dayAfter', 'dayBefore', 'monthAfter', 'monthBefore'],
  ['daySkip'], ['daySkip', 'monthSkip'], ['monthSkip'], ['monthSeason', 'count'], ['daySkip', 'monthSkip', 'monthSeason', 'monthBefore', 'count'],
];

function makeCalendar(_level: Level, phase: number): QuizQuestion {
  const kind = pick(CALENDAR_KINDS[phase - 1]);

  if (kind === 'daySkip' || kind === 'monthSkip') {
    const list = kind === 'daySkip' ? DAYS : MONTHS;
    const unit = kind === 'daySkip' ? 'days' : 'months';
    const i = randInt(0, list.length - 1);
    const by = randInt(2, 3);
    const answer = list[(i + by) % list.length];
    const text = `${numberToWords(by)} ${unit} after ${list[i]}`;
    return {
      key: `${kind}-${i}-${by}`,
      prompt: `What comes ${text}?`,
      options: shuffle([answer, ...shuffle(list.filter(d => d !== answer && d !== list[i])).slice(0, 3)]).map(d => ({ id: d, label: d })),
      correctId: answer,
      optionStyle: 'chip',
      explain: `${answer} comes ${text}.`,
    };
  }
  if (kind === 'monthSeason') {
    const s = pick(SEASONS);
    const m = MONTHS[pick(s.months)];
    return {
      key: `ms-${m}`,
      prompt: `In the north of the world, which season is ${m} in?`,
      options: shuffle(SEASONS).map(x => ({ id: x.name, label: x.name })),
      correctId: s.name,
      optionStyle: 'chip',
      explain: `${m} is in ${s.name.toLowerCase()} in the north of the world.`,
    };
  }

  if (kind === 'dayAfter' || kind === 'dayBefore') {
    const i = randInt(0, 6);
    const answer = DAYS[(i + (kind === 'dayAfter' ? 1 : 6)) % 7];
    return {
      key: `${kind}-${i}`,
      prompt: `What day comes ${kind === 'dayAfter' ? 'after' : 'before'} ${DAYS[i]}?`,
      options: shuffle([answer, ...shuffle(DAYS.filter(d => d !== answer && d !== DAYS[i])).slice(0, 2)]).map(d => ({ id: d, label: d })),
      correctId: answer,
      optionStyle: 'chip',
      explain: `${answer} comes ${kind === 'dayAfter' ? 'after' : 'before'} ${DAYS[i]}.`,
    };
  }
  if (kind === 'monthAfter' || kind === 'monthBefore') {
    const i = randInt(0, 11);
    const answer = MONTHS[(i + (kind === 'monthAfter' ? 1 : 11)) % 12];
    return {
      key: `${kind}-${i}`,
      prompt: `Which month comes ${kind === 'monthAfter' ? 'after' : 'before'} ${MONTHS[i]}?`,
      options: shuffle([answer, ...shuffle(MONTHS.filter(m => m !== answer && m !== MONTHS[i])).slice(0, 3)]).map(m => ({ id: m, label: m })),
      correctId: answer,
      optionStyle: 'chip',
      explain: `${answer} comes ${kind === 'monthAfter' ? 'after' : 'before'} ${MONTHS[i]}.`,
    };
  }
  if (kind === 'count') {
    const [prompt, answer, wrong] = pick([
      ['How many days are in a week?', '7', ['5', '6', '10']],
      ['How many months are in a year?', '12', ['10', '7', '24']],
      ['How many seasons are in a year?', '4', ['3', '5', '12']],
    ] as [string, string, string[]][]);
    return {
      key: prompt,
      prompt,
      options: shuffle([answer, ...wrong]).map(o => ({ id: o, label: o })),
      correctId: answer,
      optionStyle: 'chip',
      explain: `The answer is ${numberToWords(Number(answer))}.`,
    };
  }
  const s = pick(SEASONS);
  return {
    key: `season-${s.name}`,
    prompt: s.name === 'Winter' ? 'Which season is cold and snowy?' : s.name === 'Spring' ? 'Which season do flowers bloom?'
      : s.name === 'Summer' ? 'Which season is hot and sunny?' : 'Which season do leaves fall?',
    visual: <BigEmoji>{s.emoji}</BigEmoji>,
    options: shuffle(SEASONS).map(x => ({ id: x.name, label: x.name })),
    correctId: s.name,
    optionStyle: 'chip',
    explain: `${s.name}!`,
  };
}

// Mixed so that every phase has mornings, afternoons and nights.
const DAY_THINGS = DAY_PARTS[0].things.flatMap((_, i) => DAY_PARTS.map(part => ({ part, thing: part.things[i] })));

function makeDayPart(_level: Level, phase: number): QuizQuestion {
  const { part, thing } = pick(windowed(DAY_THINGS, phase, 6, 9));
  return {
    key: thing.text,
    prompt: `When do you ${thing.text}?`,
    visual: <BigEmoji>{thing.emoji}</BigEmoji>,
    options: DAY_PARTS.map(p => ({ id: p.name, visual: <OptionEmoji>{p.emoji}</OptionEmoji>, label: p.name })),
    correctId: part.name,
    optionStyle: 'card',
    explain: `We ${thing.text} in the ${part.name.toLowerCase()}.`.replace('in the night', 'at night'),
  };
}


export const timeModes: ModeDef[] = [
  {
    id: 'clock', title: 'Read the Clock', emoji: '🕒', desc: "O'clock, half past and more",
    render: p => <Quiz makeQuestion={makeClock} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'calendar', title: 'Days & Months', emoji: '📅', desc: 'Days, months and seasons',
    render: p => <Quiz makeQuestion={makeCalendar} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'day-parts', title: 'Day & Night', emoji: '🌅', desc: 'Morning, afternoon or night?', phases: 6,
    render: p => <Quiz makeQuestion={makeDayPart} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
];
