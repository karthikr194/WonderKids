import { Check } from 'lucide-react';
import { paintHex, type ColorId } from '../../data/pictures';

/** Big paint pots. `numbers` puts a number on each one, for colour-by-number. */
export function Palette({ paints, value, onPick, numbers = false, finished }: {
  paints: readonly ColorId[]; value: ColorId; onPick: (c: ColorId) => void; numbers?: boolean; finished?: (c: ColorId) => boolean;
}) {
  return (
    <div className={`mx-auto mt-5 w-fit gap-2.5 ${paints.length > 6 ? 'grid grid-cols-6' : 'flex flex-wrap justify-center'}`} role="group" aria-label="Paints">
      {paints.map((c, i) => (
        <button key={c} type="button" data-paint={c} aria-label={numbers ? `${i + 1}: ${c}` : c} aria-pressed={c === value} onClick={() => onPick(c)}
          className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full border-[3px] border-ink text-2xl font-black text-ink transition-transform
            ${c === value ? 'scale-115 shadow-[0_4px_0_0_var(--color-ink)] ring-4 ring-sun' : ''}`}
          style={{ background: paintHex(c) }}>
          {numbers && (finished?.(c) ? <Check size={26} strokeWidth={4} /> : i + 1)}
        </button>
      ))}
    </div>
  );
}
