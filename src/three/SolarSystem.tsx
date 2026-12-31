import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, ZoomOut, Tag, Search } from 'lucide-react';
import { speak, speakSequence } from '../lib/speech';
import { sfx } from '../lib/sfx';
import { burst } from '../lib/confetti';
import { pick } from '../lib/random';
import { Button } from '../components/ui/Button';
import { MascotSays } from '../components/ui/Mascot';
import { RoundSummary } from '../components/ui/RoundSummary';
import { addLights, onTapOnly, useStage } from './stage';
import { NoWebGL } from './NoWebGL';

interface Planet {
  name: string; size: number; orbit: number; speed: number; colors: string[];
  style: 'rocky' | 'earth' | 'bands' | 'clouds'; rings?: boolean; fact: string; order: string;
}

// Sizes and distances are squashed so everything fits on a phone screen.
const PLANETS: Planet[] = [
  { name: 'Mercury', size: 0.32, orbit: 2.8, speed: 1.6, colors: ['#9ca3af', '#6b7280'], style: 'rocky', order: 'first',
    fact: 'Mercury is the smallest planet and the closest to the Sun.' },
  { name: 'Venus', size: 0.5, orbit: 3.9, speed: 1.2, colors: ['#f5d08a', '#e2b45f'], style: 'clouds', order: 'second',
    fact: 'Venus is the hottest planet. It is covered in thick clouds.' },
  { name: 'Earth', size: 0.55, orbit: 5.1, speed: 1.0, colors: ['#3b82f6', '#22c55e'], style: 'earth', order: 'third',
    fact: 'Earth is our home. It has oceans, land, and lots of living things.' },
  { name: 'Mars', size: 0.42, orbit: 6.3, speed: 0.8, colors: ['#dc5b34', '#a63c1c'], style: 'rocky', order: 'fourth',
    fact: 'Mars is the red planet. It has the tallest volcano in the solar system.' },
  { name: 'Jupiter', size: 1.15, orbit: 8.1, speed: 0.45, colors: ['#e7c9a0', '#c48a5a', '#f2e3cc', '#b56f45'], style: 'bands', order: 'fifth',
    fact: 'Jupiter is the biggest planet. It has a giant storm called the Great Red Spot.' },
  { name: 'Saturn', size: 0.95, orbit: 10.2, speed: 0.33, colors: ['#f0dca2', '#d8b974', '#f7ecc8'], style: 'bands', rings: true, order: 'sixth',
    fact: 'Saturn has beautiful rings made of ice and rock.' },
  { name: 'Uranus', size: 0.7, orbit: 12.1, speed: 0.24, colors: ['#9be7ee', '#7fd3dc'], style: 'clouds', order: 'seventh',
    fact: 'Uranus spins on its side, like a rolling ball.' },
  { name: 'Neptune', size: 0.68, orbit: 13.8, speed: 0.18, colors: ['#3b5bdb', '#2f46b8'], style: 'clouds', order: 'eighth',
    fact: 'Neptune is the windiest planet, and the farthest from the Sun.' },
];

