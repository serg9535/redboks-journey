import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import TweenBuilder from 'phaser/src/tweens/builders/TweenBuilder.js';
import TweenManager from 'phaser/src/tweens/TweenManager.js';
import { BIOMES, ALL_ENTRIES } from '../src/data/vocab.js';
import { CHARACTER_MODELS, GUARDIANS, characterFrameSize, characterKey,
  characterImage, paintCharacter } from '../src/ui/characterArt.js';
import { fitSprite, COLORS } from '../src/ui/theme.js';
import { dimensions, display, fixture, pixelURL } from './helpers/characterSheets.mjs';

const { BootScene } = await import('../src/scenes/BootScene.js');
const { PresentationScene } = await import('../src/scenes/PresentationScene.js');
const { CollectionScene } = await import('../src/scenes/CollectionScene.js');
const { MatchingScene } = await import('../src/scenes/MatchingScene.js');
const { MemoryScene } = await import('../src/scenes/MemoryScene.js');
const { RhythmScene } = await import('../src/scenes/RhythmScene.js');
const { WhackScene } = await import('../src/scenes/WhackScene.js');
const compact = Object.entries(CHARACTER_MODELS).filter(([,name]) => characterFrameSize(name) === 224);
const model = sprite => characterKey(CHARACTER_MODELS[sprite]);
const update = scene => scene.events.emit('postupdate');

for (const enabled of [false,true]) test('cold boot, useModel='+enabled+' keeps originals and registers only 13 ordinary sheets', t => {
  const {attach,game,textures,sheets,sizes,requests,vocabularyRequests} = fixture(t);
  game.useModel = enabled;
  const boot = attach(new BootScene()), images = [], queued = [];
  boot.cameras = {main:{setBackgroundColor(){}}};
  boot.load = {setBaseURL(){},on(){},image:(...args)=>images.push(args),spritesheet:(...args)=>queued.push(args)};
  boot.preload();
  for (const sprite of Object.keys(CHARACTER_MODELS)) {
    const queuedPixel = images.filter(([key])=>key===sprite);
    if (sprite.startsWith('shapes_')) {
      assert.deepEqual(queuedPixel, []);
      assert.deepEqual(sizes.get(sprite), [256,256]);
    } else {
      assert.deepEqual(queuedPixel, [[sprite,pixelURL(sprite)]]);
    }
  }
  assert.equal(Object.keys(GUARDIANS).length,22);
  assert.equal(compact.length,104);
  assert.deepEqual(queued.map(([key])=>key),Object.entries(CHARACTER_MODELS)
    .filter(([id,name])=>!Object.hasOwn(GUARDIANS,id) && characterFrameSize(name)!==224)
    .map(([,name])=>characterKey(name)));
  let rgba=0, bytes=0;
  for (const [key,url,config] of queued) {
    const data = readFileSync('public/'+url);
    const [width,height] = dimensions(data);
    bytes+=data.length;
    rgba+=width*height*4;
    const sheet = textures.addSpriteSheet(key,{width,height},config);
    assert.ok(sheet.has(config.endFrame));
    assert.equal(sheet.has(config.endFrame+1),false);
  }
  // Canvas originals do not need a file request.
  const generated = new Set(ALL_ENTRIES.filter(e=>e.quantity || e.shape).map(e=>e.sprite));
  boot.textures = {...textures, exists:key=>textures.exists(key) || generated.has(key)};
  const graphics = boot.add.graphics();
  graphics.generateTexture=()=>{};
  boot.add.graphics=()=>graphics;
  boot.scene.start=()=>{};
  boot.create();
  assert.ok([...sheets.values()].every(sheet=>sheet.source[0].scaleMode===0));
  assert.deepEqual([queued.length,sheets.size,requests.length,vocabularyRequests.length,bytes,rgba],
    [13,13,0,0,1116926,27443200]);
  t.diagnostic('Boot queued '+queued.length+', registered '+sheets.size+', compact 0, guardians 0, base RGBA '+rgba);
});

