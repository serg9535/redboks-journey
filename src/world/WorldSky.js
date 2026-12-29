import { advanceWorldClock, worldSky, OUTDOOR_CLOCK_KEYS } from '../data/worldClock.js';
import { getWorldClock, saveWorldClock } from '../data/progress.js';
import { outlinedTextStyle,COLORS } from '../ui/theme.js';

// Map-only overlay in the world camera. The separate HUD/controls remain bright.
// Only a few dozen simple graphics strokes for weather, no new physics/particles.
export class WorldSky {
 constructor(scene,width,height){
  this.scene=scene;this.width=width;this.height=height;this.elapsed=getWorldClock();this.savedAt=this.elapsed;this.lastSky='';
  this.shade=scene.add.rectangle(0,0,width,height,0xffffff,0).setOrigin(0).setDepth(41);
  this.weather=scene.add.graphics().setDepth(42);
  scene.worldLayer.add([this.shade,this.weather]);
  this.label=scene.add.text(18,70,'',outlinedTextStyle(18,COLORS.cream,{backgroundColor:'#302945bb',padding:{x:6,y:3}})).setDepth(12);
  scene.uiLayer.add(this.label);
  this.tick(0);
  this.save=()=>saveWorldClock(this.elapsed);
  scene.events.on('pause',this.save);
  scene.events.once('shutdown',()=>{scene.events.off('pause',this.save);this.save();});
 }
 tick(delta){
   this.elapsed=advanceWorldClock(this.elapsed,delta);
   if(Math.abs(this.elapsed-this.savedAt)>=5000){saveWorldClock(this.elapsed);this.savedAt=this.elapsed;}
   const sky=worldSky(this.elapsed);const key=sky.word+'/'+sky.weather;
   if(key!==this.lastSky){
     this.shade.setFillStyle(sky.color,sky.alpha);
     this.label.setText(sky.ru+' · '+sky.word.toUpperCase()+' / '+sky.weatherRu);
     this.lastSky=key;
   }
   this.weather.clear();
   const t=this.elapsed/1000;
   if(sky.weather==='rain'){
     this.weather.lineStyle(2,0xa9d9ff,.5);
     for(let i=0;i<80;i++){
       const x=(i*149-17*t+this.width*10)%this.width;
       const y=(i*83+130*t)%this.height;
       this.weather.lineBetween(x,y,x-5,y+18);
     }
   }else if(sky.weather==='wind'){
     this.weather.lineStyle(2,0xefecdc,.34);
     for(let i=0;i<30;i++){
       const x=(i*151+42*t)%this.width,y=(i*97)%this.height;
       this.weather.lineBetween(x,y,x+22,y-4);
     }
   }else if(sky.weather==='cloud'){
     this.weather.fillStyle(0xdce9ed,.07);
     for(let i=0;i<12;i++){
       const x=(i*257+10*t)%this.width,y=(i*153)%this.height;
       this.weather.fillEllipse(x,y,180,48);
     }
   }
 }
}
export const createWorldSky=(scene,w,h)=>OUTDOOR_CLOCK_KEYS.has(scene.locationKey)?new WorldSky(scene,w,h):null;
