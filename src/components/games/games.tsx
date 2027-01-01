/** Game Zone: word search, bubble math, guess the word, sentence builder and Tamil match. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { RoundProgress, RoundSummary } from '../ui/RoundSummary';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst, fireworks } from '../../lib/confetti';
import { pick, randInt, shuffle } from '../../lib/random';
import { THINGS } from '../../data/world';
import { courses, type Lesson } from '../../learning/curriculum';
import { playTeachingAudio } from '../../learning/audio';
import { useFinishPhase } from '../phaseContext';
import type { ModeProps } from '../../types';

type Props = Pick<ModeProps, 'level' | 'onResult' | 'onExit'>;
const ROUNDS = 5;

/** Shared round bookkeeping for the games below. */
function useRounds(total = ROUNDS) {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<(boolean | null)[]>(Array(total).fill(null));
  const record = (ok: boolean) => setResults(r => r.map((v, i) => (i === index ? ok : v)));
  const reset = () => { setIndex(0); setResults(Array(total).fill(null)); };
  return { index, results, total, record, next: () => setIndex(i => i + 1), reset, over: index >= total, correct: results.filter(Boolean).length };
}

const simpleWords = (max: number) => THINGS.filter(t => /^[A-Za-z]+$/.test(t.name) && t.name.length <= max);

// ---------- word search ----------

type Cell = [number, number];
const DIRS: Record<1 | 2 | 3, Cell[]> = { 1: [[0, 1], [1, 0]], 2: [[0, 1], [1, 0], [1, 1]], 3: [[0, 1], [1, 0], [1, 1], [-1, 1]] };

function buildGrid(level: 1 | 2 | 3) {
  const size = level === 1 ? 6 : level === 2 ? 8 : 9;
  const want = level === 1 ? 3 : level === 2 ? 5 : 6;
  for (;;) {
    const grid: string[][] = Array.from({ length: size }, () => Array(size).fill(''));
    const placed: { word: string; emoji: string; cells: Cell[] }[] = [];
    for (const t of shuffle(simpleWords(size))) {
      if (placed.length >= want) break;
      const word = t.name.toUpperCase();
      if (placed.some(p => p.word === word)) continue;
      for (let attempt = 0; attempt < 40; attempt++) {
        const [dr, dc] = pick(DIRS[level]);
        const r0 = randInt(0, size - 1), c0 = randInt(0, size - 1);
        const cells: Cell[] = [...word].map((_, i) => [r0 + dr * i, c0 + dc * i]);
        if (cells.some(([r, c]) => r < 0 || c < 0 || r >= size || c >= size)) continue;
        if (cells.some(([r, c], i) => grid[r][c] && grid[r][c] !== word[i])) continue;
        cells.forEach(([r, c], i) => (grid[r][c] = word[i]));
        placed.push({ word, emoji: t.emoji, cells });
        break;
      }
    }
    if (placed.length < want) continue;
    const abc = 'ABCDEFGHIJKLMNOPRSTUW';
    for (const row of grid) for (let c = 0; c < size; c++) row[c] ||= pick([...abc]);
    return { grid, placed, size };
  }
}

