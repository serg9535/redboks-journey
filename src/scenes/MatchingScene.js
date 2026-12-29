import { characterImage } from '../ui/characterArt.js';
import Phaser from 'phaser';
import { getLocation } from '../data/locations.js';
import { recordAnswer, saveLesson } from '../data/progress.js';
import { beginPractice, finishRound, newLesson } from '../data/lessons.js';
import { COLORS, fitSprite, outlinedTextStyle, textStyle } from '../ui/theme.js';
import { Button, drawPanel, drawSpeakerIcon } from '../ui/widgets.js';
import { speak } from '../ui/speech.js';

const ROW_Y = [200, 340, 480];
const PIC_X = 300;
const WORD_X = 660;
const CARD_W = 150;
const CARD_H = 124;

// Этап Practice из брифа: мини-игра «соедини картинку со словом». Слева
// монстры, справа слова (тап по слову его озвучивает — можно играть, не умея
// читать). Пара собирается в любом порядке: картинка→слово или слово→картинка.
// Ошибка не штрафует — только мягко «встряхивает» карточки.
export class MatchingScene extends Phaser.Scene {
  constructor() {
    super('Matching');
  }

  init(data) {
    this.locationKey = data.biomeKey;
    this.lesson = data.lesson ?? beginPractice(newLesson(this.locationKey));
    this.busy = this.leaving = false;
    this.selected = null;
    this.items = [];
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;
    const location = getLocation(this.locationKey);
    this.rounds = this.lesson.rounds.map(round => round.map(id => location.words.find(w => w.sprite===id)));
    this.quick = this.lesson.kind !== 'full';

    const bg = this.add.image(w / 2, h / 2, location.background);
    bg.setScale(Math.max(w / bg.width, h / bg.height));
    this.add.rectangle(0, 0, w, h, COLORS.night, 0.45).setOrigin(0, 0).setInteractive();

    drawPanel(this.add.graphics(), w / 2 - 300, 14, 600, 50, { radius: 16 });
    this.title = this.add.text(w / 2, 39, '', textStyle(24)).setOrigin(0.5);
    this.prompt = this.add.text(w / 2, 100, this.quick ? 'Послушай и найди' : 'Соедини картинку со словом', outlinedTextStyle(24)).setOrigin(0.5);

    this.lines = this.add.graphics().setDepth(1);
    this.banner = this.add.text(w / 2, h / 2 - 20, '', outlinedTextStyle(56, COLORS.sun)).setOrigin(0.5).setDepth(20).setAlpha(0);
    this.doneBtn = new Button(this, { x: w / 2, y: h / 2 + 90, width: 290, height: 98, label: 'В путь! ▶', fontSize: 30, variant: 'good', onClick: () => this.finish() })
      .setDepth(21)
      .setVisible(false);

    if (this.lesson.stage === 'done') this.showDone();
    else this.startRound();
  }

  startRound() {
    this.items.forEach((item) => item.obj.destroy());
    this.lines.clear();
    this.selected = null;
    this.title.setText(this.lesson.kind === 'welcome' ? 'Где Росток?' :
      `Тренировка ${this.lesson.round + 1}/${this.rounds.length}`);

    const entries = this.rounds[this.lesson.round];
    if (this.quick) return this.listen(entries[0]);
    const picOrder = Phaser.Utils.Array.Shuffle([...entries]);
    const wordOrder = Phaser.Utils.Array.Shuffle([...entries]);
    this.items = [
      ...picOrder.map((entry, i) => this.createPicture(entry, ROW_Y[i])),
      ...wordOrder.map((entry, i) => this.createWord(entry, ROW_Y[i])),
    ];
    this.remaining = entries.length;
    for (const id of this.lesson.matched) {
      const [pic,word] = this.items.filter(it => it.entry.sprite===id);
      this.connect(pic,word);
    }
  }

  listen(target) {
    const words = getLocation(this.locationKey).words;
    const others = Phaser.Utils.Array.Shuffle(words.filter(entry => entry!==target));
    const choices = Phaser.Utils.Array.Shuffle([target,...others.slice(0,2)]);
    this.sayBtn?.destroy();
    this.sayBtn = new Button(this,{x:480,y:192,width:410,height:104,fontSize:37,
      variant:'info',label:target.word,icon:(g,x,y,c)=>drawSpeakerIcon(g,x-145,y,c),
      onClick:()=>speak(target.word)});
    this.items = choices.map((entry,i)=>{
      const obj = this.add.container(185+i*295,415).setSize(258,245).setInteractive({useHandCursor:true});
      const card = this.add.graphics();
      const setColor = fill => drawPanel(card.clear(),-129,-122,258,245,{fill,radius:26});
      setColor(COLORS.cream);
      obj.add([card,fitSprite(characterImage(this,0,0,entry.sprite),195)]);
      obj.on('pointerdown',()=>{
        if (this.busy) return;
        this.busy=true;
        const correct = entry===target;
        recordAnswer(target.word,correct);
        speak(target.word);
        if (correct) {
          setColor(COLORS.leaf);
          this.tweens.add({targets:obj,y:392,duration:190,yoyo:true,ease:'Sine.easeOut'});
          this.advance();
        } else {
          this.tweens.add({targets:obj,x:obj.x+7,duration:80,yoyo:true,repeat:1,
            onComplete:()=>{this.busy=false;}});
        }
      });
      return {entry,obj,kind:'pic'};
    });
    speak(target.word);
  }

