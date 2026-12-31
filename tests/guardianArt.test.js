import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { BOSSES, BIOME_BOSS_PLANS } from '../src/data/bosses.js';
import { CHARACTER_MODELS, characterArt, characterFrameCount, characterFrameSize, characterKey } from '../src/ui/characterArt.js';
import { fitSprite } from '../src/ui/theme.js';

register('./helpers/sceneLoader.mjs', import.meta.url);
const { WorldScene } = await import('../src/scenes/WorldScene.js');
const { BattleScene } = await import('../src/scenes/BattleScene.js');

const guardians = [
  'forest', 'desert', 'cave', 'winter', 'robots', 'ocean', 'farm',
  'colors', 'food', 'home', 'transport', 'toys', 'clothes', 'actions', 'family',
  'feelings', 'body', 'numbers', 'weather', 'bugs', 'time', 'shapes',
];
const modelName = id => id === 'forest' ? 'forest' : 'guardian-'+id;
const directions = [[5,7,'front'], [4,6,'left'], [5,5,'back'], [6,6,'right']];
const display = image => [image.x, image.y, Math.round(image.width*image.scaleX), Math.round(image.height*image.scaleY)];

test('all 22 bosses have exactly one directional sheet under their original sprite ID', () => {
  const textures = { exists:()=>true, get:()=>({has:i=>i>=0 && i<4}) };
  assert.equal(guardians.length, 22);
  assert.deepEqual(Object.keys(BOSSES).sort(), [...guardians].sort());
  assert.deepEqual(Object.keys(CHARACTER_MODELS).filter(k=>k.startsWith('boss_')).sort(),
    guardians.map(k=>'boss_'+k).sort());
  for (const id of guardians) {
    const sprite = 'boss_'+id, name = modelName(id), key = characterKey(name);
    assert.equal(BOSSES[id].sprite, sprite);
    assert.equal(CHARACTER_MODELS[sprite], name);
    const file = readFileSync('public/assets/characters-2.5d/'+name+'.webp');
    assert.equal(file.toString('ascii',12,16),'VP8X');
    assert.equal(file[20] & 16,16);
    assert.ok(file.length > 1000 && file.length <= 100*1024, name);
    assert.equal(file.readUInt32LE(4)+8, file.length, name);
    assert.deepEqual([characterFrameCount(name), characterFrameSize(name)], [4,320]);
    assert.deepEqual([file.readUIntLE(24,3)+1,file.readUIntLE(27,3)+1],[1280,320]);
    const original = {key:sprite,frame:undefined};
    for (const [frame,[,,pose]] of directions.entries()) {
      assert.deepEqual(characterArt(textures,true,sprite,pose),{key,frame});
      assert.deepEqual(characterArt(textures,false,sprite,pose),original);
    }
    assert.equal(characterArt(textures,true,sprite+'_01').key,sprite+'_01');
  }
});

test('missing guardian sheets or frames preserve a visible front frame or pixel original', () => {
  for (const id of guardians) {
    const {sprite} = BOSSES[id];
    const key = characterKey(modelName(id));
    const original = {key:sprite, frame:undefined};
    const available = {exists:k=>k===key};
    for (const [,,pose] of directions) {
      assert.deepEqual(characterArt({exists:()=>false},true,sprite,pose),original);
      assert.deepEqual(characterArt({...available,get:()=>({has:()=>false})},true,sprite,pose),original);
      assert.deepEqual(characterArt({...available,get:()=>({has:i=>i===0})},true,sprite,pose),{key,frame:0});
    }
  }
});

test('turns, toggles and missing sheets preserve guardian bounds, battle plans, HP and saves', t => {
  const storage = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const writes = [];
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>null, setItem:key=>writes.push(key), removeItem:key=>writes.push(key),
  }});
  t.after(() => {
    if (storage) Object.defineProperty(globalThis,'localStorage',storage);
    else delete globalThis.localStorage;
  });
  for (const id of guardians) {
    const {sprite,mapSize=78,battleSize=290} = BOSSES[id];
    const sizes = {forest:[78,290], robots:[90,320]};
    assert.deepEqual([mapSize,battleSize],sizes[id] ?? [82,260]);
    const tile = {col:5,row:6}, entry = {sprite:id+'_00'};
    const world = new WorldScene();
    Object.assign(world,{locationKey:id, location:{map:{monsterTiles:[tile]},bossEntry:entry},
      worldLayer:{add(){}}, characterScales:{monster:1.5}, playerTile:{col:5,row:4},
      npcs:[], monsters:[], modalOpen:true, updatePinchZoom(){}, addTrialMarker(){}, showToast(){}});
    world.spawnBoss();
    const {image} = world.boss;
    const battle = new BattleScene();
    battle.init({biomeKey:id,boss:true,bossEntries:[entry]});
    assert.deepEqual(battle.plan,BIOME_BOSS_PLANS[id]);
    assert.deepEqual([battle.monsterHP,battle.playerHP],[id==='robots' ? 6 : 5,4]);
    battle.monsterHP--;
    battle.playerHP--;
    Object.assign(battle,{refreshBattleArena(){}, petIcons:[], monsterSprite:sprite,
      monster:fitSprite(battle.add.image(700,270,sprite),battleSize)});
    const model = characterKey(modelName(id));
    for (const [frame,[col,row]] of directions.entries()) {
      world.playerTile = {col,row};
      for (const [enabled,loaded] of [[true,true],[false,true],[true,true],[true,false]]) {
        world.game.useModel = battle.game.useModel = enabled;
        world.textures.exists = battle.textures.exists = key => loaded || key !== model;
        world.update(0,16);
        battle.update(0,16);
        const key = enabled && loaded ? model : sprite;
        assert.deepEqual([image.texture.key,battle.monster.texture.key],[key,key]);
        if (key === model) assert.deepEqual([image.frame.name,battle.monster.frame.name],[frame,0]);
        assert.deepEqual(battle.plan,BIOME_BOSS_PLANS[id]);
        assert.deepEqual([battle.monsterHP,battle.playerHP],[id==='robots' ? 5 : 4,3]);
        assert.equal(battle.bossEntries[0],entry);
        assert.deepEqual(display(image),[264,312,mapSize*1.5,mapSize*1.5]);
        assert.deepEqual(display(battle.monster),[700,270,battleSize,battleSize]);
        assert.equal(world.boss.crown,null);
        assert.equal(world.boss.entry,entry);
        assert.equal(world.boss.sprite,sprite);
        assert.equal(world.boss.tile,tile);
      }
    }
  }
  assert.deepEqual(writes,[]);
});
