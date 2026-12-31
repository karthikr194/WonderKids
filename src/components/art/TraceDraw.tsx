import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Eraser } from 'lucide-react';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { groups } from '../../lib/phases';
import { LineTracer, type Pt } from '../../lib/trace';
import { DRAWINGS, STROKES, type TraceTask } from '../../data/pictures';
import { SHAPES } from '../../data/shapesColors';
import { Button } from '../ui/Button';
import { DrawingArt, DrawingLines, INK } from '../ui/DrawingSvg';
import { MascotSays } from '../ui/Mascot';
import { useInk } from '../ui/useInk';
import { TotsCelebrate } from '../tots/TotsCelebrate';

const an = (name: string) => `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;

/** Lines and curves, then shapes, then whole pictures from simple to detailed. */
export const TRACE_PHASES: { label: string; tasks: TraceTask[] }[] = [
  ...STROKES.map((tasks, i) => ({ label: ['Lines', 'Crosses', 'Curves', 'Zigzags', 'Loops'][i], tasks })),
  ...groups(SHAPES, 4).map(shapes => ({
    label: 'Shapes',
    tasks: shapes.map((s): TraceTask => ({ id: s.name, name: s.name.toLowerCase(), say: `Trace the ${s.name.toLowerCase()}!`, paths: [s.path], color: s.color, scale: 2 })),
  })),
  ...groups(DRAWINGS, 2).map(ds => ({
    label: ds.map(d => d.name).join(' & '),
    tasks: ds.map((d): TraceTask => ({ id: d.id, name: d.name, say: `Let's draw ${an(d.name)}! Follow the dots.`, paths: d.parts.map(p => p.d), drawing: d })),
  })),
];

/** Dots along the outline, leaving out the bits hidden behind other parts of the picture. */
function dotsFor(task: TraceTask): Pt[] {
  const scale = task.scale ?? 1;
  const g = document.createElement('canvas').getContext('2d')!;
  const shapes = task.paths.map(d => new Path2D(d));
  return task.paths.flatMap((d, i) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', d);
    const length = el.getTotalLength();
    const n = Math.max(2, Math.round((length * scale) / 6));
    return Array.from({ length: n + 1 }, (_, k) => el.getPointAtLength((k / n) * length))
      .filter(p => !task.drawing || !shapes.slice(i + 1).some(s => g.isPointInPath(s, p.x, p.y)))
      .map(p => ({ x: p.x * scale, y: p.y * scale }));
  });
}

/** Share of the dots to reach before the drawing counts as done. */
const DONE_AT = 0.93;

