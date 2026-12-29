import { characterImage } from '../ui/characterArt.js';
import Phaser from 'phaser';
import { ALL_ENTRIES } from '../data/vocab.js';
import { addStars } from '../data/progress.js';
import { COLORS, fitSprite, textStyle } from '../ui/theme.js';
import { paintCharacter } from '../ui/characterArt.js';
import { Button, drawPanel } from '../ui/widgets.js';
import { canSpeak, speak } from '../ui/speech.js';

const CARD = 150;

// Диалог с выбором (после обычных реплик NPC, если у него есть npc.talk):
// житель задаёт вопрос по-английски («Do you want an APPLE or a BANANA?»),
// ребёнок отвечает картинкой. Без answer — любой ответ хорош (житель повторяет
// фразу с выбранным словом), с answer — вопрос «на знание», за верный +1 ★.
export class TalkScene extends Phaser.Scene {
  constructor() {
    super('Talk');
  }

  init(data) {
    this.npc = data.npc;
    this.talk = Phaser.Utils.Array.GetRandom(this.npc.talk);
    this.answered = false;
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;
    this.add.rectangle(0, 0, w, h, COLORS.night, 0.8).setOrigin(0, 0).setInteractive();
    drawPanel(this.add.graphics(), 60, 62, w - 120, 542, { radius: 24 });
    this.portrait = fitSprite(this.add.image(170, 190, this.npc.sprite), 150);
    paintCharacter(this, this.portrait, this.npc.sprite, 'listening');
    this.add.text(260, 103, this.npc.name, textStyle(22, COLORS.berryShade)).setOrigin(0, 0.5);
    const questionWrap = { wordWrap: { width: w - 350 } };
    const question = this.add.text(260, 145, this.talk.q.en, textStyle(27, COLORS.ink, questionWrap));
    this.add.text(260, question.y + question.height + 10, this.talk.q.ru, textStyle(22, COLORS.berryShade, questionWrap));
    if (canSpeak) {
      new Button(this, { x: w - 316, y: 103, width: 162, height: 44, label: 'По-английски', fontSize: 17, variant: 'info',
        onClick: () => this.sayQuestion() });
      new Button(this, { x: w - 160, y: 103, width: 130, height: 44, label: 'По-русски', fontSize: 17, variant: 'secondary',
        onClick: () => this.sayQuestion('ru') });
    }
    const replyStyle = { align: 'center', wordWrap: { width: w - 180 } };
    this.reply = this.add.text(w / 2, 478, '', textStyle(25, COLORS.ink, replyStyle)).setOrigin(0.5, 0);
    this.replyRu = this.add.text(w / 2, 514, '', textStyle(21, COLORS.berryShade, replyStyle)).setOrigin(0.5, 0);
    const entries = this.talk.options.map((word) => ALL_ENTRIES.find((e) => e.word === word));
    this.cards = entries.map((entry, i) => this.createCard(entry, w / 2 + (i - (entries.length - 1) / 2) * (CARD + 40), 355));
    this.done = new Button(this, { x: w / 2, y: 567, width: 200, height: 46, label: 'Пока! ▶', fontSize: 22, variant: 'good', onClick: () => this.close() }).setVisible(false);
    if (canSpeak) {
      this.replyButton = new Button(this, { x: w - 186, y: 567, width: 185, height: 46, label: 'Перевод ответа', fontSize: 17,
        onClick: () => speak(this.replyRu.text, 'ru-RU') }).setVisible(false);
    }
    this.questionSpeech = this.time.delayedCall(300, () => this.sayQuestion());
  }

  sayQuestion(language = 'en') {
    this.questionSpeech?.remove();
    speak(this.talk.q[language], language === 'ru' ? 'ru-RU' : 'en-US');
  }

  createCard(entry, x, y) {
    const g = this.add.graphics();
    const draw = (fill) => {
      g.clear();
      drawPanel(g, x - CARD / 2, y - CARD / 2, CARD, CARD + 37, { fill, radius: 18 });
    };
    draw(COLORS.creamShade);
    fitSprite(characterImage(this,x,y-6,entry.sprite), CARD - 40);
    this.add.text(x, y + 55, entry.word.toUpperCase(), textStyle(20, COLORS.ink)).setOrigin(0.5);
    this.add.text(x, y + 82, entry.ru, textStyle(17, COLORS.ink)).setOrigin(0.5);
    this.add.zone(x, y + 18.5, CARD, CARD + 37).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.choose(entry, draw));
    return { entry, draw };
  }

  choose(entry, draw) {
    if (this.answered) return speak(entry.word);
    this.answered = true;
    paintCharacter(this, this.portrait, this.npc.sprite, !this.talk.answer || entry.word === this.talk.answer ? 'happy' : 'idle');
    this.questionSpeech?.remove();
    if (this.talk.answer) {
      const right = entry.word === this.talk.answer;
      draw(right ? COLORS.leaf : COLORS.berry);
      if (!right) this.cards.find((c) => c.entry.word === this.talk.answer)?.draw(COLORS.leaf);
      const reply = right ? this.talk.right : this.talk.wrong;
      if (right) addStars(1);
      this.showReply(`${reply.en}${right ? '  +1 ★' : ''}`, reply.ru, reply.en);
    } else {
      draw(COLORS.leaf);
      const article = /^[aeiou]/.test(entry.word) ? 'an' : 'a';
      const en = this.talk.reply.en.replace('{a}', article).replace('{word}', entry.word.toUpperCase());
      this.showReply(en, this.talk.reply.ru.replace('{ru}', entry.ru));
    }
    this.done.setVisible(true);
  }

  showReply(en, ru, spoken = en) {
    this.reply.setText(en);
    this.replyRu.setText(ru);
    this.replyButton?.setVisible(true);
    speak(spoken);
  }

  close() {
    this.scene.stop();
    this.scene.resume('World');
  }
}
