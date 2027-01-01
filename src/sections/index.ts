import type React from 'react';
import { AGE_WINDOW, type SectionDef, type SectionId, type Theme } from '../types';
import { phonicsModes } from './phonics';
import { numberWordModes } from './numberWords';
import { readingModes } from './reading';
import { mathModes } from './math';
import { timeModes } from './time';
import { worldModes } from './world';
import { shapesColorsModes } from './shapesColors';
import { brainModes } from './brain';
import { guidedModes } from './guided';
import { totsModes } from './tots';
import { challengeModes } from './challenge';
import { labModes } from './lab';
import { artModes } from './art';
import { spotModes } from './spot';
import { mathPlusModes } from './mathPlus';
import { grammarModes, scienceModes, geographyModes, codingModes } from './older';
import { sciLabModes, gameModes } from './play';

const THEMES: Record<string, Theme> = {
  coral: { accent: '#FF6B6B', soft: '#FFE3E0', deep: '#C4383F' },
  green: { accent: '#2BC48A', soft: '#D9F6E9', deep: '#11795A' },
  blue: { accent: '#4D96FF', soft: '#E0EDFF', deep: '#2860C2' },
  orange: { accent: '#FF9F1C', soft: '#FFEDD3', deep: '#B05F00' },
  purple: { accent: '#9B6BFF', soft: '#EDE4FF', deep: '#5E35C9' },
  teal: { accent: '#17BFA9', soft: '#D3F5F0', deep: '#0B7466' },
  pink: { accent: '#FF5FA2', soft: '#FFE1EE', deep: '#BE2A69' },
  indigo: { accent: '#6574FF', soft: '#E2E5FF', deep: '#3341C2' },
  leaf: { accent: '#5E8B2A', soft: '#E7F2D5', deep: '#3D5F14' },
  sky: { accent: '#0EA5E9', soft: '#DDF3FD', deep: '#036494' },
  ruby: { accent: '#D9467A', soft: '#FCE4EE', deep: '#9B1C4F' },
  space: { accent: '#4F46E5', soft: '#E4E3FF', deep: '#2E2A9E' },
  amber: { accent: '#E8A200', soft: '#FFF3CC', deep: '#8A5A00' },
  forest: { accent: '#16A34A', soft: '#DCFCE7', deep: '#14532D' },
  ocean: { accent: '#0284C7', soft: '#E0F2FE', deep: '#0C4A6E' },
  violet: { accent: '#7C3AED', soft: '#EDE9FE', deep: '#4C1D95' },
  rose: { accent: '#E11D48', soft: '#FFE4E6', deep: '#9F1239' },
  lime: { accent: '#65A30D', soft: '#ECFCCB', deep: '#365314' },
  fuchsia: { accent: '#C026D3', soft: '#FAE8FF', deep: '#86198F' },
};

