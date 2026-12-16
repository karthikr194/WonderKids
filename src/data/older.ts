/** Question banks for older children (about 7 to 12): science, grammar, geography and general knowledge. */
import type { BankItem } from '../sections/bank';

// ---------- science ----------

export const SCIENCE_LIFE: BankItem[] = [
  { q: 'What do plants need to make their own food?', a: 'Sunlight, water and air', wrong: ['Only soil', 'Milk and sugar', 'Darkness'], emoji: '🌱', explain: 'Plants make food from sunlight, water and carbon dioxide from the air. This is called photosynthesis.' },
  { q: 'Which part of a plant takes in water from the soil?', a: 'Roots', wrong: ['Flowers', 'Leaves', 'Fruit'], emoji: '🌿' },
  { q: 'Which animal is a mammal?', a: 'Whale', wrong: ['Shark', 'Eagle', 'Frog'], emoji: '🐋', explain: 'Whales breathe air and feed their babies milk, so they are mammals.' },
  { q: 'What does a caterpillar turn into?', a: 'A butterfly', wrong: ['A spider', 'A bee', 'A beetle'], emoji: '🐛' },
  { q: 'Which of these is a herbivore (eats only plants)?', a: 'Cow', wrong: ['Lion', 'Tiger', 'Eagle'], emoji: '🐄' },
  { q: 'What do bees collect from flowers?', a: 'Nectar and pollen', wrong: ['Water only', 'Seeds', 'Leaves'], emoji: '🐝' },
  { q: 'Where does a fish get oxygen from?', a: 'Water, through its gills', wrong: ['Air, through its nose', 'Food', 'Sunlight'], emoji: '🐟', level: 2 },
  { q: 'In a food chain, what comes first?', a: 'A plant', wrong: ['A lion', 'A snake', 'A hawk'], emoji: '🌾', level: 2, explain: 'Food chains start with plants (producers), which make their own food from sunlight.' },
  { q: 'What gas do plants give out during the day?', a: 'Oxygen', wrong: ['Carbon dioxide', 'Smoke', 'Steam'], emoji: '🍃', level: 2 },
  { q: 'A frog is born as a…', a: 'Tadpole', wrong: ['Chick', 'Cub', 'Puppy'], emoji: '🐸', level: 2 },
  { q: 'Which group do spiders belong to?', a: 'Arachnids (8 legs)', wrong: ['Insects (6 legs)', 'Birds', 'Reptiles'], emoji: '🕷️', level: 3 },
  { q: 'What is the green substance in leaves called?', a: 'Chlorophyll', wrong: ['Chloride', 'Glucose', 'Calcium'], emoji: '🍀', level: 3 },
  { q: 'Animals that are active at night are called…', a: 'Nocturnal', wrong: ['Diurnal', 'Herbivores', 'Amphibians'], emoji: '🦉', level: 3 },
];

export const SCIENCE_BODY: BankItem[] = [
  { q: 'Which organ pumps blood around your body?', a: 'Heart', wrong: ['Lungs', 'Stomach', 'Brain'], emoji: '❤️' },
  { q: 'What do we use our lungs for?', a: 'Breathing', wrong: ['Thinking', 'Digesting food', 'Seeing'], emoji: '🫁' },
  { q: 'How many senses do we usually talk about?', a: 'Five', wrong: ['Three', 'Seven', 'Ten'], emoji: '👀' },
  { q: 'Which part of the body controls everything?', a: 'Brain', wrong: ['Heart', 'Knee', 'Liver'], emoji: '🧠' },
  { q: 'Which food helps build strong bones?', a: 'Milk', wrong: ['Candy', 'Chips', 'Soda'], emoji: '🥛', explain: 'Milk has calcium, which builds strong bones and teeth.' },
  { q: 'How many teeth does a grown-up usually have?', a: '32', wrong: ['20', '24', '40'], emoji: '🦷', level: 2 },
  { q: 'Where is food broken down after we swallow it?', a: 'Stomach', wrong: ['Lungs', 'Heart', 'Ears'], emoji: '🍽️', level: 2 },
  { q: 'What is the largest organ of the human body?', a: 'Skin', wrong: ['Heart', 'Liver', 'Brain'], emoji: '🖐️', level: 2 },
  { q: 'How many bones does an adult human have?', a: '206', wrong: ['106', '306', '56'], emoji: '🦴', level: 3 },
  { q: 'Which blood cells fight germs?', a: 'White blood cells', wrong: ['Red blood cells', 'Platelets', 'Nerve cells'], emoji: '🛡️', level: 3 },
  { q: 'Which vitamin does our skin make from sunlight?', a: 'Vitamin D', wrong: ['Vitamin C', 'Vitamin A', 'Vitamin B12'], emoji: '☀️', level: 3 },
];

