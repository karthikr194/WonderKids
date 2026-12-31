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
      assert.equal(new Set(choices.map(choice => pictures ? choice.picture : choice.letter)).size, 3, lesson.id);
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
    if (w.word !== 'leaf') assert.equal(w.units.join(''), w.word);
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
