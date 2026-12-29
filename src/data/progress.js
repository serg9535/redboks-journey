// Долгий прогресс игрока в localStorage, отдельно от состояния текущего
// захода (defeatedSprites в WorldScene/BattleScene сбрасывается перезагрузкой):
// - introduced — биомы, где уже был этап знакомства со словами (Presentation);
// - learned — спрайты монстров, побеждённых хотя бы раз (Словарик-коллекция);
// - stars — «валюта» за победы/тренировки/сундуки, тратится на шапки;
// - chests — открытые сундуки (`<биом>:<индекс>`), сундук открывается один раз;
// - bosses — биомы, где побеждён Босс (после этого житель биома переезжает в деревню);
// - hats / hat — купленные шапки и надетая сейчас;
// - quests — статус заданий NPC ({id: 'active' | 'done'});
// - garden — грядки огорода ({индекс: {crop, stage}}), harvested — собранные культуры;
// - clears — сколько раз побеждён Босс биома ({биом: n}) → уровень сложности боя;
// - items — купленное снаряжение (оружие), weapon — надетое; potions — {id: количество};
// - records — рекорды мини-игр Арены ({игра: число});
// - mastery — верные ответы по спрайту ({sprite: n}) → звёзды мастерства в Словарике;
// - pets / pet — купленные питомцы и тот, что ходит за Redbok'ом;
// - keys — ключи (расходник), torch — куплен ли факел, doors — открытые двери;
// - daily — ежедневное задание {date, id, count, done};
// - bag — собранное для поручений ({flower_red: n, ...}).
import { getCrop, GROWTH_VERSION, RIPE_STAGE } from './garden.js';

const KEYS = {
  plants: 'redbok_plants',
  adventure: 'redbok_adventure',
  lesson: 'redbok_lesson',
  story: 'redbok_story',
  storyBook: 'redbok_story_book',
  mail: 'redbok_teacher_mail',
  forestRpg: 'redbok_forest_rpg',
  wordQuest: 'redbok_word_quest',
  worldClock: 'redbok_world_clock',
  breakfast: 'redbok_breakfast',
  rehearsed: 'redbok_rehearsed',
  learning: 'redbok_learning',
  mastery: 'redbok_mastery',
  pets: 'redbok_owned_pets',
  pet: 'redbok_pet',
  keys: 'redbok_keys',
  torch: 'redbok_torch',
  doors: 'redbok_doors',
  daily: 'redbok_daily',
  bag: 'redbok_bag',
  clears: 'redbok_biome_clears',
  items: 'redbok_owned_items',
  weapon: 'redbok_weapon',
  potions: 'redbok_potions',
  records: 'redbok_records',
  introduced: 'redbok_introduced_biomes',
  learned: 'redbok_learned_sprites',
  stars: 'redbok_stars',
  chests: 'redbok_opened_chests',
  bosses: 'redbok_defeated_bosses',
  hats: 'redbok_owned_hats',
  hat: 'redbok_worn_hat',
  quests: 'redbok_quests',
  garden: 'redbok_garden',
  harvested: 'redbok_harvested',
  furniture: 'redbok_house_furniture',
  houseTable: 'redbok_house_table',
  trials: 'redbok_cleared_trials',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage недоступен (приватный режим и т.п.) — прогресс просто не сохранится
  }
}

const readSet = (key) => { const value = read(key, []); return new Set(Array.isArray(value) ? value : []); };

export const getHouseFurniture = () => read(KEYS.furniture, null);
export const saveHouseFurniture = (positions) => write(KEYS.furniture, { ...getHouseFurniture(), ...positions });
export const getHouseTable = () => read(KEYS.houseTable, null);
export const saveHouseTable = (table) => write(KEYS.houseTable, table);

function addToSet(key, value) {
  const set = readSet(key);
  if (set.has(value)) return;
  set.add(value);
  write(key, [...set]);
}

export const isIntroduced = (biomeKey) => readSet(KEYS.introduced).has(biomeKey);
export const markIntroduced = (biomeKey) => addToSet(KEYS.introduced, biomeKey);
export const getLesson = () => read(KEYS.lesson, null);
export const getStory = () => read(KEYS.story, null);
export const saveStory = state => write(KEYS.story, state);
export const getBreakfast = () => read(KEYS.breakfast, null);
export const saveBreakfast = state => write(KEYS.breakfast, state);
export const getMail = () => read(KEYS.mail, null);
export const saveMail = state => write(KEYS.mail, state);
export const saveLesson = state => write(KEYS.lesson, state);
export const rehearsedSprites = () => readSet(KEYS.rehearsed);
export const markRehearsed = sprite => addToSet(KEYS.rehearsed, sprite);

export const getLearnedSprites = () => readSet(KEYS.learned);
export const markLearned = (sprite) => addToSet(KEYS.learned, sprite);

export const getStars = () => read(KEYS.stars, 0);
export const addStars = (n) => write(KEYS.stars, Math.max(0, getStars() + n));

