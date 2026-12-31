import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { Button } from '../ui/Button';
import { MascotAvatar } from '../ui/Mascot';
import { useFinishPhase } from '../phaseContext';

/** Picture-only celebration for children who can't read yet. Finishes the phase. */
export function TotsCelebrate({ emoji = '🎉', stars = 3, onAgain, onExit }: { emoji?: string; stars?: number; onAgain: () => void; onExit: () => void }) {
  const run = useFinishPhase(stars);
  return (
    <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
      className="chunky mx-auto mt-4 max-w-sm rounded-[2.5rem] bg-paper p-8 text-center">
      <div className="mb-3 flex justify-center"><MascotAvatar size="lg" /></div>
      <motion.div animate={{ rotate: [0, 12, -12, 0], scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1.4 }}
        className="mb-4 text-8xl" aria-hidden>{emoji}</motion.div>
      <p className="mb-1 text-3xl font-black">Yay! You did it!</p>
      <p className="mb-6 text-3xl" aria-label={`${stars} of 3 stars`}>{'⭐'.repeat(stars)}</p>
      <div className="flex flex-col gap-3">
        {run?.next && <Button size="lg" variant="good" onClick={run.next}>Next phase ➜</Button>}
        <Button size="lg" variant={run?.next ? 'sun' : 'good'} onClick={onAgain} aria-label="Play again"><RotateCcw className="mr-2 inline" size={26} />Again!</Button>
        <Button size="lg" variant="paper" onClick={onExit}>{run ? 'All phases' : 'Done'}</Button>
      </div>
    </motion.div>
  );
}
