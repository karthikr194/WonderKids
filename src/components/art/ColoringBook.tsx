import { useEffect, useState } from 'react';
import { Eraser, Undo2 } from 'lucide-react';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { DRAWINGS, PAINTS, paintHex, type ColorId } from '../../data/pictures';
import { Button } from '../ui/Button';
import { DrawingLines, INK } from '../ui/DrawingSvg';
import { Palette } from './Palette';
import { MascotSays } from '../ui/Mascot';
import { TotsCelebrate } from '../tots/TotsCelebrate';
import type { Profile } from '../../types';

type Fills = (ColorId | null)[];
const ALL_PAINTS = PAINTS.map(p => p.id);

function readFills(key: string, count: number): Fills {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    const list = Array.isArray(saved) ? saved : [];
    return Array.from({ length: count }, (_, i) => ALL_PAINTS.find(p => p === list[i]) ?? null);
  } catch { return Array(count).fill(null); }
}

/** Pick a paint, tap a part of the picture. Any colour is right! The page is kept for next time. */
export function ColoringBook({ phase, user, onResult, onExit }: {
  phase: number; user: Profile; onResult: (ok: boolean) => void; onExit: () => void;
}) {
  const drawing = DRAWINGS[phase - 1];
  const key = `wonderkids:colouring:${user.id ?? 'original'}:${drawing.id}`;
  const [fills, setFills] = useState<Fills>(() => readFills(key, drawing.parts.length));
  const [past, setPast] = useState<Fills[]>([]);
  const [paint, setPaint] = useState<ColorId>('red');
  const [finished, setFinished] = useState(false);
  const coloured = fills.filter(Boolean).length;

  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(fills)); } catch { /* not kept, that's fine */ } }, [key, fills]);
  useEffect(() => { void speak(`Let's colour the ${drawing.name}! Pick a paint, then tap the picture.`, { rate: 0.9 }); }, [drawing]);

  const change = (next: Fills) => { setPast(p => [...p, fills]); setFills(next); };
  const fill = (i: number) => {
    sfx.pop();
    // Tapping again with the same paint wipes it off.
    change(fills.map((c, k) => (k === i ? (c === paint ? null : paint) : c)));
  };
  const finish = () => {
    setFinished(true);
    onResult(true);
    sfx.win();
    burst(true);
    void speak(`What a beautiful ${drawing.name}!`);
  };

  const picture = (
    <svg viewBox="0 0 200 200" className="h-full w-full" role="group" aria-label={`${drawing.name} to colour`}>
      {drawing.parts.map((p, i) => (
        <path key={i} d={p.d} data-part={i} role="button" tabIndex={0} aria-label={`Part ${i + 1}, ${fills[i] ?? 'not coloured'}`}
          onClick={() => fill(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fill(i); } }}
          fill={fills[i] ? paintHex(fills[i]) : '#fff'} stroke={INK} strokeWidth="4" strokeLinejoin="round" className="cursor-pointer transition-[fill] duration-200" />
      ))}
      <DrawingLines drawing={drawing} />
    </svg>
  );

  if (finished) {
    return (
      <div>
        <div className="chunky pointer-events-none mx-auto mb-5 aspect-square w-full max-w-xs rounded-[2rem] bg-white p-3">{picture}</div>
        <TotsCelebrate emoji="🖍️" stars={coloured === fills.length ? 3 : 2} onExit={onExit}
          onAgain={() => { setFills(fills.map(() => null)); setPast([]); setFinished(false); }} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl pb-10">
      <div className="mb-4"><MascotSays onSpeak={() => void speak(`Colour the ${drawing.name} any way you like!`)}>Colour the {drawing.name} any way you like!</MascotSays></div>
      <div className="chunky mx-auto aspect-square w-full max-w-[min(100%,56vh)] rounded-[2rem] bg-white p-3">{picture}</div>
      <Palette paints={ALL_PAINTS} value={paint} onPick={c => { setPaint(c); sfx.tap(); void speak(c); }} />
      <div className="mt-5 flex items-center justify-center gap-3">
        <button type="button" disabled={!past.length} onClick={() => { setFills(past[past.length - 1]); setPast(p => p.slice(0, -1)); sfx.tap(); }}
          className="chunky-sm flex h-14 items-center gap-2 rounded-2xl bg-paper px-4 font-black disabled:opacity-40"><Undo2 size={20} />Undo</button>
        <button type="button" disabled={!coloured} onClick={() => { change(fills.map(() => null)); sfx.boing(); }}
          className="chunky-sm flex h-14 items-center gap-2 rounded-2xl bg-paper px-4 font-black disabled:opacity-40"><Eraser size={20} />Clear</button>
        <Button variant="good" className="whitespace-nowrap" disabled={coloured < Math.min(3, fills.length)} onClick={finish}>Done!</Button>
      </div>
    </div>
  );
}
