/** Builds the pictures for "Spot & Find". Free of React and the DOM, so it is unit-tested. */
import { DRAWINGS, drawingById, type ColorId } from '../data/pictures';
import { THINGS, type Thing } from '../data/world';
import { at } from './phases';
import { pick, randInt, sample, shuffle } from './random';

// ---------- one picture and its variants ----------

export interface Look { id: string; swap?: { from: ColorId; to: ColorId }; flip?: boolean; scale?: number }

/** The colour that stands out most in each drawing: the one worth changing. */
const MAIN: Record<string, ColorId> = {
  balloon: 'red', apple: 'red', fish: 'orange', mushroom: 'red', 'ice-cream': 'pink', boat: 'red', house: 'red', sun: 'yellow',
  tree: 'green', flower: 'pink', umbrella: 'yellow', cupcake: 'pink', cat: 'orange', car: 'red', rainbow: 'red', butterfly: 'purple',
  rocket: 'red', snail: 'orange', whale: 'blue', turtle: 'brown', owl: 'brown', train: 'green', robot: 'gray', castle: 'cream',
};
/** Clearly different replacements, also for children who mix up red and green. */
const REPAINT: Partial<Record<ColorId, ColorId>> = {
  red: 'blue', orange: 'blue', yellow: 'purple', green: 'purple', blue: 'yellow', purple: 'yellow', pink: 'blue', brown: 'light blue', gray: 'yellow', cream: 'purple',
};
/** Drawings that look different when they face the other way. */
const FACING = ['fish', 'boat', 'snail', 'whale', 'turtle', 'train', 'car', 'apple'];

export type Change = 'gone' | 'other' | 'colour' | 'size' | 'turn';

export function changeLook(look: Look, change: Exclude<Change, 'gone'>, others: readonly string[] = DRAWINGS.map(d => d.id)): Look {
  if (change === 'colour') return { ...look, swap: { from: MAIN[look.id], to: REPAINT[MAIN[look.id]]! } };
  if (change === 'size') return { ...look, scale: 0.62 };
  if (change === 'turn') return { ...look, flip: !look.flip };
  return { id: pick(others.filter(id => id !== look.id)) };
}

// ---------- spot the difference ----------

export const SCENE = { w: 320, h: 230 };

export const PLACES = {
  meadow: { sky: ['sun', 'balloon', 'butterfly', 'rainbow'], ground: ['house', 'tree', 'flower', 'mushroom', 'cat', 'snail', 'apple', 'owl', 'umbrella', 'turtle'] },
  sea: { sky: ['sun', 'balloon', 'boat', 'rainbow'], ground: ['fish', 'whale', 'turtle', 'boat', 'snail', 'robot', 'umbrella'] },
  town: { sky: ['balloon', 'sun', 'rocket', 'butterfly'], ground: ['house', 'car', 'train', 'tree', 'robot', 'castle', 'ice-cream', 'cat', 'umbrella', 'flower'] },
  party: { sky: ['balloon', 'rainbow', 'butterfly', 'rocket'], ground: ['cupcake', 'ice-cream', 'robot', 'cat', 'apple', 'owl', 'car', 'umbrella', 'train'] },
  night: { sky: ['rocket', 'balloon', 'owl', 'butterfly'], ground: ['castle', 'house', 'mushroom', 'tree', 'cat', 'snail', 'robot', 'train'] },
} as const;
export type Place = keyof typeof PLACES;

export interface Item { key: number; x: number; y: number; size: number; left: Look | null; right: Look | null; change?: Change }
export interface DifferenceScene { place: Place; items: Item[] }

/** [differences, pictures] in each of the 20 phases. */
export const DIFFERENCE_PHASES: [number, number][] = [
  [1, 4], [1, 5], [2, 5], [2, 6], [2, 7], [3, 7], [3, 8], [3, 8], [4, 9], [4, 9],
  [4, 10], [5, 10], [5, 11], [5, 12], [6, 12], [6, 12], [7, 13], [7, 14], [8, 14], [8, 14],
];

