import test from 'node:test';
import assert from 'node:assert/strict';
import { WorldCamera, DPAD_RESERVE, HUD_H } from '../src/world/WorldCamera.js';
import { MapGestures } from '../src/world/MapGestures.js';
import { getWorldZoom, setWorldZoom } from '../src/data/settings.js';

// Camera adapter also projects world points using Phaser's zoom/bounds math.
function camera() {
  return {
    zoom: 1,
    setZoom(z) { this.zoom = z; },
    stopFollow() { this.follow = null; },
    removeBounds() { this.bounds = null; },
    centerOn(x, y) { this.center = { x, y }; },
    setBounds(x, y, width, height) { this.bounds = { x, y, width, height }; },
    startFollow(player, round, lx, ly, ox, oy) { this.follow = { player, ox, oy }; },
    project(x, y) {
      const z = this.zoom;
      let cx = this.center?.x;
      let cy = this.center?.y;
      if (this.follow) {
        const b = this.bounds;
        const clamp = (v, lo, hi) => Math.max(lo, Math.min(Math.max(lo, hi), v));
        cx = clamp(this.follow.player.x - this.follow.ox, b.x + 480 / z, b.x + b.width - 480 / z);
        cy = clamp(this.follow.player.y - this.follow.oy, b.y + 320 / z, b.y + b.height - 320 / z);
      }
      return { x: 480 + (x - cx) * z, y: 320 + (y - cy) * z };
    },
  };
}

test('village retains its original full-map view and resets after zooming in', () => {
  const cam = camera();
  const world = new WorldCamera(cam, { x: 360, y: 408 }, 672, 480, 960, 640);
  assert.equal(world.defaultZoom, 760 / 672);
  world.setZoom(world.defaultZoom);
  assert.equal(cam.follow, null);
  assert.equal(cam.bounds, null);
  assert.ok(Math.abs(cam.project(0, 0).x - DPAD_RESERVE) < 0.00001);
  assert.ok(cam.project(0, 0).y >= HUD_H);
  assert.ok(cam.project(672, 480).y <= 640);
  world.setZoom(2);
  assert.ok(cam.follow);
  world.setZoom(world.defaultZoom);
  assert.equal(cam.follow, null);
  assert.equal(cam.bounds, null);
});

test('zoomed village and dungeon keep the hero visible at every corner', () => {
  for (const [w, h] of [[672, 480], [1536, 960], [960, 640]]) {
    for (const z of [0.6, 1, 1.2, 1.8, 2.2]) {
      for (const x of [24, w / 2, w - 24]) {
        for (const y of [24, h / 2, h - 24]) {
          const cam = camera();
          const world = new WorldCamera(cam, { x, y }, w, h, 960, 640);
          world.setZoom(z);
          const screen = cam.project(x, y);
          assert.ok(screen.x >= DPAD_RESERVE && screen.x <= 960, JSON.stringify({ w, h, z, x, y, screen }));
          assert.ok(screen.y >= HUD_H && screen.y <= 640, JSON.stringify({ w, h, z, x, y, screen }));
        }
      }
    }
  }
});

test('large maps retain zoom 1 by default and clamp unsafe values', () => {
  const cam = camera();
  const world = new WorldCamera(cam, { x: 720, y: 480 }, 1536, 960, 960, 640);
  assert.equal(world.defaultZoom, 1);
  assert.equal(world.setZoom(-100), 0.6);
  assert.equal(world.setZoom(100), 2.2);
  assert.equal(world.setZoom(NaN), 2.2);
  assert.equal(world.setZoom(Infinity), 2.2);
  world.setZoom(1);
  assert.ok(cam.follow);
});

test('a small fitting axis stays centered while the other follows', () => {
  const cam = camera();
  const world = new WorldCamera(cam, { x: 336, y: 24 }, 672, 480, 960, 640);
  world.setZoom(1.15);
  const screen = cam.project(336, 240);
  assert.ok(Math.abs(screen.x - 580) < 0.00001);
});

test('one finger tap moves; a drag or UI tap does not', () => {
  const g = new MapGestures();
  const p = { id: 1, x: 300, y: 200 };
  g.down(p, true, 1);
  assert.equal(g.up(p, true), true);
  g.down(p, true, 1);
  p.x += 30;
  assert.equal(g.up(p, true), false);
  g.down(p, false, 1);
  assert.equal(g.up(p, true), false);
  g.down(p, true, 1);
  assert.equal(g.up(p, false), false);
});

for (const order of [[1, 2], [2, 1]]) {
  test(`pinch changes scale and never walks when fingers release ${order}`, () => {
    const g = new MapGestures();
    const a = { id: 1, x: 300, y: 300 };
    const b = { id: 2, x: 400, y: 300 };
    g.down(a, true, 1.2);
    g.down(b, true, 1.2);
    assert.equal(g.pinchZoom(), 1.2);
    b.x = 500;
    assert.equal(g.pinchZoom(), 2.4);
    const points = { 1: a, 2: b };
    assert.equal(g.up(points[order[0]], true), false);
    assert.equal(g.pinchZoom(), null);
    assert.equal(g.up(points[order[1]], true), false);
    g.down(a, true, 1);
    assert.equal(g.up(a, true), true);
  });
}

test('two unmoving fingers cannot become a tap, regardless of release order', () => {
  for (const reverse of [false, true]) {
    const g = new MapGestures();
    const a = { id: 1, x: 300, y: 300 };
    const b = { id: 2, x: 400, y: 300 };
    g.down(a, true, 1);
    g.down(b, true, 1);
    assert.equal(g.up(reverse ? b : a, true), false);
    assert.equal(g.up(reverse ? a : b, true), false);
  }
});

test('a finger on UI cannot participate in a pinch or move the hero', () => {
  for (const order of [[true, false], [false, true]]) {
    const g = new MapGestures();
    const a = { id: 1, x: 96, y: 520 };
    const b = { id: 2, x: 400, y: 300 };
    g.down(a, order[0], 1);
    g.down(b, order[1], 1);
    assert.equal(g.pinchZoom(), null);
    assert.equal(g.up(b, true), false);
    assert.equal(g.up(a, true), false);
  }
});

test('cancel/blur clears gestures; coincident fingers never produce invalid zoom', () => {
  const g = new MapGestures();
  const a = { id: 1, x: 300, y: 300 };
  const b = { id: 2, x: 300, y: 300 };
  g.down(a, true, 1);
  g.down(b, true, 1);
  b.x = 400;
  assert.equal(g.pinchZoom(), null);
  b.x = 500;
  assert.equal(g.pinchZoom(), 2);
  g.reset();
  assert.equal(g.pinchZoom(), null);
  assert.equal(g.up(a, true), false);
});

test('zoom preference survives storage and tolerates missing, invalid or blocked storage', () => {
  const storage = new Map();
  globalThis.localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) };
  try {
    assert.equal(getWorldZoom(), 1);
    setWorldZoom(1.5);
    assert.equal(getWorldZoom(), 1.5);
    for (const value of ['NaN', 'Infinity', '-1', '0', 'garbage']) {
      storage.set('redbok_world_zoom', value);
      assert.equal(getWorldZoom(), 1);
    }
    globalThis.localStorage = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } };
    assert.equal(getWorldZoom(), 1);
    assert.doesNotThrow(() => setWorldZoom(1.2));
  } finally {
    delete globalThis.localStorage;
  }
});
