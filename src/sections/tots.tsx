import { BalloonPop } from '../components/tots/BalloonPop';
import { Peekaboo } from '../components/tots/Peekaboo';
import { TapCount } from '../components/tots/TapCount';
import { ShapeSorter } from '../components/tots/ShapeSorter';
import { FingerPaint } from '../components/tots/FingerPaint';
import type { ModeDef } from '../types';

/** Ages 2–4: no reading needed, everything is spoken, big targets, nothing to get "wrong". */
export const totsModes: ModeDef[] = [
  { id: 'balloons', title: 'Balloon Pop', emoji: '🎈', desc: 'Pop the colours, letters and numbers Ollie asks for',
    render: p => <BalloonPop phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'peekaboo', title: 'Peekaboo', emoji: '🙈', desc: 'Where’s the cow? Moo! Find the animal',
    render: p => <Peekaboo phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'count', title: 'Tap & Count', emoji: '🦆', desc: 'Tap each one – Ollie counts out loud',
    render: p => <TapCount phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'sorter', title: 'Shape Sorter', emoji: '🔺', desc: 'Drag the shape into its hole',
    render: p => <ShapeSorter phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'paint', title: 'Finger Paint', emoji: '🖍️', desc: 'Paint, rainbows and stamps', phases: 0,
    render: p => <FingerPaint onResult={p.onResult} /> },
];
