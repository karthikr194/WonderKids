/**
 * Scoring for letter tracing, kept free of React so it can be unit-tested.
 * `letter` and `ink` are alpha masks of the same size (1 = painted).
 */
export interface TraceScore {
  /** Share of the letter covered by ink (0–1). */
  coverage: number;
  /** Share of the ink that strayed outside the (slightly widened) letter (0–1). */
  outside: number;
  stars: 0 | 1 | 2 | 3;
}

export function scoreTrace(letter: Uint8Array, letterWide: Uint8Array, ink: Uint8Array): TraceScore {
  let letterPx = 0, covered = 0, inkPx = 0, stray = 0;
  for (let i = 0; i < letter.length; i++) {
    if (letter[i]) { letterPx++; if (ink[i]) covered++; }
    if (ink[i]) { inkPx++; if (!letterWide[i]) stray++; }
  }
  const coverage = letterPx ? covered / letterPx : 0;
  const outside = inkPx ? stray / inkPx : 1;
  const stars = coverage >= 0.75 && outside <= 0.2 ? 3 : coverage >= 0.6 && outside <= 0.3 ? 2 : coverage >= 0.55 && outside <= 0.35 ? 1 : 0;
  return { coverage, outside, stars };
}

/** Read a canvas into a 0/1 mask (sampled every `step` pixels to keep it fast). */
export function maskOf(ctx: CanvasRenderingContext2D, w: number, h: number, step = 3): Uint8Array {
  const data = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(Math.ceil(w / step) * Math.ceil(h / step));
  let k = 0;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) out[k++] = data[(y * w + x) * 4 + 3] > 40 ? 1 : 0;
  }
  return out;
}

// ---------- tracing along a line ----------

export interface Pt { x: number; y: number }

export function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/**
 * Follows a finger along a dotted outline. Dots within `reach` of a stroke count as traced;
 * finger movement far from every dot counts as stray.
 */
export class LineTracer {
  readonly hit: boolean[];
  private hits = 0;
  private drawn = 0;
  private stray = 0;

  constructor(readonly dots: readonly Pt[], readonly reach: number) {
    this.hit = dots.map(() => false);
  }

  /** Add one bit of a stroke; returns the dots it newly reached. */
  add(a: Pt, b: Pt): number[] {
    const fresh: number[] = [];
    let nearest = Infinity;
    this.dots.forEach((p, i) => {
      const d = distToSegment(p, a, b);
      if (d < nearest) nearest = d;
      if (d <= this.reach && !this.hit[i]) { this.hit[i] = true; this.hits++; fresh.push(i); }
    });
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    this.drawn += len;
    if (nearest > this.reach) this.stray += len;
    return fresh;
  }

  get coverage() { return this.dots.length ? this.hits / this.dots.length : 0; }

  get stars(): 1 | 2 | 3 {
    const share = this.drawn ? this.stray / this.drawn : 0;
    return share <= 0.12 ? 3 : share <= 0.35 ? 2 : 1;
  }
}
