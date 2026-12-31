import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { speak, speakSequence, sleep } from '../lib/speech';
import { numberToWords } from '../lib/numberWords';
import { sfx } from '../lib/sfx';
import { burst } from '../lib/confetti';
import { pick, shuffle } from '../lib/random';
import { Button } from '../components/ui/Button';
import { MascotSays } from '../components/ui/Mascot';
import { RoundSummary } from '../components/ui/RoundSummary';
import { addLights, onTapOnly, useStage } from './stage';
import { NoWebGL } from './NoWebGL';
import { SOLIDS, build, type Built, type Kind, type Solid } from './solids';

const ROUNDS = [3, 4, 5, 5, 6, 6, 7, 7, 8, 10];

interface Question { prompt: string; say: string; answer: string; options: Solid[] }

/** Phases 1–3 name simple solids, 4–5 all solids, 6–8 count one kind of part, 9–10 mix everything. */
function makeQuestion(phase: number): Question {
  const pool = phase <= 3 ? SOLIDS.filter(s => s.basic) : SOLIDS;
  for (let tries = 0; tries < 30; tries++) {
    const options = shuffle(pool).slice(0, 3);
    const target = pick(options);
    if (phase <= 5 || (phase >= 9 && Math.random() < 0.3)) {
      return { prompt: `Which one is the ${target.name}?`, say: `Which one is the ${target.name}?`, answer: target.id, options };
    }
    const kind = phase === 6 ? 'faces' : phase === 7 ? 'corners' : phase === 8 ? 'edges' : pick(['faces', 'corners', 'edges'] as const);
    const n = target[kind];
    if (options.filter(o => o[kind] === n).length !== 1) continue; // answer must be unique
    return { prompt: `Which shape has ${n} ${kind}?`, say: `Which shape has ${numberToWords(n)} ${kind}?`, answer: target.id, options };
  }
  const options = shuffle(pool).slice(0, 3);
  return { prompt: `Which one is the ${options[0].name}?`, say: `Which one is the ${options[0].name}?`, answer: options[0].id, options };
}

