import { splitUnits, type BlendWord } from './phonics';

/** One written part of a word ending and the sound it makes; no sound = a silent letter (the e in cake). */
export interface RimePart { text: string; sound?: string }

export interface WordFamily {
  /** The ending every word shares: "at". */
  rime: string;
  parts: RimePart[];
  words: { word: string; emoji: string; /** What goes in front of the ending. */ onset: string }[];
  /** A silly sentence full of words from the family. */
  sentence: string;
}

/**
 * `spelling` splits the ending into sounds: "a-t". "a:ai-k-e:" means a says "ai" and e is silent.
 * Words are "cat🐱" pairs, easiest first.
 */
function F(spelling: string, words: [string, string][], sentence: string): WordFamily {
  const parts = spelling.split('-').map(p => {
    const [text, sound] = p.split(':');
    return { text, sound: sound === undefined ? text : sound || undefined };
  });
  const rime = parts.map(p => p.text).join('');
  return { rime, parts, sentence, words: words.map(([word, emoji]) => ({ word, emoji, onset: word.slice(0, -rime.length) })) };
}

/** Taught in this order: short a, short i, short o, short e, short u, then longer endings. */
export const WORD_FAMILIES: WordFamily[] = [
  F('a-t', [['cat', '🐱'], ['hat', '🎩'], ['bat', '🦇'], ['rat', '🐀'], ['mat', '🧘'], ['sat', '🪑']], 'The cat sat on the hat.'),
  F('a-n', [['can', '🥫'], ['man', '👨'], ['van', '🚐'], ['pan', '🍳'], ['fan', '🪭'], ['ran', '🏃']], 'The man ran to the van.'),
  F('i-t', [['sit', '🪑'], ['hit', '🥊'], ['kit', '🧰'], ['pit', '🕳️'], ['lit', '🕯️'], ['fit', '💪']], 'I can sit in the pit.'),
  F('a-p', [['map', '🗺️'], ['cap', '🧢'], ['tap', '🚰'], ['nap', '😴'], ['zap', '⚡'], ['clap', '👏']], 'Clap, tap, then nap!'),
  F('i-n', [['pin', '📌'], ['bin', '🗑️'], ['fin', '🦈'], ['win', '🏆'], ['spin', '🌀'], ['twin', '👯']], 'The twins spin and win.'),
  F('a-d', [['sad', '😢'], ['dad', '🧔'], ['mad', '😠'], ['pad', '📝'], ['glad', '😊']], 'Dad was sad, but now he is glad.'),
  F('a-g', [['bag', '👜'], ['tag', '🏷️'], ['wag', '🐕'], ['flag', '🚩'], ['rag', '🧻']], 'The flag is in the bag.'),
  F('a-m', [['jam', '🍓'], ['ham', '🍖'], ['ram', '🐏'], ['yam', '🍠'], ['clam', '🦪']], 'The ram has jam and ham.'),
  F('i-p', [['lip', '👄'], ['zip', '🤐'], ['dip', '🫕'], ['chip', '🍟'], ['ship', '🚢'], ['drip', '💧']], 'Dip a chip on the ship.'),
  F('i-g', [['pig', '🐷'], ['big', '🐘'], ['dig', '⛏️'], ['wig', '💇'], ['jig', '💃']], 'The big pig has a wig.'),
  F('o-t', [['hot', '🔥'], ['pot', '🍲'], ['dot', '⚫'], ['cot', '🛏️'], ['spot', '🐆']], 'The pot is hot, hot, hot!'),
  F('o-p', [['hop', '🐇'], ['mop', '🧹'], ['pop', '🍿'], ['top', '🔝'], ['stop', '🛑'], ['shop', '🏪']], 'Hop to the shop, then stop.'),
  F('o-g', [['dog', '🐶'], ['log', '🪵'], ['jog', '🏃'], ['fog', '🌫️'], ['frog', '🐸']], 'The dog and the frog jog in the fog.'),
  F('o-d', [['rod', '🎣'], ['nod', '🙂'], ['pod', '🫛'], ['cod', '🐟']], 'The cod had a nap in a pod.'),
  F('e-t', [['net', '🥅'], ['jet', '✈️'], ['pet', '🐕'], ['wet', '💦'], ['vet', '🩺']], 'The vet has a wet pet.'),
  F('e-n', [['hen', '🐔'], ['pen', '🖊️'], ['ten', '🔟'], ['men', '👬'], ['den', '🐻']], 'Ten hens hid in the den.'),
  F('e-d', [['bed', '🛏️'], ['red', '🔴'], ['fed', '🍼'], ['sled', '🛷'], ['shed', '🏚️']], 'The red sled is in the shed.'),
  F('e-ll', [['bell', '🔔'], ['well', '🪣'], ['yell', '📢'], ['shell', '🐚'], ['smell', '👃']], 'Yell, ring the bell, find a shell!'),
  F('u-g', [['bug', '🐛'], ['mug', '☕'], ['hug', '🤗'], ['jug', '🏺'], ['plug', '🔌'], ['slug', '🐌']], 'Give the bug in the mug a hug.'),
  F('u-n', [['sun', '☀️'], ['run', '🏃'], ['bun', '🍔'], ['fun', '🎉']], 'Run in the sun for fun.'),
  F('u-t', [['nut', '🥜'], ['hut', '🛖'], ['cut', '✂️'], ['shut', '🚪']], 'Shut the nut in the hut.'),
  F('u-b', [['tub', '🛁'], ['cub', '🐻'], ['rub', '🧼'], ['scrub', '🧽']], 'Rub and scrub the cub in the tub.'),
  F('i-ll', [['hill', '⛰️'], ['pill', '💊'], ['grill', '🍢'], ['spill', '🫗'], ['still', '🧍']], 'Sit still on the hill.'),
  F('a-ck', [['back', '🔙'], ['sack', '🎒'], ['black', '⚫'], ['snack', '🍪'], ['track', '🛤️']], 'My snack is in the black sack.'),
  F('i-ck', [['kick', '🦵'], ['sick', '🤒'], ['chick', '🐥'], ['brick', '🧱'], ['stick', '🥢']], 'The chick can kick a brick.'),
  F('o-ck', [['sock', '🧦'], ['rock', '🪨'], ['lock', '🔒'], ['clock', '🕒'], ['block', '🧊']], 'There is a sock on the clock!'),
  F('u-ck', [['duck', '🦆'], ['luck', '🍀'], ['yuck', '🤢'], ['truck', '🚚'], ['stuck', '🪤']], 'The duck is stuck in the truck.'),
  F('i-ng', [['ring', '💍'], ['king', '🤴'], ['sing', '🎤'], ['wing', '🪽'], ['swing', '🎠']], 'The king can sing on a swing.'),
  F('i-nk', [['pink', '🩷'], ['wink', '😉'], ['sink', '🚰'], ['drink', '🥤']], 'Wink and drink the pink drink.'),
  F('a-nk', [['bank', '🏦'], ['tank', '🐠'], ['thank', '🙏'], ['sank', '⚓']], 'Thank the fish in the tank.'),
  F('a-sh', [['cash', '💵'], ['trash', '🗑️'], ['crash', '💥'], ['splash', '💦'], ['flash', '📸']], 'Crash, flash and splash!'),
  F('i-sh', [['fish', '🐟'], ['dish', '🍽️'], ['wish', '🌠'], ['swish', '💨']], 'I wish for a fish on a dish.'),
  F('e-s-t', [['nest', '🪺'], ['vest', '🦺'], ['best', '🥇'], ['rest', '😴'], ['chest', '🧳']], 'The best nest is in my vest.'),
  F('u-m-p', [['jump', '🦘'], ['bump', '🚧'], ['pump', '⛽'], ['thump', '👊']], 'Jump, bump and thump!'),
  F('a:aw-ll', [['ball', '⚽'], ['wall', '🧱'], ['tall', '🦒'], ['fall', '🍂'], ['small', '🐜']], 'The small ball can fall off the wall.'),
  F('ee-p', [['jeep', '🚙'], ['beep', '📟'], ['deep', '🌊'], ['sheep', '🐑'], ['sleep', '😴']], 'Beep! The sheep sleep in a jeep.'),
  F('ai-n', [['rain', '🌧️'], ['pain', '🤕'], ['train', '🚂'], ['brain', '🧠']], 'The train ran in the rain.'),
  F('oa-t', [['boat', '⛵'], ['goat', '🐐'], ['coat', '🧥'], ['float', '🛟']], 'The goat in a coat is on a boat.'),
  F('igh-t', [['light', '💡'], ['night', '🌃'], ['right', '👉'], ['bright', '🌟']], 'The light is bright at night.'),
  F('a:ai-k-e:', [['cake', '🎂'], ['lake', '🏞️'], ['bake', '🧑‍🍳'], ['snake', '🐍'], ['shake', '🫨']], 'The snake can bake a cake.'),
];

