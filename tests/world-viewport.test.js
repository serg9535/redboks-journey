import test from 'node:test';
import assert from 'node:assert/strict';
import { worldViewportSize } from '../src/ui/worldViewport.js';
test('world expands to landscape and portrait without stretching', () => {
  assert.deepEqual(worldViewportSize(2048,921), [1423,640]);
  assert.deepEqual(worldViewportSize(412,915), [960,2132]);
  assert.deepEqual(worldViewportSize(960,640), [960,640]);
  assert.deepEqual(worldViewportSize(0,0), [960,640]);
  assert.deepEqual(worldViewportSize(4000,500), [2400,640]);
});
