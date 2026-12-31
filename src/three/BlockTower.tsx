import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Minus, Plus, Check } from 'lucide-react';
import { speak } from '../lib/speech';
import { numberToWords } from '../lib/numberWords';
import { sfx } from '../lib/sfx';
import { burst } from '../lib/confetti';
import { randInt } from '../lib/random';
import { Button } from '../components/ui/Button';
import { MascotSays } from '../components/ui/Mascot';
import { RoundSummary } from '../components/ui/RoundSummary';
import { addLights, onTapOnly, useStage } from './stage';
import { NoWebGL } from './NoWebGL';

const ROUNDS = 5;
const S = 0.56; // block size
const COLORS = ['#ff6b6b', '#ff9f1c', '#ffc93c', '#2bc48a', '#4d96ff', '#9b6bff', '#ff5fa2', '#17bfa9', '#ff6b6b', '#4d96ff'];
/** Smallest and largest number to build in each of the 10 phases. */
const BUILD: [number, number][] = [[1, 3], [2, 5], [4, 7], [6, 10], [8, 12], [11, 15], [14, 20], [18, 25], [24, 32], [30, 39]];

/** Tens and ones in words, e.g. "1 ten and 3 ones". */
export function placeValue(n: number) {
  const t = Math.floor(n / 10), o = n % 10;
  if (!t) return `${o} ${o === 1 ? 'one' : 'ones'}`;
  return `${t} ${t === 1 ? 'ten' : 'tens'}${o ? ` and ${o} ${o === 1 ? 'one' : 'ones'}` : ''}`;
}

interface Falling { mesh: THREE.Mesh; y: number; vy: number; rest: number }

