import test from 'node:test';
import assert from 'node:assert/strict';
import { answerEpisode, helpEpisode, requestFor, resumeEpisode, startEpisode } from '../src/data/bedtime.js';
import { getLearning, getStory, resetProgress, saveStory } from '../src/data/progress.js';
import { DAY_EVENTS } from '../src/data/time.js';

const storage = new Map();
globalThis.localStorage = {
  getItem:key=>storage.get(key) ?? null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key),
};
test.beforeEach(()=>storage.clear());

test('bedtime remembers a missed attempt and help between sessions', ()=>{
  const episode = resumeEpisode();
  assert.equal(DAY_EVENTS.filter(event=>event.id==='bedtime').length,1);
  assert.equal(answerEpisode(episode,'redbok'),false);
  assert.deepEqual(getLearning(),{});
  assert.equal(answerEpisode(episode,'lamp'),false);
  assert.equal(episode.helped,false);
  assert.equal(answerEpisode(resumeEpisode(),'bed'),false);
  assert.equal(resumeEpisode().helped,true);
  assert.equal(answerEpisode(resumeEpisode(),'book'),true);
  assert.equal(getLearning().book.mistakes,1);
  assert.equal(getLearning().book.correct,0);
  assert.equal(requestFor(resumeEpisode()).word,'bed');
  helpEpisode(resumeEpisode());
  answerEpisode(resumeEpisode(),'bed');
  assert.equal(getLearning().bed,undefined);
  answerEpisode(resumeEpisode(),'lamp');
  assert.equal(requestFor(resumeEpisode()).clip,'night');
  assert.equal(answerEpisode(resumeEpisode(),'lamp'),false);
  assert.equal(getLearning().lamp.streak,1);
  assert.equal(resumeEpisode().score,1);
});

test('three listening prompts never replay the same script and remain stable on reload', ()=>{
  for(let trial=0;trial<20;trial++){
    const review=startEpisode(true);
    assert.notDeepEqual(review.words,startEpisode().words);
    saveStory(review);
    for(const word of review.words){
      const restored=resumeEpisode();
      assert.equal(requestFor(restored).clip,'find-'+word);
      assert.ok(answerEpisode(restored,word));
    }
    assert.equal(resumeEpisode().score,3);
  }
  resetProgress();
  assert.equal(getStory(),null);
});

test('unrecognised story checkpoints return to a playable room', ()=>{
  for (const bad of [{id:'old'}, {words:['lamp','lamp','bed']}, {index:5}, {helped:'yes'}, {score:3}]) {
    saveStory({...startEpisode(),...bad});
    assert.deepEqual(resumeEpisode(),startEpisode());
  }
});
