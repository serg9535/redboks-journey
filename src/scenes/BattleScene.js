import { forestBattleBonus } from '../data/forestRpg.js';
import { BIOME_BOSS_PLANS } from '../data/bosses.js';
import { activePlayMode } from '../data/adventure.js';
import { recordAnswer, getLearning } from '../data/progress.js';
import { reviewOrder } from '../data/learning.js';
import { loadBackground, backgroundReady } from '../ui/locationArt.js';
import Phaser from 'phaser';
import { BASE_WIDTH, BASE_HEIGHT, mountBattleViewport } from '../ui/worldViewport.js';
import { ALL_ENTRIES, BIOMES, randomChoices, randomEntries } from '../data/vocab.js';
import { bossKey, getLocation } from '../data/locations.js';
import { getShowTranslation } from '../data/settings.js';
import {
  addPotion,
  addStars,
  bumpDaily,
  getClears,
  getOwnedItems,
  getOwnedPets,
  getPet,
  getPotions,
  getWeapon,
  getWornHat,
  markBossDefeated,
  markItemOwned,
  markLearned,
  markMastery,
  submitRecord,
} from '../data/progress.js';
import { PETS, POTIONS, WEAPONS, weaponEffect, weaponSprite } from '../data/items.js';
import { BOSSES, BOSS_PHASES } from '../data/bosses.js';
import { drawHat } from '../ui/hats.js';
import { attachHero } from '../ui/heroActor.js';
import { paintCharacter, characterImage, setCharacterTexture } from '../ui/characterArt.js';
import { prepareGuardian, requestGuardian } from '../ui/guardianSheets.js';
import { arenaAppearance, prepareArena, requestArena, propTexture, propAppearance, paintProp } from '../ui/approvedBattleArt.js';
import { BATTLE_WEAPON_ART, projectileBurstScale, projectileSize } from '../ui/battleWeaponArt.js';
import { COLORS, fitSprite, hex, outlinedTextStyle, textStyle } from '../ui/theme.js';
import { Button, drawPanel, drawPips, drawSpeakerIcon } from '../ui/widgets.js';
import { canSpeak, speak } from '../ui/speech.js';

const MONSTER_HP = 3;
const ELITE_HP = 4;
const PLAYER_HP = 3;
const BOSS_PLAYER_HP = 4;
const TOWER_HEAL_EVERY = 10;
const BUBBLE = { x: 480, y: 200, r: 78 };
const PLAYER_POS = { x: 250, y: 290 };
const MONSTER_POS = { x: 700, y: 270 };
const HAND = { x: MONSTER_POS.x - 115, y: MONSTER_POS.y + 55 };
const CARD = 130;
const TIMER = { x: 450, y: 80, w: 320, h: 14 };
// Уровень сложности (tier) — по числу побед над Боссом биома (progress.clears):
// 1 — 3 слова без таймера; 2 — 4 слова + таймер; 3 — «на слух»: монстр «кричит»
// слово своего биома, выбрать картинку из трёх (+ таймер). Для Босса режима «на слух» нет.
const TIER_RULES = {
  1: { options: 3, timer: 0 },
  2: { options: 4, timer: 9000 },
  3: { options: 3, timer: 10000, ear: true },
};
const ARSENAL_TIMER = 12000; // у Босса с арсеналом таймер всегда — это полёт снаряда
const TIME_BONUS = 4000;
const STREAK_FOR_SUPER = 3;
const STREAK_FOR_SUPER_WEAPON = 2;
// Цвета для фазы Босса «какого цвета?» — слова из биома colors.
const PAINTS = { red: 0xe8553e, blue: 0x3b7ddd, green: 0x5cbf3a, yellow: 0xffd23c, purple: 0x8a4fd0, orange: 0xff8a2a };
const COLOR_ENTRIES = BIOMES.colors.words.filter((e) => e.word in PAINTS);
const TITLES = {
  word: 'Что на картинке? Выбери слово!',
  theme: 'Послушай и выбери!',
  count: 'Сколько огоньков?',
  ear: 'Монстр кричит слово — найди!',
  color: 'Какого цвета клякса?',
  odd: 'Что здесь лишнее?',
};

// Этап Production из брифа: слово не показывается заранее — ребёнок сам
// узнаёт монстра и выбирает слово. Кнопка 🔊 у варианта даёт его услышать
// (для тех, кто ещё не читает). Правильное слово раскрывается после ответа.
//
// Раунд — один «вопрос» (type): word (слово к картинке), ear (картинка к слову),
// color (цвет кляксы), odd (лишняя картинка: три из одного биома, одна чужая).
// План раундов (this.plan): обычный монстр — word/ear по tier; элитный (data.elite,
// при повторе биома) — смесь всех; Босс — BOSS_PHASES, каждая фаза снимает ему сердечко.
// Особый Босс (data/bosses.js) ещё и стреляет из арсенала: снаряд летит, пока идёт таймер.
// Башня (data.tower = этаж) — бесконечная череда монстров со всех биомов, рекорд этажа.
//
// Вызов для тех, кто всё прошёл: серия верных ответов (registry 'streak', живёт
// между боями) → суперудар на 2 урона, оружие и зелья (см. data/items.js).
export class BattleScene extends Phaser.Scene {
  constructor() {
    super('Battle');
  }

