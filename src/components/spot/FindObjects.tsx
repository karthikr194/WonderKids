import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { numberToWords } from '../../lib/numberWords';
import { findBoard, type FindBoard } from '../../lib/scene';
import type { Thing } from '../../data/world';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { InlinePicture } from '../ui/Visuals';
import { TotsCelebrate } from '../tots/TotsCelebrate';

const ROUNDS = 3;
const BACKGROUNDS = ['from-lime-100 to-emerald-100', 'from-sky-100 to-cyan-100', 'from-amber-100 to-orange-100', 'from-fuchsia-100 to-purple-100'];

const request = (t: { thing: Thing; count: number }) =>
  (t.count === 1 ? `the ${t.thing.name.toLowerCase()}` : `${numberToWords(t.count)} times the ${t.thing.name.toLowerCase()}`);

/** A big jumble of things: find the ones on the list. Tapping anything says its name. */
export function FindObjects({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [round, setRound] = useState(0);
  const [board, setBoard] = useState<FindBoard>(() => findBoard(phase));
  const [found, setFound] = useState<number[]>([]);
  const [slips, setSlips] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  // In the tricky phases the list shows words only; tap a word to hear it.
  const wordsOnly = phase > 13;

  const left = (t: Thing, list = found) => board.items.filter(i => i.thing.name === t.name && !list.includes(i.key)).length;
  const solved = board.targets.every(t => left(t.thing) === 0);

  const ask = useCallback(() => void speak(`Can you find ${board.targets.map(request).join(', and ')}?`, { rate: 0.9 }), [board]);
  useEffect(() => { ask(); }, [ask]);

  const deal = (n: number) => { setRound(n); setFound([]); if (n < ROUNDS) setBoard(findBoard(phase)); };

  const tap = (key: number) => {
    if (solved || found.includes(key)) return;
    const { thing } = board.items[key];
    if (board.targets.some(t => t.thing.name === thing.name)) {
      const now = [...found, key];
      setFound(now);
      onResult(true);
      if (board.targets.every(t => left(t.thing, now) === 0)) { sfx.correct(); burst(true); void speak(`${thing.name}! You found everything!`); }
      else { sfx.pop(); void speak(`${thing.name}!`); }
    } else {
      sfx.boing();
      setSlips(s => s + 1);
      setShake(key);
      setTimeout(() => setShake(null), 400);
      void speak(`That's the ${thing.name.toLowerCase()}.`);
    }
  };

  if (round >= ROUNDS) {
    return <TotsCelebrate emoji="🔎" stars={slips <= 1 ? 3 : slips <= 5 ? 2 : 1} onAgain={() => { setSlips(0); deal(0); }} onExit={onExit} />;
  }

  const size = board.cols <= 3 ? 'text-6xl sm:text-7xl' : board.cols === 4 ? 'text-5xl sm:text-6xl' : board.cols === 5 ? 'text-4xl sm:text-5xl' : 'text-4xl';
  return (
    <div className="mx-auto w-full max-w-2xl pb-10">
      <div className="mb-4"><MascotSays onSpeak={ask}>Can you find these? <span className="text-ink-soft">({round + 1}/{ROUNDS})</span></MascotSays></div>
      <div className="mb-4 flex flex-wrap justify-center gap-2" aria-label="Things to find">
        {board.targets.map(t => {
          const n = left(t.thing);
          return (
            <button key={t.thing.name} type="button" data-find={t.thing.name} onClick={() => void speak(t.thing.name, { rate: 0.85 })}
              className={`chunky-sm flex items-center gap-2 rounded-2xl px-3 py-1.5 text-lg font-black ${n ? 'bg-paper' : 'bg-good-soft'}`}>
              {!wordsOnly && <span className="text-3xl"><InlinePicture>{t.thing.emoji}</InlinePicture></span>}
              {t.thing.name}
              {n === 0 ? ' ✓' : t.count > 1 && <span className="rounded-full bg-sun px-2">{n}</span>}
            </button>
          );
        })}
      </div>
      <div className={`chunky grid rounded-[2rem] bg-gradient-to-br p-3 ${BACKGROUNDS[(phase + round) % BACKGROUNDS.length]}`}
        style={{ gridTemplateColumns: `repeat(${board.cols}, minmax(0, 1fr))` }}>
        {board.items.map(i => {
          const got = found.includes(i.key);
          return (
            <button key={i.key} type="button" data-thing={i.thing.name} onClick={() => tap(i.key)} aria-label={i.thing.name}
              className={`relative flex aspect-square items-center justify-center rounded-full leading-none ${size} ${got ? 'bg-white/70 ring-4 ring-good' : ''}`}>
              <motion.span animate={shake === i.key ? { x: [0, -8, 8, -5, 5, 0] } : got ? { scale: [1, 1.3, 1] } : {}} aria-hidden>
                <span className="block" style={{ transform: `translate(${i.dx}%, ${i.dy}%) rotate(${i.tilt}deg)` }}><InlinePicture>{i.thing.emoji}</InlinePicture></span>
              </motion.span>
              {got && <span className="absolute right-0 top-0 rounded-full bg-good px-1.5 text-base font-black text-white">✓</span>}
            </button>
          );
        })}
      </div>
      {solved && <Button size="lg" variant="good" className="mt-5" onClick={() => { if (round + 1 >= ROUNDS) sfx.win(); deal(round + 1); }}>{round + 1 >= ROUNDS ? 'Finish 🎉' : 'Next ➜'}</Button>}
    </div>
  );
}
