# WonderKids 🎈

A playful learning app for children aged 2–12. React 19 + TypeScript + Vite + Tailwind CSS 4, installable as a PWA and fully usable offline after the first visit. Progress is saved on the device.

## Learning sections

| Section | What's inside |
| --- | --- |
| 🧸 **Tiny Tots** (2–4) | No reading needed: Balloon Pop, Peekaboo, Tap & Count, drag-and-drop Shape Sorter, Finger Paint |
| 🖍️ **Art Studio** | Trace & Draw (lines, shapes, then whole pictures), Colouring Book, Colour by Number, Trace Letters, Finger Paint |
| 🔍 **Spot & Find** | Spot the Difference, Find the Objects, Which Is Different?, Shadow Match, Close-up |
| 🏆 **Big Kid Challenges** (6+) | Letter tracing with a score, 60-second Math Sprint, Story Order, Spelling Bee keyboard |
| 🪐 **3D Lab** (three.js) | Solar System you can fly around (tap planets, “Find the planet” quiz); 3D Shapes you can spin, with faces, edges and corners lit up and counted; Block Tower – drop blocks to build numbers, tens snap into gold ten-rods |
| 🔊 **Phonics** | Real letter *sounds* (recorded clips, not letter names) with mouth tips; **Word Families** (40 lessons: at, an, it, ap, in … ight, ake); Sound Hunt, Middle Sounds, Rhyme Time, Sound Swap, Count the Sounds; blending and building words; 24 letter teams (sh, ch, ee, igh, oi, air …) and Magic e; Little Books, Real or Silly?, and **Say It!** (Ollie listens) |
| 🔢 **Number Words** | Numbers 0–100 with words and base-ten pictures, **Say the Number** (Ollie listens), number ↔ word matching, spelling number words, word math, "what comes next" in words |
| 📚 **Reading** | Sight words, **Read Aloud** words and sentences (Ollie listens), find the word you hear, fill the gap, picture words |
| 🧮 **Math Fun** | Counting, adding, taking away, more-or-less |
| ⏰ **Time & Calendar** | Reading an analog clock, days, months, seasons, parts of the day |
| 🌍 **My World** | Animal sounds, homes and babies, naming everyday things, opposites |
| 🎨 **Shapes & Colours** | Shapes and their sides, colour names, objects and colour mixing |
| 🧠 **Brain Games** | Memory match, patterns, odd-one-out, riddles |
| 🎮 **Game Zone** (4–12) | Bubble Math Pop, Guess the Word, Word Search, Sentence Builder, Tamil Match |
| 🔬 **Science Lab** (3–12) | Predict-then-test experiments: Sink or Float, Magnets, Circuits (conductors and insulators), Ice–Water–Steam with moving particles, Plant growth |
| ➗ **Math Plus** (7–12) | Times tables to 12 × 12, division, fractions with pie pictures and equal fractions, decimals and percent, place value to lakhs, word problems, area and perimeter |
| ✍️ **English Grammar** (7–12) | Parts of speech, synonyms and antonyms, past tense, plurals, punctuation, vocabulary |
| 🧪 **Science** (6–12) | Plants and animals, the human body, materials and matter, Earth and space, forces and energy |
| 🗺️ **India & the World** (6–12) | Continents and oceans, flags, world capitals, Indian states and capitals, landmarks, Know India |
| 🤖 **Coding & Logic** (5–12) | Robot Coder (program arrows to reach the star), logic puzzles, number patterns |

Most activities have 15 phases (Easy, Medium, Tricky; the drawing and spotting games go up to 24, the 3D Lab has 10). Finishing a phase opens the next one, best stars are kept for each phase, and older children start further on. Finger Paint, the guided lessons, Plant Lab and Ice, Water, Steam are free play. Each section and activity has an age range. A child sees what fits their age give or take three years (a 6-year-old sees content for ages 3–9); what fits exactly is shown first and marked **For you**. A grown-up can change the age or tick **Show all ages** on the home screen. A sticker is awarded every 10 stars.

### Listening ("Ollie listens")

Say It, Read Aloud and Say the Number use the browser's speech recognition (Chrome, Edge, Safari). A grown-up must allow it first, because in Chrome/Edge the audio is sent to Google/Microsoft to be turned into text; WonderKids itself records and keeps nothing. Matching is deliberately forgiving (any recogniser alternative, letter names like "bee", digits or words for numbers, one slip in long words or sentences) – see `src/lib/match.ts`. Where listening isn't available (Firefox, blocked mic, offline, or the grown-up says no) a **grown-up check** lets an adult mark "Said it right" instead.

### Phonics sounds