/** Follow the dotted outline; when it is complete the picture fills with colour. */
export function TraceDraw({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const { tasks } = TRACE_PHASES[phase - 1];
  const [index, setIndex] = useState(0);
  const [stars, setStars] = useState<number[]>([]);
  const task = tasks[index];
  if (!task) {
    return <TotsCelebrate emoji="✏️" stars={Math.max(1, Math.round(stars.reduce((a, b) => a + b, 0) / stars.length))}
      onAgain={() => { setIndex(0); setStars([]); }} onExit={onExit} />;
  }
  return (
    <TracePage key={`${phase}-${index}`} task={task} step={index + 1} of={tasks.length} reach={phase <= 8 ? 13 : phase <= 14 ? 11 : 9}
      onDone={s => { onResult(true); setStars(list => [...list, s]); }}
      onNext={() => { if (index + 1 >= tasks.length) sfx.win(); setIndex(i => i + 1); }} />
  );
}

function TracePage({ task, step, of, reach, onDone, onNext }: {
  task: TraceTask; step: number; of: number; reach: number; onDone: (stars: number) => void; onNext: () => void;
}) {
  const dots = useMemo(() => dotsFor(task), [task]);
  const tracer = useRef(new LineTracer(dots, reach));
  const dotEls = useRef<(SVGCircleElement | null)[]>([]);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(0);

  const say = useCallback(() => void speak(task.say, { rate: 0.9 }), [task]);
  useEffect(() => { say(); }, [say]);

  const { canvas, clear } = useInk({
    color: '#4d96ff', width: 14,
    onMove: (a, b) => {
      if (done) return;
      const unit = 200 / canvas.current!.getBoundingClientRect().width;
      const fresh = tracer.current.add({ x: a.x * unit, y: a.y * unit }, { x: b.x * unit, y: b.y * unit });
      for (const i of fresh) { dotEls.current[i]?.setAttribute('fill', '#22c55e'); dotEls.current[i]?.setAttribute('r', '3'); }
      if (!fresh.length) return;
      setProgress(Math.min(100, Math.round((tracer.current.coverage / DONE_AT) * 100)));
    },
    // Finish when the finger lifts, so the picture never changes in the middle of a stroke.
    onStroke: () => {
      if (done || tracer.current.coverage < DONE_AT) return;
      const s = tracer.current.stars;
      setDone(s);
      onDone(s);
      sfx.correct();
      burst(s === 3);
      void speak(task.drawing ? `Wow! You drew ${an(task.name)}!` : `Great! You traced the ${task.name}!`);
    },
  });

  const reset = () => {
    clear();
    tracer.current = new LineTracer(dots, reach);
    dotEls.current.forEach(el => { el?.setAttribute('fill', INK); el?.setAttribute('r', '1.8'); });
    setProgress(0);
    sfx.boing();
  };

  return (
    <div className="mx-auto w-full max-w-xl pb-10">
      <div className="mb-4"><MascotSays onSpeak={say}>{task.say} <span className="text-ink-soft">({step}/{of})</span></MascotSays></div>
      <div className="chunky relative mx-auto aspect-square w-full max-w-[min(100%,62vh)] overflow-hidden rounded-[2rem] bg-white">
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden>
          {done ? (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
              {task.drawing ? <DrawingArt drawing={task.drawing} />
                : task.paths.map(d => <path key={d} d={d} transform={`scale(${task.scale ?? 1})`} fill={task.color ?? 'none'}
                  stroke={task.color ? INK : '#22c55e'} strokeWidth={task.color ? 2.5 : 12} strokeLinecap="round" strokeLinejoin="round" />)}
            </motion.g>
          ) : (
            <>
              {task.drawing && <g opacity="0.25"><DrawingLines drawing={task.drawing} /></g>}
              {dots.map((p, i) => <circle key={i} ref={el => { dotEls.current[i] = el; }} cx={p.x} cy={p.y} r="1.8" fill={INK} />)}
              {!task.drawing && <circle cx={dots[0].x} cy={dots[0].y} r="8" fill="#22c55e" stroke={INK} strokeWidth="2" />}
            </>
          )}
        </svg>
        <canvas ref={canvas} data-trace-draw={task.id} aria-label={`Trace the ${task.name} here`}
          className={`absolute inset-0 h-full w-full touch-none ${done ? 'invisible' : 'opacity-60'}`} />
      </div>
      {done ? (
        <div className="mt-5 text-center">
          <p className="mb-3 text-3xl font-black capitalize" role="status">{'⭐'.repeat(done)} {task.name}!</p>
          <Button size="lg" variant="good" onClick={onNext}>{step === of ? 'Finish 🎉' : 'Next ➜'}</Button>
        </div>
      ) : (
        <div className="mt-5 flex items-center gap-3">
          <div className="chunky-sm h-7 flex-1 overflow-hidden rounded-full bg-paper" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Traced">
            <div className="h-full rounded-full bg-good transition-[width]" style={{ width: `${progress}%` }} />
          </div>
          <button type="button" onClick={reset} className="chunky-sm flex h-12 items-center gap-2 rounded-2xl bg-paper px-4 font-black"><Eraser size={20} />Clear</button>
        </div>
      )}
    </div>
  );
}