/** The family words that split evenly into sounds, for blending, swapping and counting games. */
export const FAMILY_WORDS: BlendWord[] = WORD_FAMILIES
  .filter(f => f.parts.every(p => p.sound === p.text && p.text !== 'nk'))
  .flatMap(f => f.words.map(w => ({ word: w.word, emoji: w.emoji, units: [...splitUnits(w.onset), ...f.parts.map(p => p.text)] })));

/** Add a magic e and the vowel says its name: cap -> cape. */
export const MAGIC_E: { short: string; long: string; emoji: string; vowel: string }[] = ([
  ['cap', 'cape', '🦸', 'a'], ['tap', 'tape', '📼', 'a'], ['kit', 'kite', '🪁', 'i'], ['pin', 'pine', '🌲', 'i'], ['hop', 'hope', '🤞', 'o'],
  ['not', 'note', '🎵', 'o'], ['cub', 'cube', '🧊', 'u'], ['cut', 'cute', '🥰', 'u'], ['can', 'cane', '🦯', 'a'], ['plan', 'plane', '✈️', 'a'],
  ['slid', 'slide', '🛝', 'i'], ['bit', 'bite', '🍎', 'i'], ['rob', 'robe', '🥋', 'o'], ['hug', 'huge', '🐘', 'u'], ['man', 'mane', '🦁', 'a'],
  ['rid', 'ride', '🚴', 'i'], ['tub', 'tube', '🧪', 'u'], ['glob', 'globe', '🌍', 'o'], ['fin', 'fine', '👌', 'i'], ['mad', 'made', '🛠️', 'a'],
] as [string, string, string, string][]).map(([short, long, emoji, vowel]) => ({ short, long, emoji, vowel }));

