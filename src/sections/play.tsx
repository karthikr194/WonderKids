import { LAB_PHASES, SinkFloat, MagnetLab, CircuitLab, StatesOfMatter, PlantLab } from '../components/labs/labs';
import { WordSearch, BubbleMath, GuessWord, SentenceBuilder, TamilMatch } from '../components/games/games';
import type { ModeDef } from '../types';

export const sciLabModes: ModeDef[] = [
  { id: 'float', title: 'Sink or Float', emoji: '🛁', desc: 'Predict, then drop things in the water', ages: [3, 9], phases: LAB_PHASES, render: p => <SinkFloat {...p} /> },
  { id: 'magnets', title: 'Magnet Lab', emoji: '🧲', desc: 'Which things does a magnet pull?', ages: [4, 10], phases: LAB_PHASES, render: p => <MagnetLab {...p} /> },
  { id: 'matter', title: 'Ice, Water, Steam', emoji: '🌡️', desc: 'Heat and cool water – watch the particles move', ages: [5, 12], phases: 0, render: p => <StatesOfMatter {...p} /> },
  { id: 'plants', title: 'Plant Lab', emoji: '🌱', desc: 'Pick water and sunlight and grow a plant', ages: [4, 10], phases: 0, render: p => <PlantLab {...p} /> },
  { id: 'circuits', title: 'Circuit Lab', emoji: '💡', desc: 'Conductors and insulators: will the bulb light?', ages: [6, 12], phases: LAB_PHASES, render: p => <CircuitLab {...p} /> },
];

export const gameModes: ModeDef[] = [
  { id: 'bubbles', title: 'Bubble Math Pop', emoji: '🫧', desc: 'Pop the bubbles that make the number', ages: [5, 12], render: p => <BubbleMath {...p} /> },
  { id: 'guess', title: 'Guess the Word', emoji: '🔤', desc: 'Picture clue, guess the letters', ages: [5, 12], render: p => <GuessWord {...p} /> },
  { id: 'wordsearch', title: 'Word Search', emoji: '🔎', desc: 'Find the hidden words', ages: [6, 12], render: p => <WordSearch {...p} /> },
  { id: 'sentences', title: 'Sentence Builder', emoji: '🧩', desc: 'Put the words in the right order', ages: [5, 12], phases: 9, render: p => <SentenceBuilder {...p} /> },
  { id: 'tamil', title: 'Tamil Match', emoji: '🪷', desc: 'Hear a Tamil word and match its picture', ages: [4, 12], render: p => <TamilMatch {...p} /> },
];
