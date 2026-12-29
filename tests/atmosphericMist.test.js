import test from 'node:test';
import assert from 'node:assert/strict';
import Phaser from './helpers/sceneStub.mjs';
import { FogOfWar } from '../src/world/FogOfWar.js';
import { createMistField, TEXELS as T } from '../src/world/atmosphericMist.js';
import { installWoodland } from '../src/world/woodlandView.js';
import { WorldCamera } from '../src/world/WorldCamera.js';
import { BIOME_ART } from '../src/world/biomePlan.js';

function setup(radius = 2) {
  const scene = new Phaser.Scene();
  scene.layout = Array(20).fill('.'.repeat(32));
  scene.worldLayer = { list:[], add(items) { this.list.push(...[items].flat()); } };
  scene.tweens.addCounter = config => ({
    stop() {}, advance: fraction => config.onUpdate({getValue:()=>fraction}),
  });
  scene.fog = new FogOfWar(scene,scene.worldLayer,scene.layout,[],radius);
  scene.fog.reveal(12,9,true);
  return scene;
}

function field(key, fog, variant = 0) {
  const data = new Uint8ClampedArray(32*20*T*T*4);
  const update = createMistField(key,variant,fog,data);
  const alpha = (x,y) => data[(y*32*T+x)*4+3];
  assert.equal(update(),640);
  return {data,update,alpha,center:(c,r)=>alpha(c*T+T/2,r*T+T/2)};
}

// Include the one-texel apron sampled by LINEAR at fractional camera
// positions, even at diagonals. Every convex combination is then safe.
function checkCoverage(fog, mask) {
  fog.tiles.forEach((row,r) => row.forEach(({alpha},c) => {
    const min = alpha === .9 ? 255 : Math.ceil(255*alpha);
    for (let y=Math.max(0,r*T-1); y<=Math.min(20*T-1,(r+1)*T); y++) {
      for (let x=Math.max(0,c*T-1); x<=Math.min(32*T-1,(c+1)*T); x++) {
        if (mask.alpha(x,y)<min) assert.fail('fog leak at '+[c,r,x,y,alpha]);
      }
    }
  }));
}

test('all palettes have opaque textured banks, a feathered interior and clear interaction space', () => {
  const colors = new Set();
  for (const key of ['forest',...Object.keys(BIOME_ART)]) {
    const {fog} = setup();
    const mask = field(key,fog);
    checkCoverage(fog,mask);
    assert.equal(mask.center(12,9),0);
    for (const [x,y] of [[11,9],[13,9],[12,8],[12,10]]) assert.equal(mask.center(x,y),0);
    const edge = Array.from({length:T}, (_,i)=>mask.alpha(14*T+i,9*T+6));
    assert.ok(new Set(edge).size>=6 && edge.at(-1)===255);
    const red = Array.from({length:8*T}, (_,i)=>mask.data[i*4]);
    assert.ok(new Set(red).size>8);
    if (key==='cave') assert.ok(Math.max(...red)<55);
    colors.add(mask.data.slice(0,3).join());
  }
  assert.equal(colors.size,1+Object.keys(BIOME_ART).length);
});

test('interrupted movement keeps exact memory, cannot thin the old alpha and only repaints local changes', () => {
  const {fog} = setup();
  const mask = field('forest',fog);
  assert.equal(mask.update(),0);
  for (let c=13; c<=19; c++) {
    fog.reveal(c,9);
    for (const fraction of c===13 ? [.25,.5] : [.6,1]) {
      fog.fade.advance(fraction);
      const count = mask.update();
      assert.ok(count>0 && count<=135);
      checkCoverage(fog,mask);
    }
  }
  const visited = fog.visitedTiles();
  assert.equal(visited.length,12*5);
  assert.equal(fog.visible.size,25);
  assert.ok(mask.center(13,9)>=128 && mask.center(13,9)<180);
  assert.equal(mask.center(22,9),255);
  assert.deepEqual(mask.data,field('forest',fog).data);
  assert.notDeepEqual(mask.data,field('forest',fog,1).data);
  assert.deepEqual(fog.visitedTiles(),visited);
});

test('reusing cloud noise never shares exploration, palette or a previous layout stride', () => {
  const first = setup().fog;
  const ocean = field('ocean',first,4);
  const original = ocean.data.slice();
  first.reveal(18,9,true);
  ocean.update();
  assert.notDeepEqual(ocean.data,original);
  const second = setup().fog;
  const farm = field('farm',second,4);
  assert.notDeepEqual(farm.data,original);
  assert.deepEqual(field('ocean',second,4).data,original);
  // End two rows before the first revealed cell to exclude its blur halo.
  const small = {radius:2,tiles:second.tiles.slice(0,5).map(row=>row.slice(0,11))};
  const crop = new Uint8ClampedArray(11*5*T*T*4);
  assert.equal(createMistField('ocean',4,small,crop)(),55);
  for (let y=0; y<5*T; y++) {
    const from = y*32*T*4;
    assert.deepEqual(crop.slice(y*11*T*4,(y+1)*11*T*4),original.slice(from,from+11*T*4));
  }
  assert.notDeepEqual(field('ocean',second,5).data,original);
  assert.deepEqual(field('ocean',second,4).data,original);
  assert.deepEqual(ocean.data,field('ocean',first,4).data);
});

