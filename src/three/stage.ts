import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  /** True when the device asks for less motion – activities should slow or stop idle animation. */
  calm: boolean;
  /** Register a per-frame callback (dt in seconds). Returns an unsubscribe function. */
  onFrame: (fn: (dt: number, t: number) => void) => () => void;
  /** Object under a client point, searching `targets` (and their children). */
  pick: (clientX: number, clientY: number, targets: THREE.Object3D[]) => THREE.Intersection | undefined;
  /** Screen position (CSS px, relative to the canvas) of a world point. */
  toScreen: (p: THREE.Vector3) => { x: number; y: number; visible: boolean };
}

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Create a three.js stage inside a host element. `setup` runs once the stage exists and may return
 * a cleanup function. Everything (geometries, materials, textures, renderer) is disposed on unmount.
 */
export function useStage(setup: (stage: Stage) => void | (() => void), deps: unknown[] = []) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    if (!webglAvailable()) { setFailed(true); return; }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    canvas.setAttribute('data-three', '');
    el.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const resize = () => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const frames = new Set<(dt: number, t: number) => void>();
    const clock = new THREE.Clock();
    let raf = 0;
    let running = true;
    const loop = () => {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      frames.forEach(fn => fn(dt, t));
      renderer.render(scene, camera);
    };
    // Pause when the tab is hidden, to save battery.
    const vis = () => {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; clock.getDelta(); loop(); }
    };
    document.addEventListener('visibilitychange', vis);

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const stage: Stage = {
      scene, camera, renderer, canvas, calm,
      onFrame: fn => { frames.add(fn); return () => { frames.delete(fn); }; },
      pick: (x, y, targets) => {
        const r = canvas.getBoundingClientRect();
        ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        return ray.intersectObjects(targets, true)[0];
      },
      toScreen: p => {
        const v = p.clone().project(camera);
        const r = canvas.getBoundingClientRect();
        return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height, visible: v.z < 1 };
      },
    };

    const cleanup = setup(stage);
    loop();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', vis);
      ro.disconnect();
      cleanup?.();
      scene.traverse(obj => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        mats.forEach(m => {
          Object.values(m).forEach(v => { if (v instanceof THREE.Texture) v.dispose(); });
          m.dispose();
        });
      });
      renderer.dispose();
      canvas.remove();
    };
  }, deps);

  return { host, failed };
}

/** Soft, friendly default lighting. */
export function addLights(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight(0xfff6e5, 0x8899cc, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(4, 8, 6);
  scene.add(sun);
  return sun;
}

/** Tap that wasn't a drag: calls `onTap` only if the pointer moved less than a few pixels. */
export function onTapOnly(canvas: HTMLCanvasElement, onTap: (e: PointerEvent) => void) {
  let start: { x: number; y: number } | null = null;
  const down = (e: PointerEvent) => { start = { x: e.clientX, y: e.clientY }; };
  const up = (e: PointerEvent) => {
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) onTap(e);
    start = null;
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointerup', up);
  return () => { canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointerup', up); };
}

export const easeOutBack = (x: number) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2;
