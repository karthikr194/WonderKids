/** Science Lab experiments: sink or float, magnets, circuits, states of matter, plant growth. */
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { PredictTest, type LabItem, type Phase } from './PredictTest';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst, fireworks } from '../../lib/confetti';
import { windowed } from '../../lib/phases';
import { pick } from '../../lib/random';
import type { ModeProps } from '../../types';

type Props = Pick<ModeProps, 'phase' | 'onResult' | 'onExit'>;

/** Predict-and-test labs have this many phases, each with its own stretch of the things to test. */
export const LAB_PHASES = 5;
const things = (items: LabItem[], phase: number) => windowed(items, phase, LAB_PHASES, 7);

// ---------- sink or float ----------

const FLOATERS: LabItem[] = [
  { name: 'Wooden block', emoji: '🪵', result: true, why: 'Wood is lighter than the same amount of water, so it floats.' },
  { name: 'Coin', emoji: '🪙', result: false, why: 'A coin is small but heavy metal – heavier than the water it pushes away, so it sinks.' },
  { name: 'Rubber duck', emoji: '🦆', result: true, why: 'It is hollow and full of air, so it floats.' },
  { name: 'Stone', emoji: '🪨', result: false, why: 'A stone is heavier than the water it pushes away, so it sinks.' },
  { name: 'Leaf', emoji: '🍃', result: true, why: 'A leaf is light and flat, so it floats.' },
  { name: 'Key', emoji: '🔑', result: false, why: 'Metal keys are heavy for their size, so they sink.' },
  { name: 'Apple', emoji: '🍎', result: true, why: 'Apples have lots of air inside, so they float.' },
  { name: 'Ice cube', emoji: '🧊', result: true, why: 'Ice is lighter than water, so it floats – that is why icebergs float!' },
  { name: 'Marble', emoji: '🔮', result: false, why: 'Glass is heavier than water, so a marble sinks.' },
  { name: 'Plastic ball', emoji: '⚽', result: true, why: 'It is full of air, so it floats.' },
  { name: 'Spoon', emoji: '🥄', result: false, why: 'A steel spoon is heavy for its size, so it sinks.' },
  { name: 'Coconut', emoji: '🥥', result: true, why: 'Coconuts float – they can travel across the sea to new beaches!' },
];

function WaterTank({ item, phase }: { item: LabItem; phase: Phase }) {
  const y = phase === 'predict' ? -70 : item.result ? 12 : 120;
  return (
    <div className="relative mx-auto h-56 w-full max-w-sm overflow-hidden rounded-2xl border-[3px] border-ink bg-gradient-to-b from-sky-50 to-sky-50">
      <div className="absolute inset-x-0 bottom-0 h-[70%] bg-sky-300/70" />
      <motion.div className="absolute left-1/2 top-1/3 -translate-x-1/2 text-6xl" animate={{ y }}
        transition={{ duration: 1.2, ease: phase === 'predict' ? 'easeOut' : 'easeIn' }}>{item.emoji}</motion.div>
    </div>
  );
}

export const SinkFloat = (p: Props) => <PredictTest {...p} items={things(FLOATERS, p.phase)}
  intro="Will it sink or float? Make your prediction, then watch!" question={i => `Will the ${i.name.toLowerCase()} float?`}
  yes="Float" no="Sink" scene={(i, ph) => <WaterTank item={i} phase={ph} />} />;

// ---------- magnets ----------

const MAGNETIC: LabItem[] = [
  { name: 'Iron nail', emoji: '🔩', result: true, why: 'Iron is magnetic, so the magnet pulls the nail.' },
  { name: 'Paper clip', emoji: '📎', result: true, why: 'Paper clips are made of steel, which has iron in it.' },
  { name: 'Wooden pencil', emoji: '✏️', result: false, why: 'Wood is not magnetic.' },
  { name: 'Plastic toy', emoji: '🧸', result: false, why: 'Plastic is not magnetic.' },
  { name: 'Steel spoon', emoji: '🥄', result: true, why: 'Most steel contains iron, so the magnet attracts it.' },
  { name: 'Glass marble', emoji: '🔮', result: false, why: 'Glass is not magnetic.' },
  { name: 'Rubber band', emoji: '➰', result: false, why: 'Rubber is not magnetic.' },
  { name: 'Safety pin', emoji: '🧷', result: true, why: 'Safety pins are steel, so they stick to a magnet.' },
  { name: 'Aluminium can', emoji: '🥫', result: false, why: 'Aluminium is a metal, but it is NOT magnetic – a surprise for many people!' },
  { name: 'Gold ring', emoji: '💍', result: false, why: 'Gold is a metal, but it is not magnetic.' },
];

