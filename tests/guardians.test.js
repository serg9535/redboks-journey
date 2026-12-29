import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BIOMES} from '../src/data/vocab.js';
import {BOSSES,BIOME_BOSS_PLANS} from '../src/data/bosses.js';
test('every biome has dedicated distinct boss texture and phase plan',()=>{
 const keys=Object.keys(BIOMES);const textures=new Set();
 for(const key of keys){
   const b=BOSSES[key];assert.ok(b?.name,key);assert.ok(b.sprite,key);assert.ok(!textures.has(b.sprite),key);textures.add(b.sprite);
   assert.ok(fs.existsSync('public/assets/sprites/'+b.sprite+'.png'),key);assert.ok(BIOME_BOSS_PLANS[key]?.length>=5,key);
 }
 assert.equal(textures.size,keys.length);
});