export const SCIENCE_MATTER: BankItem[] = [
  { q: 'What are the three states of matter?', a: 'Solid, liquid, gas', wrong: ['Hot, cold, warm', 'Big, small, tiny', 'Wood, metal, glass'], emoji: '🧊' },
  { q: 'What happens to ice when it gets warm?', a: 'It melts into water', wrong: ['It gets harder', 'It turns into wood', 'Nothing'], emoji: '🧊' },
  { q: 'Which material is magnetic?', a: 'Iron', wrong: ['Wood', 'Plastic', 'Glass'], emoji: '🧲' },
  { q: 'Which of these is a liquid?', a: 'Milk', wrong: ['Stone', 'Air', 'Book'], emoji: '🥛' },
  { q: 'What is it called when water turns into steam?', a: 'Evaporation', wrong: ['Freezing', 'Melting', 'Condensation'], emoji: '♨️', level: 2 },
  { q: 'Which material lets electricity flow through it?', a: 'Copper', wrong: ['Rubber', 'Wood', 'Plastic'], emoji: '🔌', level: 2, explain: 'Metals like copper are conductors; rubber and plastic are insulators.' },
  { q: 'At what temperature does water boil (at sea level)?', a: '100 °C', wrong: ['50 °C', '0 °C', '200 °C'], emoji: '🫖', level: 2 },
  { q: 'At what temperature does water freeze?', a: '0 °C', wrong: ['10 °C', '100 °C', '−50 °C'], emoji: '❄️', level: 2 },
  { q: 'Water droplets forming on a cold glass is called…', a: 'Condensation', wrong: ['Evaporation', 'Melting', 'Dissolving'], emoji: '🥤', level: 3 },
  { q: 'What is the chemical formula of water?', a: 'H₂O', wrong: ['CO₂', 'O₂', 'NaCl'], emoji: '💧', level: 3 },
  { q: 'Sugar disappearing in tea is called…', a: 'Dissolving', wrong: ['Melting', 'Freezing', 'Burning'], emoji: '☕', level: 3 },
];

export const SCIENCE_SPACE: BankItem[] = [
  { q: 'What is the Sun?', a: 'A star', wrong: ['A planet', 'A moon', 'A comet'], emoji: '☀️' },
  { q: 'Which planet do we live on?', a: 'Earth', wrong: ['Mars', 'Venus', 'Jupiter'], emoji: '🌍' },
  { q: 'Which is the biggest planet?', a: 'Jupiter', wrong: ['Earth', 'Mars', 'Mercury'], emoji: '🪐' },
  { q: 'Which planet is called the Red Planet?', a: 'Mars', wrong: ['Venus', 'Saturn', 'Neptune'], emoji: '🔴' },
  { q: 'Why do we have day and night?', a: 'The Earth spins', wrong: ['The Sun switches off', 'The Moon hides the Sun', 'Clouds cover the sky'], emoji: '🌗', level: 2 },
  { q: 'How long does the Earth take to go around the Sun?', a: 'About 365 days', wrong: ['1 day', '30 days', '100 years'], emoji: '🌞', level: 2 },
  { q: 'Which planet has the most famous rings?', a: 'Saturn', wrong: ['Mars', 'Earth', 'Mercury'], emoji: '🪐', level: 2 },
  { q: 'What pulls things down towards the Earth?', a: 'Gravity', wrong: ['Magnetism', 'Wind', 'Light'], emoji: '🍎', level: 2 },
  { q: 'Which planet is closest to the Sun?', a: 'Mercury', wrong: ['Venus', 'Earth', 'Neptune'], emoji: '🔥', level: 3 },
  { q: 'Which Indian mission landed near the Moon’s south pole?', a: 'Chandrayaan-3', wrong: ['Mangalyaan', 'Apollo 11', 'Gaganyaan'], emoji: '🚀', level: 3 },
  { q: 'What is a group of stars that makes a pattern called?', a: 'A constellation', wrong: ['A galaxy', 'An orbit', 'A comet'], emoji: '✨', level: 3 },
];

