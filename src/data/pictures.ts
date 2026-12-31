/**
 * Line drawings used for tracing, colouring, colour-by-number and spot-the-difference.
 * Each is drawn on a 200 × 200 sheet. `parts` can be coloured and are painted in order (later
 * parts cover earlier ones); `lines` are small ink details (eyes, smiles) that are never coloured.
 */
export interface PicturePart { d: string; color: ColorId }
export interface PictureLine { d: string; fill?: boolean }
export interface Drawing { id: string; name: string; parts: PicturePart[]; lines: PictureLine[] }

export const PAINTS = [
  { id: 'red', hex: '#EF4444' }, { id: 'orange', hex: '#FB8C2B' }, { id: 'yellow', hex: '#FFD43B' },
  { id: 'green', hex: '#34C46B' }, { id: 'blue', hex: '#4D8DFF' }, { id: 'purple', hex: '#A66BFF' },
  { id: 'pink', hex: '#FF8FC0' }, { id: 'brown', hex: '#A8683A' }, { id: 'gray', hex: '#A9B1C2' },
  { id: 'light blue', hex: '#9FDCFF' }, { id: 'cream', hex: '#FFE3B8' }, { id: 'white', hex: '#FFFFFF' },
] as const;
export type ColorId = (typeof PAINTS)[number]['id'];
export const paintHex = (id: ColorId) => PAINTS.find(p => p.id === id)!.hex;

// ---------- path helpers ----------
const ellipse = (x: number, y: number, rx: number, ry = rx) =>
  `M${x} ${y - ry} A${rx} ${ry} 0 1 1 ${x - 0.01} ${y - ry} Z`;
const box = (x: number, y: number, w: number, h: number, r = 0) => (r
  ? `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`
  : `M${x} ${y} H${x + w} V${y + h} H${x} Z`);
const poly = (...pts: number[]) => {
  let d = '';
  for (let i = 0; i < pts.length; i += 2) d += `${i ? 'L' : 'M'}${pts[i]} ${pts[i + 1]} `;
  return `${d}Z`;
};
const dot = (x: number, y: number, r = 4): PictureLine => ({ d: ellipse(x, y, r), fill: true });
const line = (d: string): PictureLine => ({ d });
const part = (color: ColorId, d: string): PicturePart => ({ d, color });
/** The arch between two half circles, for the rainbow. */
const arch = (R: number, r: number) =>
  `M${100 - R} 150 A${R} ${R} 0 0 1 ${100 + R} 150 H${100 + r} A${r} ${r} 0 0 0 ${100 - r} 150 Z`;
const ray = (deg: number) => {
  const a = (deg * Math.PI) / 180, w = 0.2;
  const p = (ang: number, r: number) => [Math.round(100 + r * Math.cos(ang)), Math.round(100 + r * Math.sin(ang))];
  return poly(...p(a - w, 56), ...p(a, 90), ...p(a + w, 56));
};
const petal = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return ellipse(Math.round(100 + 31 * Math.cos(a)), Math.round(70 + 31 * Math.sin(a)), 19);
};

