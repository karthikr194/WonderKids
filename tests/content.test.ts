import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as older from '../src/data/older';
import type { BankItem } from '../src/sections/bank';
import { courses } from '../src/learning/curriculum';
import { tamilToLatin } from '../src/learning/tamilTranslit';

test('every question bank item has a unique right answer and three different wrong ones', () => {
  for (const [name, bank] of Object.entries(older)) {
    if (!Array.isArray(bank) || !bank.length || typeof bank[0] !== 'object' || Array.isArray(bank[0])) continue;
    for (const item of bank as BankItem[]) {
      assert.ok(!item.wrong.includes(item.a), `${name}: "${item.q}" lists its answer as wrong`);
      assert.ok(new Set(item.wrong).size >= 3, `${name}: "${item.q}" needs three different wrong answers`);
    }
  }
});

test('every Tamil lesson has a transliteration and themed words have a meaning and picture', () => {
  for (const lesson of courses.ta) {
    assert.ok(lesson.transliteration?.trim(), `${lesson.id} has no transliteration`);
    if (lesson.id.startsWith('ta-theme-')) assert.ok(lesson.emoji && lesson.meaning, `${lesson.id} needs an emoji and meaning`);
  }
});

test('Tamil transliteration follows spoken stop voicing', () => {
  const cases: [string, string][] = [['ஆடு', 'aadu'], ['பந்து', 'pandhu'], ['கப்பல்', 'kappal'], ['சிங்கம்', 'singam'], ['குழந்தை', 'kuzhandhai']];
  for (const [ta, latin] of cases) assert.equal(tamilToLatin(ta), latin);
});
