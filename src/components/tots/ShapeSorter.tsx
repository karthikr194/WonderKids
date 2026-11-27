import { useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { pick, sample, shuffle } from '../../lib/random';
import { SHAPES, type ShapeItem } from '../../data/shapesColors';
import { TotsCelebrate } from './TotsCelebrate';
import type { Level } from '../../types';

const EASY = ['Circle', 'Square', 'Triangle', 'Star', 'Heart', 'Rectangle'];
const ROUNDS = 5;

function deal(level: Level) {
  const pool = SHAPES.filter(s => level >= 3 || EASY.includes(s.name));
  const holes = sample(pool, level === 1 ? 2 : 3);
  return { holes: shuffle(holes), piece: pick(holes) };
}

function Outline({ shape, size }: { shape: ShapeItem; size: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <path d={shape.path} fill="rgba(35,38,74,0.08)" stroke="#23264a" strokeWidth="4" strokeDasharray="8 6" strokeLinejoin="round" />
    </svg>
  );
}

/** Drag the shape into the hole that fits. Tap the shape, then a hole, also works. */
export function ShapeSorter({ level, onResult, onExit }: { level: Level; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [round, setRound] = useState(0);
  const [board, setBoard] = useState(() => deal(level));
  const [placed, setPlaced] = useState(false);
  const [picked, setPicked] = useState(false);
  const [missed, setMissed] = useState(false);
  const controls = useAnimationControls();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    void speak(`Can you put the ${board.piece.name.toLowerCase()} in its hole?`, { rate: 0.9 });
  }, [board]);

  const tryHole = (name: string | undefined) => {
    if (!name || placed) { void controls.start({ x: 0, y: 0 }); return; }
    if (name === board.piece.name) {
      setPlaced(true);
      sfx.correct();
      burst();
      if (!missed) onResult(true);
      void speak(`Yes! The ${name.toLowerCase()} fits!`);
      timer.current = setTimeout(() => {
        if (round + 1 >= ROUNDS) { setRound(ROUNDS); sfx.win(); return; }
        setRound(r => r + 1);
        setBoard(deal(level));
        setPlaced(false);
        setPicked(false);
        setMissed(false);
        void controls.set({ x: 0, y: 0 });
      }, 1300);
    } else {
      if (!missed) onResult(false);
      setMissed(true);
      sfx.boing();
      void speak(`Hmm, that's the ${name.toLowerCase()} hole. Try another one!`);
      void controls.start({ x: 0, y: 0 });
    }
  };

  if (round >= ROUNDS) {
    return <TotsCelebrate emoji="🔷" onAgain={() => { setRound(0); setBoard(deal(level)); setPlaced(false); setPicked(false); setMissed(false); }} onExit={onExit} />;
  }

  return (
    <div className="mx-auto w-full max-w-2xl pb-8 text-center">
      <div className="chunky mb-6 flex min-h-48 items-center justify-center rounded-[2rem] bg-accent-soft p-4">
        {!placed && (
          <motion.div
            key={round}
            drag
            dragMomentum={false}
            animate={controls}
            whileDrag={{ scale: 1.1, zIndex: 50 }}
            onTap={() => { setPicked(p => !p); sfx.tap(); }}
            onDragEnd={(_, info) => {
              const hole = document.elementsFromPoint(info.point.x - window.scrollX, info.point.y - window.scrollY)
                .find(el => (el as HTMLElement).dataset?.hole) as HTMLElement | undefined;
              tryHole(hole?.dataset.hole);
            }}
            data-piece={board.piece.name}
            className={`cursor-grab touch-none rounded-3xl p-2 active:cursor-grabbing ${picked ? 'ring-4 ring-sun' : ''}`}
            role="button"
            aria-label={`${board.piece.name} shape – drag it to its hole`}
          >
            <svg viewBox="0 0 100 100" width={140} height={140} className="pointer-events-none drop-shadow-lg" aria-hidden>
              <path d={board.piece.path} fill={board.piece.color} stroke="#23264a" strokeWidth="4" strokeLinejoin="round" />
            </svg>
          </motion.div>
        )}
        {placed && <span className="text-7xl" aria-hidden>🎉</span>}
      </div>
      <p className="mb-3 text-lg font-black text-ink-soft">{picked ? 'Now tap the hole it fits!' : 'Drag the shape into its hole'}</p>
      <div className={`grid gap-4 ${board.holes.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {board.holes.map(h => (
          <button key={h.name} type="button" data-hole={h.name}
            onClick={() => { if (picked) { setPicked(false); tryHole(h.name); } }}
            aria-label={`${h.name} hole`}
            className={`chunky flex aspect-square items-center justify-center rounded-[2rem] ${placed && h.name === board.piece.name ? 'bg-good-soft' : 'bg-paper'}`}>
            {placed && h.name === board.piece.name ? (
              <svg viewBox="0 0 100 100" width={100} height={100} aria-hidden>
                <path d={h.path} fill={h.color} stroke="#23264a" strokeWidth="4" strokeLinejoin="round" />
              </svg>
            ) : <span className="pointer-events-none"><Outline shape={h} size={100} /></span>}
          </button>
        ))}
      </div>
    </div>
  );
}