export const isChestOpened = (biomeKey, i) => readSet(KEYS.chests).has(`${biomeKey}:${i}`);
export const markChestOpened = (biomeKey, i) => addToSet(KEYS.chests, `${biomeKey}:${i}`);
export const countOpenedChests = (biomeKey) => [...readSet(KEYS.chests)].filter((k) => k.startsWith(`${biomeKey}:`)).length;

export const getDefeatedBosses = () => readSet(KEYS.bosses);
export const getBossEncounters = () => new Set([...readSet(KEYS.storyBook), ...getDefeatedBosses()]);
export const markBossEncounter = key => addToSet(KEYS.storyBook, key);
export const getWorldClock = () => read(KEYS.worldClock, 0);
export const saveWorldClock = value => write(KEYS.worldClock, value);
export const getWordQuest = () => read(KEYS.wordQuest, null);
export const saveWordQuest = state => write(KEYS.wordQuest, state);
export const getForestRpg = () => read(KEYS.forestRpg, {});
export const saveForestRpg = state => write(KEYS.forestRpg, state);
export const isTrialCleared = (id) => readSet(KEYS.trials).has(id);
export const markTrialCleared = (id) => addToSet(KEYS.trials, id);
export function markBossDefeated(biomeKey) {
  const previous = getClears(biomeKey);
  addToSet(KEYS.bosses, biomeKey);
  const clears = read(KEYS.clears, {});
  write(KEYS.clears, { ...clears, [biomeKey]: previous + 1 });
  growGarden();
}
// Боссы, побеждённые до появления счётчика, считаются за одну зачистку.
export function getClears(biomeKey) {
  const n = read(KEYS.clears, {})[biomeKey] ?? 0;
  return Math.max(n, getDefeatedBosses().has(biomeKey) ? 1 : 0);
}

export const getOwnedItems = () => readSet(KEYS.items);
export const markItemOwned = (id) => addToSet(KEYS.items, id);
export const getWeapon = () => read(KEYS.weapon, null);
export const setWeapon = (id) => write(KEYS.weapon, id);
export const getPotions = () => read(KEYS.potions, {});
export function addPotion(id, n = 1) {
  const potions = getPotions();
  write(KEYS.potions, { ...potions, [id]: Math.max(0, (potions[id] ?? 0) + n) });
}

export const getRecord = (game) => read(KEYS.records, {})[game] ?? 0;
// true — новый рекорд.
export function submitRecord(game, value) {
  if (value <= getRecord(game)) return false;
  write(KEYS.records, { ...read(KEYS.records, {}), [game]: value });
  return true;
}

export const getOwnedHats = () => readSet(KEYS.hats);
export const markHatOwned = (id) => addToSet(KEYS.hats, id);
export const getWornHat = () => read(KEYS.hat, null);
export const setWornHat = (id) => write(KEYS.hat, id);

export const getQuestStates = () => read(KEYS.quests, {});
export function setQuestState(id, state) {
  write(KEYS.quests, { ...getQuestStates(), [id]: state });
}

export function getPlot(i) {
  const plot = read(KEYS.garden, {})?.[i];
  if (!plot || !getCrop(plot.crop)) return null;
  const stage = Number.isInteger(plot.stage) ? plot.stage : 0;
  // Старые растения сохраняют достигнутую стадию, включая готовый урожай.
  return { ...plot, stage: Math.max(0, Math.min(RIPE_STAGE, stage + (plot.growthVersion === GROWTH_VERSION ? 0 : 1))), growthVersion: GROWTH_VERSION };
}
export function setPlot(i, plot) {
  const stored = read(KEYS.garden, {});
  const garden = stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
  if (plot && getCrop(plot.crop)) garden[i] = { ...plot, growthVersion: GROWTH_VERSION };
  else delete garden[i];
  write(KEYS.garden, garden);
}
export const getHarvested = () => readSet(KEYS.harvested);
export const markHarvested = (cropId) => addToSet(KEYS.harvested, cropId);

function growGarden() {
  const garden = read(KEYS.garden, {});
  for (const i of Object.keys(garden ?? {})) {
    const plot = getPlot(i);
    if (plot && plot.stage < RIPE_STAGE) setPlot(i, { ...plot, stage: plot.stage + 1, watered: false });
  }
}

export function getPlants() {
  const value = read(KEYS.plants, {});
  const bag = Object.fromEntries(Object.entries(value?.bag ?? {}).filter(([id, n]) => getCrop(id) && Number.isSafeInteger(n) && n > 0));
  const placed = Object.fromEntries(Object.entries(value?.placed ?? {}).filter(([surface, id]) => ['table', 'bookshelf'].includes(surface) && getCrop(id)));
  return { bag, placed };
}

export function harvestPlot(i) {
  const plot = getPlot(i);
  if (!plot || plot.stage < RIPE_STAGE) return null;
  const plants = getPlants();
  plants.bag[plot.crop] = (plants.bag[plot.crop] ?? 0) + 1;
  write(KEYS.plants, plants);
  setPlot(i, null);
  markHarvested(plot.crop);
  return plot.crop;
}

