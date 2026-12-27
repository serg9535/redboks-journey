// Run ONLY in a dedicated QA Chrome profile. CDP_PORT and CDP_MATCH must be explicit.
// Example: CDP_PORT=9350 CDP_MATCH=127.0.0.1:5188 node scripts/check_chat_ideas.mjs
import { connect } from './cdp.mjs';
import fs from 'node:fs';
if (!process.env.CDP_PORT || !process.env.CDP_MATCH?.includes('127.0.0.1')) throw Error('Use an isolated local QA profile and explicit CDP_PORT/CDP_MATCH');
const c = await connect();
const output = 'raw/qa-chat-ideas';
fs.mkdirSync(output, { recursive: true });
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
  await c.send('Page.reload', { ignoreCache: true });
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) {
    await new Promise(r => setTimeout(r, 100));
    ready = await c.evaluate("!!window.__game?.textures.exists('garden_seed') && !window.__game.scene.isActive('Boot')");
  }
  if (!ready) throw Error('Boot did not complete');
  const report = await c.evaluate(`(${async function () {
    const p = await import('/src/data/progress.js');
    const settings = await import('/src/data/settings.js');
    const { BIOMES, ALL_ENTRIES } = await import('/src/data/vocab.js');
    const { ALL_LOCATION_KEYS } = await import('/src/data/locations.js');
    const { CROPS } = await import('/src/data/garden.js');
    const { DAY_EVENTS, DAY_PERIODS } = await import('/src/data/time.js');
    const game = window.__game;
    const wait = (ms = 150) => new Promise(r => setTimeout(r, ms));
    const check = (value, message) => { if (!value) throw Error(message); };
    const results = [];
    const start = async (key, data = {}) => {
      for (const scene of game.scene.scenes) game.scene.stop(scene.scene.key);
      await wait(); game.scene.start(key, data); await wait();
      check(game.scene.isActive(key), `${key} inactive`);
      return game.scene.getScene(key);
    };
    p.resetProgress(); settings.setDevMode(true); settings.setPlayMode('calm');
    for (const key of Object.keys(BIOMES)) p.markIntroduced(key);
    let world = await start('World', { biomeKey: 'forest' });
    check(world.fog.graphics.type === 'Graphics', 'Fog renderer');
    const beforeVisited = world.fog.visitedTiles().length;
    world.fog.reveal(world.playerTile.col + 1, world.playerTile.row); await wait(300);
    check(world.fog.visitedTiles().length >= beforeVisited, 'Fog lost visited tiles');
    const objects = world.worldLayer.list.length;
    const secret = world.doors.find(door => door.magic);
    check(secret, 'Missing secret door');
    // A tap on a wall-door must produce a path to the door; movement still uses the grid.
    const pt = world.tileCenter(secret);
    const camera = world.cameras.main; camera.preRender();
    const x = (pt.x - camera.scrollX - camera.width / 2) * camera.zoom + camera.width / 2;
    const y = (pt.y - camera.scrollY - camera.height / 2) * camera.zoom + camera.height / 2;
    world.handleTapMove({ x, y });
    check(world.pendingPath.at(-1)?.col === secret.col, 'Tap path to secret');
    world.pendingPath = []; world.tryDoor(secret); await wait();
    const action = game.scene.getScene('WordAction');
    action.answer('close'); check(!action.solved && world.doors.includes(secret), 'Wrong word opened door');
    action.answer('open'); await wait(1050);
    check(p.isDoorOpen(secret.id) && !world.doors.includes(secret), 'OPEN did not open door');
    const treasure = world.treasures.find(t => t.id === `${secret.id}:treasure`);
    const stars = p.getStars(); world.takeTreasure(treasure);
    check(p.getStars() === stars + 5, 'Secret reward');
    await start('World', { biomeKey: 'forest', mapVariant: 0 });
    world = game.scene.getScene('World');
    check(!world.doors.some(d => d.id === secret.id) && !world.treasures.some(t => t.id === treasure.id), 'Secret persistence');
    results.push('secret: tap path, wrong/correct command, one reward and revisit OK');

    world = await start('World', { biomeKey: 'garden' }); world.openOverlay('Garden', { index: 0 }); await wait();
    const garden = game.scene.getScene('Garden');
    garden.plant(CROPS[0]); const plot = p.getPlot(0); garden.water(plot); await wait(1000);
    check(p.getPlot(0).stage === 0 && p.getPlot(0).watered, 'Water grew crop immediately');
    garden.close(); await wait();
    for (let i = 0; i < 3; i++) p.markBossDefeated('forest');
    world.openOverlay('Garden', { index: 0 }); await wait();
    garden.harvest(garden.target); garden.harvest(garden.target);
    check(p.getPlants().bag.tomato === 1 && p.getPlot(0) === null, 'Harvest duplicated or lost');
    garden.close(); await wait();
    world = await start('World', { biomeKey: 'redbok_house' });
    const tile = world.location.map.furniture.find(piece => piece.id === 'table');
    const center = world.tileCenter(tile);
    const tableArt = world.worldLayer.list.find(o => o.type === 'Graphics' && o.input?.draggable && o.x === center.x && o.y === center.y);
    world.cameras.main.preRender();
    const tableCamera = world.cameras.main;
    const pointer = { x: (center.x - tableCamera.scrollX - 480) * tableCamera.zoom + 480,
      y: (center.y - tableCamera.scrollY - 320) * tableCamera.zoom + 320, upElement: game.canvas };
    tableArt.emit('dragstart', pointer); tableArt.emit('dragend', pointer);
    world.furnitureActions.find(o => o.label?.text === 'Поставить растение').onClick();
    world.furnitureActions.find(o => o.label?.text === 'помидор ×1').onClick();
    check(p.getPlants().placed.table === 'tomato' && !p.getPlants().bag.tomato, 'Furniture placement menu');
    world.furnitureActions.find(o => o.label?.text === 'Вернуть в рюкзак').onClick();
    check(p.getPlants().bag.tomato === 1, 'Furniture return menu');
    world.furnitureActions.find(o => o.label?.text === 'помидор ×1').onClick();
    check(world.worldLayer.list.some(o => o.type === 'Container' && o.visible && o.list?.some(child => child.texture?.key === 'garden_tomato_2')), 'House plant not rendered');
    check(p.placePlant('table') && p.placePlant('bookshelf', 'tomato'), 'Move plant');
    await start('World', { biomeKey: 'redbok_house' });
    check(p.getPlants().placed.bookshelf === 'tomato' && !p.getPlants().placed.table, 'House persistence');
    results.push('garden: watering, three clears, single harvest, house placement and return OK');

    world = await start('World', { biomeKey: 'village' });
    document.getElementById('open-game-settings').click();
    document.getElementById('parent-pin').value = '7294'; document.getElementById('parent-pin-form').requestSubmit();
    const slider = document.getElementById('scale-player'); slider.value = '200'; slider.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('close-game-settings').click(); await wait();
    check(Math.abs(Math.max(world.player.displayWidth, world.player.displayHeight) - 124) < 0.1, 'Player slider');
    world.setPlayerFrame('redbok_01'); check(Math.abs(Math.max(world.player.displayWidth, world.player.displayHeight) - 124) < 0.1, 'Walking frame scale');
    check(settings.getCharacterScales().npc === 1, 'Independent scales');
    settings.setCharacterScale('player', 1); game.events.emit(settings.CHARACTER_SCALES_CHANGED);
    results.push('settings: PIN form, slider, live sprite size and animation scale OK');

    world.openOverlay('Time'); await wait();
    const time = game.scene.getScene('Time');
    time.halfHours = true; time.round = 1; time.showEvent();
    check(time.targetMinute === 30, 'Half-hour target');
    time.hour = DAY_EVENTS[1].hour; time.minute = 0; time.checkHour(time.hour); check(!time.solved, 'Wrong minutes accepted');
    time.minute = 30; time.drawHands(); time.checkHour(time.hour); check(time.solved, 'Half-hour solution');
    time.showEvent();
    time.clockInput.emit('pointerdown', { id: 33, x: 230, y: 250 });
    time.moveHand({ id: 33, x: 230, y: 428 }); time.releaseHand({ id: 33 });
    check(time.minute === 30, 'Minute hand drag');
    time.round = 0; time.quizScore = 0; time.showQuiz();
    for (let i = 0; i < DAY_EVENTS.length; i++) {
      const event = DAY_EVENTS[i];
      const answer = time.board.list.find(o => o.label?.text === `${DAY_PERIODS.find(d => d.word === event.period).ru}\n${event.period}`);
      if (i === 0) {
        time.board.list.find(o => o.label?.text.endsWith('\nnight')).onClick();
        check(!time.quizLocked, 'Time quiz blocked after mistake');
      }
      answer.onClick(); answer.onClick();
      time.time.removeAllEvents(); time.round++; time.showQuiz();
    }
    check(p.getRecord('time_routine') === DAY_EVENTS.length - 1, 'Time quiz record');
    results.push('time: half hours, all routines, quiz retry, duplicate clicks and score OK');

    p.recordAnswer('cat', false); p.markLearned(ALL_ENTRIES.find(e => e.word === 'cat').sprite);
    for (let i = 0; i < 3; i++) p.recordAnswer('tree', true);
    world = await start('World', { biomeKey: 'village' }); world.openOverlay('Collection'); await wait();
    game.scene.getScene('Collection').children.list.find(o => o.label?.text === 'Повторить').onClick(); await wait();
    const review = game.scene.getScene('Workshop'); check(review.biomeKey === 'review', 'Collection review route');
    check(review.order.findIndex(e => e.word === 'cat') < review.order.findIndex(e => e.word === 'tree'), 'Review does not prioritize mistakes');
    review.answer(false); check(!review.locked, 'Review wrong answer blocked'); review.answer(true);
    results.push('learning: collection route, weak words and retry OK');

    p.markPetOwned('puppy'); p.setPet('puppy');
    let battle = await start('Battle', { biomeKey: 'forest', wordEntry: BIOMES.forest.words[0] });
    const hp = battle.playerHP; const word = battle.question.entry.word;
    battle.onWrong(null); check(battle.shieldReady === false && battle.playerHP === hp, 'Puppy shield');
    await wait(1750); check(battle.question.entry.word === word, 'Wrong answer changed question');
    p.markPetOwned('kitten'); p.setPet('kitten');
    battle = await start('Battle', { biomeKey: 'forest', wordEntry: BIOMES.forest.words[0] });
    check(battle.removeReady && battle.removeButton, 'Kitten hint'); battle.removeButton.onClick(); check(!battle.removeReady, 'Kitten hint not consumed');
    p.markPetOwned('chick'); p.setPet('chick'); world = await start('World', { biomeKey: 'cave' });
    check(world.fog.radius === 2, 'Chick cave vision');
    results.push('pets: puppy shield, kitten hint and chick vision OK');

    p.setPet(null);
    for (const key of ALL_LOCATION_KEYS) {
      world = await start('World', { biomeKey: key });
      check(world.locationKey === key, `${key}: wrong world`);
      check(game.textures.exists(world.location.background), `${key}: missing background`);
      for (const entry of world.location.words) check(game.textures.exists(entry.sprite), `${key}: missing sprite ${entry.sprite}`);
    }
    results.push(`worlds: ${ALL_LOCATION_KEYS.length} locations loaded without missing textures`);
    check(game.events.listenerCount(settings.CHARACTER_SCALES_CHANGED) === 1, 'World scale listener leak');
    settings.setDevMode(false); settings.setCharacterScale('player', 1.25);
    await start('World', { biomeKey: 'village' });
    window.__qaReport = { results, fogObjects: objects, assets: performance.getEntriesByType('resource').filter(r => r.name.includes('/assets/')).reduce((sum, r) => sum + r.encodedBodySize, 0) };
    check(!window.__qaErrors.length, `Browser errors: ${window.__qaErrors.join('; ')}`);
    return window.__qaReport;
  }.toString()})()`);
  console.log(JSON.stringify(report, null, 2));
  // Reload tests actual storage restoration, not just getters in the current scene.
  await c.send('Page.reload', { ignoreCache: true });
  await new Promise(r => setTimeout(r, 3500));
  const restored = await c.evaluate(`(async () => {
    const p = await import('/src/data/progress.js');
    const world = window.__game.scene.getScene('World');
    if (world.locationKey !== 'village' || p.getPlants().placed.bookshelf !== 'tomato' || world.characterScales.player !== 1.25) throw Error('Reload persistence');
    if (window.__qaErrors.length) throw Error(window.__qaErrors.join('; '));
    return { location: world.locationKey, plant: p.getPlants().placed.bookshelf, scale: world.characterScales.player };
  })()`);
  console.log('reload:', JSON.stringify(restored));
  for (const [width, height] of [[1100, 760], [844, 390], [390, 844]]) {
    await c.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await new Promise(r => setTimeout(r, 250));
    const shot = await c.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`${output}/village-${width}x${height}.png`, Buffer.from(shot.data, 'base64'));
  }
  fs.writeFileSync(`${output}/report.json`, JSON.stringify({ ...report, restored }, null, 2));
} finally { c.close(); }
