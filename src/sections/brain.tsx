import { Recall } from '../components/Recall';
import { recallPhases } from '../lib/recall';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Quiz, type QuizQuestion } from '../components/engines/Quiz';
import { Button } from '../components/ui/Button';
import { legacyPicture } from '../learning/legacyPictures';
import { OptionEmoji } from '../components/ui/Visuals';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { burst, fireworks } from '../lib/confetti';
import { pick, randInt, shuffle, withDistractors } from '../lib/random';
import { LOGIC_LADDER, PATTERN_ITEMS } from '../data/brain';
import { THINGS, CATEGORIES } from '../data/world';
import { at, windowed } from '../lib/phases';
import { useFinishPhase } from '../components/phaseContext';
import { numberToWords } from '../lib/numberWords';
import type { Level, ModeDef, ModeProps } from '../types';

// ---------- memory ----------

const MEMORY_EMOJI = ['🐶', '🐱', '🐭', '🐰', '🦊', '🐻', '🐘', '🐐', '🐯', '🦁', '🐪', '🦓'];
/** Pairs to find in each phase. */
const MEMORY_PAIRS = [2, 3, 3, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 12];
interface Card { id: number; emoji: string; matched: boolean }

function Memory({ phase, onResult, onExit }: ModeProps) {
  const pairs = at(MEMORY_PAIRS, phase);
  const deal = () => shuffle([...shuffle(MEMORY_EMOJI).slice(0, pairs).flatMap(e => [e, e])]).map((emoji, id) => ({ id, emoji, matched: false }));
  const [cards, setCards] = useState<Card[]>(deal);
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const lock = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const done = cards.every(c => c.matched);
  const stars = moves <= pairs * 1.8 ? 3 : moves <= pairs * 2.6 ? 2 : 1;
  const run = useFinishPhase(done ? stars : null);
  useEffect(() => { if (done) { fireworks(); sfx.win(); void speak('You found them all!'); } }, [done]);

  const flip = (id: number) => {
    if (lock.current || open.includes(id) || cards[id].matched) return;
    sfx.tap();
    const now = [...open, id];
    setOpen(now);
    if (now.length === 2) {
      setMoves(m => m + 1);
      const [a, b] = now.map(i => cards[i]);
      if (a.emoji === b.emoji) {
        sfx.correct(); burst(); onResult(true);
        setCards(cs => cs.map(c => (now.includes(c.id) ? { ...c, matched: true } : c)));
        setOpen([]);
      } else {
        lock.current = true;
        timer.current = setTimeout(() => { setOpen([]); lock.current = false; sfx.wrong(); }, 900);
      }
    }
  };

  const again = () => { setCards(deal()); setOpen([]); setMoves(0); lock.current = false; };

  return (
    <div className="mx-auto w-full max-w-xl text-center">
      <p className="chunky-sm mx-auto mb-4 w-fit rounded-full bg-paper px-5 py-1.5 text-lg font-black">🃏 Moves: {moves}</p>
      <div className={`grid gap-3 ${pairs === 2 ? 'mx-auto max-w-xs grid-cols-2' : pairs === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
        {cards.map(c => {
          const shown = open.includes(c.id) || c.matched;
          return (
            <motion.button
              key={c.id}
              data-card
              type="button"
              aria-label={shown ? legacyPicture(c.emoji) : 'Hidden card'}
              onClick={() => flip(c.id)}
              animate={{ rotateY: shown ? 180 : 0 }}
              transition={{ duration: 0.3 }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative aspect-square"
            >
              <span className={`absolute inset-0 flex items-center justify-center rounded-2xl border-[3px] border-ink bg-accent text-4xl text-white shadow-[0_4px_0_0_var(--color-ink)]`} style={{ backfaceVisibility: 'hidden' }}>❔</span>
              <span
                className={`absolute inset-0 flex items-center justify-center rounded-2xl border-[3px] border-ink text-5xl shadow-[0_4px_0_0_var(--color-ink)] sm:text-6xl ${c.matched ? 'bg-good-soft' : 'bg-paper'}`}
                style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
              >{shown && <OptionEmoji>{c.emoji}</OptionEmoji>}</span>
            </motion.button>
          );
        })}
      </div>
      {done && (
        <div className="mt-6 flex flex-col gap-3">
          <p className="text-3xl font-black text-green-600">You did it in {moves} moves! 🎉</p>
          <p className="text-3xl" aria-label={`${stars} of 3 stars`}>{'⭐'.repeat(stars)}</p>
          {run?.next && <Button size="lg" variant="good" onClick={run.next}>Next phase ➜</Button>}
          <Button size="lg" variant={run?.next ? 'sun' : 'good'} onClick={again}>Play again 🔁</Button>
          <Button size="lg" variant="paper" onClick={onExit}>Done</Button>
        </div>
      )}
    </div>
  );
}

// ---------- patterns ----------

/** The repeating unit(s) of each picture-pattern phase. */
const PATTERN_UNITS = [
  ['ab'], ['ab'], ['aab', 'ab'], ['abb'], ['aab', 'abb'],
  ['abc'], ['aabb'], ['abc', 'aabb'], ['abac'], ['aabc', 'abcc'],
  ['abca', 'abbc'], ['abcd'], ['aabbc'], ['abacd', 'abcd'], ['aabcd', 'abbcd'],
];
/** Counting steps mixed in from phase 6 on; negative steps count back. */
const NUMBER_STEPS = [[1], [1, 2], [2, -1], [5, 10], [2, 5, 10], [-1, -2], [3], [3, 4], [-5, -10, 4], [3, 4, 6, -3]];

function makePattern(_level: Level, phase: number): QuizQuestion {
  if (phase >= 6 && Math.random() < 0.5) {
    const step = pick(NUMBER_STEPS[phase - 6]);
    const start = step < 0 ? -step * randInt(5, 9) : Math.abs(step) >= 5 ? step * randInt(0, 3) : randInt(0, 9);
    const seq = Array.from({ length: 5 }, (_, i) => start + i * step);
    const answer = seq[4];
    const shown = seq.slice(0, 4);
    return {
      key: `num-${start}-${step}`,
      prompt: 'What number comes next?',
      audio: () => speak(`${shown.map(numberToWords).join(', ')}, what comes next?`),
      visual: <p className="text-4xl font-black text-ink">{shown.join(', ')}, ❓</p>,
      options: withDistractors(answer, [answer + 1, answer - 1, answer + step, answer - step, answer + 2, answer + 3].filter(x => x >= 0), 4)
        .map(n => ({ id: String(n), label: String(n), speak: String(n) })),
      correctId: String(answer),
      optionStyle: 'chip',
      explain: `Counting ${step < 0 ? 'back ' : ''}by ${numberToWords(Math.abs(step))}s: next is ${numberToWords(answer)}.`,
    };
  }
  const items = shuffle(PATTERN_ITEMS);
  const unit = pick(PATTERN_UNITS[phase - 1]).split('').map(l => items['abcd'.indexOf(l)]);
  // Show the unit about two and a half times, and stop somewhere inside it.
  const length = unit.length * 2 + randInt(1, unit.length);
  const shape = Array.from({ length }, (_, i) => unit[i % unit.length]);
  const shown = shape.slice(0, shape.length - 1);
  const answer = shape[shape.length - 1];
  const used = [...new Set(shape)];
  const options = shuffle([...used, ...shuffle(PATTERN_ITEMS.filter(e => !used.includes(e))).slice(0, Math.max(0, 3 - used.length))]);
  return {
    key: shape.join(''),
    prompt: 'What comes next in the pattern?',
    visual: <div className="flex flex-wrap justify-center gap-2 text-5xl">{shown.map((e, i) => <span key={i}>{e}</span>)}<span className="rounded-xl bg-cream px-2 text-ink-soft">?</span></div>,
    options: options.map(e => ({ id: e, visual: <OptionEmoji>{e}</OptionEmoji> })),
    correctId: answer,
    optionStyle: 'big',
    explain: 'Look at the order – it repeats!',
  };
}

// ---------- logic & odd one out ----------

function makeLogic(_level: Level, phase: number): QuizQuestion {
  const q = pick(windowed(LOGIC_LADDER, phase, 15, 9));
  return {
    key: q.q,
    prompt: q.q,
    options: shuffle(q.options).map(o => ({ id: o, label: o })),
    correctId: q.answer,
    optionStyle: 'chip',
    explain: q.why,
  };
}

/** Groups that are easy to mix up, for the tricky phases. */
const CLOSE_GROUPS: Record<string, string[]> = {
  Fruits: ['Vegetables', 'Food'], Vegetables: ['Fruits', 'Food'], Food: ['Fruits', 'Vegetables'],
  'Pets & Farm': ['Wild Animals', 'Birds', 'Sea Animals'], 'Wild Animals': ['Sea Animals', 'Birds', 'Pets & Farm'],
  Birds: ['Wild Animals', 'Sea Animals'], 'Sea Animals': ['Birds', 'Wild Animals'],
};

function makeOddOne(level: Level, phase: number): QuizQuestion {
  const tricky = level === 3;
  const pool = tricky ? Object.keys(CLOSE_GROUPS) : windowed(CATEGORIES, phase, 10, 6);
  const cat = pick(pool);
  const oddCat = pick(tricky ? CLOSE_GROUPS[cat] : CATEGORIES.filter(c => c !== cat));
  const same = shuffle(THINGS.filter(t => t.category === cat)).slice(0, level === 1 ? 2 : phase >= 13 ? 5 : 3);
  const odd = pick(THINGS.filter(t => t.category === oddCat));
  return {
    key: `${cat}-${odd.name}`,
    prompt: 'Which one does not belong?',
    audio: () => speak('Which one does not belong in the group?'),
    options: shuffle([odd, ...same]).map(t => ({ id: t.name, visual: <OptionEmoji>{t.emoji}</OptionEmoji>, speak: t.name })),
    correctId: odd.name,
    optionStyle: 'big',
    explain: `The ${odd.name.toLowerCase()} is different. The others are all ${cat.toLowerCase()}.`,
  };
}


function storyMath(_level: Level, phase: number): QuizQuestion {
  const max = 5 + Math.floor((phase - 1) / 2) * 2;
  const subtract = phase > 8 && (phase <= 16 || pick([true, false]));
  const total = randInt(2, max);
  const change = randInt(1, total - 1);
  const start = subtract ? total : total - change;
  const result = subtract ? total - change : total;
  const [noun, icon] = pick([['apples','🍎'], ['balls','⚽'], ['books','📘'], ['stars','⭐'], ['shells','🐚']]);
  const prompt = `Mira has ${start} ${start === 1 ? noun.slice(0,-1) : noun}. She ${subtract ? 'gives away' : 'gets'} ${change}${subtract ? '' : ' more'}. How many does she have now?`;
  const equation = `${start} ${subtract ? '−' : '+'} ${change}`;
  return {
    key: equation + noun, prompt,
    visual: <div className="text-center">
      <div className="mb-3 text-3xl font-bold">{equation} = ?</div>
      <div className="mx-auto grid max-w-xs grid-cols-5 gap-1 text-2xl" aria-hidden>
        {Array.from({ length: total }, (_,i) => <span key={i} className={i < total-change ? '' : subtract ? 'opacity-30 line-through' : 'rounded-lg bg-emerald-100'}>{icon}</span>)}
      </div>
    </div>,
    correctId: String(result), optionStyle: 'chip',
    options: withDistractors(result, Array.from({length: max+1}, (_,i) => i), phase <= 4 ? 2 : 4)
      .map(n => ({ id: String(n), label: String(n) })),
    explain: `${equation} = ${result}. Mira has ${result} ${result === 1 ? noun.slice(0,-1) : noun} now.`,
  };
}

export const brainModes: ModeDef[] = [
  { id: 'missing', title: 'What Vanished?', emoji: '🎩', desc: 'Remember the missing picture', phases: recallPhases, render: p => <Recall {...p} kind="missing" /> },
  { id: 'order', title: 'Picture Parade', emoji: '🚂', desc: 'Put the pictures back in order', phases: recallPhases, render: p => <Recall {...p} kind="order" /> },
  { id: 'places', title: 'Secret Spots', emoji: '🗺️', desc: 'Remember where each picture hides', phases: recallPhases, render: p => <Recall {...p} kind="places" /> },
  { id: 'spell', title: 'Peek & Spell', emoji: '🔤', desc: 'See a word, hide it and spell it', phases: recallPhases, render: p => <Recall {...p} kind="spell" /> },
  { id: 'stories', title: 'Maths Stories', emoji: '🍎', desc: 'Add and take away with Mira', phases: 24, render: p => <Quiz {...p} rounds={5} makeQuestion={storyMath} /> },
  { id: 'memory', title: 'Memory Match', emoji: '🃏', desc: 'Flip cards and find the pairs', render: p => <Memory {...p} /> },
  {
    id: 'patterns', title: 'Patterns', emoji: '🔁', desc: 'What comes next?',
    render: p => <Quiz makeQuestion={makePattern} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'odd', title: 'Odd One Out', emoji: '🧐', desc: 'Spot the one that is different',
    render: p => <Quiz makeQuestion={makeOddOne} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'logic', title: 'Riddles & Logic', emoji: '💡', desc: 'Think it through',
    render: p => <Quiz makeQuestion={makeLogic} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
];
