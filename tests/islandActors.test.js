import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { BIOMES } from '../src/data/vocab.js';
import { CHARACTER_MODELS, characterArt, characterFrameSize, characterFrameCount, characterKey } from '../src/ui/characterArt.js';
import { fitSprite } from '../src/ui/theme.js';

register('./helpers/sceneLoader.mjs', import.meta.url);
const { WorldScene } = await import('../src/scenes/WorldScene.js');
const { BattleScene } = await import('../src/scenes/BattleScene.js');

const meadow = {
  forest_02:'bat', forest_03:'tree', forest_05:'bee', forest_06:'berry',
  farm_00:'cat', farm_01:'dog', farm_03:'pig', farm_04:'duck', farm_05:'horse',
};
const tide = {
  ocean_00:'shark', ocean_02:'jellyfish', ocean_03:'octopus', ocean_04:'coral', ocean_05:'fish',
  food_01:'banana', food_02:'egg', food_03:'milk', food_04:'cake', food_05:'carrot',
};
const frost = {
  winter_00:'snowman', winter_01:'penguin', winter_02:'snowflake',
  winter_03:'bear', winter_04:'ice', winter_05:'fox',
  home_00:'ball', home_01:'cup', home_02:'bed', home_05:'chair',
};
const dune = {
  desert_00:'sand', desert_01:'scorpion', desert_02:'sun', desert_03:'rock', desert_04:'cactus', desert_05:'wind',
  cave_00:'rock', cave_01:'bat', cave_02:'crystal', cave_03:'spider', cave_04:'troll', cave_05:'mole', cave_06:'worm',
};
const playroom = {
  toys_00:'balloon', toys_01:'doll', toys_02:'kite', toys_04:'block', toys_05:'puzzle', toys_06:'drum',
  clothes_00:'hat', clothes_01:'shirt', clothes_02:'dress', clothes_04:'socks', clothes_05:'coat',
  clothes_06:'trousers', clothes_07:'skirt',
};
const mobility = {
  transport_00:'car', transport_01:'bus', transport_02:'train', transport_03:'bike', transport_04:'boat',
  transport_06:'stop', transport_07:'go', robots_01:'shield', robots_02:'wing', robots_03:'antenna',
  robots_04:'rocket', robots_05:'laser',
};
const garden = {
  bugs_01:'ladybug', bugs_02:'bee', bugs_03:'grasshopper', bugs_04:'dragonfly',
  bugs_05:'caterpillar', bugs_06:'ant', weather_00:'sun', weather_02:'rain',
  weather_03:'wind', weather_04:'rainbow', weather_05:'lightning',
};
const classroom = {
  shapes_00:'circle', shapes_01:'square', shapes_02:'triangle', shapes_03:'rectangle',
  shapes_04:'star', shapes_05:'heart', time_01:'watch', time_02:'hourglass', time_03:'calendar',
  time_04:'morning', time_05:'afternoon', time_06:'evening', time_07:'night',
};
const themed = {...tide,...frost,...dune,...playroom,...mobility,...garden,...classroom};
const targets = { ...meadow, ...themed, farm_02:'cow', ocean_01:'crab', robots_00:'robot',
  food_00:'apple', home_03:'lamp', transport_05:'plane', toys_07:'robot', bugs_00:'butterfly',
  weather_01:'cloud', time_00:'clock', toys_03:'teddy bear', clothes_03:'shoes', home_04:'book' };
const sheets = {...targets, food_00:'trail-apple', home_03:'trail-lamp', transport_05:'trail-plane',
  toys_07:'trail-windup', bugs_00:'trail-skipper', weather_01:'keepsake-cloud', time_00:'keepsake-clock',
  toys_03:'keepsake-teddy', clothes_03:'keepsake-shoes', home_04:'keepsake-book'};
for (const [sprite,word] of Object.entries({...meadow,...themed})) sheets[sprite] = sprite.split('_')[0]+'-'+word;
const size = image => Math.round(image.width*image.scaleX);

test('forest and farm cover all 13 words while keeping the original NPC and pet identities', () => {
  const expected = {forest_00:'sprout',forest_01:'mushroom',forest_04:'leaf',farm_02:'cow'};
  for (const id of Object.keys(meadow)) expected[id] = sheets[id];
  const words = [...BIOMES.forest.words,...BIOMES.farm.words];
  assert.deepEqual(Object.fromEntries(words.map(({sprite})=>[sprite,CHARACTER_MODELS[sprite]])),expected);
  for (const [id,name] of Object.entries({npc_bee:'bee',pet_kitten:'kitten',pet_puppy:'puppy',pet_chick:'chick'})) {
    assert.equal(CHARACTER_MODELS[id],name);
  }
});

test('completed islands keep their exact sprite, word, order and sheet', () => {
  for (const [id,length] of Object.entries({ocean:6,food:6,winter:6,home:6,desert:6,cave:7,
    toys:8,clothes:8,transport:8,robots:6,bugs:7,weather:6,shapes:6,time:8})) {
    const expected = Array.from({length},(_,i) => {
      const sprite = id+'_0'+i;
      return [sprite,targets[sprite],sheets[sprite]];
    });
    assert.deepEqual(BIOMES[id].words.map(({sprite,word}) => [sprite,word,CHARACTER_MODELS[sprite]]),expected);
  }
});

