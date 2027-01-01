export const BASE_WIDTH = 960;
export const BASE_HEIGHT = 640;

// Landscape and portrait get more visible world, not stretched sprites.
export function worldViewportSize(width, height) {
  if (!(width > 0 && height > 0)) return [BASE_WIDTH, BASE_HEIGHT];
  const aspect = width / height;
  return aspect >= BASE_WIDTH / BASE_HEIGHT
    ? [Math.min(2400, Math.round(BASE_HEIGHT * aspect)), BASE_HEIGHT]
    : [BASE_WIDTH, Math.min(2400, Math.round(BASE_WIDTH / aspect))];
}

function setSize(game, width, height) {
  if (game.scale.width !== width || game.scale.height !== height) game.scale.setGameSize(width, height);
}

export function expandWorld(game) {
  document.body.classList.add("expanded-game");
  const box = game.canvas.parentElement.getBoundingClientRect();
  setSize(game, ...worldViewportSize(box.width, box.height));
}

export function restoreFixedViewport(game) {
  document.body.classList.remove("expanded-game");
  setSize(game, BASE_WIDTH, BASE_HEIGHT);
}

export function mountWorldViewport(scene) {
  let pending = true;
  const refresh = () => {
    if (!pending || !scene.scene.isActive() || scene.modalOpen || scene.viewportSuspended || scene.game.isPaused) return;
    pending = false;
    expandWorld(scene.game);
    const { width, height } = scene.scale;
    if (scene.worldCamera.width === width && scene.worldCamera.height === height) return;
    scene.cameras.main.setSize(width, height);
    scene.uiCamera.setSize(width, height);
    scene.worldCamera.resize(width, height);
    scene.refreshZoomControls();
  };
  const invalidate = () => { pending = true; refresh(); };
  const resume = () => { scene.viewportSuspended = false; invalidate(); };
  const observer = new ResizeObserver(invalidate);
  observer.observe(scene.game.canvas.parentElement);
  scene.events.on('resume', resume);
  scene.game.events.on('resume', invalidate);
  scene.events.on('postupdate', refresh);
  scene.events.once('shutdown', () => {
    observer.disconnect();
    scene.events.off('resume', resume);
    scene.game.events.off('resume', invalidate);
    scene.events.off('postupdate', refresh);
    restoreFixedViewport(scene.game);
  });
}

// The combat coordinates and answer hit targets keep their 960x640 virtual frame.
// Expand only the camera and backdrop, centering the whole existing layout.
export function mountBattleViewport(scene) {
  // Headless Node scene adapters have no browser viewport; keep the virtual frame.
  if (typeof ResizeObserver === "undefined" || !scene.game.canvas?.parentElement) return;
  function refresh() {
    expandWorld(scene.game);
    const { width, height } = scene.scale;
    const x = (BASE_WIDTH - width) / 2, y = (BASE_HEIGHT - height) / 2;
    scene.cameras.main.setSize(width, height).setScroll(x, y);
    scene.battleBackground.setScale(Math.max(width / scene.battleBackground.width, height / scene.battleBackground.height));
    scene.battleDim.setPosition(x, y).setDisplaySize(width, height);
  }
  const observer = new ResizeObserver(refresh);
  observer.observe(scene.game.canvas.parentElement);
  refresh();
  scene.events.once('shutdown', () => {
    observer.disconnect();
    restoreFixedViewport(scene.game);
  });
}
