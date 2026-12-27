import Phaser from 'phaser';
import { getHeroStyle, setHeroStyle } from '../data/settings.js';
import { HERO_SHEET, motion } from './heroActor.js';

// Load once, outside the per-scene loaders. The introductory lesson and transitions
// can run immediately, even when the network is down or the style changes mid-step.
export function installHeroStyle(game) {
  const panel = document.getElementById('hero-style');
  const buttons = [...panel.querySelectorAll('button')];
  const model = buttons.find(button => button.value === 'model');
  let chosen = getHeroStyle();
  let status = 'idle';
  function refresh() {
    game.useModel = chosen === 'model' && status === 'ready';
    for (const button of buttons) button.setAttribute('aria-pressed',String(button.value === (game.useModel ? 'model' : 'pixel')));
    model.textContent = status === 'failed' ? '↻ 2.5D' : status === 'loading' ? '…' : '2.5D';
    model.title = status === 'failed' ? 'Повторить загрузку Редбока' : 'Объёмный Редбок';
    model.setAttribute('aria-busy',String(status === 'loading'));
  }
  function load() {
    status = 'loading';
    refresh();
    const img = new Image();
    img.onerror = () => { status = 'failed'; refresh(); };
    img.onload = () => {
      if (img.width !== motion.size*8 || img.height !== motion.size*9) return img.onerror();
      const sheet = game.textures.addSpriteSheet(HERO_SHEET,img,{frameWidth:motion.size,frameHeight:motion.size});
      sheet.setFilter(Phaser.Textures.FilterMode.LINEAR);
      status = 'ready';
      refresh();
    };
    img.src = import.meta.env.BASE_URL+'assets/redbok-v02.webp';
  }
  for (const button of buttons) button.onclick = () => {
    chosen = button.value;
    setHeroStyle(chosen);
    if (chosen === 'model' && ['idle','failed'].includes(status)) load();
    else refresh();
    button.blur();
  };
  refresh();
  game.events.on('poststep', () => {
    const visible = game.scene.isActive('World') || game.scene.isActive('Battle');
    if (panel.hidden === visible) panel.hidden = !visible;
    if (visible && chosen === 'model' && status === 'idle') load();
  });
}