/** Simple pictures first; the last ones have the most parts. */
export const DRAWINGS: Drawing[] = [
  { id: 'balloon', name: 'balloon', parts: [
    part('red', 'M100 18 C142 18 158 50 154 80 C150 112 122 134 100 138 C78 134 50 112 46 80 C42 50 58 18 100 18 Z'),
    part('orange', poly(100, 136, 113, 154, 87, 154))], lines: [line('M100 154 Q88 168 100 178 Q110 186 102 194'), line('M70 58 Q74 42 90 36')] },
  { id: 'apple', name: 'apple', parts: [
    part('red', 'M100 62 C124 42 172 50 170 102 C168 148 134 184 114 180 Q100 176 86 180 C66 184 32 148 30 102 C28 50 76 42 100 62 Z'),
    part('green', 'M104 44 Q116 16 152 20 Q146 50 104 44 Z')], lines: [line('M100 64 Q98 40 88 24'), line('M50 92 Q52 76 66 70')] },
  { id: 'fish', name: 'fish', parts: [
    part('orange', poly(138, 100, 186, 62, 178, 100, 186, 138)), part('yellow', 'M78 66 Q100 26 126 66 Z'),
    part('orange', 'M18 100 Q80 30 146 100 Q80 170 18 100 Z'), part('yellow', 'M84 92 Q112 100 84 120 Q74 106 84 92 Z')],
  lines: [dot(50, 90, 6), line('M30 110 Q40 118 50 112')] },
  { id: 'mushroom', name: 'mushroom', parts: [
    part('cream', 'M78 104 H122 Q120 150 134 176 H66 Q80 150 78 104 Z'), part('red', 'M22 110 Q28 26 100 26 Q172 26 178 110 Z'),
    part('white', ellipse(66, 78, 13)), part('white', ellipse(106, 54, 14)), part('white', ellipse(140, 84, 12))],
  lines: [dot(90, 136), dot(110, 136), line('M92 148 Q100 156 108 148')] },
  { id: 'ice-cream', name: 'ice cream', parts: [
    part('orange', poly(62, 98, 138, 98, 100, 188)), part('pink', 'M52 98 Q40 70 64 58 Q100 40 136 58 Q160 70 148 98 Q136 112 124 100 Q112 112 100 100 Q88 112 76 100 Q64 112 52 98 Z'),
    part('brown', 'M66 60 Q68 24 100 24 Q132 24 134 60 Q100 76 66 60 Z'), part('red', ellipse(100, 18, 11))], lines: [line('M80 118 L112 158'), line('M120 118 L88 158')] },
  { id: 'boat', name: 'boat', parts: [
    part('white', poly(94, 24, 94, 116, 28, 116)), part('yellow', poly(104, 40, 104, 116, 162, 116)),
    part('red', 'M22 126 H178 Q168 164 142 166 H58 Q32 164 22 126 Z'), part('blue', 'M8 164 Q24 150 40 164 T72 164 T104 164 T136 164 T168 164 T194 164 V190 H8 Z')], lines: [line('M99 18 V126')] },
  { id: 'house', name: 'house', parts: [
    part('gray', box(132, 28, 20, 40)), part('cream', box(38, 88, 124, 92)), part('red', poly(100, 20, 180, 90, 20, 90)),
    part('brown', box(84, 122, 34, 58)), part('light blue', box(48, 108, 26, 26)), part('light blue', box(128, 108, 26, 26))], lines: [dot(110, 152, 3)] },
  { id: 'sun', name: 'sun', parts: [
    ...[0, 45, 90, 135, 180, 225, 270, 315].map(a => part('orange', ray(a))), part('yellow', ellipse(100, 100, 46))],
  lines: [dot(84, 92, 5), dot(116, 92, 5), line('M80 110 Q100 132 120 110')] },
  { id: 'tree', name: 'apple tree', parts: [
    part('brown', 'M86 118 H114 Q112 156 126 184 H74 Q88 156 86 118 Z'),
    part('green', 'M56 130 Q18 128 24 94 Q14 62 50 54 Q62 14 100 20 Q138 14 150 54 Q186 62 176 94 Q182 128 144 130 Q122 144 100 130 Q78 144 56 130 Z'),
    part('red', ellipse(64, 84, 11)), part('red', ellipse(104, 56, 11)), part('red', ellipse(138, 90, 11)), part('red', ellipse(98, 106, 11))], lines: [] },
  { id: 'flower', name: 'flower', parts: [
    part('green', box(93, 96, 14, 92)), part('green', 'M100 162 Q62 160 56 126 Q92 128 100 162 Z'), part('green', 'M100 150 Q138 148 144 114 Q108 116 100 150 Z'),
    ...[0, 60, 120, 180, 240, 300].map(a => part('pink', petal(a + 30))), part('yellow', ellipse(100, 70, 21))],
  lines: [dot(93, 66, 3), dot(107, 66, 3), line('M92 75 Q100 82 108 75')] },
  { id: 'umbrella', name: 'umbrella', parts: [
    part('red', 'M20 104 Q26 26 100 26 Q62 50 60 104 Q40 88 20 104 Z'), part('blue', 'M180 104 Q174 26 100 26 Q138 50 140 104 Q160 88 180 104 Z'),
    part('yellow', 'M60 104 Q62 50 100 26 Q138 50 140 104 Q120 88 100 104 Q80 88 60 104 Z')], lines: [line('M100 26 V14'), line('M100 104 V166 Q100 184 116 184 Q130 184 130 168')] },
  { id: 'cupcake', name: 'cupcake', parts: [
    part('blue', poly(48, 114, 152, 114, 138, 184, 62, 184)), part('pink', 'M40 116 Q26 92 52 84 Q48 58 76 58 Q82 32 100 32 Q118 32 124 58 Q152 58 148 84 Q174 92 160 116 Z'),
    part('red', ellipse(100, 26, 13))], lines: [line('M76 116 L82 182'), line('M100 116 V182'), line('M124 116 L118 182'), line('M72 82 l8 6'), line('M104 62 l9 -4'), line('M120 92 l9 5'), line('M90 100 l8 -5')] },
  { id: 'cat', name: 'cat', parts: [
    part('orange', poly(44, 78, 42, 22, 86, 48)), part('orange', poly(156, 78, 158, 22, 114, 48)), part('orange', ellipse(100, 104, 66, 60)),
    part('cream', ellipse(100, 130, 32, 22)), part('pink', poly(90, 116, 110, 116, 100, 127))],
  lines: [dot(74, 94, 7), dot(126, 94, 7), line('M100 127 Q98 140 86 138'), line('M100 127 Q102 140 114 138'), line('M56 120 L22 112'), line('M56 130 L24 136'), line('M144 120 L178 112'), line('M144 130 L176 136'), line('M100 46 V62'), line('M86 48 V60'), line('M114 48 V60')] },
  { id: 'car', name: 'car', parts: [
    part('red', 'M46 92 Q58 50 80 50 H124 Q144 50 160 92 Z'), part('light blue', 'M62 90 Q70 62 84 62 H98 V90 Z'), part('light blue', 'M108 62 H122 Q134 62 144 90 H108 Z'),
    part('red', box(14, 90, 172, 50, 16)), part('yellow', ellipse(174, 108, 10)), part('gray', ellipse(56, 142, 24)), part('gray', ellipse(144, 142, 24)),
    part('white', ellipse(56, 142, 10)), part('white', ellipse(144, 142, 10))], lines: [line('M112 104 h12')] },
  { id: 'rainbow', name: 'rainbow', parts: [
    part('red', arch(88, 74)), part('orange', arch(74, 60)), part('yellow', arch(60, 46)), part('green', arch(46, 32)), part('blue', arch(32, 18)),
    part('white', 'M10 168 Q0 146 20 142 Q28 124 46 136 Q66 134 62 152 Q68 168 50 168 Z'), part('white', 'M138 168 Q128 146 148 142 Q156 124 174 136 Q194 134 190 152 Q196 168 178 168 Z')], lines: [] },
  { id: 'butterfly', name: 'butterfly', parts: [
    part('purple', 'M94 92 Q74 20 32 34 Q6 52 26 92 Q50 116 94 100 Z'), part('purple', 'M106 92 Q126 20 168 34 Q194 52 174 92 Q150 116 106 100 Z'),
    part('pink', 'M94 104 Q44 104 40 140 Q46 176 74 164 Q94 146 94 104 Z'), part('pink', 'M106 104 Q156 104 160 140 Q154 176 126 164 Q106 146 106 104 Z'),
    part('yellow', ellipse(48, 66, 14)), part('yellow', ellipse(152, 66, 14)), part('blue', ellipse(66, 138, 11)), part('blue', ellipse(134, 138, 11)),
    part('brown', ellipse(100, 108, 9, 48))], lines: [line('M96 62 Q90 40 76 32'), line('M104 62 Q110 40 124 32'), dot(76, 32), dot(124, 32)] },
  { id: 'rocket', name: 'rocket', parts: [
    part('orange', 'M80 150 Q76 176 100 196 Q124 176 120 150 Z'), part('yellow', 'M90 150 Q88 166 100 178 Q112 166 110 150 Z'),
    part('blue', poly(70, 96, 38, 146, 72, 144)), part('blue', poly(130, 96, 162, 146, 128, 144)),
    part('white', 'M68 152 Q56 80 100 48 Q144 80 132 152 Z'), part('red', 'M70 78 Q82 36 100 10 Q118 36 130 78 Q100 66 70 78 Z'),
    part('light blue', ellipse(100, 100, 18)), part('gray', box(76, 138, 48, 14))], lines: [line('M90 98 Q94 90 102 90')] },
  { id: 'snail', name: 'snail', parts: [
    part('cream', 'M16 168 Q26 152 60 154 H128 Q138 130 136 96 Q140 74 160 76 Q182 80 180 108 Q178 166 142 172 H28 Q14 176 16 168 Z'),
    part('orange', ellipse(82, 106, 54)), part('yellow', ellipse(82, 106, 37)), part('red', ellipse(82, 106, 19))],
  lines: [line('M152 78 L144 48'), line('M168 80 L176 48'), dot(144, 46, 5), dot(176, 46, 5), dot(162, 98, 4), line('M158 114 Q168 118 174 110')] },
  { id: 'whale', name: 'whale', parts: [
    part('blue', 'M152 108 Q152 76 128 62 Q146 50 164 66 Q176 46 196 54 Q192 82 178 90 Q182 130 152 148 Z'),
    part('blue', 'M12 118 Q14 66 76 66 Q132 66 152 104 Q172 128 178 92 Q180 168 110 172 H60 Q14 168 12 118 Z'),
    part('white', 'M16 136 Q60 156 122 140 Q134 156 110 172 H60 Q24 168 16 136 Z'), part('light blue', 'M72 62 Q74 40 54 42 Q48 22 68 22 Q76 8 88 22 Q110 20 102 42 Q84 40 84 62 Z'),
    part('light blue', 'M96 130 Q126 128 128 158 Q104 158 96 130 Z')], lines: [dot(46, 112, 6), line('M20 130 Q34 142 50 136')] },
  { id: 'turtle', name: 'turtle', parts: [
    part('green', ellipse(56, 154, 15, 20)), part('green', ellipse(122, 154, 15, 20)), part('green', poly(28, 136, 6, 146, 32, 150)), part('green', ellipse(168, 104, 23, 22)),
    part('green', 'M130 128 Q146 128 150 116 L172 124 Q164 148 132 148 Z'),
    part('brown', 'M20 142 Q22 52 90 52 Q158 52 160 142 Z'), part('orange', poly(90, 66, 118, 84, 112, 116, 68, 116, 62, 84)),
    part('yellow', 'M50 84 L58 118 L30 130 Q32 102 50 84 Z'), part('yellow', 'M130 84 L122 118 L150 130 Q148 102 130 84 Z')],
  lines: [dot(176, 98, 4), line('M172 112 Q180 116 186 108')] },
  { id: 'owl', name: 'owl', parts: [
    part('brown', 'M44 66 L36 18 L74 38 Q100 28 126 38 L164 18 L156 66 Q172 180 100 184 Q28 180 44 66 Z'), part('cream', ellipse(100, 140, 34, 38)),
    part('purple', 'M42 98 Q14 126 38 160 Q60 140 56 100 Z'), part('purple', 'M158 98 Q186 126 162 160 Q140 140 144 100 Z'),
    part('white', ellipse(74, 76, 26)), part('white', ellipse(126, 76, 26)), part('yellow', ellipse(76, 78, 14)), part('yellow', ellipse(124, 78, 14)),
    part('orange', poly(90, 92, 110, 92, 100, 112))], lines: [dot(77, 78, 6), dot(123, 78, 6), line('M84 134 q8 8 16 0 q8 8 16 0'), line('M84 152 q8 8 16 0 q8 8 16 0'), line('M82 184 v8'), line('M92 184 v8'), line('M108 184 v8'), line('M118 184 v8')] },
  { id: 'train', name: 'train', parts: [
    part('gray', 'M150 34 Q136 14 154 12 Q160 -2 174 10 Q194 10 188 26 Q176 38 150 34 Z'),
    part('blue', box(18, 50, 66, 92, 4)), part('red', box(10, 38, 82, 16, 5)), part('light blue', box(34, 66, 34, 32)),
    part('green', box(82, 84, 92, 58, 10)), part('yellow', poly(136, 44, 168, 44, 162, 86, 142, 86)), part('orange', ellipse(108, 82, 13)),
    part('red', poly(172, 122, 194, 150, 172, 150)), part('gray', ellipse(46, 152, 24)), part('gray', ellipse(104, 158, 18)), part('gray', ellipse(150, 158, 18)),
    part('yellow', ellipse(46, 152, 9))], lines: [dot(104, 158, 4), dot(150, 158, 4), dot(158, 104, 4), line('M46 152 L104 158')] },
  { id: 'robot', name: 'robot', parts: [
    part('red', ellipse(100, 14, 9)), part('gray', box(62, 36, 76, 54, 12)), part('yellow', ellipse(82, 58, 11)), part('yellow', ellipse(118, 58, 11)),
    part('orange', box(48, 52, 14, 22, 3)), part('orange', box(138, 52, 14, 22, 3)), part('blue', box(52, 96, 96, 62, 10)),
    part('light blue', box(68, 108, 40, 28, 4)), part('red', ellipse(128, 116, 8)), part('green', ellipse(128, 138, 8)),
    part('gray', box(24, 98, 22, 52, 10)), part('gray', box(154, 98, 22, 52, 10)), part('purple', box(64, 158, 26, 34, 6)), part('purple', box(110, 158, 26, 34, 6))],
  lines: [line('M100 23 V36'), dot(82, 58), dot(118, 58), line('M82 78 H118'), line('M74 122 h8 l6 -8 l6 16 l4 -8 h6')] },
  { id: 'castle', name: 'castle', parts: [
    part('red', poly(100, 6, 128, 16, 100, 26)), part('gray', box(70, 60, 60, 60)), part('purple', poly(100, 26, 136, 62, 64, 62)),
    part('gray', 'M44 108 V96 H58 V108 H72 V96 H86 V108 H114 V96 H128 V108 H142 V96 H156 V186 H44 Z'),
    part('cream', box(14, 86, 38, 100)), part('cream', box(148, 86, 38, 100)), part('blue', poly(33, 38, 58, 88, 8, 88)), part('blue', poly(167, 38, 192, 88, 142, 88)),
    part('yellow', 'M88 94 V82 Q88 70 100 70 Q112 70 112 82 V94 Z'), part('brown', 'M78 186 V152 Q78 128 100 128 Q122 128 122 152 V186 Z'),
    part('light blue', box(24, 112, 18, 24)), part('light blue', box(158, 112, 18, 24))], lines: [line('M100 6 V28'), dot(112, 160, 3), line('M100 130 V186')] },
];

