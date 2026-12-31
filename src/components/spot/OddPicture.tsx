import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { oddBoard } from '../../lib/scene';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { RoundProgress, RoundSummary } from '../ui/RoundSummary';
import { LookArt } from './LookArt';

const ROUNDS = 6;
const ASK = 'One picture is different. Can you find it?';
const WHY = { other: 'It is a different thing!', colour: 'It has a different colour!', size: 'It is smaller!', turn: 'It looks the other way!', gone: '' };

/** A board of the same picture, with one that is not quite the same. */
export function OddPicture({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [index, setIndex] = useState(0);
  const [board, setBoard] = useState(() => oddBoard(phase));
  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [results, setResults] = useState<(boolean | null)[]>(() => Array(ROUNDS).fill(null));
  useEffect(() => { void speak(ASK, { rate: 0.9 }); }, []);

  const mark = (ok: boolean) => { onResult(ok); setResults(r => r.map((v, i) => (i === index ? ok : v))); };
  const deal = (n: number) => { setIndex(n); setBoard(oddBoard(phase)); setWrong([]); setSolved(false); };

  const tap = (i: number) => {
    if (solved || wrong.includes(i)) return;
    if (i === board.odd) {
      if (!wrong.length) mark(true);
      setSolved(true);
      sfx.correct();
      burst();
      void speak(`Yes! ${WHY[board.change]}`);
    } else {
      if (!wrong.length) mark(false);
      setWrong(w => [...w, i]);
      sfx.wrong();
      void speak('That one is the same as the others. Look again!');
    }
  };

  if (index >= ROUNDS) {
    return <RoundSummary correct={results.filter(Boolean).length} total={ROUNDS} onAgain={() => { setResults(Array(ROUNDS).fill(null)); deal(0); }} onExit={onExit} />;
  }
  const n = board.looks.length;
  const cols = n === 3 ? 3 : n === 4 ? 2 : n <= 9 ? 3 : n <= 20 ? 4 : 5;
  return (
    <div className="mx-auto w-full max-w-xl pb-10">
      <RoundProgress total={ROUNDS} index={index} results={results} />
      <div className="mb-4"><MascotSays onSpeak={() => void speak(ASK)}>{solved ? WHY[board.change] : ASK}</MascotSays></div>
      <div className="grid gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {board.looks.map((look, i) => (
          <motion.button key={`${index}-${i}`} type="button" data-odd={i === board.odd || undefined} onClick={() => tap(i)} aria-label={`Picture ${i + 1}`}
            animate={wrong.includes(i) ? { x: [0, -6, 6, -4, 4, 0] } : solved && i === board.odd ? { scale: [1, 1.12, 1] } : {}}
            className={`chunky-sm aspect-square rounded-2xl p-1.5 ${solved && i === board.odd ? 'bg-good-soft' : wrong.includes(i) ? 'bg-oops-soft opacity-60' : 'bg-white'}`}>
            <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden><LookArt look={look} /></svg>
          </motion.button>
        ))}
      </div>
      {solved && <Button size="lg" variant="good" className="mt-5" onClick={() => { if (index + 1 >= ROUNDS) sfx.win(); deal(index + 1); }}>{index + 1 >= ROUNDS ? 'Finish 🎉' : 'Next ➜'}</Button>}
    </div>
  );
}
