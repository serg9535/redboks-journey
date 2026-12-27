import Phaser from 'phaser';
import { buildOverlay, closeOverlay } from '../ui/overlay.js';
import { COLORS, outlinedTextStyle, textStyle } from '../ui/theme.js';
import { Button, drawPanel } from '../ui/widgets.js';
import { speak } from '../ui/speech.js';
import { recordAnswer } from '../data/progress.js';

export class WordActionScene extends Phaser.Scene {
  constructor() { super('WordAction'); }
  init(data) { this.onOpen = data.onOpen; this.solved = false; }
  create() {
    Object.assign(this, buildOverlay(this, 'Слово открывает тайник'));
    this.add.text(480, 115, 'Как попросить волшебную дверь открыться?', outlinedTextStyle(27)).setOrigin(0.5);
    const art = this.add.graphics();
    drawPanel(art, 390, 180, 180, 190, { fill: 0x975635, radius: 25 });
    art.fillStyle(COLORS.sun).fillCircle(540, 285, 9);
    this.add.text(480, 250, '?', textStyle(64, COLORS.sun)).setOrigin(0.5);
    const options = Phaser.Utils.Array.Shuffle(['open', 'close', 'push']);
    options.forEach((word, i) => {
      const x = 230 + i * 250;
      new Button(this, { x, y: 440, width: 210, height: 62, label: word.toUpperCase(), fontSize: 27, onClick: () => this.answer(word) });
      new Button(this, { x, y: 510, width: 180, height: 45, label: 'Послушать', fontSize: 19, variant: 'info', onClick: () => speak(word) });
    });
    this.message.setText('OPEN — открыть. Послушай слово и найди его.');
    speak('Open');
  }
  answer(word) {
    if (this.solved) return;
    recordAnswer('open', word === 'open');
    if (word !== 'open') { this.message.setText('Попробуй ещё. Нужно OPEN — открыть!'); speak('Open'); return; }
    this.solved = true;
    this.message.setText('OPEN! Дверь открылась — забери сокровище!');
    speak('Open the door');
    this.time.delayedCall(800, () => {
      if (this.closed) return;
      closeOverlay(this); this.onOpen();
    });
  }
}
