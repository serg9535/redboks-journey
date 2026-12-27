import Phaser from 'phaser';
import { clockEnglish, clockLabel, DAY_EVENTS, DAY_PERIODS, MINUTE_MS } from '../data/time.js';
import { addStars, recordAnswer, submitRecord } from '../data/progress.js';
import { buildOverlay, closeOverlay } from '../ui/overlay.js';
import { speak } from '../ui/speech.js';
import { COLORS, fitSprite, outlinedTextStyle, textStyle } from '../ui/theme.js';
import { Button, drawPanel } from '../ui/widgets.js';

const CLOCK_X = 230;
const CLOCK_Y = 339;
const CLOCK_RADIUS = 153;
const HOUR_ANGLE = Math.PI / 6;
const HOUR_HAND = COLORS.berryShade;
const MINUTE_HAND = COLORS.skyShade;

function clockPoint(angle, radius) {
  return new Phaser.Math.Vector2(
    CLOCK_X + Math.sin(angle) * radius,
    CLOCK_Y - Math.cos(angle) * radius,
  );
}

export class TimeScene extends Phaser.Scene {
  constructor() {
    super('Time');
  }

  create() {
    this.closed = false;
    this.round = 0;
    this.halfHours = false;
    this.quizScore = 0;
    this.rewarded = false;
    this.dragPointer = null;
    Object.assign(this, buildOverlay(this, 'День Редбока', { backgroundAlpha: 1 }));
    this.board = this.add.container(0, 0);
    this.prompt = this.add.text(412, 117, '', outlinedTextStyle(28, COLORS.cream, {
      align: 'center', wordWrap: { width: 690 }, lineSpacing: 4,
    })).setOrigin(0.5);
    new Button(this, {
      x: 844, y: 116, width: 172, height: 49, label: 'Подсказка RU', variant: 'info',
      onClick: () => speak(this.spokenHint ?? this.prompt.text, 'ru-RU'),
    });
    new Button(this, { x: 844, y: 165, width: 172, height: 38, label: 'Послушать EN', fontSize: 18, variant: 'info', onClick: () => speak(this.englishHint) });
    this.input.on('pointermove', this.moveHand, this);
    this.input.on('pointerup', this.releaseHand, this);
    this.input.on('pointerupoutside', this.releaseHand, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointermove', this.moveHand, this);
      this.input.off('pointerup', this.releaseHand, this);
      this.input.off('pointerupoutside', this.releaseHand, this);
    });
    this.showModes();
  }

  showModes() {
    this.resetBoard('Часы и распорядок дня');
    this.board.add(this.add.text(480, 220, 'Это пример дня героя. У тебя распорядок может быть другим.', outlinedTextStyle(20)).setOrigin(0.5));
    ['День Редбока', 'Целые и половины', 'Викторина: части суток'].forEach((label, i) => this.button({
      x: 480, y: 300 + i * 84, width: 380, height: 62, label, variant: 'good', onClick: () => {
        this.round = 0; this.quizScore = 0;
        if (i === 2) this.showQuiz();
        else { this.halfHours = i === 1; this.showEvent(); }
      },
    }));
  }

  resetBoard(prompt) {
    this.board.removeAll(true);
    this.clockInput = null;
    this.dragPointer = null;
    this.spokenHint = null;
    this.englishHint = null;
    this.prompt.setText(prompt);
    this.message.setText('');
  }

  button(options) {
    const button = new Button(this, options);
    this.board.add(button);
    return button;
  }

  showEvent() {
    const event = DAY_EVENTS[this.round];
    this.targetMinute = this.halfHours && this.round % 2 ? 30 : 0;
    this.resetBoard(event.read
      ? `Редбок ${event.action}. Сколько времени на часах?`
      : this.halfHours ? `Поставь ${clockLabel(event.hour, this.targetMinute)}. Длинная стрелка тоже двигается!` : `Редбок ${event.action} ${event.when}. Поставь стрелку.`);
    this.score.setText(`${this.round + 1} из ${DAY_EVENTS.length}`);
    this.hour = event.read ? event.hour : (this.round === 0 ? 12 : DAY_EVENTS[this.round - 1].hour);
    this.minute = event.read ? this.targetMinute : 0;
    this.englishHint = event.read ? 'What time is it?' : `${event.english}. ${clockEnglish(event.hour, this.targetMinute)}`;
    speak(this.englishHint);
    this.attempts = 0;
    this.solved = false;
    this.drawClock(!event.read);
    this.drawSchedule(event);
    if (event.read) {
      Phaser.Utils.Array.Shuffle([event.hour, event.hour % 12 + 1, (event.hour + 1) % 12 + 1]).forEach((hour, index) => this.button({
        x: 525 + index * 154, y: 472, width: 130, height: 60, label: clockLabel(hour, this.targetMinute), fontSize: 27,
        onClick: () => this.checkHour(hour),
      }));
      return;
    }
    if (this.halfHours) [0, 30].forEach((minute, i) => this.button({
      x: 170 + i * 130, y: 574, width: 110, height: 40, label: `:${minute ? '30' : '00'}`, fontSize: 22,
      onClick: () => { if (!this.solved) { this.minute = minute; this.drawHands(); } },
    }));
    this.button({
      x: 680, y: 472, width: 244, height: 60, label: 'Проверить', variant: 'good', fontSize: 24,
      onClick: () => this.checkHour(this.hour),
    });
  }

  drawClock(interactive) {
    const face = this.add.graphics();
    this.board.add(face);
    face.fillStyle(COLORS.ink).fillCircle(CLOCK_X, CLOCK_Y + 5, CLOCK_RADIUS + 8);
    face.fillStyle(COLORS.sunShade).fillCircle(CLOCK_X, CLOCK_Y, CLOCK_RADIUS + 4);
    face.fillStyle(COLORS.cream).fillCircle(CLOCK_X, CLOCK_Y, CLOCK_RADIUS - 5);
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      const point = clockPoint(i * Math.PI / 30, CLOCK_RADIUS - 15);
      face.fillStyle(major ? COLORS.ink : COLORS.creamShade).fillCircle(point.x, point.y, major ? 3 : 1.7);
    }
    for (let hour = 1; hour <= 12; hour++) {
      const point = clockPoint(hour * HOUR_ANGLE, CLOCK_RADIUS - 42);
      this.board.add(this.add.text(point.x, point.y, String(hour), textStyle(28)).setOrigin(0.5));
    }
    this.hands = this.add.graphics();
    this.board.add(this.hands);
    this.drawHands();
    this.board.add(this.add.text(CLOCK_X, 524, 'Короткая — часы   •   Длинная — минуты',
      outlinedTextStyle(17)).setOrigin(0.5));
    if (interactive) {
      this.clockInput = this.add.zone(CLOCK_X, CLOCK_Y, CLOCK_RADIUS * 2, CLOCK_RADIUS * 2)
        .setInteractive({
          hitArea: new Phaser.Geom.Circle(CLOCK_RADIUS, CLOCK_RADIUS, CLOCK_RADIUS),
          hitAreaCallback: Phaser.Geom.Circle.Contains,
          useHandCursor: true,
        });
      this.clockInput.on('pointerdown', (pointer) => {
        if (this.solved || this.dragPointer !== null) return;
        this.dragPointer = pointer.id;
        const tip = clockPoint(this.minute * Math.PI / 30, 89);
        this.dragHand = this.halfHours && Math.hypot(pointer.x - tip.x, pointer.y - tip.y) < 24 ? 'minute' : 'hour';
        this.moveHand(pointer);
      });
      this.board.add(this.clockInput);
    }
  }

  drawHands() {
    const hand = (angle, length, width, color) => {
      const point = clockPoint(angle, length);
      this.hands.lineStyle(width, color).lineBetween(CLOCK_X, CLOCK_Y, point.x, point.y);
      this.hands.fillStyle(color).fillCircle(point.x, point.y, width / 2);
    };
    this.hands.clear();
    hand(this.minute * Math.PI / 30, 89, 7, MINUTE_HAND);
    hand((this.hour + this.minute / 60) * HOUR_ANGLE, 63, 12, HOUR_HAND);
    this.hands.fillStyle(COLORS.ink).fillCircle(CLOCK_X, CLOCK_Y, 7);
  }

  moveHand(pointer) {
    if (pointer.id !== this.dragPointer) return;
    const x = pointer.x - CLOCK_X;
    const y = pointer.y - CLOCK_Y;
    if (Math.hypot(x, y) < 20) return;
    if (this.dragHand === 'minute') {
      this.minute = y > 0 ? 30 : 0;
      this.drawHands(); this.message.setText(''); return;
    }
    const hour = Phaser.Math.Wrap(Math.round(Math.atan2(x, -y) / HOUR_ANGLE - this.minute / 60), 0, 12) || 12;
    if (hour === this.hour) return;
    this.hour = hour;
    this.drawHands();
    this.spokenHint = null;
    this.message.setText('');
  }

  releaseHand(pointer) {
    if (pointer.id === this.dragPointer) this.dragPointer = null;
  }

  drawSchedule(event) {
    const panel = this.add.graphics();
    drawPanel(panel, 457, 183, 444, 221, { fill: COLORS.cream, radius: 22 });
    this.board.add(panel);
    this.redbok = fitSprite(this.add.image(547, 293, 'redbok_00'), 138);
    this.board.add(this.redbok);
    this.board.add(fitSprite(this.add.image(821, 225, event.sprite), 58));
    const cardText = (y, text, size, color) => this.add.text(628, y, text, textStyle(size, color)).setOrigin(0, 0.5);
    this.status = cardText(216, 'Сейчас', 19, COLORS.berryShade);
    this.board.add([this.status, cardText(274, event.label, 29, COLORS.ink)]);
    this.board.add(cardText(315, event.english, 23, COLORS.berryShade));
    const next = DAY_EVENTS[this.round + 1];
    this.board.add(cardText(365, next ? `Потом: ${next.label.toLowerCase()}` : 'Последнее дело', 19, COLORS.ink));
  }

  checkHour(answer) {
    if (this.solved || this.dragPointer !== null) return;
    const event = DAY_EVENTS[this.round];
    if (answer !== event.hour || this.minute !== this.targetMinute) {
      this.attempts++;
      const hint = event.read
        ? 'Посмотри, на какую цифру указывает короткая стрелка.'
        : this.attempts === 1
          ? 'Передвинь короткую красную стрелку.'
          : this.minute !== this.targetMinute ? 'Выбери минуты :00 или :30 под часами.' : `Найди цифру ${event.hour} и коснись её.`;
      this.showHint(hint);
      return;
    }
    this.solved = true;
    this.clockInput?.disableInteractive();
    // Циферблат остаётся на экране, пока ребёнок рассматривает ответ.
    for (const child of this.board.list) {
      if (child instanceof Button) child.setVisible(false).disableInteractive();
    }
    this.status.setText('Готово!').setColor('#4c932c');
    this.tweens.add({ targets: this.redbok, y: 280, duration: 180, yoyo: true, ease: 'Sine.easeOut' });
    this.showHint(`${clockLabel(event.hour, this.targetMinute)}. ${event.done}`, this.halfHours ? event.done : `Сейчас ${event.when.slice(2)}. ${event.done}`);
    this.englishHint = `${clockEnglish(event.hour, this.targetMinute)}. ${event.english}`;
    speak(this.englishHint);
    const story = event.id === 'bedtime' ? 'Bedtime' : event.id === 'breakfast' ? 'Breakfast' : null;
    if (story) this.button({
      x: 544, y: 475, width: 209, height: 82, label: story === 'Bedtime' ? 'Сказка' : 'Завтрак', variant: 'primary', fontSize: 28,
      onClick: () => {
        this.scene.launch(story, { from: 'Time' });
        this.scene.pause();
      },
    });
    this.button({
      x: story ? 786 : 680, y: 475, width: 218, height: story ? 82 : 60,
      label: this.round + 1 < DAY_EVENTS.length ? 'Дальше' : 'Что дольше?',
      variant: 'good', fontSize: 24,
      onClick: () => {
        this.round++;
        if (this.round < DAY_EVENTS.length) this.showEvent();
        else this.showDuration();
      },
    });
  }

  showHint(text, spoken = text) {
    this.message.setText(text);
    this.spokenHint = spoken;
  }

  showQuiz() {
    if (this.round >= DAY_EVENTS.length) {
      this.resetBoard('Один день Редбока завершён!');
      submitRecord('time_routine', this.quizScore);
      if (!this.rewarded) { addStars(3); this.rewarded = true; }
      this.score.setText(`${this.quizScore}/${DAY_EVENTS.length}`);
      this.showHint('Получилось! +3 ★');
      this.button({ x: 480, y: 350, width: 280, height: 62, label: 'Другие занятия', onClick: () => this.showModes() });
      return;
    }
    const event = DAY_EVENTS[this.round];
    this.resetBoard(`${event.label}: когда это бывает у Редбока?`);
    this.englishHint = event.english; this.quizMissed = false; this.quizLocked = false;
    this.score.setText(`${this.round + 1}/${DAY_EVENTS.length}`);
    this.board.add(fitSprite(this.add.image(480, 260, event.sprite), 95));
    this.board.add(this.add.text(480, 330, event.english, outlinedTextStyle(29)).setOrigin(0.5));
    DAY_PERIODS.forEach((period, i) => {
      const button = this.button({ x: 170 + i * 205, y: 450, width: 185, height: 100, label: `${period.ru}\n${period.word}`, fontSize: 21,
        onClick: () => {
          if (this.quizLocked) return;
          const correct = period.word === event.period;
          recordAnswer(event.english, correct); speak(period.word);
          if (!correct) { this.quizMissed = true; button.setVariant('bad'); this.showHint('У Редбока это в другое время. Попробуй ещё!'); return; }
          this.quizLocked = true; button.setVariant('good');
          if (!this.quizMissed) this.quizScore++;
          this.showHint(`${event.english} — ${period.word}`);
          this.time.delayedCall(1000, () => { this.round++; this.showQuiz(); });
        },
      });
      this.button({ x: 170 + i * 205, y: 537, width: 165, height: 42, label: 'Послушать', fontSize: 18, variant: 'info', onClick: () => speak(period.word) });
    });
    speak(event.english);
  }

  showDuration() {
    this.resetBoard('Что обычно длится дольше?');
    this.spokenHint = 'Что обычно длится дольше: хлопнуть в ладоши или погулять?';
    this.score.setText('');
    const choices = [
      { label: 'Хлопнуть в ладоши', sprite: 'actions_05', longer: false },
      { label: 'Погулять', sprite: 'item_map', longer: true },
    ];
    for (const [index, choice] of choices.entries()) {
      const x = 285 + index * 390;
      this.button({
        x, y: 332, width: 314, height: 240, label: '', variant: 'secondary',
        onClick: () => {
          if (choice.longer) this.showMinute();
          else this.showHint('Хлопок уже закончился. А прогулка ещё продолжается!');
        },
      });
      this.board.add([
        fitSprite(this.add.image(x, 306, choice.sprite), 124),
        this.add.text(x, 412, choice.label, textStyle(25)).setOrigin(0.5),
      ]);
    }
  }

  showMinute() {
    this.resetBoard('Как долго длится одна минута?');
    this.showHint('Прогулка длится дольше. А теперь попробуй почувствовать минуту.');
    const ring = this.add.graphics();
    this.board.add(ring);
    const seconds = this.add.text(480, 327, '1:00', textStyle(42)).setOrigin(0.5);
    this.board.add(seconds);
    const draw = (fraction) => {
      const remaining = Math.min(60, Math.ceil(fraction * 60));
      ring.clear().fillStyle(COLORS.cream).fillCircle(480, 327, 122);
      if (fraction > 0) {
        ring.fillStyle(COLORS.sky, 0.55).slice(480, 327, 107, -Math.PI / 2,
          -Math.PI / 2 + fraction * Math.PI * 2).fillPath();
      }
      seconds.setText(remaining === 60 ? '1:00' : `0:${String(remaining).padStart(2, '0')}`);
    };
    draw(1);
    const start = this.button({
      x: 480, y: 501, width: 246, height: 55, label: 'Запустить минуту', variant: 'good',
      onClick: () => {
        start.setEnabled(false).setLabel('Минута идёт');
        this.showHint('Посмотри, как уменьшается круг.');
        this.tweens.addCounter({
          from: 1, to: 0, duration: MINUTE_MS,
          onUpdate: (tween) => draw(tween.getValue()),
          onComplete: () => {
            draw(0);
            start.setLabel('Минута прошла');
            this.showHint('Прошла целая минута!');
          },
        });
      },
    });
    this.button({ x: 755, y: 501, width: 204, height: 55, label: 'Закончить', onClick: () => closeOverlay(this) });
  }
}
