import { useCallback, useEffect, useRef } from 'react';

export interface InkOptions {
  color: string | (() => string);
  width: number;
  /** Called for every bit of line drawn. */
  onMove?: (a: { x: number; y: number }, b: { x: number; y: number }) => void;
  /** Called once per finished stroke. */
  onStroke?: () => void;
  /** Called on each pointer-down, for stamps etc. Return true to skip drawing a line. */
  onTap?: (x: number, y: number, ctx: CanvasRenderingContext2D) => boolean;
}

/**
 * Finger / mouse drawing on a canvas, sharp on high-DPI screens. Coordinates handed to callbacks
 * are in CSS pixels. The canvas keeps its drawing when the options change.
 */
export function useInk(opts: InkOptions) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const o = useRef(opts);
  o.current = opts;
  const last = useRef<{ x: number; y: number } | null>(null);

  const ctx = () => canvas.current?.getContext('2d') ?? null;

  const fit = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = c.getBoundingClientRect();
    if (c.width === Math.round(width * dpr) && c.height === Math.round(height * dpr)) return;
    const keep = document.createElement('canvas');
    keep.width = c.width; keep.height = c.height;
    keep.getContext('2d')?.drawImage(c, 0, 0);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const g = c.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (keep.width) g.drawImage(keep, 0, 0, keep.width / dpr, keep.height / dpr);
  }, []);

  useEffect(() => {
    fit();
    const ro = new ResizeObserver(fit);
    if (canvas.current) ro.observe(canvas.current);
    return () => ro.disconnect();
  }, [fit]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const pos = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const line = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const g = ctx();
      if (!g) return;
      o.current.onMove?.(a, b);
      const col = o.current.color;
      g.strokeStyle = typeof col === 'function' ? col() : col;
      g.lineWidth = o.current.width;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    };
    const down = (e: PointerEvent) => {
      e.preventDefault();
      c.setPointerCapture(e.pointerId);
      const p = pos(e);
      const g = ctx();
      if (g && o.current.onTap?.(p.x, p.y, g)) { last.current = null; return; }
      last.current = p;
      line(p, { x: p.x + 0.01, y: p.y });
    };
    const move = (e: PointerEvent) => {
      if (!last.current) return;
      const p = pos(e);
      line(last.current, p);
      last.current = p;
    };
    const up = () => {
      if (last.current) o.current.onStroke?.();
      last.current = null;
    };
    c.addEventListener('pointerdown', down);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    return () => {
      c.removeEventListener('pointerdown', down);
      c.removeEventListener('pointermove', move);
      c.removeEventListener('pointerup', up);
      c.removeEventListener('pointercancel', up);
    };
  }, []);

  const clear = useCallback(() => {
    const c = canvas.current;
    const g = ctx();
    if (c && g) g.clearRect(0, 0, c.width, c.height);
  }, []);

  return { canvas, clear };
}
