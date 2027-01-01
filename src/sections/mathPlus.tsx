import type { QuizQuestion } from '../components/engines/Quiz';
import { pick, randInt, shuffle } from '../lib/random';
import { at } from '../lib/phases';
import type { Level, ModeDef } from '../types';
import { Display, quiz } from './bank';

const opts = (answer: number | string, wrong: (number | string)[]) => {
  const uniq = [...new Set(wrong.map(String))].filter(w => w !== String(answer));
  return shuffle([String(answer), ...shuffle(uniq).slice(0, 3)]).map(id => ({ id, label: id }));
};
const near = (n: number, spread: number) => [n + spread, n - spread, n + 2 * spread, n - 1, n + 1].filter(x => x >= 0);
const fmt = (n: number) => n.toLocaleString('en-IN');

/** The times tables each phase practises: one at a time, then mixed. */
const TABLES = [[2], [10], [5], [2, 5, 10], [3], [4], [3, 4], [6], [7], [8], [9], [6, 7, 8, 9], [11], [12], [7, 8, 9, 11, 12]];

function times(_level: Level, phase: number): QuizQuestion {
  const a = pick(at(TABLES, phase)), b = randInt(1, phase > 12 ? 12 : 10);
  return { key: `${a}x${b}`, prompt: `${a} × ${b} = ?`, visual: <Display>{a} × {b}</Display>,
    options: opts(a * b, [...near(a * b, a), a * (b + 1), (a + 1) * b]), correctId: String(a * b), optionStyle: 'chip',
    explain: `${a} groups of ${b} make ${a * b}.` };
}

function divide(_level: Level, phase: number): QuizQuestion {
  const d = pick(at(TABLES, phase)), q = randInt(1, phase > 12 ? 15 : 10);
  return { key: `${d * q}/${d}`, prompt: `${d * q} ÷ ${d} = ?`, visual: <Display>{d * q} ÷ {d}</Display>,
    options: opts(q, near(q, 1).concat([q + 2, d])), correctId: String(q), optionStyle: 'chip',
    explain: `${d} × ${q} = ${d * q}, so ${d * q} ÷ ${d} = ${q}.` };
}