export default function Shapes3D({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const QUIZ_ROUNDS = ROUNDS[phase - 1];
  const basicOnly = phase <= 3;
  const choices = basicOnly ? SOLIDS.filter(s => s.basic) : SOLIDS;
  const [solid, setSolid] = useState<Solid>(choices[0]);
  const [counting, setCounting] = useState<{ kind: Kind; n: number } | null>(null);
  const [quiz, setQuiz] = useState<{ q: Question; round: number; correct: number; missed: boolean; answered: boolean } | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const counted = useRef(new Set<string>());

  const api = useRef<{
    show: (s: Solid) => void;
    count: (kind: Kind, step: (i: number) => void) => Promise<void>;
    quiz: (opts: Solid[] | null) => void;
  } | null>(null);
  const onPick = useRef<(id: string) => void>(() => {});

  const { host, failed } = useStage(stage => {
    const { scene, camera, canvas } = stage;
    addLights(scene);
    camera.position.set(4.5, 3.2, 6);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.enablePan = false; controls.enableZoom = false;
    controls.autoRotate = !stage.calm; controls.autoRotateSpeed = 1.6;

    const floor = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), new THREE.MeshStandardMaterial({ color: '#e7f2d5', roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.7;
    scene.add(floor);

    let current: Built | null = null;
    let quizBuilt: Built[] = [];
    const clear = () => {
      [current, ...quizBuilt].forEach(b => {
        if (!b) return;
        scene.remove(b.root);
        b.root.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); });
      });
      current = null; quizBuilt = [];
    };

    let popIn = 0;
    api.current = {
      show: s => {
        clear();
        current = build(s);
        scene.add(current.root);
        popIn = 0;
        controls.autoRotate = !stage.calm;
        camera.position.set(4.5, 3.2, 6);
        controls.target.set(0, 0, 0);
      },
      count: async (kind, step) => {
        if (!current) return;
        const b = current;
        [...b.faces, ...b.edges, ...b.corners].forEach(o => { o.visible = false; });
        const list: THREE.Object3D[] = kind === 'faces' ? b.faces : kind === 'edges' ? b.edges : b.corners;
        controls.autoRotate = false;
        for (let i = 0; i < list.length; i++) {
          if (current !== b) return;
          if (kind === 'faces' && i > 0) list[i - 1].visible = false; // one face lit at a time…
          list[i].visible = true;
          list[i].scale.multiplyScalar(kind === 'faces' ? 1 : 1.6);
          setTimeout(() => list[i].scale.multiplyScalar(kind === 'faces' ? 1 : 1 / 1.6), 220);
          step(i);
          await sleep(stage.calm ? 1100 : 850);
        }
        if (kind === 'faces') list.forEach(o => { o.visible = false; }); // …then back to the shape
        controls.autoRotate = !stage.calm;
      },
      quiz: opts => {
        clear();
        if (!opts) { return; }
        // Upright phones get a triangle layout so no shape is cut off; wider screens a row.
        const tall = camera.aspect < 0.9;
        const spots = tall ? [[-1.45, 1.3], [1.45, 1.3], [0, -1.35]] : [[-2.9, 0], [0, 0], [2.9, 0]];
        quizBuilt = opts.map((s, i) => {
          const b = build(s);
          b.root.scale.setScalar(tall ? 0.5 : 0.62);
          b.root.position.set(spots[i][0], spots[i][1], 0);
          scene.add(b.root);
          return b;
        });
        controls.autoRotate = false;
        // distance that fits the layout's width (≈ 5 units tall / 4.4 wide) on this screen
        const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const dist = Math.max((tall ? 2.6 : 2.2) / half, (tall ? 2.4 : 4.5) / (half * camera.aspect)) + 1;
        camera.position.set(0, tall ? 0.8 : 2.6, dist);
        controls.target.set(0, tall ? 0 : 0, 0);
      },
    };

    const offTap = onTapOnly(canvas, e => {
      const hit = stage.pick(e.clientX, e.clientY, quizBuilt.map(b => b.body));
      const s = hit?.object.userData.solid as Solid | undefined;
      if (s) onPick.current(s.id);
    });

    const offFrame = stage.onFrame((dt, t) => {
      controls.update();
      if (current && popIn < 1) { popIn = Math.min(1, popIn + dt * 2.5); current.root.scale.setScalar(0.4 + 0.6 * (1 - (1 - popIn) ** 3)); }
      quizBuilt.forEach((b, i) => { if (!stage.calm) b.root.rotation.y = t * 0.6 + i; });
    });
    return () => { offTap(); offFrame(); controls.dispose(); clear(); api.current = null; };
  });

  // show the chosen shape
  useEffect(() => {
    if (quiz) return;
    api.current?.show(solid);
    setCounting(null);
    void speak(`This is a ${solid.name}. It looks like ${solid.like}.`, { rate: 0.9 });
  }, [solid, quiz === null]);

  const count = async (kind: Kind) => {
    if (!api.current || counting) return;
    const total = solid[kind];
    if (total === 0) {
      setCounting({ kind, n: 0 });
      void speak(`A ${solid.name} has no ${kind}!`);
      setTimeout(() => setCounting(null), 1600);
      return;
    }
    sfx.tap();
    await api.current.count(kind, i => {
      setCounting({ kind, n: i + 1 });
      void speak(numberToWords(i + 1), { rate: 0.95 });
      sfx.pop();
    });
    const note = kind === 'faces' && solid.faceNote ? `: ${solid.faceNote}` : '';
    await speakSequence([{ text: `A ${solid.name} has ${numberToWords(total)} ${total === 1 ? kind.slice(0, -1) : kind}${note}!`, rate: 0.9 }]);
    const k = `${solid.id}:${kind}`;
    if (!counted.current.has(k)) { counted.current.add(k); onResult(true); }
    setTimeout(() => setCounting(null), 400);
  };

  // ---------- quiz ----------
  const ask = (round: number, correct: number) => {
    const q = makeQuestion(phase);
    setQuiz({ q, round, correct, missed: false, answered: false });
    api.current?.quiz(q.options);
    void speak(q.say, { rate: 0.9 });
  };

  onPick.current = id => {
    if (!quiz || quiz.answered) return;
    const chosen = SOLIDS.find(s => s.id === id)!;
    if (id === quiz.q.answer) {
      sfx.correct(); burst();
      if (!quiz.missed) onResult(true);
      const correct = quiz.correct + (quiz.missed ? 0 : 1);
      setQuiz({ ...quiz, correct, answered: true });
      void speak(`Yes! That's the ${chosen.name}!`);
      setTimeout(() => {
        if (quiz.round + 1 >= QUIZ_ROUNDS) { setQuiz(null); api.current?.quiz(null); setDone(correct); sfx.win(); }
        else ask(quiz.round + 1, correct);
      }, 1800);
    } else {
      sfx.wrong();
      if (!quiz.missed) onResult(false);
      setQuiz({ ...quiz, missed: true });
      void speak(`That's the ${chosen.name}. Try again!`);
    }
  };

  if (failed) return <NoWebGL />;
  if (done !== null) {
    return <RoundSummary correct={done} total={QUIZ_ROUNDS} onAgain={() => { setDone(null); setTimeout(() => ask(0, 0), 50); }} onExit={onExit} />;
  }

  return (
    <div className="mx-auto w-full max-w-3xl pb-8">
      <div className="mb-4">
        <MascotSays onSpeak={() => (quiz ? speak(quiz.q.say) : speak(`This is a ${solid.name}. It looks like ${solid.like}.`))}>
          {quiz ? <>{quiz.q.prompt} <span className="text-ink-soft">({quiz.round + 1}/{QUIZ_ROUNDS})</span></>
            : <>This is a <b>{solid.name}</b> – like {solid.like} {solid.emoji}. Spin it with your finger!</>}
        </MascotSays>
      </div>

      <div className="chunky relative h-[48vh] min-h-80 overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-100 to-paper">
        <div ref={host} className="absolute inset-0" />
        {counting && (
          <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full border-[3px] border-ink bg-sun px-5 py-1 text-3xl font-black" aria-live="polite">
            {counting.n} {counting.n === 1 ? counting.kind.slice(0, -1) : counting.kind}
          </div>
        )}
        {quiz && <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center font-black text-ink-soft">Tap a shape</p>}
      </div>

      {!quiz && (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {(['faces', 'edges', 'corners'] as Kind[]).map(k => (
              <button key={k} type="button" disabled={!!counting} onClick={() => void count(k)}
                className="chunky flex flex-col items-center rounded-2xl bg-paper py-2 font-black disabled:opacity-50">
                <span className="text-2xl" aria-hidden>{k === 'faces' ? '🟨' : k === 'edges' ? '📏' : '🔴'}</span>
                Count {k}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Choose a shape">
            {choices.map(s => (
              <button key={s.id} type="button" disabled={!!counting} onClick={() => { setSolid(s); sfx.tap(); }} aria-pressed={s === solid}
                className={`chunky-sm rounded-full px-3 py-2 font-black capitalize disabled:opacity-50 ${s === solid ? 'bg-accent text-white' : 'bg-paper'}`}>
                {s.emoji} {s.name}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="mt-4 flex justify-center">
        {quiz ? <Button variant="paper" onClick={() => { setQuiz(null); }}>Back to exploring</Button>
          : <Button variant="sun" disabled={!!counting} onClick={() => ask(0, 0)}>🎯 Shape quiz</Button>}
      </div>
    </div>
  );
}
