import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import { PETS } from '../src/data/items.js';
import { getPet, setPet, getStars, addStars, markPetOwned, setTorch } from '../src/data/progress.js';
import { characterFrameSize, characterKey } from '../src/ui/characterArt.js';

register('./helpers/sceneLoader.mjs', import.meta.url);
const { WorldScene } = await import('../src/scenes/WorldScene.js');
const { ShopScene } = await import('../src/scenes/ShopScene.js');
const { InventoryScene } = await import('../src/scenes/InventoryScene.js');
const { BattleScene } = await import('../src/scenes/BattleScene.js');

test.beforeEach(() => {
  const values = new Map();
  globalThis.localStorage = { getItem: key=>values.get(key) ?? null, setItem: (key,v)=>values.set(key,v) };
});

test('lossless pet strips contain four complete frames at the loader size', () => {
  for (const {id} of PETS) {
    const data = readFileSync('public/assets/characters-2.5d/'+id+'.webp');
    assert.equal(data.toString('ascii',12,16),'VP8L');
    const size = data.readUInt32LE(21);
    assert.equal((size & 16383)+1,characterFrameSize(id)*4);
    assert.equal(((size>>>14)&16383)+1,characterFrameSize(id));
  }
});

test('shop spends once, backpack changes companions without spending or unlocking', () => {
  const shop = new ShopScene();
  shop.create();
  shop.tabButtons.at(-1).onClick();
  assert.deepEqual(shop.images.slice(-3).map(i=>i.texture.key),PETS.map(p=>characterKey(p.id)));
  addStars(40);
  shop.act(PETS[0]);
  shop.act(PETS[1]);
  shop.act(PETS[0]);
  assert.equal(getStars(),0);
  assert.equal(getPet(),'puppy');
  const bag = new InventoryScene();
  bag.init({tab:'pets'});
  bag.create();
  const [puppy,kitten,chick] = bag.buttons.slice(-3);
  assert.equal(chick.enabled,false);
  chick.onClick();
  assert.equal(getPet(),'puppy');
  puppy.onClick();
  assert.equal(getPet(),null);
  kitten.onClick();
  assert.equal(getPet(),'kitten');
  assert.equal(getStars(),0);
});

test('companion follows the old tile through four turns, switch and missing art', () => {
  const world = new WorldScene();
  world.playerTile = {col:2,row:2};
  world.worldLayer = {add(){}};
  world.tweens = {add:({targets,x,y})=>Object.assign(targets,{x,y})};
  markPetOwned('puppy');
  setPet('puppy');
  world.createPet();
  for (const [col,row,frame] of [[2,2,3],[2,1,2],[1,1,1],[1,2,0]]) {
    world.movePet({col,row});
    const p = world.pet;
    assert.deepEqual([p.x,p.y,p.frame.name,p.flipX],[col*48+24,row*48+32,frame,false]);
    world.game.useModel = false;
    world.paintPet();
    assert.equal(p.texture.key,'pet_puppy');
    assert.equal(p.flipX,frame===3);
    assert.equal(p.width*p.scaleX,40);
    world.game.useModel = true;
  }
  world.textures.exists = ()=>false;
  world.paintPet();
  assert.equal(world.pet.texture.key,'pet_puppy');
});

test('owned helpers keep their effects, including tower battles and dark maps', () => {
  const world = new WorldScene();
  world.location = {dark:true};
  const battle = new BattleScene();
  for (const pet of PETS) {
    setPet(pet.id);
    battle.init({biomeKey:'forest'});
    assert.equal(battle.petHelper,undefined);
    assert.equal(world.sightRadius(),1);
    markPetOwned(pet.id);
    battle.init({biomeKey:'forest',tower:1});
    assert.equal(battle.shieldReady,pet.id==='puppy');
    assert.equal(battle.removeReady,pet.id==='kitten');
    assert.equal(world.sightRadius(),pet.id==='chick'?2:1);
  }
  setTorch();
  assert.equal(world.sightRadius(),4);
});

test('switching styles keeps kitten hint size and removes just one wrong answer', () => {
  markPetOwned('kitten');
  setPet('kitten');
  const scene = new BattleScene();
  scene.init({biomeKey:'forest'});
  scene.question = {entry:{word:'book'}};
  scene.activeChoices = ['book','lamp','cup'].map(key=>({
    key, enabled:true, isEnabled(){return this.enabled;}, disable(){this.enabled=false;},
  }));
  scene.refreshBattleArena = ()=>{};
  scene.createPotionBar();
  const [icon] = scene.petIcons;
  for (const enabled of [true,false,true]) {
    scene.game.useModel = enabled;
    scene.update(0,16);
    assert.equal(icon.texture.key,enabled ? characterKey('kitten') : 'pet_kitten');
    assert.equal(icon.width*icon.scaleX,54);
    scene.removeButton.onClick();
    assert.equal(scene.removeReady,false);
    assert.deepEqual(scene.activeChoices.filter(c=>c.enabled).map(c=>c.key),['book','cup']);
  }
});

test('puppy protects the first wrong answer only', () => {
  markPetOwned('puppy');
  setPet('puppy');
  const scene = new BattleScene();
  scene.init({biomeKey:'forest'});
  scene.registry = new Map();
  scene.question = {entry:{word:'book'}};
  scene.activeChoices = [];
  scene.time = {delayedCall(){}};
  scene.cameras = {main:{shake(){}}};
  scene.hp = scene.add.graphics();
  scene.reveal = scene.setPlayerFrame = ()=>{};
  scene.onWrong(null);
  assert.equal(scene.playerHP,3);
  assert.equal(scene.shieldReady,false);
  scene.onWrong(null);
  assert.equal(scene.playerHP,2);
});