function Pie({ parts, shaded }: { parts: number; shaded: number }) {
  const slices = Array.from({ length: parts }, (_, i) => {
    const a0 = (i / parts) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
    const p = (a: number) => `${50 + 44 * Math.cos(a)} ${50 + 44 * Math.sin(a)}`;
    return <path key={i} d={`M50 50 L${p(a0)} A44 44 0 ${parts === 1 ? 1 : 0} 1 ${p(a1)} Z`}
      fill={i < shaded ? '#FF9F1C' : '#FFF6E5'} stroke="#23264A" strokeWidth="2.5" />;
  });
  return <svg viewBox="0 0 100 100" width="170" height="170" role="img" aria-label={`${shaded} out of ${parts} parts shaded`}>{slices}</svg>;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** Drops distractors worth the same as the answer (2/4 is not a wrong answer for 1/2). */
const unequal = (ans: string, fs: string[]) => {
  const [n, d] = ans.split('/').map(Number);
  return fs.filter(f => { const [a, b] = f.split('/').map(Number); return b > 0 && a * d !== n * b; });
};
function fractions(level: Level): QuizQuestion {
  if (level === 3 && Math.random() < 0.5) {
    const n = randInt(1, 3), d = randInt(n + 1, 5), k = randInt(2, 4);
    return { key: `eq${n}/${d}x${k}`, prompt: `Which fraction is equal to ${n}/${d}?`, visual: <Display>{n}/{d} = ?</Display>,
      options: opts(`${n * k}/${d * k}`, unequal(`${n}/${d}`, [`${n + k}/${d + k}`, `${n * k}/${d}`, `${n}/${d * k}`, `${n * k + 1}/${d * k}`])),
      correctId: `${n * k}/${d * k}`, optionStyle: 'chip', explain: `Multiply top and bottom by ${k}: ${n}/${d} = ${n * k}/${d * k}.` };
  }
  const d = randInt(2, level === 1 ? 4 : 8), n = randInt(1, d - 1);
  const ans = `${n}/${d}`;
  return { key: `pie${ans}`, prompt: 'What fraction is coloured?', visual: <Pie parts={d} shaded={n} />,
    options: opts(ans, unequal(ans, [`${d - n}/${d}`, `${n}/${d + 1}`, `${d}/${n}`, `${n + 1}/${d}`, `${n}/${d + 2}`])),
    correctId: ans, optionStyle: 'chip',
    explain: `${n} of the ${d} equal parts are coloured: ${ans}${gcd(n, d) > 1 ? ` (= ${n / gcd(n, d)}/${d / gcd(n, d)})` : ''}.` };
}

function percent(level: Level): QuizQuestion {
  const kind = level === 1 ? 0 : randInt(0, level === 2 ? 1 : 2);
  if (kind === 0) {
    const [dec, pct] = pick([[0.5, 50], [0.25, 25], [0.75, 75], [0.1, 10], [0.2, 20], [0.4, 40], [0.05, 5]] as const);
    return { key: `dec${dec}`, prompt: `${dec} as a percentage is…`, visual: <Display>{dec} = ?%</Display>,
      options: opts(`${pct}%`, [`${pct / 10}%`, `${pct * 2}%`, `${dec}%`, `${100 - pct}%`]), correctId: `${pct}%`, optionStyle: 'chip',
      explain: `Multiply by 100: ${dec} × 100 = ${pct}%.` };
  }
  if (kind === 1) {
    const p = pick([10, 20, 25, 50, 75]), whole = pick([20, 40, 60, 80, 100, 120, 200]);
    const ans = (p * whole) / 100;
    return { key: `${p}%of${whole}`, prompt: `What is ${p}% of ${whole}?`, visual: <Display>{p}% of {whole}</Display>,
      options: opts(ans, near(ans, 5).concat([whole - ans, p])), correctId: String(ans), optionStyle: 'chip',
      explain: `${p}% means ${p} out of 100. ${whole} × ${p} ÷ 100 = ${ans}.` };
  }
  const a = randInt(1, 9), b = randInt(1, 9);
  const d = (tenths: number) => (tenths / 10).toFixed(1);
  return { key: `${a}+${b}tenths`, prompt: `${d(a)} + ${d(b)} = ?`, visual: <Display>{d(a)} + {d(b)}</Display>,
    options: opts(d(a + b), [d(a + b + 1), d(a + b - 1), d(a + b + 10), `0.${a + b}`]),
    correctId: d(a + b), optionStyle: 'chip', explain: `${a} tenths + ${b} tenths = ${a + b} tenths = ${d(a + b)}.` };
}

const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'lakhs'];
function placeValue(level: Level): QuizQuestion {
  const digits = level === 1 ? 3 : level === 2 ? 5 : 6;
  const n = randInt(10 ** (digits - 1), 10 ** digits - 1);
  const s = String(n);
  const pos = randInt(0, digits - 1);
  const digit = Number(s[digits - 1 - pos]);
  if (digit === 0) return placeValue(level);
  const value = digit * 10 ** pos;
  return { key: `pv${n}-${pos}`, prompt: `What is the value of the ${digit} in ${fmt(n)}?`, visual: <Display>{fmt(n)}</Display>,
    options: opts(fmt(value), [fmt(digit), fmt(digit * 10 ** (pos + 1)), fmt(digit * 10 ** Math.max(0, pos - 1)), fmt(value + 1)]),
    correctId: fmt(value), optionStyle: 'chip', explain: `The ${digit} is in the ${PLACES[pos]} place, so it is worth ${fmt(value)}.` };
}