  createPicture(entry, y) {
    const item = { kind: 'pic', entry, matched: false, x: PIC_X + CARD_W / 2, y };
    const container = this.add.container(PIC_X, y).setDepth(2);
    const g = this.add.graphics();
    const image = fitSprite(characterImage(this,0,0,entry.sprite), CARD_H - 24);
    container.add([g, image]);
    container.setSize(CARD_W, CARD_H).setInteractive({ useHandCursor: true });
    container.on('pointerdown', () => this.select(item));
    item.obj = container;
    item.setState = (state) => {
      const fill = { idle: COLORS.cream, selected: COLORS.sun, good: COLORS.leaf, bad: COLORS.berry }[state];
      g.clear();
      drawPanel(g, -CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, { fill, radius: 18 });
    };
    item.setState('idle');
    return item;
  }

  createWord(entry, y) {
    const item = { kind: 'word', entry, matched: false, x: WORD_X - 130, y };
    const button = new Button(this, { x: WORD_X, y, width: 260, height: 104, label: entry.word, fontSize: 30, variant: 'secondary', onClick: () => this.select(item) }).setDepth(2);
    item.obj = button;
    item.setState = (state) => button.setVariant({ idle: 'secondary', selected: 'primary', good: 'good', bad: 'bad' }[state]);
    return item;
  }

  select(item) {
    if (item.matched || this.busy) return;
    if (item.kind === 'word') speak(item.entry.word);

    const prev = this.selected;
    if (!prev || prev.kind === item.kind) {
      prev?.setState('idle');
      this.selected = item;
      item.setState('selected');
      return;
    }

    this.selected = null;
    if (prev.entry.word === item.entry.word) this.onMatch(prev, item);
    else this.onMiss(prev, item);
  }

  onMatch(a, b) {
    recordAnswer(a.entry.word, true);
    speak(a.entry.word);
    this.connect(a,b);
    this.lesson.matched.push(a.entry.sprite);
    if (this.remaining > 0) saveLesson(this.lesson);
    else this.advance();
  }

  connect(a,b) {
    [a, b].forEach((it) => {
      it.matched = true;
      it.setState('good');
      this.tweens.add({ targets: it.obj, scale: 1.08, duration: 120, yoyo: true });
    });
    const [pic, word] = a.kind === 'pic' ? [a, b] : [b, a];
    this.lines.lineStyle(8, COLORS.ink, 1).lineBetween(pic.x, pic.y, word.x, word.y);
    this.lines.lineStyle(4, COLORS.leaf, 1).lineBetween(pic.x, pic.y, word.x, word.y);

    this.remaining -= 1;
  }

  advance() {
    this.busy = true;
    finishRound(this.lesson);
    this.time.delayedCall(this.quick ? 540 : 900, () => {
      this.busy = false;
      if (this.lesson.stage !== 'done') this.startRound();
      else this.showDone();
    });
  }

  onMiss(a, b) {
    recordAnswer((a.kind === 'pic' ? a : b).entry.word, false);
    this.busy = true;
    [a, b].forEach((it) => {
      it.setState('bad');
      this.tweens.add({ targets: it.obj, x: it.obj.x + 8, duration: 60, yoyo: true, repeat: 2 });
    });
    this.time.delayedCall(600, () => {
      [a, b].forEach((it) => it.setState('idle'));
      this.busy = false;
    });
  }

  showDone() {
    if (this.quick && !this.lesson.reward) return this.finish();
    this.sayBtn?.setVisible(false);
    this.prompt.setVisible(false);
    this.items.forEach((item) => item.obj.setVisible(false));
    this.lines.clear();
    this.title.setText('Тренировка завершена');
    this.banner.setText(`Молодец! +${this.lesson.reward} ★`).setScale(0.6);
    this.tweens.add({ targets: this.banner, alpha: 1, scale: 1, duration: 300, ease: 'Back.easeOut' });
    this.doneBtn.setVisible(true);
  }

  finish() {
    if (this.leaving) return;
    this.leaving = true;
    saveLesson(null);
    this.scene.stop();
    this.scene.resume('World');
  }
}
