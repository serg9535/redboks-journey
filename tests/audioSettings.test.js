import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeAudioSettings,getAudioSettings,setAudioSetting,AUDIO_DEFAULTS} from '../src/data/audioSettings.js';
import {AMBIENT_CHORDS,AMBIENT_STEP_SECONDS} from '../src/data/ambientScore.js';
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
test('audio controls are independent, safe, bounded and do not enable music/effects by default',()=>{
 assert.deepEqual(normalizeAudioSettings(null),AUDIO_DEFAULTS);
 assert.deepEqual(normalizeAudioSettings({voice:2,music:-1,effects:'on'}),{voice:1,music:0,effects:0});
 assert.equal(setAudioSetting('music',.2),true);assert.equal(getAudioSettings().voice,1);assert.equal(getAudioSettings().music,.2);
 assert.equal(setAudioSetting('voice',0),true);assert.equal(getAudioSettings().voice,0);assert.equal(getAudioSettings().music,.2);
 assert.equal(setAudioSetting('bad',1),false);assert.equal(setAudioSetting('effects',Infinity),false);
});
test('ambient score bounded original notes and sparse timing',()=>{
 assert.equal(AMBIENT_CHORDS.length,4);assert.ok(AMBIENT_CHORDS.every(c=>c.length===3&&c.every(f=>f>100&&f<500)));
 assert.ok(AMBIENT_STEP_SECONDS>=3);
});
