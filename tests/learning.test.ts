import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import recordings from '../src/learning/recordings.json';
import { courses, lessonOptions } from '../src/learning/curriculum';
import { emptyCourse, nextLesson, readProgress, recordAttempt, saveProgress } from '../src/learning/progress';
import { mayUseDeviceSpeech, pickVoice } from '../src/learning/voices';

test('required alphabets, matras and Tamil compound matrix are complete', () => {
  assert.equal(courses.en.filter(item => item.id.startsWith('en-abc-')).map(item => item.letter).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  const counts = [
    ['hi-swar-', 13], ['hi-vyanjan-', 33], ['hi-conjuncts-', 4], ['hi-matras-', 10],
    ['ta-uyir-', 12], ['ta-mei-', 18], ['ta-compound-', 216], ['ta-aytham-', 1],
  ] as const;
  const lessons = Object.values(courses).flat();
  for (const [prefix, count] of counts) assert.equal(lessons.filter(item => item.id.startsWith(prefix)).length, count);
  assert.equal(new Set(lessons.map(item => item.id)).size, lessons.length);
  assert.equal(new Set(courses.ta.filter(item => item.id.startsWith('ta-compound-')).map(item => item.letter)).size, 216);
});

test('referenced pictures exist and quiz answers are distinct', () => {
  for (const lesson of Object.values(courses).flat()) {
    if (lesson.picture) {
      for (const size of [128, 208]) assert.ok(existsSync(`public/learning/pictures/${lesson.picture}-${size}.webp`), lesson.picture);
    }
    for (const pictures of lesson.picture ? [false, true] : [false]) {
      const choices = lessonOptions(lesson, pictures);
      assert.equal(choices.length, 3, lesson.id);
      assert.equal(new Set(choices.map(choice => pictures ? choice.picture ?? choice.emoji : choice.letter)).size, 3, lesson.id);
      assert.ok(choices.includes(lesson), lesson.id);
    }
  }
});

test('progression follows the course, awards mastery once, and counts consecutive days', () => {
  const [first, second] = courses.en;
  assert.equal(nextLesson(first), second);
  assert.equal(nextLesson(courses.en.at(-1)!), undefined);
  let result = recordAttempt(emptyCourse(), first, false, false, '2026-11-19');
  result = recordAttempt(result, first, true, false, '2026-11-19');
  assert.equal(result.stars, 0);
  result = recordAttempt(result, first, true, true, '2026-11-19');
  result = recordAttempt(result, first, true, true, '2026-11-20');
  assert.equal(result.stars, 1);
  assert.equal(result.xp, 10);
  assert.equal(result.streak, 2);
  assert.deepEqual(result.lessons[first.id], { attempts: 4, correct: 3, mastered: true });
});

test('course progress persists independently for each child', () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  const progress = { hi: { ...emptyCourse(), current: courses.hi[1].id }, ta: emptyCourse() };
  saveProgress(storage, 'kid-one', progress);
  assert.deepEqual(readProgress(storage, 'kid-two'), {});
  assert.deepEqual(readProgress(storage, 'kid-one'), progress);
});

test('audio fallback requires a matching locale and never substitutes letter names for isolated sounds', () => {
  const en = { lang: 'en-IN', localService: true };
  const hi = { lang: 'hi-IN', localService: false };
  const ta = { lang: 'ta_IN', localService: true };
  assert.equal(pickVoice([en, hi, ta], 'ta-IN', true), ta);
  assert.equal(pickVoice([en, hi], 'hi-IN', false), hi);
  assert.equal(pickVoice([en, hi], 'hi-IN', true), undefined);
  assert.equal(mayUseDeviceSpeech('sound'), false);
  assert.equal(mayUseDeviceSpeech('word'), true);
  assert.equal(mayUseDeviceSpeech('sound', 'ta'), true);
  const plain = { lang: 'ta-IN', localService: true, name: 'Tamil' };
  const natural = { lang: 'ta-IN', localService: false, name: 'Microsoft Pallavi Online (Natural) - Tamil (India)' };
  assert.equal(pickVoice([plain, natural], 'ta-IN', false), natural);
  assert.equal(pickVoice([plain, natural], 'ta-IN', true), plain);
});

