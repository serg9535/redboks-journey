import motion from '../data/redbokMotion.json' with { type: 'json' };
import { placeHat } from './hats.js';
import { fitSprite } from './theme.js';

export { motion };
export const HERO_SHEET = 'redbok-v02';
const lengths = Object.fromEntries(Object.entries(motion.clips).map(([name,clip]) =>
  [name,clip.reduce((sum,[,ms])=>sum+ms,0)]));

export function sampleClip(clip, milliseconds) {
  let phase = milliseconds % lengths[clip];
  for (const [name,duration] of motion.clips[clip]) {
    if (phase < duration) return name;
    phase -= duration;
  }
  return motion.clips[clip][0][0];
}

export function mapPose(direction, distanceLeft, elapsed) {
  if (distanceLeft === null) return sampleClip(direction+'-idle',elapsed);
  // One whole cycle belongs to a single tile, independent of rendering speed.
  const progress = Math.max(0,Math.min(.999,1-distanceLeft));
  return sampleClip(direction+'-walk',progress*motion.stepMs);
}

// Preserve the pixel actor as the owner of the tween, camera, collisions and furniture.
// The model samples that transform after the tween, with its own projected foot and hat anchors.
export function attachHero(scene, { world = false, size, tileSize }) {
  const player = scene.player;
  const model = scene.add.image(player.x,player.y,'redbok_00').setVisible(false);
  if (world) scene.worldLayer.add(model.setDepth(player.depth));
  scene.model = model;
  let elapsed = 0, lastState;
  function paint(time, delta) {
    const seat = world && scene.seatedFurniture;
    const direction = world && !seat ? scene.heroDirection : 'front';
    const hat = world ? scene.hat : scene.playerHat;
    const scale = world ? scene.characterScales.player : 1;
    const state = world ? direction : player.texture.key;
    elapsed = state === lastState ? elapsed + delta : 0;
    lastState = state;
    const active = Boolean(scene.game.useModel);
    player.setVisible(!active);
    model.setVisible(active);
    if (world) scene.playerShadow.setScale(active ? scale : 1);
    const sitting = seat && seat.id !== 'bed';
    const sx = sitting ? .83 : 1, sy = sitting ? .72 : 1;
    if (!active) {
      placeHat(hat,player,scale*sx,scale*sy);
      return;
    }
    let pose;
    if (world) {
      let remaining = null;
      if (scene.isMoving) {
        const goal = scene.tileCenter(scene.playerTile);
        remaining = Math.hypot(player.x-goal.x,player.y-goal.y)/tileSize;
      }
      pose = mapPose(direction,remaining,elapsed);
    } else if (state === 'redbok_08') pose = 'surprise';
    else if (state === 'redbok_09') pose = 'sad';
    else if (state === 'redbok_10' && elapsed < lengths.joy) pose = sampleClip('joy',elapsed);
    else pose = sampleClip('front-idle',elapsed);

    const [frame,hx,hy,roll] = motion.sockets[pose];
    if (model.pose !== pose) {
      model.setTexture(HERO_SHEET,frame);
      model.pose = pose;
    }
    fitSprite(model,size*scale*motion.field/motion.baseField);
    model.setScale(model.scaleX*sx,model.scaleY*sy);
    const offset = seat ? 0 : (world ? 22 : 95) - (motion.floor-.5)*model.displayHeight;
    model.setPosition(player.x,player.y+offset).setRotation(player.rotation);
    if (hat) {
      const x=(hx-.5)*model.displayWidth, y=(hy-.5)*model.displayHeight;
      const cos=Math.cos(model.rotation), sin=Math.sin(model.rotation);
      hat.setPosition(model.x+x*cos-y*sin,model.y+x*sin+y*cos)
        .setRotation(model.rotation+roll).setScale(scale*sx*(direction==='left' ? -1 : 1),scale*sy);
    }
  }
  scene.events.on('postupdate',paint);
  scene.events.once('shutdown',()=>scene.events.off('postupdate',paint));
}
