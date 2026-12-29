// The originals remain authoritative identifiers for quests, combat and saves.
// These optional texture sheets change only the rendering.
export const CHARACTER_FRAME = 320;
export const CHARACTER_MODELS = Object.freeze({
  npc_elder: 'elder', npc_merchant: 'merchant', npc_rabbit: 'rabbit',
  npc_bee: 'bee', npc_butterfly: 'butterfly', npc_melon: 'melon', boss_forest: 'forest',
});
const FRAMES = Object.freeze({ front: 0, left: 1, back: 2, right: 3, idle: 4, listening: 5, happy: 6 });
export const characterKey = name => 'character-model-' + name;

export function characterArt(textures, useModel, sprite, pose = 'front') {
  const name = Object.hasOwn(CHARACTER_MODELS, sprite) ? CHARACTER_MODELS[sprite] : null;
  if (!useModel || !name) return { key: sprite, frame: undefined };
  const key = characterKey(name);
  if (!textures.exists(key)) return { key: sprite, frame: undefined };
  const texture = textures.get(key);
  const wanted = Object.hasOwn(FRAMES, pose) && !(name === 'forest' && FRAMES[pose] > 3) ? FRAMES[pose] : 0;
  if (texture.has(wanted)) return { key, frame: wanted };
  if (texture.has(0)) return { key, frame: 0 };
  return { key: sprite, frame: undefined };
}

export function faceNearby(tile, playerTile) {
  if (!tile || !playerTile) return 'front';
  const dx = playerTile.col - tile.col, dy = playerTile.row - tile.row;
  if (Math.abs(dx) + Math.abs(dy) > 2 || (!dx && !dy)) return 'front';
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy < 0 ? 'back' : 'front';
}

// Preserve current display scale (including user scaling and tweens), position,
// depth and interaction. A missing sheet never hides the original character.
export function paintCharacter(scene, image, sprite, pose = 'front') {
  if (!image?.active || !sprite) return;
  const { key, frame } = characterArt(scene.textures, scene.game.useModel, sprite, pose);
  if (image.texture.key === key && (frame === undefined || String(image.frame.name) === String(frame))) return;
  const oldSize = Math.max(image.width, image.height);
  const sx = image.scaleX, sy = image.scaleY;
  image.setTexture(key, frame);
  const newSize = Math.max(image.width, image.height);
  if (oldSize && newSize) image.setScale(sx*oldSize/newSize, sy*oldSize/newSize);
}
