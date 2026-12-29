import { characterImage } from '../ui/characterArt.js';
import Phaser from 'phaser';
import { ALL_ENTRIES, BIOMES } from '../data/vocab.js';
import { addStars, getLearning, getLearnedSprites, getRecord, markMastery, recordAnswer, submitRecord } from '../data/progress.js';
import { reviewOrder } from '../data/learning.js';
import { COLORS, fitSprite, outlinedTextStyle, textStyle } from '../ui/theme.js';
import { Button, drawPanel } from '../ui/widgets.js';
import { buildOverlay } from '../ui/overlay.js';
import { canSpeak, speak } from '../ui/speech.js';

const PROMPTS = {
  review: ['Find the', 'Послушай слово и найди картинку'],
  transport: ['Send the', 'Отправь транспорт'], toys: ['Find the', 'Положи игрушку в подарок'],
  clothes: ['Find the', 'Найди одежду для великана'], family: ['Find', 'Найди на семейном фото'],
  feelings: ['Who is', 'Как чувствует себя житель?'], body: ['Show me your', 'Покажи названную часть тела'],
  actions: ['', 'Послушай команду и выбери действие'],
  weather: ['Find', 'Послушай, какую погоду ищет Громушка'],
  bugs: ['Find the', 'Послушай и найди друга Листовика'],
  shapes: ['Find the', 'Послушай и найди фигуру для мозаики'],
};

export class WorkshopScene extends Phaser.Scene {
  constructor() { super('Workshop'); }
  init({ biomeKey }) { this.biomeKey = biomeKey; this.closed = false; }

  create() {
    const learned = getLearnedSprites();
    const learning = getLearning();
    this.biome = this.biomeKey === 'review' ? {
      label: 'Повторяем слова', mission: 'Слова, которым нужна ещё одна встреча',
      words: ALL_ENTRIES.filter(entry => learned.has(entry.sprite) || learning[entry.word]),
    } : BIOMES[this.biomeKey];
    Object.assign(this, buildOverlay(this, this.biome.label));
    this.score.setFontSize(16);
    this.stage = this.add.container(0, 0);
    this.instruction = this.add.text(this.w / 2, 108, this.biome.mission,
      outlinedTextStyle(23, COLORS.cream, { align: 'center', wordWrap: { width: 810 } })).setOrigin(0.5);
    this.promptButtons = canSpeak ? [
      new Button(this, { x: this.w / 2 - 108, y: 177, width: 196, height: 54,
        label: 'По-английски', variant: 'info', onClick: () => speak(this.prompt) }),
      new Button(this, { x: this.w / 2 + 108, y: 177, width: 196, height: 54,
        label: 'Подсказка', onClick: () => speak(this.instruction.text, 'ru-RU') }),
    ] : [];
    this.round = 0;
    this.correct = 0;
    this.limit = 3;
    this.order = reviewOrder(this.biome.words, learning);
    if (!this.order.length) {
      this.instruction.setText('Сначала познакомься со словами и победи первого монстра.');
      this.promptButtons.forEach(button => button.setVisible(false));
      return;
    }
    if (this.biomeKey === 'numbers') this.chooseRange();
    else this.next();
  }

  chooseRange() {
    this.promptButtons.forEach((button) => button.setVisible(false));
    this.instruction.setText('Выбери числа для тренировки');
    [3, 5, 10].forEach((limit, i) => {
      this.stage.add(new Button(this, { x: 230 + i * 250, y: 320, width: 210, height: 90,
        label: `От 1 до ${limit}`, fontSize: 28, variant: 'good', onClick: () => {
          this.limit = limit;
          this.order = reviewOrder(this.biome.words.slice(0, limit), getLearning());
          this.promptButtons.forEach((button) => button.setVisible(true));
          this.next();
        } }));
    });
  }

  next() {
    if (this.closed) return;
    this.tweens.killAll();
    this.stage.removeAll(true);
    this.locked = false;
    this.missed = false;
    this.message.setText('');
    if (this.round >= 6) return this.finish();
    this.entry = this.order[this.round % this.order.length];
    this.round++;
    this.score.setText(`${this.round}/6 • С первого раза: ${this.correct}`);
    if (this.biomeKey === 'numbers') this.numberRound();
    else this.pictureRound();
    speak(this.prompt);
  }

  pictureRound() {
    const [prefix, hint] = PROMPTS[this.biomeKey];
    this.prompt = this.biomeKey === 'transport' && ['stop', 'go'].includes(this.entry.word)
      ? this.entry.word : `${prefix} ${this.entry.word}${this.biomeKey === 'feelings' ? '?' : ''}`.trim();
    this.instruction.setText(hint);
    const others = Phaser.Utils.Array.Shuffle(reviewOrder(this.biomeKey === 'review' ? ALL_ENTRIES : this.biome.words)
      .filter(e => e.word !== this.entry.word)).slice(0, 2);
    Phaser.Utils.Array.Shuffle([this.entry, ...others]).forEach((entry, i) => {
      const x = 230 + i * 250;
      const card = new Button(this, { x, y: 350, width: 210, height: 205, label: '',
        onClick: () => this.answer(entry === this.entry, card) });
      const picture = fitSprite(characterImage(this,x,350,entry.sprite), 160);
      this.stage.add([card, picture]);
      if (this.biomeKey === 'actions') {
        const motion = { walk: { x: x + 8, duration: 700 }, run: { x: x + 16, duration: 180 },
          jump: { y: 320, duration: 350 }, clap: { angle: 5, duration: 180 } }[entry.word];
        if (motion) this.tweens.add({ targets: picture, ...motion, yoyo: true, repeat: -1 });
      }
    });
  }