test('missing island models keep the pixel map, battle and answer visible at normal size', () => {
  for (const [sprite,word] of Object.entries(themed)) {
    const world = new WorldScene(), battle = new BattleScene();
    const entry = BIOMES[sprite.split('_')[0]].words.find(e=>e.sprite===sprite);
    for (const scene of [world,battle]) {
      scene.game.useModel = true;
      scene.textures.exists = key => key !== characterKey(sheets[sprite]);
    }
    Object.assign(world,{worldLayer:{add(){}}, characterScales:{monster:1}, npcs:[],
      updatePinchZoom(){}, modalOpen:true, playerTile:{col:5,row:5}});
    const actor = world.placeCharacter(sprite,{col:5,row:6},false);
    world.monsters = [{...actor,entry}];
    world.update(0,16);
    Object.assign(battle,{refreshBattleArena(){}, petIcons:[], propIcons:[], monsterSprite:sprite});
    const card = battle.createCard();
    const [picture] = battle.images;
    battle.cardChoices = [card];
    card.setEntry(entry);
    battle.monster = fitSprite(battle.add.image(700,270,sprite),250);
    battle.update(0,16);
    assert.deepEqual([card.key,card.source,card.enabled],[word,sprite,true]);
    for (const [image,pixels] of [[actor.image,58],[battle.monster,250],[picture,100]]) {
      assert.deepEqual([image.texture.key,size(image),image.visible],[sprite,pixels,true]);
    }
  }
});

test('island models use compact four-view sheets and preserve vocabulary and missing-art fallback', () => {
  for (const [sprite,word] of Object.entries(targets)) {
    const entry = BIOMES[sprite.split('_')[0]].words.find(e=>e.sprite===sprite);
    assert.equal(entry.word,word);
    const name = sheets[sprite];
    const file = readFileSync('public/assets/characters-2.5d/'+name+'.webp');
    assert.equal(file.readUInt32LE(4)+8,file.length);
    assert.equal(file.toString('ascii',12,16),'VP8X');
    assert.equal(file[20] & 16,16);
    assert.ok(file.length <= 60*1024);
    assert.equal(characterFrameSize(name),224);
    assert.equal(characterFrameCount(name),4);
    assert.deepEqual([file.readUIntLE(24,3)+1,file.readUIntLE(27,3)+1],[896,224]);
    const front = {exists:()=>true,get:()=>({has:i=>i===0})};
    assert.deepEqual(characterArt(front,true,sprite,'right'),{key:characterKey(name),frame:0});
    const empty = {exists:()=>true,get:()=>({has:()=>false})};
    assert.deepEqual(characterArt(empty,true,sprite,'left'),{key:sprite,frame:undefined});
    assert.deepEqual(characterArt({exists:()=>false},true,sprite),{key:sprite,frame:undefined});
  }
  for (const {sprite} of BIOMES.colors.words) {
    assert.equal(characterArt({exists:()=>true},true,sprite).key,sprite);
  }
});

test('island encounters face the hero without double flips and preserve patrol and user scale', () => {
  for (const [sprite,name] of Object.entries(sheets)) {
    const world = new WorldScene();
    Object.assign(world,{worldLayer:{add(){}}, characterScales:{monster:1.5}, npcs:[],
      updatePinchZoom(){}, modalOpen:true});
    const tile = {col:5,row:6};
    const monster = world.placeCharacter(sprite,tile,false);
    const {image} = monster;
    world.monsters = [{...monster,entry:{sprite},pixelFlip:true}];
    for (const [col,row,frame] of [[5,7,0],[4,6,1],[5,5,2],[6,6,3]]) {
      world.playerTile = {col,row};
      for (const enabled of [true,false]) {
        world.game.useModel = enabled;
        world.update(0,16);
        assert.equal(image.texture.key,enabled ? characterKey(name) : sprite);
        assert.equal(image.flipX,!enabled);
        if (enabled) assert.equal(image.frame.name,frame);
        assert.deepEqual([image.x,image.y,size(image)],[264,312,87]);
        assert.deepEqual(tile,{col:5,row:6});
      }
    }
  }
});

test('battle target and picture choice keep their original word, source and size across toggles', () => {
  const battle = new BattleScene();
  Object.assign(battle,{refreshBattleArena(){}, petIcons:[], propIcons:[]});
  const card = battle.createCard();
  const [picture] = battle.images;
  battle.cardChoices = [card];
  for (const [sprite,word] of Object.entries(targets)) {
    const entry = BIOMES[sprite.split('_')[0]].words.find(e=>e.sprite===sprite);
    card.setEntry(entry);
    battle.monsterSprite = sprite;
    battle.monster = fitSprite(battle.add.image(600,180,sprite),250);
    for (const enabled of [true,false,true]) {
      battle.game.useModel = enabled;
      battle.update(0,16);
      const key = enabled ? characterKey(sheets[sprite]) : sprite;
      assert.deepEqual([card.key,card.source,card.enabled],[word,sprite,true]);
      assert.deepEqual([picture.texture.key,size(picture)],[key,100]);
      assert.deepEqual([battle.monster.texture.key,size(battle.monster)],[key,250]);
    }
  }
});
