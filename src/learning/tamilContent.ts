/**
 * More Tamil: grantha letters, words for the common uyirmei syllables, themed vocabulary,
 * numbers to 100, greetings and simple sentences. Each word: [Tamil, emoji, English meaning, picture?].
 */
export type TamilWord = [tamil: string, emoji: string, meaning: string, picture?: string];

/** Grantha letters (used for sounds borrowed from Sanskrit and other languages). */
export const GRANTHA: TamilWord[] = [
  ['ஜ', '🪟', 'ஜன்னல் – window'], ['ஷ', '🌸', 'புஷ்பம் – flower'], ['ஸ', '🚌', 'பஸ் – bus', 'bus'],
  ['ஹ', '🚁', 'ஹெலிகாப்டர் – helicopter'], ['க்ஷ', '🪔', 'லக்ஷ்மி – Lakshmi', 'lamp'], ['ஸ்ரீ', '🙏', 'ஸ்ரீ – Shri'],
];
/** The example word for each grantha letter (the part before " – "). */
export const granthaWord = (w: TamilWord) => w[2].split(' – ')[0];

/** A picture word that starts with each common uyirmei syllable. */
export const SYLLABLE_WORDS: Record<string, TamilWord> = {
  க: ['கடல்', '🌊', 'sea'], கா: ['காகம்', '🐦‍⬛', 'crow', 'crow'], கி: ['கிளி', '🦜', 'parrot', 'parrot'],
  கீ: ['கீரை', '🥬', 'greens'], கு: ['குடை', '☂️', 'umbrella', 'umbrella'], கூ: ['கூடை', '🧺', 'basket'],
  கை: ['கை', '✋', 'hand'], கொ: ['கொடி', '🚩', 'flag', 'flag'], கோ: ['கோழி', '🐔', 'hen', 'hen'],
  ச: ['சக்கரம்', '🛞', 'wheel'], சா: ['சாவி', '🔑', 'key'], சி: ['சிங்கம்', '🦁', 'lion', 'lion'],
  சீ: ['சீப்பு', '🪮', 'comb'], சு: ['சுறா', '🦈', 'shark'], சூ: ['சூரியன்', '☀️', 'sun', 'sun'],
  செ: ['செருப்பு', '🩴', 'sandals'], சே: ['சேவல்', '🐓', 'rooster'], சை: ['சைக்கிள்', '🚲', 'bicycle'],
  சோ: ['சோளம்', '🌽', 'corn'],
  த: ['தட்டு', '🍽️', 'plate'], தா: ['தாமரை', '🪷', 'lotus', 'lotus'], தி: ['திராட்சை', '🍇', 'grapes', 'grapes'],
  தீ: ['தீ', '🔥', 'fire'], தெ: ['தென்னை', '🌴', 'coconut tree'], தே: ['தேன்', '🍯', 'honey'],
  தொ: ['தொப்பி', '🧢', 'cap'], தோ: ['தோசை', '🥞', 'dosa'],
  ந: ['நண்டு', '🦀', 'crab', 'crab'], நா: ['நாய்', '🐕', 'dog', 'dog'], நி: ['நிலா', '🌙', 'moon', 'moon'],
  நீ: ['நீர்', '💧', 'water'], நூ: ['நூல்', '🧵', 'thread'], நெ: ['நெருப்பு', '🔥', 'fire'],
  ப: ['பந்து', '⚽', 'ball', 'ball'], பா: ['பால்', '🥛', 'milk'], பு: ['புலி', '🐯', 'tiger', 'tiger'],
  பூ: ['பூ', '🌸', 'flower', 'flower'], பெ: ['பெட்டி', '📦', 'box', 'box'], பே: ['பேனா', '🖊️', 'pen', 'pen'],
  பை: ['பை', '👜', 'bag'], பொ: ['பொம்மை', '🧸', 'doll'],
  ம: ['மரம்', '🌳', 'tree', 'tree'], மா: ['மாம்பழம்', '🥭', 'mango', 'mango'], மி: ['மிளகாய்', '🌶️', 'chilli'],
  மீ: ['மீன்', '🐟', 'fish', 'fish'], மு: ['முயல்', '🐇', 'rabbit', 'rabbit'], மூ: ['மூக்கு', '👃', 'nose'],
  மெ: ['மெழுகுவர்த்தி', '🕯️', 'candle'], மே: ['மேகம்', '☁️', 'cloud'], மோ: ['மோதிரம்', '💍', 'ring'],
  ய: ['யந்திரம்', '⚙️', 'machine'], யா: ['யானை', '🐘', 'elephant', 'elephant'],
  ல: ['லட்டு', '🍬', 'laddu', 'laddu'],
  வ: ['வண்ணத்துப்பூச்சி', '🦋', 'butterfly'], வா: ['வாத்து', '🦆', 'duck'], வி: ['விமானம்', '✈️', 'aeroplane', 'airplane'],
  வீ: ['வீடு', '🏠', 'house', 'house'], வெ: ['வெண்ணெய்', '🧈', 'butter'], வை: ['வைரம்', '💎', 'diamond'],
};