export function WordSearch({ level, onResult, onExit }: Props) {
  const [puzzle, setPuzzle] = useState(() => buildGrid(level));
  const [found, setFound] = useState<string[]>([]);
  const [start, setStart] = useState<Cell | null>(null);
  const [miss, setMiss] = useState(false);
  useEffect(() => { void speak('Find the hidden words! Tap the first letter of a word, then its last letter.'); }, []);
  const key = ([r, c]: Cell) => `${r},${c}`;
  const foundCells = new Set(puzzle.placed.filter(p => found.includes(p.word)).flatMap(p => p.cells.map(key)));
  const done = found.length === puzzle.placed.length;
  const run = useFinishPhase(done ? 3 : null);

  const tap = (cell: Cell) => {
    if (done) return;
    if (!start) { setStart(cell); sfx.tap(); return; }
    const hit = puzzle.placed.find(p => !found.includes(p.word)
      && ((key(p.cells[0]) === key(start) && key(p.cells.at(-1)!) === key(cell)) || (key(p.cells.at(-1)!) === key(start) && key(p.cells[0]) === key(cell))));
    setStart(null);
    if (hit) {
      const now = [...found, hit.word];
      setFound(now); sfx.correct(); burst(); void speak(hit.word.toLowerCase());
      onResult(true);
      if (now.length === puzzle.placed.length) { fireworks(); sfx.win(); void speak('You found them all!'); }
    } else if (key(start) !== key(cell)) { sfx.wrong(); setMiss(true); setTimeout(() => setMiss(false), 500); }
  };

  return (
    <div className="mx-auto w-full max-w-xl pb-10 text-center">
      <div className="mb-3 text-left"><MascotSays>Tap the first letter, then the last letter of each word.</MascotSays></div>
      <div className="mb-3 flex flex-wrap justify-center gap-2">
        {puzzle.placed.map(p => (
          <span key={p.word} className={`chunky-sm rounded-full px-3 py-1 font-black ${found.includes(p.word) ? 'bg-good text-white line-through' : 'bg-paper'}`}>{p.emoji} {p.word}</span>
        ))}
      </div>
      <motion.div className="chunky mx-auto mb-4 grid w-full max-w-md gap-1 rounded-3xl bg-paper p-2" animate={miss ? { x: [0, -6, 6, 0] } : {}}
        style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}>
        {puzzle.grid.flatMap((row, r) => row.map((ch, c) => {
          const k = `${r},${c}`;
          return <button key={k} type="button" onClick={() => tap([r, c])} aria-label={`${ch}, row ${r + 1}, column ${c + 1}`}
            className={`aspect-square rounded-lg text-lg font-black sm:text-xl ${foundCells.has(k) ? 'bg-good text-white' : start && key(start) === k ? 'bg-sun' : 'bg-accent-soft'}`}>{ch}</button>;
        }))}
      </motion.div>
      {done && <div className="grid grid-cols-2 gap-3">
        {run?.next && <Button variant="good" size="lg" className="col-span-2" onClick={run.next}>Next phase ➜</Button>}
        <Button variant={run?.next ? 'sun' : 'good'} size="lg" onClick={() => { setPuzzle(buildGrid(level)); setFound([]); }}>New puzzle</Button>
        <Button variant="paper" size="lg" onClick={onExit}>{run ? 'All phases' : 'Done'}</Button>
      </div>}
    </div>
  );
}

// ---------- bubble math ----------

interface Bubble { id: number; text: string; value: number; x: number; popped: boolean }

function makeBubbles(level: 1 | 2 | 3) {
  const target = level === 1 ? randInt(4, 10) : level === 2 ? randInt(10, 20) : randInt(12, 48);
  const expr = (): [string, number] => {
    if (level === 3 && Math.random() < 0.5) { const a = randInt(2, 9), b = randInt(2, 9); return [`${a} × ${b}`, a * b]; }
    if (level >= 2 && Math.random() < 0.4) { const a = randInt(target, target + 9), b = randInt(1, a); return [`${a} − ${b}`, a - b]; }
    const a = randInt(0, target + 3), b = randInt(0, 9); return [`${a} + ${b}`, a + b];
  };
  const right = (): [string, number] => {
    if (level === 3 && Math.random() < 0.5) {
      const fs = [2, 3, 4, 5, 6, 7, 8, 9].filter(f => target % f === 0 && target / f <= 12);
      if (fs.length) { const f = pick(fs); return [`${f} × ${target / f}`, target]; }
    }
    if (Math.random() < 0.5 || level === 1) { const a = randInt(0, target); return [`${a} + ${target - a}`, target]; }
    const b = randInt(1, 9); return [`${target + b} − ${b}`, target];
  };
  const items: [string, number][] = [];
  while (items.filter(i => i[1] === target).length < 3) { const r = right(); if (!items.some(i => i[0] === r[0])) items.push(r); }
  while (items.length < 8) { const w = expr(); if (w[1] !== target && !items.some(i => i[0] === w[0])) items.push(w); }
  return { target, bubbles: shuffle(items).map(([text, value], id) => ({ id, text, value, x: 2 + (id % 4) * 24.5, popped: false })) };
}