test('cave reacts to torch, chick and shrinking sight without stale transparent pixels', () => {
  const {fog} = setup(1);
  const mask = field('cave',fog);
  for (const radius of [1,2,3,4,1]) {
    fog.radius = radius;
    fog.reveal(12,9,true);
    mask.update();
    checkCoverage(fog,mask);
    assert.equal(fog.visible.size,(2*radius+1)**2);
    assert.equal(mask.center(12,9),0);
    assert.ok(mask.center(13,9)<80);
    assert.ok(mask.center(13+radius,9)>=128);
  }
  fog.reveal(0,0,true);
  mask.update();
  checkCoverage(fog,mask);
  assert.equal(mask.center(0,0),0);
  assert.equal(fog.visible.size,4);
});

function woodland() {
  const scene = setup();
  Object.assign(scene,{locationKey:'forest',mapVariant:0,location:{palette:{edge:0}},
    characterScales:{player:1},monsters:[],player:{x:600,y:456},model:scene.add.image(600,456,'model'),
    walls:scene.add.graphics(),mapBackground:scene.add.graphics(),removed:[],calls:[],
    cameras:{main:{setBackgroundColor(){},setZoom(z){this.zoom=z;},setBounds(){},startFollow(){},
      removeBounds(){},stopFollow(){},centerOn(){}}}});
  const ctx = {drawImage(){},save(){},restore(){},scale(){},putImageData(){}};
  scene.textures.get = () => ({has:()=>true,source:[{width:1536,height:720}],setFilter(){},
    get:()=>({source:{image:{}}})});
  scene.textures.remove = name => scene.removed.push(name);
  scene.textures.createCanvas = (name,w,h) => {
    const texture = {imageData:{data:new Uint8ClampedArray(w*h*4)},getContext:()=>ctx,
      refresh(){scene.calls.push(name);}, setFilter(mode){scene.calls.push(mode);}};
    if (name==='world-mist') scene.mist = texture;
    return texture;
  };
  installWoodland(scene,0);
  scene.frame = () => scene.events.emit('postupdate');
  return scene;
}

test('forest uses one world texture at every zoom, updates after hidden movement and releases both canvases', () => {
  const scene = woodland();
  scene.game.useModel = false;
  scene.frame();
  assert.deepEqual(scene.calls,[]);
  scene.game.useModel = true;
  scene.frame();
  const mist = scene.worldLayer.list.find(o=>o.texture?.key==='world-mist');
  assert.deepEqual(scene.calls.slice(-2),['world-mist',0]);
  scene.calls.length = 0;
  for (const [w,h] of [[844,390],[390,844],[2048,1440]]) {
    const camera = new WorldCamera(scene.cameras.main,scene.player,1536,960,w,h);
    for (const zoom of [.6,1,1.37,2.2]) {
      camera.setZoom(zoom);
      scene.frame();
      assert.deepEqual([mist.x,mist.y,mist.displayWidth,mist.displayHeight],[0,0,1536,960]);
      assert.equal(mist.visible,true);
      assert.equal(scene.fog.graphics.visible,false);
    }
  }
  scene.game.useModel = false;
  scene.fog.reveal(13,9,true);
  scene.frame();
  assert.equal(mist.visible,false);
  assert.equal(scene.fog.graphics.visible,true);
  assert.deepEqual(scene.calls,[]);
  scene.game.useModel = true;
  scene.frame();
  assert.deepEqual(scene.calls,['world-mist',0]);
  assert.deepEqual(scene.mist.imageData.data,field('forest',scene.fog).data);
  scene.events.emit('shutdown');
  assert.equal(scene.events.listenerCount('postupdate'),0);
  assert.deepEqual(scene.removed.sort(),['woodland-ground','world-mist']);
});

test('a failed mist upload immediately restores live tile fog and never shows the stale image', t => {
  const scene = woodland();
  scene.frame();
  const warn = t.mock.method(console,'warn',()=>{});
  scene.mist.refresh = () => { throw Error('upload'); };
  scene.fog.reveal(13,9,true);
  scene.frame();
  scene.frame();
  assert.equal(warn.mock.callCount(),1);
  assert.equal(scene.fog.graphics.visible,true);
  assert.equal(scene.images.find(o=>o.texture?.key==='world-mist').visible,false);
  scene.events.emit('shutdown');
  assert.ok(scene.removed.includes('world-mist'));
});

test('forest without a terrain canvas keeps the original map and fog', () => {
  const scene = woodland();
  scene.textures.createCanvas = () => null;
  scene.frame();
  assert.ok(scene.walls.visible && scene.mapBackground.visible && scene.fog.graphics.visible);
  assert.equal(scene.mist,undefined);
  scene.events.emit('shutdown');
  assert.deepEqual(scene.removed,[]);
});
