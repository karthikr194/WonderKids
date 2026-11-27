import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Eraser, Check, ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';
import { playPhoneme, speak, speakSequence } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { maskOf, scoreTrace, type TraceScore } from '../../lib/trace';
import { LETTER_SOUNDS } from '../../data/phonics';
import { Button } from '../ui/Button';
import { useInk } from '../ui/useInk';
import type { Level } from '../../types';

const SETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  lower: 'abcdefghijklmnopqrstuvwxyz'.split(''),
  numbers: '0123456789'.split(''),
} as const;
type SetId = keyof typeof SETS;
const FONT = (px: number) => `700 ${px}px "Fredoka Variable", "Fredoka", system-ui, sans-serif`;

/** Trace over a big letter with your finger, then Ollie checks how well you followed it. */
export function LetterTrace({ level, onResult }: { level: Level; onResult: (ok: boolean) => void }) {
  const [set, setSet] = useState<SetId>(level === 1 ? 'upper' : 'lower');
  const [i, setI] = useState(0);
  const [score, setScore] = useState<TraceScore | null>(null);
  const [inked, setInked] = useState(false);
  const guide = useRef<HTMLCanvasElement>(null);
  const char = SETS[set][i % SETS[set].length];
  const brush = 26;
  const { canvas, clear } = useInk({ color: '#4d96ff', width: brush, onStroke: () => setInked(true) });

  // Draw the faint guide letter, sized to the canvas.
  const drawGuide = useCallback(() => {
    const c = guide.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = c.getBoundingClientRect();
    c.width = Math.round(width * dpr); c.height = Math.round(height * dpr);
    const g = c.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);
    const px = Math.min(height * 0.82, width * 0.8);
    g.font = FONT(px);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(35,38,74,0.10)';
    g.fillText(char, width / 2, height / 2 + px * 0.04);
    g.setLineDash([10, 12]);
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(35,38,74,0.45)';
    g.strokeText(char, width / 2, height / 2 + px * 0.04);
  }, [char]);

  useEffect(() => {
    void document.fonts?.ready.then(drawGuide);
    drawGuide();
    const ro = new ResizeObserver(drawGuide);
    if (guide.current) ro.observe(guide.current);
    return () => ro.disconnect();
  }, [drawGuide]);

  const announce = useCallback(() => {
    const p = LETTER_SOUNDS.find(l => l.id === char.toLowerCase());
    if (p) void speakSequence([{ text: `Trace the letter ${char.toUpperCase()}.`, rate: 0.9, pause: 150 }]).then(() => playPhoneme(p.id, p.say));
    else void speak(`Trace the number ${char}.`, { rate: 0.9 });
  }, [char]);

  useEffect(() => { clear(); setScore(null); setInked(false); announce(); }, [char, clear, announce]);

  const check = () => {
    const ink = canvas.current, gd = guide.current;
    if (!ink || !gd) return;
    const w = ink.width, h = ink.height;
    // letter mask + a widened copy (ink just outside the edge is fine)
    const make = (widen: number) => {
      const m = document.createElement('canvas');
      m.width = w; m.height = h;
      const g = m.getContext('2d')!;
      const dpr = w / ink.getBoundingClientRect().width;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { width, height } = ink.getBoundingClientRect();
      const px = Math.min(height * 0.82, width * 0.8);
      g.font = FONT(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000';
      g.fillText(char, width / 2, height / 2 + px * 0.04);
      if (widen) { g.lineWidth = widen; g.lineJoin = 'round'; g.strokeStyle = '#000'; g.strokeText(char, width / 2, height / 2 + px * 0.04); }
      return maskOf(g, w, h);
    };
    const s = scoreTrace(make(0), make(brush * 1.6), maskOf(ink.getContext('2d')!, w, h));
    setScore(s);
    onResult(s.stars > 0);
    if (s.stars > 0) {
      sfx.correct(); burst(s.stars === 3);
      void speak(s.stars === 3 ? 'Perfect tracing!' : s.stars === 2 ? 'Great tracing!' : 'Good job! Keep practising.');
    } else {
      sfx.wrong();
      void speak(s.coverage < 0.55 ? 'Let’s trace the whole letter. Follow the dotted line.' : 'Try to stay inside the lines.');
    }
  };

  const go = (d: number) => setI(n => (n + d + SETS[set].length) % SETS[set].length);

  return (
    <div className="mx-auto w-full max-w-xl pb-10">
      <div className="mb-4 flex justify-center gap-2">
        {(Object.keys(SETS) as SetId[]).map(id => (
          <button key={id} type="button" onClick={() => { setSet(id); setI(0); }}
            className={`chunky-sm rounded-full px-4 py-2 font-black ${set === id ? 'bg-accent text-white' : 'bg-paper'}`}>
            {id === 'upper' ? 'ABC' : id === 'lower' ? 'abc' : '123'}
          </button>
        ))}
      </div>
      <div className="chunky relative aspect-square w-full overflow-hidden rounded-[2rem] bg-white">
        <canvas ref={guide} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
        <canvas ref={canvas} data-trace-canvas aria-label={`Trace ${char} here`} className="absolute inset-0 h-full w-full touch-none" />
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button type="button" aria-label="Previous letter" onClick={() => go(-1)} className="chunky-sm flex h-12 w-12 items-center justify-center rounded-full bg-paper"><ChevronLeft /></button>
        <button type="button" onClick={announce} className="chunky-sm flex h-12 items-center gap-2 rounded-2xl bg-paper px-4 font-black"><Volume2 size={20} />{char}</button>
        <button type="button" onClick={() => { clear(); setScore(null); setInked(false); }} className="chunky-sm flex h-12 items-center gap-2 rounded-2xl bg-paper px-4 font-black"><Eraser size={20} />Clear</button>
        <button type="button" aria-label="Next letter" onClick={() => go(1)} className="chunky-sm flex h-12 w-12 items-center justify-center rounded-full bg-paper"><ChevronRight /></button>
      </div>
      <Button size="lg" variant="good" className="mt-4" disabled={!inked} onClick={check}><Check className="mr-2 inline" />Check my tracing</Button>
      {score && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className={`chunky-sm mt-4 rounded-2xl p-4 text-center ${score.stars ? 'bg-good-soft' : 'bg-oops-soft'}`} role="status">
          <p className="text-3xl">{score.stars ? '⭐'.repeat(score.stars) + '☆'.repeat(3 - score.stars) : '✏️'}</p>
          <p className="font-bold">
            {score.stars ? `You traced ${Math.round(score.coverage * 100)}% of the letter!` : score.coverage < 0.55 ? 'Trace all of the dotted letter.' : 'Try to stay on the letter.'}
          </p>
          {score.stars > 0 && <Button size="sm" className="mt-2" onClick={() => go(1)}>Next letter ➜</Button>}
        </motion.div>
      )}
    </div>
  );
}
