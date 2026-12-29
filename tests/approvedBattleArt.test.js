import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PROP_MODELS,propKey,propAppearance,propTexture,paintProp,FOREST_ARENA,arenaAppearance } from '../src/ui/approvedBattleArt.js';
import { characterArt,characterKey,characterFrameCount } from '../src/ui/characterArt.js';
const textures={exists:key=>key===FOREST_ARENA||Object.values(PROP_MODELS).some(n=>key===propKey(n))||['sprout','mushroom','leaf'].some(n=>key===characterKey(n)),get:()=>({has:f=>f>=0&&f<4})};
test('V02 forest only; missing assets and pixel mode keep the original background and dim',()=>{
  assert.deepEqual(arenaAppearance(textures,true,'forest','background_forest'),{key:FOREST_ARENA,dim:.18});
  assert.deepEqual(arenaAppearance(textures,false,'forest','background_forest'),{key:'background_forest',dim:.3});
  assert.deepEqual(arenaAppearance(textures,true,'cave','background_cave'),{key:'background_cave',dim:.3});
  assert.deepEqual(arenaAppearance({exists:()=>false},true,'forest','background_forest'),{key:'background_forest',dim:.3});
  assert.ok(fs.statSync('public/assets/arena-2.5d/forest-v02.webp').size>1000);
});
test('all seven approved props and FX, stable old IDs and model-only descriptive names',()=>{
  assert.equal(Object.keys(PROP_MODELS).length,7);
  for(const [sprite,name] of Object.entries(PROP_MODELS)){
    assert.equal(propTexture(textures,true,sprite),propKey(name));
    assert.equal(propTexture(textures,false,sprite),sprite);
    assert.ok(fs.statSync('public/assets/props-2.5d/'+name+'.webp').size>1000);
  }
  assert.equal(propTexture(textures,true,'fx_tornado'),'fx_tornado');
  assert.equal(propAppearance(textures,true,'item_crystal_gun','crystal gun','old').word,'crystal wand');
  assert.equal(propAppearance(textures,false,'item_crystal_gun','crystal gun','old').word,'crystal gun');
  assert.equal(propAppearance({exists:()=>false},true,'item_crystal_gun','crystal gun','old').word,'crystal gun');
});
test('three new vocabulary models use existing sprite IDs with four directions',()=>{
 for(const [key,name] of Object.entries({forest_00:'sprout',forest_01:'mushroom',forest_04:'leaf'})){
  assert.equal(characterFrameCount(name),4);
  assert.deepEqual(characterArt(textures,true,key,'right'),{key:characterKey(name),frame:3});
  assert.deepEqual(characterArt(textures,true,key,'happy'),{key:characterKey(name),frame:0});
  assert.deepEqual(characterArt(textures,false,key,'right'),{key,frame:undefined});
 }
});
test('prop swap preserves current visual size for held items and effects',()=>{
 const image={active:true,texture:{key:'item_sword'},frame:{name:'__BASE'},width:512,height:512,scaleX:72/512,scaleY:72/512,
  setTexture(key){this.texture={key};this.width=this.height=key==='item_sword'?512:320;return this;},
  setScale(x,y){this.scaleX=x;this.scaleY=y;}};
 const game={useModel:true},scene={game,textures};
 paintProp(scene,image,'item_sword');assert.equal(image.texture.key,'prop-model-sword');
 assert.ok(Math.abs(image.width*image.scaleX-72)<1e-8);
 game.useModel=false;paintProp(scene,image,'item_sword');assert.equal(image.texture.key,'item_sword');
 assert.ok(Math.abs(image.width*image.scaleX-72)<1e-8);
});
