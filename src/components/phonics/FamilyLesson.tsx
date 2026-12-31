import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { playPhoneme, speakSequence, stopSpeaking, type Part } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { sample, shuffle } from '../../lib/random';
import { PHONEME_BY_GRAPHEME, splitUnits, unitPart } from '../../data/phonics';
import { SAY } from '../../data/phonicsSpeech';
import { WORD_FAMILIES, type WordFamily } from '../../data/wordFamilies';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { BigEmoji, InlinePicture } from '../ui/Visuals';
import { TotsCelebrate } from '../tots/TotsCelebrate';

const STEPS = ['Meet', 'Make', 'Listen', 'Build', 'Read'];
const ROUNDS = 4;

const soundPart = (unit: string, pause = 120): Part => ({ text: unitPart(unit).say, sound: unitPart(unit).id, rate: 0.55, pause });
const onsetParts = (onset: string) => splitUnits(onset).map(u => soundPart(u));
type Word = WordFamily['words'][number];

/** A whole lesson on one word family: meet the ending, make its words, hear them, build them, read them. */
export function FamilyLesson({ phase, onResult, onExit }: { phase: number; onResult: (ok: boolean) => void; onExit: () => void }) {
  const family = WORD_FAMILIES[phase - 1];
  const [step, setStep] = useState(0);
  const [slips, setSlips] = useState(0);
  const slip = useCallback(() => { onResult(false); setSlips(s => s + 1); }, [onResult]);
  const right = useCallback(() => onResult(true), [onResult]);
  const forward = useCallback(() => { stopSpeaking(); setStep(s => s + 1); }, []);
  useEffect(() => () => stopSpeaking(), []);

  if (step >= STEPS.length) {
    return <TotsCelebrate emoji={family.words[0].emoji} stars={slips <= 1 ? 3 : slips <= 4 ? 2 : 1}
      onAgain={() => { setSlips(0); setStep(0); }} onExit={onExit} />;
  }
  return (
    <div className="mx-auto w-full max-w-2xl pb-10">
      <ol aria-label="Lesson steps" className="chunky-sm mb-5 grid grid-cols-5 gap-1 rounded-full bg-paper p-1">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined}
            className={`rounded-full px-1 py-1.5 text-center text-sm font-black ${i === step ? 'bg-accent text-white' : i < step ? 'bg-accent-soft text-accent-deep' : 'text-ink-soft'}`}>{s}</li>
        ))}
      </ol>
      {step === 0 && <Meet family={family} onNext={forward} />}
      {step === 1 && <Make family={family} onNext={forward} />}
      {step === 2 && <Listen family={family} onRight={right} onSlip={slip} onNext={forward} />}
      {step === 3 && <Build family={family} onRight={right} onSlip={slip} onNext={forward} />}
      {step === 4 && <Read family={family} onNext={() => { burst(true); sfx.win(); forward(); }} />}
    </div>
  );
}

