import test from 'node:test';
import assert from 'node:assert/strict';
import {MISTAKE_TASKS,newMistakeStory,currentMistake,chooseMistake,nextMistake} from '../src/data/mistakeStory.js';
test('every mistake offers an identifiable correct answer and the wrong hero choice',()=>{
 for(const t of MISTAKE_TASKS){assert.notEqual(t.goal,t.wrong);assert.equal(new Set(t.choices.map(([id])=>id)).size,3);assert.ok(t.choices.some(([id])=>id===t.goal));assert.ok(t.choices.some(([id])=>id===t.wrong));}
});
test('untimed gentle retries never advance and only a correction permits next',()=>{
 let s=newMistakeStory();
 for(const task of MISTAKE_TASKS){
  const before=s; assert.deepEqual(nextMistake(s),before);
  s=chooseMistake(s,task.wrong);assert.deepEqual(s,before);
  s=chooseMistake(s,task.goal);assert.equal(s.solved,true);
  assert.deepEqual(chooseMistake(s,task.wrong),s);
  s=nextMistake(s);
 }
 assert.equal(currentMistake(s),null);
 assert.deepEqual(nextMistake(s),s);
});
