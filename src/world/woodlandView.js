import { contact, frameSize, groundScale, woodlandPlan, paintGround, footDepth, foliageAlpha } from './woodlandPlan.js';

const SHEET = 'map-woodland';
const GROUND = 'woodland-ground';
const MIST = 'woodland-mist';

export function loadWoodland(scene) {
  if (scene.locationKey !== 'forest' || scene.textures.exists(SHEET)) return;
  scene.load.setBaseURL(import.meta.env.BASE_URL);
  scene.load.spritesheet(SHEET, 'assets/map-2.5d/woodland.webp', {
    frameWidth: frameSize.width, frameHeight: frameSize.height,
  });
}

function drawSoil(texture, sheet, plan) {
  const ctx = texture.getContext();
  const data = texture.imageData;
  paintGround(plan, data.data);
  ctx.putImageData(data,0,0);
  ctx.save();
  ctx.scale(1/groundScale,1/groundScale);
  for (const {x,y,frame,scale} of plan.flecks) {
    const f = sheet.get(frame);
    ctx.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight,
      x-48*scale, y-contact*scale, 96*scale, 120*scale);
  }
  ctx.restore();
  texture.refresh();
}

// Two texels per tile. Linear sampling softens the frontier while keeping the
// centre of each cell at the exact alpha computed by FogOfWar (including fades).
function drawMist(texture, tiles) {
  const {data,width} = texture.imageData;
  tiles.forEach((row,r) => row.forEach(({alpha},c) => {
    const k = (r*2*width+c*2)*4;
    for (let j=k; j<=k+width*4; j+=width*4) {
      data[j] = data[j+4] = 36;
      data[j+1] = data[j+5] = 56;
      data[j+2] = data[j+6] = 69;
      data[j+3] = data[j+7] = Math.round(alpha*255);
    }
  }));
  texture.getContext().putImageData(texture.imageData,0,0);
  texture.refresh();
}

function setDepth(obj, depth) {
  if (obj && obj.depth !== depth) obj.setDepth(depth);
}

function sortActors(scene, height, enabled) {
  const actors = [];
  function place(image, foot, halfWidth, pixelDepth, hat, hatDepth) {
    const depth = footDepth(foot,height);
    setDepth(image, enabled ? depth : pixelDepth);
    setDepth(hat, enabled ? depth+.0001 : hatDepth);
    actors.push({x:image.x, y:foot, halfWidth});
  }
  place(scene.model, scene.player.y+22, 21*scene.characterScales.player, 3, scene.hat, 3.1);
  if (scene.pet) place(scene.pet, scene.pet.y+12, 16, 2.9);
  for (const m of scene.monsters) {
    place(m.image, m.image.y+19, m.image.displayWidth*.4, 2);
  }
  if (scene.boss) {
    const {image,crown,tile} = scene.boss;
    place(image,scene.tileCenter(tile).y+19,image.displayWidth*.44,2,crown,2.5);
  }
  return actors;
}

// Install after attachHero so postupdate reads the painted pose for this frame.
// This view never creates input targets. All art is on the world camera.
export function installWoodland(scene, linearFilter) {
  if (scene.locationKey !== 'forest' || !scene.textures.exists(SHEET)) return;
  const sheet = scene.textures.get(SHEET);
  if (!sheet.has(23)) return;
  sheet.setFilter(linearFilter);
  let objects, fringe, mist, lastRevision, height;
  let active = false;
  function build() {
    // The closed magic door is already an entrance, with its own graphic.
    // Opening it changes collision and the pixel walls, never the planting.
    const plan = woodlandPlan(scene.layout,scene.mapVariant,scene.doors);
    height = plan.height;
    const ground = scene.textures.createCanvas(GROUND,plan.width/groundScale,height/groundScale);
    ground.setFilter(linearFilter);
    drawSoil(ground,sheet,plan);
    mist = scene.textures.createCanvas(MIST,scene.layout[0].length*2,scene.layout.length*2);
    mist.setFilter(linearFilter);
    objects = [
      scene.add.image(0,0,GROUND).setOrigin(0).setDisplaySize(plan.width,height),
      scene.add.image(0,0,MIST).setOrigin(0).setDisplaySize(plan.width,height).setDepth(5),
    ];
    fringe = [];
    for (const prop of plan.props) {
      const image = scene.add.image(prop.x,prop.y,SHEET,prop.frame)
        .setOrigin(.5,contact/120).setScale(prop.scale/2).setDepth(prop.depth);
      // The camera has a margin outside the map. Keep silhouettes inside
      // the same bounds as the fog, also when the whole map fits on screen.
      const left = Math.max(0,96-2*prop.x/prop.scale);
      const top = Math.max(0,208-2*prop.y/prop.scale);
      const right = Math.min(192,96+2*(plan.width-prop.x)/prop.scale);
      const bottom = Math.min(240,208+2*(height-prop.y)/prop.scale);
      if (left || top || right<192 || bottom<240) {
        image.setCrop(left,top,right-left,bottom-top);
      }
      objects.push(image);
      if (prop.fringe) fringe.push({image,prop});
    }
    scene.worldLayer.add(objects);
  }
  function paint() {
    const enabled = !!scene.game.useModel;
    if (enabled !== active) {
      if (!objects) build();
      for (const obj of objects) obj.setVisible(enabled);
      scene.mapBackground.setVisible(!enabled);
      scene.cameras.main.setBackgroundColor(enabled ? 0x253d44 : scene.location.palette.edge);
      scene.fog.graphics.setVisible(!enabled);
      if (!enabled) sortActors(scene,height,false);
      active = enabled;
    }
    // OPEN replaces the wall Graphics even while the model view is active.
    scene.walls.setVisible(!enabled);
    if (!active) return;
    if (lastRevision !== scene.fog.revision) {
      drawMist(mist,scene.fog.tiles);
      lastRevision = scene.fog.revision;
    }
    const actors = sortActors(scene,height,true);
    for (const {image,prop} of fringe) image.setAlpha(foliageAlpha(prop,actors));
  }
  scene.events.on('postupdate',paint);
  scene.events.once('shutdown',() => {
    scene.events.off('postupdate',paint);
    if (objects) {
      scene.textures.remove(GROUND);
      scene.textures.remove(MIST);
    }
  });
}