export const SCIENCE_FORCES: BankItem[] = [
  { q: 'A push or a pull is called a…', a: 'Force', wrong: ['Light', 'Sound', 'Shadow'], emoji: '🫸' },
  { q: 'What do we need to see things?', a: 'Light', wrong: ['Sound', 'Smell', 'Wind'], emoji: '💡' },
  { q: 'What makes a shadow?', a: 'Something blocking light', wrong: ['Water', 'Sound', 'Heat'], emoji: '🌑' },
  { q: 'Sound is made when things…', a: 'Vibrate', wrong: ['Freeze', 'Melt', 'Shine'], emoji: '🥁', level: 2 },
  { q: 'Which is a source of renewable energy?', a: 'Sunlight', wrong: ['Coal', 'Petrol', 'Diesel'], emoji: '🔆', level: 2 },
  { q: 'What slows down a rolling ball?', a: 'Friction', wrong: ['Gravity only', 'Light', 'Magnetism'], emoji: '⚽', level: 2 },
  { q: 'A simple machine with a bar and a pivot is a…', a: 'Lever', wrong: ['Pulley', 'Wheel', 'Screw'], emoji: '⚖️', level: 3 },
  { q: 'Which travels faster?', a: 'Light', wrong: ['Sound', 'A car', 'A cheetah'], emoji: '⚡', level: 3, explain: 'Light travels about 300,000 km every second – nearly a million times faster than sound.' },
  { q: 'What does a battery store?', a: 'Chemical energy', wrong: ['Sound', 'Light', 'Water'], emoji: '🔋', level: 3 },
];

// ---------- grammar ----------

/** [sentence with the word in CAPITALS, part of speech]. */
export const PARTS_OF_SPEECH: [string, 'noun' | 'verb' | 'adjective' | 'adverb' | 'pronoun', 1 | 2 | 3][] = [
  ['The DOG barked.', 'noun', 1], ['She RUNS every morning.', 'verb', 1], ['A RED balloon flew away.', 'adjective', 1],
  ['The cat SLEPT on the mat.', 'verb', 1], ['My SCHOOL is big.', 'noun', 1], ['It was a HAPPY day.', 'adjective', 1],
  ['He sings LOUDLY.', 'adverb', 2], ['THEY are my friends.', 'pronoun', 2], ['The turtle walked SLOWLY.', 'adverb', 2],
  ['We ate a TASTY mango.', 'adjective', 2], ['The children PLAYED cricket.', 'verb', 2], ['India is a big COUNTRY.', 'noun', 2],
  ['SHE gave me a book.', 'pronoun', 2], ['The river flows QUIETLY.', 'adverb', 3], ['Honesty is the best POLICY.', 'noun', 3],
  ['The ENORMOUS whale dived.', 'adjective', 3], ['Ravi WROTE a letter.', 'verb', 3], ['Please speak CLEARLY.', 'adverb', 3],
];

