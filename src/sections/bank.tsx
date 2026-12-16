import type { QuizQuestion } from '../components/engines/Quiz';
import { pick, sample, shuffle } from '../lib/random';
import type { Level } from '../types';

/** One multiple-choice question. `level` 1 = easiest; questions up to the child's level are asked. */
export interface BankItem {
  q: string;
  a: string;
  wrong: string[];
  emoji?: string;
  level?: Level;
  explain?: string;
}

/** A quiz-question maker that draws from a fixed bank, harder questions unlocking with level. */
export function bankQuiz(items: BankItem[], prefix: string) {
  return (level: Level): QuizQuestion => {
    const pool = items.filter(i => (i.level ?? 1) <= level);
    const item = pick(pool.length ? pool : items);
    const labels = shuffle([item.a, ...sample(item.wrong, 3)]);
    return {
      key: `${prefix}:${item.q}`,
      prompt: item.q,
      visual: item.emoji ? <span className="text-7xl leading-none sm:text-8xl" aria-hidden>{item.emoji}</span> : undefined,
      options: labels.map(label => ({ id: label, label })),
      correctId: item.a,
      optionStyle: 'chip',
      explain: item.explain ?? `The answer is ${item.a}.`,
    };
  };
}

/** Big bold text as a quiz visual (sums, sentences, numbers). */
export const Display = ({ children, small = false }: { children: React.ReactNode; small?: boolean }) => (
  <p className={`text-center font-black leading-tight ${small ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl'}`}>{children}</p>
);
