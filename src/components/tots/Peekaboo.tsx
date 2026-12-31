import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { speakSequence } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { pick, sample, shuffle } from '../../lib/random';
import { at, windowed } from '../../lib/phases';
import { ANIMALS, type Animal } from '../../data/world';
import { Button } from '../ui/Button';
import { TotsCelebrate } from './TotsCelebrate';

const ROUNDS = 5;
const HIDES = ['🌳', '🌲', '🌴', '🪨', '🌻', '🏠', '🌵', '⛺', '📦'];

/** Hiding places in each phase. */
const SPOTS = [2, 2, 3, 3, 3, 4, 4, 4, 4, 6, 6, 6, 9, 9, 9];

function deal(phase: number) {
  const n = at(SPOTS, phase);
  const animals = sample(windowed(ANIMALS, phase, 15, Math.max(6, n + 2)), n);
  return { animals, hides: shuffle(HIDES).slice(0, n), target: pick(animals) };
}

/** "Where's the cow? Moo!" – tap the hiding places to find the animal. */
export function Peekaboo({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [round, setRound] = useState(0);
  const [board, setBoard] = useState(() => deal(phase));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState(false);
  const { animals, hides, target } = board;

  const ask = (a: Animal = target) => void speakSequence([{ text: `Where is the ${a.name.toLowerCase()}?`, rate: 0.9, pause: 200 }, { text: `${a.sound}!`, rate: 0.9 }]);
  useEffect(() => { ask(board.target); }, [board]);

  const peek = (i: number) => {
    if (found || open.includes(i)) return;
    const a = animals[i];
    setOpen(o => [...o, i]);
    if (a === target) {
      setFound(true);
      sfx.correct();
      burst();
      onResult(true);
      void speakSequence([{ text: `Peekaboo! You found the ${a.name.toLowerCase()}!`, rate: 0.95 }, `${a.sound}!`]);
    } else {
      sfx.boing();
      void speakSequence([{ text: `That's the ${a.name.toLowerCase()}.`, rate: 0.95 }, `${a.sound}!`]);
    }
  };

  const next = () => {
    if (round + 1 >= ROUNDS) { setRound(ROUNDS); sfx.win(); return; }
    setRound(r => r + 1);
    setOpen([]);
    setFound(false);
    setBoard(deal(phase));
  };

  if (round >= ROUNDS) {
    return <TotsCelebrate emoji="🙈" onAgain={() => { setRound(0); setOpen([]); setFound(false); setBoard(deal(phase)); }} onExit={onExit} />;
  }

  return (
    <div className="mx-auto w-full max-w-2xl pb-8">
      <button type="button" onClick={() => ask()} className="chunky-sm mx-auto mb-5 flex items-center gap-3 rounded-full bg-paper py-2 pl-2 pr-5 text-2xl font-black">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white"><Volume2 size={22} /></span>
        Where is <span className="text-4xl">{target.emoji}</span>?
      </button>
      <div className={`grid gap-4 ${animals.length === 2 || animals.length === 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {animals.map((a, i) => {
          const shown = open.includes(i);
          return (
            <button key={a.name} type="button" data-hide={a.name} onClick={() => peek(i)} aria-label={shown ? a.name : 'Hiding place'}
              className={`chunky relative flex aspect-square items-end justify-center overflow-hidden rounded-[2rem] ${shown && a === target ? 'bg-good-soft' : 'bg-accent-soft'}`}>
              <motion.span
                className="absolute text-6xl sm:text-7xl"
                initial={false}
                animate={{ y: shown ? '-60%' : '30%', opacity: shown ? 1 : 0, scale: shown ? 1.1 : 0.6 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                style={{ top: '50%' }}
                aria-hidden
              >{a.emoji}</motion.span>
              <motion.span animate={shown ? { y: '45%' } : { y: 0, rotate: [0, -3, 3, 0] }}
                transition={shown ? {} : { repeat: Infinity, duration: 2 + i * 0.3 }}
                className="relative mb-1 text-7xl sm:text-8xl" aria-hidden>{hides[i]}</motion.span>
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex items-center justify-between">
        <span className="text-xl font-black text-ink-soft">{'⭐'.repeat(round)}{'☆'.repeat(ROUNDS - round)}</span>
        {found && <Button variant="good" size="md" onClick={next}>Next ➜</Button>}
      </div>
    </div>
  );
}
