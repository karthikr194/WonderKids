import { Suspense, lazy } from 'react';
import { MascotSays } from '../components/ui/Mascot';
import type { ModeDef } from '../types';

// three.js is big, so the 3D activities load only when one is opened.
const SolarSystem = lazy(() => import('../three/SolarSystem'));
const Shapes3D = lazy(() => import('../three/Shapes3D'));
const BlockTower = lazy(() => import('../three/BlockTower'));

const Loading = () => (
  <div className="mx-auto max-w-xl" role="status"><MascotSays>Getting the 3D world ready… 🚀</MascotSays></div>
);

export const labModes: ModeDef[] = [
  { id: 'space', title: 'Solar System', emoji: '🪐', desc: 'Fly to the planets and play “Find the planet”', phases: 10,
    render: p => <Suspense fallback={<Loading />}><SolarSystem phase={p.phase} onResult={p.onResult} onExit={p.onExit} /></Suspense> },
  { id: 'shapes', title: '3D Shapes', emoji: '🧊', desc: 'Spin shapes, count faces, edges and corners', phases: 10,
    render: p => <Suspense fallback={<Loading />}><Shapes3D phase={p.phase} onResult={p.onResult} onExit={p.onExit} /></Suspense> },
  { id: 'blocks', title: 'Block Tower', emoji: '🧱', desc: 'Drop blocks to build numbers – tens and ones', phases: 10,
    render: p => <Suspense fallback={<Loading />}><BlockTower phase={p.phase} onResult={p.onResult} onExit={p.onExit} /></Suspense> },
];
