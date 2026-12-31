/**
 * Grown-up guided lessons (ported from PR #1, "Add guided English and phonics learning sections").
 * Each lesson runs Learn -> Together -> Your turn.
 */
export type GuidedSubject = 'english' | 'phonics';
export interface GuidedLesson {
  id: string;
  title: string;
  visual: string;
  focus: string;
  teach: string;
  together: string;
  example: string;
  question: string;
  options: string[];
  answer: string;
  hint: string;
  blend?: string[];
}

const sounds: GuidedLesson[] = [
  { id: 'sound-s', title: 'Meet s', visual: '☀️', focus: 's', teach: 'This letter can make the sound /s/. Keep your teeth close and let air hiss gently, like a snake. Keep your voice off.', together: 'With a grown-up, stretch /s/ together. Keep it smooth; do not add “uh”. Say sun. Listen for /s/ at the start.', example: 'sun', question: 'Which word starts with /s/?', options: ['pin', 'sun', 'tap'], answer: 'sun', hint: 'Stretch the first sound in sun, like a snake hissing.' },
  { id: 'sound-a', title: 'Meet a', visual: '🐜', focus: 'a', teach: 'In ant, a makes the short vowel sound /a/. Open your mouth and keep your tongue low. This is a sound, not the letter name.', together: 'Say ant with a grown-up. Listen to its first sound. Say that short sound together, then say ant again.', example: 'ant', question: 'Which word starts with the short /a/ sound?', options: ['sun', 'ant', 'net'], answer: 'ant', hint: 'Listen to the first sound in ant. It is the short vowel we just practised.' },
  { id: 'sound-t', title: 'Meet t', visual: '🚰', focus: 't', teach: 'This letter can make /t/. Touch your tongue just behind your top teeth, then release a tiny puff of air. Keep it short.', together: 'With a grown-up, make a quick /t/. Do not add “uh”. Say tap and listen to the first sound.', example: 'tap', question: 'Which word starts with /t/?', options: ['ant', 'pin', 'tap'], answer: 'tap', hint: 'Say tap slowly. Notice the quick puff at the start.' },
  { id: 'sound-p', title: 'Meet p', visual: '📌', focus: 'p', teach: 'This letter can make /p/. Close your lips, then pop them open with a little puff. Keep your voice off and the sound short.', together: 'Make a quick /p/ with a grown-up. Do not add “uh”. Say pin. Feel your lips pop at the start.', example: 'pin', question: 'Which word starts with /p/?', options: ['pin', 'sit', 'ant'], answer: 'pin', hint: 'Your lips pop open at the start of pin.' },
  { id: 'sound-i', title: 'Meet i', visual: '🖋️', focus: 'i', teach: 'In ink, i makes the short vowel sound /i/. Relax your lips and open your mouth a little. Listen to a grown-up say ink.', together: 'Say ink together. Listen to the first sound. Repeat that short sound, then say ink again.', example: 'ink', question: 'Which word starts with the short /i/ sound?', options: ['tap', 'sun', 'ink'], answer: 'ink', hint: 'Listen to the beginning of ink. Keep this vowel short.' },
  { id: 'sound-n', title: 'Meet n', visual: '🥅', focus: 'n', teach: 'This letter can make /n/. Put your tongue behind your top teeth and let your voice hum through your nose.', together: 'With a grown-up, stretch /n/. Do not add “uh”. Say net and listen to its first sound.', example: 'net', question: 'Which word starts with /n/?', options: ['net', 'ant', 'pin'], answer: 'net', hint: 'Feel the humming sound at the start of net.' },
];
/** The next sounds after the first six: letter, picture, word, how to make it, choices. */
const MORE_SOUNDS: [string, string, string, string, string[]][] = [
  ['m', '🗺️', 'map', 'Press your lips together and hum. You can keep this sound going.', ['map', 'dog', 'sun']],
  ['d', '🐶', 'dog', 'Tap your tongue behind your top teeth with your voice on. Keep it short.', ['pin', 'dog', 'hat']],
  ['g', '🐐', 'goat', 'Lift the back of your tongue, then let it go with your voice on.', ['goat', 'map', 'sun']],
  ['o', '🐙', 'octopus', 'Open your mouth in a round shape and make a short sound.', ['apple', 'octopus', 'egg']],
  ['c', '🐱', 'cat', 'Lift the back of your tongue and let out a quick click of air. Keep your voice off.', ['cat', 'dog', 'map']],
  ['e', '🥚', 'egg', 'Smile a little and open your mouth a bit. This vowel is short.', ['octopus', 'ink', 'egg']],
  ['u', '☂️', 'umbrella', 'Relax your mouth and make a short sound.', ['umbrella', 'ant', 'egg']],
  ['r', '🐰', 'rabbit', 'Pull your tongue back a little and use your voice, like a small growl.', ['goat', 'rabbit', 'cat']],
  ['h', '🎩', 'hat', 'Breathe out gently, as if you are making a window misty.', ['dog', 'map', 'hat']],
  ['b', '🚌', 'bus', 'Press your lips together, then pop them open with your voice on.', ['bus', 'hat', 'cat']],
  ['f', '🐟', 'fish', 'Rest your top teeth on your bottom lip and blow softly.', ['bus', 'fish', 'goat']],
  ['l', '🦁', 'lion', 'Touch your tongue behind your top teeth and let your voice sing.', ['lion', 'fish', 'hat']],
];
const moreSounds: GuidedLesson[] = MORE_SOUNDS.map(([letter, visual, word, how, options]) => ({
  id: `sound-${letter}`, title: `Meet ${letter}`, visual, focus: letter,
  teach: `Listen to the first sound in ${word}. ${how}`,
  together: `Tap “Hear the sound” and make it together with a grown-up. Say the sound, not the letter name. Then say ${word} and listen to how it starts.`,
  example: word, question: `Which word starts with the letter ${letter}?`,
  options, answer: word, hint: `Say ${word} slowly and listen to the very first sound.`,
}));