for (const webgl of [false,true]) test((webgl?'WebGL':'Canvas')+' stub: all 104 words share map, Listen battle and answer requests', t => {
  const {game,world,battle,map,sheets,sizes,requests,vocabularyRequests,step,uploads} = fixture(t,webgl);
  localStorage.getItem = key => key==='redbok_mode' ? 'listen' : null;
  t.mock.method(Math,'random',()=>0); // fixed non-compact distractors
  for (const [i,[sprite,name]] of compact.entries()) {
    const id = sprite.split('_')[0], entry = BIOMES[id].words.find(e=>e.sprite===sprite);
    const key = model(sprite);
    game.useModel=false;
    map(id,false);
    world.characterScales.monster=1;
    const actor = world.placeCharacter(sprite,{col:5,row:6},false);
    world.monsters=[{...actor,entry,pixelFlip:true}];
    battle.init({biomeKey:id,wordEntry:entry});
    battle.preload();
    battle.create();
    const card = battle.activeChoices.find(c=>c.source===sprite);
    assert.equal(card.key,entry.word);
    const picture = battle.images.findLast(img=>img.texture.key===sprite);
    assert.notEqual(picture,battle.monster);
    const state = () => [battle.question,battle.activeChoices.map(c=>[c.key,c.source,c.isEnabled()]),
      battle.plan,battle.monsterHP,battle.playerHP,battle.monsterSprite];
    const initial = structuredClone(state());
    function tick(enabled, ready) {
      game.useModel=enabled;
      for (const scene of [world,battle]) { scene.update(0,16); update(scene); }
      assert.equal(actor.image.flipX,!ready);
      assert.deepEqual(display(actor.image),[264,312,58]);
      assert.deepEqual(display(battle.monster),[700,270,250]);
      assert.deepEqual(display(picture),[0,0,100]);
      for (const image of [actor.image,battle.monster,picture]) {
        assert.equal(image.texture.key,ready ? key : sprite);
        assert.deepEqual([image.width,image.height],ready ? [224,224] : sizes.get(sprite));
      }
      assert.equal(battle.monsterSprite,sprite);
      assert.deepEqual(state(),initial);
    }
    tick(false,false);
    assert.equal(vocabularyRequests.length,i);
    tick(true,false);
    tick(true,false);
    assert.equal(vocabularyRequests.length,i+1);
    const request = vocabularyRequests[i];
    assert.equal(request.url,'/assets/characters-2.5d/'+name+'.webp');
    world.playerTile={col:6,row:6};
    tick(true,false);
    request.onload();
    tick(true,true);
    assert.equal(actor.image.frame.name,3);
    const sheet = sheets.get(key);
    assert.equal(sheet.get(3).cutX,672);
    assert.equal(sheet.has(4),false);
    assert.equal(sheet.source[0].scaleMode,0);
    if (webgl) assert.equal(sheet.source[0].glTexture.filter,0);
    tick(false,false);
    tick(true,true);
    world.events.emit('shutdown');
    battle.events.emit('shutdown');
    step();
  }
  assert.equal(requests.length,0);
  assert.equal(uploads.size,webgl ? 104 : 0);
  assert.deepEqual([vocabularyRequests.length,sheets.size],[104,104]);
  assert.equal(vocabularyRequests.reduce((sum,r)=>sum+r.bytes,0),4387688);
  const p24 = vocabularyRequests.filter(r=>!/(shapes|time)-/.test(r.url));
  assert.equal(p24.length,91);
  assert.equal(p24.reduce((sum,r)=>sum+r.bytes,0),3897762);
  const p23 = p24.filter(r=>!/(bugs|weather)-/.test(r.url));
  assert.equal(p23.length,80);
  assert.equal(p23.reduce((sum,r)=>sum+r.bytes,0),3392658);
  const p22 = p23.filter(r=>!/(transport|robots)-/.test(r.url));
  assert.equal(p22.length,68);
  assert.equal(p22.reduce((sum,r)=>sum+r.bytes,0),2883752);
  const p21 = p22.filter(r=>!/(toys|clothes)-/.test(r.url));
  assert.equal(p21.length,55);
  assert.equal(p21.reduce((sum,r)=>sum+r.bytes,0),2365554);
  const p20 = p21.filter(r=>!/(desert|cave)-/.test(r.url));
  assert.equal(p20.length,42);
  assert.equal(p20.reduce((sum,r)=>sum+r.bytes,0),1806182);
  const prior = p20.filter(r=>!/(winter|home)-/.test(r.url));
  assert.equal(prior.length,32);
  assert.equal(prior.reduce((sum,r)=>sum+r.bytes,0),1370690);
  t.diagnostic('Compact tour requested 104, registered and retained 104, guardian 0');
});