/** [word, same meaning, opposite]. */
export const WORD_PAIRS: [string, string, string, 1 | 2 | 3][] = [
  ['big', 'large', 'small', 1], ['happy', 'glad', 'sad', 1], ['fast', 'quick', 'slow', 1], ['hot', 'warm', 'cold', 1],
  ['begin', 'start', 'finish', 1], ['shut', 'close', 'open', 1], ['tiny', 'little', 'huge', 2], ['brave', 'bold', 'afraid', 2],
  ['clever', 'smart', 'foolish', 2], ['easy', 'simple', 'difficult', 2], ['angry', 'cross', 'calm', 2], ['rich', 'wealthy', 'poor', 2],
  ['ancient', 'old', 'modern', 3], ['generous', 'kind', 'selfish', 3], ['enormous', 'gigantic', 'minute', 3],
  ['victory', 'win', 'defeat', 3], ['accept', 'agree', 'refuse', 3], ['shiny', 'bright', 'dull', 3],
];

/** [present, past]. */
export const PAST_TENSE: [string, string, 1 | 2 | 3][] = [
  ['play', 'played', 1], ['jump', 'jumped', 1], ['walk', 'walked', 1], ['go', 'went', 2], ['eat', 'ate', 2], ['see', 'saw', 2],
  ['run', 'ran', 2], ['write', 'wrote', 2], ['sing', 'sang', 2], ['come', 'came', 2], ['take', 'took', 3], ['bring', 'brought', 3],
  ['think', 'thought', 3], ['catch', 'caught', 3], ['swim', 'swam', 3], ['teach', 'taught', 3], ['fly', 'flew', 3], ['buy', 'bought', 3],
];

/** [singular, plural]. */
export const PLURALS: [string, string, 1 | 2 | 3][] = [
  ['cat', 'cats', 1], ['box', 'boxes', 1], ['bus', 'buses', 1], ['baby', 'babies', 2], ['leaf', 'leaves', 2], ['child', 'children', 2],
  ['mouse', 'mice', 2], ['tooth', 'teeth', 2], ['foot', 'feet', 2], ['man', 'men', 2], ['knife', 'knives', 3], ['sheep', 'sheep', 3],
  ['potato', 'potatoes', 3], ['city', 'cities', 3], ['goose', 'geese', 3], ['person', 'people', 3],
];

export const PUNCTUATION: BankItem[] = [
  { q: 'Which sentence is written correctly?', a: 'I live in Chennai.', wrong: ['i live in chennai.', 'I live in chennai', 'i Live In Chennai'] },
  { q: 'Which end mark does this need: "Where is my bag"', a: '?', wrong: ['.', ',', '!'] },
  { q: 'Which end mark does this need: "What a beautiful rainbow"', a: '!', wrong: ['?', ',', ';'] },
  { q: 'Which sentence is written correctly?', a: 'We bought apples, bananas and grapes.', wrong: ['We bought apples bananas and grapes', 'we bought apples, bananas and grapes.', 'We bought, apples bananas, and grapes'], level: 2 },
  { q: 'Which word needs a capital letter?', a: 'monday', wrong: ['apple', 'happy', 'run'], level: 2, explain: 'Days of the week always start with a capital letter: Monday.' },
  { q: 'Which shows something that belongs to Riya?', a: "Riya's book", wrong: ['Riyas book', "Riyas' book", 'Riya book'], level: 2 },
  { q: 'Which is the correct short form of "do not"?', a: "don't", wrong: ["dont'", 'do,nt', "d'ont"], level: 3 },
  { q: 'Which sentence uses speech marks correctly?', a: '"Come here," said Mum.', wrong: ['Come here, "said Mum."', '"Come here, said Mum"', 'Come "here," said Mum.'], level: 3 },
];

