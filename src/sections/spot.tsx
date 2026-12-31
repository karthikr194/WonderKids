import { PhotoGames } from '../components/spot/PhotoGames';
import { photoPhases } from '../components/spot/cases';
import { Quiz, type QuizQuestion } from '../components/engines/Quiz';
import { SpotDifference } from '../components/spot/SpotDifference';
import { FindObjects } from '../components/spot/FindObjects';
import { OddPicture } from '../components/spot/OddPicture';
import { at, windowed } from '../lib/phases';
import { pick, randInt, sample, shuffle } from '../lib/random';
import { DIFFERENCE_PHASES, FIND_PHASES } from '../lib/scene';
import { THINGS, type Thing } from '../data/world';
import type { Level, ModeDef } from '../types';

/** Things whose outline is easy to tell apart, most familiar first. */
const SHADOW_THINGS = [
  'Banana', 'Car', 'Duck', 'Hat', 'Boat', 'Key', 'Rabbit', 'Carrot', 'Umbrella', 'Elephant', 'Plane', 'Turtle', 'Cherry', 'Scissors', 'Giraffe',
  'Bicycle', 'Ice Cream', 'Crab', 'Dress', 'Teddy Bear', 'Rocket', 'Whale', 'Guitar', 'Grapes', 'Penguin', 'Boots', 'Mushroom', 'Octopus', 'Tractor',
  'Glasses', 'Pineapple', 'Kangaroo', 'Helicopter', 'Kite', 'Flamingo', 'Chair', 'Shark', 'Train', 'Swan', 'Parrot', 'Spoon', 'Squid',
].map(name => THINGS.find(t => t.name === name)!);

const a = (t: Thing) => `${/^[aeiou]/i.test(t.name) ? 'an' : 'a'} ${t.name.toLowerCase()}`;
// Always the plain emoji here, so the shadow or close-up is of exactly the same picture.
const Emoji = ({ t, shadow = false }: { t: Thing; shadow?: boolean }) => (
  <span aria-hidden className="text-6xl leading-none" style={shadow ? { filter: 'brightness(0) opacity(0.8)' } : undefined}>{t.emoji}</span>
);

function makeShadow(level: Level, phase: number): QuizQuestion {
  const target = pick(windowed(SHADOW_THINGS, phase, 15, 10));
  const options = shuffle([target, ...sample(SHADOW_THINGS, phase <= 2 ? 1 : level === 1 ? 2 : level === 2 ? 3 : 5, [target])]);
  // In the tricky phases it is the other way round: find the shadow.
  const reverse = level === 3 && phase % 2 === 0;
  return {
    key: target.name,
    prompt: reverse ? `Which shadow belongs to the ${target.name.toLowerCase()}?` : 'Whose shadow is this?',
    visual: <span className="text-8xl leading-none sm:text-9xl" aria-hidden style={reverse ? undefined : { filter: 'brightness(0) opacity(0.8)' }}>{target.emoji}</span>,
    options: options.map((t, i) => ({ id: t.name, visual: <Emoji t={t} shadow={reverse} />, speak: reverse ? `Shadow ${i + 1}` : t.name })),
    correctId: target.name,
    optionStyle: 'big',
    explain: `It is ${a(target)}!`,
  };
}

const ZOOM = [1.5, 1.6, 1.7, 1.8, 1.9, 2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.8, 3, 3.2];

function makeCloseUp(level: Level, phase: number): QuizQuestion {
  // Step through the list in threes so that every phase mixes fruit, animals, vehicles…
  const target = pick(THINGS.filter((_, i) => i % 15 === (phase * 4) % 15 || i % 15 === (phase * 4 + 7) % 15));
  const same = THINGS.filter(t => t.category === target.category);
  const others = level === 3 ? sample(same, 3, [target]) : sample(THINGS, level === 1 ? 2 : 3, same);
  return {
    key: target.name,
    prompt: 'Look closely! What is it?',
    visual: (
      <span className="flex h-40 w-40 items-center justify-center overflow-hidden rounded-full border-[6px] border-ink bg-white" aria-hidden>
        <span className="block text-8xl leading-none" style={{ transform: `scale(${at(ZOOM, phase)}) translate(${randInt(-14, 14)}%, ${randInt(-14, 14)}%)` }}>{target.emoji}</span>
      </span>
    ),
    options: shuffle([target, ...others]).map(t => (level === 3
      ? { id: t.name, label: t.name }
      : { id: t.name, visual: <Emoji t={t} />, speak: t.name })),
    correctId: target.name,
    optionStyle: level === 3 ? 'chip' : 'big',
    explain: `It is ${a(target)}!`,
  };
}

export const spotModes: ModeDef[] = [
  { id: 'detective', title: 'Crime Scene Finder', emoji: '🕵️', desc: 'Collect two clues and crack the case', phases: photoPhases, render: p => <PhotoGames {...p} detective /> },
  { id: 'photo', title: 'Photo Detective', emoji: '📸', desc: 'Match tiny details in real photographs', phases: photoPhases, render: p => <PhotoGames {...p} /> },
  { id: 'difference', title: 'Spot the Difference', emoji: '🔍', desc: 'Two pictures – find what changed',
    phases: DIFFERENCE_PHASES.length, render: p => <SpotDifference phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'find', title: 'Find the Objects', emoji: '🔎', desc: 'Find the things on the list in a big jumble',
    phases: FIND_PHASES.length, render: p => <FindObjects phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'odd', title: 'Which Is Different?', emoji: '👯', desc: 'All the same… except one!',
    render: p => <OddPicture phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'shadow', title: 'Shadow Match', emoji: '👤', desc: 'Whose shadow is it?',
    render: p => <Quiz makeQuestion={makeShadow} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'closeup', title: 'Close-up', emoji: '🔬', desc: 'Very, very near – what can it be?',
    render: p => <Quiz makeQuestion={makeCloseUp} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
];
