import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Play, RotateCcw, Undo2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { RoundProgress, RoundSummary } from '../ui/RoundSummary';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { randInt } from '../../lib/random';
import type { Level } from '../../types';

type Dir = 'up' | 'down' | 'left' | 'right';
type Cell = [number, number];
const MOVE: Record<Dir, Cell> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const ICON = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight };
const ROUNDS = 5;

interface Puzzle { size: number; start: Cell; star: Cell; rocks: Set<string>; best: number }
const k = ([x, y]: Cell) => `${x},${y}`;

/** Shortest path length with BFS, or -1 when the star can't be reached. */
function shortest(size: number, start: Cell, star: Cell, rocks: Set<string>) {
  const seen = new Set([k(start)]);
  let frontier: Cell[] = [start];
  for (let steps = 0; frontier.length; steps++) {
    const next: Cell[] = [];
    for (const c of frontier) {
      if (c[0] === star[0] && c[1] === star[1]) return steps;
      for (const [dx, dy] of Object.values(MOVE)) {
        const n: Cell = [c[0] + dx, c[1] + dy];
        if (n[0] < 0 || n[1] < 0 || n[0] >= size || n[1] >= size || rocks.has(k(n)) || seen.has(k(n))) continue;
        seen.add(k(n));
        next.push(n);
      }
    }
    frontier = next;
  }
  return -1;
}

function makePuzzle(level: Level): Puzzle {
  const size = level === 1 ? 4 : level === 2 ? 5 : 6;
  const rockCount = level === 1 ? 1 : level === 2 ? 4 : 8;
  for (;;) {
    const start: Cell = [0, size - 1];
    const star: Cell = [randInt(1, size - 1), randInt(0, size - 2)];
    const rocks = new Set<string>();
    while (rocks.size < rockCount) {
      const r: Cell = [randInt(0, size - 1), randInt(0, size - 1)];
      if (k(r) !== k(start) && k(r) !== k(star)) rocks.add(k(r));
    }
    const best = shortest(size, start, star, rocks);
    if (best >= (level === 1 ? 2 : level === 2 ? 4 : 6)) return { size, start, star, rocks, best };
  }
}