test('Presentation reuses an interactive image and waits for the current pop, without replaying the lesson', t => {
  const {attach,game,sheets,vocabularyRequests:loads,writes} = fixture(t);
  const scene=attach(new PresentationScene());
  scene.init({biomeKey:'ocean'});
  const pops=[];
  scene.tweens.add = config => {
    const tween = {stop(){this.stopped=true;},data:[{key:'scaleX'},{key:'scaleY'}],config};
    if (config.scale) pops.push(tween);
    return tween;
  };
  scene.tweens.getTweensOf = () => pops.filter(p=>!p.stopped);
  scene.create();
  const image=scene.sprite, input=image.input;
  assert.equal(image.texture.key,'ocean_00');
  scene.show(2);
  assert.ok(pops[0].stopped);
  assert.deepEqual(writes.splice(0),['redbok_lesson','redbok_lesson']);
  const lesson=structuredClone(scene.lesson);
  assert.equal(loads.length,2);
  loads[0].onload();
  update(scene);
  assert.equal(image.texture.key,'ocean_02');
  assert.equal(sheets.size,0);
  loads[1].onload();
  update(scene);
  assert.equal(image.texture.key,'ocean_02');
  image.setScale(pops[1].config.scale);
  pops[1].stop();
  update(scene);
  for (const enabled of [true,false,true]) {
    game.useModel=enabled;
    update(scene);
    assert.equal(image.texture.key,enabled ? model('ocean_02') : 'ocean_02');
    assert.deepEqual(display(image),[560,240,220]);
    assert.equal(image.input,input);
    assert.ok(input.enabled);
    assert.deepEqual([input.hitArea.width,input.hitArea.height],[image.width,image.height]);
    assert.equal(image.listenerCount('pointerdown'),1);
    assert.equal(scene.wordText.text,'JELLYFISH');
    assert.deepEqual(scene.lesson,lesson);
  }
  assert.equal(loads.length,2);
  assert.equal(sheets.size,1);
});

test('battle update and static refresh respect Phaser scale tweens while ignoring idle motion', t => {
  const {fight,battle,vocabularyRequests:loads} = fixture(t);
  const target=fight('ocean',false);
  const manager=battle.tweens;
  manager.getTweensOf=TweenManager.prototype.getTweensOf;
  manager.tweens=[
    TweenBuilder(manager,{targets:target,y:262,duration:900,repeat:-1,yoyo:true}),
    TweenBuilder(manager,{targets:target,scale:target.scale*.6,alpha:0,delay:500,duration:500}),
  ];
  loads[0].onload();
  battle.update(0,16);
  update(battle);
  assert.equal(target.texture.key,'ocean_00');
  target.setScale(target.scale*.6);
  manager.tweens.pop();
  battle.update(0,16);
  assert.equal(target.texture.key,model('ocean_00'));
  assert.equal(display(target)[2],150);
});

test('Whack and Rhythm reuse the same images before either download resolves', t => {
  const {attach,vocabularyRequests:loads} = fixture(t);
  t.mock.method(Math,'random',()=>0);
  const whack=attach(new WhackScene()), rhythm=attach(new RhythmScene());
  const hole={x:330,y:230,img:whack.add.image(330,300,'redbok_00')};
  hole.img.clearTint=()=>hole.img;
  Object.assign(whack,{holes:[hole],pops:0,pool:BIOMES.farm.words,gen:1});
  Object.assign(rhythm,{picture:rhythm.add.image(480,260,'redbok_00'),pulse:rhythm.add.graphics(),
    score:rhythm.add.text(0,0,''),beat:1,category:{words:['cat','dog']},gen:1,points:0,w:960});
  rhythm.tweens.add = ({targets,scale})=>{ if (scale) targets.setScale(scale); };
  for (const entry of BIOMES.farm.words.slice(0,2)) {
    whack.target=entry;
    whack.popNext(1);
    rhythm.pool=[entry];
    rhythm.tick(1);
    if (entry.word==='cat') whack.hide(hole);
  }
  assert.equal(loads.length,2);
  loads[1].onload();
  update(whack);
  update(rhythm);
  loads[0].onload();
  update(whack);
  update(rhythm);
  assert.deepEqual([hole.entry.word,rhythm.entry.word],['dog','dog']);
  assert.deepEqual([hole.img.texture.key,rhythm.picture.texture.key],[model('farm_01'),model('farm_01')]);
  assert.deepEqual([display(hole.img)[2],display(rhythm.picture)[2]],[96,200]);
});

