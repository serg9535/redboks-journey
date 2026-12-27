// Dedicated QA browser only: this exercises progression in its isolated profile.
// CDP_PORT=9334 CDP_MATCH=127.0.0.1:5173 node scripts/check_expansion.mjs
import { connect } from './cdp.mjs';
import fs from 'node:fs';

const c = await connect();
try {
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__qaErrors = [];
    window.addEventListener('error', event => {
      if (event.message) window.__qaErrors.push(event.message);
    });
    window.addEventListener('unhandledrejection', event => window.__qaErrors.push(String(event.reason)));
  ` });
  await c.send('Page.reload', { ignoreCache: true });
  let ready = false;
  for (let attempt = 0; attempt < 50 && !ready; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 200));
    ready = await c.evaluate("!!window.__game?.textures.exists('boss_numbers') && !window.__game.scene.isActive('Boot')");
  }
  if (!ready) throw Error('Game did not finish booting');
  const result = await c.evaluate(`(${async function () {
    const { EXPANSION } = await import('/src/data/expansion.js');
    const { BIOMES } = await import('/src/data/vocab.js');
    const { ALL_LOCATION_KEYS } = await import('/src/data/locations.js');
    const progress = await import('/src/data/progress.js');
    const settings = await import('/src/data/settings.js');
    settings.setDevMode(true);
    const game = window.__game;
    const wait = () => new Promise(resolve => setTimeout(resolve, 120));
    const check = (test, message) => { if (!test) throw Error(message); };
    const start = async (key, data) => {
      for (const scene of game.scene.scenes) game.scene.stop(scene.scene.key);
      await wait(); game.scene.start(key, data); await wait();
      for (let i=0; i<80 && !game.scene.isActive(key); i++) await wait();
      return game.scene.getScene(key);
    };
    const results = [];
    for (const [key, biome] of Object.entries(EXPANSION)) {
      check(game.textures.exists(`boss_${key}`), `Missing boss ${key}`);
      for (const entry of biome.words) check(game.textures.exists(entry.sprite), `Missing texture ${entry.sprite}`);
      progress.markIntroduced(key);
      const world = await start('World', { biomeKey: key });
      check(game.textures.exists(biome.background), `Missing background ${key}`);
      check(world.monsters.length === biome.words.length, `${key}: monsters`);
      const tiles = world.monsters.map(m => `${m.tile.col},${m.tile.row}`);
      check(new Set(tiles).size === tiles.length, `${key}: overlapping monsters`);
      world.openOverlay('Workshop', { biomeKey: key }); await wait();
      const workshop = game.scene.getScene('Workshop');
      if (key === 'numbers') {
        workshop.stage.list.find(o => o.label?.text === 'От 1 до 10').onClick();
        check(workshop.limit === 10, 'Number range selector');
      }
      for (let round = 0; round < 6; round++) {
        check(workshop.round === round + 1, `${key}: workshop round`);
        if (round === 0) {
          workshop.answer(false);
          check(!workshop.locked && workshop.missed, 'Wrong answer must allow retry');
        }
        if (key === 'numbers' && round % 3 === 2) {
          const plus = workshop.stage.list.find(o => o.label?.text === '+');
          const minus = workshop.stage.list.find(o => o.label?.text === '−');
          minus.onClick(); check(workshop.quantity === 0, 'Quantity lower bound');
          for (let i = 0; i < 12; i++) plus.onClick();
          check(workshop.quantity === 10, 'Quantity upper bound');
          while (workshop.quantity > workshop.entry.quantity) minus.onClick();
          workshop.stage.list.find(o => o.label?.text === 'Готово').onClick();
        } else workshop.answer(true);
        check(workshop.locked, `${key}: correct answer`);
        workshop.time.removeAllEvents(); workshop.next();
      }
      check(workshop.correct === 5, `${key}: first-try scoring`);
      check(workshop.instruction.text.includes('Задание выполнено'), `${key}: completion`);
      const battle = await start('Battle', { biomeKey: key, wordEntry: biome.words[0], boss: true,
        bossEntries: biome.words.slice(0, 5) });
      for (let i = 0; i < battle.plan.length; i++) {
        battle.round = i; battle.newRound();
        const q = battle.question;
        const answers = q.entries?.map(e => e.word) ?? q.keys;
        check(answers.includes(q.entry.word), `${key}: missing correct answer`);
        check(new Set(answers).size === answers.length, `${key}: duplicate choices`);
        if (q.type === 'count') check(q.entry.quantity >= 1 && q.entry.quantity <= 10, 'Boss count');
      }
      results.push(`${key}: art, world, workshop, boss OK`);
    }
    const world = await start('World', { biomeKey: 'village' });
    for (let page = 0; page < Math.ceil(ALL_LOCATION_KEYS.length / 8); page++) {
      world.openLocationPicker({ title: 'Куда отправимся?', subtitle: 'Выбери приключение', keys: ALL_LOCATION_KEYS, closable: true, page });
      const buttons = world.modalObjects.filter(o => o.onClick);
      check(buttons.every(o => o.y - o.h / 2 >= 0 && o.y + o.h / 2 < 640), 'Map buttons outside screen');
      world.closeModal();
    }
    for (const b of Object.values(BIOMES)) for (const entry of b.words) progress.markLearned(entry.sprite);
    world.openOverlay('Collection', { page: 3 }); await wait();
    const collection = game.scene.getScene('Collection');
    check(collection.children.list.filter(o => o.type === 'Zone').every(o => o.x + o.width / 2 < 960), 'Collection overflow');
    check(!window.__qaErrors?.length, `Browser errors: ${window.__qaErrors}`);
    return results;
  }.toString()})()`);
  console.log(result.join('\n'));
  const shot = await c.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('raw/expansion/qa-collection.png', Buffer.from(shot.data, 'base64'));
} finally { c.close(); }
