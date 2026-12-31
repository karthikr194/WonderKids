import { useState } from 'react';
import { motion } from 'framer-motion';
import { playPhoneme } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { unitPart } from '../../data/phonics';

/** The sounds of a word on buttons: tap one to hear it. */
export function SoundTiles({ units, active = -1, small = false }: { units: string[]; active?: number; small?: boolean }) {
  const [tapped, setTapped] = useState(-1);
  const lit = active >= 0 ? active : tapped;
  return (
    <div className="flex flex-wrap items-end justify-center gap-2.5">
      {units.map((u, i) => (
        <motion.button
          key={`${u}-${i}`} type="button" data-sound={u} aria-label={`Hear the sound of ${u}`}
          animate={{ y: lit === i ? -10 : 0 }}
          onClick={() => {
            const part = unitPart(u);
            sfx.tap();
            setTapped(i);
            void playPhoneme(part.id, part.say).then(() => setTapped(t => (t === i ? -1 : t)));
          }}
          className={`chunky rounded-3xl px-3 font-black ${small ? 'h-16 min-w-14 text-4xl' : 'h-20 min-w-16 text-5xl sm:h-24 sm:min-w-20 sm:text-6xl'}
            ${lit === i ? 'bg-sun text-ink' : 'bg-accent text-white'}`}
        >{u}</motion.button>
      ))}
    </div>
  );
}
