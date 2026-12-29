import { BIOME_ART, biomePlan, density, paintBiome } from './biomePlan.js';
import { installMist } from './atmosphericMist.js';

const sheetKey = key => 'map-biome-' + key;
const GROUND = 'biome-ground';
const frameWidth = 128, frameHeight = 160;

export function loadBiomeView(scene) {
  const key = scene.locationKey;
  if (!Object.hasOwn(BIOME_ART, key)) return;
  // Only World uses these sheets, and only to bake the ground. Keep the
  // current one for battle returns without accumulating 21 decoded atlases.
  for (const other of Object.keys(BIOME_ART)) {
    if (other !== key && scene.textures.exists(sheetKey(other))) scene.textures.remove(sheetKey(other));
  }
  if (scene.textures.exists(sheetKey(key))) return;
  scene.load.setBaseURL(import.meta.env?.BASE_URL ?? '/');
  scene.load.spritesheet(sheetKey(key), 'assets/map-2.5d/' + key + '.webp', { frameWidth, frameHeight });
}

// Compose in foot order only once, behind all interactive objects. Terrain
// and props share one world image. Fog, weather and actor depths stay intact.
function build(scene, sheet, linearFilter) {
  const plan = biomePlan(scene.locationKey, scene.layout, scene.mapVariant, scene.doors);
  const texture = scene.textures.createCanvas(GROUND, plan.width*density, plan.height*density);
  if (!texture) return null;
  scene.events.once('shutdown', () => scene.textures.remove(GROUND));
  texture.setFilter(linearFilter);
  const ctx = texture.getContext();
  paintBiome(plan, texture.imageData.data);
  ctx.putImageData(texture.imageData, 0, 0);
  ctx.save();
  ctx.scale(density, density);
  for (const {x, y, frame, scale} of plan.props) {
    const f = sheet.get(frame);
    // The final row contains flat brush strokes centred on the floor.
    // All raised miniatures share a contact point 10 units above the base.
    ctx.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight,
      x-32*scale, y-(frame >= 16 ? 40 : 70)*scale, 64*scale, 80*scale);
  }
  ctx.restore();
  texture.refresh();
  const image = scene.add.image(0, 0, GROUND).setOrigin(0).setDisplaySize(plan.width, plan.height);
  scene.worldLayer.add(image);
  return image;
}

export function installBiomeView(scene, linearFilter) {
  const key = scene.locationKey;
  if (!Object.hasOwn(BIOME_ART, key) || !scene.textures.exists(sheetKey(key))) return;
  const sheet = scene.textures.get(sheetKey(key));
  if (!sheet?.has(0) || !sheet.has(19) ||
      sheet.source?.[0]?.width !== 4*frameWidth || sheet.source[0].height !== 5*frameHeight) return;

  const syncMist = installMist(scene, linearFilter);
  let ground, active = false, failed = false;
  function paint() {
    if (failed) return;
    const enabled = !!scene.game.useModel;
    if (enabled !== active) {
      if (!ground) {
        try {
          ground = build(scene, sheet, linearFilter);
        } catch (error) {
          console.warn('Using pixel map after terrain texture failure', error);
        }
        if (!ground) {
          failed = true;
          return;
        }
      }
      ground.setVisible(enabled);
      scene.mapBackground.setVisible(!enabled);
      scene.cameras.main.setBackgroundColor(enabled ? BIOME_ART[key].edge : scene.location.palette.edge);
      active = enabled;
    }
    // OPEN replaces the pixel walls, including while 2.5D is selected.
    if (scene.walls.visible === enabled) scene.walls.setVisible(!enabled);
    syncMist(enabled);
  }
  paint();
  scene.events.on('postupdate', paint);
  scene.events.once('shutdown', () => {
    scene.events.off('postupdate', paint);
  });
}
