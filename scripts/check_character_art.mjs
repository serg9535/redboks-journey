// Run on a dedicated local mobile-sized Chrome profile, never a player's save.
import {connect} from './cdp.mjs';
import fs from 'node:fs';
if(!process.env.CDP_PORT || !process.env.CDP_MATCH?.includes('127.0.0.1')) throw Error('Isolated QA only');
const c=await connect();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try{
  await c.send('Page.enable');
  await c.send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});
  await c.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await c.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__qaErrors=[];addEventListener('error',e=>__qaErrors.push(e.message));addEventListener('unhandledrejection',e=>__qaErrors.push(String(e.reason)));const orig=console.error;console.error=(...a)=>{__qaErrors.push(a.map(String).join(' '));orig.apply(console,a)};localStorage.setItem('redbok_dev_mode_pin','1');localStorage.setItem('redbok_introduced_biomes',JSON.stringify(['forest','meadow']));localStorage.removeItem('redbok_lesson');`});
  await c.send('Page.navigate',{url:process.env.QA_URL});
  let ready=false;
  for(let i=0;i<200&&!ready;i++){await wait(150);ready=await c.evaluate("Boolean(window.__game?.textures.exists('garden_seed') && !window.__game.scene.isActive('Boot'))")}
  if(!ready){console.log(await c.evaluate('JSON.stringify({url:location.href,ready:document.readyState,game:!!window.__game,model:window.__game?.useModel,scenes:window.__game?.scene.getScenes(true).map(s=>s.scene.key),errors:window.__qaErrors,body:document.body?.innerText.slice(0,200)})'));throw Error('World/model did not start');}
  const results=await c.evaluate(`(${async function(){
    const game=window.__game, result=[];
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    const check=(v,m)=>{if(!v)throw Error(m);};
    const until=async(fn,label)=>{for(let i=0;i<100;i++){if(fn())return;await sleep(100)}throw Error(label)};
    const start=async(key,data,ready)=>{for(const s of game.scene.scenes)game.scene.stop(s.scene.key);await sleep(100);game.scene.start(key,data);await until(()=>game.scene.isActive(key)&&ready(game.scene.getScene(key)),key+' not ready');return game.scene.getScene(key)};
    for(const name of ['elder','merchant','rabbit','bee','butterfly','melon','forest']){
      const t=game.textures.get('character-model-'+name);check(t.key==='character-model-'+name && t.has(3) && (name==='forest'||t.has(6)),name+' sheet incomplete')
    }
    result.push('Seven sheets decoded');
    const toggle=async(value)=>{document.querySelector('#hero-style button[value='+value+']').click();await until(()=>game.useModel===(value==='model'),'style not changed');await sleep(150)};
    let w=await start('World',{biomeKey:'village'},s=>s.locationKey==='village'&&s.npcs?.length&&s.player?.active);
    const elder=w.npcs.find(n=>n.npc.id==='elder'), melon=w.npcs.find(n=>n.npc.id==='melon');
    check(elder&&melon,'Village NPCs missing');
    await until(()=>game.useModel && elder.image.texture.key==='character-model-elder','Elder not rendered');
    const oldSize=Math.max(elder.image.displayWidth,elder.image.displayHeight);
    await toggle('pixel');check(elder.image.texture.key==='npc_elder','Pixel mode failed');
    await toggle('model');check(elder.image.texture.key==='character-model-elder','Model restore failed');
    check(Math.abs(Math.max(elder.image.displayWidth,elder.image.displayHeight)-oldSize)<1e-5,'Size changed');
    result.push('Village style toggle and preserved size');
    w.playerTile={col:elder.tile.col-1,row:elder.tile.row};await sleep(200);
    check(String(elder.image.frame.name)==='1','Left-facing frame missing');
    w.playerTile={col:elder.tile.col+1,row:elder.tile.row};await sleep(200);
    check(String(elder.image.frame.name)==='3','Right-facing frame missing');
    result.push('Nearby character turns');
    w.openDialogue(elder.npc);await sleep(150);
    const portrait=()=>w.uiLayer.list.find(o=>o.type==='Image'&&o.depth===42);
    check(portrait()?.texture.key==='character-model-elder','Dialogue model missing');
    await toggle('pixel');check(portrait()?.texture.key==='npc_elder','Dialogue pixel switch missing');
    await toggle('model');check(portrait()?.texture.key==='character-model-elder','Dialogue model restore missing');
    const zone=w.uiLayer.list.find(o=>o.depth===40&&o.type==='Zone');check(zone,'Dialogue input missing');
    for(let i=0;i<20&&zone.active;i++)zone.emit('pointerdown');await sleep(100);
    check(!portrait(),'Dialogue not closed');result.push('Dialogue portrait, toggle, close');
    w.openOverlay('Talk',{npc:melon.npc});await until(()=>game.scene.isActive('Talk')&&game.scene.getScene('Talk').portrait,'Talk did not open');
    const t=game.scene.getScene('Talk');check(t.portrait.texture.key==='character-model-melon'&&String(t.portrait.frame.name)==='5','Listening expression missing');
    t.choose(t.cards[0].entry,t.cards[0].draw);await sleep(100);check(String(t.portrait.frame.name)==='6','Happy expression missing');t.close();await sleep(150);
    result.push('Talk listening/happy');
    window.__qaVillageReady=true;
    return result;
  }.toString()})()`);
  const shot=await c.send('Page.captureScreenshot',{format:'png'});
  fs.mkdirSync('raw/qa-characters',{recursive:true});fs.writeFileSync('raw/qa-characters/village.png',Buffer.from(shot.data,'base64'));
  const boss=await c.evaluate(`(${async function(){
    const game=window.__game;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    const check=(v,m)=>{if(!v)throw Error(m)};
    const until=async(fn,label)=>{for(let i=0;i<100;i++){if(fn())return;await sleep(100)}throw Error(label)};
    for(const scene of game.scene.scenes) game.scene.stop(scene.scene.key);
    await sleep(100);localStorage.removeItem('redbok_lesson');game.scene.start('World',{biomeKey:'forest'});
    await until(()=>game.scene.isActive('World')&&game.scene.getScene('World').locationKey==='forest'&&game.scene.getScene('World').player?.active,'Forest not available');
    const w=game.scene.getScene('World');if(!w.boss)w.spawnBoss();await sleep(200);
    await until(()=>w.boss.image.texture.key==='character-model-forest','Boss map model missing '+w.boss.sprite+' model='+game.useModel+' current='+game.scene.getScenes(true).map(s=>s.scene.key)+' errors='+window.__qaErrors);
    const data={biomeKey:'forest',wordEntry:w.boss.entry,boss:true,bossEntries:w.location.words.slice(0,5),returnTile:w.playerTile};
    game.scene.stop('World');game.scene.start('Battle',data);
    await until(()=>game.scene.isActive('Battle')&&game.scene.getScene('Battle').monster?.active,'Battle failed to create');
    const b=game.scene.getScene('Battle');await sleep(200);
    check(b.monster.texture.key==='character-model-forest','Boss battle model missing');
    const hp=[b.playerHP,b.monsterHP];const size=Math.max(b.monster.displayWidth,b.monster.displayHeight);
    document.querySelector('#hero-style button[value=pixel]').click();await sleep(200);
    check(b.monster.texture.key==='boss_forest','Boss pixel toggle failed');
    document.querySelector('#hero-style button[value=model]').click();await sleep(200);
    check(b.monster.texture.key==='character-model-forest','Boss model toggle failed');
    check(hp[0]===b.playerHP&&hp[1]===b.monsterHP&&Math.abs(Math.max(b.monster.displayWidth,b.monster.displayHeight)-size)<1e-5,'Battle state changed');
    check(window.__qaErrors.length===0,'Page errors: '+window.__qaErrors.join('; '));
    return ['Forest boss map and battle, both styles, HP intact','No page errors'];
  }.toString()})()`);
  const s2=await c.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('raw/qa-characters/battle.png',Buffer.from(s2.data,'base64'));
  console.log(JSON.stringify([...results,...boss],null,2));
}finally{c.close()}
