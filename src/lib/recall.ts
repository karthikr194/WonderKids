import { CATEGORIES, THINGS } from '../data/world';
import { sample, shuffle, randInt } from './random';

export type RecallKind = 'missing' | 'order' | 'places' | 'spell';
export const recallPhases = 24;
const words = THINGS.filter(t => /^[a-z]{3,5}$/i.test(t.name)).sort((a,b) => a.name.length - b.name.length);

export function recallBoard(kind: RecallKind, phase: number, round: number) {
  const tier = Math.floor((phase - 1) / 8);
  const length = 2 + Math.floor((phase - 1) / 6);
  if (kind === 'spell') {
    const start = Math.floor((phase - 1) * (words.length - 3) / (recallPhases - 1));
    const thing = words[start + round];
    const letters = [...thing.name.toUpperCase()];
    const extras = sample([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], tier, letters);
    return { study: [thing], choices: shuffle([...letters, ...extras]), answer: letters, hidden: -1 };
  }
  const category = CATEGORIES[((phase - 1) * 3 + round) % CATEGORIES.length];
  const pool = THINGS.filter(t => t.category === category);
  const count = kind === 'places' ? [4, 6, 9][tier] : length + Number(kind === 'missing');
  const study = sample(pool, count);
  const names = study.map(t => t.name);
  const hidden = randInt(0, count - 1);
  const answer = kind === 'missing' ? [names[hidden]] : kind === 'places' ? sample(names, tier + 2) : names;
  const choices = kind === 'places' ? names : kind === 'missing'
    ? shuffle([...answer, ...sample(pool.filter(t => !study.includes(t)), tier + 1).map(t => t.name)])
    : shuffle(names);
  return { study, choices, answer, hidden };
}
