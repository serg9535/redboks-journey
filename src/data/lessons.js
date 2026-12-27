import { getLocation } from './locations.js';
import { reviewOrder } from './learning.js';
import {
  addStars, getLearning, getLesson, isIntroduced, markIntroduced, markRehearsed,
  rehearsedSprites, saveLesson,
} from './progress.js';

// Keep sprite IDs in the checkpoint. Localised text and images come from the current biome.
export function newLesson(biomeKey, kind = 'full', target = null) {
  const all = getLocation(biomeKey, 0).words.map(entry => entry.sprite);
  let sprites = all;
  if (kind === 'welcome') sprites = all.slice(0, 1);
  if (kind === 'pair') {
    const first = 1 + 2 * Math.floor((all.indexOf(target) - 1) / 2);
    sprites = all.slice(first, first + 2);
  }
  return { biomeKey, kind, target, sprites, stage: 'cards', index: 0, rounds: [], round: 0, matched: [], reward: 0 };
}

export function lessonWords(lesson) {
  const { words } = getLocation(lesson.biomeKey, 0);
  return lesson.sprites.map(sprite => words.find(w => w.sprite === sprite));
}

function valid(saved, key, all) {
  if (saved?.biomeKey !== key || !['cards','practice','done'].includes(saved.stage)) return false;
  if (saved.kind !== 'full' && (key !== 'forest' || !['welcome','pair'].includes(saved.kind))) return false;
  if (saved.kind === 'pair' && !all.slice(1).includes(saved.target)) return false;
  if (saved.kind !== 'pair' && saved.target !== null) return false;
  const { sprites } = newLesson(key, saved.kind, saved.target);
  if (!Array.isArray(saved.sprites) || saved.sprites.length !== sprites.length ||
    !sprites.every((s, i) => s === saved.sprites[i])) return false;
  if (!Number.isInteger(saved.index) || saved.index < 0 || saved.index >= sprites.length) return false;
  if (saved.stage === 'cards') return true;
  const rounds = saved.rounds;
  if (!Array.isArray(rounds) || rounds.length !== (saved.kind === 'full' ? Math.ceil(sprites.length/3) : sprites.length)) return false;
  if (!rounds.every(r => Array.isArray(r) && r.length === (saved.kind === 'full' ? Math.min(3,sprites.length) : 1)
    && new Set(r).size === r.length && r.every(s => sprites.includes(s)))) return false;
  if (!sprites.every(s => rounds.some(r => r.includes(s)))) return false;
  if (saved.stage === 'done') return saved.round === rounds.length && [0,3].includes(saved.reward);
  return Number.isInteger(saved.round) && saved.round >= 0 && saved.round < rounds.length &&
    Array.isArray(saved.matched) && saved.matched.length < rounds[saved.round].length &&
    new Set(saved.matched).size === saved.matched.length &&
    saved.matched.every(s => rounds[saved.round].includes(s));
}

export function entryLesson(key) {
  const { words } = getLocation(key, 0);
  if (!words.length) return null;
  const saved = getLesson();
  if (valid(saved, key, words.map(w => w.sprite))) return saved;
  if (isIntroduced(key)) return null;
  if (key !== 'forest') return newLesson(key);
  return rehearsedSprites().has(words[0].sprite) ? null : newLesson(key, 'welcome');
}

export function encounterLesson(key, sprite) {
  if (key !== 'forest' || isIntroduced(key) || rehearsedSprites().has(sprite)) return null;
  if (!getLocation(key, 0).words.slice(1).some(w => w.sprite === sprite)) return null;
  return newLesson(key, 'pair', sprite);
}

export function beginPractice(lesson) {
  const order = reviewOrder(lessonWords(lesson), getLearning()).map(w => w.sprite);
  const rounds = [];
  const count = lesson.kind === 'full' ? 3 : 1;
  for (let i=0; i<order.length; i+=count) rounds.push(order.slice(i,i+count));
  const last = rounds.at(-1);
  last.push(...order.filter(s => !last.includes(s)).slice(0, count-last.length));
  Object.assign(lesson, { stage:'practice', rounds, round:0, matched:[], reward:0 });
  saveLesson(lesson);
  return lesson;
}

export function finishRound(lesson) {
  if (lesson.stage !== 'practice') return;
  lesson.matched = [];
  lesson.round++;
  if (lesson.round === lesson.rounds.length) {
    lesson.stage = 'done';
    lesson.sprites.forEach(markRehearsed);
    const seen = rehearsedSprites();
    const complete = getLocation(lesson.biomeKey, 0).words.every(w => seen.has(w.sprite));
    if (lesson.kind === 'full' || (complete && !isIntroduced(lesson.biomeKey))) {
      markIntroduced(lesson.biomeKey);
      lesson.reward = 3;
      addStars(3);
    }
  }
  saveLesson(lesson);
}