const blend = (word: string, visual: string, options: string[]): GuidedLesson => ({
  id: `blend-${word}`, title: `Blend ${word}`, visual, focus: word,
  teach: 'We can join sounds to read a word. Point to each letter from left to right. Ask a grown-up to model each sound, then slide the sounds together.',
  together: `Touch each letter in ${word}. Say its sound with a grown-up. Now move your finger under the whole word and blend it. Say ${word}!`,
  example: word, blend: word.split(''), question: 'Which word did you blend?',
  options, answer: word, hint: `Go back to the letters in ${word}. Say each sound in order and slide them together.`,
});
const FIRST = ['pin', 'tap', 'sat'];
const firstBlends = [blend('sat', '🪑', FIRST), blend('pin', '📌', FIRST), blend('tap', '🚰', FIRST)];
const moreBlends = [
  blend('map', '🗺️', ['map', 'mug', 'tap']), blend('dog', '🐶', ['log', 'dig', 'dog']), blend('cat', '🐱', ['cat', 'cap', 'hat']),
  blend('sun', '☀️', ['run', 'sun', 'sit']), blend('hen', '🐔', ['pen', 'hat', 'hen']), blend('bus', '🚌', ['bus', 'bug', 'bat']),
  blend('red', '🔴', ['bed', 'red', 'rat']), blend('leg', '🦵', ['log', 'peg', 'leg']), blend('hop', '🐇', ['hop', 'hot', 'mop']),
];
export const guidedLessons: Record<GuidedSubject, GuidedLesson[]> = {
  phonics: [...sounds, ...firstBlends, ...moreSounds, ...moreBlends],
  english: [
    { id: 'greetings', title: 'Hello, friend!', visual: '👋', focus: 'Hello!', teach: 'We say hello when we meet someone. We can introduce ourselves by saying, “My name is…”', together: 'Wave to a grown-up. Say, “Hello! My name is…” and add your name. Take turns greeting each other.', example: 'Hello! My name is Sam.', question: 'What can you say when you meet a friend?', options: ['Goodnight!', 'Hello!', 'Goodbye!'], answer: 'Hello!', hint: 'Hello is a greeting we use when we meet someone.' },
    { id: 'naming-words', title: 'Name things', visual: '📖', focus: 'a book', teach: 'Naming words name people, places, animals and things. Book is the name of a thing we can read.', together: 'Find a book. Point to it and say, “This is a book.” Take turns naming things around you.', example: 'This is a book.', question: 'Which word names something we can read?', options: ['jump', 'book', 'happy'], answer: 'book', hint: 'A book has pages that we read.' },
    { id: 'action-words', title: 'Let’s move', visual: '🦘', focus: 'jump', teach: 'Action words tell us what someone does. Jump, clap and wave are action words.', together: 'Clap your hands and say, “I clap.” Wave and say, “I wave.” Ask a grown-up to do an action for you to name.', example: 'I can jump.', question: 'Which word tells us an action?', options: ['table', 'blue', 'jump'], answer: 'jump', hint: 'Jump is something you can do.' },
    { id: 'sentences', title: 'My first sentence', visual: '🐱', focus: 'The cat sits.', teach: 'A sentence tells a complete idea. “The cat sits.” tells us who we are talking about and what the cat does.', together: 'Say, “The cat sits.” Point to each word as you say it. Who sits? The cat! What does it do? It sits!', example: 'The cat sits.', question: 'Which sentence tells us what the cat does?', options: ['The cat sits.', 'The dog runs.', 'The bird sings.'], answer: 'The cat sits.', hint: 'Find the sentence with cat. Sits tells us what the cat does.' },
    { id: 'please', title: 'Please and thank you', visual: '🙏', focus: 'Thank you!', teach: 'Kind words make people happy. We say please when we ask, and thank you when we get something.', together: 'Ask a grown-up for a toy: “May I have it, please?” Then say, “Thank you!” Now swap.', example: 'May I have it, please? Thank you!', question: 'What do you say when someone gives you a gift?', options: ['Goodnight!', 'Stop!', 'Thank you!'], answer: 'Thank you!', hint: 'We say it to show we are happy with the gift.' },
    { id: 'feelings', title: 'How do you feel?', visual: '😀', focus: 'I am happy.', teach: 'Feeling words tell others what is going on inside us. Happy, sad, tired and angry are feelings.', together: 'Make a happy face, then a sad face. Say, “I am happy.” “I am sad.” Ask a grown-up to guess your next face.', example: 'I am happy.', question: 'Which word tells how someone feels?', options: ['sad', 'chair', 'run'], answer: 'sad', hint: 'You might cry when you feel this way.' },
    { id: 'family', title: 'My family', visual: '👨‍👩‍👧', focus: 'my mum', teach: 'We have words for the people in a family: mum, dad, sister, brother, grandma and grandpa.', together: 'Name the people in your family. Say, “This is my…” and point to a photo or a person.', example: 'This is my mum.', question: 'Which word names someone in a family?', options: ['table', 'brother', 'jump'], answer: 'brother', hint: 'He is a boy who has the same parents as you.' },
    { id: 'body', title: 'My body', visual: '👃', focus: 'my nose', teach: 'We can name the parts of our body: nose, ears, hands, knees and toes.', together: 'Touch your nose and say, “This is my nose.” Do the same with your ears, hands and toes.', example: 'This is my nose.', question: 'What do you smell with?', options: ['my nose', 'my knee', 'my hand'], answer: 'my nose', hint: 'It is in the middle of your face.' },
    { id: 'plurals', title: 'One and many', visual: '🐱🐱', focus: 'two cats', teach: 'When there is more than one, we often add s. One cat, two cats.', together: 'Count some toys. Say, “one block, two blocks, three blocks.” Listen for the s at the end.', example: 'I see two cats.', question: 'I have one dog. You have two…', options: ['dog', 'dogs', 'dogging'], answer: 'dogs', hint: 'There is more than one, so we add s.' },
    { id: 'describing', title: 'Describing words', visual: '🐘', focus: 'a big elephant', teach: 'Describing words tell us more about a thing. Big, red, soft and cold are describing words.', together: 'Find something soft. Find something red. Say, “This is a soft pillow.” Take turns.', example: 'The elephant is big.', question: 'Which word describes ice?', options: ['cold', 'swim', 'spoon'], answer: 'cold', hint: 'Think of how ice feels in your hand.' },
    { id: 'where-words', title: 'In, on and under', visual: '📦', focus: 'in the box', teach: 'Little words tell us where things are: in, on, under and next to.', together: 'Put a toy in a box, on a chair and under a table. Say where it is each time.', example: 'The ball is in the box.', question: 'A cat hides below the table. Where is it?', options: ['on the table', 'under the table', 'in the table'], answer: 'under the table', hint: 'Under means below.' },
    { id: 'questions', title: 'Asking questions', visual: '❓', focus: 'Where is it?', teach: 'We ask questions to find things out. Who, what and where are question words.', together: 'Hide a toy. Ask, “Where is the toy?” Answer, “It is behind the chair!” Then swap.', example: 'Where is my shoe?', question: 'Which one is a question?', options: ['What is this?', 'I like apples.', 'Sit down.'], answer: 'What is this?', hint: 'A question asks for an answer. It ends with a question mark.' },
    { id: 'likes', title: 'I like, I don’t like', visual: '🍎', focus: 'I like apples.', teach: 'We can tell people what we like and what we do not like.', together: 'Say, “I like…” and name a food. Then say, “I don’t like…” Ask a grown-up what they like.', example: 'I like apples.', question: 'Which sentence tells what someone likes?', options: ['The car is red.', 'I like bananas.', 'Where are you?'], answer: 'I like bananas.', hint: 'Look for the word like.' },
    { id: 'opposites', title: 'Opposites', visual: '🐢', focus: 'slow', teach: 'Opposites are words that are as different as can be: hot and cold, up and down, fast and slow.', together: 'Walk fast, then walk slowly. Reach up, then bend down. Say each word as you move.', example: 'The turtle is slow.', question: 'What is the opposite of up?', options: ['down', 'red', 'fast'], answer: 'down', hint: 'Point up. Now point the other way.' },
    { id: 'and-sentences', title: 'Longer sentences', visual: '🐶🐱', focus: 'a dog and a cat', teach: 'We can join two things with the word and. “I see a dog and a cat.”', together: 'Pick two toys. Say, “I have a… and a…” Now try three!', example: 'I see a dog and a cat.', question: 'Which sentence names two animals?', options: ['I see a dog.', 'I see a dog and a cat.', 'I see a car.'], answer: 'I see a dog and a cat.', hint: 'Look for the word and between two animals.' },
  ],
};

// ---------- saved completion (per player and subject) ----------

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;

export const guidedKey = (playerId: string, subject: GuidedSubject) => `wonderkids:guided:v1:${playerId}:${subject}`;

/** Completed lesson ids, ignoring anything unknown or malformed. Never throws (blocked storage reads as empty). */
export function readCompleted(store: KeyValueStore | undefined, key: string, subject: GuidedSubject): string[] {
  try {
    const saved: unknown = JSON.parse(store?.getItem(key) ?? '[]');
    if (!Array.isArray(saved)) return [];
    const known = new Set(guidedLessons[subject].map(l => l.id));
    return [...new Set(saved.filter((id): id is string => typeof id === 'string' && known.has(id)))];
  } catch {
    return [];
  }
}

/** Adds a lesson once; replaying a finished lesson changes nothing. */
export const markComplete = (done: string[], id: string) => (done.includes(id) ? done : [...done, id]);

/** Returns false when the browser refused to save (progress then lasts for this session only). */
export function writeCompleted(store: KeyValueStore | undefined, key: string, done: string[]): boolean {
  try {
    if (!store) return false;
    store.setItem(key, JSON.stringify(done));
    return true;
  } catch {
    return false;
  }
}