test('packaged recordings reference real audio files and existing lessons', () => {
  const ids = new Set(Object.values(courses).flat().map(lesson => lesson.id));
  assert.ok(recordings.length > 0);
  assert.equal(new Set(recordings).size, recordings.length);
  for (const path of recordings) {
    assert.ok(existsSync(`public${path}`), path);
    const match = path.match(/^\/learning\/audio\/(en|hi|ta)\/(.+)-(name|sound|word|sentence)\.mp3$/);
    assert.ok(match && match[2].startsWith(`${match[1]}-`) && ids.has(match[2]), path);
  }
});

// ---------- guided English & phonics lessons (ported from PR #1) ----------
import { guidedKey, guidedLessons, markComplete, readCompleted, writeCompleted } from '../src/data/guidedLessons';
import { PHONEME_BY_GRAPHEME } from '../src/data/phonics';

test('guided lessons: answers are offered, ids unique, blends match their word, sounds are known', () => {
  assert.equal(guidedLessons.english.length, 15);
  assert.equal(guidedLessons.phonics.map(l => l.focus).join(','),
    's,a,t,p,i,n,sat,pin,tap,m,d,g,o,c,e,u,r,h,b,f,l,map,dog,cat,sun,hen,bus,red,leg,hop');
  const all = Object.values(guidedLessons).flat();
  assert.equal(new Set(all.map(l => l.id)).size, all.length);
  for (const lesson of all) {
    assert.ok(lesson.options.includes(lesson.answer), lesson.id);
    assert.equal(new Set(lesson.options).size, lesson.options.length, lesson.id);
    if (lesson.blend) assert.equal(lesson.blend.join(''), lesson.focus, lesson.id);
  }
  for (const lesson of guidedLessons.phonics) {
    for (const unit of lesson.blend ?? [lesson.focus]) assert.ok(PHONEME_BY_GRAPHEME[unit], `${lesson.id}: ${unit}`);
  }
});

test('guided lessons: completion is saved per player, replay does not duplicate, blocked storage is safe', () => {
  const data = new Map<string, string>();
  const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  const mia = guidedKey('mia', 'phonics');
  const sam = guidedKey('sam', 'phonics');

  let done = markComplete([], 'sound-s');
  done = markComplete(done, 'sound-s');
  assert.deepEqual(done, ['sound-s']);
  assert.equal(writeCompleted(store, mia, done), true);
  assert.deepEqual(readCompleted(store, mia, 'phonics'), ['sound-s']);
  assert.deepEqual(readCompleted(store, sam, 'phonics'), []);
  assert.deepEqual(readCompleted(store, guidedKey('mia', 'english'), 'english'), []);

  data.set(mia, JSON.stringify(['sound-s', 'not-a-lesson', 42, 'sound-s']));
  assert.deepEqual(readCompleted(store, mia, 'phonics'), ['sound-s']);
  data.set(mia, '{oops');
  assert.deepEqual(readCompleted(store, mia, 'phonics'), []);

  const blocked = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
  assert.deepEqual(readCompleted(blocked, mia, 'phonics'), []);
  assert.equal(writeCompleted(blocked, mia, ['sound-s']), false);
  assert.equal(writeCompleted(undefined, mia, ['sound-s']), false);
});

// ---------- listening, tracing and phonics clips ----------
import { readdirSync } from 'node:fs';
import { matchSpoken, normalize } from '../src/lib/match';
import { scoreTrace } from '../src/lib/trace';
import { DIGRAPHS, LETTER_SOUNDS } from '../src/data/phonics';
import { ENGLISH_SOUND_CLIPS } from '../src/learning/audio';