export const drawingById = (id: string) => DRAWINGS.find(d => d.id === id)!;

// ---------- warm-up strokes for tracing ----------

export interface TraceTask { id: string; name: string; say: string; paths: string[]; drawing?: Drawing; color?: string; scale?: number }

const stroke = (id: string, name: string, ...paths: string[]): TraceTask => ({ id, name, say: `Trace the ${name}!`, paths });

/** Three little drawings per warm-up phase: from straight lines to loops. */
export const STROKES: TraceTask[][] = [
  [stroke('across', 'straight road', 'M20 100 H180'), stroke('down', 'falling rain', 'M60 20 V180', 'M140 20 V180'), stroke('slope', 'slide', 'M24 30 L176 170')],
  [stroke('cross', 'big plus', 'M100 20 V180', 'M20 100 H180'), stroke('ex', 'big X', 'M30 30 L170 170', 'M170 30 L30 170'), stroke('ladder', 'ladder', 'M60 16 V184', 'M140 16 V184', 'M60 56 H140', 'M60 100 H140', 'M60 144 H140')],
  [stroke('hill', 'hill', 'M16 160 Q100 -40 184 160'), stroke('smile', 'smile', 'M24 70 Q100 220 176 70'), stroke('wave', 'waves', 'M12 100 Q34 50 56 100 T100 100 T144 100 T188 100')],
  [stroke('zigzag', 'zigzag', 'M14 140 L48 60 L82 140 L116 60 L150 140 L184 60'), stroke('steps', 'stairs', 'M16 176 H56 V136 H96 V96 H136 V56 H180 V20'), stroke('crown', 'crown', 'M24 160 V50 L62 104 L100 34 L138 104 L176 50 V160 Z')],
  [stroke('bounce', 'bouncing ball', 'M10 160 Q36 20 62 160 Q86 60 110 160 Q132 90 154 160 Q170 120 188 160'), stroke('loops', 'loops', 'M10 130 C60 130 70 50 44 50 C18 50 30 130 80 130 C124 130 134 50 108 50 C82 50 94 130 144 130 Q170 130 188 110'), stroke('spiral', 'snail shell', 'M100 100 C100 84 124 84 124 104 C124 132 78 132 76 100 C74 62 146 56 150 104 C154 160 54 164 48 100 C44 40 120 16 168 56')],
];
