import type { Level } from '../types';

/** How many phases an activity has unless it says otherwise. */
export const DEFAULT_PHASES = 15;

/** Phases come in three equal parts: easy, medium, tricky. */
export function levelOfPhase(phase: number, total = DEFAULT_PHASES): Level {
  return Math.min(3, Math.max(1, Math.ceil((phase / total) * 3))) as Level;
}

/** Position of a phase inside its easy / medium / tricky part (1–5), for 15-phase activities. */
export const stepInLevel = (phase: number) => ((phase - 1) % 5) + 1;

/**
 * The part of an easy-to-hard list that a phase practises: a window of `size` items that slides
 * from the start (phase 1) to the end (last phase), so every phase brings something new.
 */
export function windowed<T>(items: readonly T[], phase: number, total = DEFAULT_PHASES, size = 10): T[] {
  const n = Math.min(size, items.length);
  const at = total <= 1 ? 0 : (Math.min(phase, total) - 1) / (total - 1);
  const start = Math.round(at * (items.length - n));
  return items.slice(start, start + n);
}

/** Split a list into even groups of about `size`, never leaving a tiny last group. */
export function groups<T>(items: readonly T[], size: number): T[][] {
  const count = Math.max(1, Math.round(items.length / size));
  return Array.from({ length: count }, (_, i) =>
    items.slice(Math.round((i * items.length) / count), Math.round(((i + 1) * items.length) / count)));
}

/** The value for this phase from a table with one entry per phase. */
export const at = <T,>(table: readonly T[], phase: number): T => table[Math.min(table.length, Math.max(1, phase)) - 1];
