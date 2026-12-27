// Capture the new screens in the same isolated local QA profile used by check_chat_ideas.mjs.
import { connect } from './cdp.mjs';
import fs from 'node:fs';
if (!process.env.CDP_PORT || !process.env.CDP_MATCH?.includes('127.0.0.1')) throw Error('Explicit local QA profile required');
const c = await connect();
const output = 'raw/qa-chat-ideas';
fs.mkdirSync(output, { recursive: true });
try {
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) {
    await new Promise(r => setTimeout(r, 100));
    ready = await c.evaluate("!!window.__game?.textures.exists('garden_seed') && !window.__game.scene.isActive('Boot')");
  }
  if (!ready) throw Error('Game did not finish booting');
  await c.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 760, deviceScaleFactor: 1, mobile: false });
  const shots = [
    ['house', 'redbok_house', null, {}], ['plants', 'village', 'Inventory', { tab: 'plants' }],
    ['growth', 'garden', 'Garden', { index: 1 }], ['time', 'village', 'Time', {}],
    ['quiz', 'village', 'Time', {}], ['secret', 'forest', 'WordAction', {}], ['pet-battle', 'forest', 'Battle', {}],
  ];
  for (const [name, biomeKey, overlay, data] of shots) {
    await c.evaluate(`(async () => {
      const game = window.__game; const p = await import('/src/data/progress.js');
      const s = await import('/src/data/settings.js'); s.setDevMode(false);
      for (const scene of game.scene.scenes) game.scene.stop(scene.scene.key);
      await new Promise(r => setTimeout(r, 100));
      p.markIntroduced(${JSON.stringify(biomeKey)});
      p.setPlot(1, { crop: 'carrot', stage: 1 });
      p.markPetOwned('puppy'); p.setPet('puppy');
      if (!p.getPlants().placed.table && !p.getPlants().placed.bookshelf) {
        p.setPlot(0, { crop: 'tomato', stage: 3 }); p.harvestPlot(0); p.placePlant('table', 'tomato');
      }
      if (${JSON.stringify(name)} === 'house') { p.placePlant('bookshelf'); p.placePlant('table', 'tomato'); }
      game.scene.start('World', { biomeKey: ${JSON.stringify(biomeKey)} });
      await new Promise(r => setTimeout(r, 150));
      const world = game.scene.getScene('World');
      if (${JSON.stringify(overlay)} === 'Battle') {
        const { BIOMES } = await import('/src/data/vocab.js');
        game.scene.start('Battle', { biomeKey: 'forest', wordEntry: BIOMES.forest.words[0] });
      } else if (${JSON.stringify(overlay)}) world.openOverlay(${JSON.stringify(overlay)}, ${JSON.stringify(data)});
      await new Promise(r => setTimeout(r, 150));
      if (${JSON.stringify(name)} === 'time') { const scene = game.scene.getScene('Time'); scene.halfHours = true; scene.round = 4; scene.showEvent(); }
      if (${JSON.stringify(name)} === 'quiz') { const scene = game.scene.getScene('Time'); scene.round = 4; scene.showQuiz(); }
    })()`);
    await new Promise(r => setTimeout(r, 250));
    const image = await c.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`${output}/${name}.png`, Buffer.from(image.data, 'base64'));
    console.log(name);
  }
  const errors = await c.evaluate('window.__qaErrors ?? []');
  if (errors.length) throw Error(errors.join('; '));
} finally { c.close(); }