/** The sounds of the ending slide together until they are one. */
function Meet({ family, onNext }: { family: WordFamily; onNext: () => void }) {
  const [joined, setJoined] = useState(false);
  const [active, setActive] = useState(-1);
  const heard = family.parts.map((p, i) => ({ ...p, i })).filter(p => p.sound);

  const soundOut = useCallback((pause: number): Part[] => heard.map(p => ({ text: unitPart(p.sound!).say, sound: p.sound!, pause, onStart: () => setActive(p.i) })),
    [family]);
  const intro = useCallback(async () => {
    await speakSequence([{ text: SAY.meetFamily, pause: 200 }, ...soundOut(350)]);
    setActive(-1);
  }, [soundOut]);
  useEffect(() => { void intro(); }, [intro]);

  const slide = async () => {
    setJoined(true);
    sfx.tap();
    await speakSequence([...soundOut(40), { text: family.rime, rate: 0.7, onStart: () => setActive(-1) }]);
  };

  return (
    <>
      <div className="mb-5"><MascotSays onSpeak={() => void intro()}>Meet the “{family.rime}” family! {joined ? 'You did it!' : SAY.slide}</MascotSays></div>
      <div className="chunky mb-5 rounded-[2rem] bg-paper p-6 text-center">
        <motion.div className="mb-6 flex justify-center" initial={false} animate={{ gap: joined ? '0px' : '28px' }} transition={{ type: 'spring', bounce: 0.3 }}>
          {family.parts.map((p, i) => (
            <motion.button key={i} type="button" data-part-tile={p.text} disabled={!p.sound}
              aria-label={p.sound ? `Hear the sound of ${p.text}` : `${p.text} is silent`}
              animate={{ y: active === i ? -12 : 0 }}
              onClick={() => { setActive(i); void playPhoneme(p.sound!, unitPart(p.sound!).say).then(() => setActive(-1)); }}
              className={`chunky h-24 min-w-20 rounded-3xl px-4 text-6xl font-black sm:h-28 sm:text-7xl
                ${!p.sound ? 'bg-ink/10 text-ink-soft' : active === i ? 'bg-sun text-ink' : 'bg-accent text-white'}`}>{p.text}</motion.button>
          ))}
        </motion.div>
        {family.parts.some(p => !p.sound) && <p className="mb-4 font-bold text-ink-soft">🤫 The e at the end is silent.</p>}
        <Button size="lg" variant="sun" onClick={() => void slide()}>🛷 {joined ? 'Slide again' : 'Slide together'}</Button>
      </div>
      <div className="mb-6 flex flex-wrap justify-center gap-3 text-5xl" aria-hidden>
        {family.words.map((w, i) => <motion.span key={w.word} animate={joined ? { y: [0, -14, 0] } : {}} transition={{ delay: i * 0.08 }}><InlinePicture>{w.emoji}</InlinePicture></motion.span>)}
      </div>
      {joined && <Button size="lg" variant="good" className="w-full" onClick={onNext}>Make words ➜</Button>}
    </>
  );
}

/** Put different sounds in front of the ending; every one makes a new word. */
function Make({ family, onNext }: { family: WordFamily; onNext: () => void }) {
  const [word, setWord] = useState<Word | null>(null);
  const [made, setMade] = useState<string[]>([]);
  const all = made.length === family.words.length;
  useEffect(() => { void speakSequence([SAY.makeWords]); }, []);

  const make = (w: Word) => {
    setWord(w);
    setMade(m => (m.includes(w.word) ? m : [...m, w.word]));
    sfx.tap();
    void speakSequence([...onsetParts(w.onset), { text: family.rime, pause: 250 }, { text: w.word, rate: 0.75 }]);
  };

  return (
    <>
      <div className="mb-5"><MascotSays onSpeak={() => void speakSequence([all ? SAY.allRead : SAY.makeWords])}>{all ? `${made.length} words that end in ${family.rime}!` : SAY.makeWords}</MascotSays></div>
      <div className="chunky mb-5 flex min-h-64 flex-col items-center justify-center gap-4 rounded-[2rem] bg-accent-soft p-5">
        <div className="flex h-36 items-center">
          <AnimatePresence mode="wait">
            <motion.div key={word?.word ?? 'none'} initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ duration: 0.18 }}>
              <BigEmoji>{word?.emoji ?? '❔'}</BigEmoji>
            </motion.div>
          </AnimatePresence>
        </div>
        <p className="flex items-center text-6xl font-black sm:text-7xl" aria-live="polite">
          <span className={`rounded-2xl ${word ? 'text-accent-deep' : 'mr-1 min-w-16 border-[3px] border-dashed border-ink/30 text-center text-transparent'}`}>{word?.onset ?? '?'}</span>
          <span>{family.rime}</span>
        </p>
      </div>
      <div className="mb-6 flex flex-wrap justify-center gap-3">
        {family.words.map(w => (
          <button key={w.word} type="button" data-onset={w.onset} aria-label={`Make ${w.word}`} onClick={() => make(w)}
            className={`chunky h-16 min-w-16 rounded-2xl px-4 text-4xl font-black ${word === w ? 'bg-sun' : made.includes(w.word) ? 'bg-good-soft' : 'bg-paper'}`}>{w.onset}</button>
        ))}
      </div>
      {all && <Button size="lg" variant="good" className="w-full" onClick={onNext}>Listening game ➜</Button>}
    </>
  );
}

interface GameProps { family: WordFamily; onRight: () => void; onSlip: () => void; onNext: () => void }

const quizWords = (family: WordFamily) => {
  const once = shuffle(family.words);
  return Array.from({ length: ROUNDS }, (_, i) => once[i % once.length]);
};

