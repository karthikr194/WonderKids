import { useEffect, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { speak } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { numberToWords } from '../../lib/numberWords';
import { SCENE, describeChange, differenceScene, type DifferenceScene, type Place } from '../../lib/scene';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { TotsCelebrate } from '../tots/TotsCelebrate';
import { LookArt } from './LookArt';

const ROUNDS = 3;

function Backdrop({ place }: { place: Place }) {
  const { w, h } = SCENE;
  const cloud = (x: number, y: number) => <path d={`M${x} ${y} q-4 -14 12 -14 q8 -14 22 -4 q18 -2 14 18 Z`} fill="#fff" opacity="0.9" />;
  switch (place) {
    case 'meadow': return <><rect width={w} height={h} fill="#cdeeff" />{cloud(130, 30)}<path d={`M0 110 Q90 60 180 100 T${w} 90 V${h} H0 Z`} fill="#bfe8a2" /><path d={`M0 160 Q150 130 ${w} 165 V${h} H0 Z`} fill="#a4db85" /></>;
    case 'sea': return <><rect width={w} height={h} fill="#dff4ff" />{cloud(90, 24)}<path d={`M0 78 q20 -12 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V${h} H0 Z`} fill="#8fd3f5" /><path d={`M0 212 Q160 196 ${w} 214 V${h} H0 Z`} fill="#f3dca2" /></>;
    case 'town': return <><rect width={w} height={h} fill="#e4f1ff" />{cloud(200, 28)}<path d="M0 100 V70 H40 V52 H78 V78 H118 V60 H160 V84 H206 V56 H246 V74 H284 V62 H320 V100 Z" fill="#cbd8ee" /><rect y="98" width={w} height={h - 98} fill="#d5e6c0" /><rect y="196" width={w} height={h - 196} fill="#c3c8d4" /></>;
    case 'party': return <><rect width={w} height={h} fill="#fff0d9" /><path d="M0 4 Q160 30 320 4" fill="none" stroke="#23264a" strokeWidth="1.5" />{[20, 65, 110, 155, 200, 245, 290].map((x, i) => <path key={x} d={`M${x} ${9 + 7 * Math.sin((x / 320) * Math.PI)} h18 l-9 16 Z`} fill={['#ff8fc0', '#4d8dff', '#ffd43b', '#34c46b'][i % 4]} />)}<rect y="205" width={w} height={h - 205} fill="#f3cfa3" /></>;
    case 'night': return <><rect width={w} height={h} fill="#5563b8" />{[[20, 20], [70, 60], [120, 14], [170, 70], [225, 22], [300, 58], [262, 78]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" fill="#fff4b8" />)}<path d="M296 12 a14 14 0 1 0 8 24 a16 16 0 0 1 -8 -24 Z" fill="#ffe58a" /><path d={`M0 96 Q160 66 ${w} 100 V${h} H0 Z`} fill="#8fb79a" /></>;
  }
}

/** Two pictures that are almost the same: tap everything that changed. */
export function SpotDifference({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [round, setRound] = useState(0);
  const [scene, setScene] = useState<DifferenceScene>(() => differenceScene(phase));
  const [found, setFound] = useState<number[]>([]);
  const [slips, setSlips] = useState(0);
  const [hint, setHint] = useState<number | null>(null);
  const [miss, setMiss] = useState<{ side: string; x: number; y: number } | null>(null);
  const [note, setNote] = useState('');

  const differences = scene.items.filter(i => i.change);
  const total = differences.length;
  const solved = found.length === total;
  const ask = total === 1 ? 'Find the one thing that is different!' : `Find ${numberToWords(total)} differences!`;
  useEffect(() => { if (round < ROUNDS) void speak(ask, { rate: 0.9 }); }, [scene, round, ask]);
  useEffect(() => {
    if (!miss) return;
    const t = setTimeout(() => setMiss(null), 600);
    return () => clearTimeout(t);
  }, [miss]);

  const deal = (n: number) => { setRound(n); setScene(differenceScene(phase)); setFound([]); setHint(null); setNote(''); };

  const tap = (e: React.MouseEvent<SVGSVGElement>, side: string) => {
    if (solved) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * SCENE.w;
    const y = ((e.clientY - r.top) / r.height) * SCENE.h;
    // The nearest picture under the finger, with a little room around it.
    const hit = [...scene.items].map(i => ({ i, d: Math.hypot(i.x - x, i.y - y) })).filter(({ i, d }) => d <= i.size / 2 + 8)
      .sort((a, b) => a.d - b.d)[0]?.i;
    if (hit?.change) {
      if (found.includes(hit.key)) return;
      const now = [...found, hit.key];
      setFound(now);
      setHint(null);
      onResult(true);
      const said = describeChange(hit);
      setNote(said);
      if (now.length === total) { sfx.correct(); burst(true); void speak(`${said} You found them all!`); }
      else { sfx.pop(); void speak(said); }
    } else {
      sfx.boing();
      setMiss({ side, x, y });
      setSlips(s => s + 1);
    }
  };

  if (round >= ROUNDS) {
    return <TotsCelebrate emoji="🔍" stars={slips <= 2 ? 3 : slips <= 7 ? 2 : 1} onAgain={() => { setSlips(0); deal(0); }} onExit={onExit} />;
  }

  return (
    <div className="mx-auto w-full max-w-4xl pb-10">
      <div className="mb-4"><MascotSays onSpeak={() => void speak(ask)}>{ask} <span className="text-ink-soft">({round + 1}/{ROUNDS})</span></MascotSays></div>
      <div className="mx-auto grid max-w-[min(100%,48vh)] gap-3 sm:max-w-none sm:grid-cols-2">
        {(['left', 'right'] as const).map(side => (
          <svg key={side} viewBox={`0 0 ${SCENE.w} ${SCENE.h}`} data-scene={side} onClick={e => tap(e, side)}
            role="img" aria-label={side === 'left' ? 'First picture' : 'Second picture'}
            className="chunky w-full cursor-pointer select-none rounded-3xl">
            <Backdrop place={scene.place} />
            {scene.items.map(i => {
              const look = i[side];
              return (
                <g key={i.key} data-item={i.key} data-change={i.change}>
                  {look && <svg x={i.x - i.size / 2} y={i.y - i.size / 2} width={i.size} height={i.size} viewBox="0 0 200 200"><LookArt look={look} /></svg>}
                  {(found.includes(i.key) || hint === i.key) && (
                    <circle cx={i.x} cy={i.y} r={i.size / 2 + 3} fill="none" stroke={found.includes(i.key) ? '#16a34a' : '#fb923c'} strokeWidth="5"
                      strokeDasharray={found.includes(i.key) ? undefined : '10 7'} />
                  )}
                </g>
              );
            })}
            {miss?.side === side && <path d={`M${miss.x - 8} ${miss.y - 8} l16 16 m0 -16 l-16 16`} stroke="#dc2626" strokeWidth="5" strokeLinecap="round" />}
          </svg>
        ))}
      </div>
      <p className="mt-4 min-h-7 text-center text-lg font-bold" role="status">{note}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <span className="chunky-sm rounded-2xl bg-paper px-4 py-2 text-2xl" aria-label={`${found.length} of ${total} found`}>
          {Array.from({ length: total }, (_, i) => <span key={i} className={i < found.length ? '' : 'opacity-25 grayscale'}>⭐</span>)}
        </span>
        {solved
          ? <Button variant="good" onClick={() => { if (round + 1 >= ROUNDS) sfx.win(); deal(round + 1); }}>{round + 1 >= ROUNDS ? 'Finish 🎉' : 'Next ➜'}</Button>
          : <button type="button" onClick={() => { setHint(differences.find(d => !found.includes(d.key))!.key); setSlips(s => s + 1); sfx.tap(); }}
            className="chunky-sm flex h-12 items-center gap-1.5 rounded-2xl bg-paper px-4 font-black"><Lightbulb size={22} />Hint</button>}
      </div>
    </div>
  );
}
