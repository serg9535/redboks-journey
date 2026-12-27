import test from 'node:test';
import assert from 'node:assert/strict';
import * as progress from '../src/data/progress.js';
import { getCharacterScales, setCharacterScale } from '../src/data/settings.js';
import { RIPE_STAGE } from '../src/data/garden.js';
import { reviewOrder } from '../src/data/learning.js';
import { secretPassage } from '../src/data/secrets.js';
import { BIOMES } from '../src/data/vocab.js';
import { biomeMap } from '../src/data/maps.js';
import { findPath } from '../src/world/pathfinding.js';
import { clockEnglish, clockLabel, DAY_EVENTS, DAY_PERIODS } from '../src/data/time.js';
import { FogOfWar } from '../src/world/FogOfWar.js';

function storage() {
  const data = new Map();
  globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key) };
  return data;
}

test('three boss clears grow each planted crop; old clears, time and collecting do not', () => {
  storage();
  progress.markBossDefeated('forest');
  progress.setPlot(0, { crop: 'tomato', stage: 0 });
  progress.setPlot(1, { crop: 'carrot', stage: 1, watered: true });
  assert.equal(progress.getPlot(0).stage, 0);
  assert.equal(progress.harvestPlot(0), null);
  for (let stage = 1; stage <= 3; stage++) {
    progress.markBossDefeated('forest');
    assert.equal(progress.getPlot(0).stage, stage);
    assert.equal(progress.getPlot(1).stage, Math.min(3, stage + 1));
  }
  assert.equal(progress.getPlot(1).watered, false);
  assert.equal(progress.harvestPlot(0), 'tomato');
  assert.equal(progress.harvestPlot(0), null);
  assert.equal(progress.getPlants().bag.tomato, 1);
  assert.ok(progress.getHarvested().has('tomato'));
  progress.markBossDefeated('cave');
  assert.equal(progress.getPlot(1).stage, RIPE_STAGE);
});

test('legacy garden migrates all stages without losing ripe crops', () => {
  const data = storage();
  data.set('redbok_garden', JSON.stringify({ 0: { crop: 'tomato', stage: 0 }, 1: { crop: 'carrot', stage: 1 }, 2: { crop: 'melon', stage: 2 } }));
  assert.equal(progress.getPlot(0).stage, 1);
  assert.equal(progress.getPlot(1).stage, 2);
  assert.equal(progress.getPlot(2).stage, 3);
  assert.equal(progress.harvestPlot(2), 'melon');
  progress.markBossDefeated('forest');
  assert.equal(progress.getPlot(0).stage, 2);
  assert.equal(progress.getPlot(1).stage, 3);
});

test('plant placement conserves ownership when replacing, moving and returning', () => {
  storage();
  for (const [i, crop] of ['tomato', 'carrot', 'tomato'].entries()) {
    progress.setPlot(i, { crop, stage: 3 }); progress.harvestPlot(i);
  }
  assert.equal(progress.placePlant('table', 'tomato'), true);
  assert.equal(progress.placePlant('table', 'tomato'), true);
  assert.equal(progress.getPlants().bag.tomato, 1);
  assert.equal(progress.placePlant('bookshelf', 'tomato'), true);
  assert.equal(progress.placePlant('table', 'melon'), false);
  assert.equal(progress.placePlant('table', 'carrot'), true);
  assert.equal(progress.getPlants().bag.tomato, 1);
  assert.equal(progress.placePlant('bookshelf'), true);
  assert.equal(progress.getPlants().bag.tomato, 2);
  assert.equal(progress.placePlant('table'), true);
  assert.equal(progress.getPlants().bag.carrot, 1);
  assert.equal(progress.placePlant('bed', 'tomato'), false);
  progress.resetProgress();
  assert.deepEqual(progress.getPlants(), { bag: {}, placed: {} });
});

test('damaged and unknown garden data does not create phantom plants', () => {
  const data = storage();
  data.set('redbok_garden', '{broken'); assert.equal(progress.getPlot(0), null);
  data.set('redbok_garden', JSON.stringify({ 0: { crop: 'unknown', stage: 3 } }));
  assert.equal(progress.getPlot(0), null);
  data.set('redbok_plants', JSON.stringify({ bag: { tomato: -5, carrot: 1.5, melon: 2, unknown: 10 }, placed: { bed: 'melon', table: 'unknown' } }));
  assert.deepEqual(progress.getPlants(), { bag: { melon: 2 }, placed: {} });
});

test('separate character preferences are bounded, persistent and independent of world zoom', () => {
  const data = storage();
  data.set('redbok_world_zoom', '1.4');
  assert.deepEqual(getCharacterScales(), { player: 1, npc: 1, monster: 1 });
  setCharacterScale('player', 2); setCharacterScale('npc', 0.2); setCharacterScale('monster', 20);
  assert.deepEqual(getCharacterScales(), { player: 2, npc: 0.75, monster: 2 });
  assert.equal(setCharacterScale('all', 2), false);
  assert.equal(setCharacterScale('player', NaN), false);
  assert.equal(data.get('redbok_world_zoom'), '1.4');
  data.set('redbok_character_scales', '{broken');
  assert.equal(getCharacterScales().player, 1);
});