test('listening: words, letters, numbers and sentences are matched forgivingly but not loosely', () => {
  assert.equal(normalize('  The CAT, sat! 7 '), 'the cat sat seven');
  assert.equal(matchSpoken({ text: 'cat', kind: 'word' }, ['bat', 'cat']).ok, true);
  assert.equal(matchSpoken({ text: 'cat', kind: 'word' }, ['hat', 'bat']).ok, false); // short words must be exact
  assert.equal(matchSpoken({ text: 'sun', kind: 'word' }, ['son']).ok, true); // sounds the same
  assert.equal(matchSpoken({ text: 'elephant', kind: 'word' }, ['elephent']).ok, true); // one slip in a long word
  assert.equal(matchSpoken({ text: 'b', kind: 'letter' }, ['bee']).ok, true);
  assert.equal(matchSpoken({ text: 'b', kind: 'letter' }, ['dee']).ok, false);
  assert.equal(matchSpoken({ text: '7', kind: 'number' }, ['seven']).ok, true);
  assert.equal(matchSpoken({ text: '21', kind: 'number' }, ['21']).ok, true);
  assert.equal(matchSpoken({ text: '21', kind: 'number' }, ['twelve']).ok, false);
  const r = matchSpoken({ text: 'The dog can run fast.', kind: 'sentence' }, ['the dog can fast']);
  assert.equal(r.ok, true); // one slip allowed in a five-word sentence
  const r2 = matchSpoken({ text: 'The dog can run fast.', kind: 'sentence' }, ['the cat']);
  assert.equal(r2.ok, false);
  assert.ok(r2.missing.includes('dog') && r2.missing.includes('run'));
  assert.equal(matchSpoken({ text: 'cat', kind: 'word' }, []).ok, false);
});

test('tracing: covering the letter scores stars, scribbling outside does not', () => {
  const N = 100;
  const letter = new Uint8Array(N).map((_, i) => (i < 40 ? 1 : 0));
  const wide = new Uint8Array(N).map((_, i) => (i < 50 ? 1 : 0));
  assert.equal(scoreTrace(letter, wide, new Uint8Array(N).map((_, i) => (i < 40 ? 1 : 0))).stars, 3);
  assert.equal(scoreTrace(letter, wide, new Uint8Array(N).map((_, i) => (i < 20 ? 1 : 0))).stars, 0); // half done
  assert.equal(scoreTrace(letter, wide, new Uint8Array(N).fill(1)).stars, 0); // scribbled everywhere
  assert.equal(scoreTrace(letter, wide, new Uint8Array(N)).stars, 0); // nothing drawn
});

test('every phonics sound and every English course sound has a clip', () => {
  const clips = new Set(readdirSync('public/audio/phonics').filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)));
  for (const p of [...LETTER_SOUNDS, ...DIGRAPHS]) assert.ok(clips.has(p.id), `missing clip ${p.id}.mp3`);
  for (const [ipa, id] of Object.entries(ENGLISH_SOUND_CLIPS)) assert.ok(clips.has(id), `${ipa} -> ${id}.mp3`);
  for (const lesson of courses.en.filter(l => l.phoneme)) assert.ok(ENGLISH_SOUND_CLIPS[lesson.phoneme!], `${lesson.id}: ${lesson.phoneme}`);
});

// ---------- 3D lab ----------
import { SOLIDS, build } from '../src/three/solids';
import { placeValue } from '../src/three/BlockTower';

test('3D shapes: the faces, edges and corners we light up match what Ollie says', () => {
  for (const s of SOLIDS) {
    const b = build(s);
    assert.equal(b.faces.length, s.faces, `${s.id} faces`);
    assert.equal(b.edges.length, s.edges, `${s.id} edges`);
    assert.equal(b.corners.length, s.corners, `${s.id} corners`);
  }
});

test('block tower: tens and ones', () => {
  assert.equal(placeValue(7), '7 ones');
  assert.equal(placeValue(1), '1 one');
  assert.equal(placeValue(10), '1 ten');
  assert.equal(placeValue(13), '1 ten and 3 ones');
  assert.equal(placeValue(21), '2 tens and 1 one');
});

// ---------- phases ----------
import type { ReactElement } from 'react';
import { SECTIONS } from '../src/sections';
import { applyPhase, newProfile, phaseCount, phaseTotals, unlockedPhase, upgradeProfile } from '../src/store';
import { groups, levelOfPhase, windowed } from '../src/lib/phases';
import type { QuizQuestion } from '../src/components/engines/Quiz';
import type { BuildItem } from '../src/components/engines/WordBuilder';
import type { SpeakItem } from '../src/components/engines/SpeakPractice';
import type { Level, Profile } from '../src/types';
import { CVC_WORDS, TEAM_WORDS } from '../src/data/phonics';
import { DRAWINGS } from '../src/data/pictures';
import { THINGS } from '../src/data/world';
import { LineTracer } from '../src/lib/trace';
import { DIFFERENCE_PHASES, FIND_PHASES, ODD_SIZES, PLACES, SCENE, differenceScene, findBoard, oddBoard } from '../src/lib/scene';

