import Phaser from 'phaser';
import { WorldScene } from '../../src/scenes/WorldScene.js';
import { getLocation } from '../../src/data/locations.js';
import { TILE_SIZE, mapPixelSize } from '../../src/data/maps.js';
import { findPath } from '../../src/world/pathfinding.js';
import { drawHouseFloor, placeHouseFurniture } from '../../src/world/house.js';
import { addShadow, drawBackground, drawWalls } from '../../src/world/renderMap.js';
import { HATS, drawHat, placeHat } from '../../src/ui/hats.js';
import { fitSprite } from '../../src/ui/theme.js';

const { images, motion } = previewData;
const $ = id => document.getElementById(id);
const size = 62;
const width = 768, height = 512;
const prefs = { map: 'forest', mode: 'model', scale: 1, hat: '', zoom: 1 };
const directions = { left: [-1,0], right: [1,0], front: [0,1], back: [0,-1] };
const codes = { ArrowLeft:'left', ArrowRight:'right', ArrowDown:'front', ArrowUp:'back',
  KeyW:'back', KeyA:'left', KeyS:'front', KeyD:'right' };
const captions = { front:'Спереди', back:'Со спины', left:'Влево', right:'Вправо' };
const floor = motion.frames['front-rest-0'].feet[0][1];
const lengths = Object.fromEntries(Object.entries(motion.clips).map(([k, frames]) =>
  [k, frames.reduce((sum, [, ms]) => sum + ms, 0)]));
let scene, held;

function frame(clip, ms) {
  let t = ms % lengths[clip];
  for (const [name, duration] of motion.clips[clip]) {
    if (t < duration) return name;
    t -= duration;
  }
  return motion.clips[clip][0][0];
}

function paintHat(ctx, id, span) {
  drawHat({
    fillStyle(color, alpha) { ctx.fillStyle = '#'+color.toString(16).padStart(6,'0'); ctx.globalAlpha = alpha; return this; },
    fillRect(...args) { ctx.fillRect(...args); return this; },
  }, id, span);
}

class Walk extends WorldScene {
  init() {
    super.init({biomeKey:prefs.map});
    this.locationKey = prefs.map;
    this.direction = 'front';
    this.action = this.queued = held = null;
    this.elapsed = 0;
    this.seatedFurniture = null;
    this.furnitureActions = [];
    this.furnitureDragging = false;
    this.monsters = this.npcs = this.chests = this.doors = this.plots = [];
    this.stations = this.portals = this.treasures = this.pickables = [];
    this.characterScales.player = prefs.scale;
  }

  preload() {
    for (const [key, src] of Object.entries(images)) {
      if (!this.textures.exists(key)) this.load.image(key, src);
    }
  }

