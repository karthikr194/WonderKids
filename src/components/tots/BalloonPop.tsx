import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { playPhoneme, speak, speakSequence } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { pick } from '../../lib/random';
import { at, windowed } from '../../lib/phases';
import { numberToWords } from '../../lib/numberWords';
import { LETTER_SOUNDS, TEACHING_ORDER } from '../../data/phonics';
import { TotsCelebrate } from './TotsCelebrate';

const COLOURS = [
  { name: 'red', hex: '#EF4444' }, { name: 'blue', hex: '#3B82F6' }, { name: 'green', hex: '#22C55E' },
  { name: 'yellow', hex: '#FACC15' }, { name: 'orange', hex: '#F97316' }, { name: 'purple', hex: '#A855F7' },
  { name: 'pink', hex: '#EC4899' },
];
const LETTERS = TEACHING_ORDER.map(l => l.id);
/** What to pop: colours first (phases 1–5), then letters (6–10), then numbers (11–15). */
const NUMBERS_TO = [3, 5, 7, 9, 20];
const GOALS = [4, 5, 5, 6, 7, 5, 6, 6, 7, 8, 5, 6, 7, 8, 10];

interface Balloon { id: number; colour: (typeof COLOURS)[number]; text?: string; x: number; dur: number; popped?: boolean }

interface Target { kind: 'colour' | 'letter' | 'number'; value: string }

/** Everything that can appear on or as a balloon in this phase. */
function choicesFor(phase: number): string[] {
  if (phase <= 5) return COLOURS.slice(0, phase + 2).map(c => c.name);
  if (phase <= 10) return windowed(LETTERS, phase - 5, 5, 8);
  const top = at(NUMBERS_TO, phase - 10);
  return Array.from({ length: top }, (_, i) => String(i + 1)).slice(-10);
}
function newTarget(phase: number): Target {
  return { kind: phase <= 5 ? 'colour' : phase <= 10 ? 'letter' : 'number', value: pick(choicesFor(phase)) };
}