const kid = newProfile('Mira', 5, '🦁');
type Maker = {
  makeQuestion?: (l: Level, p: number) => QuizQuestion;
  makeItem?: (l: Level, p: number) => BuildItem | SpeakItem;
};

test('every phase of every quiz makes valid questions, with enough different ones for a round', () => {
  let checked = 0;
  for (const section of SECTIONS) {
    for (const mode of section.modes) {
      const total = phaseCount(mode);
      for (let phase = 1; phase <= total; phase++) {
        const level = levelOfPhase(phase, total);
        const where = `${section.id}/${mode.id} phase ${phase}`;
        assert.ok(mode.phaseLabel?.(phase) !== '', where);
        const el = mode.render({ level, phase, theme: section.theme, user: kid, onResult() {}, onExit() {} }) as ReactElement<Maker>;
        const { makeQuestion, makeItem } = el.props;
        const keys = new Set<string>();
        for (let i = 0; i < 150 && makeQuestion; i++) {
          const q = makeQuestion(level, phase);
          keys.add(q.key);
          const ids = q.options.map(o => o.id);
          assert.ok(ids.includes(q.correctId), `${where}: ${q.prompt} has no right answer`);
          assert.equal(new Set(ids).size, ids.length, `${where}: ${q.prompt} repeats an option (${ids})`);
          assert.ok(ids.length >= 2, `${where}: ${q.prompt} needs a choice`);
          assert.ok(!/undefined|NaN/.test(`${q.key}${q.prompt}${q.explain}${ids}`), `${where}: ${q.prompt}`);
        }
        for (let i = 0; i < 150 && makeItem; i++) keys.add(makeItem(level, phase).key);
        if (makeQuestion || makeItem) { checked++; assert.ok(keys.size >= 4, `${where}: only ${keys.size} different questions`); }
      }
    }
  }
  assert.ok(checked > 300, `${checked}`);
});

test('every activity has many phases, unless it is free play', () => {
  for (const s of SECTIONS) for (const m of s.modes) assert.ok(phaseCount(m) === 0 || phaseCount(m) >= 5, `${s.id}/${m.id}`);
});

test('phases: finishing one opens the next, best stars are kept, older children start further on', () => {
  const mode = { id: 'count' };
  assert.equal(unlockedPhase(kid, 'math', mode), 1);
  let p = applyPhase(kid, 'math', 'count', 1, 2);
  assert.equal(unlockedPhase(p, 'math', mode), 2);
  assert.equal(applyPhase(p, 'math', 'count', 1, 1), p);
  p = applyPhase(p, 'math', 'count', 1, 3);
  assert.deepEqual(p.phases, { 'math/count': [3] });
  assert.equal(phaseTotals(p, SECTIONS.find(s => s.id === 'math')!).done, 1);
  assert.equal(unlockedPhase(newProfile('Ana', 7, '🦄'), 'math', mode), 6);
  assert.equal(unlockedPhase(newProfile('Ana', 7, '🦄'), 'math', { ...mode, phases: 10 }), 4);
  assert.equal(unlockedPhase(kid, 'math', { ...mode, openPhases: true }), 15);
});

test('profiles saved before phases existed keep their stars and difficulty', () => {
  const old = { name: 'Sam', age: 4, avatar: '🐼', stickers: [], stats: { math: { xp: 30, streak: 1, correct: 30, attempts: 40 } } } as unknown as Profile;
  const p = upgradeProfile(old);
  assert.equal(p.stats.math.xp, 30);
  assert.equal(p.stats.art.xp, 0);
  assert.equal(unlockedPhase(p, 'math', { id: 'count' }), 6);
  assert.equal(unlockedPhase(p, 'art', { id: 'trace' }), 1);
  // More stars later must not move the starting phase.
  p.stats.math.xp = 90;
  assert.equal(upgradeProfile(p).startPhase!.math, 6);
});