  create() {
    const {map, palette, background, words} = getLocation(prefs.map, 0);
    this.layout = map.layout;
    this.mapSize = mapPixelSize(map.layout);
    this.worldLayer = this.add.layer();
    this.uiLayer = this.add.layer();
    this.playerTile = map.furniture ? {...map.playerStart} : {col:11,row:11};
    if (map.furniture) drawHouseFloor(this, this.mapSize.width, this.mapSize.height, map.floor);
    else drawBackground(this, this.worldLayer, background, this.mapSize.width, this.mapSize.height);
    drawWalls(this, this.worldLayer, map.layout, palette);
    if (map.furniture) this.walkLayout = placeHouseFurniture(this, map);
    else {
      this.walkLayout = map.layout.slice();
      for (const [i,tile] of map.monsterTiles.entries()) {
        this.placeCharacter(words[i].sprite, tile);
        const row = [...this.walkLayout[tile.row]];
        row[tile.col] = '#';
        this.walkLayout[tile.row] = row.join('');
      }
    }
    const {x,y} = this.tileCenter(this.playerTile);
    this.playerShadow = addShadow(this, this.worldLayer, x, y+20, 38);
    // The existing step tween and house code own this transform.
    this.player = fitSprite(this.add.image(x,y,'redbok_00'), size*prefs.scale).setVisible(false);
    this.old = this.add.image(x,y,'redbok_00').setDepth(3);
    this.hero = this.add.image(x,y,'front-rest-0').setDepth(3);
    this.hats = [this.add.graphics().setDepth(4), this.add.graphics().setDepth(4)];
    this.worldLayer.add([this.old,this.hero,...this.hats]);
    this.twin = this.cameras.add(0,0,width,height);
    this.uiCamera = this.cameras.add(0,0,width,height);
    this.uiCamera.ignore(this.worldLayer);
    for (const camera of [this.cameras.main,this.twin]) camera.ignore(this.uiLayer);
    this.changeMode();
    this.refreshHat();
    this.input.on('pointerdown', (p, over) => this.gestures.down(p, !over.length, prefs.zoom));
    this.input.on('pointerup', (p, over) => {
      if (!this.gestures.up(p, !over.length) || this.furnitureDragging) return;
      this.closeFurnitureActions();
      this.standFromFurniture();
      const cam = prefs.mode==='both' && p.x>=width/2 ? this.twin : this.cameras.main;
      const point = cam.getWorldPoint(p.x,p.y);
      const to = {col:Math.floor(point.x/TILE_SIZE),row:Math.floor(point.y/TILE_SIZE)};
      const path = findPath(this.walkLayout, this.playerTile, to);
      if (path) {
        this.pendingPath = path;
        this.queued = null;
        this.action = null;
        const goal = this.tileCenter(to);
        const ring = this.add.circle(goal.x,goal.y,13,0xfffdcc,.28).setDepth(1.3).setStrokeStyle(2,0xfffdcc);
        this.worldLayer.add(ring);
        this.tweens.add({targets:ring,scale:1.55,alpha:0,duration:450,onComplete:()=>ring.destroy()});
      }
    });
    this.input.on('pointerupoutside', () => this.gestures.reset());
    this.input.on('wheel', (p,over,dx,dy) => this.zoom(prefs.zoom*Math.exp(-dy*.001)));
    this.events.once('shutdown', () => { scene = null; });
    scene = this;
    this.paint();
    $('loading').hidden = true;
    $('controls').disabled = false;
    document.body.dataset.map = prefs.map;
  }

  // Keep the actual 160 ms tween and collision rules. There are no battles or saves here.
  saveJourney() {}

  changeMode() {
    const both = prefs.mode==='both';
    for (const actor of [this.old,this.hero,...this.hats]) actor.cameraFilter = 0;
    const main = this.cameras.main;
    main.setViewport(0,0,both ? width/2 : width,height);
    this.twin.setVisible(both).setViewport(width/2,0,width/2,height);
    main.ignore(prefs.mode==='model' ? [this.old,this.hats[0]] : [this.hero,this.hats[1]]);
    this.twin.ignore([this.old,this.hats[0]]);
    $('stage').classList.toggle('split',both);
    this.zoom(prefs.zoom);
  }

  zoom(value) {
    prefs.zoom = Math.max(.75, Math.min(1.85, value));
    for (const cam of [this.cameras.main,this.twin]) {
      cam.setZoom((prefs.map==='forest' ? 1.65 : 1.36)*prefs.zoom);
    }
    this.follow();
  }

  follow() {
    for (const cam of [this.cameras.main,this.twin]) {
      const center = (value, world, pixels) => {
        const margin = pixels/(2*cam.zoom);
        return margin*2>=world ? world/2 : Math.max(margin,Math.min(world-margin,value));
      };
      cam.centerOn(center(this.player.x,this.mapSize.width,cam.width),
        center(this.player.y,this.mapSize.height,cam.height));
    }
  }

  refreshHat() {
    for (const hat of this.hats) drawHat(hat.clear(), prefs.hat, 30);
  }

