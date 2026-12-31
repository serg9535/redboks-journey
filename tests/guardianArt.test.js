import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { BOSSES } from '../src/data/bosses.js';
import { CHARACTER_MODELS, characterArt, characterFrameCount, characterFrameSize, characterKey } from '../src/ui/characterArt.js';
import { fitSprite } from '../src/ui/theme.js';

register('./helpers/sceneLoader.mjs', import.meta.url);
const { WorldScene } = await import('../src/scenes/WorldScene.js');
const { BattleScene } = await import('../src/scenes/BattleScene.js');

const p14 = ['colors', 'food', 'home', 'transport', 'toys', 'clothes', 'actions', 'family'];
const guardians = ['desert', 'cave', 'winter', 'robots', 'ocean', 'farm', ...p14];
const directions = [[5,7,'front'], [4,6,'left'], [5,5,'back'], [6,6,'right']];
const display = image => [image.x, image.y, Math.round(image.width*image.scaleX), Math.round(image.height*image.scaleY)];

test('guardian sheets bind only to exact boss IDs and fall back to the original sprite', () => {
  const textures = { exists:()=>true, get:()=>({has:i=>i>=0 && i<4}) };
  assert.equal(CHARACTER_MODELS.boss_forest, 'forest');
  assert.deepEqual(Object.keys(CHARACTER_MODELS).filter(k=>k.startsWith('boss_')).sort(),
    ['forest', ...guardians].map(k=>'boss_'+k).sort());
  for (const id of guardians) {
    const sprite = 'boss_'+id, name = 'guardian-'+id, key = characterKey(name);
    assert.equal(BOSSES[id].sprite, sprite);
    assert.equal(CHARACTER_MODELS[sprite], name);
    const file = readFileSync('public/assets/characters-2.5d/'+name+'.webp');
    assert.equal(file.toString('ascii',12,16),'VP8X');
    assert.equal(file[20] & 16,16);
    assert.ok(file.length <= 100*1024);
    assert.deepEqual([characterFrameCount(name), characterFrameSize(name)], [4,320]);
    assert.deepEqual([file.readUIntLE(24,3)+1,file.readUIntLE(27,3)+1],[1280,320]);
    const original = {key:sprite,frame:undefined};
    for (const [frame,[,,pose]] of directions.entries()) {
      assert.deepEqual(characterArt(textures,true,sprite,pose),{key,frame});
      assert.deepEqual(characterArt(textures,false,sprite,pose),original);
    }
    assert.deepEqual(characterArt({exists:()=>false},true,sprite),original);
    assert.deepEqual(characterArt({...textures,get:()=>({has:()=>false})},true,sprite),original);
    assert.deepEqual(characterArt({...textures,get:()=>({has:i=>i===0})},true,sprite,'right'),{key,frame:0});
    assert.equal(characterArt(textures,true,sprite+'_01').key,sprite+'_01');
  }
});

test('P14 keeps the remaining seven guardians on their original art in both modes', () => {
  const pending = ['body', 'bugs', 'feelings', 'numbers', 'shapes', 'time', 'weather'];
  assert.deepEqual(Object.keys(BOSSES).filter(id => !CHARACTER_MODELS[BOSSES[id].sprite]).sort(), pending);
  for (const id of pending) {
    const {sprite} = BOSSES[id];
    for (const useModel of [false, true]) {
      assert.deepEqual(characterArt({},useModel,sprite,'left'), {key:sprite,frame:undefined});
    }
  }
});

test('spawned guardians turn in place and keep scaled map and battle bounds through toggles', () => {
  for (const id of guardians) {
    const {sprite,mapSize,battleSize} = BOSSES[id];
    assert.deepEqual([mapSize,battleSize],id==='robots' ? [90,320] : [82,260]);
    const tile = {col:5,row:6}, entry = {sprite:id+'_00'};
    const world = new WorldScene();
    Object.assign(world,{locationKey:id, location:{map:{monsterTiles:[tile]},bossEntry:entry},
      worldLayer:{add(){}}, characterScales:{monster:1.5}, playerTile:{col:5,row:4},
      npcs:[], monsters:[], modalOpen:true, updatePinchZoom(){}, addTrialMarker(){}, showToast(){}});
    world.spawnBoss();
    const {image} = world.boss;
    const battle = new BattleScene();
    Object.assign(battle,{refreshBattleArena(){}, petIcons:[], propIcons:[], boss:true, monsterSprite:sprite,
      monster:fitSprite(battle.add.image(700,270,sprite),battleSize)});
    for (const [frame,[col,row]] of directions.entries()) {
      world.playerTile = {col,row};
      for (const enabled of [true,false,true]) {
        world.game.useModel = battle.game.useModel = enabled;
        world.update(0,16);
        battle.update(0,16);
        const key = enabled ? characterKey('guardian-'+id) : sprite;
        assert.deepEqual([image.texture.key,battle.monster.texture.key],[key,key]);
        if (enabled) assert.deepEqual([image.frame.name,battle.monster.frame.name],[frame,0]);
        assert.deepEqual(display(image),[264,312,mapSize*1.5,mapSize*1.5]);
        assert.deepEqual(display(battle.monster),[700,270,battleSize,battleSize]);
        assert.equal(world.boss.crown,null);
        assert.equal(world.boss.entry,entry);
        assert.equal(world.boss.sprite,sprite);
        assert.equal(world.boss.tile,tile);
      }
    }
  }
});
