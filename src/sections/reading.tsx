import { Quiz, type QuizQuestion } from '../components/engines/Quiz';
import { Explorer } from '../components/engines/Explorer';
import { SpeakPractice, type SpeakItem } from '../components/engines/SpeakPractice';
import { BigEmoji } from '../components/ui/Visuals';
import { SpeakButton } from '../components/ui/SpeakButton';
import { speak, speakSequence } from '../lib/speech';
import { pick, shuffle, sample } from '../lib/random';
import { at, groups, windowed } from '../lib/phases';
import { ALL_SIGHT_WORDS, CLOZE_LADDER } from '../data/reading';
import { wordLadder } from '../data/phonics';
import type { Level, ModeDef, ModeProps } from '../types';

const SIGHT_SETS = groups(ALL_SIGHT_WORDS, 6);

// ---------- flashcards ----------

function SightWordCards({ phase, onResult }: Pick<ModeProps, 'phase' | 'onResult'>) {
  return (
      <Explorer
        items={at(SIGHT_SETS, phase)}
        itemKey={w => w}
        gridClass="grid-cols-3 sm:grid-cols-5"
        renderTile={w => <span className="text-xl sm:text-2xl">{w}</span>}
        onOpen={w => { onResult(true); void speak(w); }}
        renderCard={w => (
          <div>
            <div className={`mb-2 text-7xl font-black sm:text-8xl text-accent-deep`}>{w}</div>
            <div className="mb-4 text-3xl font-bold tracking-[0.4em] text-ink-soft">{w.split('').join(' ')}</div>
            <div className="flex flex-wrap justify-center gap-2">
              <SpeakButton label="Say it" onClick={() => void speak(w)} />
              <SpeakButton
                label="Spell it"
                onClick={() => void speakSequence(w.split('').map(l => ({ text: l.toUpperCase(), rate: 0.7, pause: 150 })))}
              />
            </div>
          </div>
        )}
      />
  );
}

// ---------- quizzes ----------

function lookAlikes(word: string, pool: string[], n: number): string[] {
  const similar = pool.filter(w => w !== word && (w[0] === word[0] || w.length === word.length));
  const rest = pool.filter(w => w !== word && !similar.includes(w));
  return [...shuffle(similar), ...shuffle(rest)].slice(0, n);
}

function makeFindWord(level: Level, phase: number): QuizQuestion {
  const word = pick(windowed(ALL_SIGHT_WORDS, phase, 15, 10));
  const pool = windowed(ALL_SIGHT_WORDS, phase, 15, 28);
  const options = shuffle([word, ...lookAlikes(word, pool, level === 1 ? 2 : 3)]);
  return {
    key: word,
    prompt: 'Tap the word you hear!',
    audio: () => speak(word),
    visual: <span className="text-7xl" aria-hidden>👂</span>,
    options: options.map(w => ({ id: w, label: w })),
    correctId: word,
    optionStyle: 'chip',
    explain: `${word}: ${word.split('').join(' - ')}.`,
  };
}

function makeSentence(level: Level, phase: number): QuizQuestion {
  const c = pick(windowed(CLOZE_LADDER, phase, 15, 9));
  const full = `${c.before} ${c.answer} ${c.after}`.replace(/\s+([.,!?])/g, '$1');
  return {
    key: full,
    prompt: `${c.before} ___ ${c.after}`.replace(/\s+([.,!?])/g, '$1'),
    audio: () => speakSequence([`${c.before} ... ${c.after}`.replace(/\s+([.,!?])/g, '$1'), 'Which word fits?']),
    visual: <BigEmoji>{c.emoji}</BigEmoji>,
    options: shuffle([c.answer, ...sample(c.wrong, level === 1 ? 2 : 3)]).map(w => ({ id: w, label: w })),
    correctId: c.answer,
    optionStyle: 'chip',
    explain: full,
  };
}

const PICTURE_WORDS = wordLadder();

function makePictureWord(level: Level, phase: number): QuizQuestion {
  const w = pick(windowed(PICTURE_WORDS, phase, 15, 10));
  const pool = windowed(PICTURE_WORDS, phase, 15, 24);
  const others = shuffle(pool.filter(o => o.word !== w.word))
    .sort((a, b) => Number(b.word[0] === w.word[0]) - Number(a.word[0] === w.word[0]))
    .slice(0, level === 1 ? 2 : 3);
  return {
    key: w.word,
    prompt: 'Which word matches the picture?',
    audio: () => speak('Which word matches the picture?'),
    visual: <BigEmoji>{w.emoji}</BigEmoji>,
    options: shuffle([w, ...others]).map(o => ({ id: o.word, label: o.word })),
    correctId: w.word,
    optionStyle: 'chip',
    explain: `${w.word}. ${w.units.join(' - ')}.`,
  };
}

function makeReadAloud(level: Level, phase: number): SpeakItem {
  if (level === 3 || (level === 2 && Math.random() < 0.4)) {
    const c = pick(windowed(CLOZE_LADDER, phase, 15, 9));
    const sentence = `${c.before} ${c.answer} ${c.after}`.replace(/\s+([.,!?])/g, '$1');
    return {
      key: sentence,
      target: { text: sentence, kind: 'sentence' },
      prompt: 'Read the whole sentence out loud!',
      visual: <BigEmoji>{c.emoji}</BigEmoji>,
      model: () => speak(sentence, { rate: 0.8 }),
    };
  }
  const word = pick(windowed(ALL_SIGHT_WORDS, phase, 10, 12));
  return {
    key: word,
    target: { text: word, kind: 'word' },
    prompt: 'Read this word out loud!',
    model: () => speak(word, { rate: 0.8 }),
  };
}

export const readingModes: ModeDef[] = [
  {
    id: 'cards', title: 'Sight Words', emoji: '👀', desc: 'Words you see everywhere',
    phases: SIGHT_SETS.length, openPhases: true, phaseLabel: p => SIGHT_SETS[p - 1].slice(0, 3).join(', '),
    render: p => <SightWordCards phase={p.phase} onResult={p.onResult} />,
  },
  {
    id: 'read-aloud', title: 'Read Aloud', emoji: '🎤', desc: 'Read words and sentences – Ollie listens',
    render: p => <SpeakPractice makeItem={makeReadAloud} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'find', title: 'Find the Word', emoji: '🎧', desc: 'Listen, then tap the word',
    render: p => <Quiz makeQuestion={makeFindWord} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'sentence', title: 'Fill the Gap', emoji: '📖', desc: 'Finish the sentence',
    render: p => <Quiz makeQuestion={makeSentence} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'picture', title: 'Picture Words', emoji: '🖼️', desc: 'Match the word to the picture',
    render: p => <Quiz makeQuestion={makePictureWord} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
];