  init(data) {
    this.locationKey = data.biomeKey;
    this.wordEntry = data.wordEntry;
    this.defeatedSprites = data.defeatedSprites ?? [];
    this.returnTile = data.returnTile;
    this.visitedTiles = data.visitedTiles;
    this.mapVariant = data.mapVariant;
    this.monsterTiles = data.monsterTiles;
    this.boss = data.boss ?? false;
    this.elite = data.elite ?? false;
    this.tower = data.tower ?? 0;
    this.bossEntries = data.bossEntries ?? [];
    this.special = this.boss ? BOSSES[this.locationKey] : null;
    this.arsenal = this.special?.weapons;
    // Phaser reuses this scene. Discard display references from the previous fight.
    this.weaponImg = this.bossWeapon = this.projectile = this.weaponLabel = this.arm = null;
    this.bossCrown = this.summon = null;
    this.summonSource = this.bossWeaponSource = this.projectileSource = null;
    this.propIcons = [];
    this.petIcons = [];
    this.round = 0;
    this.wordIndex = 0;
    this.locked = false;
    this.finished = false;

    this.tier = this.tower ? Math.min(3, 1 + Math.floor((this.tower - 1) / 3)) : Math.min(3, 1 + getClears(this.locationKey));
    this.playMode = activePlayMode();
    const rules = this.playMode === 'challenge' ? TIER_RULES[this.tier] : { options: 3, timer: 0, ear: this.playMode === 'listen' };
    this.mistakes = 0;
    if (this.boss) this.plan = [...(BIOME_BOSS_PLANS[this.locationKey] ?? BOSS_PHASES)];
    else if (this.elite || this.tower >= 4) this.plan = ['word', 'ear', 'odd', 'color'].slice(0, ELITE_HP);
    else this.plan = Array(MONSTER_HP).fill(rules.ear ? 'ear' : 'word');
    if (this.playMode === 'listen') this.plan = this.plan.map(type => type === 'word' ? 'ear' : type);
    this.optionCount = rules.options;
    this.monsterMaxHP = this.plan.length;
    this.weapon = getWeapon();
    this.effect = weaponEffect(this.weapon);
    this.forestBonus=forestBattleBonus(this.locationKey,!!this.tower);
    this.playerMaxHP = (this.boss ? BOSS_PLAYER_HP : PLAYER_HP) + (this.effect === 'heart' || this.forestBonus.heart ? 1 : 0);
    this.monsterHP = this.monsterMaxHP;
    // Новый забег начинается с полным здоровьем; между этажами переносим остаток.
    this.playerHP = this.tower > 1 && Number.isFinite(data.towerHP)
      ? Phaser.Math.Clamp(data.towerHP, 0, this.playerMaxHP)
      : this.playerMaxHP;
    const baseTimer = this.playMode !== 'challenge' ? 0 : this.arsenal ? Math.max(ARSENAL_TIMER, rules.timer) : rules.timer;
    this.timerMax = baseTimer ? baseTimer + (this.effect === 'time' || this.forestBonus.time ? TIME_BONUS : 0) : 0;
    this.timerLeft = 0;
    this.timerFrozen = false;
    this.petHelper = PETS.find(pet => pet.id === getPet() && getOwnedPets().has(pet.id));
    this.shieldReady = this.effect === 'shield' || this.petHelper?.effect === 'shield' || this.forestBonus.shield;
    this.removeReady = this.effect === 'remove' || this.petHelper?.effect === 'remove' || this.forestBonus.remove;
  }

  preload() {
    prepareGuardian(this, this.special?.sprite);
    loadBackground(this, this.locationKey);
    prepareArena(this);
  }

