import test from 'node:test';
import assert from 'node:assert/strict';
import {storyPages} from '../src/data/storyBook.js';
import {markBossEncounter,markBossDefeated,getBossEncounters,getClears,getStars,resetProgress} from '../src/data/progress.js';
const storage=new Map();
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
test.beforeEach(()=>storage.clear());
test('forest story opens on meeting not on victory; repeat and reload are idempotent',()=>{
 assert.equal(storyPages()[0].unlocked,false);
 markBossEncounter('cave'); assert.equal(storyPages()[0].unlocked,false);
 markBossEncounter('forest'); markBossEncounter('forest');
 assert.equal(storyPages()[0].unlocked,true); assert.equal(getBossEncounters().size,2);
 assert.equal(getClears('forest'),0); assert.equal(getStars(),0);
 resetProgress(); assert.equal(storyPages()[0].unlocked,false);
});
test('existing cleared forest save already unlocks chapter',()=>{
 markBossDefeated('forest'); assert.equal(storyPages()[0].unlocked,true);
 storage.set('redbok_story_book','{"bad":1}');
 assert.equal(storyPages()[0].unlocked,true);
});
