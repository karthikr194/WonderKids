import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { shuffle } from '../../lib/random';
import { DEFAULT_PHASES, windowed } from '../../lib/phases';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { RoundSummary } from '../ui/RoundSummary';
import type { Level } from '../../types';

interface Step { emoji: string; text: string }
const STORIES = [
  { title: 'A chick hatches', level: 1, steps: [{ emoji: '🥚', text: 'An egg' }, { emoji: '🐣', text: 'It cracks open' }, { emoji: '🐥', text: 'A chick!' }] },
  { title: 'A flower grows', level: 1, steps: [{ emoji: '🌰', text: 'Plant a seed' }, { emoji: '🌱', text: 'A shoot pops up' }, { emoji: '🌻', text: 'A flower blooms' }] },
  { title: 'Rainy day', level: 1, steps: [{ emoji: '☁️', text: 'Clouds come' }, { emoji: '🌧️', text: 'It rains' }, { emoji: '🌈', text: 'A rainbow!' }] },
  { title: 'Snack time', level: 1, steps: [{ emoji: '🍌', text: 'A banana' }, { emoji: '🙌', text: 'Peel it' }, { emoji: '😋', text: 'Eat it' }] },
  { title: 'Butterfly', level: 2, steps: [{ emoji: '🥚', text: 'A tiny egg' }, { emoji: '🐛', text: 'A caterpillar' }, { emoji: '🌿', text: 'It sleeps in a cocoon' }, { emoji: '🦋', text: 'A butterfly!' }] },
  { title: 'Making a sandwich', level: 2, steps: [{ emoji: '🍞', text: 'Get bread' }, { emoji: '🧈', text: 'Spread butter' }, { emoji: '🧀', text: 'Add cheese' }, { emoji: '🥪', text: 'Sandwich!' }] },
  { title: 'Bedtime', level: 2, steps: [{ emoji: '🛁', text: 'Have a bath' }, { emoji: '🪥', text: 'Brush teeth' }, { emoji: '📖', text: 'Read a story' }, { emoji: '😴', text: 'Go to sleep' }] },
  { title: 'Building a snowman', level: 2, steps: [{ emoji: '❄️', text: 'It snows' }, { emoji: '⚪', text: 'Roll a big ball' }, { emoji: '⛄', text: 'Build a snowman' }, { emoji: '☀️', text: 'The sun melts it' }] },
  { title: 'Frog life', level: 3, steps: [{ emoji: '🫧', text: 'Frog eggs' }, { emoji: '〰️', text: 'A tadpole' }, { emoji: '🦵', text: 'It grows legs' }, { emoji: '🐸', text: 'A frog!' }] },
  { title: 'Morning', level: 3, steps: [{ emoji: '⏰', text: 'Wake up' }, { emoji: '👕', text: 'Get dressed' }, { emoji: '🥣', text: 'Eat breakfast' }, { emoji: '🎒', text: 'Go to school' }] },
  { title: 'Baking a cake', level: 3, steps: [{ emoji: '🥚', text: 'Mix eggs and flour' }, { emoji: '🔥', text: 'Bake it' }, { emoji: '🎂', text: 'Add candles' }, { emoji: '🥳', text: 'Party time!' }] },
  { title: 'Hatching a turtle', level: 1, steps: [{ emoji: '🥚', text: 'An egg in the sand' }, { emoji: '🐢', text: 'A baby turtle' }, { emoji: '🌊', text: 'Off to the sea' }] },
  { title: 'A cup of juice', level: 1, steps: [{ emoji: '🍊', text: 'Pick an orange' }, { emoji: '🧃', text: 'Squeeze the juice' }, { emoji: '😋', text: 'Drink it' }] },
  { title: 'Washing hands', level: 1, steps: [{ emoji: '🤲', text: 'Dirty hands' }, { emoji: '🧼', text: 'Use soap' }, { emoji: '✨', text: 'All clean' }] },
  { title: 'Birthday present', level: 1, steps: [{ emoji: '🎁', text: 'Get a present' }, { emoji: '🎀', text: 'Open the bow' }, { emoji: '🧸', text: 'A new toy' }] },
  { title: 'An apple tree', level: 2, steps: [{ emoji: '🌱', text: 'A little plant' }, { emoji: '🌳', text: 'A big tree' }, { emoji: '🌸', text: 'It has flowers' }, { emoji: '🍎', text: 'Apples!' }] },
  { title: 'Going swimming', level: 2, steps: [{ emoji: '👙', text: 'Put on swimwear' }, { emoji: '🏊', text: 'Swim in the pool' }, { emoji: '🚿', text: 'Take a shower' }, { emoji: '👕', text: 'Get dressed' }] },
  { title: 'A letter for Grandma', level: 2, steps: [{ emoji: '✏️', text: 'Write a letter' }, { emoji: '✉️', text: 'Put it in an envelope' }, { emoji: '📮', text: 'Post it' }, { emoji: '👵', text: 'Grandma reads it' }] },
  { title: 'A trip by plane', level: 2, steps: [{ emoji: '🧳', text: 'Pack a bag' }, { emoji: '🚕', text: 'Ride to the airport' }, { emoji: '✈️', text: 'Fly in the sky' }, { emoji: '🏖️', text: 'At the beach' }] },
  { title: 'From cow to ice cream', level: 3, steps: [{ emoji: '🐄', text: 'A cow eats grass' }, { emoji: '🥛', text: 'She gives milk' }, { emoji: '❄️', text: 'Mix and freeze it' }, { emoji: '🍦', text: 'Ice cream!' }] },
  { title: 'Making bread', level: 3, steps: [{ emoji: '🌾', text: 'Wheat grows' }, { emoji: '🥣', text: 'Mix the dough' }, { emoji: '🔥', text: 'Bake it in the oven' }, { emoji: '🍞', text: 'Fresh bread' }] },
  { title: 'The whole day', level: 3, steps: [{ emoji: '🌅', text: 'The sun comes up' }, { emoji: '☀️', text: 'It is noon' }, { emoji: '🌇', text: 'The sun goes down' }, { emoji: '🌙', text: 'The moon shines' }, { emoji: '😴', text: 'Everyone sleeps' }] },
  { title: 'Growing up', level: 3, steps: [{ emoji: '👶', text: 'A baby' }, { emoji: '🧒', text: 'A child' }, { emoji: '🧑', text: 'A grown-up' }, { emoji: '🧓', text: 'A grandparent' }] },
  { title: 'To the Moon', level: 3, steps: [{ emoji: '👩‍🚀', text: 'Put on a space suit' }, { emoji: '🚀', text: 'The rocket takes off' }, { emoji: '🌙', text: 'Land on the Moon' }, { emoji: '🌍', text: 'Fly back to Earth' }] },
  { title: 'A year goes by', level: 3, steps: [{ emoji: '⛄', text: 'Winter snow' }, { emoji: '🌷', text: 'Spring flowers' }, { emoji: '🏖️', text: 'Summer at the beach' }, { emoji: '🍂', text: 'Autumn leaves fall' }] },
].sort((a, b) => a.level - b.level) as { title: string; steps: Step[]; level: Level }[];
const ROUNDS = 4;

