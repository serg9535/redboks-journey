import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSSES, BIOME_BOSS_PLANS } from '../src/data/bosses.js';
import { GUARDIANS, characterKey } from '../src/ui/characterArt.js';
import { display, fixture } from './helpers/characterSheets.mjs';

const model = id => characterKey(GUARDIANS[BOSSES[id].sprite]);

test('pixel encounters, ordinary maps and ordinary fights need no guardian sheets', t => {
  const {game,world,battle,map,fight,requests,vocabularyRequests,step} = fixture(t);
  map('forest',false);
  world.update(0,16);
  world.events.emit('shutdown');
  assert.equal(vocabularyRequests.length,0);
  fight('cave',false);
  battle.update(0,16);
  battle.events.emit('shutdown');
  assert.deepEqual(vocabularyRequests.map(r=>r.url),['/assets/characters-2.5d/cave-rock.webp']);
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
  assert.equal(vocabularyRequests.length,1);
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
