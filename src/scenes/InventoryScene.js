import Phaser from 'phaser';
import { forestRpgStatus, equipForestRpg } from '../data/forestRpg.js';
import { getKeys, getOwnedItems, getOwnedPets, getPet, getPlants, getPotions, getWeapon, hasTorch, setPet, setWeapon } from '../data/progress.js';
import { CROPS, cropSprite, RIPE_STAGE } from '../data/garden.js';
import { PETS, POTIONS, WEAPONS, weaponSprite } from '../data/items.js';
import { characterImage } from '../ui/characterArt.js';
import { compareForestWeapon, drawEffect, forestEffectSource } from '../ui/forestEquipment.js';
import { propAppearance } from '../ui/approvedBattleArt.js';
import { COLORS, fitSprite, outlinedTextStyle, textStyle } from '../ui/theme.js';
import { Button, drawPanel } from '../ui/widgets.js';
import { speak } from '../ui/speech.js';

const CELL = 124;
const GAP = 22;

// Рюкзак: оружие (надеть одно; трофеи Боссов тоже здесь), зелья, ключи, факел.
// Ещё не добытое — тёмный силуэт. Тап по предмету — слово вслух.
export class InventoryScene extends Phaser.Scene {
  constructor() {
    super('Inventory');
  }

  init(data) { this.tab = data.tab ?? 'gear'; }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;
    this.add.rectangle(0, 0, w, h, COLORS.night, 0.85).setOrigin(0, 0).setInteractive();
    drawPanel(this.add.graphics(), 12, 10, w - 24, 52, { radius: 16 });
    this.add.text(32, 36, 'Рюкзак', textStyle(26, COLORS.berryShade)).setOrigin(0, 0.5);
    new Button(this, { x: w - 92, y: 36, width: 140, height: 40, label: 'Закрыть', fontSize: 18, variant: 'bad', onClick: () => this.close() });
    this.message = this.add.text(w / 2, h - 39, 'Коснись оружия, чтобы сравнить его с надетым', outlinedTextStyle(19, COLORS.cream, { align: 'center' })).setOrigin(0.5);
    new Button(this, { x: 500, y: 36, width: 220, height: 40, label: this.tab === 'plants' ? 'Снаряжение' : 'Растения', fontSize: 18,
      onClick: () => this.scene.restart({ tab: this.tab === 'plants' ? 'gear' : 'plants' }) });
    new Button(this,{x:266,y:36,width:160,height:40,label:this.tab==='forestRpg'?'Сумка':'Навыки',fontSize:18,variant:'good',onClick:()=>this.scene.restart({tab:this.tab==='forestRpg'?'gear':'forestRpg'})});
    new Button(this, { x: 700, y: 36, width: 146, height: 40, label: this.tab === 'pets' ? 'Сумка' : 'Питомцы', fontSize: 18,
      onClick: () => this.scene.restart({ tab: this.tab === 'pets' ? 'gear' : 'pets' }) });
    if (this.tab === 'pets') return this.showPets();
    if (this.tab === 'forestRpg') return this.showForestRpg();
    if (this.tab === 'plants') return this.showPlants();

    this.add.text(36, 84, 'Оружие (надень одно)', outlinedTextStyle(21)).setOrigin(0, 0.5);
    const owned = getOwnedItems();
    const x0 = w / 2 - 1.5 * (CELL + GAP);
    this.weaponCards = WEAPONS.map((wp, i) => this.createWeapon(wp, x0 + (i % 4) * (CELL + GAP), 168 + Math.floor(i / 4) * 150, owned.has(wp.id)));