test('pixel-only collection tour including all 104 words never starts a download', t => {
  const {attach,game,sheets,vocabularyRequests,requests}=fixture(t);
  game.useModel=false;
  const seen=new Set();
  for (let page=0; page<5; page++) {
    const scene=attach(new CollectionScene());
    scene.init({page});
    scene.create();
    update(scene);
    for (const img of scene.images) seen.add(img.texture.key);
    scene.events.emit('shutdown');
  }
  for (const [sprite] of compact) assert.ok(seen.has(sprite),sprite);
  assert.deepEqual([vocabularyRequests.length,requests.length,sheets.size],[0,0,0]);
});

test('hidden moving image keeps its latest pose, fitted size, flips, input, and independent transform', t => {
  const {world,vocabularyRequests:loads} = fixture(t);
  const img=fitSprite(characterImage(world,100,60,'forest_02'),58).setDepth(4).setInteractive();
  const input=img.input;
  paintCharacter(world,img,'forest_02','right');
  paintCharacter(world,img,'forest_02','back');
  img.setPosition(201,74).setVisible(false).setFlipX(true).setAlpha(.5).setTintFill(0x334455);
  img.rotation=1;
  fitSprite(img,87);
  img.scaleY*=.75;
  const old=Math.max(img.width,img.height), x=img.scaleX*old, y=img.scaleY*old;
  world.tweens.getTweensOf=()=>[{data:[{key:'y'}]}];
  loads[0].onload();
  update(world);
  assert.deepEqual([img.texture.key,img.frame.name],[model('forest_02'),2]);
  assert.deepEqual([img.x,img.y,img.rotation,img.depth,img.visible,img.alpha,img.tint,img.flipX],
    [201,74,1,4,false,.5,0x334455,true]);
  assert.deepEqual([img.scaleX*224,img.scaleY*224],[x,y]);
  assert.equal(img.input,input);
  assert.ok(img.input.enabled);
});

test('load, dimension and parser failures stay pixel until a style switch or a new scene', t => {
  const {game,world,battle,map,fight,textures,sheets,vocabularyRequests:loads,requests} = fixture(t);
  map('ocean',false);
  const entry=BIOMES.ocean.words[0], sprite=entry.sprite;
  const actor=world.placeCharacter(sprite,{col:5,row:6},false);
  world.monsters=[{...actor,entry}];
  const target=fight('ocean',false);
  const choice=battle.createCard();
  const picture=battle.images.at(-1);
  choice.setEntry(entry);
  const question=structuredClone(battle.question);
  const toggle = enabled => {
    game.useModel=enabled;
    for (const scene of [world,battle]) { scene.update(0,16); update(scene); }
  };
  const add=textures.addSpriteSheet;
  t.mock.method(console,'warn',()=>{});
  assert.equal(loads.length,1);
  for (const fail of [
    r=>r.onerror(),
    r=>{r.height--; r.onload();},
    r=>{
      textures.addSpriteSheet=(...args)=>{add.apply(textures,args); throw Error('bad frame');};
      r.onload();
      textures.addSpriteSheet=add;
    },
  ]) {
    const n=loads.length;
    fail(loads.at(-1));
    for (let i=0;i<60;i++) toggle(true);
    assert.deepEqual([loads.length,sheets.size],[n,0]);
    assert.deepEqual([actor.image,target,picture].map(i=>i.texture.key),[sprite,sprite,sprite]);
    assert.deepEqual([actor.image,target,picture].map(i=>display(i)[2]),[87,250,100]);
    assert.deepEqual(battle.question,question);
    toggle(false);
    toggle(true);
    assert.equal(loads.length,n+1);
  }
  loads.at(-1).onerror();
  battle.events.emit('shutdown');
  const retry=fight('ocean',false);
  assert.equal(loads.length,5);
  loads.at(-1).onload();
  toggle(true);
  assert.deepEqual([retry.texture.key,actor.image.texture.key,target.texture.key],[model(sprite),model(sprite),sprite]);
  assert.deepEqual([requests.length,sheets.size],[0,1]);
});

