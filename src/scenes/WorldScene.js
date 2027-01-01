import Phaser from 'phaser';
import { TILE_SIZE, isWalkable, mapPixelSize } from '../data/maps.js';
import { ALL_LOCATION_KEYS, BATTLE_KEYS, bossKey, getLocation } from '../data/locations.js';
import { CHARACTER_SCALES_CHANGED, getCharacterScales, getDevMode, getShowTranslation, setPlayMode, setShowTranslation, getWorldZoom, setWorldZoom } from '../data/settings.js';
import { activePlayMode, canVisit, CHALLENGE_REQUIREMENT, encounterTrial, hasAccess, locationRequirement, stationRequirement } from '../data/adventure.js';
import {
  addKeys,
  addStars,
  addToBag,
  getBag,
  getClears,
  getDefeatedBosses,
  getKeys,
  getPet,
  getOwnedPets,
  getPlot,
  getStars,
  getWornHat,
  hasTorch,
  isChestOpened,
  isDoorOpen,
  isTrialCleared,
  markDoorOpen,
  markBossEncounter,
  markTrialCleared,
  resetProgress,
  saveAdventure,
} from '../data/progress.js';
import { PETS } from '../data/items.js';
import { BOSSES } from '../data/bosses.js';
import { dailyReady, talkDaily } from '../data/daily.js';
import { RIPE_STAGE, cropSprite } from '../data/garden.js';
import { questMarker, talkQuest } from '../data/quests.js';
import { rescuedNpcs } from '../data/npcs.js';
import { drawHat, placeHat } from '../ui/hats.js';
import { attachHero } from '../ui/heroActor.js';
import { paintCharacter, faceNearby, isVocabularyModel } from '../ui/characterArt.js';
import { prepareGuardian, requestGuardian } from '../ui/guardianSheets.js';
import { loadBackground, backgroundReady } from '../ui/locationArt.js';
import { mountMapControls } from '../ui/mapControls.js';
import { expandWorld, mountWorldViewport, restoreFixedViewport } from '../ui/worldViewport.js';
import { locationBadge } from '../ui/locationBadges.js';
import { entryLesson, encounterLesson } from '../data/lessons.js';
import { COLORS, fitSprite, hex, outlinedTextStyle, textStyle } from '../ui/theme.js';
import { Button, drawPanel } from '../ui/widgets.js';
import { DialogueBox } from '../ui/DialogueBox.js';
import { DEV_MODE_CHANGED } from '../ui/parentSettings.js';
import { towerFloor } from './BattleScene.js';
import { speak } from '../ui/speech.js';
import { FogOfWar } from '../world/FogOfWar.js';
import { TouchControls } from '../world/TouchControls.js';
import { findPath } from '../world/pathfinding.js';
import { patrolStep, tileDistance, tileKey } from '../world/patrol.js';
import { drawHouseEntrance, drawHouseFloor, placeHouseFurniture } from '../world/house.js';
import { addShadow, drawBackground, drawWalls } from '../world/renderMap.js';
import { installWoodland, loadWoodland } from '../world/woodlandView.js';
import { installBiomeView, loadBiomeView } from '../world/biomeView.js';
import { installPeacefulView, loadPeacefulView } from '../world/peacefulView.js';
import { createWorldSky } from '../world/WorldSky.js';
import { WorldCamera, MAX_ZOOM } from '../world/WorldCamera.js';
import { MapGestures } from '../world/MapGestures.js';
import { secretPassage } from '../data/secrets.js';

const MOVE_DURATION = 160;
const STEPS = {
  ArrowLeft:[-1,0], KeyA:[-1,0], ArrowRight:[1,0], KeyD:[1,0],
  ArrowUp:[0,-1], KeyW:[0,-1], ArrowDown:[0,1], KeyS:[0,1],
};
const CHARACTER_SIZE = 58;
const BOSS_SIZE = 78;
const PLAYER_SIZE = 62;
const WALK_FRAMES = ['redbok_00', 'redbok_01', 'redbok_02', 'redbok_03'];
// Вида «в профиль» нет — только анфас и вид со спины (при движении вверх, чтобы герой
// не шёл лицом к камере, удаляясь от неё): кадр стоя + цикл ходьбы.
const BACK_FRAME = 'redbok_back_00';
const BACK_WALK_FRAMES = ['redbok_back_walk_00', 'redbok_back_walk_01', 'redbok_back_walk_02', 'redbok_back_walk_03'];