function MagnetScene({ item, phase }: { item: LabItem; phase: Phase }) {
  const pulled = phase !== 'predict' && item.result;
  return (
    <div className="relative mx-auto flex h-40 w-full max-w-sm items-center">
      <span className="absolute left-2 text-7xl" aria-hidden>🧲</span>
      <motion.span className="absolute text-6xl" initial={{ left: '70%' }}
        animate={{ left: pulled ? '30%' : phase === 'testing' ? ['70%', '64%', '70%'] : '70%' }}
        transition={{ duration: pulled ? 0.9 : 0.8 }}>{item.emoji}</motion.span>
    </div>
  );
}

export const MagnetLab = (p: Props) => <PredictTest {...p} items={things(MAGNETIC, p.phase)}
  intro="Which things does a magnet pull? Predict, then test!" question={i => `Will the magnet pull the ${i.name.toLowerCase()}?`}
  yes="It sticks" no="No pull" scene={(i, ph) => <MagnetScene item={i} phase={ph} />} />;

// ---------- circuits ----------

const CONDUCTORS: LabItem[] = [
  { name: 'Copper wire', emoji: '〰️', result: true, why: 'Copper is a metal and a great conductor – that is why wires are made of it.' },
  { name: 'Iron nail', emoji: '🔩', result: true, why: 'Metals conduct electricity, so the bulb lights up.' },
  { name: 'Plastic ruler', emoji: '📏', result: false, why: 'Plastic is an insulator – electricity cannot flow through it.' },
  { name: 'Rubber eraser', emoji: '🧽', result: false, why: 'Rubber is an insulator. Electricians wear rubber gloves for safety!' },
  { name: 'Coin', emoji: '🪙', result: true, why: 'Coins are metal, so they conduct electricity.' },
  { name: 'Wooden stick', emoji: '🥢', result: false, why: 'Dry wood is an insulator.' },
  { name: 'Aluminium foil', emoji: '🫓', result: true, why: 'Aluminium is a metal, so it conducts electricity.' },
  { name: 'Pencil lead', emoji: '✏️', result: true, why: 'Pencil "lead" is graphite, which conducts electricity – a surprise!' },
  { name: 'Glass', emoji: '🥛', result: false, why: 'Glass is an insulator.' },
  { name: 'Paper', emoji: '📄', result: false, why: 'Paper is an insulator.' },
];

function Circuit({ item, phase }: { item: LabItem; phase: Phase }) {
  const lit = phase === 'done' && item.result;
  return (
    <svg viewBox="0 0 320 170" className="mx-auto w-full max-w-sm" role="img" aria-label={lit ? 'The bulb is glowing' : 'The bulb is off'}>
      <path d="M40 130 V40 H280 V130 H190 M130 130 H40" fill="none" stroke="#23264A" strokeWidth="6" strokeLinecap="round" />
      <rect x="20" y="70" width="40" height="40" rx="6" fill="#FF9F1C" stroke="#23264A" strokeWidth="4" />
      <text x="40" y="97" textAnchor="middle" fontWeight="900" fontSize="20">🔋</text>
      <circle cx="160" cy="40" r="26" fill={lit ? '#FFE066' : '#F1F1F1'} stroke="#23264A" strokeWidth="4" />
      {lit && <circle cx="160" cy="40" r="42" fill="#FFE066" opacity="0.35" />}
      <text x="160" y="48" textAnchor="middle" fontSize="22">💡</text>
      <text x="160" y="142" textAnchor="middle" fontSize="40">{item.emoji}</text>
      <text x="160" y="166" textAnchor="middle" fontSize="12" fontWeight="800" fill="#5b5f86">test gap</text>
    </svg>
  );
}

export const CircuitLab = (p: Props) => <PredictTest {...p} items={things(CONDUCTORS, p.phase)}
  intro="Put something in the gap of the circuit. Will the bulb light up?" question={i => `Will the bulb light with the ${i.name.toLowerCase()}?`}
  yes="Bulb lights" no="Stays dark" scene={(i, ph) => <Circuit item={i} phase={ph} />} />;

