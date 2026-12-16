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
  assert.equal(guidedLessons.english.length, 4);
  assert.equal(guidedLessons.phonics.map(l => l.focus).join(','), 's,a,t,p,i,n,sat,pin,tap');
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
