import { EXPANSION } from './expansion.js';
// Особые Боссы биомов (по заказу сына — первый, Лесной Король): свой спрайт вместо
// «монстра в короне» и арсенал. Каждый раунд Босс достаёт следующее оружие из
// weapons и стреляет: снаряд (fx) летит к Redbok'у, пока идёт таймер, — успел
// ответить, снаряд разбивается. Победа отдаёт одно оружие арсенала (trophy в items.js).
export const BOSSES = {
  forest: {
    sprite: 'boss_forest',
    name: 'Лесной Король',
    weapons: [
      { id: 'crystal_gun', word: 'crystal gun', fx: 'fx_crystal', spin: true },
      { id: 'tornado_gun', word: 'hurricane', fx: 'fx_tornado', wobble: true },
      { id: 'blower', word: 'wind blower', fx: 'fx_wind', wobble: true, big: true },
      { id: 'berry_gun', word: 'berry gun', fx: 'fx_berry', spin: true },
      { id: 'sword', word: 'sword', fx: 'item_sword', spin: true },
    ],
  },
  desert: {sprite:'boss_desert',name:'Хранитель песков',battleSize:260,mapSize:82},
  cave: {sprite:'boss_cave',name:'Кристальный хранитель',battleSize:260,mapSize:82},
  ocean: {sprite:'boss_ocean',name:'Королева океана',battleSize:260,mapSize:82},
  farm: {sprite:'boss_farm',name:'Хранитель урожая',battleSize:260,mapSize:82},
  colors: {sprite:'boss_colors',name:'Хранитель радуги',battleSize:260,mapSize:82},
  food: {sprite:'boss_food',name:'Король сладостей',battleSize:260,mapSize:82},
  winter: {sprite:'boss_winter',name:'Снежный хранитель',battleSize:260,mapSize:82},
  home: {sprite:'boss_home',name:'Хранитель домика',battleSize:260,mapSize:82},
  robots: {
    sprite: 'boss_robots',
    name: 'Титан-09',
    mapSize: 90,
    battleSize: 320,
  },
};

for (const [key, biome] of Object.entries(EXPANSION)) {
  BOSSES[key] = { sprite: `boss_${key}`, name: biome.bossName, battleSize: 260, mapSize: 82 };
}

// Фазы любого Босса: раунды по очереди, каждый верный ответ — минус сердечко Босса.
// word — кого он позвал; color — какого цвета клякса; odd — что лишнее (картинки).
export const BOSS_PHASES = ['word', 'color', 'word', 'odd', 'word'];

export const BIOME_BOSS_PLANS = {
 transport: ['theme','word','theme','ear','theme'], toys: ['theme','ear','word','theme','ear'],
 clothes: ['theme','word','theme','ear','theme'], actions: ['theme','theme','ear','theme','word'],
 family: ['theme','ear','theme','word','theme'], feelings: ['theme','theme','ear','theme','word'],
 body: ['theme','ear','theme','word','theme'], numbers: ['count','ear','count','ear','count'],
 time: ['ear','word','theme','ear','word'],
 weather: ['theme', 'word', 'ear', 'theme', 'word'],
 bugs: ['word', 'ear', 'theme', 'ear', 'word'],
 shapes: ['theme', 'ear', 'word', 'theme', 'ear'],
 forest: ['word','ear','color','odd','word'], desert: ['ear','word','ear','odd','word'],
 cave: ['ear','ear','odd','ear','word'], ocean: ['word','ear','odd','ear','word'],
 robots: ['odd','ear','color','ear','odd','word'], farm: ['ear','word','ear','word','odd'],
 colors: ['color','ear','color','word','color'], food: ['word','odd','ear','word','ear'],
 winter: ['ear','color','word','ear','odd'], home: ['word','ear','word','odd','ear'],
};