export interface TamilTheme { key: string; title: string; words: TamilWord[] }

export const TAMIL_THEMES: TamilTheme[] = [
  { key: 'animals', title: 'விலங்குகள் (Animals)', words: [
    ['நாய்', '🐕', 'dog', 'dog'], ['பூனை', '🐈', 'cat', 'cat'], ['மாடு', '🐄', 'cow'], ['குதிரை', '🐎', 'horse'],
    ['யானை', '🐘', 'elephant', 'elephant'], ['சிங்கம்', '🦁', 'lion', 'lion'], ['புலி', '🐯', 'tiger', 'tiger'],
    ['குரங்கு', '🐒', 'monkey'], ['முயல்', '🐇', 'rabbit', 'rabbit'], ['கரடி', '🐻', 'bear', 'bear'],
    ['பாம்பு', '🐍', 'snake'], ['ஒட்டகம்', '🐫', 'camel', 'camel'],
  ] },
  { key: 'birds', title: 'பறவைகள் (Birds)', words: [
    ['காகம்', '🐦‍⬛', 'crow', 'crow'], ['கிளி', '🦜', 'parrot', 'parrot'], ['மயில்', '🦚', 'peacock', 'peacock'],
    ['கோழி', '🐔', 'hen', 'hen'], ['வாத்து', '🦆', 'duck'], ['ஆந்தை', '🦉', 'owl', 'owl'], ['புறா', '🕊️', 'dove'], ['கழுகு', '🦅', 'eagle'],
  ] },
  { key: 'fruits', title: 'பழங்கள் (Fruits)', words: [
    ['மாம்பழம்', '🥭', 'mango', 'mango'], ['வாழைப்பழம்', '🍌', 'banana'], ['ஆப்பிள்', '🍎', 'apple', 'apple'],
    ['திராட்சை', '🍇', 'grapes', 'grapes'], ['ஆரஞ்சு', '🍊', 'orange', 'orange'], ['தர்பூசணி', '🍉', 'watermelon', 'watermelon'],
    ['அன்னாசி', '🍍', 'pineapple'], ['தேங்காய்', '🥥', 'coconut'], ['எலுமிச்சை', '🍋', 'lemon'], ['மாதுளை', '🔴', 'pomegranate', 'pomegranate'],
  ] },
  { key: 'vegetables', title: 'காய்கறிகள் (Vegetables)', words: [
    ['தக்காளி', '🍅', 'tomato', 'tomato'], ['கேரட்', '🥕', 'carrot'], ['உருளைக்கிழங்கு', '🥔', 'potato'],
    ['வெங்காயம்', '🧅', 'onion'], ['கத்தரிக்காய்', '🍆', 'brinjal'], ['மிளகாய்', '🌶️', 'chilli'],
    ['சோளம்', '🌽', 'corn'], ['வெள்ளரிக்காய்', '🥒', 'cucumber'], ['பூண்டு', '🧄', 'garlic'],
  ] },
  { key: 'colours', title: 'நிறங்கள் (Colours)', words: [
    ['சிவப்பு', '🔴', 'red'], ['நீலம்', '🔵', 'blue'], ['பச்சை', '🟢', 'green'], ['மஞ்சள்', '🟡', 'yellow'],
    ['கருப்பு', '⚫', 'black'], ['வெள்ளை', '⚪', 'white'], ['ஊதா', '🟣', 'purple'], ['பழுப்பு', '🟤', 'brown'],
  ] },
  { key: 'body', title: 'உடல் உறுப்புகள் (Body)', words: [
    ['கண்', '👁️', 'eye', 'eye'], ['காது', '👂', 'ear'], ['மூக்கு', '👃', 'nose'], ['வாய்', '👄', 'mouth', 'lips'],
    ['கை', '✋', 'hand'], ['கால்', '🦵', 'leg'], ['பல்', '🦷', 'tooth', 'tooth'], ['தலை', '🙂', 'head'], ['முடி', '💇', 'hair'],
  ] },
  { key: 'family', title: 'குடும்பம் (Family)', words: [
    ['அம்மா', '👩', 'mother'], ['அப்பா', '👨', 'father'], ['தாத்தா', '👴', 'grandfather'], ['பாட்டி', '👵', 'grandmother'],
    ['அண்ணன்', '👦', 'elder brother'], ['அக்கா', '👧', 'elder sister'], ['தம்பி', '🧒', 'younger brother'],
    ['தங்கை', '👧', 'younger sister'], ['குழந்தை', '👶', 'baby'],
  ] },
  { key: 'transport', title: 'வாகனங்கள் (Vehicles)', words: [
    ['பேருந்து', '🚌', 'bus', 'bus'], ['மகிழுந்து', '🚗', 'car'], ['மிதிவண்டி', '🚲', 'bicycle'], ['தொடர்வண்டி', '🚆', 'train'],
    ['விமானம்', '✈️', 'aeroplane', 'airplane'], ['கப்பல்', '🚢', 'ship'], ['படகு', '⛵', 'boat'], ['ஆட்டோ', '🛺', 'auto rickshaw'],
  ] },
  { key: 'nature', title: 'இயற்கை (Nature)', words: [
    ['சூரியன்', '☀️', 'sun', 'sun'], ['நிலா', '🌙', 'moon', 'moon'], ['நட்சத்திரம்', '⭐', 'star'], ['மேகம்', '☁️', 'cloud'],
    ['மழை', '🌧️', 'rain'], ['மரம்', '🌳', 'tree', 'tree'], ['மலை', '⛰️', 'mountain'], ['கடல்', '🌊', 'sea'], ['காற்று', '🌬️', 'wind', 'wind'],
  ] },
  { key: 'food', title: 'உணவு (Food)', words: [
    ['சோறு', '🍚', 'rice', 'rice'], ['தோசை', '🥞', 'dosa'], ['இட்லி', '⚪', 'idli'], ['பால்', '🥛', 'milk'],
    ['தண்ணீர்', '💧', 'water'], ['ரொட்டி', '🍞', 'bread'], ['முட்டை', '🥚', 'egg'], ['தயிர்', '🥣', 'curd'], ['தேன்', '🍯', 'honey'],
  ] },
  { key: 'actions', title: 'செயல்கள் (Actions)', words: [
    ['ஓடு', '🏃', 'run'], ['நட', '🚶', 'walk'], ['சாப்பிடு', '🍽️', 'eat'], ['குடி', '🥤', 'drink'], ['தூங்கு', '😴', 'sleep'],
    ['படி', '📖', 'read'], ['எழுது', '✍️', 'write'], ['பாடு', '🎤', 'sing'], ['விளையாடு', '⚽', 'play'], ['குதி', '🤸', 'jump'],
  ] },
  { key: 'days', title: 'கிழமைகள் (Days)', words: [
    ['ஞாயிறு', '☀️', 'Sunday'], ['திங்கள்', '🌙', 'Monday'], ['செவ்வாய்', '🔴', 'Tuesday'], ['புதன்', '🪐', 'Wednesday'],
    ['வியாழன்', '🌟', 'Thursday'], ['வெள்ளி', '✨', 'Friday'], ['சனி', '🪐', 'Saturday'],
  ] },
  { key: 'greetings', title: 'வணக்கம் (Greetings)', words: [
    ['வணக்கம்', '🙏', 'hello'], ['நன்றி', '💐', 'thank you'], ['காலை வணக்கம்', '🌅', 'good morning'],
    ['இரவு வணக்கம்', '🌙', 'good night'], ['மன்னிக்கவும்', '🙇', 'sorry'], ['தயவுசெய்து', '🤲', 'please'], ['போய் வருகிறேன்', '👋', 'goodbye'],
  ] },
  { key: 'opposites', title: 'எதிர்ச்சொற்கள் (Opposites)', words: [
    ['பெரிய – சிறிய', '🐘', 'big – small'], ['சூடு – குளிர்', '🔥', 'hot – cold'], ['பகல் – இரவு', '🌗', 'day – night'],
    ['மேலே – கீழே', '↕️', 'up – down'], ['உள்ளே – வெளியே', '🚪', 'inside – outside'], ['புதிய – பழைய', '🆕', 'new – old'],
  ] },
];