    this.add.text(36, 412, 'Сумка', outlinedTextStyle(21)).setOrigin(0, 0.5);
    const potions = getPotions();
    const bag = [
      ...POTIONS.map((p) => ({ ...p, count: potions[p.id] ?? 0 })),
      { sprite: 'item_key', word: 'key', ru: 'ключ', info: 'Открывает дверь', count: getKeys() },
      { sprite: 'item_torch', word: 'torch', ru: 'факел', info: 'Светит в пещере', count: hasTorch() ? 1 : 0 },
    ];
    const bx0 = w / 2 - 2 * (CELL + 8);
    bag.forEach((it, i) => this.createBagItem(it, bx0 + i * (CELL + 8), 490));
    this.refresh();
  }

  showPets() {
    const owned = getOwnedPets();
    this.message.setText('Новых друзей ищи у Пузыря в деревне');
    this.add.text(480, 122, 'Кто пойдёт с тобой?', outlinedTextStyle(32)).setOrigin(.5);
    PETS.forEach((pet, i) => {
      const x = 200 + i * 280;
      const active = owned.has(pet.id) && getPet() === pet.id;
      drawPanel(this.add.graphics(), x-126, 174, 252, 358, { radius: 24, fill: active ? 0xe7ffc5 : COLORS.cream });
      fitSprite(characterImage(this, x, 256, pet.sprite), 126);
      this.add.text(x, 336, pet.word.toUpperCase(), textStyle(26, COLORS.berryShade)).setOrigin(.5);
      this.add.text(x, 391, pet.info, textStyle(21, COLORS.ink, { align: 'center', wordWrap: { width: 222 } })).setOrigin(.5);
      this.add.zone(x, 300, 240, 240).setInteractive().on('pointerdown', () => speak(pet.word));
      new Button(this, { x, y: 477, width: 216, height: 78, fontSize: 22,
        label: !owned.has(pet.id) ? 'В лавке' : active ? 'Оставить' : 'Взять с собой',
        variant: active ? 'muted' : 'good', onClick: () => {
          if (!owned.has(pet.id)) return;
          setPet(active ? null : pet.id);
          if (!active) speak(pet.word);
          this.scene.restart({ tab: 'pets' });
        } }).setEnabled(owned.has(pet.id));
    });
  }

  showForestRpg() {
    const state = forestRpgStatus();
    this.message.setText('Только на Лесной поляне. Одинаковые бонусы действуют один раз.');
    this.add.text(480, 98, 'Выбери один навык  ·  Освоено слов ' + state.mastered + ' / 7', outlinedTextStyle(27)).setOrigin(.5);
    const make = (item, x, y, width) => {
      const source = forestEffectSource(item.effect, { excluding: item.id });
      const g = drawPanel(this.add.graphics(), x-width/2, y-97, width, 194,
        { radius: 20, fill: item.selected ? 0xdff6ba : COLORS.cream });
      drawEffect(g, item.effect, x-width/2+27, y-69, 16);
      this.add.text(x+16, y-69, item.name, textStyle(23)).setOrigin(.5);
      this.add.text(x, y-25, item.info, textStyle(19, COLORS.ink, { wordWrap: { width: width-22 }, align: 'center' })).setOrigin(.5);
      const status = !item.available ? item.requirement : source ? 'Уже даёт ' + source : item.selected ? 'Выбрано' : '';
      this.add.text(x, y+13, status, textStyle(17, COLORS.berryShade)).setOrigin(.5);
      new Button(this, { x, y:y+57, width:width-28, height:54, fontSize:20,
        label: !item.available ? 'Пока закрыто' : item.selected ? 'Снять' : 'Выбрать',
        variant: item.selected || !item.available ? 'muted' : 'good',
        onClick: () => {
          if (item.available && equipForestRpg(item.slot, item.selected ? null : item.id)) {
            this.scene.restart({ tab:'forestRpg' });
          }
        },
      }).setEnabled(item.available);
    };
    state.skills.forEach((item,i) => make(item, 180+i*300, 228, 278));
    this.add.text(480, 352, 'Жилет и талисман можно носить вместе', outlinedTextStyle(23)).setOrigin(.5);
    state.gear.forEach((item,i) => make(item, 287+i*386, 476, 360));
  }

  showPlants() {
    const plants = getPlants();
    this.message.setText('Дома коснись стола или книжной полки → «Поставить растение»');
    this.add.text(480, 98, 'Каждые три пройденных биома — новое растение для дома', outlinedTextStyle(21)).setOrigin(0.5);
    CROPS.forEach((crop, i) => {
      const surfaces = Object.entries(plants.placed).filter(([, id]) => id === crop.id).map(([surface]) => surface === 'table' ? 'стол' : 'полка');
      const x = 220 + i % 3 * 260, y = 240 + Math.floor(i / 3) * 200;
      drawPanel(this.add.graphics(), x - 100, y - 80, 200, 155, { radius: 18 });
      fitSprite(this.add.image(x, y - 20, cropSprite(crop.id, RIPE_STAGE)), 85).setAlpha(plants.bag[crop.id] || surfaces.length ? 1 : 0.3);
      this.add.text(x, y + 48, `${crop.word} ×${plants.bag[crop.id] ?? 0}`, textStyle(21)).setOrigin(0.5);
      if (surfaces.length) this.add.text(x, y + 67, `Дома: ${surfaces.join(', ')}`, textStyle(12)).setOrigin(0.5);
      this.add.zone(x, y, 200, 155).setInteractive({ useHandCursor: true }).on('pointerdown', () => speak(crop.word));
    });
  }

  createWeapon(wp, x, y, owned) {
    drawPanel(this.add.graphics(), x - CELL / 2, y - 62, CELL, 128, { radius: 16, fill: wp.trophy ? 0xf3e2b8 : COLORS.cream });
    const visual=propAppearance(this.textures,this.game.useModel,weaponSprite(wp.id),wp.word,wp.ru);
    const img = fitSprite(this.add.image(x, y - 22, visual.key), 66);
    if (!owned) img.setTintFill(COLORS.greyShade);
    else drawEffect(this.add.graphics(), wp.effect, x+43, y-44, 13);
    this.add.text(x, y + 22, owned ? visual.word.toUpperCase() : '?', textStyle(visual.word.length > 8 ? 14 : 17, COLORS.berryShade)).setOrigin(0.5);
    const preview = this.add.zone(x, y - 16, CELL, 88).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      if (!owned) return this.message.setText(wp.trophy ? 'Это трофей — победи Лесного Короля!' : 'Этого пока нет — загляни к Пузырю!');
      speak(visual.word);
      this.message.setText(`${visual.word.toUpperCase()}  ·  ${visual.ru}  ·  ${wp.info}\nВ лесу  ·  ${compareForestWeapon(wp.id)}`);
    });
    const button = owned
      ? new Button(this, {
          x,
          y: y + 46,
          width: CELL - 18,
          height: 30,
          fontSize: 15,
          onClick: () => {
            setWeapon(getWeapon() === wp.id ? null : wp.id);
            if (getWeapon()) speak(visual.word);
            this.message.setText(getWeapon() ? 'Теперь с тобой ' + visual.ru + '  ·  ' + wp.info : 'Оружие снято');
            this.refresh();
          },
        })
      : null;
    return { wp, button, preview };
  }

  createBagItem(it, x, y) {
    drawPanel(this.add.graphics(), x - CELL / 2, y - CELL / 2, CELL, CELL, { radius: 16 });
    const img = fitSprite(this.add.image(x, y - 12, it.sprite), 66);
    if (!it.count) img.setAlpha(0.35);
    this.add.text(x + CELL / 2 - 10, y - CELL / 2 + 8, `×${it.count}`, textStyle(18)).setOrigin(1, 0);
    this.add.text(x, y + 40, it.info, textStyle(13, COLORS.greyShade)).setOrigin(0.5);
    this.add.zone(x, y, CELL, CELL).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      speak(it.word);
      this.message.setText(`${it.word.toUpperCase()} — ${it.ru}: ${it.info}`);
    });
  }

  refresh() {
    const worn = getWeapon();
    this.weaponCards.forEach(({ wp, button }) => {
      button?.setLabel(worn === wp.id ? 'Снять' : 'Надеть').setVariant(worn === wp.id ? 'muted' : 'good');
    });
  }

  close() {
    this.scene.stop();
    this.scene.resume('World');
  }
}