export function RobotCoder({ level, onResult, onExit }: { level: Level; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [puzzle, setPuzzle] = useState(() => makePuzzle(level));
  const [program, setProgram] = useState<Dir[]>([]);
  const [robot, setRobot] = useState<Cell>(puzzle.start);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<'build' | 'won' | 'crashed' | 'short'>('build');
  const [tries, setTries] = useState(0);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<(boolean | null)[]>(Array(ROUNDS).fill(null));
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { void speak('Program the robot to reach the star!'); }, []);

  const maxLen = puzzle.best + 6;
  const add = (d: Dir) => { if (!running && program.length < maxLen) { sfx.tap(); setProgram(p => [...p, d]); setStatus('build'); setRobot(puzzle.start); } };

  const finish = (ok: boolean, why: 'won' | 'crashed' | 'short') => {
    setRunning(false);
    setStatus(why);
    if (ok) { sfx.correct(); burst(); void speak('You did it! Great coding!'); }
    else { sfx.wrong(); void speak(why === 'crashed' ? 'Bump! Change your program and try again.' : 'Not there yet. Add more steps.'); }
    if (tries === 0) { onResult(ok); setResults(r => r.map((v, i) => (i === index ? ok : v))); }
    setTries(t => t + 1);
  };

  const run = () => {
    if (!program.length || running) return;
    setRunning(true);
    let pos: Cell = puzzle.start;
    setRobot(pos);
    const step = (i: number) => {
      timer.current = setTimeout(() => {
        if (i >= program.length) { finish(false, 'short'); return; }
        const [dx, dy] = MOVE[program[i]];
        const n: Cell = [pos[0] + dx, pos[1] + dy];
        if (n[0] < 0 || n[1] < 0 || n[0] >= puzzle.size || n[1] >= puzzle.size || puzzle.rocks.has(k(n))) { finish(false, 'crashed'); return; }
        pos = n;
        setRobot(n);
        if (k(n) === k(puzzle.star)) { finish(true, 'won'); return; }
        step(i + 1);
      }, 420);
    };
    step(0);
  };

  const next = () => {
    if (index + 1 >= ROUNDS) { setIndex(ROUNDS); return; }
    const p = makePuzzle(level);
    setPuzzle(p); setProgram([]); setRobot(p.start); setStatus('build'); setTries(0); setIndex(i => i + 1);
  };

  if (index >= ROUNDS) {
    return <RoundSummary correct={results.filter(Boolean).length} total={ROUNDS} onExit={onExit}
      onAgain={() => { setIndex(0); setResults(Array(ROUNDS).fill(null)); const p = makePuzzle(level); setPuzzle(p); setProgram([]); setRobot(p.start); setStatus('build'); setTries(0); }} />;
  }

  const cell = 100 / puzzle.size;
  return (
    <div className="mx-auto w-full max-w-xl pb-10">
      <RoundProgress total={ROUNDS} index={index} results={results} />
      <div className="mb-4"><MascotSays>Tap the arrows to write a program, then press Run. Shortest path: {puzzle.best} steps.</MascotSays></div>
      <div className="chunky relative mx-auto mb-4 aspect-square w-full max-w-sm overflow-hidden rounded-3xl bg-paper" role="img"
        aria-label={`Grid ${puzzle.size} by ${puzzle.size}. Robot at column ${robot[0] + 1}, row ${robot[1] + 1}. Star at column ${puzzle.star[0] + 1}, row ${puzzle.star[1] + 1}.`}>
        {Array.from({ length: puzzle.size * puzzle.size }, (_, i) => {
          const x = i % puzzle.size, y = Math.floor(i / puzzle.size);
          return <div key={i} className={`absolute border border-ink/10 ${(x + y) % 2 ? 'bg-accent-soft/60' : ''}`}
            style={{ left: `${x * cell}%`, top: `${y * cell}%`, width: `${cell}%`, height: `${cell}%` }}>
            <span className="flex h-full items-center justify-center text-3xl sm:text-4xl">
              {puzzle.rocks.has(`${x},${y}`) ? '🪨' : k(puzzle.star) === `${x},${y}` ? '⭐' : ''}
            </span>
          </div>;
        })}
        <motion.div className="absolute flex items-center justify-center text-3xl sm:text-4xl"
          style={{ width: `${cell}%`, height: `${cell}%` }}
          animate={{ left: `${robot[0] * cell}%`, top: `${robot[1] * cell}%`, rotate: status === 'crashed' ? [0, -15, 15, 0] : 0 }}
          transition={{ duration: 0.3 }}>🤖</motion.div>
      </div>

      <div className="chunky-sm mb-3 flex min-h-14 flex-wrap items-center gap-1.5 rounded-2xl bg-cream p-2" aria-label="Your program">
        {program.length === 0 && <span className="px-2 font-bold text-ink-soft">Your program is empty</span>}
        {program.map((d, i) => { const I = ICON[d]; return <span key={i} className="rounded-lg bg-accent p-1 text-white"><I size={20} strokeWidth={3} /></span>; })}
      </div>
      <div className="mb-3 grid grid-cols-4 gap-2">
        {(['up', 'down', 'left', 'right'] as Dir[]).map(d => { const I = ICON[d]; return (
          <Button key={d} variant="paper" onClick={() => add(d)} disabled={running} aria-label={`Move ${d}`}><I className="mx-auto" size={28} strokeWidth={3} /></Button>
        ); })}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Button variant="paper" disabled={running || !program.length} onClick={() => { setProgram(p => p.slice(0, -1)); setRobot(puzzle.start); setStatus('build'); }}><Undo2 className="mr-1 inline" size={18} />Undo</Button>
        <Button variant="paper" disabled={running} onClick={() => { setProgram([]); setRobot(puzzle.start); setStatus('build'); }}><RotateCcw className="mr-1 inline" size={18} />Clear</Button>
        {status === 'won'
          ? <Button variant="good" onClick={next}>Next ➜</Button>
          : <Button variant="good" disabled={running || !program.length} onClick={run}><Play className="mr-1 inline" size={18} />Run</Button>}
      </div>
      <p role="status" className="mt-3 text-center text-lg font-black">
        {status === 'won' ? `⭐ You reached the star${program.length === puzzle.best ? ' with the shortest program!' : '!'}`
          : status === 'crashed' ? '💥 Bump! Fix your program and run it again.'
          : status === 'short' ? 'The robot stopped before the star. Add more steps.' : ''}
      </p>
    </div>
  );
}