test('phase helpers slide through a list and split it evenly', () => {
  const list = Array.from({ length: 40 }, (_, i) => i);
  assert.deepEqual(windowed(list, 1, 15, 5), [0, 1, 2, 3, 4]);
  assert.deepEqual(windowed(list, 15, 15, 5), [35, 36, 37, 38, 39]);
  assert.deepEqual([...new Set(Array.from({ length: 15 }, (_, i) => windowed(list, i + 1, 15, 5)).flat())], list);
  assert.deepEqual(groups(list, 7).flat(), list);
});

test('blending words are spelled by their units, and every unit has a sound', () => {
  for (const w of [...CVC_WORDS, ...TEAM_WORDS]) {
    for (const u of w.units) assert.ok(PHONEME_BY_GRAPHEME[u], `${w.word}: ${u}`);
    assert.equal(w.units.join(''), w.word);
  }
  const words = [...CVC_WORDS, ...TEAM_WORDS].map(w => w.word);
  assert.equal(new Set(words).size, words.length);
});

// ---------- art and spotting ----------

test('spot the difference: exactly the promised number of differences, all inside the picture', () => {
  const ids = new Set(DRAWINGS.map(d => d.id));
  for (const { sky, ground } of Object.values(PLACES)) for (const id of [...sky, ...ground]) assert.ok(ids.has(id), id);
  DIFFERENCE_PHASES.forEach(([differences, count], i) => {
    for (let t = 0; t < 40; t++) {
      const { items } = differenceScene(i + 1);
      assert.equal(items.length, count);
      assert.equal(items.filter(x => x.change).length, differences);
      for (const x of items) {
        assert.equal(JSON.stringify(x.left) !== JSON.stringify(x.right), !!x.change);
        assert.ok(x.x - x.size / 2 >= -1 && x.x + x.size / 2 <= SCENE.w + 1 && x.y - x.size / 2 >= 0 && x.y + x.size / 2 <= SCENE.h + 1);
      }
    }
  });
});

test('find the objects: everything on the list is on the board, exactly as often as asked', () => {
  assert.equal(new Set(THINGS.map(t => t.name)).size, THINGS.length);
  assert.equal(new Set(THINGS.map(t => t.emoji)).size, THINGS.length);
  FIND_PHASES.forEach(([cols, rows], i) => {
    for (let t = 0; t < 40; t++) {
      const b = findBoard(i + 1);
      assert.equal(b.items.length, cols * rows);
      for (const target of b.targets) assert.equal(b.items.filter(x => x.thing.name === target.thing.name).length, target.count);
    }
  });
});

test('which is different: one picture differs from all the others', () => {
  ODD_SIZES.forEach((n, i) => {
    for (let t = 0; t < 60; t++) {
      const { looks, odd } = oddBoard(i + 1);
      assert.equal(looks.length, n);
      assert.deepEqual(looks.flatMap((l, k) => (JSON.stringify(l) !== JSON.stringify(looks[(odd + 1) % n]) ? [k] : [])), [odd]);
    }
  });
});

test('trace & draw: following the dots finishes the drawing, straying costs stars', () => {
  const dots = Array.from({ length: 21 }, (_, i) => ({ x: i * 5, y: 50 }));
  const good = new LineTracer(dots, 10);
  assert.equal(good.add({ x: 0, y: 52 }, { x: 50, y: 48 }).length, 12);
  assert.ok(good.coverage < 0.7);
  good.add({ x: 50, y: 48 }, { x: 100, y: 50 });
  assert.equal(good.coverage, 1);
  assert.equal(good.stars, 3);
  const messy = new LineTracer(dots, 10);
  messy.add({ x: 0, y: 50 }, { x: 100, y: 50 });
  messy.add({ x: 0, y: 150 }, { x: 100, y: 150 });
  assert.equal(messy.stars, 1);
});

import { recallBoard, recallPhases } from '../src/lib/recall';

test('memory games: every phase has enough tiles, including repeated letters', () => {
  for (const kind of ['order', 'missing', 'places', 'spell'] as const) {
    for (let phase = 1; phase <= recallPhases; phase++) {
      for (let round = 0; round < 3; round++) {
        const { study, choices, answer, hidden } = recallBoard(kind, phase, round);
        const tiles = [...choices];
        for (const value of answer) {
          assert.ok(tiles.includes(value));
          tiles.splice(tiles.indexOf(value), 1);
        }
        if (kind === 'spell') assert.equal(answer.join(''), study[0].name.toUpperCase());
        if (kind === 'missing') assert.equal(answer[0], study[hidden].name);
        if (kind === 'places') assert.deepEqual(choices, study.map(t => t.name));
        if (kind === 'order') assert.deepEqual(answer, study.map(t => t.name));
      }
    }
  }
});

