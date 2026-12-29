// QA only: dedicated local Chrome profile and synthetic progress.
import {connect} from './cdp.mjs';
import fs from 'node:fs';
if(!process.env.CDP_PORT || !process.env.CDP_MATCH?.includes('127.0.0.1')) throw Error('Isolated QA only');
const c=await connect(), sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 await c.send('Page.enable');
 await c.send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});
 await c.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 await c.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__qaErrors=[];addEventListener('error',e=>__qaErrors.push(e.message));addEventListener('unhandledrejection',e=>__qaErrors.push(String(e.reason)));const orig=console.error;console.error=(...a)=>{__qaErrors.push(a.map(String).join(' '));orig.apply(console,a)};localStorage.setItem('redbok_dev_mode_pin','1');localStorage.setItem('redbok_introduced_biomes',JSON.stringify(['forest','meadow']));localStorage.removeItem('redbok_lesson');`});
 await c.send('Page.navigate',{url:process.env.QA_URL});
 let ready=false;
 for(let i=0;i<200&&!ready;i++){await sleep(150);ready=await c.evaluate("Boolean(window.__game?.textures.exists('garden_seed') && !window.__game.scene.isActive('Boot'))")}
 if(!ready)throw Error('Boot failed');
 const res=await c.evaluate(`(${async function(){
  const game=window.__game,sleep=ms=>new Promise(r=>setTimeout(r,ms)), check=(x,msg)=>{if(!x)throw Error(msg)};
  const until=async(fn,label)=>{for(let i=0;i<120;i++){if(fn())return;await sleep(100)}throw Error(label+' '+window.__qaErrors)};
  for(const s of game.scene.scenes)game.scene.stop(s.scene.key);
  await sleep(100);game.scene.start('World',{biomeKey:'forest'});
  await until(()=>game.scene.isActive('World')&&game.scene.getScene('World').player?.active,'forest');
  let w=game.scene.getScene('World');window.__woodland=w;
  const toggle=async(v)=>{document.querySelector('#hero-style button[value='+v+']').click();await until(()=>game.useModel===(v==='model'),'toggle');await sleep(300)};
  await toggle('model');
  await until(()=>game.textures.exists('woodland-ground')&&game.textures.exists('world-mist')&&!w.fog.graphics.visible,'woodland textures');
  check(!w.mapBackground.visible&&!w.walls.visible,'old walls not hidden');
  check(w.worldLayer.list.some(o=>o.texture?.key==='map-woodland'&&o.visible),'No map plants');
  const layout=JSON.stringify(w.layout), player=JSON.stringify(w.playerTile), oldDepth=w.model.depth;
  window.__qaLayout=layout;window.__qaPlayer=player;
  await toggle('pixel');
  check(w.fog.graphics.visible&&!w.worldLayer.list.some(o=>o.texture?.key==='world-mist'&&o.visible),'Pixel fog fallback failed');
  check(w.mapBackground.visible&&w.walls.visible&&!w.worldLayer.list.some(o=>o.texture?.key==='map-woodland'&&o.visible),'Pixel fallback failed');
  check(layout===JSON.stringify(w.layout)&&player===JSON.stringify(w.playerTile),'Mode changed game state');
  await toggle('model');
  check(layout===JSON.stringify(w.layout)&&player===JSON.stringify(w.playerTile),'Model return changes state');
  check(w.model.depth===oldDepth,'Depth changed');
  check(window.__qaErrors.length===0,'Page errors: '+window.__qaErrors.join('; '));
  return {layout:JSON.parse(layout).map(r=>r.length),plants:w.worldLayer.list.filter(o=>o.texture?.key==='map-woodland'&&o.visible).length,modelDepth:w.model.depth,player:JSON.parse(player),errors:window.__qaErrors};
 }.toString()})()`);
 fs.mkdirSync('raw/qa-woodland-v03',{recursive:true});
 let image=await c.send('Page.captureScreenshot',{format:'png'});
 fs.writeFileSync('raw/qa-woodland-v03/model.png',Buffer.from(image.data,'base64'));
 await c.evaluate("document.querySelector('#hero-style button[value=pixel]').click()");await sleep(250);
 image=await c.send('Page.captureScreenshot',{format:'png'});
 fs.writeFileSync('raw/qa-woodland-v03/pixel.png',Buffer.from(image.data,'base64'));
 console.log(JSON.stringify(res));
}finally{c.close()}
