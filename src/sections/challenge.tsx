import { LetterTrace } from '../components/challenge/LetterTrace';
import { MathSprint } from '../components/challenge/MathSprint';
import { StoryOrder } from '../components/challenge/StoryOrder';
import { SpellingBee } from '../components/challenge/SpellingBee';
import type { ModeDef } from '../types';

/** Ages 6+: writing, speed, sequencing and spelling. */
export const challengeModes: ModeDef[] = [
  { id: 'trace', title: 'Letter Tracing', emoji: '✍️', desc: 'Trace letters and numbers – get up to 3 stars',
    render: p => <LetterTrace level={p.level} onResult={p.onResult} /> },
  { id: 'sprint', title: 'Math Sprint', emoji: '⏱️', desc: '60 seconds of sums – beat your best!',
    render: p => <MathSprint level={p.level} user={p.user} onResult={p.onResult} /> },
  { id: 'story', title: 'Story Order', emoji: '📚', desc: 'Put the story pictures in order',
    render: p => <StoryOrder level={p.level} onResult={p.onResult} onExit={p.onExit} /> },
  { id: 'spell', title: 'Spelling Bee', emoji: '🐝', desc: 'Hear a word, type it on the keyboard',
    render: p => <SpellingBee level={p.level} onResult={p.onResult} onExit={p.onExit} /> },
];
