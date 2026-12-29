// Smoke-test the actual built game using the same dedicated QA browser.
// QA_URL defaults to http://127.0.0.1:5190/ (npm run preview -- --port 5190).
import { connect } from './cdp.mjs';
import fs from 'node:fs';
if (!process.env.CDP_PORT || !process.env.CDP_MATCH?.includes('127.0.0.1')) throw Error('Explicit local QA profile required');
const target = process.env.QA_URL ?? 'http://127.0.0.1:5190/';
if (new URL(target).hostname !== '127.0.0.1') throw Error('QA target must be local');
const c = await connect();
try {
  await c.send('Page.enable');
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__qaErrors = [];
    performance.setResourceTimingBufferSize(2000);
    addEventListener('error', e => window.__qaErrors.push(e.message));
    addEventListener('unhandledrejection', e => window.__qaErrors.push(String(e.reason)));
    const original = console.error;
    console.error = (...args) => { window.__qaErrors.push(args.map(String).join(' ')); original.apply(console, args); };
  ` });
  await c.send('Page.navigate', { url: target });
  let ready = false;
  for (let i = 0; i < 150 && !ready; i++) {
    await new Promise(r => setTimeout(r, 100));
    ready = await c.evaluate("!!window.__game?.textures.exists('garden_seed') && !window.__game.scene.isActive('Boot')");
  }
  if (!ready) throw Error('Production boot timeout');
  const report = await c.evaluate(`(() => {
    const game = window.__game;
    const boot = game.scene.getScene('Boot');
    if (boot.load.totalFailed) throw Error('Failed production assets: ' + boot.load.totalFailed);
    for (const key of ['forest_00', 'redbok_00', 'boss_numbers', 'garden_seedling', 'pet_kitten']) {
      if (!game.textures.exists(key)) throw Error('Missing texture: ' + key);
    }
    if (window.__qaErrors.length) throw Error(window.__qaErrors.join('; '));
    const images = performance.getEntriesByType('resource').filter(r => r.name.includes('/assets/') && /\\.(png|webp)$/.test(r.name));
    if (!images.some(r => r.name.endsWith('.webp'))) throw Error('Optimized images were not loaded');
    const world = game.scene.getScene('World');
    if (!game.textures.exists(world.location.background)) throw Error('Missing starting background');
    if (images.filter(r => r.name.includes('/backgrounds/')).length !== 1) throw Error('Expected only the current background at boot');
    if (!world.player || (!world.location.peaceful && !world.fog?.graphics)) throw Error('Production world did not render');
    return { textures: game.textures.getTextureKeys().length, imageRequests: images.length, imageBytes: images.reduce((n, r) => n + r.encodedBodySize, 0), imagePaths: images.map(r => new URL(r.name).pathname), errors: window.__qaErrors, active: game.scene.getScenes(true).map(s => s.scene.key) };
  })()`);
  report.sourcePngBytes = report.imagePaths.reduce((total, path) => {
    if (path.endsWith('/assets/redbok-v02.webp')) {
      return total + ['frames','battle'].flatMap(dir => fs.readdirSync('docs/2.5d/hero-v02/'+dir)
        .filter(file=>file.endsWith('.png')).map(file=>fs.statSync('docs/2.5d/hero-v02/'+dir+'/'+file).size))
        .reduce((n,size)=>n+size,0);
    }
    if (path.includes('/assets/characters-2.5d/')) {
      const key = path.split('/').at(-1).replace(/\.webp$/, '');
      const vocab={sprout:'forest_00',mushroom:'forest_01',leaf:'forest_04'};
      const source = vocab[key] ? 'docs/2.5d/art-review-v02/vocabulary/'+vocab[key] : 'docs/2.5d/npc-review-v01/' + key;
      return total + ['front','left','back','right',...(key==='forest'||vocab[key]?[]:['poses/idle','poses/listening','poses/happy'])]
        .reduce((n,pose)=>n+fs.statSync(source+'/'+pose+'.png').size,0);
    }
    if (path.includes('/assets/props-2.5d/')) {
      const key=path.split('/').at(-1).replace(/\.webp$/,'');
      return total+fs.statSync('docs/2.5d/art-review-v02/props/'+key+'/front.png').size;
    }
    if (path.endsWith('/assets/arena-2.5d/forest-v02.webp')) return total+fs.statSync('docs/2.5d/art-review-v02/woodland/forest-arena-v02.png').size;
    const asset = path.slice(path.indexOf('/assets/') + 1).replace('assets/optimized/', 'assets/').replace(/\.webp$/, '.png');
    return total + fs.statSync(`public/${asset}`).size;
  }, 0);
  const { imagePaths, ...summary } = report;
  console.log(JSON.stringify(summary, null, 2));
  fs.writeFileSync('raw/qa-chat-ideas/production.json', JSON.stringify(report, null, 2));
} finally { c.close(); }