function wordProblem(level: Level): QuizQuestion {
  const names = ['Anu', 'Ravi', 'Meena', 'Arjun', 'Kavya', 'Sam'];
  const who = pick(names);
  const kind = randInt(0, level === 1 ? 1 : 3);
  let q: string, ans: number, wrong: number[], sum: string;
  if (kind === 0) { const a = randInt(12, 60), b = randInt(5, 30); q = `${who} has ${a} stickers and gets ${b} more. How many now?`; ans = a + b; sum = `${a} + ${b}`; wrong = [a - b, ans + 10, ans - 1]; }
  else if (kind === 1) { const a = randInt(30, 90), b = randInt(5, 25); q = `A shop had ${a} mangoes and sold ${b}. How many are left?`; ans = a - b; sum = `${a} − ${b}`; wrong = [a + b, ans + 1, ans - 10]; }
  else if (kind === 2) { const a = randInt(3, 9), b = randInt(4, 12); q = `There are ${a} boxes with ${b} pencils each. How many pencils?`; ans = a * b; sum = `${a} × ${b}`; wrong = [a + b, ans + a, ans - b]; }
  else { const b = randInt(3, 8), ea = randInt(4, 12); q = `${b * ea} sweets are shared equally by ${b} children. How many each?`; ans = ea; sum = `${b * ea} ÷ ${b}`; wrong = [b, ea + 1, ea + 2]; }
  return { key: q, prompt: q, options: opts(ans, wrong.filter(x => x > 0)), correctId: String(ans), optionStyle: 'chip', explain: `${sum} = ${ans}.` };
}

function geometry(level: Level): QuizQuestion {
  const w = randInt(2, level === 3 ? 15 : 9), h = randInt(2, level === 3 ? 12 : 8);
  const area = Math.random() < 0.5;
  const ans = area ? w * h : 2 * (w + h);
  return {
    key: `${area ? 'A' : 'P'}${w}x${h}`,
    prompt: `A rectangle is ${w} cm long and ${h} cm wide. What is its ${area ? 'area' : 'perimeter'}?`,
    visual: <svg viewBox="0 0 220 140" width="220" height="140" aria-hidden><rect x="20" y="20" width={Math.min(180, w * 12)} height={Math.min(100, h * 10)} fill="#FFEDD3" stroke="#23264A" strokeWidth="4" rx="4" />
      <text x="110" y="135" textAnchor="middle" fontWeight="800">{w} cm</text></svg>,
    options: opts(`${ans} ${area ? 'cm²' : 'cm'}`, area ? [`${2 * (w + h)} cm²`, `${w + h} cm²`, `${ans + w} cm²`] : [`${w * h} cm`, `${w + h} cm`, `${ans + 2} cm`]),
    correctId: `${ans} ${area ? 'cm²' : 'cm'}`, optionStyle: 'chip',
    explain: area ? `Area = length × width = ${w} × ${h} = ${ans} cm².` : `Perimeter = 2 × (length + width) = 2 × (${w} + ${h}) = ${ans} cm.`,
  };
}

export const mathPlusModes: ModeDef[] = [
  { id: 'times', title: 'Times Tables', emoji: '✖️', desc: 'From the 2 times table to 12 × 12', ages: [7, 11], render: quiz(times) },
  { id: 'divide', title: 'Division', emoji: '➗', desc: 'Share equally and divide', ages: [8, 12], render: quiz(divide) },
  { id: 'fractions', title: 'Fractions', emoji: '🍕', desc: 'Read pie fractions and find equal ones', ages: [7, 12], phases: 9, render: quiz(fractions) },
  { id: 'percent', title: 'Decimals & Percent', emoji: '💯', desc: '0.5 = 50%, percentages of amounts, adding decimals', ages: [9, 12], phases: 9, render: quiz(percent) },
  { id: 'place', title: 'Big Numbers', emoji: '🔢', desc: 'Place value up to lakhs', ages: [7, 12], phases: 9, render: quiz(placeValue) },
  { id: 'problems', title: 'Word Problems', emoji: '📝', desc: 'Real-life maths stories', ages: [7, 12], phases: 9, render: quiz(wordProblem) },
  { id: 'geometry', title: 'Area & Perimeter', emoji: '📐', desc: 'Measure rectangles', ages: [9, 12], phases: 9, render: quiz(geometry) },
];
