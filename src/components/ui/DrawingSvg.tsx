import { paintHex, type ColorId, type Drawing } from '../../data/pictures';

export const INK = '#23264a';

/** The ink details (eyes, smiles, strings) of a drawing. */
export const DrawingLines = ({ drawing }: { drawing: Drawing }) => (
  <g className="pointer-events-none">
    {drawing.lines.map((l, i) => (
      <path key={i} d={l.d} fill={l.fill ? INK : 'none'} stroke={INK} strokeWidth={l.fill ? 0 : 4} strokeLinecap="round" strokeLinejoin="round" />
    ))}
  </g>
);

/** A drawing on its 200 × 200 sheet, for use inside an <svg>. `swap` repaints one colour as another. */
export const DrawingArt = ({ drawing, plain = false, swap }: { drawing: Drawing; plain?: boolean; swap?: { from: ColorId; to: ColorId } }) => (
  <g>
    {drawing.parts.map((p, i) => (
      <path key={i} d={p.d} fill={plain ? '#fff' : paintHex(swap?.from === p.color ? swap.to : p.color)} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    ))}
    <DrawingLines drawing={drawing} />
  </g>
);

export const DrawingSvg = ({ className = '', ...art }: Parameters<typeof DrawingArt>[0] & { className?: string }) => (
  <svg viewBox="0 0 200 200" className={className} aria-hidden><DrawingArt {...art} /></svg>
);