test('shutdown, restart, pixel completion and game destruction discard obsolete callbacks', t => {
  const {world,game,sheets,vocabularyRequests:loads} = fixture(t);
  const image = sprite => fitSprite(characterImage(world,0,0,sprite),70);
  const first=image('farm_01');
  const late=loads[0].onload;
  world.events.emit('shutdown');
  for (const event of ['postupdate','destroy','shutdown']) assert.equal(world.events.listenerCount(event),0);
  assert.equal(first.listenerCount('destroy'),0);
  const second=image('farm_01');
  assert.equal(loads.length,1);
  for (let i=0;i<30;i++) {
    game.useModel=!game.useModel;
    update(world);
  }
  assert.equal(loads.length,1);
  late();
  update(world);
  assert.equal(first.texture.key,'farm_01');
  assert.equal(second.texture.key,model('farm_01'));
  assert.equal(display(second)[2],70);
  const third=image('farm_03');
  game.useModel=false;
  update(world);
  const stale=loads[1].onload;
  stale();
  assert.equal(sheets.size,1);
  game.useModel=true;
  update(world);
  assert.equal(loads.length,3);
  stale();
  assert.equal(sheets.size,1);
  world.events.emit('destroy');
  loads[2].onload();
  update(world);
  assert.equal(third.texture.key,'farm_03');
  assert.equal(sheets.size,1);
  image('farm_04');
  const afterDestroy=loads[3].onload;
  game.events.emit('destroy');
  afterDestroy();
  assert.ok(loads[3].cancelled);
  assert.equal(sheets.size,1);
  assert.equal(world.events.listenerCount('postupdate'),0);
});

for (const id of ['ocean','winter','home','desert','cave','toys','clothes','transport','robots','bugs','weather','shapes','time']) test('cold '+id+' map loads each placed word once and reuses it in battle', t => {
  const {world,map,fight,sheets,vocabularyRequests:loads,requests}=fixture(t);
  const count = BIOMES[id].words.length;
  map(id,false);
  world.monsters=BIOMES[id].words.map((entry,col)=>({
    entry,...world.placeCharacter(entry.sprite,{col,row:4},false),
  }));
  assert.deepEqual([loads.length,sheets.size],[count,0]);
  for (const r of loads) r.onload();
  world.update(0,16);
  update(world);
  assert.equal(sheets.size,count);
  world.events.emit('shutdown');
  const target=fight(id,false);
  assert.equal(target.texture.key,model(id+'_00'));
  assert.deepEqual([loads.length,sheets.size,requests.length],[count,count,0]);
});

for (const biomeKey of ['toys','clothes','transport','robots','bugs','weather','shapes','time']) test(biomeKey+' Presentation and Matching keep each picture and lesson stable', t => {
  const {attach,game,vocabularyRequests:loads,writes}=fixture(t);
  const scene=attach(new PresentationScene());
  scene.init({biomeKey});
  scene.tweens.add = config => {
    if (config.scale) config.targets.setScale(config.scale);
    return {stop(){}};
  };
  scene.create();
  for (const [i,{sprite,word}] of BIOMES[biomeKey].words.entries()) {
    if (i) scene.show(i);
    assert.deepEqual(writes.splice(0),['redbok_lesson']);
    const saved=structuredClone(scene.lesson);
    assert.equal(scene.sprite.texture.key,sprite);
    loads[i].onload();
    for (const enabled of [true,false,true]) {
      game.useModel=enabled;
      update(scene);
      assert.equal(scene.sprite.texture.key,enabled ? model(sprite) : sprite);
      assert.deepEqual(display(scene.sprite),[560,240,220]);
      assert.equal(scene.wordText.text,word.toUpperCase());
      assert.deepEqual(scene.lesson,saved);
    }
  }
  scene.events.emit('shutdown');
  const ids=scene.words.map(e=>e.sprite);
  const rounds=[ids.slice(0,3),ids.slice(3,6)];
  if (ids.length > 6) rounds.push(ids.slice(-3));
  for (const round of rounds) {
    const matching=attach(new MatchingScene());
    matching.init({biomeKey,lesson:{kind:'full',stage:'practice',round:0,rounds:[round],matched:[]}});
    matching.create();
    for (const enabled of [true,false,true]) {
      game.useModel=enabled;
      update(matching);
      for (const [i,id] of round.entries()) {
        const pic=matching.images[i+1];
        assert.deepEqual([pic.texture.key,...display(pic)],[enabled ? model(id) : id,0,0,100]);
      }
      assert.equal(matching.remaining,3);
    }
    matching.events.emit('shutdown');
  }
  assert.equal(loads.length,ids.length);
});

