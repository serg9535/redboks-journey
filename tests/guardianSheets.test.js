import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import Texture from 'phaser/src/textures/Texture.js';
import parseSheet from 'phaser/src/textures/parsers/SpriteSheet.js';
import { BOSSES, BIOME_BOSS_PLANS } from '../src/data/bosses.js';
import { BIOMES } from '../src/data/vocab.js';
import optimized from '../src/data/optimizedAssets.json' with { type: 'json' };
import { GUARDIANS, CHARACTER_MODELS, characterKey } from '../src/ui/characterArt.js';

register('./helpers/sceneLoader.mjs', import.meta.url);
const { BootScene } = await import('../src/scenes/BootScene.js');
const { WorldScene } = await import('../src/scenes/WorldScene.js');
const { BattleScene } = await import('../src/scenes/BattleScene.js');
const model = id => characterKey(GUARDIANS[BOSSES[id].sprite]);
const pixelURL = sprite => optimized['sprites/'+sprite] ?? 'assets/sprites/'+sprite+'.png';

function pixelSize(sprite) {
  const data = readFileSync('public/'+pixelURL(sprite));
  if (data.toString('ascii',12,16) === 'IHDR') return [data.readUInt32BE(16), data.readUInt32BE(20)];
  assert.equal(data.toString('ascii',12,16),'VP8L');
  const bits = data.readUInt32LE(21);
  return [(bits & 16383)+1, ((bits >>> 14) & 16383)+1];
}

function display(image) {
  assert.ok(image.visible && image.active);
  return [image.x, image.y, Math.round(Math.max(image.width*image.scaleX, image.height*image.scaleY))];
}

// Use the checked-in headers and Phaser's Texture, TextureSource and frame
// parser with synthetic renderer calls. Even cancelled callbacks can be run.
function fixture(t, webgl=false) {
  const requests = [], writes = [], sheets = new Map(), removed = [];
  const sizes = new Map(Object.keys(GUARDIANS).map(sprite => [sprite, pixelSize(sprite)]));
  const originals = new Map(['Image','localStorage','window','HTMLCanvasElement'].map(k => [k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  t.after(() => {
    for (const [k,d] of originals) {
      if (d) Object.defineProperty(globalThis,k,d);
      else delete globalThis[k];
    }
    assert.deepEqual(writes, []);
  });
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>null, setItem:key=>writes.push(key), removeItem:key=>writes.push(key),
  }});
  globalThis.window = {};
  globalThis.HTMLCanvasElement = class {};
  globalThis.Image = class {
    set src(url) {
      this.url = url;
      const file = readFileSync('public'+url);
      this.width = file.readUIntLE(24,3)+1;
      this.height = file.readUIntLE(27,3)+1;
      this.bytes = file.length;
      requests.push(this);
    }
    removeAttribute(attr) { assert.equal(attr,'src'); this.cancelled = true; }
  };
  const world = new WorldScene(), battle = new BattleScene(), game = world.game;
  const uploads = new Set();
  game.config = {antialias:false};
  game.renderer = {
    gl:webgl ? {} : null,
    createTextureFromSource(image,width,height) {
      assert.deepEqual([width,height],[1280,320]);
      const handle = {image};
      uploads.add(handle);
      return handle;
    },
    setTextureFilter(handle,mode) { handle.filter=mode; },
    deleteTexture(handle) { assert.ok(uploads.delete(handle)); },
  };
  const textures = {
    game,
    exists:key => sizes.has(key) || key.startsWith('background_') || sheets.has(key),
    get:key => sheets.get(key),
    addSpriteSheet(key, image, config) {
      assert.equal(this.exists(key),false);
      const sheet = new Texture(this,key,image);
      parseSheet(sheet,0,0,0,image.width,image.height,config);
      sheets.set(key,sheet);
      return sheet;
    },
    remove(key) { sheets.get(key).destroy(); },
    removeKey(key) {
      assert.ok(sheets.delete(key), 'unexpected eviction '+key);
      removed.push(key);
    },
  };
  for (const scene of [world,battle]) {
    Object.assign(scene,{game,textures,registry:new Map(),time:{delayedCall(){}},
      load:{setBaseURL(){}, image(){}, start(){}, spritesheet(key){ assert.ok(key.startsWith('map-')); }}});
    const addImage = scene.add.image;
    scene.add.image = (x,y,key,frame) => {
      const image = addImage(x,y,key,frame);
      const set = image.setTexture.bind(image);
      image.setTexture = (key,frame) => {
        set(key,frame);
        const cut = sheets.get(key)?.frames[frame];
        const size = sizes.get(key) ?? (cut && [cut.width,cut.height]);
        if (size) [image.width,image.height] = size;
        return image;
      };
      return image.setTexture(key,frame);
    };
  }
  function map(id, spawn=true) {
    Object.assign(world,{locationKey:id, location:{map:{monsterTiles:[{col:5,row:6}]},bossEntry:BIOMES[id].words[0]},
      boss:null, worldLayer:{add(){}}, characterScales:{monster:1.5}, playerTile:{col:5,row:5},
      npcs:[],monsters:[],modalOpen:true,updatePinchZoom(){},addTrialMarker(){},showToast(){}});
    world.preload();
    if (spawn) world.spawnBoss();
    return world.boss?.image;
  }
  function fight(id, boss=true) {
    const entries = BIOMES[id].words.slice(0,5);
    battle.init({biomeKey:id,boss,wordEntry:entries[0],bossEntries:entries});
    battle.preload();
    battle.create();
    return battle.monster;
  }
  return {game,world,battle,map,fight,textures,sheets,sizes,requests,removed,uploads,step:()=>game.events.emit('poststep')};
}

