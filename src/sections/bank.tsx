import { pick, sample, shuffle } from '../lib/random';
import { Quiz, type QuizQuestion } from '../components/engines/Quiz';
import { windowed } from '../lib/phases';
import type { Level, ModeDef } from '../types';

/** One multiple-choice question. `level` 1 = easiest; questions up to the child's level are asked. */
export interface BankItem {
  q: string;
  a: string;
  wrong: string[];
  emoji?: string;
  level?: Level;
  explain?: string;
}

/** Phases and questions per round of quizzes made from a short question bank. */
export const BANK = { phases: 5, rounds: 6 };

/** A quiz-question maker that moves through a fixed bank from its easiest to its hardest questions. */
export function bankQuiz(items: BankItem[], prefix: string) {
  const sorted = [...items].sort((a, b) => (a.level ?? 1) - (b.level ?? 1));
  return (_level: Level, phase: number): QuizQuestion => {
    const item = pick(windowed(sorted, phase, BANK.phases, BANK.rounds));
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

/** A mode that is a plain quiz. */
export const quiz = (make: (l: Level, phase: number) => QuizQuestion, rounds?: number): ModeDef['render'] => p =>
  <Quiz makeQuestion={make} level={p.level} phase={p.phase} rounds={rounds} onResult={p.onResult} onExit={p.onExit} />;

/** Big bold text as a quiz visual (sums, sentences, numbers). */
export const Display = ({ children, small = false }: { children: React.ReactNode; small?: boolean }) => (
  <p className={`text-center font-black leading-tight ${small ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl'}`}>{children}</p>
);
