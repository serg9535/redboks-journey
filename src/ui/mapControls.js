import { playUiEffect } from './gameAudio.js';
// Phaser FIT leaves room beside a phone in landscape and above/below in portrait.
// Reuse the scene's buttons and movement logic. The original HUD stays on larger screens.
export function mountMapControls(scene) {
  const { game, touch, mapButtons } = scene;
  const root = document.createElement('div');
  root.id = 'map-controls';
  root.innerHTML = '<nav aria-label="Действия на карте"></nav><div class="movement"><div class="zoom"></div><div class="directions"></div></div>';
  const [menu, movement] = root.children;
  const [zoom, arrows] = movement.children;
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
    if (control.compactOnRail) item.dataset.compact = '';
    item.onclick = () => {
      if (available() && control.enabled) {
        playUiEffect();
        scene.closeFurnitureActions();
        control.onClick();
      }
    };
    buttons.push([control,item]);
  }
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
    item.onlostpointercapture = () => touch.reset();
    item.onclick = event => { if (!event.detail && available()) step(); };
  }
  document.body.append(root);
  let layout = '';
  function resize() {
    const rect = game.canvas.getBoundingClientRect();
    const parent = game.canvas.parentElement.getBoundingClientRect();
    const side = Math.floor((parent.width - rect.width)/2);
    const gap = Math.floor((parent.height - rect.height)/2);
    layout = rect.width >= 940 ? '' : side >= 154 ? 'wide' : gap >= 172 ? 'tall' : '';
    root.className = layout;
    root.style.setProperty('--room', (layout==='wide' ? side : gap)+'px');
    for (const [control] of buttons) control.setVisible(!layout);
    scene.zoomCaption.setVisible(!layout);
    touch.setVisible(!layout);
    refresh();
  }
  function refresh() {
    const hidden = !layout || !scene.scene.isActive() || scene.modalOpen || game.isPaused;
    if (root.hidden !== hidden) root.hidden = hidden;
    if (hidden) return;
    for (const [control,item] of buttons) {
      if (item.textContent!==control.label.text) item.textContent=control.label.text;
      if (item.className!==control.variant) item.className=control.variant;
      if (item.disabled===control.enabled) item.disabled=!control.enabled;
    }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(game.canvas);
  observer.observe(game.canvas.parentElement);
  resize();
  scene.events.on('postupdate',refresh);
  scene.events.on('resume',refresh);
  const pause = () => {root.hidden=true;touch.reset();};
  scene.events.on('pause', pause);
  scene.events.once('shutdown',()=>{
    scene.events.off('postupdate',refresh);
    scene.events.off('pause',pause);
    scene.events.off('resume',refresh);
    observer.disconnect();
    root.remove();
  });
}
