import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { RoundProgress, RoundSummary } from '../ui/RoundSummary';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { shuffle } from '../../lib/random';

export interface LabItem { name: string; emoji: string; result: boolean; why: string }
export type Phase = 'predict' | 'testing' | 'done';

/**
 * "Predict, then test": the child guesses (yes/no), the experiment runs as an animation, and the
 * result is explained. Used by Sink or Float, Magnets and Circuits.
 */
export function PredictTest({ items, question, yes, no, intro, scene, rounds = 6, onResult, onExit }: {
  items: LabItem[];
  question: (item: LabItem) => string;
  yes: string;
  no: string;
  intro: string;
  /** Draws the experiment for this item and phase. */
  scene: (item: LabItem, phase: Phase) => ReactNode;
  rounds?: number;
  onResult: (ok: boolean) => void;
  onExit: () => void;
}) {
  const deal = () => shuffle(items).slice(0, rounds);
  const [order, setOrder] = useState(deal);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('predict');
  const [guess, setGuess] = useState<boolean | null>(null);
  const [results, setResults] = useState<(boolean | null)[]>(Array(rounds).fill(null));
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { void speak(intro); }, [intro]);

  if (index >= order.length) {
    return <RoundSummary correct={results.filter(Boolean).length} total={order.length} onExit={onExit}
      onAgain={() => { setOrder(deal()); setIndex(0); setPhase('predict'); setGuess(null); setResults(Array(rounds).fill(null)); }} />;
  }
  const item = order[index];

  const predict = (g: boolean) => {
    setGuess(g);
    setPhase('testing');
    sfx.tap();
    timer.current = setTimeout(() => {
      const ok = g === item.result;
      setPhase('done');
      onResult(ok);
      setResults(r => r.map((v, i) => (i === index ? ok : v)));
      if (ok) { sfx.correct(); burst(); } else sfx.wrong();
      void speak(`${ok ? 'Good prediction!' : 'Surprise!'} ${item.why}`);
    }, 1500);
  };
  const next = () => { setIndex(i => i + 1); setPhase('predict'); setGuess(null); };

  return (
    <div className="mx-auto w-full max-w-xl pb-10 text-center">
      <RoundProgress total={order.length} index={index} results={results} />
      <div className="mb-4 text-left"><MascotSays onSpeak={() => void speak(question(item))}>{question(item)}</MascotSays></div>
      <div className="chunky mb-4 overflow-hidden rounded-[2rem] bg-paper p-4">{scene(item, phase)}</div>
      <p className="mb-3 text-2xl font-black">{item.emoji} {item.name}</p>
      {phase === 'predict' && (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="good" size="lg" onClick={() => predict(true)}>{yes}</Button>
          <Button variant="sun" size="lg" onClick={() => predict(false)}>{no}</Button>
        </div>
      )}
      {phase === 'testing' && <p className="text-xl font-black" role="status">🔬 Testing… you said “{guess ? yes : no}”</p>}
      {phase === 'done' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <p className={`mb-1 text-2xl font-black ${guess === item.result ? 'text-good' : 'text-oops'}`} role="status">
            {item.result ? yes : no}! {guess === item.result ? '✅ You predicted it.' : '🤔 Not what you predicted.'}
          </p>
          <p className="mb-4 font-semibold text-ink-soft">{item.why}</p>
          <Button variant="good" size="lg" onClick={next}>{index + 1 >= order.length ? 'Finish 🎉' : 'Next ➜'}</Button>
        </motion.div>
      )}
    </div>
  );
}
