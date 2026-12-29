import { MAPS, TILE_SIZE } from '../data/maps.js';

// The two frames share a registration point. Only the fixed scenery is baked.
// Doors, loot, flowers, plots, residents and portals stay owned by WorldScene.
const EDGES = { village: 0x51362e, meadow: 0x20556a, garden: 0x493426 };
const sheetKey = key => 'map-peaceful-' + key;
const density = 1.5;

export function loadPeacefulView(scene) {
  const key = scene.locationKey;
  if (!Object.hasOwn(EDGES, key) || scene.textures.exists(sheetKey(key))) return;
  const { layout } = MAPS[key];
  scene.load.setBaseURL(import.meta.env.BASE_URL);
  scene.load.spritesheet(sheetKey(key), 'assets/map-2.5d/' + key + '.webp', {
    frameWidth: layout[0].length * TILE_SIZE * density,
    frameHeight: layout.length * TILE_SIZE * density,
    endFrame: 1,
  });
}

export function installPeacefulView(scene, linearFilter) {
  const key = scene.locationKey;
  const sheet = sheetKey(key);
  if (!Object.hasOwn(EDGES, key) || !scene.textures.exists(sheet)) return;
  const texture = scene.textures.get(sheet);
  const width = scene.layout[0].length * TILE_SIZE;
  const height = scene.layout.length * TILE_SIZE;
  if (!texture.has(0) || !texture.has(1) ||
      texture.source[0].width !== width * density || texture.source[0].height !== height * density * 2) return;
  texture.setFilter(linearFilter);
  const layers = [0, 1].map(frame => scene.add.image(0, 0, sheet, frame)
    .setOrigin(0).setDisplaySize(width, height).setDepth(frame).setVisible(false));
  scene.worldLayer.add(layers);

  let active = false;
  function paint() {
    const enabled = !!scene.game.useModel;
    if (active !== enabled) {
      layers.forEach(layer => layer.setVisible(enabled));
      scene.mapBackground.setVisible(!enabled);
      scene.cameras.main.setBackgroundColor(enabled ? EDGES[key] : scene.location.palette.edge);
      active = enabled;
    }
    // Unlocking the vault replaces the wall Graphics even without a style change.
    if (scene.walls.visible === enabled) scene.walls.setVisible(!enabled);
  }
  paint();
  scene.events.on('postupdate', paint);
  scene.events.once('shutdown', () => scene.events.off('postupdate', paint));
}
