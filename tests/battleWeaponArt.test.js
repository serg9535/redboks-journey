import test from 'node:test';
import assert from 'node:assert/strict';
import { BATTLE_WEAPON_ART as art, projectileSize, projectileBurstScale } from '../src/ui/battleWeaponArt.js';

test('held weapons remain smaller than 40% of the 200px hero and projectiles below 25%', () => {
  assert.ok(art.playerHeld <= 200 * .4 && art.bossHeld <= 200 * .4);
  assert.ok(projectileSize(false) <= 200 * .25);
  assert.ok(projectileSize(true) <= 200 * .25);
  assert.ok(projectileSize(true) > projectileSize(false));
});

test('burst is capped independent of source asset dimensions and cannot inflate a raw placeholder', () => {
  for (const [width, height] of [[512, 512], [320, 960], [128, 64]]) {
    for (const big of [false, true]) {
      const max = Math.max(width, height);
      const scale = projectileSize(big) / max;
      const burstScale = projectileBurstScale({ width, height, scale });
      assert.ok(burstScale >= scale && burstScale * max <= art.maxBurst + 1e-8);
    }
    assert.ok(projectileBurstScale({ width, height, scale: 1 }) * Math.max(width, height) <= art.maxBurst + 1e-8);
  }
});