test('both cold boots keep all originals and exactly the 45 other character models', t => {
  const {requests} = fixture(t);
  for (const useModel of [false,true]) {
    const boot = new BootScene(), images = [], sheets = [];
    boot.game.useModel = useModel;
    boot.cameras = {main:{setBackgroundColor(){}}};
    boot.load = {setBaseURL(){},on(){},image:(...args)=>images.push(args),spritesheet:key=>sheets.push(key)};
    boot.preload();
    assert.deepEqual(images.filter(([key])=>key.startsWith('boss_')).sort(),
      Object.values(BOSSES).map(({sprite})=>[sprite,pixelURL(sprite)]).sort());
    for (const {sprite} of [...BIOMES.ocean.words,...BIOMES.food.words]) {
      assert.deepEqual(images.find(([key]) => key === sprite), [sprite,pixelURL(sprite)]);
    }
    assert.equal(Object.keys(GUARDIANS).length,22);
    assert.equal(sheets.length,45);
    assert.deepEqual(sheets,Object.entries(CHARACTER_MODELS).filter(([id])=>!id.startsWith('boss_')).map(([,name])=>characterKey(name)));
  }
  assert.equal(requests.length,0);
});

test('forest, farm, ocean and food vocabulary loads from boot without guardian requests', t => {
  const {game,world,battle,map,textures,sizes,requests,step} = fixture(t);
  const boot = new BootScene(), images = new Map(), sheets = new Map();
  boot.cameras = {main:{setBackgroundColor(){}}};
  boot.load = {setBaseURL(){},on(){},image:(key,url)=>images.set(key,url),
    spritesheet:(key,url,config)=>sheets.set(key,{url,config})};
  boot.preload();
  for (const id of ['forest','farm','ocean','food']) {
    for (const entry of BIOMES[id].words) {
      const {sprite,word} = entry;
      const name = ({ocean_01:'crab',food_00:'trail-apple'})[sprite] ?? id+'-'+word;
      if (['sprout','mushroom','leaf','cow'].includes(word)) continue;
      const key = characterKey(name);
      assert.equal(images.get(sprite),pixelURL(sprite));
      sizes.set(sprite,pixelSize(sprite));
      const {url,config} = sheets.get(key);
      assert.equal(url,'assets/characters-2.5d/'+name+'.webp');
      assert.deepEqual(config,{frameWidth:224,frameHeight:224,endFrame:3});
      const data = readFileSync('public/'+url);
      const sheet = textures.addSpriteSheet(key,{
        width:data.readUIntLE(24,3)+1,height:data.readUIntLE(27,3)+1,
      },config);
      assert.equal(sheet.get(3).cutX,672);
      map(id,false);
      world.characterScales.monster = 1;
      const actor = world.placeCharacter(sprite,{col:5,row:6},false);
      world.monsters = [{...actor,entry}];
      battle.init({biomeKey:id,wordEntry:entry});
      battle.preload();
      battle.create();
      const state = () => [battle.question,battle.activeChoices.map(c=>[c.key,c.enabled]),
        battle.plan,battle.monsterHP,battle.playerHP];
      const initial = structuredClone(state());
      for (const enabled of [true,false,true]) {
        game.useModel = enabled;
        world.update(0,16);
        battle.update(0,16);
        assert.deepEqual(display(actor.image),[264,312,58]);
        assert.deepEqual(display(battle.monster),[700,270,250]);
        for (const image of [actor.image,battle.monster]) {
          assert.equal(image.texture.key,enabled ? key : sprite);
          assert.deepEqual([image.width,image.height],enabled ? [224,224] : sizes.get(sprite));
        }
        assert.equal(battle.monsterSprite,sprite);
        assert.deepEqual(state(),initial);
      }
      world.events.emit('shutdown');
      battle.events.emit('shutdown');
      step();
    }
  }
  assert.equal(requests.length,0);
});

