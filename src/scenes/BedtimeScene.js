import { BEDTIME, bedtime } from '../data/bedtime.js';
import { StoryScene } from './StoryScene.js';
import { COLORS, outlinedTextStyle } from '../ui/theme.js';

const frames = ['front-rest-0','front-rest-2','front-blink','wave-0','wave-1','wave-2','wave-3','wave-4'];
const parts = ['room','bed','quilt','lamp','dark','stand','book','open','sprout','asleep',...frames];
const voices = ['find-book','tuck-in','lights-out','night','book','bed','lamp','redbok','sprout','find-lamp','find-bed'];
const key = name => 'bedtime-'+name;


export class BedtimeScene extends StoryScene {
  constructor() {
    super('Bedtime',bedtime);
    this.replayLabel = 'Ещё\nсказку';
    this.finalCaption = 'Спокойной ночи, Росток!';
  }

  assets() { return [['bedtime',parts,voices]]; }
  voiceKey(name) { return key(name); }

  paintRoom() {
    // All coordinates use the 960 × 640 orthographic camera in build_bedtime.py.
    const add = (name,x,y) => this.add.image(x,y,key(name)).setOrigin(0);
    const shadow = (x,y,w,h) => {
      const object = this.add.graphics({x,y});
      for (let i=0;i<8;i++) object.fillStyle(0x37102a,.068).fillEllipse(0,0,w*(1-.056*i),h*(1-.069*i));
      return object;
    };
    add('room',0,0);
    this.bedShadow=shadow(184,455,344,108);
    this.standShadow=shadow(480,398,208,75);
    this.lampShadow=shadow(780,411,235,96);
    this.stand=add('stand',365,266);
    this.bed=add('bed',0,114);
    this.sleeping=add('asleep',19,83).setScale(.9);
    this.quilt=add('quilt',0,243);
    this.glow=this.add.graphics();
    for(let i=1;i<=16;i++) this.glow.fillStyle(0xffc33e,.028).fillCircle(0,0,12*i);
    this.lamp=add('lamp',636,76);
    this.cover=add('book',360,178);
    this.heroShadow=shadow(378,555,155,53);
    this.friendShadow=shadow(592,550,161,53);
    this.hero=this.add.image(378,437,key('front-rest-0')).setScale(1.27);
    this.friend=add('sprout',460,281);
    this.openShadow=shadow(480,563,245,65);
    this.openBook=add('open',350,450).setScale(.82);
    this.moonlight=this.add.rectangle(480,320,960,640,0x11195d).setAlpha(0);
    this.stars=[[109,149],[298,201],[644,225],[878,164],[776,271],[460,187],[348,304],[688,353]].map(([x,y],i) =>
      this.add.text(x,y,'✦',outlinedTextStyle(21+8*(i%3),COLORS.sun,{strokeThickness:0})).setOrigin(.5));
    this.time.addEvent({loop:true,delay:125,callback:()=>{
      const frame=Math.floor(this.time.now/125);
      const n=this.tucked ? 3+[0,1,2,3,4,3,2,1,0,0,0,0,0,0,0,0][frame%16]
        : frame%35===3 ? 2 : Math.floor(frame/10)%2;
      this.hero.setTexture(key(frames[n]));
      this.stars.forEach((star,i)=>star.setAlpha(.72+.28*Math.sin(frame*.37+i)));
    }});
  }

  updateRoom() {
    const { state } = this;
    const { review } = state;
    const moment=review ? 'review' : BEDTIME.steps[state.index-1]?.next;
    const reading=moment==='reading', night=moment==='night';
    this.tucked=moment==='tucked'||night;
    const dx=review ? 590 : 0;
    this.bed.setX(dx);
    this.bedShadow.setX(184+dx);
    this.quilt.setX(dx);
    this.sleeping.setVisible(this.tucked);
    this.friend.setVisible(!this.tucked);
    this.friendShadow.setVisible(!this.tucked);
    this.lamp.setX(review?330:636).setTexture(key(night?'dark':'lamp'));
    this.lampShadow.setX(review?474:780);
    this.glow.setPosition(review?474:780,213).setVisible(!night);
    this.stand.setX(review?61:365);
    this.standShadow.setX(review?176:480);
    this.cover.setX(review?56:360).setVisible(!reading);
    this.openBook.setVisible(reading);
    this.openShadow.setVisible(reading);
    this.hero.setPosition(this.tucked?460:review?301:reading?356:378,reading?410:437);
    this.heroShadow.setX(this.hero.x);
    this.friend.setPosition(review?423:reading?492:460,reading?247:281);
    this.heroShadow.setY(reading?529:555);
    this.friendShadow.setY(reading?516:550);
    this.friendShadow.setX(this.friend.x+132);
    this.tweens.killTweensOf(this.moonlight);
    if (night) this.tweens.add({targets:this.moonlight,alpha:.49,duration:450});
    else this.moonlight.setAlpha(0);
    this.stars.forEach(s=>s.setVisible(night));
    this.zone('bed',177+dx,333,334,330);
    this.zone('lamp',review?474:780,268,216,265);
    if (reading) this.zone('book',480,545,228,116);
    else this.zone('book',review?176:480,296,178,158);
    this.zone('redbok',this.hero.x,this.hero.y+20,154,199);
    this.zone('sprout',this.friend.x+132,this.friend.y+179,148,174,!this.tucked);
  }
}
