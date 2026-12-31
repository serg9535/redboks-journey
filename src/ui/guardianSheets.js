import Phaser from 'phaser';
import { GUARDIANS, characterKey, characterFrameSize, characterFrameCount } from './characterArt.js';

// World and Battle share the game's texture manager. Pin the key from preload
// through shutdown (including pause/sleep), but fetch only for an actual boss.
const caches = new WeakMap();

function discardUnused(cache, textures) {
  for (const [key, slot] of cache) {
    if (slot.users) continue;
    cache.delete(key);
    if (slot.pending) {
      const image = slot.pending;
      slot.pending = image.onload = image.onerror = null;
      image.removeAttribute('src');
    }
    // Never evict an existing/replaced texture owned by another loader.
    if (slot.sheet && textures.exists(key) && textures.get(key) === slot.sheet) textures.remove(key);
  }
}

export function prepareGuardian(scene, sprite) {
  const { game, textures, events } = scene;
  if (!Object.hasOwn(GUARDIANS, sprite)) return;
  if (!caches.has(game)) {
    const cache = new Map();
    caches.set(game, cache);
    // Game teardown destroys the scenes but has no following poststep.
    game.events.once('destroy', () => discardUnused(cache, textures));
  }
  const cache = caches.get(game);
  const name = GUARDIANS[sprite], key = characterKey(name);
  const slot = cache.get(key) ?? { sprite, name, key, users: 0 };
  cache.set(key, slot);
  slot.users++;
  slot.failed = false;
  scene.guardianSheet = slot;
  discardUnused(cache, textures);

  function release() {
    events.off('shutdown', release);
    events.off('destroy', release);
    scene.guardianSheet = null;
    slot.users--;
    // scene.start stops and starts in one step. Let the next preload claim
    // even an in-flight sheet before dropping the last reference.
    if (!slot.users) game.events.once('poststep', () => discardUnused(cache, textures));
  }
  events.once('shutdown', release);
  events.once('destroy', release);
}

export function requestGuardian(scene, sprite) {
  const slot = scene.guardianSheet;
  if (!slot || slot.sprite !== sprite) return;
  const { game, textures } = scene;
  if (!game.useModel) {
    slot.failed = false; // Retry on a fresh model toggle or a new scene.
    return;
  }
  const { key, name } = slot;
  if (slot.pending || slot.failed || textures.exists(key)) return;

  // Like heroStyle, use an independent Image. Scene loaders reset on restart.
  // Completion only populates the cache. Normal painting picks the live pose.
  const image = slot.pending = new Image();
  const size = characterFrameSize(name), count = characterFrameCount(name);
  function finish(ok) {
    if (slot.pending !== image) return;
    slot.pending = image.onload = image.onerror = null;
    if (!slot.users || !game.useModel || textures.exists(key)) return;
    slot.failed = true;
    if (!ok || image.width !== size * count || image.height !== size) return;
    try {
      slot.sheet = textures.addSpriteSheet(key, image, { frameWidth: size, frameHeight: size, endFrame: count - 1 });
      if (!slot.sheet) return;
      slot.sheet.setFilter(Phaser.Textures.FilterMode.LINEAR);
      slot.failed = false;
    } catch (error) {
      // Registration may have inserted the source before parsing failed.
      if (textures.exists(key) && textures.get(key).source?.[0]?.image === image) textures.remove(key);
      console.warn('Using pixel guardian', key, error);
    }
  }
  image.onerror = () => finish(false);
  image.onload = () => finish(true);
  image.src = (import.meta.env?.BASE_URL ?? '/') + 'assets/characters-2.5d/' + name + '.webp';
}