/** All the words look alike except the start: listen, then read to find the right one. */
function Listen({ family, onRight, onSlip, onNext }: GameProps) {
  const [queue] = useState(() => quizWords(family));
  const [round, setRound] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const target = queue[round];
  const [options, setOptions] = useState(() => shuffle(family.words));
  const ask = useCallback(() => void speakSequence([{ text: SAY.listen, pause: 150 }, { text: target.word, rate: 0.75 }]), [target]);
  useEffect(() => { ask(); }, [ask]);

  const choose = async (w: Word) => {
    if (won || wrong.includes(w.word)) return;
    if (w !== target) {
      if (!wrong.length) onSlip();
      setWrong(x => [...x, w.word]);
      sfx.wrong();
      void speakSequence([{ text: w.word, pause: 200 }, SAY.tryAgain, { text: target.word, rate: 0.75 }]);
      return;
    }
    if (!wrong.length) onRight();
    setWon(true);
    sfx.correct();
    burst();
    await speakSequence([{ text: target.word, pause: 500 }]);
  };
  const next = () => {
    if (round + 1 >= ROUNDS) { onNext(); return; }
    setWon(false);
    setWrong([]);
    setOptions(shuffle(family.words));
    setRound(round + 1);
  };

  return (
    <>
      <div className="mb-5"><MascotSays onSpeak={ask}>{SAY.listen} <span className="text-base text-ink-soft">({round + 1}/{ROUNDS})</span></MascotSays></div>
      <div className="chunky mb-5 flex h-36 items-center justify-center rounded-[2rem] bg-accent-soft text-7xl">
        {won ? <BigEmoji>{target.emoji}</BigEmoji> : <button type="button" aria-label="Hear the word" onClick={ask} className="chunky flex h-24 w-24 items-center justify-center rounded-full bg-accent text-white"><Volume2 size={48} /></button>}
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {options.map(w => (
          <button key={w.word} type="button" data-word={w.word} data-answer={w === target ? '' : undefined} disabled={wrong.includes(w.word)} onClick={() => void choose(w)}
            className={`chunky min-h-20 rounded-3xl text-4xl font-black ${won && w === target ? 'bg-good-soft' : wrong.includes(w.word) ? 'bg-oops-soft opacity-50' : 'bg-paper'}`}>
            <span className="text-accent-deep">{w.onset}</span>{family.rime}
          </button>
        ))}
      </div>
      {won && <Button size="lg" variant="good" className="w-full" onClick={next}>Next ➜</Button>}
    </>
  );
}

/** See the picture, choose the missing start of the word. */
function Build({ family, onRight, onSlip, onNext }: GameProps) {
  const [queue] = useState(() => quizWords(family));
  const [round, setRound] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const target = queue[round];
  const makeOptions = useCallback((w: Word) => {
    const decoys = ['b', 'c', 'd', 'f', 'h', 'l', 'm', 'n', 'p', 'r', 's', 't', 'w']
      .filter(l => !family.words.some(x => x.onset === l) && PHONEME_BY_GRAPHEME[l].ipa !== PHONEME_BY_GRAPHEME[w.onset]?.ipa);
    return shuffle([w.onset, ...sample(family.words.map(x => x.onset), 2, [w.onset]), ...sample(decoys, 1)]);
  }, [family]);
  const [options, setOptions] = useState(() => makeOptions(target));
  const ask = useCallback(() => void speakSequence([{ text: target.word, rate: 0.75, pause: 200 }, SAY.missing]), [target]);
  useEffect(() => { ask(); }, [ask]);

  const choose = (onset: string) => {
    if (won || wrong.includes(onset)) return;
    if (onset !== target.onset) {
      if (!wrong.length) onSlip();
      setWrong(x => [...x, onset]);
      sfx.wrong();
      void speakSequence([...onsetParts(onset), { text: SAY.tryAgain, pause: 100 }, { text: target.word, rate: 0.75 }]);
      return;
    }
    if (!wrong.length) onRight();
    setWon(true);
    sfx.correct();
    burst();
    void speakSequence([...onsetParts(onset), { text: family.rime, pause: 200 }, { text: target.word, rate: 0.75 }]);
  };
  const next = () => {
    if (round + 1 >= ROUNDS) { onNext(); return; }
    setWon(false);
    setWrong([]);
    setOptions(makeOptions(queue[round + 1]));
    setRound(round + 1);
  };

  return (
    <>
      <div className="mb-5"><MascotSays onSpeak={ask}>{SAY.missing} <span className="text-base text-ink-soft">({round + 1}/{ROUNDS})</span></MascotSays></div>
      <div className="chunky mb-5 flex flex-col items-center gap-3 rounded-[2rem] bg-accent-soft p-5">
        <BigEmoji>{target.emoji}</BigEmoji>
        <p className="flex items-center text-6xl font-black">
          <span className={`rounded-2xl ${won ? 'text-accent-deep' : 'mr-1 min-w-16 border-[3px] border-dashed border-ink/30 text-center text-transparent'}`}>{won ? target.onset : '?'}</span>{family.rime}
        </p>
      </div>
      <div className="mb-6 grid grid-cols-4 gap-3">
        {options.map(o => (
          <button key={o} type="button" data-onset={o} data-answer={o === target.onset ? '' : undefined} disabled={wrong.includes(o)} onClick={() => choose(o)}
            className={`chunky h-20 rounded-3xl text-4xl font-black ${won && o === target.onset ? 'bg-good-soft' : wrong.includes(o) ? 'bg-oops-soft opacity-50' : 'bg-paper'}`}>{o}</button>
        ))}
      </div>
      {won && <Button size="lg" variant="good" className="w-full" onClick={next}>Next ➜</Button>}
    </>
  );
}

