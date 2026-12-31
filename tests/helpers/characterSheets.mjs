import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import Texture from 'phaser/src/textures/Texture.js';
import parseSheet from 'phaser/src/textures/parsers/SpriteSheet.js';
import Size from 'phaser/src/gameobjects/components/Size.js';
import { BOSSES } from '../../src/data/bosses.js';
import { BIOMES } from '../../src/data/vocab.js';
import { createShapeTextures } from '../../src/ui/shapeTextures.js';
import optimized from '../../src/data/optimizedAssets.json' with { type: 'json' };
import { GUARDIANS, CHARACTER_MODELS, characterFrameSize } from '../../src/ui/characterArt.js';

register('./sceneLoader.mjs', import.meta.url);
const { WorldScene } = await import('../../src/scenes/WorldScene.js');
const { BattleScene } = await import('../../src/scenes/BattleScene.js');
export const pixelURL = sprite => optimized['sprites/'+sprite] ?? 'assets/sprites/'+sprite+'.png';

export function dimensions(data) {
  if (data.toString('ascii',12,16) === 'IHDR') return [data.readUInt32BE(16), data.readUInt32BE(20)];
  if (data.toString('ascii',12,16) === 'VP8X') return [data.readUIntLE(24,3)+1, data.readUIntLE(27,3)+1];
  assert.equal(data.toString('ascii',12,16),'VP8L');
  const bits = data.readUInt32LE(21);
  return [(bits & 16383)+1, ((bits >>> 14) & 16383)+1];
}
const pixelSize = sprite => dimensions(readFileSync('public/'+pixelURL(sprite)));

export function display(image) {
  assert.ok(image.visible && image.active);
  return [image.x, image.y, Math.round(Math.max(image.width*image.scaleX, image.height*image.scaleY))];
}

// Use the checked-in headers and Phaser's Texture, TextureSource and frame
// parser with synthetic renderer calls. Even cancelled callbacks can be run.
export function fixture(t, webgl=false) {
  const requests = [], vocabularyRequests = [], writes = [], sheets = new Map(), removed = [];
  const sizes = new Map(Object.keys(GUARDIANS).map(sprite => [sprite, pixelSize(sprite)]));
  // The six shape originals are Canvas textures. Read their actual boot dimensions.
  createShapeTextures({textures:{
    exists:key=>sizes.has(key),
    createCanvas(key,w,h) {
      return {
        context:{beginPath(){}, arc(){}, rect(){}, moveTo(){}, lineTo(){}, bezierCurveTo(){},
          closePath(){}, fill(){}, stroke(){}},
        refresh(){ sizes.set(key,[w,h]); },
      };
    },
  }});
  for (const [sprite, name] of Object.entries(CHARACTER_MODELS)) {
    if (characterFrameSize(name) === 224 && !sizes.has(sprite)) sizes.set(sprite, pixelSize(sprite));
  }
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
      [this.width,this.height] = dimensions(file);
      this.bytes = file.length;
      (this.height === 224 ? vocabularyRequests : requests).push(this);
    }
    removeAttribute(attr) { assert.equal(attr,'src'); this.cancelled = true; }
  };
  const world = new WorldScene(), battle = new BattleScene(), game = world.game;
  const uploads = new Set();
  game.config = {antialias:false};
  game.renderer = {
    gl:webgl ? {} : null,
    createTextureFromSource(image,width,height) {
      assert.deepEqual([width,height],height === 224 ? [896,224] : [1280,320]);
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
  function attach(scene) {
    Object.assign(scene,{game,textures,registry:new Map(),time:{delayedCall(){}},
      load:{setBaseURL(){}, image(){}, start(){}, spritesheet(key){ assert.ok(key.startsWith('map-')); }}});
    const addImage = scene.add.image;
    scene.add.image = (x,y,key,frame) => {
      const image = addImage(x,y,key,frame);
      Object.defineProperty(image,'scale',{get:()=>image.scaleX});
      image.destroy = () => { image.emit('destroy',image); image.active=false; };
      image.setDepth = depth => { image.depth=depth; return image; };
      image.setAlpha = alpha => { image.alpha=alpha; return image; };
      image.setTintFill = tint => { image.tint=tint; return image; };
      const set = image.setTexture.bind(image);
      image.setTexture = (key,frame) => {
        set(key,frame);
        const cut = sheets.get(key)?.frames[frame];
        const [realWidth,realHeight] = sizes.get(key) ?? [image.width,image.height];
        Size.setSizeToFrame.call(image,cut ?? {realWidth,realHeight});
        return image;
      };
      return image.setTexture(key,frame);
    };
    return scene;
  }
  attach(world);
  attach(battle);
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
  return {game,world,battle,map,fight,attach,textures,sheets,sizes,requests,vocabularyRequests,writes,removed,uploads,step:()=>game.events.emit('poststep')};
}