function planetTexture(p: Planet): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = p.colors[0];
  g.fillRect(0, 0, 256, 128);
  let seed = p.name.length * 9301;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  if (p.style === 'bands') {
    for (let y = 0; y < 128; y += 6 + rnd() * 10) {
      g.fillStyle = p.colors[Math.floor(rnd() * p.colors.length)];
      g.globalAlpha = 0.7;
      g.fillRect(0, y, 256, 4 + rnd() * 8);
    }
    if (p.name === 'Jupiter') { g.globalAlpha = 0.9; g.fillStyle = '#b8462a'; g.beginPath(); g.ellipse(170, 80, 18, 9, 0, 0, Math.PI * 2); g.fill(); }
  } else if (p.style === 'earth') {
    g.fillStyle = p.colors[1];
    for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(rnd() * 256, 20 + rnd() * 88, 10 + rnd() * 26, 6 + rnd() * 16, rnd() * 3, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 7); g.fillRect(0, 121, 256, 7);
  } else {
    for (let i = 0; i < 60; i++) {
      g.globalAlpha = p.style === 'clouds' ? 0.15 : 0.35;
      g.fillStyle = p.colors[1];
      g.beginPath(); g.arc(rnd() * 256, rnd() * 128, 2 + rnd() * (p.style === 'clouds' ? 22 : 9), 0, Math.PI * 2); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glowTexture(color: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, color); grad.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const ROUNDS = [3, 4, 5, 6, 4, 6, 4, 6, 8, 10];
/** What the quiz asks: phases 1–4 names, 5–6 the order from the Sun, 7–8 clues, 9–10 everything. */
const ASK: ('name' | 'order' | 'clue')[][] = [
  ['name'], ['name'], ['name'], ['name'], ['order'], ['name', 'order'], ['clue'], ['clue', 'name'], ['order', 'clue'], ['name', 'order', 'clue'],
];
const CLUES: Record<string, string> = {
  Mercury: 'the smallest planet', Venus: 'the hottest planet', Earth: 'the planet where we live', Mars: 'the red planet',
  Jupiter: 'the biggest planet', Saturn: 'the planet with big bright rings', Uranus: 'the planet that spins on its side', Neptune: 'the windiest planet, farthest from the Sun',
};
const wanted = (p: Planet, kind: 'name' | 'order' | 'clue') =>
  kind === 'name' ? p.name : kind === 'order' ? `the ${p.order} planet from the Sun` : CLUES[p.name];


export default function SolarSystem({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const QUIZ_ROUNDS = ROUNDS[phase - 1];
  const [selected, setSelected] = useState<Planet | null>(null);
  const [paused, setPaused] = useState(false);
  const [labels, setLabels] = useState(true);
  const [quiz, setQuiz] = useState<{ target: Planet; ask: string; round: number; missed: boolean; correct: number; answered?: boolean } | null>(null);
  const [quizDone, setQuizDone] = useState<number | null>(null);

  const api = useRef<{ focus: (p: Planet | null) => void } | null>(null);
  const state = useRef({ paused: false, labels: true, quiz: null as typeof quiz });
  state.current.paused = paused;
  state.current.labels = labels;
  state.current.quiz = quiz;
  const labelEls = useRef<(HTMLElement | null)[]>([]);
  const handleTap = useRef<(p: Planet) => void>(() => {});

  const { host, failed } = useStage(stage => {
    const { scene, camera, canvas } = stage;
    addLights(scene);
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const sunLight = new THREE.PointLight(0xfff1c1, 120, 0, 1.6);
    scene.add(sunLight);

    // stars
    const starGeo = new THREE.BufferGeometry();
    const pts = new Float32Array(900 * 3);
    for (let i = 0; i < pts.length; i += 3) {
      const r = 60 + Math.random() * 60, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      pts[i] = r * Math.sin(ph) * Math.cos(th); pts[i + 1] = r * Math.cos(ph); pts[i + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, sizeAttenuation: true })));

    // sun
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.6, 48, 32), new THREE.MeshBasicMaterial({ color: 0xffc93c }));
    scene.add(sun);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,210,90,0.9)'), depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(7, 7, 1);
    scene.add(glow);

    // planets
    const bodies = PLANETS.map((p, i) => {
      const pivot = new THREE.Object3D();
      pivot.rotation.y = i * 1.3;
      scene.add(pivot);
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.size, 40, 24), new THREE.MeshStandardMaterial({ map: planetTexture(p), roughness: 0.9 }));
      mesh.position.x = p.orbit;
      mesh.userData.planet = p;
      if (p.name === 'Uranus') mesh.rotation.z = Math.PI / 2.2;
      pivot.add(mesh);
      // a bigger invisible sphere makes small planets easy to tap
      const hitR = Math.max(p.size * 1.8, 0.75);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(hitR, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData.planet = p;
      hit.userData.r = hitR;
      mesh.add(hit);
      mesh.userData.hit = hit;
      if (p.rings) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(p.size * 1.35, p.size * 2.2, 64),
          new THREE.MeshStandardMaterial({ color: 0xe8d5a0, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
        ring.rotation.x = Math.PI / 2.4;
        mesh.add(ring);
      }
      if (p.name === 'Earth') {
        const moon = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd1d5db }));
        moon.position.x = 0.95;
        const moonPivot = new THREE.Object3D();
        moonPivot.add(moon);
        mesh.add(moonPivot);
        mesh.userData.moonPivot = moonPivot;
      }
      const orbitLine = new THREE.Mesh(new THREE.RingGeometry(p.orbit - 0.02, p.orbit + 0.02, 128),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, side: THREE.DoubleSide }));
      orbitLine.rotation.x = -Math.PI / 2;
      scene.add(orbitLine);
      return { p, pivot, mesh };
    });

    /** Overview position that fits every orbit on this screen, upright phone or wide tablet. */
    const R = PLANETS[PLANETS.length - 1].orbit + 1.2;
    const elev = THREE.MathUtils.degToRad(48);
    const homePos = () => {
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const d = Math.max(R / (half * Math.min(camera.aspect, 1.6)), (R * Math.sin(elev) + 1) / half);
      return new THREE.Vector3(0, Math.sin(elev) * d, Math.cos(elev) * d);
    };
    camera.position.copy(homePos());
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 90;
    controls.target.set(0, 0, 0);

    let focus: (typeof bodies)[number] | null = null;
    let goingHome = false;
    let home = homePos();
    const goal = new THREE.Vector3();
    api.current = {
      focus: p => {
        focus = p ? bodies.find(b => b.p === p)! : null;
        if (!focus) { goal.set(0, 0, 0); home = homePos(); goingHome = true; }
      },
    };

    const offTap = onTapOnly(canvas, e => {
      const hit = stage.pick(e.clientX, e.clientY, bodies.map(b => b.mesh));
      const p = hit?.object.userData.planet as Planet | undefined;
      if (p) handleTap.current(p);
    });

    const world = new THREE.Vector3();
    const offFrame = stage.onFrame((dt, t) => {
      const speed = state.current.paused ? 0 : stage.calm ? 0.25 : 1;
      sun.rotation.y += dt * 0.1;
      glow.material.rotation = t * 0.05;
      const camDist = camera.position.distanceTo(controls.target);
      bodies.forEach(({ p, pivot, mesh }) => {
        // far away, small planets get a bigger invisible tap area
        const hit = mesh.userData.hit as THREE.Mesh;
        hit.scale.setScalar(Math.max(1, (camDist * 0.045) / hit.userData.r));
        pivot.rotation.y += dt * 0.25 * p.speed * speed;
        mesh.rotation.y += dt * 0.6;
        if (mesh.userData.moonPivot) mesh.userData.moonPivot.rotation.y += dt * 1.5 * speed;
      });
      if (focus) {
        focus.mesh.getWorldPosition(world);
        goal.copy(world);
        // keep a friendly distance from the focused planet
        const want = world.clone().add(new THREE.Vector3(0, focus.p.size * 2.2, focus.p.size * 5 + 1.5));
        camera.position.lerp(want, 0.06);
      } else if (goingHome) {
        camera.position.lerp(home, 0.06);
        if (camera.position.distanceTo(home) < 0.3) goingHome = false;
      }
      controls.target.lerp(goal, 0.08);
      controls.update();
      // labels
      bodies.forEach(({ p, mesh }, i) => {
        const el = labelEls.current[i];
        if (!el) return;
        mesh.getWorldPosition(world);
        world.y += p.size + 0.35;
        const s = stage.toScreen(world);
        const show = state.current.labels && s.visible && !state.current.quiz;
        el.style.opacity = show ? '1' : '0';
        el.style.pointerEvents = show ? 'auto' : 'none';
        el.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -100%)`;
      });
    });

    return () => { offTap(); offFrame(); controls.dispose(); api.current = null; };
  });

  // ---------- tapping planets: explore or quiz ----------
  const newQuestion = useCallback((round: number, correct: number) => {
    const pool = phase <= 2 ? PLANETS.filter(p => ['Earth', 'Saturn', 'Jupiter', 'Mars'].includes(p.name)) : PLANETS;
    const target = pick(pool);
    const ask = wanted(target, pick(ASK[phase - 1]));
    setQuiz({ target, ask, round, missed: false, correct });
    void speak(`Can you find ${ask}?`, { rate: 0.9 });
  }, [phase]);

  handleTap.current = (p: Planet) => {
    const q = state.current.quiz;
    if (!q) {
      sfx.tap();
      setSelected(p);
      api.current?.focus(p);
      void speakSequence([{ text: p.name, rate: 0.85, pause: 250 }, { text: p.fact, rate: 0.9 }]);
      onResult(true);
      return;
    }
    if (q.answered) return;
    if (p === q.target) {
      sfx.correct(); burst();
      if (!q.missed) onResult(true);
      const correct = q.correct + (q.missed ? 0 : 1);
      api.current?.focus(p);
      setSelected(p);
      void speakSequence([`Yes! That's ${p.name}!`, { text: `It's the ${p.order} planet from the Sun.`, rate: 0.9 }]);
      setTimeout(() => {
        setSelected(null);
        api.current?.focus(null);
        if (q.round + 1 >= QUIZ_ROUNDS) { setQuiz(null); setQuizDone(correct); sfx.win(); }
        else newQuestion(q.round + 1, correct);
      }, 2600);
      setQuiz({ ...q, correct, answered: true });
    } else {
      sfx.wrong();
      if (!q.missed) onResult(false);
      setQuiz({ ...q, missed: true });
      void speak(`That's ${p.name}. Try again!`);
    }
  };

  useEffect(() => { void speak('Welcome to space! Tap a planet to visit it.', { rate: 0.9 }); }, []);

  if (failed) return <NoWebGL />;
  if (quizDone !== null) {
    return <RoundSummary correct={quizDone} total={QUIZ_ROUNDS} onAgain={() => { setQuizDone(null); newQuestion(0, 0); }} onExit={onExit} />;
  }

  return (
    <div className="mx-auto w-full max-w-3xl pb-8">
      <div className="mb-4">
        <MascotSays onSpeak={() => quiz ? speak(`Can you find ${quiz.ask}?`) : speak('Tap a planet to visit it. Drag to look around.')}>
          {quiz ? <>Can you find <b>{quiz.ask}</b>? ({quiz.round + 1}/{QUIZ_ROUNDS})</> : 'Tap a planet to visit it! Drag to spin space around.'}
        </MascotSays>
      </div>

      <div className="chunky relative h-[58vh] min-h-96 overflow-hidden rounded-[2rem] bg-[#0b1026]">
        <div ref={host} className="absolute inset-0" />
        {PLANETS.map((p, i) => (
          <button key={p.name} type="button" ref={el => { labelEls.current[i] = el; }}
            data-planet-label={p.name} onClick={() => handleTap.current(p)}
            className="absolute left-0 top-0 rounded-full bg-white/85 px-2 py-0.5 text-xs font-black text-ink transition-opacity">
            {p.name}
          </button>
        ))}
        {selected && (
          <div className="chunky-sm absolute inset-x-3 bottom-3 rounded-2xl bg-paper p-3 sm:inset-x-auto sm:right-3 sm:w-80" role="status">
            <p className="text-xl font-black">{selected.name}</p>
            <p className="text-sm font-semibold leading-snug text-ink-soft">{selected.fact}</p>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => setPaused(v => !v)} className="chunky-sm flex h-12 items-center gap-2 rounded-2xl bg-paper px-4 font-black">
          {paused ? <Play size={20} /> : <Pause size={20} />}{paused ? 'Play' : 'Pause'}
        </button>
        <button type="button" onClick={() => { setSelected(null); api.current?.focus(null); }} className="chunky-sm flex h-12 items-center gap-2 rounded-2xl bg-paper px-4 font-black">
          <ZoomOut size={20} />See all
        </button>
        <button type="button" onClick={() => setLabels(v => !v)} aria-pressed={labels} className={`chunky-sm flex h-12 items-center gap-2 rounded-2xl px-4 font-black ${labels ? 'bg-accent text-white' : 'bg-paper'}`}>
          <Tag size={20} />Names
        </button>
        {quiz
          ? <Button variant="paper" onClick={() => { setQuiz(null); setSelected(null); api.current?.focus(null); }}>Stop quiz</Button>
          : <Button variant="sun" onClick={() => { setSelected(null); api.current?.focus(null); newQuestion(0, 0); }}><Search className="mr-1 inline" size={20} />Find the planet</Button>}
      </div>
    </div>
  );
}
