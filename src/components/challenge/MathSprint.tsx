import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Timer, Trophy } from 'lucide-react';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst, fireworks } from '../../lib/confetti';
import { pick, randInt, withDistractors } from '../../lib/random';
import { Button } from '../ui/Button';
import type { Level, Profile } from '../../types';

const SECONDS = 60;

interface Sum { text: string; answer: number; options: number[] }

function makeSum(level: Level): Sum {
  const top = level === 1 ? 10 : level === 2 ? 20 : 50;
  const kind = pick(level === 1 ? ['+', '-'] : ['+', '-', 'missing']);
  let text: string, answer: number;
  if (kind === '+') { const a = randInt(0, top - 1); const b = randInt(1, top - a); text = `${a} + ${b}`; answer = a + b; }
  else if (kind === '-') { const a = randInt(2, top); const b = randInt(1, a); text = `${a} − ${b}`; answer = a - b; }
  else { const a = randInt(1, top - 1); const total = randInt(a + 1, top); text = `${a} + ? = ${total}`; answer = total - a; }
  const pool = Array.from({ length: top + 6 }, (_, i) => i).filter(x => Math.abs(x - answer) <= 4);
  return { text, answer, options: withDistractors(answer, pool, 4) };
}

const bestKey = (id: string, level: Level) => `wonderkids:sprint-best:${id}:${level}`;
const readBest = (k: string) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };

/** As many sums as you can in 60 seconds. Beat your best score! */
export function MathSprint({ level, user, onResult }: { level: Level; user: Profile; onResult: (ok: boolean) => void }) {
  const key = bestKey(user.id ?? 'original', level);
  const [phase, setPhase] = useState<'ready' | 'go' | 'done'>('ready');
  const [left, setLeft] = useState(SECONDS);
  const [sum, setSum] = useState<Sum>(() => makeSum(level));
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const [best, setBest] = useState(() => readBest(key));
  const [newBest, setNewBest] = useState(false);
  const scoreRef = useRef(0);

  useEffect(() => {
    if (phase !== 'go') return;
    const t = setInterval(() => setLeft(s => s - 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'go' || left > 0) return;
    setPhase('done');
    const final = scoreRef.current;
    if (final > best) {
      setBest(final); setNewBest(true); fireworks(); sfx.win();
      try { localStorage.setItem(key, String(final)); } catch { /* fine */ }
      void speak(`Time's up! New best score: ${final}!`);
    } else void speak(`Time's up! You scored ${final}.`);
  }, [left, phase, best, key]);

  const start = () => {
    setScore(0); scoreRef.current = 0; setMisses(0); setLeft(SECONDS); setNewBest(false);
    setSum(makeSum(level)); setPhase('go'); sfx.tap();
  };

  const answer = (n: number) => {
    if (phase !== 'go') return;
    if (n === sum.answer) {
      sfx.correct(); onResult(true);
      scoreRef.current += 1; setScore(scoreRef.current);
      if (scoreRef.current % 5 === 0) burst();
      setSum(makeSum(level));
    } else {
      sfx.wrong(); onResult(false); setMisses(m => m + 1); setShake(n);
      setTimeout(() => setShake(null), 400);
    }
  };

  if (phase === 'ready' || phase === 'done') {
    return (
      <div className="chunky mx-auto max-w-md rounded-[2.5rem] bg-paper p-7 text-center">
        <div className="mb-2 text-6xl" aria-hidden>{phase === 'done' ? (newBest ? '🏆' : '⏱️') : '🏃'}</div>
        <h2 className="mb-2 text-3xl font-black">{phase === 'done' ? `You scored ${score}!` : 'Math Sprint'}</h2>
        <p className="mb-1 font-bold text-ink-soft">
          {phase === 'done' ? (newBest ? 'That’s a new best score!' : `${misses} ${misses === 1 ? 'slip' : 'slips'} – try to beat ${best}!`) : `Answer as many sums as you can in ${SECONDS} seconds.`}
        </p>
        <p className="mb-6 flex items-center justify-center gap-1.5 font-black text-accent-deep"><Trophy size={18} /> Best: {best}</p>
        <Button size="lg" variant="good" onClick={start}>{phase === 'done' ? 'Race again' : 'Ready, set, go!'}</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl pb-10">
      <div className="mb-4 flex items-center gap-3">
        <span className={`chunky-sm flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xl font-black tabular-nums ${left <= 10 ? 'bg-oops text-white' : 'bg-paper'}`}><Timer size={20} />{left}s</span>
        <div className="chunky-sm h-5 flex-1 overflow-hidden rounded-full bg-paper">
          <div className="h-full rounded-full bg-accent transition-all duration-1000 ease-linear" style={{ width: `${(left / SECONDS) * 100}%` }} />
        </div>
        <span className="chunky-sm rounded-2xl bg-sun px-3 py-2 text-xl font-black tabular-nums" aria-live="polite">⭐ {score}</span>
      </div>
      <motion.div key={sum.text + score} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="chunky mb-5 rounded-[2rem] bg-accent-soft py-10 text-center text-6xl font-black tabular-nums sm:text-7xl">{sum.text}</motion.div>
      <div className="grid grid-cols-2 gap-3">
        {sum.options.map(n => (
          <motion.button key={n} type="button" data-option={n} onClick={() => answer(n)}
            animate={shake === n ? { x: [0, -8, 8, -6, 6, 0] } : {}}
            className="chunky min-h-20 rounded-3xl bg-paper text-4xl font-black tabular-nums hover:bg-accent-soft">{n}</motion.button>
        ))}
      </div>
    </div>
  );
}
