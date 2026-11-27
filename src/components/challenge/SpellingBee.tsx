import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Delete, Volume2, Lightbulb } from 'lucide-react';
import { speak, speakSequence } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { pick } from '../../lib/random';
import { CVC_WORDS, TEAM_WORDS } from '../../data/phonics';
import { SIGHT_WORDS } from '../../data/reading';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { FeedbackSheet, RoundProgress, RoundSummary } from '../ui/RoundSummary';
import type { Level } from '../../types';

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const ROUNDS = 6;

interface Word { word: string; emoji?: string; sentence: string }

function makeWord(level: Level): Word {
  if (level === 1) { const w = pick(CVC_WORDS); return { word: w.word, emoji: w.emoji, sentence: `${w.word}.` }; }
  if (level === 2 || Math.random() < 0.5) { const w = pick(TEAM_WORDS); return { word: w.word, emoji: w.emoji, sentence: `${w.word}.` }; }
  const w = pick(SIGHT_WORDS[3].filter(x => x.length >= 4));
  return { word: w, sentence: `${w}. Can you spell ${w}?` };
}

/** Hear a word, then type it on the big keyboard. */
export function SpellingBee({ level, onResult, onExit }: { level: Level; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [item, setItem] = useState(() => makeWord(level));
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<'typing' | 'right' | 'wrong'>('typing');
  const [hint, setHint] = useState(0);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<(boolean | null)[]>(() => Array(ROUNDS).fill(null));
  const [missed, setMissed] = useState(false);
  const [finished, setFinished] = useState(false);
  const seen = useRef(new Set<string>([item.word]));

  const say = useCallback(() => void speakSequence([{ text: item.word, rate: 0.75, pause: 300 }, { text: item.sentence, rate: 0.85 }]), [item]);
  useEffect(() => { if (!finished) say(); }, [say, finished]);

  const mark = (ok: boolean) => setResults(r => r.map((v, i) => (i === index ? ok : v)));

  const press = useCallback((k: string) => {
    if (state === 'right') return;
    if (state === 'wrong') setState('typing');
    sfx.tap();
    setTyped(t => (t.length < item.word.length + 3 ? t + k : t));
  }, [state, item.word.length]);
  const back = useCallback(() => { if (state !== 'right') { setTyped(t => t.slice(0, -1)); setState('typing'); } }, [state]);

  const check = useCallback(() => {
    if (!typed || state === 'right') return;
    if (typed === item.word) {
      setState('right'); sfx.correct(); burst();
      if (!missed) { onResult(true); mark(true); }
      void speakSequence([`Correct! ${item.word}.`, { text: item.word.split('').join(', '), rate: 0.8 }]);
    } else {
      setState('wrong'); sfx.wrong();
      if (!missed) { onResult(false); mark(false); }
      setMissed(true);
      void speak('Not quite. Listen again!');
    }
  }, [typed, state, item.word, missed, onResult]);

  // Physical keyboards work too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[a-z]$/i.test(e.key)) press(e.key.toLowerCase());
      else if (e.key === 'Backspace') back();
      else if (e.key === 'Enter') check();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, back, check]);

  const next = () => {
    if (index + 1 >= ROUNDS) { setFinished(true); sfx.win(); return; }
    let w = makeWord(level);
    for (let t = 0; t < 6 && seen.current.has(w.word); t++) w = makeWord(level);
    seen.current.add(w.word);
    setIndex(i => i + 1); setItem(w); setTyped(''); setState('typing'); setHint(0); setMissed(false);
  };

  if (finished) {
    return <RoundSummary correct={results.filter(r => r === true).length} total={ROUNDS}
      onAgain={() => { seen.current.clear(); setResults(Array(ROUNDS).fill(null)); setIndex(0); setFinished(false); setItem(makeWord(level)); setTyped(''); setState('typing'); setHint(0); setMissed(false); }}
      onExit={onExit} />;
  }

  return (
    <div className={`mx-auto w-full max-w-2xl ${state === 'right' ? 'pb-44 sm:pb-32' : 'pb-10'}`}>
      <RoundProgress total={ROUNDS} index={index} results={results} />
      <div className="mb-4"><MascotSays onSpeak={say}>Listen, then spell the word!</MascotSays></div>
      <div className="chunky mb-4 flex items-center justify-center gap-4 rounded-[2rem] bg-accent-soft p-4">
        {item.emoji && <span className="text-6xl" aria-hidden>{item.emoji}</span>}
        <button type="button" onClick={say} aria-label="Hear the word again" className="chunky-sm flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white"><Volume2 size={28} /></button>
        <button type="button" onClick={() => { setHint(h => Math.min(h + 1, item.word.length - 1)); sfx.tap(); }} aria-label="Show a letter"
          className="chunky-sm flex h-14 items-center gap-1.5 rounded-2xl bg-paper px-4 font-black"><Lightbulb size={22} />Hint</button>
      </div>
      <motion.div animate={state === 'wrong' ? { x: [0, -10, 10, -6, 6, 0] } : {}} className="mb-4 flex min-h-16 flex-wrap justify-center gap-2" aria-live="polite">
        {Array.from({ length: Math.max(item.word.length, typed.length) }, (_, i) => (
          <span key={i} className={`flex h-14 w-12 items-center justify-center rounded-xl border-[3px] text-3xl font-black
            ${state === 'right' ? 'border-ink bg-good-soft' : state === 'wrong' ? 'border-ink bg-oops-soft' : typed[i] ? 'border-ink bg-paper' : 'border-dashed border-ink/30'}`}>
            {typed[i] ?? (i < hint ? <span className="text-ink/30">{item.word[i]}</span> : '')}
          </span>
        ))}
      </motion.div>
      <div className="flex flex-col items-center gap-1.5" role="group" aria-label="Keyboard">
        {ROWS.map((row, r) => (
          <div key={r} className="flex gap-1 sm:gap-1.5">
            {row.split('').map(k => (
              <button key={k} type="button" data-key={k} onClick={() => press(k)}
                className="chunky-sm h-12 w-[8.4vw] max-w-12 rounded-xl bg-paper text-xl font-black sm:h-14 sm:text-2xl">{k}</button>
            ))}
            {r === 2 && <button type="button" aria-label="Delete" onClick={back} className="chunky-sm flex h-12 w-14 items-center justify-center rounded-xl bg-paper sm:h-14"><Delete size={22} /></button>}
          </div>
        ))}
      </div>
      <Button size="lg" variant="good" className="mt-4" disabled={!typed || state === 'right'} onClick={check}>Check spelling</Button>
      <FeedbackSheet show={state === 'right'} tone="good" title={`${item.word} – well spelled!`}
        action={<Button size="lg" variant="good" className="sm:w-56" onClick={next}>{index + 1 >= ROUNDS ? 'Finish 🎉' : 'Next ➜'}</Button>} />
    </div>
  );
}
