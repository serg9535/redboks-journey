import { StoryScene } from './StoryScene.js';
import { breakfast } from '../data/breakfast.js';
import { COLORS, outlinedTextStyle } from '../ui/theme.js';

const key = name => 'breakfast-'+name;
const pours = Array.from({length:9},(_,i)=>'pour'+i);
const faces = ['front-rest-0','front-rest-2','front-blink','wave-0','wave-1','wave-2','wave-3','wave-4'];

export class BreakfastScene extends StoryScene {
  constructor() {
    super('Breakfast',breakfast);
    this.replayLabel = 'Ещё раз';
    this.finalCaption = 'Спасибо за завтрак!';
  }

  assets() {
    const {crop} = this.state;
    return [
      ['bedtime',['sprout',...faces],['sprout','redbok']],
      ['breakfast',['kitchen','cup','milk','foam','plate',crop,...pours],
        ['cup','milk',crop,'find-cup','find-milk','find-'+crop,'pour','share-'+crop,'thanks']],
    ];
  }

  voiceKey(name) {
    return ['sprout','redbok'].includes(name) ? 'bedtime-'+name : key(name);
  }

  promptCaption() {
    if (this.state.index===0) return this.state.gift ? 'Сосед принёс угощение!' : 'Сегодня угощаем из огорода!';
    return super.promptCaption();
  }

  paintRoom() {
    this.add.image(0,0,key('kitchen')).setOrigin(0);
    this.add.ellipse(247,354,154,29,0x52293d,.22);
    this.add.ellipse(628,354,133,26,0x52293d,.22);
    this.hero=this.add.image(247,259,'bedtime-front-rest-0').setScale(1.02);
    this.friend=this.add.image(628,257,'bedtime-sprout').setScale(.96);
    this.time.addEvent({loop:true,delay:125,callback:()=>{
      const frame=Math.floor(this.time.now/125);
      const n=this.state.index===3 ? 3+[0,1,2,1,0,3,4,3][frame%8] :
        frame%32===3 ? 2 : Math.floor(frame/9)%2;
      this.hero.setTexture('bedtime-'+faces[n]);
    }});
    // The Blender props all have the same camera, 280 × 290 crop and tabletop plane.
    const prop=(name,x)=>this.add.image(x,294,key(name)).setOrigin(.5,0);
    this.bottleShadow=this.add.ellipse(180,515,147,51,0x5d2832,.18);
    this.cupShadow=this.add.ellipse(480,514,146,52,0x5d2832,.15);
    this.dishShadow=this.add.ellipse(780,514,241,88,0x5d2832,.14);
    this.plate=prop('plate',780);
    this.produce=prop(this.state.crop,780);
    this.cup=prop('cup',480);
    this.foam=prop('foam',480);
    this.stream=this.add.graphics();
    this.bottle=prop('milk',180);
    this.sparkles=[[-92,-40],[92,-30],[105,9],[-106,1]].map(([x,y])=>
      this.add.text(628+x,257+y,'✦',outlinedTextStyle(30,COLORS.sun)).setOrigin(.5));
  }

  updateRoom(done) {
    const {review,index,crop}=this.state;
    // Review can start while the plate is still sliding toward Sprout.
    // Stop that motion before moving the objects and their tap targets together.
    if (review) {
      for (const item of [this.plate,this.produce,this.dishShadow]) this.tweens.killTweensOf(item);
    }
    const served=!review && done;
    const cupX=review ? 780 : index ? 490 : 422;
    const plateX=review ? 180 : served ? 713 : 780;
    const milkX=review ? 480 : 133;
    this.bottle.setX(milkX);
    this.bottleShadow.setX(milkX);
    this.cup.setX(cupX);
    this.cupShadow.setX(cupX);
    this.foam.setX(cupX).setVisible(!review && index>=2);
    this.plate.setPosition(plateX,served?262:294);
    this.produce.setPosition(plateX,this.plate.y);
    this.dishShadow.setPosition(plateX,this.plate.y+220);
    this.sparkles.forEach(star=>star.setVisible(served));
    this.zone('redbok',247,265,151,179);
    this.zone('sprout',628,274,145,164);
    this.zone('cup',cupX+17,470,192,154);
    this.zone('milk',milkX,430,156,236);
    this.zone(crop,plateX,462,263,178);
  }

  afterChoice(word) {
    if (word==='cup') {
      this.cup.setX(422);
      this.cupShadow.setX(422);
      this.tweens.add({targets:[this.cup,this.cupShadow],x:490,duration:260,ease:'Sine.easeInOut'});
    } else if (word==='milk') {
      this.pour();
    } else {
      this.plate.setPosition(780,294);
      this.produce.setPosition(780,294);
      this.dishShadow.setPosition(780,514);
      this.tweens.add({targets:[this.plate,this.produce],x:713,y:262,duration:400,ease:'Sine.easeOut'});
      this.tweens.add({targets:this.dishShadow,x:713,y:482,duration:400,ease:'Sine.easeOut'});
      this.tweens.add({targets:this.friend,y:225,duration:235,yoyo:true,ease:'Quad.easeOut'});
    }
  }

  pour() {
    this.busy=true;
    this.repeat.setLabel('   Pour the milk.').setEnabled(false);
    this.tip.setEnabled(false);
    this.play({clip:'milk',phrase:'Milk.'});
    this.foam.setVisible(false);
    this.tweens.addCounter({
      from:0,to:1,duration:1320,
      onUpdate:tween=>{
        const t=tween.getValue();
        const lift=Math.min(1,t/.31,(1-t)/.31);
        const ease=.5-.5*Math.cos(Math.PI*lift);
        this.bottle.setPosition(133+272*ease,294-108*ease).setTexture(key(pours[Math.round(8*ease)]));
        this.bottleShadow.setAlpha(.18-.14*ease);
        this.stream.clear();
        // Keep the stream under the mouth only while the bottle is tilted.
        if (t>=.31 && t<.69) {
          const bottom=358+76*Math.min(1,(t-.31)*14);
          const w=12+2*Math.sin(t*56);
          this.stream.lineStyle(w,0xfffcf4).lineBetween(490,350,490,bottom);
          if (bottom===434) this.stream.fillStyle(0xffffff).fillEllipse(490,434,25,9);
        }
        this.foam.setVisible(t>.4).setAlpha(Math.min(1,Math.max(0,(t-.4)*4)));
      },
      onComplete:()=>{
        this.bottle.setPosition(133,294).setTexture(key('milk'));
        this.stream.clear();
        this.foam.setVisible(true).setAlpha(1);
        this.busy=false;
        const request=this.episode.request(this.state);
        this.repeat.setLabel('   '+request.phrase).setEnabled(true);
        this.tip.setEnabled(true);
        this.play(request);
      },
    });
  }
}