function Read({ family, onNext }: { family: WordFamily; onNext: () => void }) {
  return (
    <>
      <div className="mb-5"><MascotSays onSpeak={() => void speakSequence([SAY.readTogether])}>{SAY.readTogether}</MascotSays></div>
      <div className="chunky mb-6 rounded-[2rem] bg-paper p-6 text-center">
        <div className="mb-4 flex flex-wrap justify-center gap-2 text-5xl" aria-hidden>{family.words.slice(0, 4).map(w => <InlinePicture key={w.word}>{w.emoji}</InlinePicture>)}</div>
        <ReadAlong text={family.sentence} highlight={family.rime} greeting={SAY.readTogether} />
      </div>
      <Button size="lg" variant="good" className="w-full" onClick={onNext}>I read it! 🎉</Button>
    </>
  );
}

/** A sentence to read: tap any word to hear it, or have it read slowly word by word, or smoothly. */
export function ReadAlong({ text, highlight, greeting }: { text: string; highlight?: string; greeting?: string }) {
  const [active, setActive] = useState(-1);
  const words = text.split(' ');
  const whole = useCallback(() => void speakSequence([...(greeting ? [greeting] : []), { text, rate: 0.8 }]), [text, greeting]);
  useEffect(() => { setActive(-1); whole(); }, [whole]);
  const slow = async () => {
    await speakSequence(words.map((w, i) => ({ text: w.replace(/[^a-z’'-]/gi, ''), rate: 0.75, pause: 180, onStart: () => setActive(i) })));
    setActive(-1);
  };
  return (
    <div className="text-center">
      <p className="mb-5 flex flex-wrap justify-center gap-x-2.5 gap-y-2 text-4xl font-black leading-tight sm:text-5xl">
        {words.map((w, i) => {
          const plain = w.replace(/[^a-z]/gi, '');
          const cut = highlight && plain.toLowerCase().endsWith(highlight) ? plain.length - highlight.length : -1;
          return (
            <button key={i} type="button" data-read-word={plain} onClick={() => { setActive(i); void speakSequence([{ text: plain, rate: 0.75 }]).then(() => setActive(a => (a === i ? -1 : a))); }}
              className={`rounded-xl px-1 ${active === i ? 'bg-sun' : ''}`}>
              {cut >= 0 ? <>{w.slice(0, cut)}<span className="text-accent-deep">{w.slice(cut, plain.length)}</span>{w.slice(plain.length)}</> : w}
            </button>
          );
        })}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="sun" className="whitespace-nowrap !px-2" onClick={() => void slow()}>🐢 Slowly</Button>
        <Button variant="good" className="whitespace-nowrap !px-2" onClick={whole}>🐇 Read it</Button>
      </div>
    </div>
  );
}
