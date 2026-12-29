import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { ALL_LOCATION_KEYS, bossKey, getLocation } from '../src/data/locations.js';
import { markBossDefeated } from '../src/data/progress.js';
import { setDevMode } from '../src/data/settings.js';
import { locationBadge } from '../src/ui/locationBadges.js';

register('./helpers/sceneLoader.mjs', import.meta.url);
const { WorldScene } = await import('../src/scenes/WorldScene.js');

let storage;
test.beforeEach(() => {
  storage = new Map();
  globalThis.localStorage = {getItem:k=>storage.get(k)??null, setItem:(k,v)=>storage.set(k,v)};
});

function picker(current, keys, defeatedSprites=[], page=0) {
  const scene = new WorldScene();
  scene.locationKey = current;
  scene.defeatedSprites = defeatedSprites;
  scene.touch = {reset(){}};
  scene.uiLayer = {add(){}};
  scene.modalObjects = [];
  scene.scene.start = (name,data) => { scene.destination = {name,data}; };
  const labels = [];
  const text = scene.add.text;
  scene.add.text = (x,y,label) => {
    const item = text(x,y).setText(label);
    labels.push(item);
    return item;
  };
  scene.openLocationPicker({title:'Карта',subtitle:'Выбери',keys,closable:true,page});
  return {scene, caption:labels[1], buttons:scene.modalObjects.filter(obj=>obj.onClick)};
}

test('pin, crown and lock are distinct, with access and current location taking precedence', () => {
  const pin = locationBadge(true,true,false);
  const crown = locationBadge(true,false,true);
  const lock = locationBadge(false,false,false);
  assert.equal(new Set([pin,crown,lock].filter(Boolean)).size,3);
  assert.equal(locationBadge(true,true,true),pin);
  assert.equal(locationBadge(false,false,true),lock);
  assert.equal(locationBadge(true,false,false),undefined);
});

test('locked hint counts different bosses, ignores repeats and never moves or writes progress', () => {
  markBossDefeated('forest');
  markBossDefeated('forest');
  const before = new Map(storage);
  const {scene,caption,buttons} = picker('village',['village','forest','cave','robots','desert']);
  assert.deepEqual(buttons.slice(0,5).map(b=>!!b.iconDrawer),[true,true,true,true,false]);
  buttons[2].onClick();
  assert.match(caption.text,/одного нового босса/);
  buttons[3].onClick();
  assert.match(caption.text,/2 новых боссов/);
  assert.equal(scene.destination,undefined);
  assert.deepEqual(storage,before);
  buttons[4].onClick();
  assert.equal(scene.destination.data.biomeKey,'desert');
});

test('map pages keep all original labels and targets, including developer access and replay', () => {
  setDevMode(true);
  for (let page=0; page<Math.ceil(ALL_LOCATION_KEYS.length/8); page++) {
    const keys = ALL_LOCATION_KEYS.slice(page*8,page*8+8);
    const {buttons,scene} = picker('village',ALL_LOCATION_KEYS,[],page);
    keys.forEach((key,i) => {
      const button = buttons[i];
      assert.equal(button.label.text,getLocation(key).label);
      assert.deepEqual([button.w,button.h],[280,46]);
      assert.equal(!!button.iconDrawer,key==='village');
      button.setPressed(true);
      button.setPressed(false);
      if (key === 'village') return;
      button.onClick();
      assert.equal(scene.destination.data.biomeKey,key);
    });
  }
  const {buttons,scene} = picker('winter',['winter'],[bossKey('winter'),'winter_00','cave_01']);
  assert.equal(buttons[0].label.text,'Пройти ещё раз');
  assert.ok(buttons[0].iconDrawer);
  buttons[0].onClick();
  assert.deepEqual(scene.destination.data.defeatedSprites,['cave_01']);
});
