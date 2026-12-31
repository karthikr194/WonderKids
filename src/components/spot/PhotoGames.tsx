import { useEffect, useState } from 'react';
import { CheckCircle2, Fingerprint, Lightbulb, Volume2 } from 'lucide-react';
import { sample, shuffle } from '../../lib/random';
import { speak } from '../../lib/speech';
import { burst } from '../../lib/confetti';
import { sfx } from '../../lib/sfx';
import { TotsCelebrate } from '../tots/TotsCelebrate';
import { sceneOf, tierOf } from './cases';

const extras = ['🎩 Hat', '🧸 Teddy', '🧲 Magnet', '🎲 Dice', '📎 Clip', '🧩 Puzzle', '🪀 Yo-yo', '🧦 Sock', '🥄 Spoon', '🕶️ Glasses'];
const word = (item: string) => item.slice(item.indexOf(' ') + 1);
const tile = 'rounded-2xl border-2 border-ink bg-white px-2 py-3 font-bold shadow-[0_3px_0_var(--color-ink)] active:translate-y-1';
type Props = { phase: number; onResult: (ok: boolean) => void; onExit: () => void; detective?: boolean };

export function PhotoGames({ phase, onResult, onExit, detective = false }: Props) {
  const [attempt, setAttempt] = useState(0);
  const [done, setDone] = useState(0);
  if (done) return <TotsCelebrate stars={done} emoji={detective ? '🏅' : '🔎'} onExit={onExit}
    onAgain={() => { setDone(0); setAttempt(a => a + 1); }} />;
  return <Board key={attempt} phase={phase} detective={detective} onResult={onResult} finish={setDone} />;
}

function Board({ phase, detective, onResult, finish }: Omit<Props, 'onExit'> & { finish: (stars: number) => void }) {
  const tier = tierOf(phase);
  const scene = sceneOf(phase);
  const photo = new URL(`../../data/photos/${scene[0]}.webp`, import.meta.url).href;
  const [question, first, second, answer, other] = scene[2 + tier] as readonly string[];
  const size = tier + 2;
  const cells = Array.from({ length: size ** 2 }, (_, i) => i);
  const [pieces] = useState(() => sample(cells, 3));
  const [items] = useState(() => shuffle([first, second, ...sample(extras, 2 + tier * 3)]));
  const [answers] = useState(() => shuffle([answer, other]));
  const [step, setStep] = useState(0);
  const [misses, setMisses] = useState(0);
  const [hint, setHint] = useState(false);
  const [retry, setRetry] = useState(false);
  const solve = detective && step === 2;
  const clue = step === 0 ? first : second;
  const target = detective ? items.indexOf(clue) : pieces[step];
  const prompt = solve ? question + ' ' + answers.map(word).join(' or ') + '?' :
    detective ? `${question} Find the ${word(clue)}.` : 'Find this piece in the photo.';
  useEffect(() => { void speak(prompt); }, [prompt, step]);

  function choose(ok: boolean) {
    if (!ok) {
      setMisses(n => n + 1);
      setRetry(true);
      sfx.boing();
      void speak('Try again. ' + prompt);
      return;
    }
    onResult(true);
    if (step === 2) {
      burst(true);
      sfx.correct();
      void speak(solve ? word(answer) + '! Case closed!' : 'You found all three!');
      finish(misses === 0 ? 3 : misses < 4 ? 2 : 1);
    } else {
      sfx.pop();
      setHint(false);
      setRetry(false);
      setStep(n => n + 1);
    }
  }

  return <div className="mx-auto max-w-md rounded-[28px] border-[3px] border-ink bg-[#fff9e9] p-3 shadow-[0_5px_0_#243047]">
    <div className="mb-2 flex items-center gap-2 text-sm font-bold">
      <Fingerprint aria-hidden />{detective ? 'CASE' : 'PHOTO'} {String(phase).padStart(2, '0')}
      <div className="ml-auto flex gap-1" aria-label={`Step ${step + 1} of 3`}>
        {[0,1,2].map(n => <span key={n} className={`h-2 w-6 rounded-full ${n <= step ? 'bg-teal-600' : 'bg-stone-300'}`} />)}
      </div>
      <button className="grid size-11 place-items-center rounded-full bg-amber-200" aria-label="Hear clue" onClick={() => void speak(prompt)}><Volume2 /></button>
    </div>
    <h2 className="mb-3 text-center text-xl font-bold">{detective ? question : 'Where does this piece fit?'}</h2>
    <div className="relative isolate aspect-square overflow-hidden rounded-2xl bg-slate-800">
      <img src={photo} alt={scene[1]} className="absolute size-full object-cover" draggable={false} />
      {detective ? <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 place-items-center">
        {items.map((item, i) => {
          const found = (item === first && step >= 1) || (item === second && solve);
          const slot = [0, 11, 13, 2, 5, 7, 8, 14, 3, 9][i];
          return <button key={item} disabled={found || solve} aria-label={word(item)}
            style={{ gridColumn: slot % 4 + 1, gridRow: Math.floor(slot / 4) + 1 }}
            className={`grid size-12 place-items-center rounded-full text-3xl drop-shadow-[0_2px_2px_black] ${found ? 'bg-teal-700 text-white' : hint && i === target ? 'bg-yellow-200 ring-4 ring-white' : 'bg-white/25'}`}
            onClick={() => choose(i === target)}>{found ? <CheckCircle2 /> : item.split(' ')[0]}</button>;
        })}
      </div> : <div className="absolute inset-0 grid" style={{ gridTemplateRows: `repeat(${size},1fr)`, gridTemplateColumns: `repeat(${size},1fr)` }}>
        {cells.map(i => <button key={i} aria-label={`Row ${Math.floor(i / size) + 1}, column ${i % size + 1}`}
          className={`grid place-items-center border border-white/80 ${hint && i === target ? 'ring-4 ring-inset ring-yellow-300' : ''}`}
          onClick={() => choose(i === target)}>{pieces.slice(0, step).includes(i) && <CheckCircle2 className="rounded-full bg-teal-700 text-white" />}</button>)}
      </div>}
    </div>
    {solve ? <>
      <p className="my-3 text-center font-bold">{first} + {second}</p>
      <div className="grid grid-cols-2 gap-2">{answers.map(item => <button className={tile} key={item} onClick={() => choose(item === answer)}>{item}</button>)}</div>
    </> : <div className="mt-3 flex items-center justify-between gap-2">
      {detective ? <strong className="text-lg">Find {clue}</strong> :
        <div aria-label="Photo piece" className="size-24 overflow-hidden rounded-xl border-2 border-ink">
          <img alt="" src={photo} className="size-full object-cover" style={{ transformOrigin: 'top left', transform: `translate(-${target % size * 100}%, -${Math.floor(target / size) * 100}%) scale(${size})` }} />
        </div>}
      <button className={tile} onClick={() => setHint(true)}><Lightbulb className="inline" size={19} /> Hint</button>
    </div>}
    <p role="status" className="mt-2 text-center font-semibold text-teal-800">{retry ? 'Look again. You can do it!' : solve ? 'Use both clues to solve the case.' : detective && step ? `✓ ${first} collected` : 'Take your time'}</p>
  </div>;
}
