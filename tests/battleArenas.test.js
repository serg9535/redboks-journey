import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { BIOMES } from '../src/data/vocab.js';
import { FOREST_ARENA, arenaAppearance } from '../src/ui/approvedBattleArt.js';

register('./helpers/sceneLoader.mjs', import.meta.url);
const { BattleScene } = await import('../src/scenes/BattleScene.js');
const places = [
  'desert', 'cave', 'winter', 'ocean', 'farm', 'robots', 'colors',
  'food', 'home', 'transport', 'toys', 'clothes', 'actions', 'family',
  'feelings', 'body', 'numbers', 'weather', 'bugs', 'time', 'shapes',
];

test('all adventure keys covered, missing plates always keep the location background and pixel dim', () => {
  assert.deepEqual(['forest', ...places].sort(),Object.keys(BIOMES).sort());
  for (const [place,{background}] of Object.entries(BIOMES)) {
    const missing = { exists: key => key === background };
    assert.deepEqual(arenaAppearance(missing,true,place,background),{key:background,dim:.3});
    assert.deepEqual(arenaAppearance({exists:()=>true},false,place,background),{key:background,dim:.3});
  }
});

function fixture() {
  const b = new BattleScene();
  const cache = new Set([FOREST_ARENA, ...Object.values(BIOMES).map(v => v.background)]);
  const requests = [];
  b.textures = { exists: key => cache.has(key), remove: key => cache.delete(key),
    get: () => ({ setFilter() {} }) };
  b.load = { setBaseURL() {}, image: (key,url) => requests.push([key,url]),
    starts: 0, start() { this.starts++; } };
  b.battleBackground = b.add.image(480,320,'base');
  b.battleDim = { setFillStyle(color,alpha) { this.alpha = alpha; } };
  function enter(place) {
    b.locationKey = place;
    b.battleBaseBackground = BIOMES[place].background;
    b.preload();
  }
  return { b, cache, requests, enter };
}

test('each model battle requests only its own 960x640 plate and discards the previous extra texture', () => {
  const { b, cache, requests, enter } = fixture();
  for (const place of places) {
    const key = 'arena-'+place+'-v01';
    const url = 'assets/arena-2.5d/'+place+'-v01.webp';
    const data = readFileSync('public/'+url);
    assert.equal(data.toString('ascii',8,16),'WEBPVP8 ');
    assert.deepEqual([data.readUInt16LE(26),data.readUInt16LE(28)],[960,640]);
    assert.ok(data.length < 100*1024);
    enter(place);
    assert.deepEqual(requests.splice(0),[[key,url]]);
    assert.equal(cache.size,Object.keys(BIOMES).length+1);
    cache.add(key);
    b.refreshBattleArena(true);
    assert.equal(b.battleBackground.texture.key,key);
    assert.equal(b.battleDim.alpha,.18);
    enter(place);
    assert.equal(requests.length,0);
    assert.deepEqual(arenaAppearance(b.textures,false,place,b.battleBaseBackground),
      {key:BIOMES[place].background,dim:.3});
  }
  enter('forest');
  b.refreshBattleArena(true);
  assert.equal(b.battleBackground.texture.key,FOREST_ARENA);
  assert.equal(b.battleDim.alpha,.18);
  assert.equal(requests.length,0);
  assert.deepEqual([...cache].filter(k=>k.startsWith('arena-')),[FOREST_ARENA]);
  assert.deepEqual(arenaAppearance(b.textures,true,'toString','base'),{key:'base',dim:.3});
});

test('pixel start, late switch, missing optional art, retry and live toggles preserve actors and input', () => {
  const { b, cache, requests, enter } = fixture();
  const hero = b.player = b.add.image(250,290,'redbok_00').setScale(2);
  const target = b.monster = b.add.image(700,270,'cave_00').setScale(2.5);
  const sword = b.weaponImg = b.add.image(330,338,'item_sword').setScale(.72);
  const choice = b.add.zone(132,576).setInteractive();
  b.activeChoices = [choice];
  b.game.useModel = false;
  enter('cave');
  b.refreshBattleArena(true);
  assert.equal(requests.length,0);
  b.game.useModel = true;
  for (let frame=0; frame<10; frame++) b.refreshBattleArena();
  assert.equal(b.load.starts,1);
  assert.equal(requests.length,1);
  assert.equal(b.battleBackground.texture.key,'background_cave');
  assert.equal(b.battleDim.alpha,.3);
  enter('cave');
  assert.equal(requests.length,2);
  cache.add('arena-cave-v01');
  for (const enabled of [true,false,true]) {
    b.game.useModel = enabled;
    b.refreshBattleArena();
    assert.equal(b.battleBackground.texture.key,enabled?'arena-cave-v01':'background_cave');
    assert.equal(b.battleDim.alpha,enabled ? .18 : .3);
    assert.deepEqual([hero,target,sword,choice,b.battleBackground].map(o=>[o.x,o.y,o.width*o.scaleX]),
      [[250,290,200],[700,270,250],[330,338,72],[132,576,100],[480,320,960]]);
    assert.equal(b.activeChoices[0],choice);
    assert.ok(choice.input.enabled);
    assert.equal(b.battleBackground.input,undefined);
  }
  assert.equal(requests.length,2);
});
