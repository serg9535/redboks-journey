import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapPose, motion, sampleClip } from '../src/ui/heroActor.js';
import { getHeroStyle, setHeroStyle } from '../src/data/settings.js';
import { placeHat } from '../src/ui/hats.js';

test('switching styles on the bed keeps the pixel hat on the head and standing restores it',()=>{
  const hat = {
    setPosition(x,y) { this.position=[x,y]; return this; },
    setRotation(angle) { this.angle=angle; return this; },
    setScale(x,y) { this.scale=[x,y]; return this; },
  };
  const player = {x:100,y:150,displayHeight:60,rotation:-Math.PI/2,flipX:true};
  placeHat(hat,player,1.2);
  assert.deepEqual(hat.position,[82,150]);
  assert.equal(hat.angle,player.rotation);
  assert.deepEqual(hat.scale,[-1.2,1.2]);
  player.rotation=0;
  placeHat(hat,player);
  assert.deepEqual(hat.position,[100,132]);
  assert.equal(hat.angle,0);
  assert.deepEqual(hat.scale,[-1,1]);
});

test('hero atlas has every Blender frame and the correct projected hat sockets',()=>{
  const read = path => JSON.parse(readFileSync(new URL('../docs/2.5d/hero-v02/'+path,import.meta.url),'utf8'));
  const poses = {...read('motion.json').frames,...read('battle/reactions.json')};
  assert.equal(Object.keys(poses).length,72);
  for (const [index,[name,pose]] of Object.entries(poses).entries()) {
    const [frame,...socket] = motion.sockets[name];
    assert.equal(frame,index);
    assert.ok(socket.every((value,i)=>Math.abs(value-pose.hat[i])<.00001),name);
  }
  for(const clip of Object.values(motion.clips)) {
    for(const [name,ms] of clip) assert.ok(motion.sockets[name] && ms>0);
  }
});

test('each step displays all eight phases in the right direction regardless of frame time',()=>{
  for (const dir of ['front','back','left','right']) {
    for(let i=0;i<8;i++) {
      const expected=dir+'-walk-'+i;
      assert.equal(mapPose(dir,1-(i+.5)/8,12345),expected);
      assert.equal(sampleClip(dir+'-walk',i*20),expected);
    }
    assert.equal(mapPose(dir,0,5000),dir+'-walk-7');
    assert.equal(mapPose(dir,null,0),dir+'-rest-0');
  }
});

test('hero preference is independent of progress and also works without storage',()=>{
  const values = new Map([['redbok_adventure','saved']]);
  globalThis.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  assert.equal(getHeroStyle(),'model');
  setHeroStyle('pixel');
  setHeroStyle('invalid');
  assert.equal(getHeroStyle(),'pixel');
  assert.equal(values.get('redbok_adventure'),'saved');
  delete globalThis.localStorage;
  setHeroStyle('model');
  assert.equal(getHeroStyle(),'model');
  setHeroStyle('pixel');
  assert.equal(getHeroStyle(),'pixel');
});