// ---------- phonics: word families, games, recordings ----------

import { readdirSync } from 'node:fs';
import { DIGRAPHS, LETTER_SOUNDS, unitPart, splitUnits } from '../src/data/phonics';
import { FAMILY_WORDS, LITTLE_BOOKS, MAGIC_E, SILLY_WORDS, WORD_FAMILIES } from '../src/data/wordFamilies';
import { PHONICS_SPEECH } from '../src/data/phonicsSpeech';
import { SPOKEN_CLIPS } from '../src/data/spokenClips';
import { clipSlug, playPhoneme, speakSequence, stopSpeaking } from '../src/lib/speech';
import { countRound, huntRound, magicRound, rhymeRound, sameSounds, sillyRound, SOUND_WORDS, swapRound, VOWELS, vowelRound } from '../src/lib/phonicsGames';
import { finishListening, listenOnce } from '../src/lib/listen';

test('every phonics sound, word and phrase has a recording', () => {
  for (const p of [...LETTER_SOUNDS, ...DIGRAPHS]) assert.ok(existsSync(`public/audio/phonics/${p.id}.mp3`), p.id);
  for (const unit of Object.keys(PHONEME_BY_GRAPHEME)) assert.ok(existsSync(`public/audio/phonics/${unitPart(unit).id}.mp3`), unit);
  const files = readdirSync('public/audio/words').map(f => f.replace('.mp3', '')).sort();
  assert.deepEqual([...SPOKEN_CLIPS].sort(), files, 'run node scripts/phonics-audio/index.mjs');
  const wanted = new Set(PHONICS_SPEECH.map(i => clipSlug(i.text)));
  assert.deepEqual([...wanted].filter(slug => !files.includes(slug)), []);
  assert.deepEqual(files.filter(slug => !wanted.has(slug)), [], 'recordings nothing uses');
});

test('word families start with at, an and it, and every word is made of known sounds', () => {
  assert.equal(WORD_FAMILIES.slice(0, 3).map(f => f.rime).join(), 'at,an,it');
  assert.equal(new Set(WORD_FAMILIES.map(f => f.rime)).size, WORD_FAMILIES.length);
  for (const f of WORD_FAMILIES) {
    assert.equal(f.parts.map(p => p.text).join(''), f.rime);
    assert.ok(f.words.length >= 4, f.rime);
    assert.equal(new Set(f.words.map(w => w.word)).size, f.words.length, f.rime);
    assert.equal(new Set(f.words.map(w => w.emoji)).size, f.words.length, `${f.rime}: two words share a picture`);
    for (const w of f.words) assert.equal(w.onset + f.rime, w.word);
    for (const u of [...f.parts.flatMap(p => p.sound ?? []), ...f.words.flatMap(w => splitUnits(w.onset))]) assert.ok(existsSync(`public/audio/phonics/${unitPart(u).id}.mp3`), `${f.rime}: ${u}`);
  }
  for (const w of FAMILY_WORDS) assert.ok(w.units.every(u => PHONEME_BY_GRAPHEME[u]), w.word);
  for (const m of MAGIC_E) assert.equal(`${m.short}e`, m.long);
  const real = new Set(SOUND_WORDS.map(w => w.word));
  for (const units of SILLY_WORDS) assert.ok(units.every(u => PHONEME_BY_GRAPHEME[u]) && !real.has(units.join('')), units.join(''));
  for (const b of LITTLE_BOOKS) assert.equal(new Set(b.options.map(o => o[1])).size, 3, b.title);
});