  create() {
    const w = BASE_WIDTH;
    const h = BASE_HEIGHT;
    const location = getLocation(this.locationKey);
    this.waitingForArt = !backgroundReady(this, location);
    if (this.waitingForArt) return;
    // «На слух»: монстр «кричит» разные слова своего биома, первое — своё собственное.
    const others = reviewOrder(location.words.filter((e) => e.word !== this.wordEntry.word), getLearning());
    this.earTargets = [this.wordEntry, ...others];

    this.battleBaseBackground = location.background;
    this.battleBackground = this.add.image(w / 2, h / 2, location.background);
    this.battleDim = this.add.rectangle(0, 0, w, h, COLORS.night, 0.3).setOrigin(0, 0);
    this.refreshBattleArena(true);
    mountBattleViewport(this);

    this.add.ellipse(PLAYER_POS.x, PLAYER_POS.y + 95, 170, 40, 0x000000, 0.3);
    this.add.ellipse(MONSTER_POS.x, MONSTER_POS.y + 115, 220, 50, 0x000000, 0.3);
    this.player = fitSprite(this.add.image(PLAYER_POS.x, PLAYER_POS.y, 'redbok_00'), 200);
    this.playerHat = null;
    attachHero(this,{size:200});
    if (this.petHelper) {
      this.petIcons.push(fitSprite(characterImage(this, PLAYER_POS.x - 55, PLAYER_POS.y + 100, this.petHelper.sprite), 55));
      this.add.text(PLAYER_POS.x, PLAYER_POS.y + 178, this.petHelper.info, outlinedTextStyle(15)).setOrigin(0.5);
    }
    if (this.weapon) {
      const key=propTexture(this.textures,this.game.useModel,weaponSprite(this.weapon));
      this.weaponImg = fitSprite(this.add.image(PLAYER_POS.x + 80, PLAYER_POS.y + 48, key), BATTLE_WEAPON_ART.playerHeld).setAngle(15);
    }
    const monsterSprite = this.special && this.textures.exists(this.special.sprite) ? this.special.sprite : this.wordEntry.sprite;
    const monsterSize = this.boss ? (this.special?.battleSize ?? 290) : 250;
    this.monsterSprite = monsterSprite;
    this.monster = fitSprite(this.add.image(MONSTER_POS.x, MONSTER_POS.y, monsterSprite), monsterSize);
    if (this.special) requestGuardian(this, monsterSprite);
    paintCharacter(this, this.monster, monsterSprite);
    if (this.elite || this.tower) this.monster.preFX?.addGlow(COLORS.sun, 4, 0, false, 0.1, 12);
    const wornHat = getWornHat();
    if (wornHat) this.playerHat = drawHat(this.add.graphics(), wornHat, 96);
    if (this.boss) {
      // Корона отмечает Босса, который использует спрайт обычного монстра.
      if (monsterSprite !== this.special?.sprite) this.bossCrown = drawHat(this.add.graphics(), 'crown', 120);
      this.bubble = this.add.graphics();
      this.bubble.fillStyle(COLORS.ink, 1).fillCircle(BUBBLE.x, BUBBLE.y, BUBBLE.r + 4);
      this.bubble.fillStyle(COLORS.cream, 0.95).fillCircle(BUBBLE.x, BUBBLE.y, BUBBLE.r);
      this.bubble.fillStyle(COLORS.cream, 0.95).fillCircle(BUBBLE.x + 110, BUBBLE.y + 40, 14).fillCircle(BUBBLE.x + 145, BUBBLE.y + 62, 9);
      // Only a word round assigns a visible summon and needs its model.
      this.summon = this.add.image(BUBBLE.x, BUBBLE.y, this.bossEntries[0].sprite);
      this.paint = this.add.graphics();
      this.bubbleMark = this.add.text(BUBBLE.x, BUBBLE.y, '?', outlinedTextStyle(72, COLORS.berry)).setOrigin(0.5).setVisible(false);
    }
    // Untimed modes never draw an arsenal round; don't show the raw placeholder.
    if (this.arsenal && this.timerMax) {
      this.bossWeapon = fitSprite(this.add.image(HAND.x, HAND.y, 'item_sword'), BATTLE_WEAPON_ART.bossHeld).setDepth(5).setVisible(false);
      this.projectile = fitSprite(this.add.image(HAND.x, HAND.y, 'item_sword'), projectileSize(false)).setDepth(6).setVisible(false);
      this.weaponLabel = this.add.text(MONSTER_POS.x, MONSTER_POS.y - 165, '', outlinedTextStyle(26, COLORS.sun)).setOrigin(0.5).setDepth(7).setAlpha(0);
    }
    this.tweens.add({ targets: this.monster, y: MONSTER_POS.y - 8, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.hp = this.add.graphics();
    this.drawHp();

    drawPanel(this.add.graphics(), w / 2 - 260, 14, 520, 50, { radius: 16 });
    this.titleText = this.add.text(w / 2 - 40, 39, '', textStyle(24)).setOrigin(0.5);
    const badge = this.tower ? `Этаж ${this.tower}` : '★'.repeat(this.tier);
    this.add.text(w / 2 + 245, 39, badge, textStyle(22, COLORS.sunShade)).setOrigin(1, 0.5);

    this.timerGfx = this.add.graphics();

    const revealX = this.boss ? BUBBLE.x : MONSTER_POS.x;
    const revealY = this.boss ? BUBBLE.y + BUBBLE.r + 34 : 418;
    this.revealWord = this.add.text(revealX, revealY, '', outlinedTextStyle(44, COLORS.sun)).setOrigin(0.5).setAlpha(0).setDepth(8);
    this.revealRu = this.add.text(revealX, revealY + 38, '', outlinedTextStyle(20)).setOrigin(0.5).setAlpha(0).setDepth(8);

    this.streakText = this.add.text(PLAYER_POS.x, PLAYER_POS.y - 130, '', outlinedTextStyle(24, COLORS.sun)).setOrigin(0.5);
    this.refreshStreak();

    // Оба набора вариантов создаются сразу, раунд показывает нужный: слова или картинки.
    const wordW = canSpeak ? 150 : 210;
    this.wordChoices = Array.from({ length: 4 }, () => this.createChoice(wordW));
    this.cardChoices = Array.from({ length: 4 }, () => this.createCard());
    this.speakerBtn = new Button(this, {
      x: w / 2,
      y: 170,
      width: 110,
      height: 60,
      variant: 'info',
      icon: (g, cx, cy, color) => drawSpeakerIcon(g, cx, cy, color, 28),
      onClick: () => speak(this.question.prompt ?? (this.question.type === 'count' ? 'How many?' : this.question.entry.word)),
    });

    this.createPotionBar();

    this.banner = this.add.text(w / 2, h / 2 - 20, '', outlinedTextStyle(56, COLORS.sun)).setOrigin(0.5).setDepth(20).setAlpha(0);

    this.newRound();
  }

  createChoice(wordW) {
    const choice = { key: '' };
    choice.button = new Button(this, {
      x: 0,
      y: BASE_HEIGHT - 64,
      width: wordW,
      height: 60,
      fontSize: 22,
      variant: 'secondary',
      onClick: () => this.handleChoice(choice),
    });
    if (canSpeak) {
      choice.speaker = new Button(this, {
        x: 0,
        y: BASE_HEIGHT - 64,
        width: 50,
        height: 60,
        variant: 'info',
        icon: (g, cx, cy, color) => drawSpeakerIcon(g, cx, cy, color),
        onClick: () => speak(choice.key),
      });
    }
    choice.place = (x) => {
      choice.button.setX(canSpeak ? x - 30 : x);
      choice.speaker?.setX(x + wordW / 2 + 6);
    };
    choice.show = (visible) => {
      choice.button.setVisible(visible);
      choice.speaker?.setVisible(visible);
    };
    choice.set = (key) => {
      choice.key = key;
      choice.button.setLabel(key).setVariant('secondary').setEnabled(true);
      choice.speaker?.setEnabled(true);
    };
    choice.mark = (variant) => choice.button.setVariant(variant);
    choice.disable = () => {
      choice.button.setEnabled(false);
      choice.speaker?.setEnabled(false);
    };
    choice.isEnabled = () => choice.button.enabled;
    return choice;
  }

  // Карточка-картинка (режимы «на слух» и «что лишнее»): контейнер, двигается целиком.
  createCard() {
    const box = this.add.container(0, BASE_HEIGHT - CARD / 2 - 24);
    const g = this.add.graphics();
    const img = this.add.image(0, 0, 'redbok_00');
    const zone = this.add.zone(0, 0, CARD, CARD).setInteractive({ useHandCursor: true });
    box.add([g, img, zone]);
    const choice = { key: '', enabled: true };
    const draw = (fill) => {
      g.clear();
      drawPanel(g, -CARD / 2, -CARD / 2, CARD, CARD, { fill, radius: 18 });
    };
    zone.on('pointerdown', () => {
      if (!choice.enabled || !box.visible) return;
      if (this.question?.type === 'odd' && !this.locked) speak(choice.key);
      this.handleChoice(choice);
    });
    choice.place = (x) => box.setX(x);
    choice.show = (visible) => box.setVisible(visible);
    choice.setEntry = (entry) => {
      choice.key = entry.word;
      choice.source=entry.sprite;
      setCharacterTexture(this,img,entry.sprite);
      fitSprite(img, CARD - 30);
      choice.enabled = true;
      g.setAlpha(1);
      img.setAlpha(1);
      draw(COLORS.creamShade);
    };
    choice.refreshArt=()=>{ if (choice.source) paintCharacter(this,img,choice.source); };
    choice.mark = (variant) => draw(variant === 'good' ? COLORS.leaf : COLORS.berry);
    choice.disable = () => {
      choice.enabled = false;
      g.setAlpha(0.4);
      img.setAlpha(0.4);
    };
    choice.isEnabled = () => choice.enabled;
    return choice;
  }

  // Зелья (если есть) и оружие-«убиратель» — колонкой слева. Кнопка = картинка + количество.
  createPotionBar() {
    let y = 150;
    const potions = getPotions();
    POTIONS.filter((p) => (potions[p.id] ?? 0) > 0).forEach((p) => {
      const btn = this.createIconButton(56, y, p.sprite, () => this.usePotion(p, btn));
      btn.count = potions[p.id];
      btn.countText.setText(`×${btn.count}`);
      y += 84;
    });
    if (this.removeReady) {
      this.removeButton = this.createIconButton(56, y, this.effect === 'remove' ? weaponSprite(this.weapon) : this.petHelper?.effect === 'remove' ? this.petHelper.sprite : 'item_torch', () => {
        if (!this.removeReady || this.locked) return;
        if (this.removeWrongOption()) {
          this.removeReady = false;
          this.removeButton.setEnabled(false);
        }
      });
    }
  }

  createIconButton(x, y, sprite, onClick) {
    const btn = new Button(this, { x, y, width: 76, height: 70, variant: 'secondary', onClick });
    const icon=fitSprite(this.add.image(0,-2,propTexture(this.textures,this.game.useModel,sprite)),54);
    btn.add(icon);
    if (sprite === this.petHelper?.sprite) this.petIcons.push(icon);
    else this.propIcons.push({image:icon,sprite});
    btn.countText = this.add.text(30, 24, '', outlinedTextStyle(16)).setOrigin(1, 1);
    btn.add(btn.countText);
    return btn;
  }

  usePotion(potion, btn) {
    if (this.locked || btn.count <= 0) return;
    if (potion.id === 'red') {
      if (this.playerHP >= this.playerMaxHP) return this.flash('Сердечки полные!');
      this.playerHP += 1;
      this.drawHp();
    } else if (potion.id === 'blue') {
      if (!this.removeWrongOption()) return;
    } else if (potion.id === 'green') {
      if (!this.timerMax || this.timerFrozen) return this.flash(this.timerMax ? 'Время уже стоит' : 'Тут нет таймера');
      this.timerFrozen = true;
      this.drawTimer();
    }
    speak(potion.word);
    addPotion(potion.id, -1);
    btn.count -= 1;
    btn.countText.setText(`×${btn.count}`);
    if (btn.count <= 0) btn.setEnabled(false);
  }

  // Убрать один неверный вариант (синее зелье, «убирающее» оружие). false — убирать нечего.
  removeWrongOption() {
    const wrong = this.activeChoices.filter((c) => c.key !== this.question.entry.word && c.isEnabled());
    if (wrong.length <= 1) return false;
    Phaser.Utils.Array.GetRandom(wrong).disable();
    return true;
  }

  drawHp() {
    this.hp.clear();
    drawPips(this.hp, PLAYER_POS.x, PLAYER_POS.y + 135, this.playerHP, this.playerMaxHP, COLORS.berry);
    // У Босса над головой корона — его сердечки под ним, а не сверху.
    drawPips(this.hp, MONSTER_POS.x, this.boss ? MONSTER_POS.y + 150 : 92, this.monsterHP, this.monsterMaxHP, COLORS.sun);
  }

  get streak() {
    return this.registry.get('streak') ?? 0;
  }

  set streak(n) {
    this.registry.set('streak', n);
    this.refreshStreak();
  }

  get superAt() {
    return this.effect === 'super' || this.forestBonus.super ? STREAK_FOR_SUPER_WEAPON : STREAK_FOR_SUPER;
  }

  refreshStreak() {
    const n = this.streak;
    this.streakText?.setText(n >= 2 ? `Серия ×${n}` : '').setColor(hex(n + 1 >= this.superAt ? COLORS.berry : COLORS.sun));
  }

  drawTimer() {
    const g = this.timerGfx.clear();
    if (!this.timerMax) return;
    const { x, y, w, h } = TIMER;
    const k = Phaser.Math.Clamp(this.timerLeft / this.timerMax, 0, 1);
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(x - w / 2 - 3, y - 3, w + 6, h + 6, 9);
    g.fillStyle(COLORS.grey, 1).fillRoundedRect(x - w / 2, y, w, h, 7);
    const color = this.timerFrozen ? COLORS.leaf : k > 0.35 ? COLORS.sun : COLORS.berry;
    if (k > 0) g.fillStyle(color, 1).fillRoundedRect(x - w / 2, y, Math.max(h, w * k), h, 7);
  }

  refreshBattleArena(force=false) {
    requestArena(this);
    const bg=this.battleBackground;
    const appearance=arenaAppearance(this.textures,this.game.useModel,this.locationKey,this.battleBaseBackground);
    if (force || bg.texture.key!==appearance.key) {
      if (appearance.key === this.optionalArena) {
        this.textures.get(appearance.key).setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
      bg.setTexture(appearance.key);
      bg.setScale(Math.max(this.scale.width/bg.width,this.scale.height/bg.height));
      this.battleDim.setFillStyle(COLORS.night,appearance.dim);
    }
  }

  update(time, delta) {
    if (this.waitingForArt) return;
    this.refreshBattleArena();
    for (const icon of this.petIcons) paintCharacter(this, icon, this.petHelper.sprite);
    if (!this.finished) {
      if (this.special) requestGuardian(this, this.monsterSprite);
      paintCharacter(this, this.monster, this.monsterSprite);
      if (this.weaponImg) paintProp(this,this.weaponImg,weaponSprite(this.weapon));
      if (this.bossWeapon) paintProp(this,this.bossWeapon,this.bossWeaponSource);
      // Do not change the texture during a numeric-scale burst tween.
      if (this.projectile?.visible && !this.locked) paintProp(this,this.projectile,this.projectileSource);
      if (this.weaponLabel && this.arm) {
        const name=propAppearance(this.textures,this.game.useModel,this.bossWeaponSource,this.arm.word).word.toUpperCase();
        if (this.weaponLabel.text!==name) this.weaponLabel.setText(name);
      }
      if (this.summon?.visible && !this.tweens.isTweening(this.summon)) paintCharacter(this,this.summon,this.summonSource);
      this.cardChoices?.forEach(c=>c.refreshArt?.());
      this.propIcons.forEach(({image,sprite})=>paintProp(this,image,sprite));
    }
    if (this.bossCrown) {
      this.bossCrown.setPosition(this.monster.x, this.monster.y - this.monster.displayHeight * 0.42).setAlpha(this.monster.alpha);
    }
    if (this.timerMax && !this.locked && !this.timerFrozen) {
      this.timerLeft -= delta;
      this.drawTimer();
      if (this.timerLeft <= 0) this.onTimeout();
    }
    if (this.projectile?.visible && !this.locked) this.moveProjectile(time);
  }

  // Снаряд Босса летит от его руки к Redbok'у ровно за время таймера.
  moveProjectile(time) {
    const k = 1 - Phaser.Math.Clamp(this.timerLeft / this.timerMax, 0, 1);
    const target = { x: PLAYER_POS.x + 60, y: PLAYER_POS.y + 40 };
    const x = Phaser.Math.Linear(HAND.x, target.x, k);
    let y = Phaser.Math.Linear(HAND.y, target.y, k) - Math.sin(k * Math.PI) * BATTLE_WEAPON_ART.arcHeight;
    if (this.arm.wobble) y += Math.sin(time / 120) * BATTLE_WEAPON_ART.wobble;
    this.projectile.setPosition(x, y);
    if (this.arm.spin) this.projectile.angle += 6;
  }

  // ——— Раунды ———

  get questionType() {
    return this.plan[Math.min(this.round, this.plan.length - 1)];
  }

  makeQuestion(type) {
    if (type === 'count') {
      const entry = Phaser.Utils.Array.GetRandom(BIOMES.numbers.words);
      const others = Phaser.Utils.Array.Shuffle(BIOMES.numbers.words.filter(e => e !== entry)).slice(0, this.optionCount - 1);
      return { type, entry, keys: Phaser.Utils.Array.Shuffle([entry, ...others].map(e => e.word)) };
    }
    if (type === 'theme') {
      const pool = BIOMES[this.locationKey].words;
      const entry = this.earTargets[this.round % this.earTargets.length];
      const others = Phaser.Utils.Array.Shuffle(pool.filter(e => e.word !== entry.word)).slice(0, this.optionCount - 1);
      const prefix = { transport: 'Find', toys: 'Find the', clothes: 'Find the', family: 'Find', feelings: 'Who is', body: 'Show me your', actions: '' }[this.locationKey] ?? '';
      return { type, entry, prompt: `${prefix} ${entry.word}`.trim(), entries: Phaser.Utils.Array.Shuffle([entry, ...others]) };
    }
    if (type === 'word') {
      const entry = this.boss ? this.bossEntries[this.wordIndex % this.bossEntries.length] : this.wordEntry;
      return { type, entry, keys: randomChoices(entry.word, this.optionCount) };
    }
    if (type === 'ear') {
      const entry = this.earTargets[this.round % this.earTargets.length];
      return { type, entry, entries: randomEntries(entry, 3) };
    }
    if (type === 'color') {
      const entry = Phaser.Utils.Array.GetRandom(COLOR_ENTRIES);
      const others = Phaser.Utils.Array.Shuffle(COLOR_ENTRIES.filter((c) => c !== entry)).slice(0, this.optionCount - 1);
      return { type, entry, paint: PAINTS[entry.word], keys: Phaser.Utils.Array.Shuffle([entry, ...others].map((c) => c.word)) };
    }
    // odd: три картинки одного биома и одна чужая
    const home = this.boss || !this.tower ? this.locationKey : Phaser.Utils.Array.GetRandom(Object.keys(BIOMES));
    const own = Phaser.Utils.Array.Shuffle(BIOMES[home].words.filter((e, i, arr) => arr.findIndex((x) => x.word === e.word) === i)).slice(0, 3);
    const homeWords = new Set(BIOMES[home].words.map((e) => e.word));
    const entry = Phaser.Utils.Array.GetRandom(ALL_ENTRIES.filter((e) => !homeWords.has(e.word)));
    return { type: 'odd', entry, entries: Phaser.Utils.Array.Shuffle([...own, entry]) };
  }

  newRound(retry = false) {
    const w = BASE_WIDTH;
    const q = (this.question = retry && this.question ? this.question : this.makeQuestion(this.questionType));
    if (q.keys?.length > this.optionCount) q.keys = Phaser.Utils.Array.Shuffle([q.entry.word, ...q.keys.filter(key => key !== q.entry.word).slice(0, this.optionCount - 1)]);
    if (['ear', 'theme'].includes(q.type) && q.entries.length > this.optionCount && this.optionCount < 3) q.entries = Phaser.Utils.Array.Shuffle([q.entry, ...q.entries.filter(entry => entry.word !== q.entry.word).slice(0, this.optionCount - 1)]);
    this.titleText.setText(TITLES[q.type]);
    const cards = q.type === 'ear' || q.type === 'odd' || q.type === 'theme';
    this.speakerBtn.setVisible(q.type === 'ear' || q.type === 'theme' || q.type === 'count');
    this.speakerBtn.setY(q.type === 'count' ? 410 : 170);

    const n = cards ? q.entries.length : q.keys.length;
    const step = cards ? CARD + 30 : n === 4 ? 232 : 306;
    this.activeChoices = cards ? this.cardChoices.slice(0, n) : this.wordChoices.slice(0, n);
    this.wordChoices.forEach((c) => c.show(false));
    this.cardChoices.forEach((c) => c.show(false));
    this.activeChoices.forEach((c, i) => {
      c.place(w / 2 + (i - (n - 1) / 2) * step);
      c.show(true);
      if (cards) c.setEntry(q.entries[i]);
      else c.set(q.keys[i]);
    });

    if (this.boss) {
      this.summon.setVisible(q.type === 'word');
      this.bubbleMark.setVisible(q.type === 'odd');
      this.paint.clear();
      if (q.type === 'word') {
        this.summonSource=q.entry.sprite;
        setCharacterTexture(this,this.summon,q.entry.sprite);
        fitSprite(this.summon, 120);
        const scale = this.summon.scale;
        this.summon.setScale(0);
        this.tweens.add({ targets: this.summon, scale, duration: 300, ease: 'Back.easeOut' });
      } else if (q.type === 'count') {
        for (let i = 0; i < q.entry.quantity; i++) {
          this.paint.fillStyle(COLORS.sun).fillCircle(BUBBLE.x - 48 + (i % 5) * 24, BUBBLE.y - 15 + Math.floor(i / 5) * 30, 9);
        }
        speak('How many?');
      } else if (q.type === 'color') {
        this.drawPaint(q.paint);
        speak('What colour?');
      }
    }
    if (q.type === 'ear' || q.type === 'theme') this.time.delayedCall(250, () => speak(q.prompt ?? q.entry.word));
    if (this.arsenal && this.timerMax) this.drawWeapon();

    this.tweens.add({ targets: [this.revealWord, this.revealRu], alpha: 0, duration: 200 });
    this.timerLeft = this.timerMax;
    this.timerFrozen = false;
    this.drawTimer();
    this.locked = false;
  }

  // Клякса краски в пузыре Босса: круг + капли, с тёмной обводкой.
  drawPaint(color) {
    const g = this.paint;
    const blobs = [
      [0, 0, 44],
      [-34, -24, 18],
      [36, 20, 20],
      [28, -34, 12],
      [-30, 34, 13],
    ];
    blobs.forEach(([dx, dy, r]) => g.fillStyle(COLORS.ink, 1).fillCircle(BUBBLE.x + dx, BUBBLE.y + dy, r + 4));
    blobs.forEach(([dx, dy, r]) => g.fillStyle(color, 1).fillCircle(BUBBLE.x + dx, BUBBLE.y + dy, r));
    g.fillStyle(0xffffff, 0.4).fillCircle(BUBBLE.x - 14, BUBBLE.y - 14, 10);
  }

  // Босс с арсеналом достаёт следующее оружие и заряжает снаряд.
  drawWeapon() {
    this.arm = this.arsenal[this.round % this.arsenal.length];
    const icon = `item_${this.arm.id}`;
    this.bossWeaponSource=this.textures.exists(icon) ? icon : 'item_sword';
    this.bossWeapon.setTexture(propTexture(this.textures,this.game.useModel,this.bossWeaponSource));
    fitSprite(this.bossWeapon, BATTLE_WEAPON_ART.bossHeld).setFlipX(true).setAlpha(1).setVisible(true);
    this.tweens.add({ targets: this.bossWeapon, angle: { from: -25, to: 0 }, duration: 300, ease: 'Back.easeOut' });
    const fx = this.textures.exists(this.arm.fx) ? this.arm.fx : 'item_sword';
    this.projectileSource=fx;
    this.projectile.setTexture(propTexture(this.textures,this.game.useModel,fx)).setVisible(true).setAlpha(1).setAngle(0).setPosition(HAND.x, HAND.y);
    fitSprite(this.projectile, projectileSize(this.arm.big)).setFlipX(true);
    this.weaponLabel.setText(propAppearance(this.textures,this.game.useModel,this.bossWeaponSource,this.arm.word).word.toUpperCase()).setAlpha(1);
    this.tweens.add({ targets: this.weaponLabel, alpha: 0, delay: 1400, duration: 400 });
  }

  // Ответ успел раньше снаряда — он рассыпается в воздухе.
  breakProjectile() {
    if (!this.projectile?.visible) return;
    this.tweens.add({ targets: this.projectile, scale: projectileBurstScale(this.projectile), alpha: 0, duration: 250, onComplete: () => this.projectile.setVisible(false) });
    this.flash('Отбил!', COLORS.leaf);
  }

  hitWithProjectile() {
    if (!this.projectile?.visible) return;
    this.tweens.add({
      targets: this.projectile,
      x: PLAYER_POS.x,
      y: PLAYER_POS.y + 40,
      duration: 180,
      onComplete: () => this.projectile.setVisible(false).setAlpha(0),
    });
    if (this.arm.big) this.cameras.main.shake(300, 0.02);
  }

  handleChoice(choice) {
    if (this.locked) return;
    this.locked = true;
    if (choice.key === this.question.entry.word) this.onCorrect(choice);
    else this.onWrong(choice);
  }

  // Показ правильного слова (+ перевод, если включён) и его произношение —
  // и после верного, и после неверного ответа: ребёнок всегда видит и слышит ответ.
  reveal() {
    const { entry } = this.question;
    this.revealWord.setText(entry.word.toUpperCase());
    this.revealRu.setText(getShowTranslation() ? entry.ru ?? '' : '');
    this.tweens.add({ targets: [this.revealWord, this.revealRu], alpha: 1, duration: 200 });
    speak(entry.word);
  }

  onCorrect(choice) {
    recordAnswer(this.question.entry.word, true);
    choice.mark('good');
    this.breakProjectile();
    if (this.question.type !== 'color') markMastery(this.question.entry.sprite);
    this.streak += 1;
    const superHit = this.streak >= this.superAt;
    const damage = superHit && !this.boss ? 2 : 1;
    this.monsterHP = Math.max(0, this.monsterHP - damage);
    this.drawHp();
    this.reveal();
    if (superHit) {
      this.flash(this.boss ? 'Серия!' : 'СУПЕРУДАР!', COLORS.berry);
      this.cameras.main.shake(200, 0.01);
    }

    this.tweens.add({ targets: this.player, x: PLAYER_POS.x + 90, duration: 130, yoyo: true, ease: 'Quad.easeOut' });
    if (this.weaponImg) this.tweens.add({ targets: this.weaponImg, angle: 75, duration: 130, yoyo: true });
    this.time.delayedCall(130, () => {
      this.monster.setTintFill(0xffffff);
      this.time.delayedCall(90, () => this.monster.clearTint());
    });

    if (this.monsterHP <= 0) {
      this.setPlayerFrame('redbok_10');
      this.bossWeapon?.setAlpha(0);
      this.tweens.add({ targets: this.monster, alpha: 0, scale: this.monster.scale * 0.6, delay: 500, duration: 500 });
      this.reward = this.boss ? 5 + 2 * (this.tier - 1) : this.tier + (this.elite || this.tower ? 2 : 0);
      this.trophy = this.boss ? this.pickTrophy() : null;
      const trophyWord=this.trophy && propAppearance(this.textures,this.game.useModel,weaponSprite(this.trophy.id),this.trophy.word,this.trophy.ru).word;
      const text = this.trophy
        ? `Трофей: ${trophyWord.toUpperCase()}!`
        : this.boss
        ? `Босс побеждён! +${this.reward} ★`
        : `Победа! +${this.reward} ★`;
      if (this.trophy) speak(trophyWord);
      this.showBanner(text, COLORS.leaf, () => this.finish(true));
    } else {
      this.time.delayedCall(1300, () => {
        if (this.questionType === 'word') this.wordIndex += 1;
        this.round += 1;
        this.newRound();
      });
    }
  }

  // Особый Босс отдаёт оружие из арсенала, которого у Redbok'а ещё нет.
  pickTrophy() {
    const owned = getOwnedItems();
    const left = WEAPONS.filter((wp) => wp.trophy === this.locationKey && !owned.has(wp.id));
    return left.length ? Phaser.Utils.Array.GetRandom(left) : null;
  }

  onTimeout() {
    this.locked = true;
    this.flash(this.arsenal ? 'Попал!' : 'Монстр успел первым!', COLORS.berry);
    this.onWrong(null);
  }

  onWrong(choice) {
    this.locked = true;
    recordAnswer(this.question.entry.word, false);
    this.mistakes += 1;
    if (this.playMode !== 'challenge' && this.mistakes >= 2) this.optionCount = 2;
    choice?.mark('bad');
    this.activeChoices.find((c) => c.key === this.question.entry.word)?.mark('good');
    this.hitWithProjectile();
    this.streak = 0;
    this.reveal();
    if (this.shieldReady) {
      this.shieldReady = false;
      this.flash('Щит спас!', COLORS.sky);
    } else {
      this.playerHP -= 1;
      this.drawHp();
      this.setPlayerFrame('redbok_08');
      this.cameras.main.shake(150, 0.008);
    }

    if (this.playerHP <= 0) {
      this.setPlayerFrame('redbok_09');
      this.showBanner('Попробуем ещё раз!', COLORS.sky, () => this.finish(false));
    } else {
      this.time.delayedCall(1600, () => {
        this.setPlayerFrame('redbok_00');
        // Повторяем тот же вопрос; после двух ошибок оставляем меньше вариантов.
        this.newRound(true);
      });
    }
  }

  // Короткая надпись над полем боя (суперудар, щит, зелье).
  flash(text, color = COLORS.sun) {
    // У Босса сверху пузырь с вопросом — надпись ниже, над кнопками.
    const y = this.boss ? 430 : 150;
    const t = this.add.text(BASE_WIDTH / 2, y, text, outlinedTextStyle(34, color)).setOrigin(0.5).setDepth(15);
    this.tweens.add({ targets: t, y: y - 30, alpha: 0, delay: 700, duration: 500, onComplete: () => t.destroy() });
  }

  setPlayerFrame(key) {
    this.player.setTexture(key);
    fitSprite(this.player, 200);
  }

  showBanner(text, color, onDone) {
    this.locked = true;
    this.activeChoices.forEach((c) => c.disable());
    this.banner.setText(text).setColor(hex(color)).setScale(0.6);
    this.tweens.add({ targets: this.banner, alpha: 1, scale: 1, duration: 300, ease: 'Back.easeOut' });
    this.time.delayedCall(1700, onDone);
  }

  finish(won) {
    if (this.finished) return;
    this.finished = true;
    if (won) bumpDaily('wins');
    if (this.tower) return this.finishTower(won);
    const defeatedSprites = [...this.defeatedSprites];
    if (won && this.boss) {
      defeatedSprites.push(bossKey(this.locationKey));
      markBossDefeated(this.locationKey);
      addStars(this.reward);
      if (this.trophy) markItemOwned(this.trophy.id);
    } else if (won) {
      defeatedSprites.push(this.wordEntry.sprite);
      markLearned(this.wordEntry.sprite);
      addStars(this.reward);
    }
    this.scene.start('World', {
      biomeKey: this.locationKey,
      defeatedSprites,
      retreat: !won,
      // Победа — продолжаем с того же места; поражение — мягкий откат на
      // чекпоинт карты. Исследованный туман не теряется в обоих случаях.
      playerTile: won ? this.returnTile : undefined,
      visitedTiles: this.visitedTiles,
      mapVariant: this.mapVariant,
      monsterTiles: this.monsterTiles,
    });
  }

  // Башня: победа — следующий этаж (новый монстр, сложнее), поражение — домой на Арену с рекордом.
  finishTower(won) {
    if (won) {
      addStars(this.reward);
      submitRecord('tower', this.tower);
      // Один побеждённый противник = один этаж. Лечение после 10, 20, 30… побед.
      const heal = this.tower % TOWER_HEAL_EVERY === 0 ? 1 : 0;
      const towerHP = Math.min(this.playerMaxHP, this.playerHP + heal);
      this.scene.start('Battle', { ...towerFloor(this.tower + 1), towerHP });
      return;
    }
    const record = submitRecord('tower', this.tower - 1);
    this.scene.start('World', { biomeKey: 'arena', toast: `Башня: этаж ${this.tower}${record ? ' — новый рекорд!' : ''}` });
  }
}

// Данные боя для этажа Башни: случайный монстр любого биома (фон — его биом).
export function towerFloor(floor) {
  const biomeKey = Phaser.Utils.Array.GetRandom(Object.keys(BIOMES));
  return { biomeKey, wordEntry: Phaser.Utils.Array.GetRandom(BIOMES[biomeKey].words), tower: floor };
}
