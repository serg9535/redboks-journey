import { BIOMES } from './vocab.js';
import { makeEpisode } from './episode.js';
import { getStory, saveStory } from './progress.js';

const home = word => BIOMES.home.words.find(entry => entry.word === word);
export const BEDTIME = {
  id: 'bedtime-v1',
  steps: [
    { ...home('book'), object:'книгу', phrase:'Find the book.', clip:'find-book', hint:'Найди книгу', next:'reading' },
    { ...home('bed'), object:'кровать', phrase:'Put Sprout to bed.', clip:'tuck-in', hint:'Уложи Ростка в кроватку', next:'tucked' },
    { ...home('lamp'), object:'лампу', phrase:'Turn off the lamp.', clip:'lights-out', hint:'Выключи лампу', next:'night' },
  ],
  end: { phrase:'Good night, Sprout.', clip:'night' },
};
export const bedtime = makeEpisode({
  id:BEDTIME.id, load:getStory, save:saveStory, steps:()=>BEDTIME.steps, end:BEDTIME.end,
});
export const { start:startEpisode, resume:resumeEpisode, request:requestFor, help:helpEpisode, answer:answerEpisode } = bedtime;
