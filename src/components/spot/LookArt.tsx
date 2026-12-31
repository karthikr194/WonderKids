import { drawingById } from '../../data/pictures';
import { DrawingArt } from '../ui/DrawingSvg';
import type { Look } from '../../lib/scene';

/** One picture with its changes, drawn on a 200 × 200 sheet inside an <svg>. */
export function LookArt({ look }: { look: Look }) {
  const s = look.scale ?? 1;
  return (
    <g transform={`translate(100 100) scale(${look.flip ? -s : s} ${s}) translate(-100 -100)`}>
      <DrawingArt drawing={drawingById(look.id)} swap={look.swap} />
    </g>
  );
}