export const VOCABULARY: BankItem[] = [
  { q: 'What does "enormous" mean?', a: 'Very big', wrong: ['Very small', 'Very fast', 'Very old'] },
  { q: 'What does "delighted" mean?', a: 'Very happy', wrong: ['Very sad', 'Very tired', 'Very angry'] },
  { q: 'A person who writes books is an…', a: 'Author', wrong: ['Actor', 'Artist', 'Athlete'] },
  { q: 'What does "fragile" mean?', a: 'Easily broken', wrong: ['Very heavy', 'Very loud', 'Easily found'], level: 2 },
  { q: 'What does "curious" mean?', a: 'Wanting to know', wrong: ['Feeling sleepy', 'Being rude', 'Very hungry'], level: 2 },
  { q: 'A place where many books are kept for reading is a…', a: 'Library', wrong: ['Laboratory', 'Factory', 'Bakery'], level: 2 },
  { q: 'What does "persevere" mean?', a: 'Keep trying', wrong: ['Give up', 'Run away', 'Fall asleep'], level: 3 },
  { q: 'What does "transparent" mean?', a: 'You can see through it', wrong: ['It is very dark', 'It is very noisy', 'It is very sharp'], level: 3 },
  { q: 'Which word means "to make something better"?', a: 'Improve', wrong: ['Destroy', 'Ignore', 'Forget'], level: 3 },
];

// ---------- geography & general knowledge ----------

/** [country, capital, flag]. */
export const CAPITALS: [string, string, string, 1 | 2 | 3][] = [
  ['India', 'New Delhi', '🇮🇳', 1], ['Japan', 'Tokyo', '🇯🇵', 1], ['France', 'Paris', '🇫🇷', 1], ['United Kingdom', 'London', '🇬🇧', 1],
  ['United States', 'Washington, D.C.', '🇺🇸', 1], ['China', 'Beijing', '🇨🇳', 1], ['Italy', 'Rome', '🇮🇹', 1], ['Russia', 'Moscow', '🇷🇺', 1],
  ['Sri Lanka', 'Colombo', '🇱🇰', 2], ['Nepal', 'Kathmandu', '🇳🇵', 2], ['Germany', 'Berlin', '🇩🇪', 2], ['Egypt', 'Cairo', '🇪🇬', 2],
  ['Australia', 'Canberra', '🇦🇺', 2], ['Canada', 'Ottawa', '🇨🇦', 2], ['Spain', 'Madrid', '🇪🇸', 2], ['Bangladesh', 'Dhaka', '🇧🇩', 2],
  ['Brazil', 'Brasília', '🇧🇷', 3], ['Kenya', 'Nairobi', '🇰🇪', 3], ['South Africa', 'Pretoria', '🇿🇦', 3], ['Singapore', 'Singapore', '🇸🇬', 3],
  ['Malaysia', 'Kuala Lumpur', '🇲🇾', 3], ['Thailand', 'Bangkok', '🇹🇭', 3], ['Argentina', 'Buenos Aires', '🇦🇷', 3], ['Mexico', 'Mexico City', '🇲🇽', 3],
];

/** [state, capital]. */
export const INDIAN_STATES: [string, string, 1 | 2 | 3][] = [
  ['Tamil Nadu', 'Chennai', 1], ['Karnataka', 'Bengaluru', 1], ['Kerala', 'Thiruvananthapuram', 1], ['Maharashtra', 'Mumbai', 1],
  ['West Bengal', 'Kolkata', 1], ['Telangana', 'Hyderabad', 1], ['Gujarat', 'Gandhinagar', 2], ['Rajasthan', 'Jaipur', 2],
  ['Uttar Pradesh', 'Lucknow', 2], ['Bihar', 'Patna', 2], ['Punjab', 'Chandigarh', 2], ['Andhra Pradesh', 'Amaravati', 2],
  ['Odisha', 'Bhubaneswar', 2], ['Madhya Pradesh', 'Bhopal', 2], ['Assam', 'Dispur', 3], ['Goa', 'Panaji', 3], ['Himachal Pradesh', 'Shimla', 3],
  ['Jharkhand', 'Ranchi', 3], ['Chhattisgarh', 'Raipur', 3], ['Uttarakhand', 'Dehradun', 3], ['Haryana', 'Chandigarh', 3],
  ['Manipur', 'Imphal', 3], ['Meghalaya', 'Shillong', 3], ['Sikkim', 'Gangtok', 3], ['Tripura', 'Agartala', 3],
  ['Mizoram', 'Aizawl', 3], ['Nagaland', 'Kohima', 3], ['Arunachal Pradesh', 'Itanagar', 3],
];

