import { Quiz, type QuizQuestion } from '../components/engines/Quiz';
import { WordBuilder, type BuildItem } from '../components/engines/WordBuilder';
import { Explorer } from '../components/engines/Explorer';
import { BlendIt } from '../components/engines/BlendIt';
import { SpeakPractice, type SpeakItem } from '../components/engines/SpeakPractice';
import { BigEmoji, InlinePicture, OptionEmoji, OptionText } from '../components/ui/Visuals';
import { SpeakButton } from '../components/ui/SpeakButton';
import { FamilyLesson } from '../components/phonics/FamilyLesson';
import { LittleBook } from '../components/phonics/LittleBook';
import { SoundHunt } from '../components/phonics/SoundHunt';
import { SoundTiles } from '../components/phonics/SoundTiles';
import { playPhoneme, playPhonemes, speak, speakLetterName, speakSequence, type Part } from '../lib/speech';
import { pick, shuffle } from '../lib/random';
import { at, groups, stepInLevel, windowed } from '../lib/phases';
import {
  CVC_WORDS, DIGRAPHS, LETTER_SOUNDS, PHONEME_BY_GRAPHEME, TEACHING_ORDER, TEAM_WORDS, unitPart, wordLadder, type Phoneme,
} from '../data/phonics';
import { SAY } from '../data/phonicsSpeech';
import { LITTLE_BOOKS, WORD_FAMILIES } from '../data/wordFamilies';
import { countRound, magicRound, rhymeRound, sillyRound, swapRound, vowelRound } from '../lib/phonicsGames';
import type { Level, ModeDef, ModeProps } from '../types';

// ---------- explorers ----------