export default function BlockTower({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [low, high] = BUILD[phase - 1];
  const tens = high > 10;
  const [target, setTarget] = useState(() => randInt(low, high));
  const [count, setCount] = useState(0);
  const [round, setRound] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [missed, setMissed] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const api = useRef<{ add: () => number; remove: () => number; reset: () => void } | null>(null);
  const addRef = useRef<() => void>(() => {});

  const { host, failed } = useStage(stage => {
    const { scene, camera, canvas } = stage;
    addLights(scene);
    // Fit the scene (≈ 4.6 wide incl. three rods and two columns, 6 tall) to whatever screen we're on.
    const fit = () => {
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const d = Math.max(3.4 / half, 2.5 / (half * camera.aspect)) + 1;
      camera.position.set(0, 3.4, d);
      camera.lookAt(0, 2.6, 0);
    };
    fit();
    const ground = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 5), new THREE.MeshStandardMaterial({ color: '#e7f2d5' }));
    ground.position.y = -0.15;
    scene.add(ground);

    const blockGeo = new THREE.BoxGeometry(S * 0.96, S * 0.96, S * 0.96);
    const edgeGeo = new THREE.EdgesGeometry(blockGeo);
    const mats = COLORS.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
    const gold = new THREE.MeshStandardMaterial({ color: '#ffc93c', emissive: '#a66a00', emissiveIntensity: 0.25, metalness: 0.2, roughness: 0.4 });
    const lineMat = new THREE.LineBasicMaterial({ color: '#23264a' });

    let ones: THREE.Mesh[] = [];
    const rods: THREE.Group[] = [];
    const falling: Falling[] = [];
    const moving: { obj: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; t: number; done?: () => void }[] = [];
    const onesX = 0.9;
    const rodX = (i: number) => -2.0 + i * (S * 1.25);
    /** Where loose block i sits: columns of ten, so a tall stack never runs off the screen. */
    const restOf = (i: number) => ({ x: onesX + Math.floor(i / 10) * S * 1.15, y: S / 2 + (i % 10) * S });
    const isFalling = (m: THREE.Mesh) => falling.some(f => f.mesh === m);

    const makeBlock = (i: number) => {
      const m = new THREE.Mesh(blockGeo, mats[i % mats.length]);
      m.add(new THREE.LineSegments(edgeGeo, lineMat));
      return m;
    };

    /** Turn the first ten loose blocks into a gold ten-rod; the rest drop down into place. */
    const bundleTen = () => {
      const rod = new THREE.Group();
      const idx = rods.length;
      rods.push(rod);
      scene.add(rod);
      const blocks = ones.slice(0, 10);
      ones = ones.slice(10);
      blocks.forEach((b, k) => {
        const from = b.position.clone();
        scene.remove(b);
        rod.add(b);
        b.position.copy(from);
        b.material = gold;
        moving.push({ obj: b, from, to: new THREE.Vector3(rodX(idx), S / 2 + k * S, 0), t: 0 });
      });
      ones.forEach((m, k) => {
        const r = restOf(k);
        m.position.x = r.x;
        const f = falling.find(ff => ff.mesh === m);
        if (f) f.rest = r.y;
        else falling.push({ mesh: m, y: m.position.y, vy: 0, rest: r.y });
      });
      canvas.dataset.rods = String(rods.length);
      sfx.win();
    };

    api.current = {
      add: () => {
        const i = ones.length;
        const m = makeBlock(rods.length * 10 + i);
        const { x, y: rest } = restOf(i);
        m.position.set(x, rest + 4 + Math.random(), 0);
        m.rotation.y = (Math.random() - 0.5) * 0.6;
        scene.add(m);
        ones.push(m);
        falling.push({ mesh: m, y: m.position.y, vy: 0, rest });
        return rods.length * 10 + ones.length;
      },
      remove: () => {
        if (ones.length) {
          const m = ones.pop()!;
          scene.remove(m);
        } else if (rods.length && tens) {
          // break a ten back into ones: take the last rod apart
          const rod = rods.pop()!;
          scene.remove(rod);
          canvas.dataset.rods = String(rods.length);
          for (let k = 0; k < 9; k++) {
            const m = makeBlock(rods.length * 10 + k);
            const r = restOf(k);
            m.position.set(r.x, r.y, 0);
            scene.add(m); ones.push(m);
          }
        }
        return rods.length * 10 + ones.length;
      },
      reset: () => {
        [...ones, ...rods].forEach(o => scene.remove(o));
        ones = []; rods.length = 0; falling.length = 0; moving.length = 0;
        canvas.dataset.rods = '0';
      },
    };

    const offTap = onTapOnly(canvas, () => addRef.current());

    let lastAspect = camera.aspect;
    const offFrame = stage.onFrame(dt => {
      if (camera.aspect !== lastAspect) { lastAspect = camera.aspect; fit(); }
      for (let i = falling.length - 1; i >= 0; i--) {
        const f = falling[i];
        f.vy -= 30 * dt;
        f.y += f.vy * dt;
        if (f.y <= f.rest) {
          f.y = f.rest;
          if (Math.abs(f.vy) > 2.5 && !stage.calm) f.vy = -f.vy * 0.32; // a little bounce
          else { f.vy = 0; falling.splice(i, 1); f.mesh.rotation.y *= 0.3; }
        }
        f.mesh.position.y = f.y;
        if (stage.calm) { f.mesh.position.y = f.rest; falling.splice(i, 1); }
      }
      if (tens && ones.length >= 10 && ones.slice(0, 10).every(b => !isFalling(b))) bundleTen();
      for (let i = moving.length - 1; i >= 0; i--) {
        const mv = moving[i];
        mv.t = Math.min(1, mv.t + dt * 1.4);
        const e = 1 - (1 - mv.t) ** 3;
        mv.obj.position.lerpVectors(mv.from, mv.to, e);
        mv.obj.position.y += Math.sin(e * Math.PI) * 1.2; // hop across
        mv.obj.rotation.y *= 0.9;
        if (mv.t >= 1) moving.splice(i, 1);
      }
    });

    return () => { offTap(); offFrame(); api.current = null; edgeGeo.dispose(); blockGeo.dispose(); };
  }, [tens]);

  useEffect(() => {
    if (done) return;
    void speak(`Build the number ${numberToWords(target)}!`, { rate: 0.9 });
  }, [target, done]);

  const add = () => {
    if (!api.current || count >= high + 5) return;
    const n = api.current.add();
    setCount(n);
    setMsg(null);
    sfx.pop();
    void speak(numberToWords(n), { rate: 1 });
  };
  addRef.current = add;

  const remove = () => {
    if (!api.current || count === 0) return;
    const n = api.current.remove();
    setCount(n);
    setMsg(null);
    sfx.boing();
    void speak(numberToWords(n), { rate: 1 });
  };

  const check = () => {
    if (count === target) {
      sfx.correct(); burst(true);
      if (!missed) onResult(true);
      const c = correct + (missed ? 0 : 1);
      setCorrect(c);
      setMsg('yes');
      void speak(`Yes! That's ${numberToWords(target)}${tens && target >= 10 ? `: ${placeValue(target)}` : ''}!`, { rate: 0.9 });
      setTimeout(() => {
        if (round + 1 >= ROUNDS) { setDone(true); sfx.win(); return; }
        api.current?.reset();
        setCount(0); setMissed(false); setMsg(null);
        setRound(r => r + 1);
        setTarget(randInt(low, high));
      }, 2400);
    } else {
      sfx.wrong();
      if (!missed) onResult(false);
      setMissed(true);
      const diff = target - count;
      const hint = diff > 0 ? `You have ${numberToWords(count)}. We need ${diff === 1 ? 'one more' : `${numberToWords(diff)} more`}!`
        : `You have ${numberToWords(count)}. That's ${-diff === 1 ? 'one too many' : `${numberToWords(-diff)} too many`}!`;
      setMsg(hint);
      void speak(hint, { rate: 0.9 });
    }
  };

  if (failed) return <NoWebGL />;
  if (done) {
    return <RoundSummary correct={correct} total={ROUNDS}
      onAgain={() => { api.current?.reset(); setCount(0); setRound(0); setCorrect(0); setMissed(false); setMsg(null); setDone(false); setTarget(randInt(low, high)); }}
      onExit={onExit} />;
  }

  return (
    <div className="mx-auto w-full max-w-3xl pb-8">
      <div className="mb-4">
        <MascotSays onSpeak={() => speak(`Build the number ${numberToWords(target)}!`)}>
          Build the number <b className="text-3xl">{target}</b>! <span className="text-ink-soft">({round + 1}/{ROUNDS})</span>
        </MascotSays>
      </div>
      <div className="chunky relative h-[46vh] min-h-80 overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-100 to-paper">
        <div ref={host} className="absolute inset-0" />
        <p className="pointer-events-none absolute inset-x-0 top-2 text-center text-sm font-black text-ink-soft">Tap to drop a block</p>
      </div>
      <div className="chunky-sm mx-auto -mt-5 relative w-fit rounded-2xl bg-paper px-5 py-1 text-center" aria-live="polite">
        <div className="text-4xl font-black tabular-nums" data-block-count>{count}</div>
        {tens && <div className="text-xs font-black text-ink-soft">{placeValue(count)}</div>}
      </div>
      {msg && msg !== 'yes' && <p className="chunky-sm mt-4 rounded-2xl bg-oops-soft p-3 text-center text-lg font-bold" role="status">{msg}</p>}
      {msg === 'yes' && <p className="chunky-sm mt-4 rounded-2xl bg-good-soft p-3 text-center text-lg font-black" role="status">🎉 {target}{tens && target >= 10 ? ` = ${placeValue(target)}` : ''}</p>}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <button type="button" onClick={remove} disabled={count === 0 || msg === 'yes'} aria-label="Take a block away"
          className="chunky flex h-16 items-center justify-center rounded-2xl bg-paper disabled:opacity-40"><Minus size={30} strokeWidth={3} /></button>
        <button type="button" onClick={add} disabled={msg === 'yes'} aria-label="Add a block"
          className="chunky flex h-16 items-center justify-center rounded-2xl bg-accent text-white disabled:opacity-40"><Plus size={34} strokeWidth={3} /></button>
        <Button variant="good" className="h-16" onClick={check} disabled={count === 0 || msg === 'yes'}><Check className="inline" size={28} strokeWidth={3} /></Button>
      </div>
    </div>
  );
}