  playWalkAnimation() {
    // WorldScene sets flipX for pixel art before calling this method.
    this.player.setFlipX(false);
    this.start = {x:this.player.x,y:this.player.y};
    this.elapsed = 0;
  }

  go(direction) {
    const before = this.direction;
    this.direction = direction;
    this.action = null;
    super.attemptMove(...directions[direction]);
    if (before!==direction) this.elapsed=0;
  }

  gesture(name) {
    if (this.isMoving || this.furnitureDragging) return;
    this.standFromFurniture();
    this.closeFurnitureActions();
    this.pendingPath = [];
    this.direction = 'front';
    this.action = name;
    this.elapsed = 0;
  }

  update(time, delta) {
    const pinch = this.gestures.pinchZoom();
    if (pinch!==null) this.zoom(pinch);
    if (!this.isMoving && !this.furnitureDragging) {
      const manual = this.queued || held;
      if (manual) {
        this.pendingPath = [];
        this.queued = null;
        this.go(manual);
      } else if (this.pendingPath.length) {
        const {col,row} = this.pendingPath.shift();
        this.go(col<this.playerTile.col ? 'left' : col>this.playerTile.col ? 'right' :
          row<this.playerTile.row ? 'back' : 'front');
      }
    }
    if (!this.isMoving) this.elapsed+=delta;
    if (this.action && this.elapsed>=lengths[this.action]) {
      this.action = null;
      this.elapsed = 0;
    }
    this.follow();
    this.paint();
  }

  paint() {
    const {player, old, hero, seatedFurniture: seat, isMoving: walking} = this;
    const dir = seat ? 'front' : this.direction;
    const action = seat ? null : this.action;
    const progress = walking ? Math.min(.999, Math.hypot(player.x-this.start.x, player.y-this.start.y)/TILE_SIZE) : 0;
    const clip = action || dir+(walking ? '-walk' : '-idle');
    const key = frame(clip, walking ? progress*motion.stepMs : this.elapsed);
    const pose = motion.frames[key];
    const phase = Math.floor(progress*4);
    const pixel = action==='joy' ? 'redbok_10' : dir==='back'
      ? (walking ? 'redbok_back_walk_0'+phase : 'redbok_back_00') : 'redbok_0'+phase;
    const scale = prefs.scale;
    const sitting = seat && seat.id!=='bed';
    const sx = sitting ? .83 : 1, sy = sitting ? .72 : 1;
    const extent = size*scale;
    const fit = (sprite, texture, span, anchor) => {
      fitSprite(sprite.setTexture(texture),span);
      sprite.setScale(sprite.scaleX*sx,sprite.scaleY*sy);
      sprite.setPosition(player.x, seat ? player.y : player.y+22-anchor*sprite.displayHeight);
      sprite.setAngle(player.angle);
    };
    fit(old, pixel, extent, .45);
    old.setFlipX(dir==='right');
    fit(hero, key, extent*motion.field/motion.baseField, floor-.5);
    hero.setFlipX(false);
    const [hx,hy,roll] = pose.hat;
    const [legacy,hat] = this.hats;
    placeHat(legacy,old,scale*sx,scale*sy);
    const mount = (g,image,x,y,angle,mirror) => {
      const a = image.rotation;
      g.setPosition(image.x+x*Math.cos(a)-y*Math.sin(a),image.y+x*Math.sin(a)+y*Math.cos(a))
        .setRotation(a+angle).setScale(scale*sx*(mirror?-1:1),scale*sy);
    };
    mount(hat,hero,(hx-.5)*hero.displayWidth,(hy-.5)*hero.displayHeight,roll,dir==='left');
    this.playerShadow.setScale(scale*(1-.5*pose.lift)).setAlpha(1-.8*pose.lift);
    $('pad').hidden = this.furnitureActions.length > 0;
    const state = seat ? (seat.id==='bed' ? 'Отдых' : 'Сидит') :
      action==='joy' ? 'Радость' : action==='wave' ? 'Спокойной ночи' :
      captions[dir] + (walking ? ' · '+(phase+1)+'/4' : '');
    if ($('pose').textContent!==state) $('pose').textContent=state;
    const portrait = $('portrait');
    if (portrait.dataset.key!==key || portrait.dataset.hat!==prefs.hat) {
      const ctx = portrait.getContext('2d');
      ctx.clearRect(0,0,320,320);
      ctx.drawImage(hero.texture.getSourceImage(),20,40,280,280);
      ctx.save();
      ctx.translate(20+hx*280,40+hy*280);
      ctx.rotate(roll);
      if (dir==='left') ctx.scale(-1,1);
      paintHat(ctx, prefs.hat, 30*280/(size*motion.field/motion.baseField));
      ctx.restore();
      portrait.dataset.key=key;
      portrait.dataset.hat=prefs.hat;
    }
  }
}