// Один атомарно сохраняемый набор: перенос между рюкзаком и поверхностями без потери копий.
export function placePlant(surface, cropId = null) {
  if (!['table', 'bookshelf'].includes(surface) || (cropId !== null && !getCrop(cropId))) return false;
  const plants = getPlants();
  const previous = plants.placed[surface];
  if (previous === cropId) return true;
  if (cropId && !(plants.bag[cropId] > 0)) return false;
  if (previous) plants.bag[previous] = (plants.bag[previous] ?? 0) + 1;
  if (cropId) { plants.bag[cropId]--; plants.placed[surface] = cropId; }
  else delete plants.placed[surface];
  write(KEYS.plants, plants);
  return true;
}

export const getMastery = (sprite) => read(KEYS.mastery, {})?.[sprite] ?? 0;
export function markMastery(sprite) {
  if (!sprite) return;
  const m = read(KEYS.mastery, {});
  write(KEYS.mastery, { ...m, [sprite]: (m[sprite] ?? 0) + 1 });
  bumpDaily('answers');
}

export const getOwnedPets = () => readSet(KEYS.pets);
export const markPetOwned = (id) => addToSet(KEYS.pets, id);
export const getPet = () => read(KEYS.pet, null);
export const setPet = (id) => write(KEYS.pet, id);

export const getKeys = () => read(KEYS.keys, 0);
export const addKeys = (n) => write(KEYS.keys, Math.max(0, getKeys() + n));
export const hasTorch = () => read(KEYS.torch, false);
export const setTorch = () => write(KEYS.torch, true);
export const isDoorOpen = (id) => readSet(KEYS.doors).has(id);
export const markDoorOpen = (id) => addToSet(KEYS.doors, id);

// Ежедневное задание: одно в день (по дате), из DAILY_TASKS в data/daily.js.
// Счётчики событий копятся сами (bumpDaily) — сцене достаточно вызвать нужный тип.
export const getDaily = () => read(KEYS.daily, null);
export const setDaily = (daily) => write(KEYS.daily, daily);
export function bumpDaily(type, n = 1) {
  const d = getDaily();
  if (!d || d.done || d.type !== type || d.date !== new Date().toDateString()) return;
  write(KEYS.daily, { ...d, count: d.count + n });
}

export const getBag = () => read(KEYS.bag, {});
export function addToBag(item, n = 1) {
  const bag = getBag();
  write(KEYS.bag, { ...bag, [item]: Math.max(0, (bag[item] ?? 0) + n) });
}

// Для dev-панели: начать игру с чистого листа.
export function resetProgress() {
  Object.values(KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // ничего страшного
    }
  });
}

export function getAdventure() {
  const value = read(KEYS.adventure, null);
  if (!value || value.version !== 1 || typeof value.biomeKey !== 'string') return null;
  const tile = item => item && Number.isSafeInteger(item.col) && Number.isSafeInteger(item.row) && item.col >= 0 && item.row >= 0;
  return {
    version: 1, biomeKey: value.biomeKey,
    defeatedSprites: Array.isArray(value.defeatedSprites) ? value.defeatedSprites.filter(sprite => typeof sprite === 'string') : [],
    playerTile: tile(value.playerTile) ? value.playerTile : undefined,
    visitedTiles: Array.isArray(value.visitedTiles) ? value.visitedTiles.filter(pair => Array.isArray(pair) && pair.length === 2 && pair.every(n => Number.isSafeInteger(n) && n >= 0)) : [],
    mapVariant: Number.isSafeInteger(value.mapVariant) && value.mapVariant >= 0 ? value.mapVariant : undefined,
    monsterTiles: Object.fromEntries(Object.entries(value.monsterTiles ?? {}).filter(([, position]) => tile(position))),
  };
}
export const saveAdventure = (state) => write(KEYS.adventure, { ...state, version: 1 });
export function getLearning() {
  const value = read(KEYS.learning, {});
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
  return Object.fromEntries(Object.entries(value).filter(([, state]) => state && typeof state === 'object').map(([word, state]) => [word, {
    correct: count(state.correct), mistakes: count(state.mistakes), streak: count(state.streak), lastSeen: count(state.lastSeen), due: count(state.due),
  }]));
}
export function recordAnswer(word, correct) {
  if (!word) return;
  const all = getLearning();
  const old = all[word] ?? { correct: 0, mistakes: 0, streak: 0 };
  const streak = correct ? old.streak + 1 : 0;
  all[word] = { correct: old.correct + Number(correct), mistakes: old.mistakes + Number(!correct), streak,
    lastSeen: Date.now(), due: Date.now() + (correct ? [60000, 3600000, 86400000, 259200000][Math.min(streak - 1, 3)] : 0) };
  write(KEYS.learning, all);
}