test('review prioritizes mistakes, due words and new words; every word remains available', () => {
  const entries = ['mastered', 'new', 'due', 'hard', 'hard'].map(word => ({ word }));
  const learning = { mastered: { streak: 5, due: 10000 }, due: { streak: 3, due: 1 }, hard: { mistakes: 5, streak: 0, due: 1 } };
  assert.deepEqual(reviewOrder(entries, learning, 100, () => 0.5).map(e => e.word), ['hard', 'due', 'new', 'mastered']);
  storage(); progress.recordAnswer('hard', false);
  assert.equal(progress.getLearning().hard.mistakes, 1);
  for (let i = 0; i < 3; i++) progress.recordAnswer('hard', true);
  assert.equal(progress.getLearning().hard.streak, 3);
});

test('secret caches preserve all mandatory routes across every biome and three variants', () => {
  let found = 0;
  for (const biome of Object.keys(BIOMES)) for (let variant = 0; variant < 3; variant++) {
    const map = biomeMap(biome, variant);
    const original = [...map.layout];
    const secret = secretPassage(map.layout);
    if (!secret) continue;
    found++;
    assert.deepEqual(map.layout, original);
    assert.deepEqual(secretPassage(map.layout), secret);
    for (const tile of [...map.monsterTiles, ...map.chestTiles]) assert.ok(findPath(secret.layout, map.playerStart, tile), `${biome}:${variant} mandatory route`);
    assert.ok(findPath(secret.layout, map.playerStart, secret.approach));
    assert.equal(findPath(secret.layout, map.playerStart, secret.treasure), null);
    const opened = secret.layout.map((line, row) => row === secret.door.row ? line.slice(0, secret.door.col) + '.' + line.slice(secret.door.col + 1) : line);
    assert.ok(findPath(opened, map.playerStart, secret.treasure));
  }
  assert.equal(found, Object.keys(BIOMES).length * 3);
});

test('routine includes lunch, naps, dinner and night; clock language handles twelve and halves', () => {
  for (const word of ['Have lunch', 'Take a nap', 'Have dinner', 'Go to bed', 'Sleep at night']) assert.ok(DAY_EVENTS.some(e => e.english === word));
  for (const e of DAY_EVENTS) assert.ok(DAY_PERIODS.some(p => p.word === e.period));
  assert.equal(clockEnglish(12), "It's twelve o'clock");
  assert.equal(clockEnglish(1, 30), "It's half past one");
  assert.equal(clockLabel(8, 30), '8:30');
});

test('damaged adventure and learning fields are safely restored', () => {
  const data = storage();
  data.set('redbok_adventure', JSON.stringify({ version: 1, biomeKey: 'forest', playerTile: { col: 'x', row: 1 }, visitedTiles: [null, [1, 2], [-1, 3]], defeatedSprites: 'oops', monsterTiles: { bat: null }, mapVariant: -1 }));
  const saved = progress.getAdventure();
  assert.equal(saved.playerTile, undefined);
  assert.equal(saved.mapVariant, undefined);
  assert.deepEqual(saved.visitedTiles, [[1, 2]]);
  assert.deepEqual(saved.monsterTiles, {});
  data.set('redbok_learning', JSON.stringify({ cat: { mistakes: 'x', correct: -2, streak: null }, dog: null }));
  progress.recordAnswer('cat', true);
  assert.equal(progress.getLearning().cat.correct, 1);
  assert.equal(progress.getLearning().cat.streak, 1);
});

function fogScene() {
  const graphics = { rectangles: [], clear() { this.rectangles = []; return this; }, setDepth() { return this; }, fillStyle(color, alpha) { this.alpha = alpha; return this; }, fillRect(x, y, w, h) { this.rectangles.push({ x, y, w, h, alpha: this.alpha }); return this; } };
  const counters = [];
  const scene = { add: { graphics: () => graphics }, events: { once() {} }, tweens: { addCounter(config) { const counter = { stopped: false, stop() { this.stopped = true; }, advance(fraction) { config.onUpdate({ getValue: () => fraction }); } }; counters.push(counter); return counter; } } };
  const objects = [];
  return { scene, layer: { add: o => objects.push(o) }, objects, graphics, counters };
}

test('fog batching preserves reveal radius and visited cells after interrupted fades', () => {
  const adapter = fogScene();
  const layout = Array(20).fill('.'.repeat(32));
  const fog = new FogOfWar(adapter.scene, adapter.layer, layout, [[1, 1]], 2);
  assert.equal(adapter.objects.length, 1);
  assert.equal(fog.tiles[1][1].alpha, 0.5);
  fog.reveal(5, 5, true);
  assert.equal(fog.visitedTiles().length, 26);
  assert.equal(fog.tiles[5][5].alpha, 0);
  assert.equal(fog.tiles[5][8].alpha, 0.9);
  fog.reveal(6, 5); adapter.counters.at(-1).advance(0.5);
  fog.reveal(7, 5); assert.equal(adapter.counters[0].stopped, true);
  adapter.counters.at(-1).advance(1);
  assert.equal(fog.tiles[5][3].alpha, 0.5);
  assert.equal(fog.tiles[5][9].alpha, 0);
  assert.equal(fog.tiles[5][10].alpha, 0.9);
  const restored = new FogOfWar(adapter.scene, adapter.layer, layout, fog.visitedTiles(), 2);
  assert.deepEqual(restored.visitedTiles(), fog.visitedTiles());
  assert.ok(adapter.graphics.rectangles.length < 100, 'Rows of equal alpha should be batched');
});
