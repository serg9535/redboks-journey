import { createNumberTextures } from '../ui/numberTextures.js';
import { createShapeTextures } from '../ui/shapeTextures.js';
import { getAdventure } from '../data/progress.js';
import { ALL_LOCATION_KEYS } from '../data/locations.js';
import Phaser from 'phaser';
import { BIOMES } from '../data/vocab.js';
import { canVisit } from '../data/adventure.js';
import { loadBackground } from '../ui/locationArt.js';
import { ALL_NPCS } from '../data/npcs.js';
import { ALL_GARDEN_SPRITES } from '../data/garden.js';
import { ITEM_SPRITES } from '../data/items.js';
import { BOSSES } from '../data/bosses.js';
import { COLORS, textStyle } from '../ui/theme.js';
import { drawPanel } from '../ui/widgets.js';
import optimizedAssets from '../data/optimizedAssets.json';
import { CHARACTER_MODELS, GUARDIANS, isVocabularyModel, characterFrameSize, characterKey, characterFrameCount } from '../ui/characterArt.js';
import { PROP_MODELS, propKey, FOREST_ARENA } from '../ui/approvedBattleArt.js';

const bootModels = Object.entries(CHARACTER_MODELS)
  .filter(([sprite]) => !Object.hasOwn(GUARDIANS, sprite) && !isVocabularyModel(sprite))
  .map(([, name]) => name);

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    this.queuedImages = new Set();
    // BASE_URL — '/' локально и '/redboks-journey/' на GitHub Pages (см. vite.config.js)
    this.load.setBaseURL(import.meta.env?.BASE_URL ?? '/');

    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.setBackgroundColor(COLORS.night);
    this.add.text(w / 2, h / 2 - 50, "Redbok's Journey", textStyle(40, COLORS.sun)).setOrigin(0.5);
    drawPanel(this.add.graphics(), w / 2 - 200, h / 2, 400, 26, { radius: 13 });
    const bar = this.add.graphics();
    this.load.on('progress', (value) => {
      bar.clear().fillStyle(COLORS.berry, 1).fillRoundedRect(w / 2 - 196, h / 2 + 4, Math.max(18, 392 * value), 18, 9);
    });
    this.load.on('loaderror', (file) => console.error('LOAD ERROR', file.key, file.src));

    const saved = getAdventure();
    this.startingMap = saved && ALL_LOCATION_KEYS.includes(saved.biomeKey) ? saved : { biomeKey: 'forest' };
    loadBackground(this, canVisit(this.startingMap.biomeKey) ? this.startingMap.biomeKey : 'village');
    for (const biome of Object.values(BIOMES)) {
      for (const entry of biome.words) {
        if (!entry.quantity && !entry.shape) this.queueImage(entry.sprite);
      }
    }
    for (let i = 0; i <= 10; i++) {
      const key = `redbok_${String(i).padStart(2, '0')}`;
      this.queueImage(key);
    }
    this.queueImage('redbok_back_00');
    for (let i = 0; i < 4; i++) {
      const key = `redbok_back_walk_${String(i).padStart(2, '0')}`;
      this.queueImage(key);
    }
    for (const npc of ALL_NPCS) this.queueImage(npc.sprite);
    for (const name of bootModels) {
      this.load.spritesheet(characterKey(name), 'assets/characters-2.5d/' + name + '.webp', {
        frameWidth: characterFrameSize(name), frameHeight: characterFrameSize(name),
        endFrame: characterFrameCount(name) - 1,
      });
    }
    for (const name of Object.values(PROP_MODELS)) this.load.image(propKey(name),'assets/props-2.5d/'+name+'.webp');
    this.load.image(FOREST_ARENA,'assets/arena-2.5d/forest-v02.webp');
    for (const key of ALL_GARDEN_SPRITES) this.queueImage(key);
    for (const key of ITEM_SPRITES) this.queueImage(key);
    for (const { sprite } of Object.values(BOSSES)) {
      this.queueImage(sprite);
    }
  }

  queueImage(key, folder = 'sprites') {
    if (this.queuedImages.has(key)) return;
    this.queuedImages.add(key);
    this.load.image(key, optimizedAssets[`${folder}/${key}`] ?? `assets/${folder}/${key}.png`);
  }

  create() {
    for (const name of bootModels) {
      const key = characterKey(name);
      if (this.textures.exists(key)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    for (const key of [...Object.values(PROP_MODELS).map(propKey),FOREST_ARENA]) {
      if (this.textures.exists(key)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    const seeds = this.add.graphics();
    seeds.fillStyle(0x3b2548).fillEllipse(15, 20, 26, 12);
    seeds.fillStyle(0xefc782).fillEllipse(10, 16, 7, 4).fillEllipse(21, 18, 6, 4);
    seeds.generateTexture('garden_seed', 32, 32);
    seeds.destroy();
    createNumberTextures(this);
    createShapeTextures(this);
    this.scene.start('World', this.startingMap);
  }
}
