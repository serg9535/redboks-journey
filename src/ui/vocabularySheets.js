import FilterMode from 'phaser/src/textures/const.js';

// Keep successfully registered sheets for the game's lifetime. Only the
// pending downloads are shared here, independently of Phaser scene loaders.
const games = new WeakMap();

function cacheFor(game) {
  if (games.has(game)) return games.get(game);
  const cache = { pending: new Map(), views: new Map() };
  games.set(game, cache);
  game.events.once('destroy', () => {
    for (const view of cache.views.values()) view.close();
    for (const source of cache.pending.values()) {
      source.onload = source.onerror = null;
      source.removeAttribute('src');
    }
    cache.pending.clear();
    games.delete(game);
  });
  return cache;
}

function live(image, model) {
  return image.active && (image.texture.key === model.sprite || image.texture.key === model.key);
}

function request(cache, game, textures, model) {
  const { key, name, size, count } = model;
  if (cache.pending.has(key)) return;
  const source = new Image();
  cache.pending.set(key, source);
  function finish(ok) {
    if (cache.pending.get(key) !== source) return;
    cache.pending.delete(key);
    source.onload = source.onerror = null;

    if (!game.useModel) {
      for (const view of cache.views.values()) observeStyle(view, false);
      return;
    }
    if (!ok || source.width !== size * count || source.height !== size) return;

    // A restart can adopt a pending request. Never retain the initiating
    // scene or paint a captured image from an earlier question.
    let needed = false;
    for (const view of cache.views.values()) {
      for (const [image, binding] of view.images) {
        if (binding.model === model && live(image, model)) {
          needed = true;
          view.dirty = true;
          break;
        }
      }
    }
    if (!needed) {
      for (const view of cache.views.values()) view.tried.delete(key);
      return;
    }
    if (textures.exists(key)) return;
    try {
      const sheet = textures.addSpriteSheet(key, source, {
        frameWidth: size, frameHeight: size, endFrame: count - 1,
      });
      if (sheet) sheet.setFilter(FilterMode.LINEAR);
    } catch (error) {
      // Parsing can fail after Phaser has inserted the texture.
      if (textures.exists(key) && textures.get(key).source?.[0]?.image === source) textures.remove(key);
      console.warn('Using pixel vocabulary art', key, error);
    }
  }
  source.onload = () => finish(true);
  source.onerror = () => finish(false);
  source.src = (import.meta.env?.BASE_URL ?? '/') + 'assets/characters-2.5d/' + name + '.webp';
}

function observeStyle(view, enabled) {
  if (view.enabled !== enabled) {
    view.enabled = enabled;
    view.dirty = true;
    view.tried.clear();
  }
}

function createView(cache, scene, paint) {
  const { events, game } = scene;
  const images = new Map();
  const view = { images, tried: new Set(), enabled: game.useModel, dirty: false, close };
  cache.views.set(scene, view);
  // Static cards have no update method. Check just the style flag until
  // a sheet arrives, a style changes or a scale tween needs to finish.
  function refresh() {
    observeStyle(view, game.useModel);
    if (!view.dirty) return;
    view.dirty = false;
    for (const [image, { model, pose }] of images) {
      if (live(image, model)) paint(scene, image, model.sprite, pose);
    }
  }
  function close() {
    events.off('postupdate', refresh);
    events.off('shutdown', close);
    events.off('destroy', close);
    for (const image of images.keys()) image.off('destroy', view.forget);
    images.clear();
    cache.views.delete(scene);
  }
  view.forget = image => images.delete(image);
  events.on('postupdate', refresh);
  events.once('shutdown', close);
  events.once('destroy', close);
  return view;
}

// Numeric scale targets (including delayed battle fades) are in units of
// the old source. Perpetual yoyo movement alone must never block a swap.
export function deferScaleSwap(scene, image) {
  const scaling = scene.tweens?.getTweensOf?.(image).some(t =>
    t.data?.some(d => d.key === 'scaleX' || d.key === 'scaleY' || d.key === 'scale'));
  if (!scaling) return false;
  const view = games.get(scene.game)?.views.get(scene);
  if (view) view.dirty = true;
  return true;
}

export function trackVocabulary(scene, image, model, pose, paint) {
  const { game, textures } = scene;
  if (!model) {
    const view = games.get(game)?.views.get(scene);
    if (view?.images.delete(image)) image.off('destroy', view.forget);
    return;
  }
  if (typeof Image === 'undefined') return;
  const cache = cacheFor(game);
  const view = cache.views.get(scene) ?? createView(cache, scene, paint);
  const current = view.images.get(image);
  if (!current) image.once('destroy', view.forget);
  if (current?.model !== model || current.pose !== pose) view.images.set(image, { model, pose });
  observeStyle(view, game.useModel);
  if (!game.useModel || view.tried.has(model.key) || textures.exists(model.key)) return;
  view.tried.add(model.key);
  request(cache, game, textures, model);
}
