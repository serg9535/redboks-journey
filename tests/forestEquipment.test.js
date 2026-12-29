import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { getWeapon, setWeapon, markMastery, markItemOwned, markPetOwned, setPet, getPet, markBossDefeated } from '../src/data/progress.js';
import { equipForestRpg, forestRpgStatus } from '../src/data/forestRpg.js';
import { compareForestWeapon, forestEffectSource } from '../src/ui/forestEquipment.js';

register('./helpers/sceneLoader.mjs',import.meta.url);
const { InventoryScene } = await import('../src/scenes/InventoryScene.js');
const { BattleScene } = await import('../src/scenes/BattleScene.js');

test.beforeEach(()=>{
  const values = new Map();
  globalThis.localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
});

test('preview accounts for shared skills, pet ownership and equivalent trophies without changing equipment',()=>{
  setWeapon('sword');
  assert.match(compareForestWeapon('crystal_gun'),/одинаковый/);
  setPet('puppy');
  assert.match(compareForestWeapon('shield'),/Добавится защита.*Исчезнет быстрый/);
  markPetOwned('puppy');
  markMastery('forest_00');
  equipForestRpg('skill','brave');
  assert.match(compareForestWeapon('shield'),/уже даёт щенок.*Сохранится быстрый/);
  assert.equal(getWeapon(),'sword');
  assert.equal(getPet(),'puppy');
  assert.equal(forestEffectSource('super',{excluding:'brave'}),'оружие');
  assert.equal(forestEffectSource('super',{includeWeapon:false}),'Смелость');
});

test('inventory tap compares without equipping, equip and removal clear stale text',()=>{
  markItemOwned('sword');
  markItemOwned('shield');
  setWeapon('shield');
  const scene=new InventoryScene();
  scene.init({});
  scene.create();
  const sword=scene.weaponCards[0];
  sword.preview.emit('pointerdown');
  assert.match(scene.message.text,/SWORD.*меч.*\n.*Исчезнет защита/);
  assert.equal(getWeapon(),'shield');
  sword.button.onClick();
  assert.equal(getWeapon(),'sword');
  assert.doesNotMatch(scene.message.text,/Исчезнет/);
  sword.button.onClick();
  assert.equal(getWeapon(),null);
});

test('skill cards use exclusive skills, both gear slots and a single battle bonus per effect',()=>{
  for (let i=0;i<5;i++) markMastery('forest_0'+i);
  markBossDefeated('forest');
  const scene=new InventoryScene();
  scene.init({tab:'forestRpg'});
  scene.create();
  const [brave,,kind,armor,charm]=scene.buttons.slice(-5);
  for (const button of [brave,kind,armor,charm]) button.onClick();
  const state=forestRpgStatus();
  assert.deepEqual(state.skills.filter(i=>i.selected).map(i=>i.id),['kind']);
  assert.ok(state.gear.every(i=>i.selected));
  setWeapon('berry_gun');
  assert.match(compareForestWeapon('wand'),/Лесной талисман.*Сохранится добавочное сердце/);
  const battle = new BattleScene();
  battle.init({biomeKey:'forest'});
  assert.equal(battle.playerMaxHP,4);
  assert.equal(battle.removeReady,true);
  assert.equal(battle.shieldReady,true);
});