export const WORLD_FACTS: BankItem[] = [
  { q: 'How many continents are there?', a: 'Seven', wrong: ['Five', 'Six', 'Nine'], emoji: '🌍' },
  { q: 'Which is the largest ocean?', a: 'Pacific Ocean', wrong: ['Indian Ocean', 'Atlantic Ocean', 'Arctic Ocean'], emoji: '🌊' },
  { q: 'Which continent is India in?', a: 'Asia', wrong: ['Africa', 'Europe', 'Australia'], emoji: '🇮🇳' },
  { q: 'Which is the coldest continent?', a: 'Antarctica', wrong: ['Asia', 'Africa', 'Europe'], emoji: '🐧' },
  { q: 'Which is the longest river in India?', a: 'Ganga', wrong: ['Kaveri', 'Yamuna', 'Godavari'], emoji: '🏞️', level: 2 },
  { q: 'Which is the highest mountain in the world?', a: 'Mount Everest', wrong: ['K2', 'Kanchenjunga', 'Mount Fuji'], emoji: '🏔️', level: 2 },
  { q: 'Which desert is the largest hot desert?', a: 'Sahara', wrong: ['Thar', 'Gobi', 'Kalahari'], emoji: '🐪', level: 2 },
  { q: 'Which is the largest country by area?', a: 'Russia', wrong: ['India', 'China', 'Canada'], emoji: '🗺️', level: 2 },
  { q: 'The Equator divides the Earth into…', a: 'Northern and Southern halves', wrong: ['Eastern and Western halves', 'Land and sea', 'Day and night'], emoji: '🌐', level: 3 },
  { q: 'Which line of longitude is 0°?', a: 'Prime Meridian', wrong: ['Equator', 'Tropic of Cancer', 'Date Line'], emoji: '🧭', level: 3 },
  { q: 'Which river flows through Tamil Nadu and Karnataka?', a: 'Kaveri', wrong: ['Ganga', 'Narmada', 'Brahmaputra'], emoji: '🏞️', level: 3 },
];

export const LANDMARKS: BankItem[] = [
  { q: 'Where is the Taj Mahal?', a: 'Agra, India', wrong: ['Delhi, India', 'Paris, France', 'Cairo, Egypt'], emoji: '🕌' },
  { q: 'Where is the Eiffel Tower?', a: 'Paris', wrong: ['London', 'Rome', 'Tokyo'], emoji: '🗼' },
  { q: 'Where are the Great Pyramids?', a: 'Egypt', wrong: ['India', 'Mexico', 'China'], emoji: '🔺' },
  { q: 'Where is the Statue of Liberty?', a: 'New York', wrong: ['London', 'Sydney', 'Paris'], emoji: '🗽', level: 2 },
  { q: 'The Great Wall is in which country?', a: 'China', wrong: ['Japan', 'India', 'Russia'], emoji: '🧱', level: 2 },
  { q: 'Where is the Brihadeeswarar Temple?', a: 'Thanjavur', wrong: ['Madurai', 'Mysuru', 'Varanasi'], emoji: '🛕', level: 2 },
  { q: 'Where is the Sydney Opera House?', a: 'Australia', wrong: ['Canada', 'Brazil', 'Spain'], emoji: '🎭', level: 3 },
  { q: 'Where is the Gateway of India?', a: 'Mumbai', wrong: ['Chennai', 'Kolkata', 'Delhi'], emoji: '🏛️', level: 3 },
  { q: 'Where is Machu Picchu?', a: 'Peru', wrong: ['Chile', 'Egypt', 'Greece'], emoji: '⛰️', level: 3 },
];

