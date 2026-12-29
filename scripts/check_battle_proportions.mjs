import {connect} from './cdp.mjs';
import fs from 'node:fs';
if(!process.env.CDP_PORT || !process.env.CDP_MATCH?.includes('127.0.0.1') || !process.env.QA_URL?.startsWith('http://127.0.0.1:')) throw Error('Isolated QA only');
const c=await connect();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const pageFunction=(fn,arg)=>'('+fn.toString()+')('+JSON.stringify(arg)+')';
const shot=async(name)=>{const s=await c.send('Page.captureScreenshot',{format:'png'});fs.mkdirSync('raw/qa-battle-proportions',{recursive:true});fs.writeFileSync('raw/qa-battle-proportions/'+name+'.png',Buffer.from(s.data,'base64'))};
try{
  await c.send('Page.enable');
  await c.send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});
  await c.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await c.send('Page.addScriptToEvaluateOnNewDocument',{source:pageFunction(function(){
    window.__qaErrors=[];addEventListener('error',e=>__qaErrors.push(e.message));addEventListener('unhandledrejection',e=>__qaErrors.push(String(e.reason)));
    const orig=console.error;console.error=(...a)=>{__qaErrors.push(a.map(String).join(' '));orig.apply(console,a)};
    localStorage.setItem('redbok_dev_mode_pin','1');localStorage.setItem('redbok_introduced_biomes',JSON.stringify(['forest','meadow']));localStorage.removeItem('redbok_lesson');
  })});
  await c.send('Page.navigate',{url:process.env.QA_URL});
  let ready=false;
  for(let i=0;i<200&&!ready;i++){await wait(150);ready=await c.evaluate("Boolean(window.__game?.textures.exists('garden_seed') && !window.__game.scene.isActive('Boot'))")}
  if(!ready)throw Error('World/model did not start');
  const results=await c.evaluate(pageFunction(async function(){
    const game=window.__game;
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    const check=(v,m)=>{if(!v)throw Error(m)};
    const until=async(fn,label)=>{for(let i=0;i<100;i++){if(fn())return;await sleep(100)}throw Error(label)};
    for(const s of game.scene.scenes)game.scene.stop(s.scene.key);
    await sleep(100);game.scene.start('World',{biomeKey:'forest'});
    await until(()=>game.scene.isActive('World')&&game.scene.getScene('World').locationKey==='forest'&&game.scene.getScene('World').player?.active,'Forest unavailable');
    const w=game.scene.getScene('World');if(!w.boss)w.spawnBoss();
    const data={biomeKey:'forest',wordEntry:w.boss.entry,boss:true,bossEntries:w.location.words.slice(0,5),returnTile:w.playerTile};
    window.__qaStartBattle=async (mode)=>{
      localStorage.setItem('redbok_mode',mode);localStorage.setItem('redbok_weapon',JSON.stringify('sword'));
      for(const s of game.scene.scenes)game.scene.stop(s.scene.key);
      await sleep(100);game.scene.start('Battle',data);
      await until(()=>game.scene.isActive('Battle')&&game.scene.getScene('Battle').monster?.active&&game.scene.getScene('Battle').question,'Battle start failed');
      await sleep(120);
      const b=game.scene.getScene('Battle');check(b.playMode===mode,'Wrong mode: '+b.playMode);
      return b;
    };
    window.__qaToggle=async (value)=>{document.querySelector('#hero-style button[value='+value+']').click();await until(()=>game.useModel===(value==='model'),'style not changed');await sleep(120)};
    window.__qaSize=(sprite)=>Math.max(sprite.displayWidth,sprite.displayHeight);
    const b=await __qaStartBattle('calm');
    await __qaToggle('model');
    check(b.timerMax===0&&!b.bossWeapon&&!b.projectile,'Calm has dormant weapons');
    check(__qaSize(b.weaponImg)<=72.01,'Player weapon oversized');
    const hp=[b.playerHP,b.monsterHP], before=__qaSize(b.weaponImg);
    await __qaToggle('pixel');check(!b.bossWeapon&&__qaSize(b.weaponImg)===before,'Pixel calm regression');
    await __qaToggle('model');check(hp[0]===b.playerHP&&hp[1]===b.monsterHP&&b.timerMax===0,'Calm state changed');
    return ['Calm: no boss placeholder, no timer or projectiles; player sword '+before+'px; both styles'];
  }));
  await shot('calm');
  results.push(await c.evaluate(pageFunction(async function(){
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    const check=(v,m)=>{if(!v)throw Error(m)};
    const b=await __qaStartBattle('challenge');
    await __qaToggle('model');
    check(b.timerMax===12000&&b.bossWeapon.visible&&b.projectile.visible,'Challenge arsenal missing');
    const hp=[b.playerHP,b.monsterHP];
    check(__qaSize(b.bossWeapon)<=76.01&&__qaSize(b.projectile)<=44.01,'Initial challenge art oversized');
    await __qaToggle('pixel');await __qaToggle('model');
    check(hp[0]===b.playerHP&&hp[1]===b.monsterHP,'Style switch altered challenge HP');
    b.locked=true;
    const arts=[];
    for(let i=0;i<b.arsenal.length;i++){
      b.round=i;b.drawWeapon();b.timerLeft=b.timerMax*.5;b.moveProjectile(0);await sleep(330);
      check(__qaSize(b.bossWeapon)<=76.01&&__qaSize(b.projectile)<=(b.arm.big?44.01:34.01),'Oversized '+b.arm.id);
      check(b.bossWeapon.getBounds().height<110&&b.projectile.getBounds().height<64,'Rotated sprite oversized '+b.arm.id);
      check(b.projectile.getBounds().top>=275,'Projectile obscures main bubble '+b.arm.id);
      arts.push([b.arm.id,__qaSize(b.bossWeapon),__qaSize(b.projectile)]);
    }
    b.round=2;b.drawWeapon();b.breakProjectile();await sleep(120);
    check(__qaSize(b.projectile)<=62.01,'Burst oversized');
    await sleep(200);check(!b.projectile.visible,'Burst did not hide');
    b.round=0;b.drawWeapon();b.timerLeft=b.timerMax*.8;b.locked=false;
    const correct=b.activeChoices.find(ch=>ch.key===b.question.entry.word);
    check(correct,'Missing correct choice');
    b.handleChoice(correct);check(b.monsterHP===hp[1]-1&&b.playerHP===hp[0],'Correct answer damage changed');
    await sleep(1400);check(b.round===1&&!b.locked&&b.bossWeapon.visible&&b.projectile.visible&&b.timerLeft>0,'Next challenge round failed');
    b.locked=true;
    return ['Challenge: timer and damage unchanged, all five weapon and projectile pairs compact, burst capped, style toggle and next round work',arts];
  })));
  await shot('challenge');
  results.push(await c.evaluate(pageFunction(async function(){
    const b=await __qaStartBattle('listen');
    if(b.timerMax!==0||b.bossWeapon||b.projectile||b.weaponLabel)throw Error('Stale challenge objects in listen mode');
    const calm=await __qaStartBattle('calm');
    if(calm.timerMax!==0||calm.bossWeapon||calm.projectile)throw Error('Stale challenge objects in calm mode');
    if(window.__qaErrors.length)throw Error('Page errors: '+window.__qaErrors.join('; '));
    return 'After challenge, listen and calm have no stale effects; zero page errors';
  })));
  console.log(JSON.stringify(results,null,2));
}finally{c.close()}
