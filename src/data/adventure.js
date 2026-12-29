import { getDefeatedBosses } from './progress.js';
import { getDevMode, getPlayMode } from './settings.js';

const LOCATION_REQUIREMENTS = {
  desert: 1, farm: 1, colors: 1, home: 1, weather: 1, time: 1,
  cave: 2, ocean: 2, food: 2, winter: 2, toys: 2, bugs: 2,
  robots: 3, transport: 3, clothes: 3, actions: 3, family: 3,
  feelings: 3, body: 3, numbers: 3, shapes: 3,
};

const STATION_REQUIREMENTS = {
  Whack: 1, Stroop: 1, Schulte: 1, Logic: 1, Fruits: 1,
  SimonSays: 2, Phrase: 2, Rhythm: 2, Tower: 3,
};

export const CHALLENGE_REQUIREMENT = 1;
export const locationRequirement = (key) => LOCATION_REQUIREMENTS[key] ?? 0;
export const stationRequirement = (key) => STATION_REQUIREMENTS[key] ?? 0;
export const hasAccess = (required) => getDevMode() || getDefeatedBosses().size >= required;
export const canVisit = (key) => hasAccess(locationRequirement(key));
export function activePlayMode() {
  const mode = getPlayMode();
  return mode === 'challenge' && !hasAccess(CHALLENGE_REQUIREMENT) ? 'calm' : mode;
}

const ROUTE = { scene: 'Dictation', title: 'Тайная тропа', steps: 3 };
const MEMORY = { scene: 'Memory', title: 'Печать памяти', steps: 2 };
const PHRASE = { scene: 'Phrase', title: 'Фраза-пароль', steps: 2 };
const LOGIC = { scene: 'Logic', title: 'Загадка хранителя', steps: 1 };

// Два испытания за заход. Первое защищает одного из обычных монстров.
const TRIALS = {
  forest: [ROUTE, MEMORY], desert: [ROUTE, LOGIC], cave: [MEMORY, ROUTE],
  ocean: [MEMORY, PHRASE], robots: [LOGIC, MEMORY], farm: [LOGIC, PHRASE],
  colors: [MEMORY, LOGIC], food: [LOGIC, PHRASE], winter: [ROUTE, MEMORY], home: [PHRASE, MEMORY],
  transport: [ROUTE, MEMORY], toys: [MEMORY, PHRASE], clothes: [LOGIC, PHRASE],
  actions: [ROUTE, PHRASE], family: [MEMORY, PHRASE], feelings: [LOGIC, MEMORY],
  body: [MEMORY, LOGIC], numbers: [PHRASE, MEMORY],
  weather: [ROUTE, MEMORY], time: [PHRASE, MEMORY], bugs: [MEMORY, LOGIC], shapes: [LOGIC, PHRASE],
};

export function encounterTrial(location, variant, monster, boss) {
  const trial = TRIALS[location.key]?.[boss ? 1 : 0];
  if (!trial || (!boss && monster.entry !== location.words[2])) return null;
  return { ...trial, id: `${location.key}:${variant}:${boss ? 'boss' : monster.entry.sprite}` };
}
