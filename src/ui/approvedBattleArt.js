// Review V02: original IDs, learning progression and combat logic stay intact.
import { paintSizedTexture } from './characterArt.js';

export const PROP_MODELS = Object.freeze({
  item_sword:'sword', item_crystal_gun:'crystal-wand', item_blower:'breeze-charm',
  item_berry_gun:'berry-charm', fx_crystal:'fx-crystal', fx_wind:'fx-wind', fx_berry:'fx-berry',
});
export const propKey = name => 'prop-model-' + name;
const PROP_NAMES = Object.freeze({
  item_crystal_gun: { word:'crystal wand', ru:'\u043a\u0440\u0438\u0441\u0442\u0430\u043b\u044c\u043d\u0430\u044f \u043f\u0430\u043b\u043e\u0447\u043a\u0430' },
  item_blower: { word:'breeze charm', ru:'\u0430\u043c\u0443\u043b\u0435\u0442 \u0432\u0435\u0442\u0440\u0430' },
  item_berry_gun: { word:'berry charm', ru:'\u044f\u0433\u043e\u0434\u043d\u044b\u0439 \u0430\u043c\u0443\u043b\u0435\u0442' },
});
export const FOREST_ARENA = 'arena-forest-v02';
// Forest stays in BootScene. Only BattleScene owns the additional scenery.
const arenas = new Map([
  'desert', 'cave', 'winter', 'ocean', 'farm', 'robots', 'colors',
  'food', 'home', 'transport', 'toys', 'clothes', 'actions', 'family',
  'feelings', 'body', 'numbers', 'weather', 'bugs', 'time', 'shapes',
].map(place => [place, 'arena-' + place + '-v01']));

export function prepareArena(scene) {
  // Preload runs after the last battle's display list was destroyed. Never
  // remove a texture from underneath an image during a live style switch.
  scene.optionalArena = arenas.get(scene.locationKey);
  scene.arenaRequested = false;
  for (const key of arenas.values()) {
    if (key !== scene.optionalArena && scene.textures.exists(key)) scene.textures.remove(key);
  }
  requestArena(scene, true);
}

export function requestArena(scene, preloading = false) {
  const key = scene.optionalArena;
  if (!key || scene.arenaRequested || !scene.game.useModel) return;
  scene.arenaRequested = true; // On failure keep the base art until the next fight.
  if (scene.textures.exists(key)) return;
  scene.load.setBaseURL(import.meta.env?.BASE_URL ?? '/');
  scene.load.image(key, 'assets/arena-2.5d/' + scene.locationKey + '-v01.webp');
  if (!preloading) scene.load.start();
}
export function propTexture(textures,useModel,sprite) {
  const name = Object.hasOwn(PROP_MODELS,sprite) ? PROP_MODELS[sprite] : null;
  const key = name ? propKey(name) : null;
  return useModel && key && textures.exists(key) ? key : sprite;
}
export function propAppearance(textures,useModel,sprite,word,ru) {
  const key=propTexture(textures,useModel,sprite);
  const title=key!==sprite && Object.hasOwn(PROP_NAMES,sprite) ? PROP_NAMES[sprite] : {word,ru};
  return {key,...title};
}
export function paintProp(scene,image,sprite) {
  if (!image?.active || !sprite) return;
  paintSizedTexture(image,propTexture(scene.textures,scene.game.useModel,sprite));
}
export function arenaAppearance(textures,useModel,locationKey,pixelKey) {
  const key = locationKey === 'forest' ? FOREST_ARENA : arenas.get(locationKey);
  return useModel && key && textures.exists(key) ? {key,dim:.18} : {key:pixelKey,dim:.3};
}