export const INDIA_GK: BankItem[] = [
  { q: 'What is India’s national animal?', a: 'Tiger', wrong: ['Lion', 'Elephant', 'Peacock'], emoji: '🐅' },
  { q: 'What is India’s national bird?', a: 'Peacock', wrong: ['Parrot', 'Crow', 'Eagle'], emoji: '🦚' },
  { q: 'What is India’s national flower?', a: 'Lotus', wrong: ['Rose', 'Jasmine', 'Sunflower'], emoji: '🪷' },
  { q: 'How many colours are in India’s flag (not counting the wheel)?', a: 'Three', wrong: ['Two', 'Four', 'Five'], emoji: '🇮🇳' },
  { q: 'When is India’s Independence Day?', a: '15 August', wrong: ['26 January', '2 October', '14 November'], emoji: '🎉', level: 2 },
  { q: 'Who wrote India’s national anthem?', a: 'Rabindranath Tagore', wrong: ['Mahatma Gandhi', 'Subramania Bharati', 'Jawaharlal Nehru'], emoji: '🎶', level: 2 },
  { q: 'When is Republic Day?', a: '26 January', wrong: ['15 August', '5 September', '14 November'], emoji: '🏛️', level: 2 },
  { q: 'Which festival is called the festival of lights?', a: 'Deepavali', wrong: ['Pongal', 'Holi', 'Onam'], emoji: '🪔', level: 1 },
  { q: 'Pongal is mainly a festival of…', a: 'Harvest', wrong: ['Rain', 'Snow', 'Spring flowers'], emoji: '🌾', level: 2 },
  { q: 'Who is known as the Missile Man of India?', a: 'A. P. J. Abdul Kalam', wrong: ['C. V. Raman', 'Vikram Sarabhai', 'Homi Bhabha'], emoji: '🚀', level: 3 },
  { q: 'Who wrote the Thirukkural?', a: 'Thiruvalluvar', wrong: ['Avvaiyar', 'Kambar', 'Bharathiyar'], emoji: '📜', level: 3 },
];

// ---------- logic ----------

export const LOGIC_PUZZLES: BankItem[] = [
  { q: 'All cats have tails. Tom is a cat. So…', a: 'Tom has a tail', wrong: ['Tom is a dog', 'Tom has no tail', 'Tom can fly'], emoji: '🐱' },
  { q: 'If today is Monday, what day is tomorrow?', a: 'Tuesday', wrong: ['Sunday', 'Wednesday', 'Friday'], emoji: '📅' },
  { q: 'Asha is taller than Bala. Bala is taller than Chitra. Who is shortest?', a: 'Chitra', wrong: ['Asha', 'Bala', 'They are the same'], emoji: '📏', level: 2 },
  { q: 'A robot repeats "step, turn" 3 times. How many steps does it take?', a: '3', wrong: ['6', '1', '9'], emoji: '🤖', level: 2 },
  { q: 'IF it rains THEN take an umbrella. It is raining. What do you do?', a: 'Take an umbrella', wrong: ['Wear sunglasses', 'Go swimming', 'Nothing'], emoji: '☔', level: 2 },
  { q: 'What is 101 in binary as a normal number?', a: '5', wrong: ['3', '101', '6'], emoji: '💻', level: 3, explain: 'Binary 101 = 4 + 0 + 1 = 5.' },
  { q: 'A loop runs 4 times and adds 5 each time, starting at 0. The result?', a: '20', wrong: ['9', '45', '4'], emoji: '🔁', level: 3 },
  { q: 'Which comes next: 2, 4, 8, 16, …', a: '32', wrong: ['18', '24', '20'], emoji: '🔢', level: 2 },
  { q: 'Which comes next: 1, 1, 2, 3, 5, 8, …', a: '13', wrong: ['11', '10', '16'], emoji: '🌀', level: 3, explain: 'Each number is the sum of the two before it (Fibonacci).' },
];