/** Words that mean nothing: the only way to read them is to use the sounds. Easy to hard. */
export const SILLY_WORDS: string[][] = ([
  'v-o-p', 'z-i-b', 'j-a-t', 'g-e-x', 'n-i-v', 'w-e-m', 'y-a-b', 'k-e-f', 'd-a-x', 'z-o-g', 'b-i-m', 'm-e-z', 'v-a-b', 'j-o-m', 'h-i-b',
  'ch-a-b', 'sh-o-b', 'th-e-g', 'z-u-ck', 'v-i-sh', 'm-e-ng', 's-n-i-b', 'p-l-o-m', 'f-r-e-b', 'g-l-i-g', 'd-r-e-p', 's-p-o-v',
  't-r-i-v', 'b-l-o-sh', 'ch-ai-b', 'z-oa-t', 'f-ar-b', 'v-or-n', 'j-oo-b', 'sh-ee-g', 'g-l-ai-p', 's-n-ar-b', 'th-oi-m', 'v-er-p', 'c-l-ow-v',
]).map(w => w.split('-'));

export interface LittleBook { title: string; emoji: string; pages: [emoji: string, text: string][]; question: string; options: [string, string][] }

/** Short books made almost only of sounds the child has met. The first option is the right answer. */
export const LITTLE_BOOKS: LittleBook[] = [
  { title: 'The Fat Cat', emoji: '🐱', pages: [['🐱', 'A cat sat.'], ['🧘', 'The cat sat on a mat.'], ['🐀', 'A rat ran to the mat.'], ['🎩', 'The cat and the rat sat in a hat!']], question: 'Where did they sit in the end?', options: [['🎩', 'hat'], ['🚐', 'van'], ['🛏️', 'bed']] },
  { title: 'Dan and the Van', emoji: '🚐', pages: [['👨', 'Dan is a man.'], ['🚐', 'Dan has a tan van.'], ['🍳', 'A pan fell in the van.'], ['🏃', 'Bang! Dan ran and ran.']], question: 'What fell in the van?', options: [['🍳', 'pan'], ['🐱', 'cat'], ['⚽', 'ball']] },
  { title: 'Sit, Tim!', emoji: '🐕', pages: [['🐕', 'Tim is a big pup.'], ['🪑', 'Sit, Tim, sit!'], ['🧢', 'Tim bit a cap.'], ['💋', 'Tim gets a kiss. He did sit!']], question: 'What did Tim bite?', options: [['🧢', 'cap'], ['🦴', 'bone'], ['🧦', 'sock']] },
  { title: 'The Pig in a Wig', emoji: '🐷', pages: [['🐷', 'The pig is big.'], ['💇', 'The pig has a wig.'], ['💃', 'The pig can jig in the wig.'], ['⛏️', 'Oh no! The wig is in the pit. Dig, pig, dig!']], question: 'What is in the pit?', options: [['💇', 'wig'], ['🐸', 'frog'], ['📦', 'box']] },
  { title: 'Hot Pot', emoji: '🍲', pages: [['🍲', 'Mom has a hot pot.'], ['🐶', 'The dog got on top.'], ['🔥', 'Stop, dog! It is hot!'], ['🧹', 'Plop! Get the mop.']], question: 'Who got on top?', options: [['🐶', 'dog'], ['🐔', 'hen'], ['🐷', 'pig']] },
  { title: 'Ten Red Hens', emoji: '🐔', pages: [['🐔', 'Ten red hens got wet.'], ['🏚️', 'The hens ran to the shed.'], ['🛏️', 'Ten wet hens hop in bed.'], ['🦊', 'Get up, hens! A fox is at the shed!']], question: 'Who is at the shed?', options: [['🦊', 'fox'], ['👨', 'man'], ['🐱', 'cat']] },
  { title: 'Bug in a Mug', emoji: '🐛', pages: [['☕', 'Gus has a mug.'], ['🐛', 'A bug is in the mug!'], ['☀️', 'Gus and the bug sit in the sun.'], ['🤗', 'The bug gets a hug. What fun!']], question: 'Where was the bug?', options: [['☕', 'mug'], ['🛁', 'tub'], ['👜', 'bag']] },
  { title: 'The Duck Truck', emoji: '🦆', pages: [['🚚', 'Duck has a black truck.'], ['🧱', 'It is full of bricks.'], ['🪤', 'Yuck! The truck is stuck.'], ['🐥', 'Six chicks kick the truck. Good luck!']], question: 'Who kicks the truck?', options: [['🐥', 'chicks'], ['🐟', 'fish'], ['🤴', 'king']] },
  { title: 'A Fish Wish', emoji: '🐟', pages: [['🐟', 'A fish had a wish.'], ['🚢', 'I wish I had a ship.'], ['💦', 'Splash! A ship is in the dish.'], ['🌠', 'The fish has his wish.']], question: 'What did the fish wish for?', options: [['🚢', 'ship'], ['💍', 'ring'], ['🎂', 'cake']] },
  { title: 'The King Can Sing', emoji: '🤴', pages: [['🤴', 'The king has a pink ring.'], ['🎤', 'The king can sing: ding, dong!'], ['🎠', 'He sings on a long swing.'], ['💥', 'Bang! The swing broke. Poor king!']], question: 'What color is the ring?', options: [['🩷', 'pink'], ['🟢', 'green'], ['⚫', 'black']] },
  { title: 'Goat in a Boat', emoji: '🐐', pages: [['🐐', 'Goat has a red coat.'], ['⛵', 'Goat gets in a boat.'], ['🌧️', 'Rain, rain! The boat is wet.'], ['🐑', 'Sheep has a jeep. Beep beep! Get in, Goat!']], question: 'Who helps Goat?', options: [['🐑', 'sheep'], ['🐮', 'cow'], ['🦉', 'owl']] },
  { title: 'The Snake Who Baked', emoji: '🐍', pages: [['🐍', 'Jake is a snake.'], ['🎂', 'Jake can bake a cake.'], ['🏞️', 'He takes the cake to the lake.'], ['🌟', 'They all ate cake in the bright moon light.']], question: 'What did Jake bake?', options: [['🎂', 'cake'], ['🥧', 'pie'], ['🍞', 'toast']] },
];
