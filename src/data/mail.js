import { makeEpisode } from './episode.js';
import { getMail, saveMail } from './progress.js';
import { BIOMES } from './vocab.js';
import { ALL_NPCS } from './npcs.js';

const delivery = (word, object, id, label) => ({
  ...BIOMES.home.words.find(entry => entry.word === word),
  recipient: ALL_NPCS.find(npc => npc.id === id).sprite,
  label, object, phrase: 'Find the ' + word + '.', clip: 'find-' + word, hint: 'Найди ' + object,
});

export const deliveries = [
  delivery('book', 'книгу', 'rabbit', 'Кролику — читать перед сном'),
  delivery('cup', 'чашку', 'bee', 'Пчёлке — пить чай с мёдом'),
  delivery('lamp', 'лампу', 'melon', 'Дыне — светить по вечерам'),
];

export const mail = makeEpisode({
  id: 'teacher-mail-v1', load: getMail, save: saveMail, steps: () => deliveries,
  valid: state => state.index !== deliveries.length || (!state.helped && state.misses === 0),
  end: { phrase: 'Thank you!', clip: 'delivered' },
});

// The first letter offers just two pictures. Keep positions stable across reloads,
// then move every picture for the listening round, independently of request order.
export function mailCards(state) {
  const [book, cup, lamp] = deliveries;
  if (state.index === deliveries.length) return state.words.map(word => deliveries.find(d => d.word === word));
  if (state.review) return [lamp, book, cup];
  return state.index === 0 ? [cup, book] : [book, cup, lamp];
}
