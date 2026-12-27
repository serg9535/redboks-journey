import { getBossEncounters } from './progress.js';

export const FOREST_STORY = Object.freeze({
  id: 'forest', title: 'Встреча в лесу', sprite: 'boss_forest',
  phrase: 'Hello, Forest King!', caption: 'Редбок встретил Лесного Короля. Английские слова помогут им понять друг друга.',
});
export function storyPages(encounters = getBossEncounters()) {
  return [ { ...FOREST_STORY, unlocked: encounters.has(FOREST_STORY.id) } ];
}
