import test from 'node:test';
import assert from 'node:assert/strict';
import {forestRpgStatus,equipForestRpg,forestBattleBonus} from '../src/data/forestRpg.js';
import {markMastery,markBossDefeated,setWeapon,getWeapon,resetProgress} from '../src/data/progress.js';
const storage=new Map();
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
test.beforeEach(()=>storage.clear());
test('forest skills require distinct forest words; gear is optional and existing weapon preserved',()=>{
 setWeapon('sword');assert.equal(equipForestRpg('skill','focus'),false);
 markMastery('forest_00');markMastery('forest_00');markMastery('cave_00');
 assert.equal(forestRpgStatus().mastered,1);
 assert.equal(equipForestRpg('skill','brave'),true);
 assert.equal(forestBattleBonus('forest').super,true);
 markMastery('forest_01');markMastery('forest_02');
 assert.equal(equipForestRpg('skill','focus'),true);
 assert.equal(equipForestRpg('armor','leafVest'),true);
 assert.equal(forestBattleBonus('forest').time,true);
 assert.equal(forestBattleBonus('forest').super,false);
 assert.equal(forestBattleBonus('forest').heart,true);
 assert.equal(getWeapon(),'sword');
 assert.equal(equipForestRpg('accessory','forestCharm'),false);
 markBossDefeated('forest');assert.equal(equipForestRpg('accessory','forestCharm'),true);
 assert.equal(forestBattleBonus('forest').remove,true);
 assert.equal(equipForestRpg('armor',null),true);assert.equal(forestBattleBonus('forest').heart,false);
});
test('other biomes and tower unchanged, invalid persisted unlock ignored, reset clears selection',()=>{
 storage.set('redbok_forest_rpg',JSON.stringify({skill:'kind',armor:'leafVest',accessory:'forestCharm'}));
 assert.ok(Object.values(forestBattleBonus('forest')).every(v=>!v));
 for(let i=0;i<5;i++)markMastery('forest_0'+i);
 assert.equal(equipForestRpg('skill','kind'),true);
 assert.equal(forestBattleBonus('forest').shield,true);
 assert.ok(Object.values(forestBattleBonus('cave')).every(v=>!v));
 assert.ok(Object.values(forestBattleBonus('forest',true)).every(v=>!v));
 resetProgress();assert.ok(Object.values(forestBattleBonus('forest')).every(v=>!v));
});

test('corrupt mastery save is safe',()=>{storage.set('redbok_mastery','null');assert.equal(forestRpgStatus().mastered,0);assert.ok(Object.values(forestBattleBonus('forest')).every(v=>!v));});
