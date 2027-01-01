import { playUiEffect } from './gameAudio.js';
import { getDevMode } from '../data/settings.js';

export function mountMapControls(scene) {
  const { game, touch, mapButtons } = scene;
  const dialog = document.getElementById('game-settings');
  const panel = document.getElementById('map-menu');
  const menu = panel.querySelector('nav');
  const zoom = panel.querySelector('.zoom');
  menu.replaceChildren();
  zoom.replaceChildren();
  const root = document.createElement('div');
  root.id = 'map-controls';
  root.innerHTML = '<div class="directions" aria-label="Движение"></div>';
  const arrows = root.firstElementChild;
  const scales = [scene.zoomOutBtn, scene.zoomResetBtn, scene.zoomInBtn];
  const buttons = [];
  function button(parent, label) {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = label;
    parent.append(item);
    return item;
  }
  const available = () => scene.scene.isActive() && !scene.modalOpen && !game.isPaused && !scene.furnitureDragging;
  for (const control of [...mapButtons, ...scales]) {
    const item = button(scales.includes(control) ? zoom : menu, control.label.text);
    control.setVisible(false);
    item.onclick = () => {
      if (!dialog.open || scene.modalOpen || !scene.scene.isActive() || !control.enabled || (control.devOnly && !getDevMode())) return;
      const close = document.getElementById('close-game-settings');
      if (close.hidden) return;
      const action = () => {
        if (available()) {
          playUiEffect();
          scene.closeFurnitureActions();
          control.onClick();
        }
      };
      dialog.addEventListener('close', action, { once: true });
      close.click();
      if (dialog.open) dialog.removeEventListener('close', action);
    };
    buttons.push([control,item]);
  }
  scene.zoomCaption.setVisible(false);
  touch.setVisible(false);
  for (const [label,alt,dCol,dRow] of [['↑','Вверх',0,-1],['←','Влево',-1,0],['↓','Вниз',0,1],['→','Вправо',1,0]]) {
    const item = button(arrows, label);
    item.setAttribute('aria-label',alt);
    const step = () => {
      scene.pendingPath = [];
      scene.trackedMonster = null;
      if (!scene.isMoving) scene.attemptMove(dCol,dRow);
    };
    item.onpointerdown = event => {
      if (!available() || touch.direction) return;
      item.setPointerCapture(event.pointerId);
      touch.direction = {dCol,dRow};
      step();
    };
    item.onlostpointercapture = item.onpointercancel = item.onpointerup = () => touch.reset();
    item.onclick = event => { if (!event.detail && available()) step(); };
  }
  document.body.append(root);
  function refresh() {
    const blocked = !scene.scene.isActive() || scene.modalOpen;
    panel.hidden = blocked;
    root.hidden = blocked || game.isPaused || dialog.open;
    for (const [control,item] of buttons) {
      item.hidden = Boolean(control.devOnly && !getDevMode());
      if (item.textContent!==control.label.text) item.textContent=control.label.text;
      if (item.className!==control.variant) item.className=control.variant;
      if (item.disabled===control.enabled) item.disabled=!control.enabled;
    }
  }
  function pause() {root.hidden=true;touch.reset();}
  const gear = document.getElementById('open-game-settings');
  gear.addEventListener('click', refresh);
  game.events.on('pause', pause);
  game.events.on('resume', refresh);
  scene.events.on('postupdate', refresh);
  scene.events.on('resume', refresh);
  const scenePause = () => { pause(); panel.hidden=true; };
  scene.events.on('pause', scenePause);
  scene.events.once('shutdown',()=>{
    scene.events.off('postupdate',refresh);
    scene.events.off('resume',refresh);
    scene.events.off('pause',scenePause);
    game.events.off('pause',pause);
    game.events.off('resume',refresh);
    gear.removeEventListener('click',refresh);
    panel.hidden=true;
    menu.replaceChildren();zoom.replaceChildren();
    root.remove();
  });
  refresh();
}