test('pixel encounters, ordinary maps and ordinary fights need no guardian sheets', t => {
  const {game,world,battle,map,fight,requests,step} = fixture(t);
  map('forest',false);
  world.update(0,16);
  world.events.emit('shutdown');
  fight('cave',false);
  battle.update(0,16);
  battle.events.emit('shutdown');
  game.useModel = false;
  for (const id of Object.keys(BOSSES)) {
    const image = map(id);
    world.update(0,16);
    assert.equal(image.texture.key,BOSSES[id].sprite);
    world.events.emit('shutdown');
    const target = fight(id);
    battle.update(0,16);
    assert.equal(target.texture.key,BOSSES[id].sprite);
    battle.events.emit('shutdown');
    step();
  }
  assert.equal(requests.length,0);
});

for (const webgl of [false,true]) test(`${webgl?'WebGL':'Canvas'} stub: 22 map to battle handoffs preserve live combat and reload an evicted biome`, t => {
  const {game,world,battle,map,fight,sheets,requests,uploads,step} = fixture(t,webgl);
  const route = [...Object.keys(BOSSES),'forest'];
  for (const [i,id] of route.entries()) {
    const {sprite,mapSize=78,battleSize=290} = BOSSES[id];
    const image = map(id);
    step();
    assert.equal(sheets.size,0);
    assert.equal(requests.length,i+1);
    assert.equal(requests[i].url,'/assets/characters-2.5d/'+GUARDIANS[sprite]+'.webp');
    assert.equal(image.texture.key,sprite);
    world.playerTile = {col:6,row:6};
    requests[i].onload();
    world.update(0,16);
    const key = model(id);
    assert.deepEqual([...sheets.keys()],[key]);
    assert.equal(uploads.size,webgl ? 1 : 0);
    const sheet = sheets.get(key);
    assert.equal(sheet.source[0].scaleMode,0);
    if (webgl) assert.equal(sheet.source[0].glTexture.filter,0);
    const frame = sheet.get(3);
    assert.deepEqual([frame.cutX,frame.cutY,frame.width,frame.height],[960,0,320,320]);
    assert.deepEqual([image.texture.key,image.frame.name],[key,3]);
    assert.deepEqual(display(image),[264,312,mapSize*1.5]);
    world.events.emit('shutdown');
    const target = fight(id);
    step();
    assert.equal(target.texture.key,key);
    battle.monsterHP--;
    battle.playerHP--;
    const question = structuredClone(battle.question), choices = battle.activeChoices;
    const keys = choices.map(c=>c.key);
    for (const enabled of [false,true,false,true]) {
      game.useModel = enabled;
      battle.update(0,16);
      assert.equal(target.texture.key,enabled ? key : sprite);
      assert.deepEqual(display(target),[700,270,battleSize]);
      assert.equal(battle.monsterSprite,sprite);
      assert.deepEqual(battle.plan,BIOME_BOSS_PLANS[id]);
      assert.deepEqual([battle.monsterHP,battle.playerHP],[id==='robots'?5:4,3]);
      assert.deepEqual(battle.question,question);
      assert.equal(battle.activeChoices,choices);
      assert.deepEqual(choices.map(c=>c.key),keys);
      assert.ok(choices.every(c=>c.isEnabled()));
    }
    assert.equal(requests.length,i+1);
    battle.events.emit('shutdown');
  }
  step();
  assert.equal(sheets.size,0);
  assert.equal(uploads.size,0);
  t.diagnostic('22 sheets, bytes '+requests.slice(0,22).reduce((sum,r)=>sum+r.bytes,0)+', requests with forest revisit '+requests.length);
});