// ---------- states of matter ----------

type State = 'solid' | 'liquid' | 'gas';
const stateAt = (t: number): State => (t <= 0 ? 'solid' : t < 100 ? 'liquid' : 'gas');
const TASKS: { goal: State; say: string }[] = [
  { goal: 'solid', say: 'Freeze the water into ice.' },
  { goal: 'gas', say: 'Boil the water into steam.' },
  { goal: 'liquid', say: 'Make it liquid water again.' },
];

function Particles({ state }: { state: State }) {
  const dots = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);
  return (
    <div className="relative mx-auto h-48 w-full max-w-xs overflow-hidden rounded-2xl border-[3px] border-ink bg-sky-50">
      {dots.map(i => {
        const col = i % 6, row = Math.floor(i / 6);
        const solid = { left: `${18 + col * 12}%`, top: `${45 + row * 12}%` };
        return <motion.span key={i} className="absolute h-4 w-4 rounded-full border-2 border-ink bg-sky-400"
          animate={state === 'solid' ? { ...solid, x: [0, 1, -1, 0] }
            : state === 'liquid' ? { left: `${10 + ((i * 37) % 80)}%`, top: `${55 + ((i * 17) % 35)}%`, x: [0, 6, -6, 0], y: [0, -4, 4, 0] }
            : { left: `${(i * 41) % 92}%`, top: `${(i * 29) % 90}%`, x: [0, 30, -30, 0], y: [0, -30, 30, 0] }}
          transition={{ duration: state === 'solid' ? 0.3 : state === 'liquid' ? 1.6 : 1.1, repeat: Infinity, repeatType: 'mirror' }} />;
      })}
    </div>
  );
}

export function StatesOfMatter({ onResult, onExit }: Omit<Props, 'phase'>) {
  const [temp, setTemp] = useState(25);
  const [task, setTask] = useState(0);
  const [done, setDone] = useState(false);
  const state = stateAt(temp);
  const goal = TASKS[task % TASKS.length];
  useEffect(() => { void speak(`Move the temperature slider. ${TASKS[0].say}`); }, []);
  useEffect(() => {
    if (!done && state === goal.goal) {
      setDone(true); onResult(true); sfx.correct(); burst();
      void speak(goal.goal === 'solid' ? 'Brr! At zero degrees water freezes into ice. The particles hold tight.'
        : goal.goal === 'gas' ? 'At one hundred degrees water boils into steam. The particles fly apart!'
        : 'Between zero and one hundred degrees water is a liquid. The particles slide past each other.');
    }
  }, [state, goal, done, onResult]);
  const next = () => { if (task + 1 >= 6) { fireworks(); onExit(); return; } setTask(t => t + 1); setDone(false); void speak(TASKS[(task + 1) % 3].say); };
  return (
    <div className="mx-auto w-full max-w-xl pb-10 text-center">
      <div className="mb-4 text-left"><MascotSays onSpeak={() => void speak(goal.say)}>{goal.say} ({task + 1} of 6)</MascotSays></div>
      <div className="chunky mb-4 rounded-[2rem] bg-paper p-4">
        <Particles state={state} />
        <p className="mt-3 text-3xl font-black">{state === 'solid' ? '🧊 Ice (solid)' : state === 'liquid' ? '💧 Water (liquid)' : '♨️ Steam (gas)'}</p>
      </div>
      <label className="chunky-sm mb-4 block rounded-2xl bg-paper p-4 text-left font-black">
        🌡️ Temperature: <span className="text-2xl">{temp} °C</span>
        <input type="range" min={-20} max={120} value={temp} onChange={e => setTemp(Number(e.target.value))} className="mt-2 w-full accent-[#4F46E5]" aria-label="Temperature in degrees Celsius" />
        <span className="flex justify-between text-xs text-ink-soft"><span>−20 °C</span><span>0 °C freezes</span><span>100 °C boils</span><span>120 °C</span></span>
      </label>
      {done && <Button variant="good" size="lg" onClick={next}>{task + 1 >= 6 ? 'Finish 🎉' : 'Next challenge ➜'}</Button>}
    </div>
  );
}

// ---------- plant growth ----------

