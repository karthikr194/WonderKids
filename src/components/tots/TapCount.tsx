import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { pick, randInt } from '../../lib/random';
import { at } from '../../lib/phases';
import { numberToWords } from '../../lib/numberWords';
import { Button } from '../ui/Button';
import { TotsCelebrate } from './TotsCelebrate';

const THINGS = [
  { emoji: '🦆', one: 'duck', many: 'ducks' }, { emoji: '🐞', one: 'ladybird', many: 'ladybirds' },
  { emoji: '🍎', one: 'apple', many: 'apples' }, { emoji: '🐟', one: 'fish', many: 'fish' },
  { emoji: '⭐', one: 'star', many: 'stars' }, { emoji: '🐣', one: 'chick', many: 'chicks' },
  { emoji: '🚗', one: 'car', many: 'cars' }, { emoji: '🦋', one: 'butterfly', many: 'butterflies' },
];
const ROUNDS = 4;

/** How many things to count in each phase. */
const COUNTS: [number, number][] = [
  [1, 2], [1, 3], [2, 4], [3, 5], [4, 5], [3, 6], [5, 7], [6, 8], [6, 9], [7, 10], [8, 10], [9, 11], [10, 12], [11, 14], [12, 16],
];

function deal(phase: number) {
  const n = randInt(...at(COUNTS, phase));
  // scatter on a loose grid so things never overlap
  const cells = Array.from({ length: 16 }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, n);
  return { thing: pick(THINGS), spots: cells.map(c => ({ x: (c % 4) * 24 + 4 + Math.random() * 8, y: Math.floor(c / 4) * 23 + 3 + Math.random() * 7 })) };
}

/** Tap each thing and Ollie counts out loud: one, two, three… */
export function TapCount({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [round, setRound] = useState(0);
  const [board, setBoard] = useState(() => deal(phase));
  const [tapped, setTapped] = useState<number[]>([]);
  const n = board.spots.length;
  const all = tapped.length === n;

  useEffect(() => { void speak(`Let's count the ${board.thing.many}! Tap each one.`, { rate: 0.9 }); }, [board]);

  const tap = (i: number) => {
    if (tapped.includes(i)) return;
    const count = tapped.length + 1;
    setTapped(t => [...t, i]);
    sfx.tap();
    if (count === n) {
      burst();
      sfx.correct();
      onResult(true);
      void speak(`${numberToWords(count)}! ${numberToWords(n)} ${n === 1 ? board.thing.one : board.thing.many}!`, { rate: 0.85 });
    } else void speak(numberToWords(count), { rate: 0.9 });
  };

  const next = () => {
    if (round + 1 >= ROUNDS) { setRound(ROUNDS); sfx.win(); return; }
    setRound(r => r + 1);
    setTapped([]);
    setBoard(deal(phase));
  };

  const big = useMemo(() => (n <= 5 ? 'text-6xl sm:text-7xl' : n <= 10 ? 'text-5xl sm:text-6xl' : 'text-4xl sm:text-5xl'), [n]);

  if (round >= ROUNDS) return <TotsCelebrate emoji="🔢" onAgain={() => { setRound(0); setTapped([]); setBoard(deal(phase)); }} onExit={onExit} />;

  return (
    <div className="mx-auto w-full max-w-2xl pb-8">
      <div className="chunky relative mb-4 h-[52vh] min-h-80 overflow-hidden rounded-[2rem] bg-gradient-to-b from-lime-100 to-emerald-100">
        {board.spots.map((s, i) => {
          const order = tapped.indexOf(i);
          return (
            <motion.button key={i} type="button" data-count-item onClick={() => tap(i)}
              aria-label={order >= 0 ? `Counted ${order + 1}` : `Count ${board.thing.one}`}
              className={`absolute ${big}`} style={{ left: `min(${s.x}%, calc(100% - 1.4em))`, top: `min(${s.y}%, calc(100% - 1.4em))` }}
              animate={order >= 0 ? { y: [0, -18, 0], scale: [1, 1.2, 1] } : { rotate: [0, -6, 6, 0] }}
              transition={order >= 0 ? { duration: 0.4 } : { repeat: Infinity, duration: 2.5 + i * 0.2 }}>
              <span aria-hidden>{board.thing.emoji}</span>
              {order >= 0 && (
                <span className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-ink bg-sun text-xl font-black text-ink">
                  {order + 1}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="chunky-sm rounded-2xl bg-paper px-5 py-2 text-4xl font-black tabular-nums" aria-live="polite">{tapped.length}</span>
        {all && <Button variant="good" onClick={next}>Next ➜</Button>}
      </div>
    </div>
  );
}