export function differenceScene(phase: number): DifferenceScene {
  const [differences, count] = at(DIFFERENCE_PHASES, phase);
  const place = pick(Object.keys(PLACES) as Place[]);
  const { sky, ground } = PLACES[place];
  const above = count <= 6 ? 2 : count <= 10 ? 3 : 4;
  const rest = count - above;
  const rows = rest > 5 ? [Math.ceil(rest / 2), Math.floor(rest / 2)] : [rest];
  // Pictures only repeat once every one has been used.
  const deck = (pool: readonly string[], n: number) => Array.from({ length: Math.ceil(n / pool.length) }, () => shuffle(pool)).flat().slice(0, n);
  const row = (ids: string[], y: number, size: number) => ids.map((id, i) => {
    const cell = SCENE.w / ids.length;
    const s = Math.min(size, cell - 4);
    return { id, x: cell * i + cell / 2 + (Math.random() - 0.5) * Math.max(0, cell - s - 4), y: y + (Math.random() - 0.5) * 6, size: s };
  });
  const groundIds = deck(ground, rest);
  const placed = [
    ...row(deck(sky, above), 38, 62),
    ...(rows.length === 1 ? row(groundIds, 160, 96) : [...row(groundIds.slice(0, rows[0]), 118, 66), ...row(groundIds.slice(rows[0]), 192, 66)]),
  ];

  const kinds: Change[] = phase <= 3 ? ['gone', 'other'] : phase <= 8 ? ['gone', 'other', 'colour'] : ['gone', 'other', 'colour', 'size', 'turn'];
  const changed = new Set(sample(placed.map((_, i) => i), differences));
  const items = placed.map(({ id, ...spot }, key): Item => {
    const look: Look = { id };
    if (!changed.has(key)) return { key, ...spot, left: look, right: look };
    const change = pick(kinds.filter(k => k !== 'turn' || FACING.includes(id)));
    const altered = change === 'gone' ? null : changeLook(look, change, key < above ? sky : ground);
    // The change can be in either picture.
    return Math.random() < 0.5 ? { key, ...spot, left: look, right: altered, change } : { key, ...spot, left: altered, right: look, change };
  });
  return { place, items };
}

export function describeChange(item: Item): string {
  const names = [item.left, item.right].map(l => l && drawingById(l.id).name);
  const name = names[0] ?? names[1]!;
  switch (item.change) {
    case 'gone': return `One picture has no ${name}!`;
    case 'colour': return `The ${name} has a different colour!`;
    case 'size': return `The ${name} is bigger in one picture!`;
    case 'turn': return `The ${name} looks the other way!`;
    default: return `The ${names[0]} and the ${names[1]} are different!`;
  }
}

// ---------- find the objects ----------

export interface FindItem { key: number; thing: Thing; tilt: number; dx: number; dy: number }
export interface FindBoard { cols: number; items: FindItem[]; targets: { thing: Thing; count: number }[] }

/** [columns, rows, kinds of things to find] in each of the 20 phases. */
export const FIND_PHASES: [number, number, number][] = [
  [2, 2, 1], [3, 2, 1], [3, 3, 1], [3, 3, 2], [4, 3, 2], [4, 3, 2], [4, 4, 3], [4, 4, 3], [4, 5, 3], [4, 5, 3],
  [5, 5, 3], [5, 5, 4], [5, 5, 4], [5, 6, 4], [5, 6, 4], [5, 7, 5], [6, 6, 5], [6, 7, 5], [6, 7, 6], [6, 8, 6],
];

export function findBoard(phase: number): FindBoard {
  const [cols, rows, kinds] = at(FIND_PHASES, phase);
  const targets = sample(THINGS, kinds).map(thing => ({ thing, count: phase >= 6 && phase % 2 === 0 ? randInt(1, 3) : 1 }));
  const wanted = targets.flatMap(t => Array<Thing>(t.count).fill(t.thing));
  const names = targets.map(t => t.thing.name);
  // Later phases hide things among others of the same kind.
  const groups = new Set(targets.map(t => t.thing.category));
  const similar = phase >= 11 ? THINGS.filter(t => groups.has(t.category) && !names.includes(t.name)) : [];
  const free = cols * rows - wanted.length;
  const near = sample(similar, Math.floor(free * 0.6));
  const far = sample(THINGS, free - near.length, [...near, ...targets.map(t => t.thing)]);
  return {
    cols, targets,
    items: shuffle([...wanted, ...near, ...far]).map((thing, key) => ({
      key, thing, tilt: phase <= 3 ? 0 : randInt(-28, 28), dx: randInt(-10, 10), dy: randInt(-10, 10),
    })),
  };
}

// ---------- which one is different? ----------

/** Pictures on the board in each of the 15 phases. */
export const ODD_SIZES = [3, 4, 4, 6, 6, 9, 9, 12, 12, 16, 16, 20, 20, 25, 30];

export function oddBoard(phase: number): { looks: Look[]; odd: number; change: Change } {
  const change: Exclude<Change, 'gone'> = phase <= 3 ? 'other' : phase <= 6 ? pick(['other', 'colour'] as const)
    : phase <= 10 ? pick(['colour', 'size'] as const) : pick(['turn', 'size', 'turn'] as const);
  const base: Look = { id: change === 'turn' ? pick(FACING) : pick(DRAWINGS).id };
  const n = at(ODD_SIZES, phase);
  const odd = randInt(0, n - 1);
  const other = changeLook(base, change);
  return { looks: Array.from({ length: n }, (_, i) => (i === odd ? other : base)), odd, change };
}