test('static Matching and Collection share a delayed word, including locked silhouettes and a paused scene', t => {
  const {attach,game,sheets,vocabularyRequests:loads} = fixture(t);
  game.useModel=false;
  const matching=attach(new MatchingScene()), book=attach(new CollectionScene());
  const lesson={kind:'full',stage:'practice',round:0,rounds:[['ocean_00','ocean_01','ocean_02']],matched:[]};
  matching.init({biomeKey:'ocean',lesson});
  matching.create();
  book.init({page:0});
  book.create();
  const card=matching.images.find(i=>i.texture.key==='ocean_00');
  const shadow=book.images.find(i=>i.texture.key==='ocean_00');
  const before=display(shadow);
  const item=matching.items[0];
  matching.select(item);
  assert.equal(loads.length,0);
  game.useModel=true;
  update(matching);
  assert.equal(loads.length,3);
  matching.events.emit('pause');
  update(book);
  assert.equal(loads.length,29);
  assert.equal(new Set(loads.map(r=>r.url)).size,29);
  assert.deepEqual(loads.filter(r=>r.url.includes('/robots-')).map(r=>r.url),
    BIOMES.robots.words.slice(1).map(({word})=>'/assets/characters-2.5d/robots-'+word+'.webp'));
  for (const r of loads) r.onload();
  update(book);
  assert.equal(sheets.size,29);
  assert.equal(shadow.texture.key,model('ocean_00'));
  assert.deepEqual(display(shadow),before);
  assert.deepEqual([shadow.tint,shadow.alpha],[COLORS.ink,0.75]);
  assert.equal(card.texture.key,'ocean_00');
  book.events.emit('shutdown');
  matching.events.emit('resume');
  update(matching);
  assert.equal(matching.selected,item);
  assert.ok(item.obj.input.enabled);
  assert.equal(matching.remaining,3);
  for (const [i,id] of lesson.rounds[0].entries()) {
    const img=matching.images[i+1];
    assert.deepEqual(display(img),[0,0,100]);
    assert.equal(img.texture.key,model(id));
  }
  matching.events.emit('shutdown');
  assert.equal(sheets.size,29);
  t.diagnostic('Matching 3, first Collection page 29 including those 3, total requests 29, retained 29');
});

test('Memory emphasis uses the new frame size and waits for an old scale tween', t => {
  const {attach,vocabularyRequests:loads} = fixture(t);
  const scene=attach(new MemoryScene());
  scene.init({trial:{words:BIOMES.food.words}});
  scene.board=scene.add.container(0,0);
  scene.layout(4);
  const {img}=scene.cards[0];
  let tween;
  scene.tweens.add = config => {tween=config;};
  scene.tweens.getTweensOf = target => target===tween?.targets ? [{data:[{key:'scaleX'}]}] : [];
  scene.light(0);
  loads[0].onload();
  update(scene);
  assert.equal(img.texture.key,'food_00');
  tween=null;
  update(scene);
  assert.equal(img.texture.key,model('food_00'));
  assert.equal(display(img)[2],110);
  scene.light(0);
  assert.equal(tween.scale,110/224*1.15);
});

test('reused answers, destroyed images and unrelated texture assignments never receive stale art', t => {
  const {battle,world,map,sheets,vocabularyRequests:loads} = fixture(t);
  map('ocean',false);
  const card=battle.createCard();
  const image=battle.images[0];
  const [shark,crab,jellyfish]=BIOMES.ocean.words;
  card.setEntry(shark);
  card.setEntry(crab);
  const old=fitSprite(characterImage(world,100,150,shark.sprite),70);
  const direct=characterImage(world,0,0,shark.sprite);
  direct.setTexture('redbok_00');
  old.destroy();
  assert.equal(loads.length,2);
  loads[0].onload();
  update(world);
  update(battle);
  assert.equal(old.texture.key,shark.sprite);
  assert.equal(direct.texture.key,'redbok_00');
  assert.equal(image.texture.key,crab.sprite);
  assert.equal(sheets.size,0);
  card.disable();
  loads[1].onload();
  update(battle);
  assert.deepEqual([image.texture.key,display(image)[2],image.alpha,card.enabled,card.key],
    [model(crab.sprite),100,0.4,false,crab.word]);
  card.setEntry(jellyfish);
  card.setEntry(BIOMES.colors.words[0]);
  loads[2].onload();
  update(battle);
  assert.equal(image.texture.key,BIOMES.colors.words[0].sprite);
  assert.equal(image.listenerCount('destroy'),0);
  assert.equal(sheets.size,1);
});