/** Balloons float up; pop the ones Ollie asks for. Popping any balloon names it – no "wrong" for toddlers. */
export function BalloonPop({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [target, setTarget] = useState<Target>(() => newTarget(phase));
  const [balloons, setBalloons] = useState<Balloon[]>([]);
  const [score, setScore] = useState(0);
  const nextId = useRef(0);
  const GOAL = at(GOALS, phase);
  const done = score >= GOAL;

  const ask = useCallback(() => {
    if (target.kind === 'colour') void speak(`Pop the ${target.value} balloons!`, { rate: 0.9 });
    else if (target.kind === 'number') void speak(`Pop the number ${numberToWords(Number(target.value))}!`, { rate: 0.9 });
    else {
      const p = LETTER_SOUNDS.find(l => l.id === target.value)!;
      void speakSequence([{ text: `Pop the letter ${target.value.toUpperCase()}!`, rate: 0.9, pause: 150 }]).then(() => playPhoneme(p.id, p.say));
    }
  }, [target]);

  useEffect(() => { ask(); }, [ask]);

  // Release balloons, making sure plenty of them are the target.
  useEffect(() => {
    if (done) return;
    const spawn = () => {
      setBalloons(bs => {
        if (bs.filter(b => !b.popped).length >= 7) return bs;
        const wantTarget = Math.random() < 0.45;
        const colour = target.kind === 'colour' && wantTarget
          ? COLOURS.find(c => c.name === target.value)!
          : pick(COLOURS.filter(c => target.kind !== 'colour' || (c.name !== target.value && choicesFor(phase).includes(c.name))));
        const text = target.kind === 'colour' ? undefined
          : wantTarget ? target.value : pick(choicesFor(phase).filter(l => l !== target.value));
        return [...bs, { id: nextId.current++, colour, text, x: 6 + Math.random() * 74, dur: 6 + Math.random() * 3 }];
      });
    };
    spawn();
    const t = setInterval(spawn, 1100);
    return () => clearInterval(t);
  }, [target, done, phase]);

  const pop = (b: Balloon) => {
    if (b.popped) return;
    sfx.pop();
    setBalloons(bs => bs.map(x => (x.id === b.id ? { ...x, popped: true } : x)));
    setTimeout(() => setBalloons(bs => bs.filter(x => x.id !== b.id)), 450);
    const hit = target.kind === 'colour' ? b.colour.name === target.value : b.text === target.value;
    if (target.kind === 'letter' && b.text) {
      const p = LETTER_SOUNDS.find(l => l.id === b.text)!;
      void playPhoneme(p.id, p.say);
    } else if (b.text) void speak(numberToWords(Number(b.text)));
    else void speak(b.colour.name, { rate: 0.95 });
    if (hit) {
      onResult(true);
      setScore(s => {
        const n = s + 1;
        if (n >= GOAL) { burst(true); sfx.win(); void speak('Hooray! You popped them all!'); }
        return n;
      });
    }
  };

  const again = () => {
    setBalloons([]);
    setScore(0);
    setTarget(newTarget(phase));
  };

  if (done) return <TotsCelebrate emoji="🎈" onAgain={again} onExit={onExit} />;

  const targetColour = target.kind === 'colour' ? COLOURS.find(c => c.name === target.value)! : undefined;

  return (
    <div className="mx-auto w-full max-w-2xl pb-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <button type="button" onClick={ask} className="chunky-sm flex shrink-0 items-center gap-3 rounded-full bg-paper py-2 pl-2 pr-5 text-xl font-black">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white"><Volume2 size={22} /></span>
          Pop
          {targetColour
            ? <span className="h-9 w-9 rounded-full border-[3px] border-ink" style={{ background: targetColour.hex }} aria-label={targetColour.name} />
            : <span className="text-3xl">{target.kind === 'letter' ? target.value.toUpperCase() + target.value : target.value}</span>}
        </button>
        <div className="flex flex-wrap justify-end gap-x-1" aria-label={`${score} of ${GOAL}`}>
          {Array.from({ length: GOAL }, (_, i) => (
            <span key={i} className={`text-2xl transition-transform ${i < score ? 'scale-110' : 'opacity-25 grayscale'}`}>⭐</span>
          ))}
        </div>
      </div>

      <div className="chunky relative h-[62vh] min-h-96 overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-200 to-sky-50">
        <span className="pointer-events-none absolute left-6 top-6 text-5xl opacity-80" aria-hidden>☁️</span>
        <span className="pointer-events-none absolute right-10 top-20 text-4xl opacity-70" aria-hidden>☁️</span>
        <AnimatePresence>
          {balloons.map(b => (
            <motion.button
              key={b.id}
              type="button"
              data-balloon={b.colour.name}
              data-letter={b.text}
              data-popped={b.popped ? "" : undefined}
              aria-label={b.text ? `Balloon ${b.text}` : `${b.colour.name} balloon`}
              initial={{ top: '100%' }}
              animate={{ top: '-30%' }}
              exit={{ scale: 1.6, opacity: 0, transition: { duration: 0.25 } }}
              transition={{ duration: b.dur, ease: 'linear' }}
              onAnimationComplete={() => setBalloons(bs => bs.filter(x => x.id !== b.id))}
              onPointerDown={() => pop(b)}
              className="absolute w-20 sm:w-24"
              style={{ left: `${b.x}%` }}
            >
              {b.popped ? (
                <span className="block text-6xl" aria-hidden>💥</span>
              ) : (
                <svg viewBox="0 0 60 90" className="drop-shadow-md" aria-hidden>
                  <path d="M30 4 C48 4 56 20 56 34 C56 52 40 64 30 66 C20 64 4 52 4 34 C4 20 12 4 30 4 Z" fill={b.colour.hex} stroke="#23264a" strokeWidth="3" />
                  <ellipse cx="20" cy="22" rx="6" ry="10" fill="white" opacity="0.45" />
                  <path d="M27 66 L33 66 L30 72 Z" fill="#23264a" />
                  <path d="M30 72 Q24 80 30 88" stroke="#23264a" strokeWidth="2" fill="none" />
                  {b.text && <text x="30" y="44" textAnchor="middle" fontSize="28" fontWeight="900" fill="white" stroke="#23264a" strokeWidth="1.5">{b.text}</text>}
                </svg>
              )}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

