import { LetterTrace, TRACE_SETS } from '../components/challenge/LetterTrace';
import { MathSprint } from '../components/challenge/MathSprint';
import { StoryOrder } from '../components/challenge/StoryOrder';
import { SpellingBee } from '../components/challenge/SpellingBee';
import type { ModeDef } from '../types';

/** Ages 6+: writing, speed, sequencing and spelling. */
export const challengeModes: ModeDef[] = [
  { id: 'trace', title: 'Letter Tracing', emoji: '✍️', desc: 'Trace letters, numbers and words',
    phases: TRACE_SETS.length, openPhases: true, phaseLabel: p => TRACE_SETS[p - 1].join(' '),
    render: p => <LetterTrace phase={p.phase} onResult={p.onResult} /> },
  { id: 'sprint', title: 'Math Sprint', emoji: '⏱️', desc: '60 seconds of sums – beat your best!',
    render: p => <MathSprint phase={p.phase} user={p.user} onResult={p.onResult} /> },
  { id: 'story', title: 'Story Order', emoji: '📚', desc: 'Put the story pictures in order',
    render: p => <StoryOrder phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'spell', title: 'Spelling Bee', emoji: '🐝', desc: 'Hear a word, type it on the keyboard',
    render: p => <SpellingBee phase={p.phase} onResult={p.onResult} onExit={p.onExit} /> },
];
