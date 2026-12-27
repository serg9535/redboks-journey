import { CROPS, getCrop } from './garden.js';
import { makeEpisode } from './episode.js';
import { reviewOrder } from './learning.js';
import { getBreakfast, getHarvested, getLearning, getPlants, saveBreakfast } from './progress.js';
import { BIOMES } from './vocab.js';

const cup = BIOMES.home.words.find(w => w.word === 'cup');
const milk = BIOMES.food.words.find(w => w.word === 'milk');
const objects = { carrot:'морковь', tomato:'помидор', cucumber:'огурец', cabbage:'капусту', pumpkin:'тыкву', melon:'дыню' };

// A pot represents a growing plant. Sharing a vegetable never removes the pot,
// moves furniture, changes growth stages or adds a free item to the backpack.
function select(previous) {
  if (previous) return { crop:previous.crop, gift:previous.gift };
  const harvested = getHarvested();
  const { bag, placed } = getPlants();
  const options = CROPS.filter(c => bag[c.id] || Object.values(placed).includes(c.id) || harvested.has(c.id));
  const chosen = reviewOrder(options,getLearning())[0];
  return { crop:chosen?.id ?? 'carrot', gift:!chosen };
}

export function breakfastSteps({crop}) {
  const article = ['carrot','cucumber'].includes(crop) ? 'a' : 'the';
  const produce = getCrop(crop);
  return [
    { ...cup, object:'чашку', phrase:'Find the cup.', clip:'find-cup', hint:'Найди чашку' },
    { ...milk, object:'молоко', phrase:'Pour the milk.', clip:'pour', hint:'Налей молоко в чашку' },
    { ...produce, article, object:objects[crop], phrase:'Share '+article+' '+produce.word+'.',
      clip:'share-'+crop, hint:'Дай Ростку '+objects[crop] },
  ];
}

export const breakfast = makeEpisode({
  id:'breakfast-v1', load:getBreakfast, save:saveBreakfast, steps:breakfastSteps, select,
  valid:s=>Boolean(getCrop(s.crop)) && typeof s.gift==='boolean' && (!s.gift || s.crop==='carrot'),
  end:{phrase:'Thank you! Yum, yum!',clip:'thanks'},
});
