import test from 'node:test';
import assert from 'node:assert/strict';
import { getLocation, BATTLE_KEYS } from '../src/data/locations.js';
import { beginPractice, entryLesson, encounterLesson, finishRound, newLesson } from '../src/data/lessons.js';
import { getStars, isIntroduced, markIntroduced, resetProgress, saveLesson } from '../src/data/progress.js';

const storage = new Map();
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
};
test.beforeEach(() => storage.clear());

test('one listening task then three pairs in any encounter order; only one forest reward', () => {
  const first = entryLesson('forest');
  assert.deepEqual(first.sprites, ['forest_00']);
  saveLesson(first);
  assert.deepEqual(entryLesson('forest'),first);
  assert.equal(isIntroduced('forest'),false);
  finishRound(beginPractice(first));
  assert.equal(entryLesson('forest').stage,'done');
  saveLesson(null);
  assert.equal(entryLesson('forest'),null);
  assert.equal(encounterLesson('forest','forest_00'),null);
  for (const n of [4,5,1]) {
    const sprite = 'forest_0'+n;
    const lesson = beginPractice(encounterLesson('forest',sprite));
    assert.equal(lesson.rounds.length,2);
    finishRound(lesson);
    const restored = entryLesson('forest');
    assert.equal(restored.target,sprite);
    assert.equal(restored.round,1);
    finishRound(restored);
    finishRound(entryLesson('forest'));
    saveLesson(null);
    assert.equal(encounterLesson('forest',sprite),null);
  }
  assert.equal(getStars(),3);
  assert.equal(isIntroduced('forest'),true);
  resetProgress();
  assert.equal(entryLesson('forest').kind,'welcome');
});

test('full lesson restores every card, match, round and reward across all battle biomes', () => {
  for (const key of BATTLE_KEYS) {
    const lesson = newLesson(key);
    const words = getLocation(key,0).words;
    assert.equal(lesson.sprites.length,words.length);
    for (let i=0; i<words.length; i++) {
      saveLesson({...lesson,index:i});
      assert.equal(entryLesson(key).index,i);
    }
    let active = beginPractice(lesson);
    const stars = getStars();
    assert.deepEqual(new Set(active.rounds.flat()),new Set(lesson.sprites));
    for (const round of active.rounds) {
      assert.equal(isIntroduced(key),false);
      active.matched = [round[0]];
      saveLesson(active);
      active = entryLesson(key);
      assert.deepEqual(active.matched,[round[0]]);
      finishRound(active);
      assert.deepEqual(entryLesson(key),active);
    }
    assert.equal(isIntroduced(key),true);
    assert.equal(active.reward,3);
    finishRound(entryLesson(key));
    assert.equal(getStars(),stars+3);
  }
});

test('old saves skip a repeated introduction, corrupt checkpoints cannot block a lesson', () => {
  markIntroduced('forest');
  assert.equal(entryLesson('forest'),null);
  assert.equal(encounterLesson('forest','forest_01'),null);
  const full = newLesson('forest');
  for (const change of [{stage:'practice',rounds:null},{kind:'other'},{index:99},{sprites:['missing']}]) {
    saveLesson({...full,...change});
    assert.equal(entryLesson('forest'),null);
  }
  assert.equal(entryLesson('village'),null);
  assert.equal(entryLesson('desert').kind,'full');
});
