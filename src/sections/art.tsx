import { TRACE_PHASES, TraceDraw } from '../components/art/TraceDraw';
import { ColoringBook } from '../components/art/ColoringBook';
import { ColorByNumber } from '../components/art/ColorByNumber';
import { LetterTrace, TRACE_SETS } from '../components/challenge/LetterTrace';
import { FingerPaint } from '../components/tots/FingerPaint';
import { DrawingSvg } from '../components/ui/DrawingSvg';
import { DRAWINGS } from '../data/pictures';
import type { ModeDef } from '../types';

export const artModes: ModeDef[] = [
  { id: 'trace', title: 'Trace & Draw', emoji: '✏️', desc: 'Follow the dots: lines, shapes, then whole pictures',
    phases: TRACE_PHASES.length, phaseLabel: p => TRACE_PHASES[p - 1].label,
    render: p => <TraceDraw phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'colour', title: 'Colouring Book', emoji: '🖍️', desc: 'Tap to colour, any way you like',
    phases: DRAWINGS.length, openPhases: true, phaseLabel: p => DRAWINGS[p - 1].name, phaseArt: p => <DrawingSvg drawing={DRAWINGS[p - 1]} plain />,
    render: p => <ColoringBook phase={p.phase} user={p.user} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'number', title: 'Colour by Number', emoji: '🔢', desc: 'Match the numbers to find the hidden colours',
    phases: DRAWINGS.length, render: p => <ColorByNumber phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'letters', title: 'Trace Letters', emoji: '🔤', desc: 'ABC, abc, 123 and first words',
    phases: TRACE_SETS.length, openPhases: true, phaseLabel: p => TRACE_SETS[p - 1].join(' '),
    render: p => <LetterTrace phase={p.phase} onResult={p.onResult} /> },
  { id: 'paint', title: 'Finger Paint', emoji: '🎨', desc: 'Paint, rainbows and stamps', phases: 0,
    render: p => <FingerPaint onResult={p.onResult} /> },
];
