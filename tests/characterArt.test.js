import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHARACTER_MODELS, CHARACTER_FRAME, characterKey, characterFrameCount, characterArt, faceNearby, paintCharacter } from '../src/ui/characterArt.js';

const textures = {
  exists: key => Object.values(CHARACTER_MODELS).some(name => key === characterKey(name)),
  get: () => ({ has: frame => Number.isInteger(frame) && frame >= 0 && frame <= 6 }),
};
test('all character sheets have the selected poses and keep original identity', () => {
  assert.equal(CHARACTER_FRAME, 320);
  assert.equal(Object.keys(CHARACTER_MODELS).length, 139);
  assert.equal(new Set(Object.values(CHARACTER_MODELS)).size, Object.keys(CHARACTER_MODELS).length);
  for (const [sprite, name] of Object.entries(CHARACTER_MODELS)) {
    assert.ok(fs.statSync('public/assets/characters-2.5d/' + name + '.webp').size > 1000);
    assert.deepEqual(characterArt(textures, true, sprite, 'back'), {key:characterKey(name),frame:2});
    assert.deepEqual(characterArt(textures, false, sprite), {key:sprite,frame:undefined});
    assert.deepEqual(characterArt(textures, true, sprite, 'happy'), {key:characterKey(name),frame:characterFrameCount(name)===4?0:6});
  }
});
test('fallback on missing optional sheet or unsupported character', () => {
  assert.deepEqual(characterArt({exists:()=>false},true,'npc_bee','happy'),{key:'npc_bee',frame:undefined});
  assert.deepEqual(characterArt(textures,true,'unknown_npc','happy'),{key:'unknown_npc',frame:undefined});
  assert.deepEqual(characterArt({exists:()=>false},true,'npc_teacher','happy'),{key:'npc_teacher',frame:undefined});
  assert.deepEqual(characterArt({...textures,get:()=>({has:()=>false})},true,'npc_bee'),{key:'npc_bee',frame:undefined});
});
test('map characters turn toward a nearby player only', () => {
  const p={col:5,row:5};
  assert.equal(faceNearby(p,{col:4,row:5}),'left');
  assert.equal(faceNearby(p,{col:6,row:5}),'right');
  assert.equal(faceNearby(p,{col:5,row:4}),'back');
  assert.equal(faceNearby(p,{col:5,row:6}),'front');
  assert.equal(faceNearby(p,{col:5,row:1}),'front');
});
test('style toggle preserves visual size, position and avoids repeated texture resets', () => {
  let changes=0;
  const image={ active:true, texture:{key:'npc_merchant'},frame:{name:'__BASE'},width:100,height:80,scaleX:.58,scaleY:.58,x:8,y:9,
    setTexture(key,frame){changes++;this.texture={key};this.frame={name:frame};this.width=key==='npc_merchant'?100:320;this.height=key==='npc_merchant'?80:320;return this;},
    setScale(x,y){this.scaleX=x;this.scaleY=y;return this;}
  };
  const game={useModel:true};const scene={game,textures};
  paintCharacter(scene,image,'npc_merchant','listening');
  assert.equal(image.texture.key,'character-model-merchant');assert.equal(image.frame.name,5);
  assert.ok(Math.abs(image.width*image.scaleX-58)<1e-8);
  paintCharacter(scene,image,'npc_merchant','listening');
  assert.equal(changes,1);
  game.useModel=false;paintCharacter(scene,image,'npc_merchant');
  assert.equal(image.texture.key,'npc_merchant');
  assert.ok(Math.abs(image.width*image.scaleX-58)<1e-8);
  assert.deepEqual([image.x,image.y],[8,9]);
});
