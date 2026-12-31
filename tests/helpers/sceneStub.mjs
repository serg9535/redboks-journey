import { EventEmitter } from 'node:events';

class Display extends EventEmitter {
  constructor(scene, x, y) {
    super();
    Object.assign(this, { scene, x, y, active: true, visible: true, width: 100, height: 100, scaleX: 1, scaleY: 1 });
  }
  setScale(x, y=x) { this.scaleX=x; this.scaleY=y; return this; }
  setFlipX(value) { this.flipX=value; return this; }
  setVisible(value) { this.visible=value; return this; }
  setInteractive() { this.input = { enabled: true, hitArea: { setTo(){} } }; return this; }
  setPosition(x,y) { this.x=x; this.y=y; return this; }
  setX(x) { this.x=x; return this; }
  setSize(width,height) { this.width=width; this.height=height; return this; }
  setDisplaySize(w,h) { this.displayWidth=w; this.displayHeight=h; return this; }
  setTexture(key, name) {
    this.texture = { key };
    this.frame = { name };
    this.width = this.height = key.startsWith('character-model-') ? 160 : 100;
    return this;
  }
  setText(text) { this.text=text; return this; }
  destroy() { this.active=false; }
}
for (const fn of ['add','removeAll','setDepth','setOrigin','setY','setColor','setAlpha','setFillStyle','setAngle','arc','lineBetween','setTintFill',
  'clear','fillStyle','fillRoundedRect','fillRect','fillCircle','fillEllipse','fillTriangle','lineStyle',
  'strokeCircle','strokeRoundedRect','beginPath','moveTo','lineTo','strokePath','setRotation']) {
  Display.prototype[fn] = function() { return this; };
}

class Scene {
  constructor() {
    this.events = new EventEmitter();
    this.scale = {width:960,height:640};
    this.textures = { exists:()=>true, get:()=>({has:()=>true, setFilter(){}}) };
    this.game = { useModel:true, events:new EventEmitter() };
    this.buttons = [];
    this.images = [];
    this.tweens = { add: config => config.onComplete?.(), isTweening: () => false };
    this.add = {
      image: (x,y,key,frame) => {
        const image = new Display(this,x,y).setTexture(key,frame);
        this.images.push(image);
        return image;
      },
      existing: obj => this.buttons.push(obj),
      text: (x,y,text) => new Display(this,x,y).setText(text),
    };
    for (const kind of ['container','graphics','zone','rectangle','ellipse']) {
      this.add[kind] = (x,y) => new Display(this,x,y);
    }
    this.scene = { restart: data => { this.restart = data; } };
  }
}

export default {
  Scene, GameObjects: { Container: Display }, Textures: { FilterMode: { LINEAR:0 } },
  Utils: { Array: { GetRandom: entries => entries[0], Shuffle: entries => entries } },
  Math: { Clamp: (value,min,max) => Math.max(min, Math.min(max,value)), Linear: (a,b,t) => a+(b-a)*t },
};
