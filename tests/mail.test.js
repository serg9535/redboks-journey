import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import { mail, deliveries, mailCards } from '../src/data/mail.js';
import { getMail, getLearning, saveMail, resetProgress, getStars, addStars,
  getLesson, saveLesson, markBossEncounter, getAdventure, saveAdventure } from '../src/data/progress.js';
import { storyPages } from '../src/data/storyBook.js';
import { AUDIO_SETTINGS_KEY } from '../src/data/audioSettings.js';

register('./helpers/sceneLoader.mjs', import.meta.url);
const { MailScene } = await import('../src/scenes/MailScene.js');
const { StoryBookScene } = await import('../src/scenes/StoryBookScene.js');
const storage = new Map();
globalThis.localStorage = { getItem:k=>storage.get(k)??null, setItem:(k,v)=>storage.set(k,v), removeItem:k=>storage.delete(k) };
globalThis.window = {};
test.beforeEach(()=>storage.clear());

function office(from='World') {
  const scene = new MailScene();
  scene.init({from});
  scene.cache = {audio:{exists:()=>false}};
  scene.scene.stop = ()=>scene.events.emit('shutdown');
  scene.scene.resume = key=>{scene.returned=key;};
  scene.create();
  return scene;
}

test('book launches mail before chapter unlock and receives control back', () => {
  const book = new StoryBookScene();
  let paused, launch;
  book.scene.pause = ()=>{paused=true;};
  book.scene.launch = (key,data)=>{launch={key,data};};
  book.create();
  book.buttons.find(b=>b.label.text==='Почта Листа').onClick();
  assert.ok(paused);
  assert.deepEqual(launch,{key:'Mail',data:{from:'StoryBook'}});
  const scene = office(launch.data.from);
  scene.close();
  assert.equal(scene.returned,'StoryBook');
  assert.equal(storyPages()[0].unlocked,false);
  assert.equal(scene.game.events.listenerCount('blur'),0);
});

test('first success, reload, help, no losses or changes to lessons, chapter or journey', () => {
  saveLesson({kind:'welcome',index:0});
  saveAdventure({biomeKey:'village',playerTile:{col:7,row:8}});
  markBossEncounter('forest');
  addStars(6);
  const journey = getAdventure();
  const scene = office();
  assert.equal(scene.repeat.label.text.trim(),'Find the book.');
  assert.equal(scene.targets.lamp.input.enabled,false);
  scene.choose('lamp');
  assert.deepEqual(getLearning(),{});
  scene.targets.book.emit('pointerdown');
  assert.equal(getLearning().book.correct,1);
  assert.equal(scene.note.text,'Первая посылка в пути!');
  scene.close();
  assert.equal(scene.returned,'World');
  const next = office();
  assert.equal(next.state.index,1);
  assert.equal(next.targets.lamp.input.enabled,true);
  next.tip.onClick();
  const resumed = office();
  assert.equal(resumed.note.text,'Найди чашку');
  resumed.choose('cup');
  assert.equal(getLearning().cup,undefined);
  resumed.choose('book');
  resumed.choose('cup');
  assert.equal(resumed.note.text,'Найди лампу');
  resumed.choose('lamp');
  resumed.choose('lamp');
  assert.equal(getLearning().lamp.mistakes,1);
  assert.equal(getLearning().lamp.correct,0);
  assert.equal(getMail().score,1);
  assert.equal(getStars(),6);
  assert.equal(storyPages()[0].unlocked,true);
  assert.deepEqual(getLesson(),{kind:'welcome',index:0});
  assert.deepEqual(getAdventure(),journey);
});

test('review moves all targets, reload keeps order, completed mail can be replayed and reset', () => {
  const scene=office('StoryBook');
  scene.choose('book');
  const old = deliveries.map(d=>scene.targets[d.word].x);
  scene.choose('cup');
  scene.choose('lamp');
  assert.equal(scene.next.visible,true);
  assert.ok(Object.values(scene.targets).every(t=>!t.input.enabled));
  scene.next.onClick();
  assert.ok(scene.state.review);
  assert.notDeepEqual(scene.state.words,['book','cup','lamp']);
  assert.deepEqual(mail.resume(),scene.state);
  deliveries.forEach(({word},i)=>assert.notEqual(scene.targets[word].x,old[i]));
  const replay=office('StoryBook');
  for (const word of replay.state.words) replay.choose(word);
  assert.equal(replay.state.score,3);
  replay.next.onClick();
  assert.deepEqual(replay.restart,{from:'StoryBook'});
  assert.equal(mail.resume().review,false);
  assert.equal(mailCards(mail.resume()).length,2);
  resetProgress();
  assert.equal(getMail(),null);
});

test('invalid mail cannot advance, make fake deliveries or leave a hint after completion', () => {
  for (const bad of [{words:['book','book','cup']},{index:-1},{index:3,helped:true},{review:'true'},{score:10}]) {
    saveMail({...mail.start(),...bad});
    assert.deepEqual(mail.resume(),mail.start());
  }
});

test('local prompt audio exists, mute, pause and exit stop or suppress playback', () => {
  const scene = office();
  const clips = new Set();
  for (const [folder,images,voices] of scene.assets()) {
    for (const name of images) assert.ok(readFileSync('public/assets/'+folder+'/'+name+'.png').length);
    for (const name of voices) {
      const file=readFileSync('public/assets/'+folder+'/'+name+'.wav');
      assert.equal(file.toString('ascii',0,4),'RIFF');
      clips.add(folder+'-'+name);
    }
  }
  for (const {clip,word} of deliveries) {
    assert.ok(clips.has(scene.voiceKey(clip)));
    assert.ok(clips.has(scene.voiceKey(word)));
  }
  scene.cache.audio.exists = key=>clips.has(key);
  let plays=0,stops=0;
  scene.sound = {add:()=>({play:()=>++plays,destroy:()=>++stops})};
  scene.repeat.onClick();
  assert.equal(plays,1);
  scene.game.isPaused=true;
  scene.repeat.onClick();
  assert.equal(stops,1);
  scene.game.isPaused=false;
  storage.set(AUDIO_SETTINGS_KEY,JSON.stringify({voice:0}));
  scene.repeat.onClick();
  assert.equal(plays,1);
  storage.clear();
  scene.repeat.onClick();
  scene.close();
  assert.equal(stops,2);
});
