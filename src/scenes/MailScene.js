import { StoryScene } from './StoryScene.js';
import { mail, deliveries, mailCards } from '../data/mail.js';
import { VILLAGE_NPCS } from '../data/npcs.js';
import { characterImage, setCharacterTexture } from '../ui/characterArt.js';
import { COLORS, fitSprite, textStyle } from '../ui/theme.js';
import { drawPanel } from '../ui/widgets.js';

const teacher = VILLAGE_NPCS.find(npc => npc.id === 'teacher');
const pictures = {
  book: { key: 'bedtime-book', size: 252, dx: 0, dy: -6 },
  cup: { key: 'breakfast-cup', size: 294, dx: -25, dy: -17 },
  lamp: { key: 'bedtime-lamp', size: 232, dx: 0, dy: -2 },
};

export class MailScene extends StoryScene {
  constructor() {
    super('Mail', mail);
    this.replayLabel = 'Ещё раз';
    this.finalCaption = 'Все три посылки доставлены!';
  }

  init(data = {}) {
    super.init({});
    if (data.from === 'StoryBook') this.from = 'StoryBook';
  }

  assets() {
    return [
      ['mail', ['office'], []],
      ['bedtime', ['book', 'lamp'], ['book', 'find-book', 'lamp', 'find-lamp']],
      ['breakfast', ['cup'], ['cup', 'find-cup']],
    ];
  }

  voiceKey(clip) {
    return (clip.endsWith('cup') ? 'breakfast-' : 'bedtime-') + clip;
  }

  paintRoom() {
    this.add.image(480, 320, 'mail-office');
    fitSprite(characterImage(this, 130, 212, teacher.sprite), 170);
    this.friend = characterImage(this, 830, 212, deliveries[0].recipient);
    this.add.text(480, 161, 'Почта Учителя Листа', textStyle(32, COLORS.berryShade)).setOrigin(.5);
    this.address = this.add.text(480, 211, '', textStyle(25)).setOrigin(.5);
    this.postmarks = this.add.graphics();
    this.cards = deliveries.map(item => {
      const panel = this.add.graphics();
      const art = pictures[item.word];
      const image = fitSprite(this.add.image(0, 0, art.key), art.size);
      const stamp = fitSprite(characterImage(this, 0, 0, item.recipient, 'happy'), 78);
      return { item, panel, image, stamp };
    });
  }

  promptCaption() {
    return ['Выбери, что отправить', 'Первая посылка в пути!', 'Уже две! Осталась одна.'][this.state.index];
  }

  updateRoom(done) {
    const { state } = this;
    const target = deliveries.find(d => d.word === state.words[state.index]);
    this.address.setText(done ? 'Друзья получили подарки!' : state.review ? 'Слушай и выбирай' : target.label);
    this.friend.setVisible(!done);
    if (target) fitSprite(setCharacterTexture(this, this.friend, target.recipient), 164);
    const marks = this.postmarks.clear();
    deliveries.forEach((_, i) => {
      const x = 480 + (i-1)*76;
      marks.fillStyle(COLORS.ink).fillRoundedRect(x-28, 243, 56, 38, 6);
      marks.fillStyle(i < state.index ? COLORS.leaf : COLORS.creamShade).fillRoundedRect(x-25, 246, 50, 32, 4);
      marks.fillStyle(COLORS.cream).fillTriangle(x-24, 246, x+24, 246, x, 266);
      if (i < state.index) marks.fillStyle(COLORS.berry).fillCircle(x, 265, 7);
    });

    const order = mailCards(state);
    for (const { item, panel, image, stamp } of this.cards) {
      const i = order.indexOf(item);
      const x = 480 + (i-(order.length-1)/2)*292;
      panel.clear();
      image.setVisible(i >= 0);
      stamp.setVisible(done);
      this.zone(item.word, x, 433, 252, 214, i >= 0);
      if (i < 0) continue;
      drawPanel(panel, x-126, 326, 252, 214, { fill: done ? 0xd5efab : 0xe0f3f8, radius: 25 });
      const { dx, dy } = pictures[item.word];
      image.setPosition(x+dx, 433+dy);
      stamp.setPosition(x+91, 354);
    }
  }

  choose(word) {
    if (!this.targets[word]?.input.enabled) return;
    const { x, y } = this.targets[word];
    const before = this.state.index;
    super.choose(word);
    if (this.state.index === before) return;
    // The address and save already advanced. A flying copy never owns a hit area.
    const parcel = fitSprite(this.add.image(x, y, pictures[word].key), 150);
    this.tweens.add({
      targets: parcel, x: 404 + 76*before, y: 262, scale: parcel.scaleX*.25,
      duration: 500, ease: 'Quad.easeOut', onComplete: () => parcel.destroy(),
    });
  }
}
