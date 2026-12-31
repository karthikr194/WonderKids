import { Button } from './Button';
import { useFinishPhase } from '../phaseContext';

/** For activities without a score screen: finishes the phase once `stars` is set and offers the next one. */
export function PhaseDone({ stars, title }: { stars: number | null; title: string }) {
  const run = useFinishPhase(stars);
  if (!stars || !run) return null;
  return (
    <div className="chunky-sm mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-good-soft p-4" role="status">
      <p className="text-xl font-black">{'⭐'.repeat(stars)} {title}</p>
      {run.next && <Button variant="good" onClick={run.next}>Next phase ➜</Button>}
    </div>
  );
}