/** 11–20, then the tens up to 100. */
export const TAMIL_MORE_NUMBERS: [number, string][] = [
  [11, 'பதினொன்று'], [12, 'பன்னிரண்டு'], [13, 'பதின்மூன்று'], [14, 'பதினான்கு'], [15, 'பதினைந்து'],
  [16, 'பதினாறு'], [17, 'பதினேழு'], [18, 'பதினெட்டு'], [19, 'பத்தொன்பது'], [20, 'இருபது'],
  [30, 'முப்பது'], [40, 'நாற்பது'], [50, 'ஐம்பது'], [60, 'அறுபது'], [70, 'எழுபது'], [80, 'எண்பது'], [90, 'தொண்ணூறு'], [100, 'நூறு'],
];

/** Simple sentences: [Tamil, emoji, English meaning]. */
export const TAMIL_SENTENCES: TamilWord[] = [
  ['இது என் வீடு.', '🏠', 'This is my house.', 'house'], ['பூனை பால் குடிக்கிறது.', '🐈', 'The cat drinks milk.', 'cat'],
  ['யானை பெரியது.', '🐘', 'The elephant is big.', 'elephant'], ['மயில் அழகாக ஆடுகிறது.', '🦚', 'The peacock dances beautifully.', 'peacock'],
  ['நான் பள்ளிக்குச் செல்கிறேன்.', '🏫', 'I am going to school.', 'school'], ['நான் தண்ணீர் குடிக்கிறேன்.', '💧', 'I am drinking water.'],
  ['வானம் நீலமாக இருக்கிறது.', '🌤️', 'The sky is blue.'], ['எனக்கு மாம்பழம் பிடிக்கும்.', '🥭', 'I like mangoes.', 'mango'],
  ['நாங்கள் விளையாடுகிறோம்.', '⚽', 'We are playing.', 'ball'], ['மழை பெய்கிறது.', '🌧️', 'It is raining.'],
  ['அம்மா பாட்டுப் பாடுகிறார்.', '🎤', 'Mother is singing a song.'], ['கிளி பச்சை நிறம்.', '🦜', 'The parrot is green.', 'parrot'],
];
