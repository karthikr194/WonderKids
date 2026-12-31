import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { speakSequence, stopSpeaking } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { huntRound } from '../../lib/phonicsGames';
import { unitPart } from '../../data/phonics';
import { SAY } from '../../data/phonicsSpeech';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { OptionEmoji } from '../ui/Visuals';
import { TotsCelebrate } from '../tots/TotsCelebrate';

const ROUNDS = 4;

/** Nine pictures: tap to hear each one, and catch the three with the sound Ollie asks for. */
export function SoundHunt({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const [round, setRound] = useState(0);
  const [board, setBoard] = useState(() => huntRound(phase));
  const [found, setFound] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [slips, setSlips] = useState(0);
  const part = unitPart(board.sound);
  const line = board.place === 'start' ? SAY.huntStart : board.place === 'end' ? SAY.huntEnd : SAY.huntIn;
  const solved = found.length === board.items.filter(i => i.hit).length;

  const ask = useCallback(() => void speakSequence([{ text: line, pause: 100 }, { text: part.say, sound: part.id, pause: 200 }, { text: part.say, sound: part.id }]), [line, part.id, part.say]);
  useEffect(() => { if (round < ROUNDS) ask(); }, [ask, round]);
  useEffect(() => () => stopSpeaking(), []);

  const tap = (item: (typeof board.items)[number]) => {
    if (found.includes(item.word) || solved) return;
    if (item.hit) {
      const all = found.length + 1 === board.items.filter(i => i.hit).length;
      setFound(f => [...f, item.word]);
      onResult(true);
      if (all) { sfx.correct(); burst(); } else sfx.pop();
      void speakSequence([{ text: part.say, sound: part.id, pause: 100 }, item.word]);
    } else {
      if (!missed.includes(item.word)) { setMissed(m => [...m, item.word]); setSlips(s => s + 1); onResult(false); }
      sfx.wrong();
      void speakSequence([{ text: item.word, pause: 200 }, SAY.tryAgain, { text: part.say, sound: part.id }]);
    }
  };
  const deal = (n: number) => { setRound(n); setFound([]); setMissed([]); setBoard(huntRound(phase)); };

  if (round >= ROUNDS) return <TotsCelebrate emoji="🔎" stars={slips <= 2 ? 3 : slips <= 6 ? 2 : 1} onAgain={() => { setSlips(0); deal(0); }} onExit={onExit} />;
  return (
    <div className="mx-auto w-full max-w-2xl pb-10">
      <div className="mb-5"><MascotSays onSpeak={ask}>
        {line} <b className="text-accent-deep">{board.sound}</b>! <span className="text-base text-ink-soft">({round + 1}/{ROUNDS})</span>
      </MascotSays></div>
      <div className="mb-5 grid grid-cols-3 gap-3">
        {board.items.map(i => {
          const got = found.includes(i.word);
          return (
            <motion.button key={i.word} type="button" data-word={i.word} data-hit={i.hit ? '' : undefined} aria-label={i.word}
              animate={got ? { scale: [1, 1.12, 1] } : missed.includes(i.word) ? { x: [0, -6, 6, 0] } : {}}
              onClick={() => tap(i)}
              className={`chunky flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl p-2 ${got ? 'bg-good-soft' : missed.includes(i.word) ? 'bg-ink/5' : 'bg-paper'}`}>
              <OptionEmoji>{i.emoji}</OptionEmoji>
              <span className={`text-lg font-black ${got || solved ? '' : 'invisible'}`}>{i.word}</span>
            </motion.button>
          );
        })}
      </div>
      {solved
        ? <Button size="lg" variant="good" className="w-full" onClick={() => { if (round + 1 >= ROUNDS) { burst(true); sfx.win(); } deal(round + 1); }}>{round + 1 >= ROUNDS ? 'Finish 🎉' : 'Next ➜'}</Button>
        : <p className="text-center font-black text-ink-soft">Found {found.length} of 3</p>}
    </div>
  );
}
