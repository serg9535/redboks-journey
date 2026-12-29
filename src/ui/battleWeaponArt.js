// Render-only dimensions in the battle's 960x640 coordinate space (Redbok is 200px).
// Never use these dimensions for timing, damage, collision or progression.
export const BATTLE_WEAPON_ART = Object.freeze({
  playerHeld: 72,
  bossHeld: 76,
  projectile: 34,
  largeProjectile: 44,
  burstMultiplier: 1.4,
  maxBurst: 62,
  arcHeight: 18,
  wobble: 8,
});

export function projectileSize(big) {
  return big ? BATTLE_WEAPON_ART.largeProjectile : BATTLE_WEAPON_ART.projectile;
}

// Limit growth even if a future effect starts with an unexpected source size.
export function projectileBurstScale(image) {
  return Math.min(image.scale * BATTLE_WEAPON_ART.burstMultiplier,
    BATTLE_WEAPON_ART.maxBurst / Math.max(image.width, image.height));
}
