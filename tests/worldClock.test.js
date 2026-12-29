import test from 'node:test';
import assert from 'node:assert/strict';
import {BIOMES} from '../src/data/vocab.js';
import {BOSSES,BIOME_BOSS_PLANS} from '../src/data/bosses.js';
import {getLocation} from '../src/data/locations.js';
import {locationRequirement} from '../src/data/adventure.js';
import {newLesson} from '../src/data/lessons.js';
import {normalizeWorldClock,advanceWorldClock,worldSky,PHASE_MS,DAY_MS,OUTDOOR_CLOCK_KEYS} from '../src/data/worldClock.js';
import fs from 'node:fs';
test('time grove has its own eight words, art, accessible map and boss plan',()=>{
 const l=getLocation('time',0);assert.equal(l.words.length,8);assert.ok(l.map.monsterTiles.length>=8);assert.equal(l.background,'background_time');
 assert.equal(newLesson('time').sprites.length,8);assert.equal(locationRequirement('time'),1);
 assert.equal(BOSSES.time.sprite,'boss_time');assert.equal(BIOME_BOSS_PLANS.time.length,5);
 for(const key of [...BIOMES.time.words.map(w=>w.sprite),BOSSES.time.sprite])assert.ok(fs.existsSync('public/assets/sprites/'+key+'.png'),key);
 assert.ok(fs.existsSync('public/assets/backgrounds/background_time.png'));
});
test('outdoor play clock transitions through all periods and weather without penalties',()=>{
 assert.deepEqual([0,1,2,3].map(i=>worldSky(i*PHASE_MS).word),['morning','afternoon','evening','night']);
 assert.equal(worldSky(DAY_MS).word,'morning');
 assert.equal(new Set([0,1,2,3].map(i=>worldSky(i*DAY_MS).weather)).size,4);
 assert.equal(normalizeWorldClock(null),0);assert.equal(advanceWorldClock(100,99999),1100);assert.equal(advanceWorldClock(100,-1),100);
 assert.ok(OUTDOOR_CLOCK_KEYS.has('time'));assert.ok(!OUTDOOR_CLOCK_KEYS.has('cave'));assert.ok(!OUTDOOR_CLOCK_KEYS.has('redbok_house'));
});