export function BubbleMath({ level, onResult, onExit }: Props) {
  const r = useRounds();
  const [round, setRound] = useState(() => makeBubbles(level));
  const [mistakes, setMistakes] = useState(0);
  useEffect(() => { if (!r.over) void speak(`Pop every bubble that makes ${round.target}!`); }, [round, r.over]);
  if (r.over) return <RoundSummary correct={r.correct} total={r.total} onExit={onExit} onAgain={() => { r.reset(); setRound(makeBubbles(level)); setMistakes(0); }} />;
  const left = round.bubbles.filter(b => b.value === round.target && !b.popped).length;

  const pop = (b: Bubble) => {
    if (b.popped || left === 0) return;
    if (b.value !== round.target) { sfx.wrong(); setMistakes(m => m + 1); void speak(`${b.text.replace('×', 'times').replace('−', 'minus')} makes ${b.value}`); return; }
    sfx.correct();
    const bubbles = round.bubbles.map(x => (x.id === b.id ? { ...x, popped: true } : x));
    setRound({ ...round, bubbles });
    if (left === 1) {
      const ok = mistakes === 0;
      onResult(ok); r.record(ok); burst();
      setTimeout(() => { r.next(); setRound(makeBubbles(level)); setMistakes(0); }, 900);
    }
  };

  return (
    <div className="mx-auto w-full max-w-xl pb-10 text-center">
      <RoundProgress total={r.total} index={r.index} results={r.results} />
      <div className="mb-3 text-left"><MascotSays onSpeak={() => void speak(`Pop every bubble that makes ${round.target}`)}>Pop every bubble that makes <b className="text-3xl">{round.target}</b> ({left} left)</MascotSays></div>
      <div className="chunky relative mx-auto h-[26rem] w-full overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-100 to-sky-300">
        {round.bubbles.map((b, i) => !b.popped && (
          <motion.button key={`${round.target}-${b.id}`} type="button" onClick={() => pop(b)}
            className="absolute flex aspect-square w-[22%] items-center justify-center rounded-full border-[3px] border-white/80 bg-white/60 text-base font-black shadow-lg backdrop-blur sm:text-xl"
            style={{ left: `${b.x}%`, top: `${10 + Math.floor(i / 4) * 45}%` }}
            animate={{ y: [0, -14, 0], x: [0, i % 2 ? 6 : -6, 0] }} transition={{ duration: 2.4 + (i % 3) * 0.4, repeat: Infinity }}
            >{b.text}</motion.button>
        ))}
      </div>
    </div>
  );
}

// ---------- guess the word ----------