export class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  init(data) {
    if (data.biomeKey && !canVisit(data.biomeKey)) {
      data = { biomeKey: 'village', defeatedSprites: data.defeatedSprites };
    }
    this.locationKey = data.biomeKey ?? 'forest';
    this.defeatedSprites = data.defeatedSprites ?? [];
    const clears = getClears(this.locationKey);
    this.mapVariant = data.mapVariant ?? (this.defeatedSprites.includes(bossKey(this.locationKey)) ? Math.max(0, clears - 1) : clears);
    this.incomingMonsterTiles = data.monsterTiles ?? {};
    this.retreat = data.retreat ?? false;
    this.incomingPlayerTile = data.playerTile ?? null;
    this.incomingVisitedTiles = data.visitedTiles ?? [];
    this.incomingToast = data.toast ?? null;
    // Phaser переиспользует инстанс сцены между scene.start() — всё состояние
    // сбрасываем здесь, иначе оно «протекает» из прошлого захода.
    this.modalOpen = false;
    this.viewportSuspended = false;
    this.modalObjects = [];
    this.locationPicker = null;
    this.facingBack = false;
    this.heroDirection = 'front';
    this.keyStep = null;
    this.lessonTarget = null;
    this.isMoving = false;
    this.fog = null;
    this.pendingPath = [];
    this.trackedMonster = null;
    this.walkTurns = 0;
    this.gestures = new MapGestures();
    this.characterScales = getCharacterScales();
  }

  preload() {
    prepareGuardian(this, BOSSES[this.locationKey]?.sprite);
    loadBackground(this, this.locationKey);
    loadWoodland(this);
    loadBiomeView(this);
    loadPeacefulView(this);
  }

  create() {
    this.location = getLocation(this.locationKey, this.mapVariant);
    this.waitingForArt = !backgroundReady(this, this.location);
    if (this.waitingForArt) return;
    expandWorld(this.game);
    const { map, palette } = this.location;
    const secret = this.location.peaceful ? null : secretPassage(map.layout);
    this.secretId = `secret:${this.locationKey}:${this.mapVariant}`;
    const allDoors = [...(map.doors ?? []), ...(secret ? [{ ...secret.door, id: this.secretId, magic: true }] : [])];
    // Копия раскладки: открытые двери превращаются в пол только в этой сцене.
    this.doors = allDoors.filter((d) => !isDoorOpen(d.id));
    this.layout = (secret?.layout ?? map.layout).map((row, r) =>
      [...row].map((ch, c) => (allDoors.some((d) => d.col === c && d.row === r && isDoorOpen(d.id)) ? '.' : ch)).join('')
    );
    const { width: mapW, height: mapH } = mapPixelSize(this.layout);
    const start = this.incomingPlayerTile ?? map.playerStart;
    this.playerTile = isWalkable(this.layout, start.col, start.row) ? { ...start } : { ...map.playerStart };

    // Мир и UI — на разных камерах: зум/панорама карты не трогают HUD и D-pad.
    this.worldLayer = this.add.layer();
    this.uiLayer = this.add.layer();

    if (map.furniture) drawHouseFloor(this, mapW, mapH, map.floor);
    else this.mapBackground = drawBackground(this, this.worldLayer, this.location.background, mapW, mapH);
    this.walls = drawWalls(this, this.worldLayer, this.layout, palette);

    // При повторе пройденного биома каждый третий монстр — элитный (светится, сильнее).
    const replay = !this.location.peaceful && getClears(this.locationKey) > 0;
    this.createMonsters(map, replay);

    this.npcs = (map.npcTiles ?? []).map((tile, i) => ({ ...this.placeCharacter(map.npcs[i % map.npcs.length].sprite, tile), npc: map.npcs[i % map.npcs.length] }));
    // Спасённые жители биомов (после победы над Боссом) — на отдельных клетках деревни.
    const rescued = map.rescueTiles ? rescuedNpcs(getDefeatedBosses()).slice(0, map.rescueTiles.length) : [];
    rescued.forEach((npc, i) => this.npcs.push({ ...this.placeCharacter(npc.sprite, map.rescueTiles[i]), npc }));
    this.questMarkers = this.npcs.map((n) => this.createQuestMarker(n));
    this.refreshQuestMarkers();

    this.chests = (map.chestTiles ?? [])
      .map((tile, index) => ({ tile, index }))
      .filter(({ index }) => !isChestOpened(this.locationKey, index))
      .map((chest) => ({ ...chest, gfx: this.drawChest(chest.tile) }));
    this.boss = null;

    this.plots = (map.plotTiles ?? []).map((tile, index) => this.createPlot(tile, index));
    this.doorGfx = this.doors.map((door) => this.drawDoor(door));
    this.pickables = (map.pickTiles ?? []).map((t) => ({ tile: t, item: t.item, gfx: this.drawFlower(t) }));
    this.treasures = [...(map.treasureTiles ?? []), ...(secret ? [{ ...secret.treasure, id: `${this.secretId}:treasure`, stars: 5 }] : [])]
      .filter((t) => !isDoorOpen(t.id)).map((t) => ({ ...t, tile: t, gfx: this.drawChest(t) }));
    this.stations = (map.stationTiles ?? []).map((station) => this.createStation(station));

    this.portals = map.portals ?? [];
    this.portals.forEach((portal) => this.drawPortal(portal));

    this.furnitureDragging = false;
    this.furnitureActions = [];
    this.seatedFurniture = null;
    this.walkLayout = map.furniture ? placeHouseFurniture(this, map) : null;
    const { x: px, y: py } = this.tileCenter(this.playerTile);
    this.playerShadow = addShadow(this, this.worldLayer, px, py + 20, 38);
    this.player = fitSprite(this.add.image(px, py, 'redbok_00'), PLAYER_SIZE * this.characterScales.player).setDepth(3);
    this.worldLayer.add(this.player);
    attachHero(this,{world:true, size:PLAYER_SIZE, tileSize:TILE_SIZE});
    this.refreshHat();
    this.createPet();

    // В мирных локациях тумана нет: там нечего «исследовать», только поговорить.
    if (!this.location.peaceful) {
      this.fog = new FogOfWar(this, this.worldLayer, this.layout, this.incomingVisitedTiles, this.sightRadius());
      if (this.location.dark && !hasTorch()) this.time.delayedCall(600, () => this.showToast('Темно! TORCH (факел) есть у Пузыря'));
      this.fog.reveal(this.playerTile.col, this.playerTile.row, true);
    }

    installWoodland(this, Phaser.Textures.FilterMode.LINEAR);
    this.setupCameras(mapW, mapH);
    installBiomeView(this, Phaser.Textures.FilterMode.LINEAR);
    installPeacefulView(this, Phaser.Textures.FilterMode.LINEAR);
    this.createHud();
    this.worldSky = createWorldSky(this,mapW,mapH);
    this.createZoomControls();
    this.saveJourney();

    this.touch = new TouchControls(this, this.uiLayer, {
      x: 96,
      y: this.scale.height - 120,
      onPress: (dCol, dRow) => {
        this.pendingPath = [];
        this.trackedMonster = null;
        if (!this.isMoving) this.attemptMove(dCol, dRow);
      },
    });
    this.setupPointerControls();
    mountMapControls(this);
    mountWorldViewport(this);

    if (this.retreat) this.showToast('Redbok отдохнул и снова готов!');
    if (this.incomingToast) this.showToast(this.incomingToast);
    if (this.locationKey === 'village' && dailyReady()) this.time.delayedCall(800, () => this.showToast('Задание дня готово — загляни к Старейшине!'));

    // Оверлеи (сундук, магазин, тренировка, словарик) меняют звёзды/шапку/задания.
    // Сцена переиспользуется между scene.start() — подписку снимаем на shutdown, иначе копится.
    const onResume = () => {
      this.gestures.reset();
      if (!canVisit(this.locationKey)) return this.enterLocation('village');
      this.updateProgress();
      this.refreshHat();
      this.createPet();
      if (this.fog && this.fog.radius !== this.sightRadius()) {
        this.fog.radius = this.sightRadius();
        this.fog.reveal(this.playerTile.col, this.playerTile.row, true);
        this.saveJourney();
      }
      this.refreshQuestMarkers();
      this.plots.forEach((plot) => this.refreshPlot(plot));
      this.chests = this.chests.filter((chest) => {
        if (!isChestOpened(this.locationKey, chest.index)) return true;
        chest.gfx.destroy();
        return false;
      });
      if (this.lessonTarget) {
        const monster = this.monsters.find(m => m.entry.sprite === this.lessonTarget);
        this.lessonTarget = null;
        if (monster) this.startBattle(monster, false, false, true);
      }
    };
    const resetTouch = () => { this.touch.reset(); this.keyStep = null; };
    this.game.events.on('pause', resetTouch);
    this.events.on('resume', onResume);
    this.game.events.on(CHARACTER_SCALES_CHANGED, this.refreshCharacterScales, this);
    this.events.once('shutdown', () => {
      this.events.off('resume', onResume);
      this.game.events.off('pause', resetTouch);
      this.game.events.off(CHARACTER_SCALES_CHANGED, this.refreshCharacterScales, this);
    });

    const lesson = entryLesson(this.locationKey);
    if (lesson) return this.openLesson(lesson);
    const words = this.location.words;
    const allDefeated = words.length > 0 && words.every((w) => this.defeatedSprites.includes(w.sprite));
    if (allDefeated && this.defeatedSprites.includes(bossKey(this.locationKey))) {
      this.showLocationComplete();
    } else if (allDefeated) {
      this.spawnBoss();
    }
  }

  openLesson(lesson) {
    this.lessonTarget = lesson.target;
    this.openOverlay(lesson.stage === 'cards' ? 'Presentation' : 'Matching', { biomeKey:this.locationKey, lesson });
  }

  saveJourney() {
    saveAdventure({ biomeKey: this.locationKey, defeatedSprites: [...this.defeatedSprites], playerTile: { ...this.playerTile },
      visitedTiles: this.location.peaceful ? [] : this.fog?.visitedTiles() ?? [], mapVariant: this.mapVariant, monsterTiles: this.monsterPositions() });
  }

  monsterPositions() {
    return Object.fromEntries(this.monsters.map(({ entry, tile }) => [entry.sprite, tile]));
  }

  createMonsters(map, replay) {
    const active = this.location.words.map((entry, i) => ({
      entry, home: map.monsterTiles[i], heading: i % 4, elite: replay && i % 3 === 1,
    })).filter(({ entry }) => !this.defeatedSprites.includes(entry.sprite));
    const savedTiles = active.map(({ entry }) => this.incomingMonsterTiles[entry.sprite]);
    const reserved = new Set([map.playerStart, this.playerTile, ...(map.chestTiles ?? [])].map(tileKey));
    const valid = savedTiles.every((tile) => tile && isWalkable(this.layout, tile.col, tile.row) && !reserved.has(tileKey(tile)))
      && new Set(savedTiles.map(tileKey)).size === active.length;

    const occupied = new Set((map.chestTiles ?? []).map(tileKey));
    occupied.add(tileKey(map.playerStart));
    occupied.add(tileKey(this.playerTile));
    const tileFor = (home) => {
      if (!occupied.has(tileKey(home))) return home;
      // Старые сохранения могут поставить игрока на стартовую клетку монстра.
      return this.layout.flatMap((row, r) => [...row].flatMap((cell, c) => cell === '.' ? [{ col: c, row: r }] : []))
        .filter((tile) => !occupied.has(tileKey(tile))).sort((a, b) => tileDistance(a, home) - tileDistance(b, home))[0];
    };
    this.monsters = active.map((monster, i) => {
      const tile = valid ? savedTiles[i] : tileFor(monster.home);
      occupied.add(tileKey(tile));
      Object.assign(monster, this.placeCharacter(monster.entry.sprite, tile, false));
      if (monster.elite) monster.image.preFX?.addGlow(COLORS.sun, 3, 0, false, 0.1, 10);
      this.addTrialMarker(monster);
      return monster;
    });
  }

  tickPatrols() {
    if (!this.monsters.length || ++this.walkTurns % 2 !== 0) return;
    const occupied = new Set([this.location.map.playerStart, this.playerTile, ...this.treasures.map(t => t.tile),
      ...(this.location.map.chestTiles ?? []), ...this.monsters.map(({ tile }) => tile)].map(tileKey));
    for (const monster of this.monsters) {
      const step = patrolStep(this.layout, monster, this.playerTile, occupied);
      if (!step) continue;
      occupied.delete(tileKey(monster.tile));
      occupied.add(tileKey(step.tile));
      if (step.tile.col !== monster.tile.col) {
        monster.pixelFlip = step.tile.col < monster.tile.col;
        if (monster.image.texture.key === monster.entry.sprite) monster.image.setFlipX(monster.pixelFlip);
      }
      Object.assign(monster, step);
      const { x, y } = this.tileCenter(step.tile);
      this.tweens.add({ targets: monster.image, x, y, duration: MOVE_DURATION, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: monster.shadow, x, y: y + 19, duration: MOVE_DURATION });
      if (monster.marker) this.tweens.add({ targets: monster.marker, x, y: y - 27, duration: MOVE_DURATION });
    }
  }

  addTrialMarker(monster, boss = false) {
    const trial = encounterTrial(this.location, this.mapVariant, monster, boss);
    if (!trial || isTrialCleared(trial.id)) return;
    const { x, y } = this.tileCenter(monster.tile);
    const marker = this.add.graphics({ x, y: y - (boss ? 44 : 27) }).setDepth(4);
    marker.lineStyle(2, COLORS.ink, 1).fillStyle(COLORS.sun, 1);
    const diamond = [{ x: 0, y: -8 }, { x: 8, y: 0 }, { x: 0, y: 8 }, { x: -8, y: 0 }];
    marker.fillPoints(diamond, true).strokePoints(diamond, true);
    this.worldLayer.add(marker);
    monster.marker = marker;
  }
  tileCenter({ col, row }) {
    return { x: col * TILE_SIZE + TILE_SIZE / 2, y: row * TILE_SIZE + TILE_SIZE / 2 };
  }

  placeCharacter(textureKey, tile, idle = true) {
    const { x, y } = this.tileCenter(tile);
    const shadow = addShadow(this, this.worldLayer, x, y + 19);
    const image = fitSprite(this.add.image(x, y, textureKey), CHARACTER_SIZE * this.characterScales[idle ? 'npc' : 'monster']).setDepth(2);
    if (isVocabularyModel(textureKey)) paintCharacter(this, image, textureKey, faceNearby(tile, this.playerTile));
    this.worldLayer.add(image);
    // Лёгкое «дыхание» с разной фазой, чтобы персонажи не стояли статуэтками.
    if (idle) this.tweens.add({
      targets: image,
      y: y - 4,
      duration: 650 + Math.random() * 300,
      delay: Math.random() * 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    return { image, shadow, tile };
  }

  // Сундук — графикой (крышка, оковка, замок), как и шапки: отдельный спрайт не нужен.
  drawChest(tile) {
    const { x, y } = this.tileCenter(tile);
    const g = this.add.graphics({ x, y }).setDepth(2);
    const ink = COLORS.ink;
    g.fillStyle(0x000000, 0.28).fillEllipse(0, 17, 36, 10);
    g.fillStyle(ink, 1).fillRoundedRect(-17, -14, 34, 30, 5);
    g.fillStyle(0x9a5b2c, 1).fillRoundedRect(-15, -12, 30, 26, 4);
    g.fillStyle(0xc27a3d, 1).fillRoundedRect(-15, -12, 30, 10, { tl: 4, tr: 4, bl: 0, br: 0 });
    g.fillStyle(ink, 1).fillRect(-15, -2, 30, 2);
    g.fillStyle(COLORS.sun, 1).fillRect(-11, -12, 4, 26).fillRect(7, -12, 4, 26);
    g.fillStyle(ink, 1).fillRect(-4, -5, 8, 9);
    g.fillStyle(COLORS.sun, 1).fillRect(-2, -3, 4, 5);
    this.tweens.add({ targets: g, scale: 1.07, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.worldLayer.add(g);
    return g;
  }

  // Грядка огорода — графикой (рыхлая земля с бороздами), растение на ней — спрайт по стадии.
  createPlot(tile, index) {
    const { x, y } = this.tileCenter(tile);
    const g = this.add.graphics({ x, y }).setDepth(1.5);
    const s = TILE_SIZE / 2 - 3;
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-s - 2, -s - 2, 2 * s + 4, 2 * s + 4, 9);
    g.fillStyle(0x6b4423, 1).fillRoundedRect(-s, -s, 2 * s, 2 * s, 8);
    g.fillStyle(0x553319, 1);
    for (let i = -1; i <= 1; i++) g.fillRoundedRect(-s + 6, i * (s / 2) - 2, 2 * s - 12, 5, 2);
    const plant = this.add.image(x, y - 6, 'garden_seedling').setDepth(2).setVisible(false);
    const sparkle = this.add.text(x + s - 4, y - s - 2, '★', outlinedTextStyle(20, COLORS.sun)).setOrigin(0.5).setDepth(4).setVisible(false);
    this.tweens.add({ targets: sparkle, scale: 1.3, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.worldLayer.add([g, plant, sparkle]);
    const plot = { tile, index, plant, sparkle };
    this.refreshPlot(plot);
    return plot;
  }

  // Станция мини-игры на Арене: подставка с иконкой и подписью.
  createStation(station) {
    const { x, y } = this.tileCenter(station);
    const g = this.add.graphics({ x, y }).setDepth(1.5);
    const s = TILE_SIZE / 2 - 2;
    const icon = fitSprite(this.add.image(x, y - 2, station.icon), TILE_SIZE - 10).setDepth(2);
    const label = this.add.text(x, y - TILE_SIZE / 2 - 4, station.label, outlinedTextStyle(13)).setOrigin(0.5, 1).setDepth(4);
    this.tweens.add({ targets: icon, scale: icon.scale * 1.1, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.worldLayer.add([g, icon, label]);
    const required = stationRequirement(station.scene);
    const refreshAccess = () => {
      const unlocked = hasAccess(required);
      g.clear().fillStyle(COLORS.ink, 1).fillRoundedRect(-s - 2, -s - 2, 2 * s + 4, 2 * s + 4, 10);
      g.fillStyle(unlocked ? COLORS.sun : COLORS.grey, 1).fillRoundedRect(-s, -s, 2 * s, 2 * s, 9);
      g.fillStyle(0xffffff, 0.35).fillRoundedRect(-s + 4, -s + 3, 2 * s - 8, 6, 3);
      icon.setAlpha(unlocked ? 1 : 0.55);
    };
    refreshAccess();
    return { tile: station, scene: station.scene, label, required, refreshAccess };
  }

  // Дверь кладовой: деревянная створка с замком поверх стены.
  drawDoor(door) {
    const { x, y } = this.tileCenter(door);
    const g = this.add.graphics({ x, y }).setDepth(1.6);
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-18, -22, 36, 44, { tl: 14, tr: 14, bl: 2, br: 2 });
    g.fillStyle(0x9a5b2c, 1).fillRoundedRect(-15, -19, 30, 39, { tl: 12, tr: 12, bl: 1, br: 1 });
    g.fillStyle(0x7a4520, 1).fillRect(-1, -17, 2, 36);
    g.fillStyle(COLORS.sun, 1).fillRoundedRect(4, -2, 8, 10, 2);
    g.fillStyle(COLORS.ink, 1).fillRect(7, 1, 2, 4);
    this.worldLayer.add(g);
    return g;
  }

  tryDoor(door, spellCast = false) {
    if (!this.doors.includes(door)) return;
    if (door.magic && !spellCast) return this.openOverlay('WordAction', { onOpen: () => this.tryDoor(door, true) });
    if (!door.magic && getKeys() <= 0) {
      this.showToast('Заперто! Нужен KEY (ключ) — он есть у Пузыря');
      return;
    }
    if (!door.magic) addKeys(-1);
    markDoorOpen(door.id);
    const i = this.doors.indexOf(door);
    this.doors.splice(i, 1);
    const [g] = this.doorGfx.splice(i, 1);
    this.tweens.add({ targets: g, scaleX: 0.1, alpha: 0, duration: 400, onComplete: () => g.destroy() });
    this.layout = this.layout.map((row, r) => (r === door.row ? row.slice(0, door.col) + '.' + row.slice(door.col + 1) : row));
    this.walls?.destroy();
    this.walls = drawWalls(this, this.worldLayer, this.layout, this.location.palette);
    speak(door.magic ? 'Open' : 'key');
    this.showToast(door.magic ? 'OPEN открыл тайник! Что там внутри?' : 'Дверь открыта ключом! Что там внутри?');
  }

  takeTreasure(treasure) {
    if (!this.treasures.includes(treasure)) return;
    markDoorOpen(treasure.id);
    addStars(treasure.stars);
    this.treasures = this.treasures.filter((t) => t !== treasure);
    treasure.gfx.destroy();
    this.updateProgress();
    this.showToast(`Клад! +${treasure.stars} ★`);
  }

  // Цветок для поручения: стебель + лепестки цвета из item (flower_red/blue/yellow).
  drawFlower(tile) {
    const { x, y } = this.tileCenter(tile);
    const color = { flower_red: COLORS.berry, flower_blue: COLORS.sky, flower_yellow: COLORS.sun }[tile.item] ?? COLORS.sun;
    const g = this.add.graphics({ x, y }).setDepth(1.8);
    g.fillStyle(COLORS.ink, 1).fillRect(-3, -2, 6, 18);
    g.fillStyle(COLORS.leaf, 1).fillRect(-1.5, -1, 3, 16);
    [[0, -12], [-9, -5], [9, -5], [-5, 4], [5, 4]].forEach(([dx, dy]) => g.fillStyle(COLORS.ink, 1).fillCircle(dx, dy - 4, 8));
    [[0, -12], [-9, -5], [9, -5], [-5, 4], [5, 4]].forEach(([dx, dy]) => g.fillStyle(color, 1).fillCircle(dx, dy - 4, 6));
    g.fillStyle(COLORS.cream, 1).fillCircle(0, -6, 4);
    this.tweens.add({ targets: g, angle: { from: -6, to: 6 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.worldLayer.add(g);
    return g;
  }

  // Сорвать цветок: он пропадает до следующего захода, Redbok при этом шагает на клетку.
  pickUp(pick) {
    addToBag(pick.item);
    this.pickables = this.pickables.filter((p) => p !== pick);
    this.tweens.add({ targets: pick.gfx, y: pick.gfx.y - 30, alpha: 0, duration: 300, onComplete: () => pick.gfx.destroy() });
    const word = pick.item.replace('flower_', '') + ' flower';
    speak(word);
    this.showToast(`${word.toUpperCase()}! Всего: ${getBag()[pick.item]}`);
    this.refreshQuestMarkers();
  }

  sightRadius() {
    const petLight = getPet() === 'chick' && getOwnedPets().has('chick') ? 1 : 0;
    return (this.location.dark ? (hasTorch() ? 3 : 1) : 2) + petLight;
  }

  createPet() {
    this.pet?.destroy();
    this.pet = null;
    const pet = PETS.find((p) => p.id === getPet());
    if (!pet || !this.textures.exists(pet.sprite)) return;
    const { x, y } = this.tileCenter(this.playerTile);
    this.pet = fitSprite(this.add.image(x - 20, y + 8, pet.sprite), 40).setDepth(2.9);
    this.petSource = pet.sprite;
    this.petDirection = 'front';
    this.petFlip = false;
    this.paintPet();
    this.worldLayer.add(this.pet);
  }

  paintPet() {
    if (!this.pet) return;
    paintCharacter(this, this.pet, this.petSource, this.petDirection);
    this.pet.setFlipX(this.pet.texture.key === this.petSource && this.petFlip);
  }

  // Питомец идёт на клетку, где только что стоял Redbok.
  movePet(tile) {
    if (!this.pet) return;
    const { x, y } = this.tileCenter(tile);
    const dx = x - this.pet.x, dy = y + 8 - this.pet.y;
    this.petFlip = dx > 0;
    this.petDirection = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy < 0 ? 'back' : 'front');
    this.paintPet();
    this.tweens.add({ targets: this.pet, x, y: y + 8, duration: MOVE_DURATION + 60 });
  }

  refreshPlot(plot) {
    const state = getPlot(plot.index);
    plot.plant.setVisible(!!state);
    plot.sparkle.setVisible(state?.stage === RIPE_STAGE);
    if (!state) return;
    plot.plant.setTexture(cropSprite(state.crop, state.stage));
    fitSprite(plot.plant, state.stage === 0 ? 30 : 46);
  }

  // Все монстры биома побеждены — появляется Босс (крупнее, в короне) на месте последнего.
  spawnBoss() {
    const tiles = this.location.map.monsterTiles;
    const last = tiles.at(-1);
    const tile = tileDistance(last, this.playerTile) === 0 ? tiles.find((t) => tileDistance(t, this.playerTile) > 0) : last;
    const special = BOSSES[this.locationKey];
    const sprite = special && this.textures.exists(special.sprite) ? special.sprite : this.location.bossEntry.sprite;
    const { image } = this.placeCharacter(sprite, tile);
    fitSprite(image, (special?.mapSize ?? BOSS_SIZE) * this.characterScales.monster);
    // Корона отмечает Босса, который использует спрайт обычного монстра.
    const crown = sprite === special?.sprite ? null : drawHat(this.add.graphics(), 'crown', 34).setDepth(2.5);
    if (crown) this.worldLayer.add(crown);
    this.boss = { tile, image, crown, sprite, entry: this.location.bossEntry };
    requestGuardian(this, sprite);
    this.addTrialMarker(this.boss, true);
    this.showToast(`Появился ${special?.name ?? this.location.bossName ?? 'Босс'}! Найди его ★`);
  }

  createQuestMarker({ image }) {
    const text = this.add.text(image.x, image.y - 36, '', outlinedTextStyle(24, COLORS.sun)).setOrigin(0.5, 1).setDepth(4);
    this.worldLayer.add(text);
    this.tweens.add({ targets: text, y: text.y - 6, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return text;
  }

  refreshQuestMarkers() {
    this.npcs.forEach(({ npc }, i) => {
      const mark = questMarker(npc.id);
      this.questMarkers[i].setText(mark ?? '').setColor(hex(mark === '✓' ? COLORS.leaf : COLORS.sun));
    });
  }

  refreshHat() {
    this.hat?.destroy();
    this.hat = null;
    const id = getWornHat();
    if (!id) return;
    this.hat = drawHat(this.add.graphics(), id, 30).setDepth(3.1);
    this.worldLayer.add(this.hat);
    placeHat(this.hat, this.player);
  }

  drawPortal(portal) {
    const { x, y } = this.tileCenter(portal);
    const g = this.add.graphics({ x, y }).setDepth(1.6);
    if (portal.houseEntrance) {
      drawHouseEntrance(g);
    } else {
      g.fillStyle(COLORS.sun, 0.35).fillCircle(0, 0, 22);
      g.lineStyle(4, COLORS.sun, 1).strokeCircle(0, 0, 18);
      g.lineStyle(3, COLORS.cream, 0.9).strokeCircle(0, 0, 10);
      this.tweens.add({ targets: g, scale: 1.15, alpha: 0.7, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    const floorExit = portal.houseEntrance && portal.row === this.layout.length - 2;
    const label = this.add.text(x, y + (floorExit ? 25 : -30), portal.label ?? getLocation(portal.to).label, outlinedTextStyle(13))
      .setOrigin(0.5, floorExit ? 0 : 1).setDepth(4);
    this.worldLayer.add([g, label]);
  }

  setupCameras(mapW, mapH) {
    const cam = this.cameras.main;
    cam.setBackgroundColor(this.location.palette.edge);
    cam.ignore(this.uiLayer);

    this.worldCamera = new WorldCamera(cam, this.player, mapW, mapH, this.scale.width, this.scale.height, 0);
    this.worldCamera.setZoom(this.worldCamera.defaultZoom * getWorldZoom());

    this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.uiCamera.ignore(this.worldLayer);
  }

  createZoomControls() {
    const y = 146;
    this.zoomOutBtn = new Button(this, { x: 36, y, width: 44, height: 44, label: '−', fontSize: 26, onClick: () => this.changeZoom(1 / 1.15) }).setDepth(11);
    this.zoomResetBtn = new Button(this, { x: 100, y, width: 68, height: 44, fontSize: 18, onClick: () => this.setWorldCameraZoom(this.worldCamera.defaultZoom) }).setDepth(11);
    this.zoomInBtn = new Button(this, { x: 164, y, width: 44, height: 44, label: '+', fontSize: 26, onClick: () => this.changeZoom(1.15) }).setDepth(11);
    this.uiLayer.add([this.zoomOutBtn, this.zoomResetBtn, this.zoomInBtn]);
    this.zoomCaption = this.add.text(100, y + 34, 'Масштаб · % — сброс', outlinedTextStyle(14)).setOrigin(0.5).setDepth(11);
    this.uiLayer.add(this.zoomCaption);
    this.refreshZoomControls();
  }

  refreshZoomControls() {
    const zoom = this.cameras.main.zoom;
    this.zoomResetBtn.setLabel(`${Math.round((zoom / this.worldCamera.defaultZoom) * 100)}%`);
    this.zoomOutBtn.setEnabled(zoom > this.worldCamera.minZoom + 0.000001);
    this.zoomInBtn.setEnabled(zoom < MAX_ZOOM - 0.000001);
  }

  setWorldCameraZoom(value, persist = true) {
    if (this.modalOpen) return;
    const zoom = this.worldCamera.setZoom(value);
    if (persist) setWorldZoom(zoom / this.worldCamera.defaultZoom);
    this.refreshZoomControls();
  }

  changeZoom(factor) {
    this.setWorldCameraZoom(this.cameras.main.zoom * factor);
  }

  createHud() {
    const w = this.scale.width;
    const panelW = 400;
    this.uiLayer.add(drawPanel(this.add.graphics().setDepth(10), 12, 10, panelW, 46, { radius: 14 }));
    this.uiLayer.add(this.add.text(28, 33, this.location.label, textStyle(20)).setOrigin(0, 0.5).setDepth(11));
    this.progressText = this.add.text(310, 33, '', textStyle(18, COLORS.leafShade)).setOrigin(1, 0.5).setDepth(11);
    this.starsText = this.add.text(12 + panelW - 14, 33, '', textStyle(20, COLORS.sunShade)).setOrigin(1, 0.5).setDepth(11);
    this.uiLayer.add([this.progressText, this.starsText]);
    this.updateProgress();

    const modes = ['calm', 'listen', 'challenge'];
    const labels = { calm: 'Спокойно', listen: 'На слух', challenge: 'Вызов' };
    const modeButton = new Button(this, { x: w - 250, y: 84, width: 160, height: 42,
      label: labels[activePlayMode()], fontSize: 17, variant: 'info', onClick: () => {
        const available = hasAccess(CHALLENGE_REQUIREMENT) ? modes : modes.slice(0, -1);
        const mode = available[(available.indexOf(activePlayMode()) + 1) % available.length];
        setPlayMode(mode); modeButton.setLabel(labels[mode]);
        this.showToast(mode === 'challenge' ? 'Вызов: таймер и сложные бои' : 'Без таймера — играй в своём темпе');
      } }).setDepth(11);
    this.uiLayer.add(modeButton);
    this.uiLayer.add(new Button(this, { x: w - 410, y: 84, width: 130, height: 42,
      label: 'Карта', fontSize: 18, variant: 'info', onClick: () => {
        if (!this.modalOpen) this.openLocationPicker({ title: 'Куда отправимся?', subtitle: 'Выбери приключение', keys: ALL_LOCATION_KEYS, closable: true });
      } }).setDepth(11));
    if (this.location.mission) {
      this.uiLayer.add(new Button(this, { x: w - 560, y: 84, width: 140, height: 42,
        label: 'Задание', fontSize: 18, variant: 'good', onClick: () => this.openOverlay('Workshop', { biomeKey: this.locationKey }) }).setDepth(11));
    }
    const kitchen = this.locationKey === 'redbok_kitchen';
    if (kitchen || this.locationKey === 'redbok_house' || this.locationKey === 'village') {
      this.uiLayer.add(new Button(this, { x: w - 560, y: 84, width: 140, height: 42,
        label: kitchen ? 'Завтрак' : 'День Редбока', fontSize: 17, variant: 'primary', onClick: () => {
          if (!this.modalOpen) this.openOverlay(kitchen ? 'Breakfast' : 'Time');
        } }).setDepth(11));
    }
    this.translationEnabled = getShowTranslation();
    const ruBtn = new Button(this, {
      x: w - 214,
      y: 33,
      width: 84,
      height: 42,
      label: 'RU',
      fontSize: 18,
      variant: this.translationEnabled ? 'good' : 'muted',
      onClick: () => {
        this.translationEnabled = !this.translationEnabled;
        setShowTranslation(this.translationEnabled);
        ruBtn.setVariant(this.translationEnabled ? 'good' : 'muted');
        this.showToast(this.translationEnabled ? 'Перевод в бою: показывать' : 'Перевод в бою: скрыть');
      },
    }).setDepth(11);

    const homeLabel = this.locationKey === 'village' ? 'В лес' : this.location.peaceful ? 'В деревню' : 'Деревня';
    const homeBtn = new Button(this, {
      x: w - 82,
      y: 33,
      width: 150,
      height: 42,
      label: homeLabel,
      fontSize: 18,
      variant: 'primary',
      onClick: () => {
        // деревня → лес; другая мирная локация → деревня; бой → деревня
        const target = this.locationKey === 'village' ? 'forest' : 'village';
        this.enterLocation(target);
      },
    }).setDepth(11);
    const bookBtn = new Button(this, {
      x: w - 330,
      y: 33,
      width: 130,
      height: 42,
      label: 'Словарик',
      fontSize: 18,
      variant: 'info',
      onClick: () => this.openOverlay('Collection'),
    }).setDepth(11);
    const bagBtn = new Button(this, {
      x: w - 82,
      y: 84,
      width: 150,
      height: 42,
      label: 'Рюкзак',
      fontSize: 18,
      variant: 'secondary',
      onClick: () => this.openOverlay('Inventory'),
    }).setDepth(11);
    this.uiLayer.add([ruBtn, homeBtn, bookBtn, bagBtn]);
    if (this.locationKey === 'village') {
      // Share a row on the narrow landscape rail so mail fits above the fold.
      ruBtn.compactOnRail = homeBtn.compactOnRail = true;
      this.uiLayer.add(new Button(this, {
        x: w - 470, y: 33, width: 130, height: 42, label: 'Почта Листа', fontSize: 17, variant: 'good',
        onClick: () => { if (!this.modalOpen) this.openOverlay('Mail'); },
      }).setDepth(11));
    }
    if (this.location.map.furniture) {
      this.uiLayer.add(this.add.text(18, 75, 'Нажми на мебель\nПотяни, чтобы передвинуть', outlinedTextStyle(14)).setDepth(11));
    }

    // В боевом биоме знакомство со словами можно повторить в любой момент.
    if (!this.location.peaceful) {
      const learnBtn = new Button(this, {
        x: w - 470,
        y: 33,
        width: 130,
        height: 42,
        label: 'Учить',
        fontSize: 18,
        variant: 'good',
        onClick: () => this.openOverlay('Presentation', { biomeKey: this.locationKey }),
      }).setDepth(11);
      this.uiLayer.add(learnBtn);
    }

    this.mapButtons = this.uiLayer.list.filter(obj => obj instanceof Button);
    const devY = this.location.map.furniture ? 138 : 84;
    const starBtn = new Button(this, {
      x: 258, y: devY, width: 72, height: 34, label: '+20 ★', fontSize: 15, variant: 'muted',
      onClick: () => {
        if (!getDevMode()) return;
        addStars(20);
        this.updateProgress();
      },
    }).setDepth(11).setVisible(getDevMode());
    const resetBtn = new Button(this, {
      x: 258, y: devY + 42, width: 72, height: 34, label: 'Сброс', fontSize: 15, variant: 'muted',
      onClick: () => {
        if (!getDevMode()) return;
        resetProgress();
        this.scene.start('World', { biomeKey: 'village' });
      },
    }).setDepth(11).setVisible(getDevMode());
    this.uiLayer.add([starBtn, resetBtn]);
    starBtn.devOnly = resetBtn.devOnly = true;
    this.mapButtons.push(starBtn, resetBtn);
    const refreshDev = () => {
      if (this.scene.isActive() && !canVisit(this.locationKey)) return this.enterLocation('village');
      const enabled = getDevMode();
      starBtn.setVisible(false).setEnabled(enabled);
      resetBtn.setVisible(false).setEnabled(enabled);
      modeButton.setLabel(labels[activePlayMode()]);
      this.stations.forEach((station) => station.refreshAccess());
      if (this.locationPicker) {
        const picker = this.locationPicker;
        this.closeModal();
        if (picker.closable) this.openLocationPicker(picker);
        else this.showLocationComplete();
      }
    };
    this.game.events.on(DEV_MODE_CHANGED, refreshDev);
    this.events.once('shutdown', () => this.game.events.off(DEV_MODE_CHANGED, refreshDev));

    const hint = this.location.map.furniture
      ? 'Нажми на дверь, чтобы перейти'
      : this.stations.length
      ? 'Подойди к жёлтой подставке. Серые откроются после побед над боссами.'
      : this.plots.length
      ? 'Подойди к грядке и коснись её — посадим овощи!'
      : this.location.peaceful
      ? 'Подойди к жителю и коснись его, чтобы поговорить'
      : 'Нажми на клетку или монстра. Ромб отмечает испытание.';
    const hintText = this.add.text(w / 2 + 60, this.scale.height - 16, hint, outlinedTextStyle(16)).setOrigin(0.5, 1).setDepth(11);
    this.uiLayer.add(hintText);
    this.tweens.add({ targets: hintText, alpha: 0, delay: 6000, duration: 800 });
  }

  updateProgress() {
    this.starsText.setText(`★ ${getStars()}`);
    const words = this.location.words;
    if (words.length === 0) {
      this.progressText.setText('');
      return;
    }
    const learned = words.filter((w) => this.defeatedSprites.includes(w.sprite)).length;
    this.progressText.setText(`${learned}/${words.length}`);
  }

  update(_time, delta) {
    if (this.waitingForArt) return;
    if (!this.modalOpen) this.worldSky?.tick(delta);
    this.updatePinchZoom();
    this.paintPet();
    for (const { npc, image, tile } of this.npcs) {
      paintCharacter(this, image, npc.sprite, faceNearby(tile, this.playerTile));
    }
    for (const { entry, image, tile, pixelFlip } of this.monsters) {
      paintCharacter(this,image,entry.sprite,faceNearby(tile,this.playerTile));
      // Approved directional models already have separate left and right frames.
      image.setFlipX(image.texture.key === entry.sprite && !!pixelFlip);
    }
    if (this.boss) {
      requestGuardian(this, this.boss.sprite);
      paintCharacter(this, this.boss.image, this.boss.sprite, faceNearby(this.boss.tile, this.playerTile));
    }
    if (this.boss?.crown) placeHat(this.boss.crown, this.boss.image);
    if (this.isMoving || this.modalOpen) return;

    let dir = this.keyStep;
    this.keyStep = null;
    if (!dir && this.touch.direction) dir = [this.touch.direction.dCol, this.touch.direction.dRow];

    if (dir) {
      this.pendingPath = []; // ручное управление отменяет тап-путь
      this.trackedMonster = null;
      this.attemptMove(dir[0], dir[1]);
      return;
    }
    if (this.trackedMonster) this.pendingPath = findPath(this.layout, this.playerTile, this.trackedMonster.tile) ?? [];
    if (this.pendingPath.length > 0) {
      const next = this.pendingPath.shift();
      this.attemptMove(next.col - this.playerTile.col, next.row - this.playerTile.row);
    }
  }

  attemptMove(dCol, dRow) {
    if (this.modalOpen || this.furnitureDragging) return;
    this.closeFurnitureActions();
    this.standFromFurniture();
    const target = { col: this.playerTile.col + dCol, row: this.playerTile.row + dRow };
    const at = (t) => t.tile.col === target.col && t.tile.row === target.row;

    const monster = this.monsters.find(at);
    if (monster) return this.startBattle(monster);

    const door = this.doors.find((d) => d.col === target.col && d.row === target.row);
    if (door) return this.tryDoor(door);

    const treasure = this.treasures.find(at);
    if (treasure) return this.takeTreasure(treasure);

    const pick = this.pickables.find(at);
    if (pick) this.pickUp(pick);

    const npc = this.npcs.find(at);
    if (npc) return this.openDialogue(npc.npc);

    const chest = this.chests.find(at);
    if (chest) return this.openOverlay('Chest', { biomeKey: this.locationKey, index: chest.index });

    const plot = this.plots.find(at);
    if (plot) return this.openOverlay('Garden', { index: plot.index });

    const station = this.stations.find(at);
    if (station) {
      if (!hasAccess(station.required)) return this.showToast(this.unlockHint(station.required));
      // Башня — не оверлей, а череда боёв (BattleScene с data.tower).
      if (station.scene === 'Tower') return this.scene.start('Battle', towerFloor(1));
      return this.openOverlay(station.scene);
    }

    if (this.boss && at(this.boss)) return this.startBattle(this.boss, true);

    const portal = this.portals.find((p) => p.col === target.col && p.row === target.row);
    if (portal) {
      this.enterLocation(portal.to, portal.spawnAt);
      return;
    }

    if (!isWalkable(this.walkLayout ?? this.layout, target.col, target.row)) return;

    this.isMoving = true;
    this.heroDirection = dCol < 0 ? 'left' : dCol > 0 ? 'right' : dRow < 0 ? 'back' : 'front';
    // исходные кадры redbok_* смотрят ВЛЕВО (лицо слева, красный бок справа) —
    // отражаем при движении вправо, иначе он идёт «красным боком вперёд»
    if (dCol !== 0) this.player.setFlipX(dCol > 0);
    if (dRow < 0) this.facingBack = true;
    else if (dRow > 0 || dCol !== 0) this.facingBack = false;
    this.playWalkAnimation();

    this.movePet(this.playerTile);
    this.playerTile = target;
    const { x, y } = this.tileCenter(target);
    this.tweens.add({ targets: this.playerShadow, x, y: y + 20, duration: MOVE_DURATION });
    this.tweens.add({
      targets: this.player,
      x,
      y,
      duration: MOVE_DURATION,
      onComplete: () => {
        this.setPlayerFrame(this.facingBack ? BACK_FRAME : 'redbok_00');
        this.isMoving = false;
      },
    });
    this.fog?.reveal(target.col, target.row);
    this.tickPatrols();
    this.saveJourney();
  }

  closeFurnitureActions() {
    if (!this.furnitureActions.length) return;
    this.furnitureActions.forEach((object) => object.destroy());
    this.furnitureActions = [];
  }

  standFromFurniture() {
    if (!this.seatedFurniture) return;
    this.seatedFurniture = null;
    const { x, y } = this.tileCenter(this.playerTile);
    this.player.setPosition(x, y).setAngle(0);
    this.setPlayerFrame(this.facingBack ? BACK_FRAME : 'redbok_00');
    this.playerShadow.setVisible(true);
  }

  // Кадры разного исходного размера — после смены текстуры масштаб пересчитываем.
  setPlayerFrame(key) {
    this.player.setTexture(key);
    fitSprite(this.player, PLAYER_SIZE * this.characterScales.player);
  }

  refreshCharacterScales() {
    this.standFromFurniture();
    this.characterScales = getCharacterScales();
    fitSprite(this.player, PLAYER_SIZE * this.characterScales.player);
    for (const npc of this.npcs) fitSprite(npc.image, CHARACTER_SIZE * this.characterScales.npc);
    for (const monster of this.monsters) fitSprite(monster.image, CHARACTER_SIZE * this.characterScales.monster);
    if (this.boss) fitSprite(this.boss.image, (BOSSES[this.locationKey]?.mapSize ?? BOSS_SIZE) * this.characterScales.monster);
  }

  playWalkAnimation() {
    this.walkTimer?.remove();
    const frames = this.facingBack ? BACK_WALK_FRAMES : WALK_FRAMES;
    let frame = 0;
    this.setPlayerFrame(frames[0]);
    this.walkTimer = this.time.addEvent({
      delay: MOVE_DURATION / frames.length,
      repeat: frames.length - 1,
      callback: () => {
        frame = (frame + 1) % frames.length;
        this.setPlayerFrame(frames[frame]);
      },
    });
  }

  handleTapMove(pointer) {
    if (this.modalOpen || this.furnitureDragging) return;
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const station = this.stations.find(({ label }) => label.getBounds().contains(world.x, world.y));
    const to = station?.tile ?? { col: Math.floor(world.x / TILE_SIZE), row: Math.floor(world.y / TILE_SIZE) };
    const door = this.doors.find(tile => tile.col === to.col && tile.row === to.row);
    if (door) {
      this.pendingPath = [];
      this.trackedMonster = null;
      const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => ({ col: to.col + dc, row: to.row + dr }));
      const paths = neighbors.map(tile => findPath(this.walkLayout ?? this.layout, this.playerTile, tile)).filter(Boolean).sort((a, b) => a.length - b.length);
      if (paths.length) this.pendingPath = [...paths[0], to];
      return;
    }
    // Монстры/NPC стоят на проходимых клетках — путь доводится до них, и
    // последний шаг в update() «врезается» в них, открывая бой/диалог.
    // На Арене обходим чужие подставки и выход, чтобы они не срабатывали по пути.
    const avoid = this.walkLayout || this.stations.length
      ? [...this.portals, ...this.stations.map(({ tile }) => tile)]
      : [];
    const path = findPath(this.walkLayout ?? this.layout, this.playerTile, to, avoid);
    if (path) {
      this.trackedMonster = this.monsters.find(({ tile }) => tileDistance(tile, to) === 0) ?? null;
      this.pendingPath = path;
    }
  }

  updatePinchZoom() {
    if (this.modalOpen) return;
    const zoom = this.gestures.pinchZoom();
    if (zoom !== null && Math.abs(zoom - this.cameras.main.zoom) > 0.000001) this.setWorldCameraZoom(zoom, false);
  }

  setupPointerControls() {
    const down = (pointer) => {
      if (this.modalOpen) return;
      this.gestures.down(pointer, this.input.hitTestPointer(pointer).length === 0, this.cameras.main.zoom);
      if (this.gestures.pinch) {
        this.pendingPath = [];
        this.trackedMonster = null;
        this.touch.reset();
      }
    };
    const up = (pointer, currentlyOver = []) => {
      if (this.gestures.pinch) setWorldZoom(this.cameras.main.zoom / this.worldCamera.defaultZoom);
      if (this.gestures.up(pointer, !this.modalOpen && currentlyOver.length === 0)) this.handleTapMove(pointer);
    };
    const cancel = () => {
      this.keyStep = null;
      if (this.gestures.pinch) setWorldZoom(this.cameras.main.zoom / this.worldCamera.defaultZoom);
      this.gestures.reset();
      this.touch.reset();
    };
    const wheel = (pointer, over, dx, dy) => {
      if (this.modalOpen || over.length || !Number.isFinite(dy) || dy === 0) return;
      this.changeZoom(Math.exp(-Phaser.Math.Clamp(dy, -200, 200) * 0.0015));
    };
    const key = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      // Short taps can start and finish between two rendering frames.
      if (STEPS[event.code]) {
        if (!event.repeat && !this.modalOpen && !this.furnitureDragging && !this.game.isPaused) {
          this.keyStep = STEPS[event.code];
        }
        return;
      }
      if (event.key === '+' || event.key === '=') this.changeZoom(1.15);
      else if (event.key === '-' || event.key === '_') this.changeZoom(1 / 1.15);
      else if (event.key === '0') this.setWorldCameraZoom(this.worldCamera.defaultZoom);
    };
    this.input.on('pointerdown', down);
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', cancel);
    this.input.on('gameout', cancel);
    this.input.on('wheel', wheel);
    this.input.keyboard.on('keydown', key);
    this.game.events.on('blur', cancel);
    this.events.once('shutdown', () => {
      this.input.off('pointerdown', down);
      this.input.off('pointerup', up);
      this.input.off('pointerupoutside', cancel);
      this.input.off('gameout', cancel);
      this.input.off('wheel', wheel);
      this.input.keyboard.off('keydown', key);
      this.game.events.off('blur', cancel);
    });
  }

  startBattle(monster, boss = false, trialCompleted = false, afterLesson = false) {
    this.pendingPath = [];
    this.trackedMonster = null;
    const lesson = !boss && !trialCompleted && !afterLesson && encounterLesson(this.locationKey, monster.entry.sprite);
    if (lesson) return this.openLesson(lesson);
    const trial = encounterTrial(this.location, this.mapVariant, monster, boss);
    if (trial && !trialCompleted && !isTrialCleared(trial.id)) {
      return this.openOverlay(trial.scene, { trial: {
        ...trial,
        words: this.location.words,
        onComplete: () => {
          markTrialCleared(trial.id);
          monster.marker?.destroy();
          monster.marker = null;
          this.startBattle(monster, boss, true);
        },
      } });
    }
    if (boss) markBossEncounter(this.locationKey);
    this.scene.start('Battle', {
      biomeKey: this.locationKey,
      wordEntry: monster.entry,
      boss,
      elite: monster.elite ?? false,
      bossEntries: boss ? Phaser.Utils.Array.Shuffle([...this.location.words]).slice(0, 5) : undefined,
      defeatedSprites: [...this.defeatedSprites],
      returnTile: { ...this.playerTile },
      visitedTiles: this.fog?.visitedTiles() ?? [],
      mapVariant: this.mapVariant,
      monsterTiles: this.monsterPositions(),
    });
  }

  // Presentation/Matching/Collection рисуются поверх мира, а сам мир стоит на
  // паузе — так состояние захода (позиция, туман, побеждённые) не теряется.
  // Оверлей сам возвращает управление через scene.resume('World').
  openOverlay(key, data = {}) {
    this.keyStep = null;
    this.pendingPath = [];
    this.gestures.reset();
    this.trackedMonster = null;
    this.touch.reset();
    this.viewportSuspended = true;
    restoreFixedViewport(this.game);
    this.scene.launch(key, data);
    this.scene.pause();
  }

  openDialogue(npc) {
    this.pendingPath = [];
    this.touch.reset();
    this.modalOpen = true;
    // Задание NPC дописывается последней репликой (выдать/напомнить/сдать с наградой).
    const quest = talkQuest(npc.id);
    if (quest.reward) addStars(quest.reward);
    const extra = npc.id === 'elder' ? talkDaily() : [];
    new DialogueBox(this, this.uiLayer, { ...npc, lines: [...npc.lines, ...quest.lines, ...extra] }, () => {
      // Тап, закрывший диалог, ещё обрабатывается сценой — снимаем «модальность» на
      // следующем кадре, иначе он же становится тапом по карте и Redbok идёт к другому NPC.
      this.time.delayedCall(0, () => {
        this.modalOpen = false;
      });
      this.updateProgress();
      this.refreshQuestMarkers();
      if (npc.shop) this.openOverlay('Shop');
      else if (npc.talk) this.openOverlay('Talk', { npc });
    });
  }

  unlockHint(required) {
    return `Для открытия нужны победы над боссами: ${getDefeatedBosses().size}/${required}`;
  }

  enterLocation(key, spawnAt) {
    if (!canVisit(key)) return;
    if (key === this.locationKey && !this.defeatedSprites.includes(bossKey(key))) {
      this.closeModal();
      return;
    }
    let defeatedSprites = [...this.defeatedSprites];
    if (defeatedSprites.includes(bossKey(key))) {
      const completed = new Set([bossKey(key), ...getLocation(key).words.map((entry) => entry.sprite)]);
      defeatedSprites = defeatedSprites.filter((sprite) => !completed.has(sprite));
    }
    this.scene.start('World', { biomeKey: key, playerTile: spawnAt, defeatedSprites });
  }

  // Полноэкранный список локаций для карты и завершения биома.
  openLocationPicker({ title, subtitle, keys, closable, page = 0 }) {
    this.modalOpen = true;
    this.locationPicker = { title, subtitle, keys, closable, page };
    this.touch.reset();
    this.pendingPath = [];
    this.trackedMonster = null;
    const w = this.scale.width;
    const h = this.scale.height;
    const add = (obj) => {
      this.modalObjects.push(obj);
      this.uiLayer.add(obj);
      return obj;
    };

    add(this.add.rectangle(0, 0, w, h, COLORS.night, 0.75).setOrigin(0, 0).setDepth(50).setInteractive());
    const pages = Math.ceil(keys.length / 8);
    const visibleKeys = keys.slice(page * 8, page * 8 + 8);
    const cols = visibleKeys.length > 4 ? 2 : 1;
    const rows = Math.ceil(visibleKeys.length / cols);
    const panelW = cols === 2 ? 620 : 380;
    const panelH = 120 + rows * 62 + (closable || pages > 1 ? 64 : 0);
    const panelY = (h - panelH) / 2;
    add(drawPanel(this.add.graphics().setDepth(51), (w - panelW) / 2, panelY, panelW, panelH));
    add(this.add.text(w / 2, panelY + 34, title, textStyle(26, COLORS.berryShade, { align: 'center' })).setOrigin(0.5).setDepth(52));
    const caption = add(this.add.text(w / 2, panelY + 70, subtitle, textStyle(18)).setOrigin(0.5).setDepth(52));

    const victories = getDefeatedBosses();
    visibleKeys.forEach((key, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const isCurrent = key === this.locationKey;
      const loc = getLocation(key);
      const available = canVisit(key);
      const replay = isCurrent && this.defeatedSprites.includes(bossKey(key));
      const badge = locationBadge(available, isCurrent && !replay, victories.has(key) || replay);
      const button = add(new Button(this, {
        x: w / 2 + (cols === 2 ? (col === 0 ? -150 : 150) : 0),
        y: panelY + 120 + row * 62,
        width: 280,
        height: 46,
        label: replay ? 'Пройти ещё раз' : loc.label,
        variant: !available || (isCurrent && !replay) ? 'muted' : loc.peaceful ? 'info' : 'primary',
        icon: badge && ((g, x, y) => badge(g, x-115, y)),
        onClick: () => {
          if (available) return this.enterLocation(key);
          const left = locationRequirement(key) - victories.size;
          caption.setText(left === 1 ? 'Победи ещё одного нового босса!' : `Нужно победить ещё ${left} новых боссов!`);
        },
      }).setDepth(52));
      if (badge) {
        button.label.x = 17;
        if (button.label.width > 220) button.label.setScale(220 / button.label.width);
      }
    });

    if (pages > 1) {
      const turn = (next) => {
        this.closeModal();
        this.openLocationPicker({ title, subtitle, keys, closable, page: (next + pages) % pages });
      };
      add(new Button(this, { x: w / 2 - 230, y: panelY + panelH - 42, width: 110, height: 42,
        label: '◀', onClick: () => turn(page - 1) }).setDepth(52));
      add(new Button(this, { x: w / 2 + 230, y: panelY + panelH - 42, width: 110, height: 42,
        label: '▶', onClick: () => turn(page + 1) }).setDepth(52));
      add(this.add.text(w / 2 + panelW / 2 - 24, panelY + 34, `${page + 1} / ${pages}`, textStyle(14)).setOrigin(1, 0.5).setDepth(52));
    }
    if (closable) {
      add(
        new Button(this, {
          x: w / 2,
          y: panelY + panelH - 42,
          width: 160,
          height: 42,
          label: 'Закрыть',
          variant: 'bad',
          onClick: () => this.closeModal(),
        }).setDepth(52)
      );
    }
  }

  closeModal() {
    this.modalObjects.forEach((o) => o.destroy());
    this.modalObjects = [];
    this.modalOpen = false;
    this.locationPicker = null;
  }

  showLocationComplete() {
    this.openLocationPicker({
      title: `«${this.location.label}» пройдена!`,
      subtitle: 'Все слова выучены. Куда дальше?',
      keys: [this.locationKey, ...BATTLE_KEYS.filter((k) => k !== this.locationKey && canVisit(k)), 'village'],
      closable: false,
    });
  }

  showToast(text) {
    const toast = this.add.text(this.scale.width / 2, 92, text, outlinedTextStyle(20, COLORS.sun)).setOrigin(0.5).setDepth(20);
    this.uiLayer.add(toast);
    this.tweens.add({ targets: toast, alpha: 0, delay: 1400, duration: 500, onComplete: () => toast.destroy() });
  }
}