test('one pending request survives rapid toggles, same-biome scene changes and battle retry', t => {
  const {game,world,battle,map,fight,requests,sheets,step} = fixture(t);
  game.useModel = false;
  const image = map('robots');
  for (let i=0; i<31; i++) {
    game.useModel = i%2 === 0;
    world.update(0,16);
    assert.equal(image.texture.key,'boss_robots');
  }
  world.events.emit('shutdown');
  fight('robots');
  step();
  battle.events.emit('shutdown');
  const target = fight('robots');
  step();
  assert.equal(requests.length,1);
  assert.equal(target.texture.key,'boss_robots');
  const question = structuredClone(battle.question);
  const choices = battle.activeChoices.map(c=>c.key);
  battle.playerHP = 2;
  requests[0].onload();
  assert.equal(image.texture.key,'boss_robots');
  battle.update(0,16);
  assert.equal(target.texture.key,model('robots'));
  assert.equal(battle.playerHP,2);
  assert.deepEqual(battle.question,question);
  assert.deepEqual(battle.activeChoices.map(c=>c.key),choices);
  assert.equal(sheets.size,1);
  battle.events.emit('shutdown');
  map('robots');
  step();
  world.update(0,16);
  assert.equal(world.boss.image.texture.key,model('robots'));
  assert.equal(requests.length,1);
});

test('late success in pixel mode, error, wrong size and registration failure keep the original and allow retry', t => {
  const {game,battle,fight,requests,sheets,textures,step} = fixture(t);
  const target = fight('time');
  const original = display(target);
  const toggle = enabled => { game.useModel = enabled; battle.update(0,16); };
  toggle(false);
  requests[0].onload();
  assert.equal(sheets.size,0);
  toggle(true);
  const add = textures.addSpriteSheet;
  t.mock.method(console,'warn',()=>{});
  for (const fail of [
    image => image.onerror(),
    image => { image.width--; image.onload(); },
    image => {
      textures.addSpriteSheet = (...args) => { add.apply(textures,args); throw Error('bad frame'); };
      image.onload();
      textures.addSpriteSheet = add;
    },
  ]) {
    const n = requests.length;
    fail(requests.at(-1));
    for (let i=0;i<30;i++) battle.update(0,16);
    assert.equal(requests.length,n);
    assert.equal(sheets.size,0);
    assert.equal(target.texture.key,'boss_time');
    assert.deepEqual(display(target),original);
    toggle(false);
    toggle(true);
    assert.equal(requests.length,n+1);
  }
  requests.at(-1).onerror();
  battle.events.emit('shutdown');
  const retry = fight('time');
  step();
  requests.at(-1).onload();
  battle.update(0,16);
  assert.equal(retry.texture.key,model('time'));
  assert.deepEqual(display(retry),original);
});

test('rapid map changes cancel obsolete images, ignore stale callbacks and release listeners', t => {
  const {game,world,map,requests,sheets,step} = fixture(t);
  const late = [];
  for (const id of ['forest','shapes','forest','cave','time','robots','cave']) {
    const image = map(id);
    step();
    assert.equal(requests.filter(r=>!r.cancelled).length,1);
    for (const callback of late) callback();
    world.update(0,16);
    assert.equal(image.texture.key,BOSSES[id].sprite);
    assert.equal(sheets.size,0);
    late.push(requests.at(-1).onload);
    world.events.emit('shutdown');
    assert.equal(world.events.listenerCount('destroy'),0);
  }
  step();
  assert.ok(requests.every(r=>r.cancelled && !r.onload && !r.onerror));
  assert.equal(game.events.listenerCount('poststep'),0);
  map('forest');
  const last = requests.at(-1).onload;
  world.events.emit('destroy');
  game.events.emit('destroy');
  last();
  assert.equal(requests.at(-1).cancelled,true);
  assert.equal(sheets.size,0);
});

test('overlap pins paused owners, permits two different sheets and never evicts a foreign replacement', t => {
  const {world,battle,map,fight,requests,sheets,removed,step} = fixture(t);
  const a = map('forest');
  requests[0].onload();
  world.update(0,16);
  world.events.emit('pause');
  const b = fight('desert');
  requests[1].onload();
  battle.update(0,16);
  step();
  assert.deepEqual([...sheets.keys()],[a.texture.key,b.texture.key]);
  assert.equal(sheets.size,2);
  battle.events.emit('shutdown');
  step();
  assert.deepEqual(removed,[model('desert')]);
  world.events.emit('resume');
  const shared = fight('forest');
  world.events.emit('shutdown');
  step();
  assert.equal(shared.texture.key,model('forest'));
  assert.equal(sheets.size,1);
  assert.equal(requests.length,2);
  battle.events.emit('shutdown');
  const foreign = {};
  sheets.set(model('forest'),foreign);
  step();
  assert.equal(sheets.get(model('forest')),foreign);
  assert.deepEqual(removed,[model('desert')]);
});
