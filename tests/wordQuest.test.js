import test from 'node:test';
import assert from 'node:assert/strict';
import {newWordQuest,restoreWordQuest,questWord,questMove,questEvent,resetQuestCrate,QUEST_EVENTS} from '../src/data/wordQuest.js';
test('spells require correct order and wrong answers never lose progress',()=>{
 let s=newWordQuest(2);let r=questWord(s,'chest');assert.equal(r.correct,false);assert.equal(r.state,s);
 for(const w of ['open','the','chest']){r=questWord(s,w);assert.equal(r.correct,true);s=r.state;}
 assert.equal(s.step,1);s=questMove(s,1,0);assert.deepEqual(s.crate,[2,1]);s=questMove(s,1,0);assert.equal(s.step,2);
 for(const w of ['make','a','bridge','cross','the','bridge'])s=questWord(s,w).state;
 assert.equal(s.step,4);assert.equal(questEvent(s,'stone').correct,false);s=questEvent(s,QUEST_EVENTS[2].answer).state;
 assert.equal(s.step,5);assert.equal(restoreWordQuest(s).step,5);
});
test('crate moves only inside the grid, no overlap, reset and restore are safe',()=>{
 let s={...newWordQuest(0),step:1};assert.equal(questMove(s,-1,0),s);assert.equal(questMove(s,1,1),s);
 s=questMove(s,1,0);const restored=restoreWordQuest(s);assert.deepEqual(restored.crate,[2,1]);
 assert.deepEqual(resetQuestCrate(restored).crate,[1,1]);
 const malformed=restoreWordQuest({...s,crate:[9,9],player:[8,8]});assert.deepEqual(malformed.crate,[1,1]);
 assert.equal(restoreWordQuest({version:2,step:4}).step,0);
});
