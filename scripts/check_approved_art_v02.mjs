import {connect} from './cdp.mjs';
import fs from 'node:fs';
if(!process.env.CDP_PORT || !process.env.CDP_MATCH?.includes('127.0.0.1') || !process.env.QA_URL?.startsWith('http://127.0.0.1:')) throw Error('Isolated QA only');
const c=await connect();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const pageFunction=(fn,arg)=>'('+fn.toString()+')('+JSON.stringify(arg)+')';
const shot=async(name)=>{const s=await c.send('Page.captureScreenshot',{format:'png'});fs.mkdirSync('raw/qa-art-v02',{recursive:true});fs.writeFileSync('raw/qa-art-v02/'+name+'.png',Buffer.from(s.data,'base64'))};
try{
 await c.send('Page.enable');
 await c.send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});
 await c.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 await c.send('Page.addScriptToEvaluateOnNewDocument',{source:pageFunction(function(){
   window.__qaErrors=[];addEventListener('error',e=>__qaErrors.push(e.message));addEventListener('unhandledrejection',e=>__qaErrors.push(String(e.reason)));
   const orig=console.error;console.error=(...a)=>{__qaErrors.push(a.map(String).join(' '));orig.apply(console,a)};
   localStorage.setItem('redbok_dev_mode_pin','1');localStorage.setItem('redbok_introduced_biomes',JSON.stringify(['forest','meadow','cave']));localStorage.removeItem('redbok_lesson');
 })});
 await c.send('Page.navigate',{url:process.env.QA_URL});
 let ready=false;
 for(let i=0;i<200&&!ready;i++){await wait(150);ready=await c.evaluate("Boolean(window.__game?.textures.exists('garden_seed') && !window.__game.scene.isActive('Boot'))")}
 if(!ready)throw Error('Boot failed');
 const results=await c.evaluate(pageFunction(async function(){
   const game=window.__game,sleep=ms=>new Promise(r=>setTimeout(r,ms));
   const check=(v,m)=>{if(!v)throw Error(m)};
   const until=async(fn,label)=>{for(let i=0;i<120;i++){if(fn())return;await sleep(100)}throw Error(label)};
   window.startQA=async(key,data,condition)=>{for(const s of game.scene.scenes)game.scene.stop(s.scene.key);await sleep(100);game.scene.start(key,data);await until(()=>game.scene.isActive(key)&&condition(game.scene.getScene(key)),key+' not ready');await sleep(200);return game.scene.getScene(key)};
   window.toggleQA=async(value)=>{document.querySelector('#hero-style button[value='+value+']').click();await until(()=>game.useModel===(value==='model'),'style not changed');await sleep(200)};
   const props=['sword','crystal-wand','breeze-charm','berry-charm','fx-crystal','fx-wind','fx-berry'];
   for(const name of props)check(game.textures.exists('prop-model-'+name),'Missing '+name);
   check(game.textures.exists('arena-forest-v02'),'Missing arena');
   const expected={forest_00:'sprout',forest_01:'mushroom',forest_04:'leaf'};
   let w=await startQA('World',{biomeKey:'forest'},s=>s.locationKey==='forest'&&s.player?.active&&s.monsters?.length);
   await toggleQA('model');
   const tests=[];
   for(const [key,name] of Object.entries(expected)){
     const m=w.monsters.find(m=>m.entry.sprite===key);
     check(m?.image.texture.key==='character-model-'+name,'Map missing '+name);
     check(game.textures.get('character-model-'+name).has(3),'Missing direction '+name);
     tests.push({key,name,tile:{...m.tile}});
   }
   await toggleQA('pixel');
   for(const t of tests){
     const m=w.monsters.find(m=>m.entry.sprite===t.key);check(m.image.texture.key===t.key,'Pixel map restore '+t.key);check(JSON.stringify(m.tile)===JSON.stringify(t.tile),'Map tile changed');
   }
   await toggleQA('model');
   window.qaWords=w.location.words.slice();
   window.qaReturn={...w.playerTile};
   window.qaBattle=async (mode,boss,entry,words=qaWords)=>{
    localStorage.setItem('redbok_mode',mode);localStorage.setItem('redbok_weapon',JSON.stringify('sword'));
    const b=await startQA('Battle',{biomeKey:'forest',wordEntry:entry,boss,bossEntries:words.slice(0,5),returnTile:qaReturn},s=>s.monster?.active&&s.question);
    check(b.playMode===mode,'Wrong mode');
    return b;
   };
   const sprout=qaWords.find(e=>e.sprite==='forest_00');
   const b=await qaBattle('calm',false,sprout);
   check(b.battleBackground.texture.key==='arena-forest-v02','Forest battle new arena missing');
   check(Math.abs(b.battleDim.fillAlpha-.18)<1e-6,'New arena tint');
   check(b.monster.texture.key==='character-model-sprout'&&b.weaponImg.texture.key==='prop-model-sword','Battle sprout or sword absent');
   const hp=[b.playerHP,b.monsterHP],question=b.question.entry.word;
   await toggleQA('pixel');
   check(b.battleBackground.texture.key==='background_forest'&&Math.abs(b.battleDim.fillAlpha-.3)<1e-6,'Original arena not restored');
   check(b.monster.texture.key==='forest_00'&&b.weaponImg.texture.key==='item_sword','Pixel battle restore failed');
   await toggleQA('model');
   check(b.battleBackground.texture.key==='arena-forest-v02'&&b.question.entry.word===question&&b.playerHP===hp[0]&&b.monsterHP===hp[1],'Style changed battle state');
   return ['All seven prop sheets and arena loaded','Three forest monsters in both styles; positions unchanged','Normal battle V02, pixel restore, weapon and HP preserved'];
 }));
 await shot('regular-v02');
 results.push(await c.evaluate(pageFunction(async function(){
   const sleep=ms=>new Promise(r=>setTimeout(r,ms));
   const check=(v,m)=>{if(!v)throw Error(m)};
   const sprout=qaWords.find(e=>e.sprite==='forest_00');
   const words=['forest_00','forest_01','forest_04'].map(key=>qaWords.find(e=>e.sprite===key)).concat(qaWords.filter(e=>!['forest_00','forest_01','forest_04'].includes(e.sprite)));
   const b=await qaBattle('calm',true,sprout,words);
   check(b.monster.texture.key==='character-model-forest'&&b.battleBackground.texture.key==='arena-forest-v02','Forest King background/monster');
   await sleep(350);
   check(b.summon.visible&&b.summon.texture.key==='character-model-sprout','Boss word bubble was not model');
   check(!b.bossWeapon&&!b.projectile,'Calm dormant weapons');
   await toggleQA('pixel');check(b.summon.texture.key==='forest_00','Boss bubble pixel restore');
   await toggleQA('model');check(b.summon.texture.key==='character-model-sprout','Boss bubble model restore');
   return 'Forest King, selected word bubble and calm weapon hiding confirmed';
 })));
 await shot('forest-king-v02');
 await c.evaluate(pageFunction(async function(){await toggleQA('pixel')}));
 await shot('forest-king-pixel');
 await c.evaluate(pageFunction(async function(){await toggleQA('model')}));
 results.push(await c.evaluate(pageFunction(async function(){
   const check=(v,m)=>{if(!v)throw Error(m)};
   const sleep=ms=>new Promise(r=>setTimeout(r,ms));
   const sprout=qaWords.find(e=>e.sprite==='forest_00');
   const b=await qaBattle('challenge',true,sprout);
   const held=['prop-model-crystal-wand','item_tornado_gun','prop-model-breeze-charm','prop-model-berry-charm','prop-model-sword'];
   const effects=['prop-model-fx-crystal','fx_tornado','prop-model-fx-wind','prop-model-fx-berry','prop-model-sword'];
   const hp=[b.playerHP,b.monsterHP];
   check(b.timerMax===12000,'Timer changed');
   for(let i=0;i<b.arsenal.length;i++){
     b.round=i;b.drawWeapon();b.locked=false;b.timerLeft=b.timerMax*.75;await sleep(100);
     check(b.bossWeapon.texture.key===held[i]&&b.projectile.texture.key===effects[i],'Model weapon pairing '+i);
     check(Math.max(b.bossWeapon.displayWidth,b.bossWeapon.displayHeight)<=76.01,'Weapon too large');
     check(Math.max(b.projectile.displayWidth,b.projectile.displayHeight)<=(b.arm.big?44.01:34.01),'FX too large');
     await toggleQA('pixel');check(!b.bossWeapon.texture.key.startsWith('prop-model-')&&!b.projectile.texture.key.startsWith('prop-model-'),'Pixel weapon restore');
     await toggleQA('model');check(b.bossWeapon.texture.key===held[i]&&b.projectile.texture.key===effects[i],'Model weapon restore');
   }
   check(b.playerHP===hp[0]&&b.monsterHP===hp[1],'Style changes altered HP');
   b.round=0;b.drawWeapon();b.timerLeft=b.timerMax*.7;b.locked=false;
   await sleep(100);check(b.weaponLabel.text==='CRYSTAL WAND','New model label mismatch');
   return 'All five arsenal rounds, 4 replacement props, 3 replacement FX, sizes, model label and timer/HP confirmed';
 })));
 await shot('challenge-v02');
 const remaining=await c.evaluate(pageFunction(async function(){
   const game=window.__game,check=(v,m)=>{if(!v)throw Error(m)};
   const sleep=ms=>new Promise(r=>setTimeout(r,ms));
   const b=game.scene.getScene('Battle');
   b.locked=true;b.plan[b.round]='ear';b.newRound();await sleep(300);
   const keys=()=>b.children.list.flatMap(o=>o.list||[]).filter(o=>o.type==='Image').map(o=>o.texture?.key);
   check(keys().some(k=>['character-model-sprout','character-model-mushroom','character-model-leaf'].includes(k)),'No model choice card');
   await toggleQA('pixel');check(keys().some(k=>['forest_00','forest_01','forest_04'].includes(k)),'No pixel card restore');
   await toggleQA('model');
   let w=await startQA('World',{biomeKey:'forest'},s=>s.locationKey==='forest'&&s.player?.active);
   w.openOverlay('Collection');await sleep(250);
   const book=game.scene.getScene('Collection');
   check(game.scene.isActive('Collection'),'Collection failed');
   const bookKeys=book.children.list.flatMap(o=>[o,...(o.list||[])]).filter(o=>o.type==='Image').map(o=>o.texture?.key);
   check(['sprout','mushroom','leaf'].some(n=>bookKeys.includes('character-model-'+n)),'Collection models missing');
   check(window.__qaErrors.length===0,'Page errors: '+window.__qaErrors.join('; '));
   return ['Choice cards update with visual mode','Collection opens with model vocabulary','No page errors'];
 }));
 console.log(JSON.stringify([...results,...remaining],null,2));
}finally{c.close()}