function select(group,id) {
  for (const b of $(group).querySelectorAll('button')) b.setAttribute('aria-pressed', b.value===id);
}
for (const {id,ru} of HATS) {
  const b=document.createElement('button');
  const canvas=document.createElement('canvas');
  canvas.width=96; canvas.height=72;
  const ctx=canvas.getContext('2d');
  ctx.translate(48,62);
  paintHat(ctx,id,62);
  b.value=id; b.title=ru; b.setAttribute('aria-label',ru);
  b.append(canvas); $('hats').append(b);
}
for (const [group,prop] of [['places','map'],['modes','mode'],['hats','hat']]) {
  select(group,prefs[prop]);
  $(group).onclick=e=>{
    const button=e.target.closest('button');
    if (!button || !scene || prefs[prop]===button.value) return;
    prefs[prop]=button.value;
    select(group,button.value);
    if (prop==='map') {prefs.zoom=1; scene.scene.restart();}
    else if (prop==='hat') {scene.refreshHat(); $('hat-name').textContent=button.title;}
    else scene.changeMode();
  };
}
function adjust() {
  prefs.scale=Number($('size').value)/100;
  $('percent').textContent=$('size').value+'%';
  if (!scene) return;
  scene.standFromFurniture();
  scene.characterScales.player=prefs.scale;
  scene.setPlayerFrame('redbok_00');
}
$('size').oninput=adjust;
$('reset').onclick=()=>{ $('size').value=100; adjust(); scene?.zoom(1); };
for (const id of ['joy','wave']) $(id).onclick=()=>scene?.gesture(id);
$('plus').onclick=()=>scene?.zoom(prefs.zoom*1.14);
$('minus').onclick=()=>scene?.zoom(prefs.zoom/1.14);
function steer(direction) {
  if (!scene) return;
  held=scene.queued=direction;
}
for (const b of $('pad').querySelectorAll('button')) {
  b.onpointerdown=e=>{ b.setPointerCapture(e.pointerId); steer(b.value); };
  b.onlostpointercapture=()=>{held=null;};
  b.onclick=e=>{ if (!e.detail && scene) scene.queued=b.value; };
}
window.addEventListener('keydown',e=>{
  if (e.ctrlKey || e.metaKey || e.altKey || (e.target.type==='range' && e.code.startsWith('Arrow'))) return;
  if (codes[e.code]) {
    e.preventDefault();
    if (!e.repeat) steer(codes[e.code]);
  }
});
window.addEventListener('keyup',e=>{ if (held===codes[e.code]) held=null; });
window.addEventListener('blur',()=>{held=null; if (scene) scene.queued=null;});
new Phaser.Game({
  type:Phaser.CANVAS, parent:'world', backgroundColor:'#382738', banner:false,
  scale:{width,height,mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},
  input:{activePointers:2,keyboard:false}, audio:{noAudio:true}, loader:{maxParallelDownloads:200},
  scene:[Walk],
});