  numberRound() {
    const n = this.entry.quantity;
    const kind = (this.round - 1) % 3;
    this.instruction.setText(['Послушай число и найди цифру', 'Сколько яблок? Выбери число', 'Положи в корзину столько яблок, сколько услышишь'][kind]);
    this.prompt = kind === 1 ? 'How many apples?' : kind === 2 ? `Give me ${this.entry.word} ${n === 1 ? 'apple' : 'apples'}` : this.entry.word;
    if (kind === 2) {
      this.quantity = 0;
      this.stage.add(drawPanel(this.add.graphics(), 240, 235, 480, 180, { fill: COLORS.creamShade, radius: 24 }));
      this.stage.add(fitSprite(this.add.image(150, 325, 'item_basket'), 110));
      this.basket = this.add.container(0, 0); this.stage.add(this.basket);
      const update = () => {
        this.basket.removeAll(true);
        for (let i = 0; i < this.quantity; i++) this.basket.add(fitSprite(this.add.image(300 + (i % 5) * 90, 295 + Math.floor(i / 5) * 85, 'food_00'), 65));
        counter.setText(`${this.quantity}`);
      };
      const counter = this.add.text(480, 455, '0', textStyle(32, COLORS.cream)).setOrigin(0.5);
      this.stage.add(counter);
      this.stage.add(new Button(this, { x: 220, y: 470, width: 130, height: 60, label: '−', fontSize: 32,
        onClick: () => { if (!this.locked) { this.quantity = Math.max(0, this.quantity - 1); update(); } } }));
      this.stage.add(new Button(this, { x: 740, y: 470, width: 130, height: 60, label: '+', fontSize: 32,
        onClick: () => { if (!this.locked) { this.quantity = Math.min(this.limit, this.quantity + 1); update(); } } }));
      this.stage.add(new Button(this, { x: 480, y: 535, width: 200, height: 50, label: 'Готово', variant: 'good',
        onClick: () => this.answer(this.quantity === n) }));
      return;
    }
    if (kind === 1) {
      for (let i = 0; i < n; i++) this.stage.add(fitSprite(this.add.image(300 + (i % 5) * 90, 280 + Math.floor(i / 5) * 75, 'food_00'), 60));
    }
    const others = Phaser.Utils.Array.Shuffle(this.biome.words.slice(0, this.limit).filter(e => e !== this.entry)).slice(0, 2);
    Phaser.Utils.Array.Shuffle([this.entry, ...others]).forEach((entry, i) => {
      const card = new Button(this, { x: 230 + i * 250, y: kind === 1 ? 465 : 350, width: 180, height: 90,
        label: String(entry.quantity), fontSize: 40, onClick: () => this.answer(entry === this.entry, card) });
      this.stage.add(card);
    });
  }

  answer(correct, card) {
    if (this.locked) return;
    recordAnswer(this.entry.word, correct);
    if (!correct) {
      this.missed = true;
      card?.setVariant('bad');
      this.message.setText('Попробуй ещё! Можно послушать снова.');
      speak(this.prompt);
      return;
    }
    this.locked = true;
    if (!this.missed) this.correct++;
    markMastery(this.entry.sprite);
    card?.setVariant('good');
    this.message.setText(`${this.entry.word.toUpperCase()} — ${this.entry.ru}. Получилось!`);
    speak(this.entry.word);
    this.time.delayedCall(1400, () => this.next());
  }

  finish() {
    this.locked = true;
    this.promptButtons.forEach((button) => button.setVisible(false));
    const key = `workshop_${this.biomeKey}${this.biomeKey === 'numbers' ? `_${this.limit}` : ''}`;
    submitRecord(key, this.correct);
    addStars(3);
    this.score.setText(`Рекорд: ${getRecord(key)}/6`);
    this.instruction.setText('Задание выполнено! +3 ★');
    this.stage.add(this.add.text(480, 300, `С первого раза: ${this.correct} из 6\nТы помог жителям!`,
      outlinedTextStyle(30, COLORS.sun, { align: 'center', lineSpacing: 18 })).setOrigin(0.5));
    this.stage.add(new Button(this, { x: 480, y: 450, width: 260, height: 60, label: 'Ещё приключение', variant: 'good',
      onClick: () => this.scene.restart({ biomeKey: this.biomeKey }) }));
  }
}
