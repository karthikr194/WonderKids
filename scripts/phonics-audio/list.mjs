// Prints everything the phonics games say, as JSON, for words.py.
import { build } from 'esbuild';

const { outputFiles } = await build({
  stdin: { contents: "export { PHONICS_SPEECH } from './src/data/phonicsSpeech'; export { FAMILY_WORDS } from './src/data/wordFamilies'; export { CVC_WORDS, TEAM_WORDS } from './src/data/phonics';", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, format: 'esm', platform: 'node',
});
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
const units = Object.fromEntries([...m.FAMILY_WORDS, ...m.CVC_WORDS, ...m.TEAM_WORDS].map(w => [w.word, w.units]));
console.log(JSON.stringify(m.PHONICS_SPEECH.map(s => ({ ...s, units: units[s.text] }))));
