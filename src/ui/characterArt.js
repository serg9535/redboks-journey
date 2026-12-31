import { deferScaleSwap, trackVocabulary } from './vocabularySheets.js';

// The originals remain authoritative identifiers for quests, combat and saves.
// These optional texture sheets change only the rendering.
export const CHARACTER_FRAME = 320;
export const GUARDIANS = Object.freeze({
  boss_forest: 'forest',
  boss_desert: 'guardian-desert', boss_cave: 'guardian-cave', boss_winter: 'guardian-winter',
  boss_robots: 'guardian-robots', boss_ocean: 'guardian-ocean', boss_farm: 'guardian-farm',
  boss_colors: 'guardian-colors', boss_food: 'guardian-food', boss_home: 'guardian-home',
  boss_transport: 'guardian-transport', boss_toys: 'guardian-toys', boss_clothes: 'guardian-clothes',
  boss_actions: 'guardian-actions', boss_family: 'guardian-family',
  boss_feelings: 'guardian-feelings', boss_body: 'guardian-body', boss_numbers: 'guardian-numbers',
  boss_weather: 'guardian-weather', boss_bugs: 'guardian-bugs', boss_time: 'guardian-time',
  boss_shapes: 'guardian-shapes',
});
const TIDE_MODELS = Object.freeze({
  ocean_00: 'ocean-shark', ocean_02: 'ocean-jellyfish', ocean_03: 'ocean-octopus',
  ocean_04: 'ocean-coral', ocean_05: 'ocean-fish',
  food_01: 'food-banana', food_02: 'food-egg', food_03: 'food-milk',
  food_04: 'food-cake', food_05: 'food-carrot',
});
const FROST_MODELS = Object.freeze({
  winter_00: 'winter-snowman', winter_01: 'winter-penguin', winter_02: 'winter-snowflake',
  winter_03: 'winter-bear', winter_04: 'winter-ice', winter_05: 'winter-fox',
  home_00: 'home-ball', home_01: 'home-cup', home_02: 'home-bed', home_05: 'home-chair',
});
const DUNE_MODELS = Object.freeze({
  desert_00: 'desert-sand', desert_01: 'desert-scorpion', desert_02: 'desert-sun',
  desert_03: 'desert-rock', desert_04: 'desert-cactus', desert_05: 'desert-wind',
  cave_00: 'cave-rock', cave_01: 'cave-bat', cave_02: 'cave-crystal', cave_03: 'cave-spider',
  cave_04: 'cave-troll', cave_05: 'cave-mole', cave_06: 'cave-worm',
});
const PLAYROOM_MODELS = Object.freeze({
  toys_00: 'toys-balloon', toys_01: 'toys-doll', toys_02: 'toys-kite',
  toys_04: 'toys-block', toys_05: 'toys-puzzle', toys_06: 'toys-drum',
  clothes_00: 'clothes-hat', clothes_01: 'clothes-shirt', clothes_02: 'clothes-dress',
  clothes_04: 'clothes-socks', clothes_05: 'clothes-coat', clothes_06: 'clothes-trousers',
  clothes_07: 'clothes-skirt',
});
const MOBILITY_MODELS = Object.freeze({
  transport_00: 'transport-car', transport_01: 'transport-bus', transport_02: 'transport-train',
  transport_03: 'transport-bike', transport_04: 'transport-boat',
  transport_06: 'transport-stop', transport_07: 'transport-go',
  robots_01: 'robots-shield', robots_02: 'robots-wing', robots_03: 'robots-antenna',
  robots_04: 'robots-rocket', robots_05: 'robots-laser',
});
const GARDEN_MODELS = Object.freeze({
  bugs_01: 'bugs-ladybug', bugs_02: 'bugs-bee', bugs_03: 'bugs-grasshopper',
  bugs_04: 'bugs-dragonfly', bugs_05: 'bugs-caterpillar', bugs_06: 'bugs-ant',
  weather_00: 'weather-sun', weather_02: 'weather-rain', weather_03: 'weather-wind',
  weather_04: 'weather-rainbow', weather_05: 'weather-lightning',
});
const CLASSROOM_MODELS = Object.freeze({
  shapes_00: 'shapes-circle', shapes_01: 'shapes-square', shapes_02: 'shapes-triangle',
  shapes_03: 'shapes-rectangle', shapes_04: 'shapes-star', shapes_05: 'shapes-heart',
  time_01: 'time-watch', time_02: 'time-hourglass', time_03: 'time-calendar',
  time_04: 'time-morning', time_05: 'time-afternoon', time_06: 'time-evening', time_07: 'time-night',
});
export const CHARACTER_MODELS = Object.freeze({
  ...GUARDIANS,
  npc_elder: 'elder', npc_merchant: 'merchant', npc_rabbit: 'rabbit',
  npc_bee: 'bee', npc_butterfly: 'butterfly', npc_melon: 'melon',
  forest_00: 'sprout', forest_01: 'mushroom', forest_04: 'leaf',
  forest_02: 'forest-bat', forest_03: 'forest-tree', forest_05: 'forest-bee', forest_06: 'forest-berry',
  farm_00: 'farm-cat', farm_01: 'farm-dog', farm_03: 'farm-pig', farm_04: 'farm-duck', farm_05: 'farm-horse',
  farm_02: 'cow', ocean_01: 'crab', robots_00: 'robot',
  ...TIDE_MODELS,
  ...FROST_MODELS,
  ...DUNE_MODELS,
  ...PLAYROOM_MODELS,
  ...MOBILITY_MODELS,
  ...GARDEN_MODELS,
  ...CLASSROOM_MODELS,
  food_00: 'trail-apple', home_03: 'trail-lamp', transport_05: 'trail-plane',
  toys_07: 'trail-windup', bugs_00: 'trail-skipper',
  weather_01: 'keepsake-cloud', time_00: 'keepsake-clock', toys_03: 'keepsake-teddy',
  clothes_03: 'keepsake-shoes', home_04: 'keepsake-book',
  pet_puppy: 'puppy', pet_kitten: 'kitten', pet_chick: 'chick',
  npc_teacher: 'teacher',
});
const FRAMES = Object.freeze({ front: 0, left: 1, back: 2, right: 3, idle: 4, listening: 5, happy: 6 });
export const characterKey = name => 'character-model-' + name;
const PET_MODELS = new Set(['puppy', 'kitten', 'chick']);
const ISLAND_MODELS = new Set(['cow', 'crab', 'robot', 'trail-apple', 'trail-lamp',
  'trail-plane', 'trail-windup', 'trail-skipper', 'keepsake-cloud', 'keepsake-clock',
  'keepsake-teddy', 'keepsake-shoes', 'keepsake-book',
  'forest-bat', 'forest-tree', 'forest-bee', 'forest-berry',
  'farm-cat', 'farm-dog', 'farm-pig', 'farm-duck', 'farm-horse',
  ...Object.values(TIDE_MODELS), ...Object.values(FROST_MODELS), ...Object.values(DUNE_MODELS),
  ...Object.values(PLAYROOM_MODELS), ...Object.values(MOBILITY_MODELS), ...Object.values(GARDEN_MODELS),
  ...Object.values(CLASSROOM_MODELS)]);
