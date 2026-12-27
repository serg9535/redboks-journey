import test from 'node:test';
import assert from 'node:assert/strict';
import { breakfast, breakfastSteps } from '../src/data/breakfast.js';
import { bedtime } from '../src/data/bedtime.js';
import { CROPS, RIPE_STAGE } from '../src/data/garden.js';
import {
  getLearning, getPlants, getStory, harvestPlot, placePlant, resetProgress,
  saveBreakfast, setPlot,
} from '../src/data/progress.js';

const storage = new Map();
globalThis.localStorage = {
  getItem:key=>storage.get(key) ?? null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key),
};
test.beforeEach(()=>storage.clear());

test('a gift makes the story playable before harvest, even with no crops unlocked', ()=>{
  const episode = breakfast.resume();
  assert.equal(episode.gift,true);
  assert.deepEqual(episode.words,['cup','milk','carrot']);
  const before = getPlants();
  for (const word of episode.words) assert.equal(breakfast.answer(episode,word),true);
  assert.equal(breakfast.request(breakfast.resume()).clip,'thanks');
  assert.deepEqual(before,getPlants());
  assert.equal(breakfast.resume().score,3);
  assert.equal(breakfast.answer(episode,'carrot'),false);
  assert.equal(getLearning().carrot.correct,1);
});

test('each crop can be served and reviewed without taking a potted plant off a shelf', ()=>{
  for (const {id,word} of CROPS) {
    resetProgress();
    setPlot(0,{crop:id,stage:RIPE_STAGE});
    assert.equal(harvestPlot(0),id);
    assert.ok(placePlant('bookshelf',id));
    const plants = getPlants();
    const episode = breakfast.start();
    assert.equal(episode.gift,false);
    assert.equal(episode.crop,id);
    assert.equal(breakfastSteps(episode)[2].word,word);
    for (const answer of episode.words) breakfast.answer(episode,answer);
    const review = breakfast.start(true,episode);
    assert.equal(review.crop,id);
    assert.notDeepEqual(review.words,episode.words);
    breakfast.save(review);
    for (const answer of review.words) {
      const current = breakfast.resume();
      assert.equal(breakfast.request(current).clip,'find-'+answer);
      breakfast.answer(current,answer);
    }
    assert.equal(breakfast.resume().score,3);
    assert.deepEqual(getPlants(),plants);
  }
});

test('wrong choices and help survive a reload independently of bedtime and new harvests', ()=>{
  const book=bedtime.start();
  bedtime.answer(book,'book');
  const story = getStory();
  const episode=breakfast.start();
  breakfast.answer(episode,'milk');
  breakfast.answer(breakfast.resume(),'carrot');
  assert.equal(breakfast.resume().helped,true);
  breakfast.answer(breakfast.resume(),'cup');
  assert.equal(getLearning().cup.mistakes,1);
  assert.equal(getLearning().cup.correct,0);
  breakfast.help(breakfast.resume());
  breakfast.answer(breakfast.resume(),'milk');
  assert.equal(getLearning().milk,undefined);
  setPlot(0,{crop:'tomato',stage:RIPE_STAGE});
  harvestPlot(0);
  assert.equal(breakfast.resume().crop,'carrot');
  assert.equal(breakfast.start().crop,'tomato');
  assert.deepEqual(story,getStory());
  assert.equal(bedtime.resume().index,1);
  saveBreakfast({...story,crop:'broken'});
  assert.equal(breakfast.resume().index,0);
  resetProgress();
  assert.equal(breakfast.resume().gift,true);
});
