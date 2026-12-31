import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { speakSequence, stopSpeaking } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { shuffle } from '../../lib/random';
import { LITTLE_BOOKS } from '../../data/wordFamilies';
import { SAY } from '../../data/phonicsSpeech';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { BigEmoji, OptionEmoji } from '../ui/Visuals';
import { TotsCelebrate } from '../tots/TotsCelebrate';
import { ReadAlong } from './FamilyLesson';

/** A four-page story to read, then one question about it. */
export function LittleBook({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const book = LITTLE_BOOKS[phase - 1];
  const [page, setPage] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [options] = useState(() => shuffle(book.options));
  const asking = page === book.pages.length;
  const turn = (n: number) => { stopSpeaking(); sfx.tap(); setPage(n); };

  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => { if (asking) void speakSequence([book.question]); }, [asking, book]);

  if (done) return <TotsCelebrate emoji={book.emoji} stars={wrong.length ? 2 : 3} onAgain={() => { setDone(false); setWrong([]); setPage(0); }} onExit={onExit} />;

  const choose = (word: string) => {
    if (word === book.options[0][1]) {
      if (!wrong.length) onResult(true);
      burst(true);
      sfx.win();
      setDone(true);
    } else {
      if (!wrong.length) onResult(false);
      setWrong(w => [...w, word]);
      sfx.wrong();
      void speakSequence([{ text: word, pause: 150 }, SAY.tryAgain]);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl pb-10">
      <h2 className="mb-4 text-center text-3xl font-black">{book.emoji} {book.title}</h2>
      {asking ? (
        <>
          <div className="mb-5"><MascotSays onSpeak={() => void speakSequence([book.question])}>{book.question}</MascotSays></div>
          <div className="mb-6 grid grid-cols-3 gap-3">
            {options.map(([emoji, word]) => (
              <button key={word} type="button" data-word={word} data-answer={word === book.options[0][1] ? '' : undefined} disabled={wrong.includes(word)} onClick={() => choose(word)}
                className={`chunky flex min-h-32 flex-col items-center justify-center gap-2 rounded-3xl text-2xl font-black ${wrong.includes(word) ? 'bg-oops-soft opacity-50' : 'bg-paper'}`}>
                <OptionEmoji>{emoji}</OptionEmoji>{word}
              </button>
            ))}
          </div>
          <Button variant="paper" onClick={() => turn(0)}>📖 Read again</Button>
        </>
      ) : (
        <>
          <AnimatePresence mode="wait">
            <motion.div key={page} initial={{ rotateY: 70, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ rotateY: -70, opacity: 0 }} transition={{ duration: 0.22 }}
              style={{ transformOrigin: 'left center' }} className="chunky mb-5 overflow-hidden rounded-[2rem] bg-paper">
              <div className="flex min-h-40 items-center justify-center bg-accent-soft p-5"><BigEmoji>{book.pages[page][0]}</BigEmoji></div>
              <div className="border-t-[3px] border-ink p-5"><ReadAlong text={book.pages[page][1]} /></div>
            </motion.div>
          </AnimatePresence>
          <div className="flex items-center justify-between gap-3">
            <Button variant="paper" disabled={page === 0} onClick={() => turn(page - 1)}>⬅ Page</Button>
            <span className="font-black text-ink-soft">{page + 1} / {book.pages.length}</span>
            <Button variant="good" onClick={() => turn(page + 1)}>Turn page ➜</Button>
          </div>
        </>
      )}
    </div>
  );
}