export const characterFrameSize = name => PET_MODELS.has(name) ? 160 : ISLAND_MODELS.has(name) ? 224 : CHARACTER_FRAME;
const DIRECTION_ONLY = new Set(['sprout','mushroom','leaf','teacher',
  ...Object.values(GUARDIANS), ...PET_MODELS, ...ISLAND_MODELS]);
export const characterFrameCount = name => DIRECTION_ONLY.has(name) ? 4 : 7;

const vocabulary = new Map(Object.entries(CHARACTER_MODELS)
  .filter(([, name]) => ISLAND_MODELS.has(name))
  .map(([sprite, name]) => [sprite, {
    sprite, name, key: characterKey(name), size: characterFrameSize(name), count: characterFrameCount(name),
  }]));
export const isVocabularyModel = sprite => vocabulary.has(sprite);

export function characterArt(textures, useModel, sprite, pose = 'front') {
  const name = Object.hasOwn(CHARACTER_MODELS, sprite) ? CHARACTER_MODELS[sprite] : null;
  if (!useModel || !name) return { key: sprite, frame: undefined };
  const key = characterKey(name);
  if (!textures.exists(key)) return { key: sprite, frame: undefined };
  const texture = textures.get(key);
  const wanted = Object.hasOwn(FRAMES, pose) && FRAMES[pose] < characterFrameCount(name) ? FRAMES[pose] : 0;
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

// Static lesson and inventory images use the same safe art lookup as the map.
export function characterImage(scene, x, y, sprite, pose = 'front') {
  const { key, frame } = characterArt(scene.textures, scene.game.useModel, sprite, pose);
  const image = scene.add.image(x,y,key,frame);
  trackVocabulary(scene, image, vocabulary.get(sprite), pose, paintCharacter);
  return image;
}
export function setCharacterTexture(scene, image, sprite, pose = 'front') {
  const { key, frame } = characterArt(scene.textures, scene.game.useModel, sprite, pose);
  image.setTexture(key,frame);
  trackVocabulary(scene, image, vocabulary.get(sprite), pose, paintCharacter);
  return image;
}

// Preserve current display scale (including user scaling and tweens), position,
// depth and interaction. A missing sheet never hides the original character.
export function paintSizedTexture(image, key, frame) {
  if (!image?.active || !key) return;
  if (image.texture.key === key && (frame === undefined || String(image.frame.name) === String(frame))) return;
  const oldSize = Math.max(image.width, image.height);
  const sx = image.scaleX, sy = image.scaleY;
  image.setTexture(key, frame);
  const newSize = Math.max(image.width, image.height);
  if (oldSize && newSize) image.setScale(sx*oldSize/newSize, sy*oldSize/newSize);
}

export function paintCharacter(scene, image, sprite, pose = 'front') {
  if (!image?.active || !sprite) return;
  const { key, frame } = characterArt(scene.textures, scene.game.useModel, sprite, pose);
  const model = vocabulary.get(sprite);
  trackVocabulary(scene, image, model, pose, paintCharacter);
  if (model && image.texture.key !== key && deferScaleSwap(scene, image)) return;
  paintSizedTexture(image,key,frame);
}