export const SECTIONS: SectionDef[] = [
  { id: 'tots', title: 'Tiny Tots', subtitle: 'Pop, peek, count, sort and paint – no reading needed', emoji: '🧸', isNew: true, ages: [2, 4], theme: THEMES.sky, modes: totsModes },
  { id: 'art', title: 'Art Studio', subtitle: 'Trace drawings, colour pictures, paint by number', emoji: '🖍️', isNew: true, ages: [2, 10], theme: THEMES.pink, modes: artModes },
  { id: 'spot', title: 'Spot & Find', subtitle: 'Find the differences, hidden objects and shadows', emoji: '🔍', isNew: true, ages: [3, 10], theme: THEMES.teal, modes: spotModes },
  { id: 'lab', title: '3D Lab', subtitle: 'Planets, 3D shapes and number blocks you can touch', emoji: '🪐', isNew: true, ages: [5, 12], theme: THEMES.space, modes: labModes },
  { id: 'phonics', title: 'Phonics', subtitle: 'Real letter sounds, blending & word building', emoji: '🔊', isNew: true, ages: [3, 7], theme: THEMES.coral, modes: phonicsModes },
  { id: 'numberWords', title: 'Number Words', subtitle: '7 = seven. Read, match and spell numbers', emoji: '🔢', isNew: true, ages: [4, 8], theme: THEMES.green, modes: numberWordModes },
  { id: 'reading', title: 'Reading', subtitle: 'Sight words, sentences and picture words', emoji: '📚', isNew: true, ages: [4, 9], theme: THEMES.blue, modes: readingModes },
  { id: 'math', title: 'Math Fun', subtitle: 'Count, add, take away and compare', emoji: '🧮', ages: [3, 9], theme: THEMES.orange, modes: mathModes },
  { id: 'time', title: 'Time & Calendar', subtitle: 'Clocks, days, months and seasons', emoji: '⏰', isNew: true, ages: [5, 10], theme: THEMES.purple, modes: timeModes },
  { id: 'world', title: 'My World', subtitle: 'Animals, everyday things and opposites', emoji: '🌍', isNew: true, ages: [3, 8], theme: THEMES.teal, modes: worldModes },
  { id: 'shapesColors', title: 'Shapes & Colours', subtitle: 'Spot shapes, mix colours', emoji: '🎨', ages: [2, 6], theme: THEMES.pink, modes: shapesColorsModes },
  { id: 'guided', title: 'Learn with a Grown-up', subtitle: 'Guided English & phonics: learn, together, your turn', emoji: '👨‍👧', isNew: true, ages: [3, 7], theme: THEMES.leaf, modes: guidedModes },
  { id: 'challenge', title: 'Big Kid Challenges', subtitle: 'Tracing, math sprints, stories and spelling', emoji: '🏆', isNew: true, ages: [6, 10], theme: THEMES.ruby, modes: challengeModes },
  { id: 'games', title: 'Game Zone', subtitle: 'Bubble math, word search, guess the word and Tamil match', emoji: '🎮', isNew: true, ages: [4, 12], theme: THEMES.fuchsia, modes: gameModes },
  { id: 'sciLab', title: 'Science Lab', subtitle: 'Predict and test: floating, magnets, circuits, plants', emoji: '🔬', isNew: true, ages: [3, 12], theme: THEMES.lime, modes: sciLabModes },
  { id: 'mathPlus', title: 'Math Plus', subtitle: 'Times tables, fractions, percent and word problems', emoji: '➗', isNew: true, ages: [7, 12], theme: THEMES.amber, modes: mathPlusModes },
  { id: 'grammar', title: 'English Grammar', subtitle: 'Nouns and verbs, tenses, punctuation, new words', emoji: '✍️', isNew: true, ages: [7, 12], theme: THEMES.rose, modes: grammarModes },
  { id: 'science', title: 'Science', subtitle: 'Living things, the body, matter, space and forces', emoji: '🧪', isNew: true, ages: [6, 12], theme: THEMES.forest, modes: scienceModes },
  { id: 'geography', title: 'India & the World', subtitle: 'Flags, capitals, states and landmarks', emoji: '🗺️', isNew: true, ages: [6, 12], theme: THEMES.ocean, modes: geographyModes },
  { id: 'coding', title: 'Coding & Logic', subtitle: 'Program a robot, solve logic puzzles', emoji: '🤖', isNew: true, ages: [5, 12], theme: THEMES.violet, modes: codingModes },
  { id: 'brain', title: 'Brain Games', subtitle: 'Memory, patterns and riddles', emoji: '🧠', ages: [4, 12], theme: THEMES.indigo, modes: brainModes },
];

export const sectionById = (id: SectionId) => SECTIONS.find(s => s.id === id)!;

/** Inline style that turns a theme into the CSS variables behind bg-accent, text-accent-deep, … */
export const themeStyle = (t: Theme) =>
  ({ '--accent': t.accent, '--accent-soft': t.soft, '--accent-deep': t.deep }) as React.CSSProperties;

/** Made exactly for this age: shown first and marked "For you". */
export const fitsAge = (s: { ages?: [number, number] }, age: number) => !s.ages || (age >= s.ages[0] && age <= s.ages[1]);

/** Within AGE_WINDOW years of this age (a 6-year-old sees content for ages 3 to 9). */
export const nearAge = (s: { ages?: [number, number] }, age: number) =>
  !s.ages || (s.ages[0] <= age + AGE_WINDOW && s.ages[1] >= age - AGE_WINDOW);

/** Sections for this age: exact fits first, then the nearby ones; everything when a grown-up asks. */
export function sectionsForAge(age: number, showAll = false): SectionDef[] {
  const shown = showAll ? SECTIONS : SECTIONS.filter(s => nearAge(s, age));
  return [...shown.filter(s => fitsAge(s, age)), ...shown.filter(s => !fitsAge(s, age))];
}

/** A section's activities for this age (all of them when a grown-up asks). */
export const modesForAge = (section: SectionDef, age: number, showAll = false) =>
  showAll ? section.modes : section.modes.filter(m => nearAge(m, age));