Every sound is a short clip in `public/audio/phonics/`, and every word, sentence and phrase of the phonics games is a clip in `public/audio/words/`, so they sound the same on every device, even one with no speaking voice. `scripts/phonics-audio/` makes and checks them (see its README; sources and licences in `public/audio/phonics/CREDITS.md`). After adding phonics words, record them and run `node scripts/phonics-audio/index.mjs`; `npm test` fails if one has no recording. Swap in a teacher's recordings any time – same file names.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # type-checks, then builds to dist/
npm run preview
```

## How it's organised

```
src/
  App.tsx, store.ts          app shell, saved profile + progress rules
  sections/                  one file per learning section → list of "modes"
  components/engines/        Quiz, WordBuilder, Explorer, BlendIt, SpeakPractice – reused by every mode
  components/tots, challenge age-specific activities
  components/phonics         word families, sound hunt, little books (content in data/wordFamilies.ts, rounds in lib/phonicsGames.ts)
  components/art, spot       drawing, colouring and spotting activities (pictures in data/pictures.ts)
  lib/phases.ts              how many phases, which are open, how content is spread over them
  three/                     3D Lab (three.js): stage.ts sets up renderer/camera/picking; loaded lazily in its own chunk
  data/                      all content (phonics, reading, world…) – edit these to add content
  lib/                       speech + phoneme clips, listening (listen.ts) and matching (match.ts), tracing scores, sound effects
```

A new quiz is just a function `(level, phase) => QuizQuestion` handed to `<Quiz />`; a new section is a list of modes registered in `src/sections/index.ts`.

## Voice bank (natural speech)

Words, phrases and instructions the app speaks are pre-recorded in `public/audio/voice/{en,ta}/`, listed in `src/learning/voice-bank.json`, and played instead of the device voice (phonics words have their own clips in `public/audio/words/`, which go first):

- English: Kokoro-82M (Apache-2.0), voice `af_heart`.
- Tamil and Hindi use the device's own voice: in the Android app the phone's text-to-speech (Google's Tamil voice is natural; the phone needs Tamil voice data installed), in a browser the best Tamil voice it has, preferring neural ones such as Edge's "Natural" voices. The open Tamil model we tried (Meta MMS) was not clear enough: speech recognition could not make out most single letters and many words, so it is not shipped. Native-speaker recordings can still be added (see *Pictures and pronunciation*).

Every take is transcribed by Whisper and compared with the text. Takes it cannot recognise are not shipped, so those texts use the device voice. To re-record after changing content: `node scripts/voice/collect.mjs > texts.json`, then run `scripts/voice/build.py --only en` (see its header). Existing clips are kept. Sources and licences: `public/audio/voice/CREDITS.md`.

## Guided English, Hindi and Tamil

Choose a language from the home screen. Each course shares a seven-step lesson
player covering introduction, sound, vocabulary, repetition, recognition,
practice and rewards. Tamil compound letters are organised by consonant into
18 units of 12 lessons. The parent dashboard shows completed lessons,
practice accuracy, stars, XP, streaks and suggested review.

The curriculum lives in `src/learning/curriculum.ts`. Preserve lesson IDs when
editing released content because child progress is stored by ID. The existing
`wonderkids:v2` profile and subject stats migrate in place. Switching players
archives the current local profile so children can return to it later.

### Pictures and pronunciation

The original storybook picture library is in `public/learning/pictures/`.
Each picture has a 128px and 208px WebP variant. Legacy activities use the new
art wherever a matching asset is available. A portion of legacy activity art
and some new vocabulary still need picture coverage.

Add reviewed native-speaker recordings to
`public/learning/audio/{en,hi,ta}/{lesson-id}-{kind}.mp3` and include the
root-relative paths in `src/learning/recordings.json`. Supported kinds are
`name`, `sound`, `word` and `sentence`. Record isolated sounds without adding
the English letter name or a trailing vowel. Confirm the recording's licence
and native-speaker review before shipping it.

The draft includes a starter set of attributed Wikimedia Commons recordings.
See [audio credits](public/learning/audio/CREDITS.md) for their sources.
Unrecorded names, words and sentences can play through a matching device
voice. Isolated sounds in the guided course require a recording. When audio is missing, children can continue with the visual
lesson. Repetition is self-guided and does not grade spoken pronunciation.

### Offline and verification

The production service worker caches the app shell and script fonts during
installation. Pictures and audio cache when requested while the worker is
active. Open a lesson and play its clips while online before relying on those
assets offline. Offline device speech depends on installed voices.

```sh
npm ci
npm run lint
npm test
npm run build
npx playwright install chromium
npm run preview
# In a second terminal
npm run test:browser
```

The browser check writes English, Hindi, Tamil and picture-game screenshots to
`artifacts/screenshots/`. GitHub Actions uploads them as a run artifact.
Physical Android testing and native-language curriculum review are pending.

## Android app (APK)

The Android app wraps the same web build with [Capacitor](https://capacitorjs.com/). It uses the
phone's own speech recogniser and text-to-speech (an Android WebView has neither Web Speech API).

Needs JDK 21 and the Android SDK (platform 35); point `ANDROID_HOME` or `android/local.properties` at it.

```bash
npm run apk   # → android/app/build/outputs/apk/debug/app-debug.apk
```

### Signed release build

Put the signing details in `android/keystore.properties` (never commit it or the keystore):

```properties
storeFile=../release-signing/wonderkids-release.jks
storePassword=…
keyAlias=wonderkids
keyPassword=…
```

or set `WONDERKIDS_KEYSTORE`, `WONDERKIDS_KEYSTORE_PASSWORD`, `WONDERKIDS_KEY_ALIAS` and `WONDERKIDS_KEY_PASSWORD`. Then:

```bash
npm run apk:release   # → android/app/build/outputs/apk/release/app-release.apk  (and bundle/release/app-release.aab for Google Play)
```

Keep the keystore and its password backed up: every update must be signed with the same key.
