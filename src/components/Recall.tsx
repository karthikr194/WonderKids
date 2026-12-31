import { useEffect, useState } from 'react';
import { Eye, Volume2 } from 'lucide-react';
import { THINGS } from '../data/world';
import { recallBoard, type RecallKind } from '../lib/recall';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { burst } from '../lib/confetti';
import type { ModeProps } from '../types';
import { InlinePicture } from './ui/Visuals';
import { Button } from './ui/Button';
import { TotsCelebrate } from './tots/TotsCelebrate';

const prompts = {
  missing: ['Remember these pictures', 'Which picture disappeared?'],
  order: ['Remember the order', 'Tap in the same order'],
  places: ['Remember where each one is', 'Where is the'],
  spell: ['Look at the letters', 'Build the word'],
};

export function Recall({ kind, phase, onExit, onResult }: ModeProps & { kind: RecallKind }) {
  const [round, setRound] = useState(0);
  const [stars, setStars] = useState(0);
  if (round === 3) return <TotsCelebrate stars={Math.max(1, stars)} emoji="🧠" onExit={onExit}
    onAgain={() => { setStars(0); setRound(0); }} />;
  return <Trial key={round} kind={kind} phase={phase} round={round} complete={ok => {
    onResult(ok);
    if (ok) setStars(n => n + 1);
    setRound(n => n + 1);
  }} />;
}

function Trial({ kind, phase, round, complete }: {
  kind: RecallKind; phase: number; round: number; complete: (ok: boolean) => void;
}) {
  const [{ study, choices, answer, hidden }] = useState(() => recallBoard(kind, phase, round));
  const [show, setShow] = useState(true);
  const [used, setUsed] = useState<number[]>([]);
  const [miss, setMiss] = useState<number | null>(null);
  const [perfect, setPerfect] = useState(true);
  const spelling = kind === 'spell';
  const spatial = kind === 'places';
  const target = answer[used.length];
  const solved = used.length === answer.length;
  const prompt = solved ? 'You remembered!' : show ? prompts[kind][0] :
    spatial ? `Where is the ${target}?` : prompts[kind][1];
  const audio = show ? prompt + '. ' + (spelling ? study[0].name + '. ' + answer.join(', ') :
    study.map(t => t.name).join(', ')) : spelling ? prompt + '. ' + study[0].name : prompt;
  useEffect(() => { void speak(audio); }, [audio]);

  function choose(i: number) {
    if (choices[i] !== target) {
      setPerfect(false);
      setMiss(i);
      sfx.boing();
      void speak('Try again. ' + audio);
      return;
    }
    setMiss(null);
    setUsed([...used, i]);
    if (used.length + 1 === answer.length) { burst(true); sfx.correct(); }
    else { sfx.pop(); if (!spatial) void speak(choices[i]); }
  }

  const grid = spatial && study.length === 4 ? 'grid-cols-2' : 'grid-cols-3';
  const picture = (name: string) => <span className="text-4xl sm:text-5xl"><InlinePicture>{THINGS.find(t => t.name === name)!.emoji}</InlinePicture></span>;
  return <div className="mx-auto max-w-md pb-8 text-center">
    <div className="mb-4 flex items-center justify-between font-bold">
      <span>Round {round + 1} of 3</span>
      <div className="flex gap-1">{[0,1,2].map(n => <span key={n} className={`h-3 w-7 rounded-full ${n <= round ? 'bg-accent' : 'bg-white'}`} />)}</div>
      <Button size="sm" variant="paper" aria-label="Hear again" onClick={() => void speak(audio)}><Volume2 /></Button>
    </div>
    <div className="chunky rounded-[2rem] bg-paper p-4">
      <h2 className="mb-4 text-xl font-black" aria-live="polite">{prompt}</h2>
      {spelling && picture(study[0].name)}
      {!spelling && (show || kind === 'missing' || (spatial && solved)) && <div className={`grid gap-2 ${grid}`}>
        {study.map((thing, i) => <div key={thing.name} className="flex min-h-20 flex-col items-center justify-center rounded-2xl bg-indigo-50 p-1 font-bold">
          {!show && !solved && i === hidden ? <span className="text-4xl">?</span> : <>
            {picture(thing.name)}<span className="text-xs">{kind === 'order' && (i+1) + '. '}{thing.name}</span>
          </>}
        </div>)}
      </div>}
      {(spelling || (!show && kind === 'order')) && <div className="my-4 flex justify-center gap-1">
        {answer.map((value,i) => <div key={i} className="grid min-h-12 min-w-0 flex-1 place-items-center rounded-xl bg-amber-100 text-2xl font-bold">
          {show || i < used.length ? spelling ? value : picture(value) : '·'}
        </div>)}
      </div>}
      {!show && !solved && <>
        {spatial && <div className="mb-3">{picture(target)}</div>}
        <div className={`mt-3 grid gap-2 ${choices.length === 2 ? 'grid-cols-2' : grid}`}>
          {choices.map((value,i) => {
            const covered = spatial && !used.includes(i) && miss !== i;
            return <button key={i} disabled={used.includes(i)} onClick={() => choose(i)}
              aria-label={covered ? 'Card ' + (i+1) : value}
              className={`chunky-sm grid min-h-20 place-items-center rounded-2xl p-2 text-3xl font-bold disabled:opacity-50 ${miss === i ? 'bg-rose-100' : covered ? 'bg-accent text-white' : 'bg-white'}`}>
              {covered ? '?' : spelling ? value : picture(value)}
            </button>;
          })}
        </div>
        <p role="status" className="mt-3 font-bold">{miss !== null ? 'Try another one' : 'Take your time'}</p>
      </>}
    </div>
    <div className="mt-5">
      {solved ? <Button variant="good" onClick={() => complete(perfect)}>{round === 2 ? 'Finish' : 'Next round'}</Button> :
        show ? <Button variant="sun" onClick={() => setShow(false)}>I’m ready</Button> :
        <Button variant="paper" onClick={() => { setShow(true); setUsed([]); setMiss(null); }}><Eye className="mr-2 inline" />Look again</Button>}
    </div>
  </div>;
}
