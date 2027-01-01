import type { ReactNode } from 'react';

export type SectionId =
  | 'phonics' | 'numberWords' | 'reading' | 'math' | 'time' | 'world' | 'shapesColors' | 'brain' | 'guided' | 'tots' | 'challenge' | 'lab' | 'art' | 'spot'
  | 'mathPlus' | 'grammar' | 'science' | 'geography' | 'coding' | 'sciLab' | 'games';

export const SECTION_IDS: SectionId[] = [
  'phonics', 'numberWords', 'reading', 'math', 'time', 'world', 'shapesColors', 'brain', 'guided', 'tots', 'challenge', 'lab', 'art', 'spot',
  'mathPlus', 'grammar', 'science', 'geography', 'coding', 'sciLab', 'games',
];

/** Children can be 2 to 12 years old. */
export const MIN_AGE = 2;
export const MAX_AGE = 12;
/** A child sees content made for ages within this many years of their own age. */
export const AGE_WINDOW = 3;

export interface SectionStats { xp: number; streak: number; correct: number; attempts: number }

export interface Profile {
  id?: string;
  name: string;
  age: number;
  avatar: string;
  stickers: string[];
  stats: Record<SectionId, SectionStats>;
  /** Best stars (1–3, 0 = not finished) for each phase, keyed `section/activity`. */
  phases?: Record<string, number[]>;
  /** The phase each section opens at, from the child's age or their progress before phases existed. */
  startPhase?: Partial<Record<SectionId, number>>;
  /** Stars earned today, for the daily goal. */
  today?: { date: string; stars: number };
}

export const AVATARS = ['🦁', '🦄', '🦖', '🚀', '🐱', '🐼', '🤖', '👑'];

export type Level = 1 | 2 | 3;

/** A section's colours. Applied as CSS variables, used through the accent-* Tailwind colours. */
export interface Theme {
  accent: string;
  soft: string;
  deep: string;
}

export interface ModeProps {
  level: Level;
  /** 1-based phase being played. */
  phase: number;
  theme: Theme;
  user: Profile;
  /** Report one answered question. Only the first try per question should be reported. */
  onResult: (correct: boolean) => void;
  onExit: () => void;
}

export interface ModeDef {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  /** Heading this activity is listed under, in sections with many of them. */
  group?: string;
  /** Number of phases (default 15). 0 = free play, no phases. */
  phases?: number;
  /** Every phase is open from the start (sets to browse, pictures to colour). */
  openPhases?: boolean;
  /** Short name shown on the phase button. */
  phaseLabel?: (phase: number) => string;
  /** Small picture shown on the phase button instead of a big number. */
  phaseArt?: (phase: number) => ReactNode;
  /** Ages this activity is made for; it is shown to children within AGE_WINDOW years of it. */
  ages?: [number, number];
  render: (props: ModeProps) => ReactNode;
}

export interface SectionDef {
  id: SectionId;
  title: string;
  subtitle: string;
  emoji: string;
  isNew?: boolean;
  /**
   * Ages this section is made for. Matching sections are shown first and marked "For you";
   * sections more than AGE_WINDOW years away are hidden unless a grown-up shows everything.
   */
  ages: [number, number];
  theme: Theme;
  modes: ModeDef[];
}