/** Tap the pictures in the order the story happens. */
export function StoryOrder({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  // Deal this phase's stories without repeats, then start over.
  const deck = useRef<typeof STORIES>([]);
  const pickStory = () => {
    if (!deck.current.length) deck.current = shuffle(windowed(STORIES, phase, DEFAULT_PHASES, ROUNDS + 1));
    return deck.current.pop()!;
  };
  const [story, setStory] = useState(pickStory);
  const [cards, setCards] = useState(() => shuffledSteps(story.steps));
  const [order, setOrder] = useState<number[]>([]);
  const [status, setStatus] = useState<'playing' | 'right' | 'wrong'>('playing');
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [missed, setMissed] = useState(false);

  useEffect(() => { void speak(`${story.title}. What happens first?`, { rate: 0.9 }); }, [story]);

  const tap = (i: number) => {
    if (status !== 'playing' || order.includes(i)) return;
    sfx.tap();
    const next = [...order, i];
    setOrder(next);
    void speak(cards[i].text, { rate: 0.95 });
    if (next.length < cards.length) return;
    const ok = next.every((c, k) => cards[c] === story.steps[k]);
    if (ok) {
      setStatus('right'); sfx.correct(); burst();
      if (!missed) { onResult(true); setResults(r => [...r, true]); }
      void speak(`Yes! ${story.steps.map(s => s.text).join('. Then, ')}.`, { rate: 0.95 });
    } else {
      setStatus('wrong'); sfx.wrong();
      if (!missed) { onResult(false); setResults(r => [...r, false]); }
      setMissed(true);
      void speak('Not quite. Think about what happens first, and try again.');
    }
  };

  const retry = () => { setOrder([]); setStatus('playing'); };
  const next = () => {
    if (round + 1 >= ROUNDS) { setRound(ROUNDS); sfx.win(); return; }
    const s = pickStory();
    setRound(r => r + 1); setStory(s); setCards(shuffledSteps(s.steps)); setOrder([]); setStatus('playing'); setMissed(false);
  };

  if (round >= ROUNDS) {
    return <RoundSummary correct={results.filter(Boolean).length} total={ROUNDS}
      onAgain={() => { const s = pickStory(); setRound(0); setResults([]); setStory(s); setCards(shuffledSteps(s.steps)); setOrder([]); setStatus('playing'); setMissed(false); }}
      onExit={onExit} />;
  }

  return (
    <div className="mx-auto w-full max-w-2xl pb-10">
      <div className="mb-5"><MascotSays onSpeak={() => void speak(`${story.title}. What happens first?`)}>{story.title}: tap the pictures in order!</MascotSays></div>
      <div className={`grid gap-3 ${cards.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : cards.length === 5 ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-3'}`}>
        {cards.map((c, i) => {
          const pos = order.indexOf(i);
          const right = status === 'right';
          return (
            <motion.button key={c.text} type="button" data-step={c.text} onClick={() => tap(i)}
              animate={status === 'wrong' && pos >= 0 ? { x: [0, -6, 6, 0] } : {}}
              className={`chunky relative flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-3xl p-2 ${right ? 'bg-good-soft' : pos >= 0 ? 'bg-accent-soft' : 'bg-paper'}`}>
              {pos >= 0 && <span className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-ink bg-sun text-lg font-black">{pos + 1}</span>}
              <span className="text-6xl" aria-hidden>{c.emoji}</span>
              <span className="text-center text-sm font-black leading-tight sm:text-base">{c.text}</span>
            </motion.button>
          );
        })}
      </div>
      <div className="mt-5 flex justify-center gap-3">
        {status === 'wrong' && <Button variant="sun" onClick={retry}><RotateCcw className="mr-2 inline" size={20} />Try again</Button>}
        {status === 'playing' && order.length > 0 && <Button variant="paper" onClick={retry}>Start over</Button>}
        {status === 'right' && <Button variant="good" onClick={next}>{round + 1 >= ROUNDS ? 'Finish 🎉' : 'Next story ➜'}</Button>}
      </div>
    </div>
  );
}

function shuffledSteps(steps: Step[]): Step[] {
  let s = shuffle(steps);
  for (let t = 0; t < 5 && s.every((x, i) => x === steps[i]); t++) s = shuffle(steps);
  return s;
}
