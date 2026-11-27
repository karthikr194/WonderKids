import { useRef, useState } from 'react';
import { Eraser, Paintbrush, Sparkles } from 'lucide-react';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { useInk } from '../ui/useInk';

const PAINTS = [
  { name: 'red', hex: '#EF4444' }, { name: 'orange', hex: '#F97316' }, { name: 'yellow', hex: '#FACC15' },
  { name: 'green', hex: '#22C55E' }, { name: 'blue', hex: '#3B82F6' }, { name: 'purple', hex: '#A855F7' },
  { name: 'pink', hex: '#EC4899' }, { name: 'brown', hex: '#92400E' }, { name: 'black', hex: '#23264A' },
];
const STAMPS = ['⭐', '❤️', '🌸', '🐞', '🦋', '🐟', '☀️', '🌈'];

/** Free painting – no right or wrong. Ollie names each colour as it's picked. */
export function FingerPaint({ onResult }: { onResult: (ok: boolean) => void }) {
  const [paint, setPaint] = useState(PAINTS[4]);
  const [mode, setMode] = useState<'brush' | 'rainbow' | 'stamp'>('brush');
  const [stamp, setStamp] = useState(STAMPS[0]);
  const hue = useRef(0);
  const strokes = useRef(0);

  const { canvas, clear } = useInk({
    width: 22,
    color: () => {
      if (mode !== 'rainbow') return paint.hex;
      hue.current = (hue.current + 6) % 360;
      return `hsl(${hue.current} 90% 55%)`;
    },
    onTap: (x, y, g) => {
      if (mode !== 'stamp') return false;
      g.font = '56px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(stamp, x, y);
      sfx.pop();
      return true;
    },
    onStroke: () => {
      // A star now and then for creating, without turning painting into a test.
      strokes.current++;
      if (strokes.current % 8 === 0) onResult(true);
    },
  });

  const choose = (p: (typeof PAINTS)[number]) => {
    setPaint(p);
    setMode(m => (m === 'stamp' ? 'brush' : m === 'rainbow' ? 'brush' : m));
    sfx.tap();
    void speak(p.name);
  };

  return (
    <div className="mx-auto w-full max-w-3xl pb-8">
      <canvas
        ref={canvas}
        data-paint-canvas
        className="chunky block h-[52vh] min-h-80 w-full touch-none rounded-[2rem] bg-white"
        aria-label="Painting paper – draw with your finger"
      />
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {PAINTS.map(p => (
          <button key={p.name} type="button" aria-label={p.name} onClick={() => choose(p)}
            className={`h-12 w-12 rounded-full border-[3px] border-ink transition-transform ${paint === p && mode === 'brush' ? 'scale-125 shadow-[0_4px_0_0_var(--color-ink)]' : ''}`}
            style={{ background: p.hex }} />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={() => { setMode('brush'); void speak('Paint'); }} aria-pressed={mode === 'brush'}
          className={`chunky-sm flex h-12 items-center gap-2 rounded-2xl px-4 font-black ${mode === 'brush' ? 'bg-accent text-white' : 'bg-paper'}`}><Paintbrush size={22} />Paint</button>
        <button type="button" onClick={() => { setMode('rainbow'); void speak('Rainbow!'); }} aria-pressed={mode === 'rainbow'}
          className={`chunky-sm flex h-12 items-center gap-2 rounded-2xl px-4 font-black ${mode === 'rainbow' ? 'bg-accent text-white' : 'bg-paper'}`}><Sparkles size={22} />Rainbow</button>
        {STAMPS.map(s => (
          <button key={s} type="button" aria-label={`Stamp ${s}`} onClick={() => { setStamp(s); setMode('stamp'); sfx.tap(); }}
            className={`chunky-sm flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${mode === 'stamp' && stamp === s ? 'bg-sun' : 'bg-paper'}`}>{s}</button>
        ))}
        <button type="button" onClick={() => { clear(); sfx.boing(); }} aria-label="Clear the paper"
          className="chunky-sm flex h-12 items-center gap-2 rounded-2xl bg-paper px-4 font-black"><Eraser size={22} />Clear</button>
      </div>
    </div>
  );
}
