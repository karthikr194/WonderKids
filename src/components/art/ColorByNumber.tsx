import { useEffect, useMemo, useState } from 'react';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { numberToWords } from '../../lib/numberWords';
import { DRAWINGS, paintHex, type ColorId, type Drawing } from '../../data/pictures';
import { DrawingLines, DrawingSvg, INK } from '../ui/DrawingSvg';
import { MascotSays } from '../ui/Mascot';
import { TotsCelebrate } from '../tots/TotsCelebrate';
import { Palette } from './Palette';

interface Spot { x: number; y: number; r: number }

/** The roomiest place to write a number in each part, away from the parts painted over it. */
function numberSpots(drawing: Drawing): Spot[] {
  const g = document.createElement('canvas').getContext('2d')!;
  const paths = drawing.parts.map(p => new Path2D(p.d));
  const grid = Array.from({ length: 66 * 66 }, (_, i) => ({ x: (i % 66) * 3 + 2, y: Math.floor(i / 66) * 3 + 2 }));
  // Which part you see at each grid point (the last one painted there).
  const top = grid.map(p => { for (let i = paths.length - 1; i >= 0; i--) if (g.isPointInPath(paths[i], p.x, p.y)) return i; return -1; });
  return paths.map((_, part) => {
    const edge = grid.filter((_p, k) => top[k] !== part);
    let best: Spot = { x: 100, y: 100, r: 0 };
    grid.forEach((p, k) => {
      if (top[k] !== part) return;
      let r = Infinity;
      for (const q of edge) {
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < r) { r = d; if (r <= best.r) return; }
      }
      best = { ...p, r };
    });
    return best;
  });
}

/** Match each number to its paint and the hidden colours appear. */
export function ColorByNumber({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const drawing = DRAWINGS[phase - 1];
  const spots = useMemo(() => numberSpots(drawing), [drawing]);
  const paints = useMemo(() => [...new Set(drawing.parts.map(p => p.color))], [drawing]);
  const [filled, setFilled] = useState<number[]>([]);
  const [paint, setPaint] = useState<ColorId>(paints[0]);
  const [slips, setSlips] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const done = filled.length === drawing.parts.length;
  const [finished, setFinished] = useState(false);
  const numberOf = (c: ColorId) => paints.indexOf(c) + 1;
  const colourDone = (c: ColorId, list = filled) => drawing.parts.every((p, i) => p.color !== c || list.includes(i));

  const say = () => void speak('Find the number, and paint it with the same number!', { rate: 0.9 });
  useEffect(() => { void speak('Find the number, and paint it with the same number!', { rate: 0.9 }); }, [drawing]);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setFinished(true), 1600);
    return () => clearTimeout(t);
  }, [done]);

  const choose = (c: ColorId) => { setPaint(c); sfx.tap(); void speak(`${numberToWords(numberOf(c))}, ${c}`); };

  const tap = (i: number) => {
    if (filled.includes(i)) return;
    const wanted = drawing.parts[i].color;
    if (wanted !== paint) {
      setSlips(s => s + 1);
      setShake(i);
      setTimeout(() => setShake(null), 400);
      sfx.boing();
      onResult(false);
      void speak(`That is number ${numberToWords(numberOf(wanted))}.`);
      return;
    }
    const now = [...filled, i];
    setFilled(now);
    onResult(true);
    if (now.length === drawing.parts.length) {
      sfx.correct();
      burst(true);
      void speak(`It's ${/^[aeiou]/.test(drawing.name) ? 'an' : 'a'} ${drawing.name}! Beautiful!`);
      return;
    }
    sfx.pop();
    if (colourDone(paint, now)) setPaint(paints.find(c => !colourDone(c, now))!);
  };

  if (finished) {
    return (
      <div>
        <div className="chunky mx-auto mb-5 w-full max-w-xs rounded-[2rem] bg-white p-3"><DrawingSvg drawing={drawing} /></div>
        <TotsCelebrate emoji="🎨" stars={slips <= 1 ? 3 : slips <= 4 ? 2 : 1} onExit={onExit}
          onAgain={() => { setFilled([]); setSlips(0); setPaint(paints[0]); setFinished(false); }} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl pb-10">
      <div className="mb-4"><MascotSays onSpeak={say}>Paint number <b>{numberOf(paint)}</b> with {paint}!</MascotSays></div>
      <div className="chunky mx-auto aspect-square w-full max-w-[min(100%,60vh)] rounded-[2rem] bg-white p-2">
        <svg viewBox="0 0 200 200" className="h-full w-full" role="group" aria-label="Picture to paint by number">
          {drawing.parts.map((p, i) => {
            const on = filled.includes(i);
            return (
              <path key={i} d={p.d} data-part={i} data-number={numberOf(p.color)} role="button" tabIndex={0}
                aria-label={on ? `${p.color}, painted` : `Number ${numberOf(p.color)}`}
                onClick={() => tap(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); } }}
                fill={on ? paintHex(p.color) : shake === i ? '#ffedd5' : '#f3f0e8'} stroke={INK} strokeWidth="3.5" strokeLinejoin="round"
                className="cursor-pointer transition-[fill] duration-200" />
            );
          })}
          <g opacity={done ? 1 : 0.35}><DrawingLines drawing={drawing} /></g>
          {spots.map((s, i) => !filled.includes(i) && (
            <text key={i} x={s.x} y={s.y} fontSize={Math.max(9, Math.min(20, s.r * 1.5))} fontWeight="800" textAnchor="middle" dominantBaseline="central"
              fill={INK} className="pointer-events-none">{numberOf(drawing.parts[i].color)}</text>
          ))}
        </svg>
      </div>
      <Palette paints={paints} value={paint} onPick={choose} numbers finished={c => colourDone(c)} />
      <p className="mt-4 text-center font-black text-ink-soft" role="status">{filled.length} of {drawing.parts.length} painted</p>
    </div>
  );
}