test('phonics games: one right answer in every round of every phase', () => {
  for (let phase = 1; phase <= 15; phase++) for (let t = 0; t < 150; t++) {
    const rhyme = rhymeRound(phase);
    const rhymes = rhyme.options.filter(o => o.word.endsWith(rhyme.ending));
    assert.equal(rhyme.odd ? rhyme.options.length - rhymes.length : rhymes.length, 1, JSON.stringify(rhyme));
    assert.equal(rhyme.answer, (rhyme.odd ? rhyme.options.find(o => !o.word.endsWith(rhyme.ending)) : rhymes[0])!.word);
    assert.ok(!rhyme.options.some(o => o.word === rhyme.target.word));

    const swap = swapRound(phase);
    assert.deepEqual(swap.from.units.flatMap((u, i) => (u === swap.to.units[i] ? [] : [i])), [swap.at]);
    assert.equal(new Set(swap.options.map(o => o.word)).size, 3);

    const { word, count } = countRound(phase);
    assert.ok(count === word.units.length && count >= 2 && count <= 5, word.word);

    const vowel = vowelRound(phase);
    assert.deepEqual(vowel.word.units.filter(u => VOWELS.includes(u)), [vowel.answer]);
    assert.ok(vowel.vowels.includes(vowel.answer));
    assert.ok(magicRound(phase).pair.long);
    assert.ok(sillyRound(phase).units.length >= 2);

    const hunt = huntRound(phase);
    assert.equal(hunt.items.length, 9, JSON.stringify(hunt));
    assert.equal(hunt.items.filter(i => i.hit).length, 3);
    assert.equal(new Set(hunt.items.map(i => i.emoji)).size, 9);
    for (const i of hunt.items) {
      const known = SOUND_WORDS.find(w => w.word === i.word);
      if (known) assert.equal(known.units.some(u => sameSounds(u, hunt.sound)), i.hit, `${hunt.sound} in ${i.word}`);
    }
  }
});

test('a phonics sound that was interrupted plays again next time, never as a robot word', async () => {
  const played: string[] = [];
  const spoken: string[] = [];
  class FakeAudio {
    currentTime = 0; preload = ''; onended?: () => void; onerror?: () => void;
    constructor(public url: string) {}
    reject?: (e: Error) => void;
    pause() { this.reject?.(new Error('AbortError')); }
    play() { played.push(this.url); return new Promise<void>((_, reject) => { this.reject = reject; setTimeout(() => this.onended?.(), 30); }); }
  }
  const g = globalThis as Record<string, unknown>;
  g.Audio = FakeAudio;
  try {
    void playPhoneme('s', 'sss');
    await new Promise(r => setTimeout(r, 5));
    stopSpeaking();
    await playPhoneme('s', 'sss');
    await speakSequence([{ text: 'sss', sound: 's', onStart: () => spoken.push('s') }, 'cat', 'Try again.']);
    assert.deepEqual(played, ['s', 's', 's'].map(i => `/audio/phonics/${i}.mp3`).concat('/audio/words/cat.mp3', '/audio/words/try-again.mp3'));
    assert.deepEqual(spoken, ['s']);
  } finally { delete g.Audio; }
});

test('listening: uses what was heard even if the browser never gives a final result', async () => {
  let rec!: FakeRecognition;
  class FakeRecognition {
    onresult?: (e: unknown) => void; onend?: () => void; onaudiostart?: () => void; started = false;
    constructor() { rec = this; } // eslint-disable-line @typescript-eslint/no-this-alias
    start() { this.started = true; }
    stop() { this.onend?.(); }
    abort() { this.onend?.(); }
    hear(text: string, isFinal = false) { this.onresult?.({ results: [Object.assign([{ transcript: text, confidence: 1 }], { isFinal })] }); }
  }
  const g = globalThis as Record<string, unknown>;
  g.window = { SpeechRecognition: FakeRecognition };
  try {
    const accept = (heard: string[]) => heard.includes('cat');
    let turn = listenOnce({ accept });
    assert.ok(rec.started, 'must start straight from the tap, or Safari refuses');
    rec.hear('cap');
    rec.hear('cat');
    assert.deepEqual(await turn, { ok: true, alternatives: ['cat', 'cap'] });
    turn = listenOnce({ accept });
    rec.hear('hat');
    finishListening();
    assert.deepEqual(await turn, { ok: true, alternatives: ['hat'] });
    turn = listenOnce({ accept });
    rec.onend?.();
    assert.deepEqual(await turn, { ok: false, reason: 'no-speech' });
  } finally { delete g.window; }
});