export function GuessWord({ level, onResult, onExit }: Props) {
  const pool = useMemo(() => simpleWords(level === 1 ? 4 : level === 2 ? 6 : 10).filter(t => t.name.length >= (level === 3 ? 5 : 3)), [level]);
  const r = useRounds();
  const [thing, setThing] = useState(() => pick(pool));
  const [guessed, setGuessed] = useState<string[]>([]);
  const lives = 6;
  const word = thing.name.toUpperCase();
  const wrong = guessed.filter(g => !word.includes(g)).length;
  const solved = [...word].every(ch => guessed.includes(ch));
  const lost = wrong >= lives;
  useEffect(() => { if (!r.over) void speak('Guess the word! The picture is a clue.'); }, [thing, r.over]);
  const reported = useRef(false);
  useEffect(() => {
    if ((solved || lost) && !reported.current) {
      reported.current = true; onResult(solved); r.record(solved);
      if (solved) { sfx.correct(); burst(); void speak(`Yes! ${thing.name}`); } else { sfx.wrong(); void speak(`It was ${thing.name}`); }
    }
  }, [solved, lost, thing, onResult, r]);
  if (r.over) return <RoundSummary correct={r.correct} total={r.total} onExit={onExit} onAgain={() => { r.reset(); setThing(pick(pool)); setGuessed([]); reported.current = false; }} />;
  const next = () => { r.next(); setThing(pick(pool.filter(t => t !== thing))); setGuessed([]); reported.current = false; };

  return (
    <div className="mx-auto w-full max-w-xl pb-10 text-center">
      <RoundProgress total={r.total} index={r.index} results={r.results} />
      <div className="chunky mb-4 rounded-[2rem] bg-paper p-5">
        <div className="text-8xl" aria-hidden>{thing.emoji}</div>
        <p className="mt-1 font-bold text-ink-soft">{thing.category}</p>
        <p className="mt-3 flex flex-wrap justify-center gap-2 text-4xl font-black tracking-widest" aria-label={`${word.length} letters`}>
          {[...word].map((ch, i) => <span key={i} className="w-9 border-b-4 border-ink">{guessed.includes(ch) || lost ? ch : ' '}</span>)}
        </p>
        <p className="mt-3 text-2xl" aria-label={`${lives - wrong} hearts left`}>{'❤️'.repeat(Math.max(0, lives - wrong))}{'🤍'.repeat(Math.min(lives, wrong))}</p>
      </div>
      {solved || lost ? (
        <Button variant="good" size="lg" onClick={next}>{r.index + 1 >= r.total ? 'Finish 🎉' : 'Next word ➜'}</Button>
      ) : (
        <div className="grid grid-cols-7 gap-1.5">
          {[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(ch => {
            const used = guessed.includes(ch);
            return <button key={ch} type="button" disabled={used} onClick={() => { setGuessed(g => [...g, ch]); if (word.includes(ch)) sfx.tap(); else sfx.wrong(); }}
              className={`chunky-sm rounded-xl py-2 text-xl font-black ${used ? (word.includes(ch) ? 'bg-good text-white' : 'bg-ink/10 text-ink/30') : 'bg-paper'}`}>{ch}</button>;
          })}
        </div>
      )}
    </div>
  );
}

// ---------- sentence builder ----------

const SENTENCES: [string, string, 1 | 2 | 3][] = [
  ['The cat is on the mat.', '🐱', 1], ['I can see a red bus.', '🚌', 1], ['The dog likes to run.', '🐶', 1], ['We play in the park.', '🛝', 1],
  ['The sun is hot.', '☀️', 1], ['I like to eat mangoes.', '🥭', 1], ['My kite is up in the sky.', '🪁', 1], ['The fish can swim.', '🐟', 1],
  ['She is reading a big book.', '📖', 2], ['The birds fly over the tall trees.', '🐦', 2], ['We wash our hands before we eat.', '🧼', 2],
  ['My grandmother tells funny stories.', '👵', 2], ['The train goes fast on the tracks.', '🚆', 2], ['It is raining, so take an umbrella.', '☔', 2],
  ['The elephant sprayed water with its trunk.', '🐘', 3], ['After school, we practised the song together.', '🎵', 3],
  ['Plants need sunlight, water and air to grow.', '🌱', 3], ['The astronaut floated slowly inside the rocket.', '🚀', 3],
  ['Although it was late, the children kept reading.', '🌙', 3], ['India has many rivers, mountains and forests.', '🏞️', 3],
];

export function SentenceBuilder({ level, onResult, onExit }: Props) {
  const pool = SENTENCES.filter(s => s[2] <= level && s[2] >= level - 1);
  const r = useRounds();
  const deal = (avoid?: string) => {
    const s = pick(pool.filter(x => x[0] !== avoid));
    const words = s[0].split(' ');
    let tiles = shuffle(words.map((w, i) => ({ w, i })));
    while (tiles.every((t, i) => t.i === i)) tiles = shuffle(tiles);
    return { s, tiles };
  };
  const [round, setRound] = useState(() => deal());
  const [built, setBuilt] = useState<number[]>([]);
  const [status, setStatus] = useState<'build' | 'right' | 'wrong'>('build');
  const [tries, setTries] = useState(0);
  useEffect(() => { if (!r.over) void speak('Tap the words in order to build the sentence.'); }, [round, r.over]);
  if (r.over) return <RoundSummary correct={r.correct} total={r.total} onExit={onExit} onAgain={() => { r.reset(); setRound(deal()); setBuilt([]); setStatus('build'); setTries(0); }} />;
  const words = round.s[0].split(' ');
  const builtText = built.map(i => round.tiles[i].w).join(' ');

  const check = () => {
    if (builtText === round.s[0]) {
      setStatus('right'); sfx.correct(); burst(); void speak(round.s[0]);
      onResult(tries === 0); r.record(tries === 0);
    } else { setStatus('wrong'); sfx.wrong(); setTries(t => t + 1); void speak('Not quite. Try a different order.'); }
  };
  const next = () => { r.next(); setRound(deal(round.s[0])); setBuilt([]); setStatus('build'); setTries(0); };

  return (
    <div className="mx-auto w-full max-w-xl pb-10 text-center">
      <RoundProgress total={r.total} index={r.index} results={r.results} />
      <div className="mb-3 text-left"><MascotSays>Build the sentence. Start with a capital letter and end with a full stop!</MascotSays></div>
      <div className="chunky mb-4 rounded-[2rem] bg-paper p-4">
        <div className="text-6xl" aria-hidden>{round.s[1]}</div>
        <div className={`mt-3 flex min-h-16 flex-wrap justify-center gap-2 rounded-2xl border-[3px] border-dashed p-2 ${status === 'right' ? 'border-good' : status === 'wrong' ? 'border-oops' : 'border-ink/30'}`} aria-live="polite">
          {built.map((i, n) => (
            <button key={i} type="button" disabled={status === 'right'} onClick={() => { setBuilt(b => b.filter((_, k) => k !== n)); setStatus('build'); }}
              className="chunky-sm rounded-xl bg-accent px-3 py-2 text-xl font-black text-white">{round.tiles[i].w}</button>
          ))}
        </div>
      </div>
      <div className="mb-4 flex flex-wrap justify-center gap-2">
        {round.tiles.map((t, i) => !built.includes(i) && (
          <button key={i} type="button" onClick={() => { setBuilt(b => [...b, i]); setStatus('build'); sfx.tap(); }}
            className="chunky-sm rounded-xl bg-paper px-3 py-2 text-xl font-black">{t.w}</button>
        ))}
      </div>
      {status === 'right' ? <Button variant="good" size="lg" onClick={next}>{r.index + 1 >= r.total ? 'Finish 🎉' : 'Next ➜'}</Button>
        : <Button variant="good" size="lg" disabled={built.length !== words.length} onClick={check}>Check ✓</Button>}
    </div>
  );
}

// ---------- Tamil match ----------

/** Themes whose emoji clearly show the word (days, greetings and actions do not). */
const PICTURE_THEMES = ['animals', 'birds', 'fruits', 'vegetables', 'body', 'transport', 'nature', 'food'];

export function TamilMatch({ level, onResult, onExit }: Props) {
  const pool = useMemo(() => courses.ta.filter(l => PICTURE_THEMES.some(t => l.id.startsWith(`ta-theme-${t}-`)) && l.emoji && [...l.word].length <= 8), [level]);
  const r = useRounds();
  const size = level === 1 ? 3 : 4;
  const deal = () => {
    const picked: Lesson[] = [];
    for (const l of shuffle(pool)) if (picked.length < size && !picked.some(p => p.emoji === l.emoji || p.word === l.word)) picked.push(l);
    return { words: picked, pictures: shuffle(picked) };
  };
  const [round, setRound] = useState(deal);
  const [sel, setSel] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [slips, setSlips] = useState(0);
  useEffect(() => { if (!r.over) void speak('Tap a Tamil word to hear it, then tap its picture.'); }, [round, r.over]);
  if (r.over) return <RoundSummary correct={r.correct} total={r.total} onExit={onExit} onAgain={() => { r.reset(); setRound(deal()); setMatched([]); setSlips(0); }} />;

  const hear = (l: Lesson) => { setSel(l.id); playTeachingAudio(l, 'word', false, () => undefined); };
  const choose = (l: Lesson) => {
    if (!sel || matched.includes(l.id)) return;
    if (sel === l.id) {
      const now = [...matched, l.id];
      setMatched(now); setSel(null); sfx.correct();
      if (now.length === round.words.length) {
        const ok = slips === 0; onResult(ok); r.record(ok); burst();
        setTimeout(() => { r.next(); setRound(deal()); setMatched([]); setSlips(0); }, 1000);
      }
    } else { sfx.wrong(); setSlips(s => s + 1); }
  };

  return (
    <div className="mx-auto w-full max-w-xl pb-10 text-center">
      <RoundProgress total={r.total} index={r.index} results={r.results} />
      <div className="mb-3 text-left"><MascotSays>Tap a Tamil word 🔊, then tap the picture that matches.</MascotSays></div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-3">
          {round.words.map(l => (
            <button key={l.id} type="button" lang="ta" disabled={matched.includes(l.id)} onClick={() => hear(l)}
              className={`chunky-sm rounded-2xl px-2 py-3 ${matched.includes(l.id) ? 'bg-good text-white' : sel === l.id ? 'bg-sun' : 'bg-paper'}`}>
              <span className="block text-2xl font-black">{l.word}</span>
              {level === 1 && l.transliteration && <span className="block text-sm font-bold opacity-70">{l.transliteration}</span>}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {round.pictures.map(l => (
            <button key={l.id} type="button" disabled={matched.includes(l.id)} onClick={() => choose(l)} aria-label={l.meaning}
              className={`chunky-sm rounded-2xl py-3 text-4xl ${matched.includes(l.id) ? 'bg-good' : 'bg-paper'}`}>
              {l.emoji}{level < 3 && <span className="block text-sm font-bold">{l.meaning}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