function SoundExplorer({ items, isLetters, onResult }: Pick<ModeProps, 'onResult'> & {
  items: Phoneme[]; isLetters: boolean;
}) {
  return (
    <Explorer
      items={items}
      itemKey={p => p.id}
      gridClass={isLetters ? 'grid-cols-5 sm:grid-cols-7' : 'grid-cols-4 sm:grid-cols-6'}
      renderTile={p => p.display}
      onOpen={p => { onResult(true); void playPhoneme(p.id, p.say); }}
      renderCard={p => (
        <div>
          <div className={`text-8xl font-black sm:text-9xl text-accent-deep`}>{p.display}</div>
          <div className="mb-3 text-xl font-bold text-ink-soft">sound {p.ipa}</div>
          <div className="mb-4 flex flex-wrap justify-center gap-2">
            <SpeakButton label="Hear the sound" onClick={() => void playPhoneme(p.id, p.say)} />
            {isLetters && (
              <button
                type="button"
                onClick={() => void speakLetterName(p.grapheme)}
                className="rounded-full bg-paper px-5 py-3 text-lg font-bold text-ink-soft chunky-sm"
              >
                Letter name
              </button>
            )}
          </div>
          <p className="mb-4 rounded-2xl bg-amber-50 p-3 text-lg font-semibold text-amber-800">👄 {p.tip}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {p.words.map(w => (
              <button
                key={w.word}
                type="button"
                onClick={() => void playPhonemes([{ id: p.id, say: p.say, pause: 250 }], { text: w.word, rate: 0.8 })}
                className="flex items-center gap-2 rounded-2xl bg-cream px-4 py-2 text-2xl font-black text-ink chunky-sm"
              >
                <OptionEmoji>{w.emoji}</OptionEmoji>
                <span>
                  {w.word.startsWith(p.grapheme)
                    ? <><span className="text-accent-deep">{p.grapheme}</span>{w.word.slice(p.grapheme.length)}</>
                    : <>{w.word.split(p.grapheme).map((part, i, arr) => (
                        <span key={i}>{part}{i < arr.length - 1 && <span className="text-accent-deep">{p.grapheme}</span>}</span>
                      ))}</>}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    />
  );
}

// ---------- quizzes ----------

/** c and k (and similar) make the same sound – never offer both. */
const sameSound = (a: Phoneme, b: Phoneme) => a.ipa === b.ipa;

/** The sound itself, for a spoken sequence. */
const soundOf = (p: Phoneme, pause = 150): Part => ({ text: p.say, sound: p.id, pause });

const letterOption = (p: Phoneme) => ({
  id: p.id, visual: <OptionText>{p.display}</OptionText>, speak: soundOf(p),
});

function soundOptions(correct: Phoneme, pool: Phoneme[], n: number) {
  const distractors = shuffle(pool.filter(p => p.id !== correct.id && !sameSound(p, correct))).slice(0, n - 1);
  return shuffle([correct, ...distractors]);
}

const LETTER_SETS = [...groups(TEACHING_ORDER, 4), LETTER_SOUNDS];
const TEAM_SETS = [...groups(DIGRAPHS, 3), DIGRAPHS];
const setLabel = (sets: Phoneme[][], all: string) => (p: number) =>
  (p === sets.length ? all : sets[p - 1].map(x => x.grapheme).join(' '));

/** Each part (easy, medium, tricky) walks through the letters in teaching order. */
function makeSoundMatch(level: Level, phase: number): QuizQuestion {
  const step = stepInLevel(phase);
  const letters = windowed(TEACHING_ORDER, step, 5, 9);
  const kind = level === 1 ? 'hear' : level === 2 ? (step < 4 ? 'begins' : pick(['begins', 'pictureFor'])) : pick(['ends', 'pictureFor', 'begins']);

  if (kind === 'hear') {
    const target = pick(letters);
    return {
      key: `hear-${target.id}`,
      prompt: 'Which letter makes this sound?',
      audio: () => playPhoneme(target.id, target.say),
      visual: <span className="text-7xl" aria-hidden>👂</span>,
      options: soundOptions(target, LETTER_SOUNDS, 3).map(letterOption),
      correctId: target.id,
      optionStyle: 'big',
      explain: `${target.display} makes this sound, like in ${target.words[0].word}.`,
      explainAudio: [soundOf(target), target.words[0].word],
    };
  }

  if (kind === 'begins') {
    const target = pick(letters.filter(p => p.id !== 'x'));
    const w = pick(target.words);
    return {
      key: `begins-${w.word}`,
      prompt: 'Which letter does it start with?',
      audio: () => speakSequence([{ text: w.word, rate: 0.7, pause: 200 }, SAY.first]),
      visual: <BigEmoji>{w.emoji}</BigEmoji>,
      options: soundOptions(target, LETTER_SOUNDS.filter(p => p.id !== 'x'), level === 2 ? 3 : 4).map(letterOption),
      correctId: target.id,
      optionStyle: 'big',
      explain: `${w.word} starts with ${target.grapheme}.`,
      explainAudio: [soundOf(target), w.word],
    };
  }

  if (kind === 'ends') {
    const w = pick(windowed(CVC_WORDS, step, 5, 16));
    const last = w.units[w.units.length - 1];
    const target = LETTER_SOUNDS.find(p => p.id === last)!;
    return {
      key: `ends-${w.word}`,
      prompt: 'Which letter does it end with?',
      audio: () => speakSequence([{ text: w.word, rate: 0.7, pause: 200 }, SAY.last]),
      visual: <BigEmoji>{w.emoji}</BigEmoji>,
      options: soundOptions(target, LETTER_SOUNDS, 4).map(letterOption),
      correctId: target.id,
      optionStyle: 'big',
      explain: `${w.word} ends with ${target.grapheme}.`,
      explainAudio: [w.word, soundOf(target)],
    };
  }

  // pictureFor: hear a sound, pick the picture that starts with it
  const target = pick(letters.filter(p => p.id !== 'x'));
  const right = pick(target.words);
  const others = shuffle(
    LETTER_SOUNDS.filter(p => p.id !== target.id && p.id !== 'x' && !sameSound(p, target)),
  ).slice(0, 2).map(p => pick(p.words));
  return {
    key: `pic-${right.word}`,
    prompt: 'Which picture starts with this sound?',
    audio: () => playPhoneme(target.id, target.say),
    visual: <span className="text-6xl font-black text-ink-soft">{target.display}</span>,
    options: shuffle([right, ...others]).map(w => ({ id: w.word, visual: <OptionEmoji>{w.emoji}</OptionEmoji>, speak: w.word })),
    correctId: right.word,
    optionStyle: 'big',
    explain: `${right.word} starts with ${target.grapheme}.`,
    explainAudio: [soundOf(target), right.word],
  };
}

const TEAM_PUZZLES = TEAM_WORDS.filter(t => t.units.some(u => u.length > 1));

function makeTeamQuiz(level: Level, phase: number): QuizQuestion {
  if (level === 1 || Math.random() < (level === 2 ? 0.5 : 0.2)) {
    const target = pick(windowed(DIGRAPHS, stepInLevel(phase), 5, 8));
    return {
      key: `team-hear-${target.id}`,
      prompt: 'Which letters make this sound?',
      audio: () => playPhoneme(target.id, target.say),
      visual: <span className="text-7xl" aria-hidden>👂</span>,
      options: soundOptions(target, DIGRAPHS, level === 3 ? 4 : 3).map(p => ({
        id: p.id, visual: <OptionText>{p.display}</OptionText>, speak: soundOf(p),
      })),
      correctId: target.id,
      optionStyle: 'big',
      explain: `${target.display} makes this sound, like in ${target.words[0].word}.`,
      explainAudio: [soundOf(target), target.words[0].word],
    };
  }
  const w = pick(windowed(TEAM_PUZZLES, phase - 5, 10, 10));
  const teamUnit = w.units.find(u => u.length > 1)!;
  const target = DIGRAPHS.find(d => d.id === teamUnit)!;
  return {
    key: `team-word-${w.word}`,
    prompt: 'Which letters team up in this word?',
    audio: () => speak(w.word),
    visual: (
      <div className="flex flex-col items-center gap-1">
        <BigEmoji>{w.emoji}</BigEmoji>
        <span className="text-4xl font-black text-ink">{w.word}</span>
      </div>
    ),
    options: soundOptions(target, DIGRAPHS, level === 3 ? 4 : 3).map(p => ({ id: p.id, visual: <OptionText>{p.display}</OptionText>, speak: soundOf(p) })),
    correctId: target.id,
    optionStyle: 'big',
    explain: `In ${w.word}, ${target.display} work together to make one sound.`,
    explainAudio: [soundOf(target), w.word],
  };
}

// ---------- word building ----------

const WORDS = wordLadder();

function makeBuildItem(_level: Level, phase: number): BuildItem {
  const w = pick(windowed(WORDS, phase, 15, 8));
  return {
    key: w.word,
    units: w.units,
    emoji: w.emoji,
    say: w.word,
    prompt: 'Build the word! Tap the sounds in order.',
    sounds: true,
  };
}

function makeSayWord(level: Level, phase: number): SpeakItem {
  // Level 1: first words for each letter sound; then three-letter words; then letter-team words.
  const w = pick(level === 1
    ? windowed(TEACHING_ORDER.filter(p => p.id !== 'x'), phase, 5, 8).map(p => p.words[0])
    : windowed(WORDS, phase - 5, 10, 9));
  return {
    key: w.word,
    target: { text: w.word, kind: 'word' },
    prompt: level === 1 ? 'What is this? Say it out loud!' : 'Read this word out loud!',
    visual: <BigEmoji>{w.emoji}</BigEmoji>,
    showText: level > 1,
    model: () => speakSequence([{ text: w.word, rate: 0.75 }]),
  };
}

// ---------- games with words ----------

const QUIZ_WORD = (w: { word: string; emoji: string }) => ({
  id: w.word, visual: <OptionEmoji>{w.emoji}</OptionEmoji>, label: w.word, speak: w.word,
});
const sounds = (units: string[], pause = 150): Part[] => units.map(u => ({ text: unitPart(u).say, sound: unitPart(u).id, pause }));
const slowly = (word: string, pause = 0): Part => ({ text: word, rate: 0.75, pause });

function makeRhyme(_level: Level, phase: number): QuizQuestion {
  const { target, odd, answer, options, ending } = rhymeRound(phase);
  const mate = options.find(o => o.word !== answer)!.word;
  return {
    key: `${target.word}-${answer}`,
    prompt: `${odd ? SAY.noRhyme : SAY.rhymes} ${target.word}?`,
    // Rhymes are for the ears, so all the choices are read out too.
    audio: () => speakSequence([odd ? SAY.noRhyme : SAY.rhymes, slowly(target.word, 350), ...options.map(o => slowly(o.word, 250))]),
    visual: <div className="flex flex-col items-center"><BigEmoji>{target.emoji}</BigEmoji>{phase > 5 && <span className="text-4xl font-black">{target.word}</span>}</div>,
    options: options.map(QUIZ_WORD),
    correctId: answer,
    optionStyle: 'card',
    explain: odd ? `${target.word} and ${mate} end in ${ending}, but ${answer} does not.` : `${target.word} and ${answer} both end in ${ending}!`,
    explainAudio: odd ? [target.word, mate, slowly(ending)] : [target.word, answer, slowly(ending)],
  };
}

function makeSwap(_level: Level, phase: number): QuizQuestion {
  const { from, to, at: place, options } = swapRound(phase);
  return {
    key: `${from.word}-${to.word}`,
    prompt: `Swap ${from.units[place]} for ${to.units[place]}. What word is it now?`,
    audio: () => speakSequence([slowly(from.word, 250), SAY.swap, ...sounds([to.units[place]])]),
    visual: (
      <div className="flex items-end gap-2 text-6xl font-black sm:text-7xl">
        {from.units.map((u, i) => (i === place
          ? <span key={i} className="flex flex-col items-center text-accent-deep">
              <span className="chunky-sm rounded-2xl bg-sun px-3 text-ink">{to.units[i]}</span><span className="text-3xl leading-none" aria-hidden>⬇️</span>
              <span className="line-through decoration-oops decoration-4 opacity-50">{u}</span>
            </span>
          : <span key={i}>{u}</span>))}
      </div>
    ),
    options: options.map(QUIZ_WORD),
    correctId: to.word,
    optionStyle: 'card',
    explain: `${from.word} becomes ${to.word}!`,
    explainAudio: [...sounds(to.units, 60), slowly(to.word)],
  };
}

const COUNT_WORDS = ['one', 'two', 'three', 'four', 'five', 'six'];
function makeCount(_level: Level, phase: number): QuizQuestion {
  const { word, count } = countRound(phase);
  return {
    key: word.word,
    prompt: `${SAY.count} ${word.word}?`,
    audio: () => speakSequence([SAY.count, slowly(word.word)]),
    visual: (
      <div className="flex flex-col items-center gap-2">
        <BigEmoji>{word.emoji}</BigEmoji>
        <span className="text-5xl font-black">{word.word}</span>
        {phase <= 5 && <SpeakButton label="Hear it slowly" onClick={() => void speakSequence(sounds(word.units, 350))} />}
      </div>
    ),
    options: [2, 3, 4, 5].map(n => ({ id: String(n), visual: <OptionText>{n}</OptionText>, speak: COUNT_WORDS[n - 1] })),
    correctId: String(count),
    optionStyle: 'big',
    explain: word.units.join(' · '),
    explainAudio: [...sounds(word.units, 250), slowly(word.word)],
  };
}

function makeVowel(_level: Level, phase: number): QuizQuestion {
  const { word, answer, vowels } = vowelRound(phase);
  return {
    key: word.word,
    prompt: 'Which sound is in the middle?',
    audio: () => speakSequence([SAY.middle, slowly(word.word, 250), slowly(word.word)]),
    visual: (
      <div className="flex flex-col items-center gap-1">
        <BigEmoji>{word.emoji}</BigEmoji>
        <span className="text-5xl font-black">{word.units.map((u, i) => <span key={i} className={u === answer ? 'text-accent-deep' : ''}>{u === answer ? '_' : u}</span>)}</span>
      </div>
    ),
    options: vowels.map(v => letterOption(PHONEME_BY_GRAPHEME[v])),
    correctId: answer,
    optionStyle: 'big',
    explain: `${word.word} has ${answer} in the middle.`,
    explainAudio: [...sounds(word.units, 60), slowly(word.word)],
  };
}

function makeMagic(_level: Level, phase: number): QuizQuestion {
  const { pair, ask } = magicRound(phase);
  const wand = <span className="text-6xl font-black">{pair.short}<span className="text-accent-deep">+e</span> <span aria-hidden>🪄</span></span>;
  const spelled = [pair.short, pair.long].map(w => ({ id: w, visual: <OptionText>{w}</OptionText>, speak: w }));
  const base = {
    options: phase % 2 ? spelled : [...spelled].reverse(), correctId: pair.long, optionStyle: 'card' as const,
    explain: `Magic e makes ${pair.vowel} say its name: ${pair.short}, ${pair.long}!`,
    explainAudio: [slowly(pair.short, 200), slowly(pair.long)],
  };
  if (ask === 'add') {
    return { ...base, key: `add-${pair.long}`, prompt: `${SAY.magic} What does ${pair.short} turn into?`,
      audio: () => speakSequence([slowly(pair.short, 200), SAY.magic]), visual: wand };
  }
  if (ask === 'picture') {
    return { ...base, key: `pic-${pair.long}`, prompt: 'Which word goes with the picture?', audio: () => speakSequence([SAY.whichWord, slowly(pair.long)]), visual: <BigEmoji>{pair.emoji}</BigEmoji> };
  }
  const target = Math.random() < 0.5 ? pair.short : pair.long;
  return { ...base, key: `hear-${target}`, prompt: 'Which word do you hear?', correctId: target,
    audio: () => speakSequence([SAY.whichWord, slowly(target)]), visual: <span className="text-7xl" aria-hidden>👂</span> };
}

function makeSilly(_level: Level, phase: number): QuizQuestion {
  const { units, word, silly } = sillyRound(phase);
  return {
    key: word,
    prompt: SAY.silly,
    audio: () => speakSequence([SAY.silly]), // the child reads it: tapping the letters gives the sounds
    visual: <SoundTiles units={units} />,
    options: [
      { id: 'real', label: 'Real word', visual: <OptionEmoji>📖</OptionEmoji>, speak: SAY.sillyWord },
      { id: 'silly', label: 'Silly word', visual: <OptionEmoji>👽</OptionEmoji>, speak: SAY.realWord },
    ],
    correctId: silly ? 'silly' : 'real',
    optionStyle: 'card',
    explain: silly ? `“${word}” is a silly alien word!` : `“${word}” is a real word!`,
    explainAudio: [...sounds(units, 60), slowly(word, 200), silly ? SAY.sillyWord : SAY.realWord],
  };
}

const quiz = (makeQuestion: (level: Level, phase: number) => QuizQuestion) =>
  (p: ModeProps) => <Quiz makeQuestion={makeQuestion} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />;
const LETTERS = '🔤 Letter sounds', FAMILIES = '🏠 Word families', TEAMS = '🤝 Letter teams', READING = '📖 Read it yourself';

export const phonicsModes: ModeDef[] = [
  {
    id: 'letter-sounds', group: LETTERS, title: 'Letter Sounds', emoji: '🔤', desc: 'Hear the real sound each letter makes',
    phases: LETTER_SETS.length, openPhases: true, phaseLabel: setLabel(LETTER_SETS, 'A to Z'),
    render: p => <SoundExplorer items={at(LETTER_SETS, p.phase)} isLetters onResult={p.onResult} />,
  },
  {
    id: 'sound-match', group: LETTERS, title: 'Sound Match', emoji: '👂', desc: 'Listen and find the letter', render: quiz(makeSoundMatch),
  },
  {
    id: 'hunt', group: LETTERS, title: 'Sound Hunt', emoji: '🔎', desc: 'Catch the pictures that have the sound',
    render: p => <SoundHunt phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'middle', group: LETTERS, title: 'Middle Sounds', emoji: '🥪', desc: 'a, e, i, o or u: what is in the middle?', render: quiz(makeVowel),
  },
  {
    id: 'families', group: FAMILIES, title: 'Word Families', emoji: '🏠', desc: 'at, an, it… learn one ending, read many words',
    phases: WORD_FAMILIES.length, openPhases: true, phaseLabel: p => `-${WORD_FAMILIES[p - 1].rime} ${WORD_FAMILIES[p - 1].words[0].word}`,
    phaseArt: p => <span className="flex justify-center text-5xl leading-none"><InlinePicture>{WORD_FAMILIES[p - 1].words[0].emoji}</InlinePicture></span>,
    render: p => <FamilyLesson key={p.phase} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'rhyme', group: FAMILIES, title: 'Rhyme Time', emoji: '🎶', desc: 'cat, hat, bat: which words rhyme?', render: quiz(makeRhyme),
  },
  {
    id: 'swap', group: FAMILIES, title: 'Sound Swap', emoji: '🔀', desc: 'Change one sound, make a new word', render: quiz(makeSwap),
  },
  {
    id: 'blend', group: FAMILIES, title: 'Blend It!', emoji: '🧩', desc: 'Sound out c-a-t and blend it',
    render: p => <BlendIt words={windowed(CVC_WORDS, p.phase, 15, 6)} onResult={p.onResult} />,
  },
  {
    id: 'build', group: FAMILIES, title: 'Build Words', emoji: '🔡', desc: 'Spell words from their sounds',
    render: p => <WordBuilder makeItem={makeBuildItem} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'count', group: FAMILIES, title: 'Count the Sounds', emoji: '🖐️', desc: 'How many sounds are in ship?', render: quiz(makeCount),
  },
  {
    id: 'teams', group: TEAMS, title: 'Letter Teams', emoji: '🤝', desc: 'sh, ch, th, ee, oo, ai, igh, oi and more',
    phases: TEAM_SETS.length, openPhases: true, phaseLabel: setLabel(TEAM_SETS, 'All teams'),
    render: p => <SoundExplorer items={at(TEAM_SETS, p.phase)} isLetters={false} onResult={p.onResult} />,
  },
  {
    id: 'team-words', group: TEAMS, title: 'Team Words', emoji: '🐑', desc: 'Blend words like ship, rain, moon',
    render: p => <BlendIt words={windowed(TEAM_WORDS, p.phase, 15, 6)} onResult={p.onResult} />,
  },
  {
    id: 'team-quiz', group: TEAMS, title: 'Team Quiz', emoji: '🎯', desc: 'Which letters make the sound?', render: quiz(makeTeamQuiz),
  },
  {
    id: 'magic', group: TEAMS, title: 'Magic e', emoji: '🪄', desc: 'cap turns into cape, kit into kite', render: quiz(makeMagic),
  },
  {
    id: 'books', group: READING, title: 'Little Books', emoji: '📖', desc: 'Short stories to read all by yourself',
    phases: LITTLE_BOOKS.length, openPhases: true, phaseLabel: p => LITTLE_BOOKS[p - 1].title,
    phaseArt: p => <span className="flex justify-center text-5xl leading-none"><InlinePicture>{LITTLE_BOOKS[p - 1].emoji}</InlinePicture></span>,
    render: p => <LittleBook key={p.phase} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
  {
    id: 'silly', group: READING, title: 'Real or Silly?', emoji: '👽', desc: 'Read alien words like zog and vop', render: quiz(makeSilly),
  },
  {
    id: 'say', group: READING, title: 'Say It!', emoji: '🎤', desc: 'Say the word – Ollie listens and checks',
    render: p => <SpeakPractice makeItem={makeSayWord} level={p.level} phase={p.phase} onResult={p.onResult} onExit={p.onExit} />,
  },
];
