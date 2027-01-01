// Lists the recorded words in src/data/spokenClips.ts, so the app knows which it can play.
import { readdirSync, writeFileSync } from 'node:fs';
const names = readdirSync('public/audio/words').filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)).sort();
writeFileSync('src/data/spokenClips.ts', `/** Recordings in public/audio/words (made by scripts/phonics-audio, listed by index.mjs). */
export const SPOKEN_CLIPS: string[] = \`
${names.join('\n')}
\`.trim().split('\\n');
`);
console.log(names.length, 'clips');