function grow(water: number, sun: number, days: number) {
  // Best: medium water (40–70) and plenty of sun (60+). Too much water drowns the roots.
  const w = water < 15 ? 0.1 : water > 85 ? 0.3 : 1 - Math.abs(water - 55) / 60;
  const s = sun < 15 ? 0.1 : Math.min(1, sun / 70);
  const health = Math.max(0, Math.min(1, w * s));
  return { height: Math.round(days * 3 * health), health };
}

export function PlantLab({ onResult, onExit }: Omit<Props, 'phase'>) {
  const [water, setWater] = useState(pick([10, 90, 30]));
  const [sun, setSun] = useState(pick([10, 30, 50]));
  const [days, setDays] = useState(0);
  const [tries, setTries] = useState(0);
  useEffect(() => { void speak('Choose how much water and sunlight the plant gets, then grow it for a week. Can you grow the tallest, healthiest plant?'); }, []);
  const { height, health } = grow(water, sun, days);
  const healthy = days === 7 && health >= 0.8;
  const run = () => {
    setDays(0);
    let d = 0;
    const id = setInterval(() => {
      d++; setDays(d);
      if (d >= 7) {
        clearInterval(id);
        const ok = grow(water, sun, 7).health >= 0.8;
        if (tries === 0) onResult(ok);
        setTries(t => t + 1);
        if (ok) { sfx.correct(); fireworks(); void speak('A tall, healthy plant! Plants need the right amount of water and plenty of sunlight.'); }
        else { sfx.wrong(); void speak(water > 85 ? 'Too much water! The roots cannot breathe.' : water < 15 ? 'The plant is thirsty. It needs more water.' : sun < 60 ? 'The plant needs more sunlight to make its food.' : 'Almost! Try a little less or more water.'); }
      }
    }, 350);
  };
  const leaves = Math.max(0, Math.floor(height / 4));
  return (
    <div className="mx-auto w-full max-w-xl pb-10 text-center">
      <div className="mb-4 text-left"><MascotSays>Grow the healthiest plant: pick water and sunlight, then press Grow.</MascotSays></div>
      <div className="chunky mb-4 rounded-[2rem] bg-gradient-to-b from-sky-100 to-paper p-4">
        <div className="relative mx-auto flex h-56 w-48 flex-col items-center justify-end">
          <span className="absolute right-0 top-0 text-5xl" style={{ opacity: 0.3 + sun / 140 }} aria-hidden>☀️</span>
          <div className="flex flex-col-reverse items-center" style={{ filter: health < 0.5 && days > 0 ? 'grayscale(0.7) sepia(0.4)' : undefined }}>
            <div className="w-2 rounded bg-green-700" style={{ height: `${Math.min(150, height * 7)}px` }} />
            <div className="absolute flex flex-col-reverse items-center" style={{ bottom: 40 }}>
              {Array.from({ length: Math.min(8, leaves) }, (_, i) => <span key={i} className="-my-1 text-2xl" style={{ transform: `translateX(${i % 2 ? 14 : -14}px)` }}>🌿</span>)}
            </div>
            {healthy && <span className="absolute text-3xl" style={{ bottom: Math.min(150, height * 7) + 30 }}>🌼</span>}
          </div>
          <div className="h-10 w-40 rounded-b-3xl rounded-t-lg border-[3px] border-ink bg-orange-300" />
        </div>
        <p className="mt-2 text-xl font-black">Day {days} of 7 · {height} cm {days === 7 ? (healthy ? '· healthy! 🌟' : '· not healthy 😟') : ''}</p>
      </div>
      <label className="chunky-sm mb-3 block rounded-2xl bg-paper p-3 text-left font-black">💧 Water: {water}%
        <input type="range" min={0} max={100} value={water} onChange={e => { setWater(Number(e.target.value)); setDays(0); }} className="w-full accent-sky-500" aria-label="Water" /></label>
      <label className="chunky-sm mb-4 block rounded-2xl bg-paper p-3 text-left font-black">☀️ Sunlight: {sun}%
        <input type="range" min={0} max={100} value={sun} onChange={e => { setSun(Number(e.target.value)); setDays(0); }} className="w-full accent-yellow-500" aria-label="Sunlight" /></label>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="good" size="lg" onClick={run} disabled={days > 0 && days < 7}>🌱 Grow 7 days</Button>
        <Button variant="paper" size="lg" onClick={onExit}>Done</Button>
      </div>
    </div>
  );
}
