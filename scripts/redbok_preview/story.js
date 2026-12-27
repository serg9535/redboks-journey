import Phaser from 'phaser';
import { BedtimeScene } from '../../src/scenes/BedtimeScene.js';
import { BreakfastScene } from '../../src/scenes/BreakfastScene.js';
import { CROPS } from '../../src/data/garden.js';
import { saveBreakfast } from '../../src/data/progress.js';
import { memory } from './memory.js';

const {assets,poses}=previewData;
const album=document.getElementById('album');
const stage=document.getElementById('stage');
const crop=document.getElementById('crop');
const buttons={Bedtime:document.getElementById('play'),Breakfast:document.getElementById('breakfast')};
for(const image of document.querySelectorAll('figure img')) image.src=poses[image.id];
for(const {id,ru} of CROPS) crop.add(new Option(ru[0].toUpperCase()+ru.slice(1),id));
crop.onchange=()=>{
  memory.setItem('redbok_harvested',JSON.stringify(crop.value ? [crop.value] : []));
  saveBreakfast(null);
  buttons.Breakfast.querySelector('span').textContent='Завтрак для друга';
};

function offline(Room) {
  return class extends Room {
    preload() {
      for (const [folder,images,voices] of this.assets()) {
        for (const name of images) {
          const key=folder+'-'+name;
          if (!this.textures.exists(key)) this.load.image(key,assets[folder+'/'+name+'.png']);
        }
        for (const name of voices) {
          const key=folder+'-'+name;
          if (!this.cache.audio.exists(key)) this.load.audio(key,assets[folder+'/'+name+'.wav']);
        }
      }
    }
    close() {
      this.closed=true;
      this.silence();
      this.scene.stop();
      album.hidden=false;
      stage.hidden=true;
      const button=buttons[this.scene.key];
      const meal=this.scene.key==='Breakfast';
      button.querySelector('span').textContent=this.state.index ?
        (meal?'Продолжить завтрак':'Продолжить сказку') : (meal?'Завтрак для друга':'Сказка на ночь');
      button.focus();
    }
  };
}
const rooms={Bedtime:offline(BedtimeScene),Breakfast:offline(BreakfastScene)};
let game;
for(const [name,button] of Object.entries(buttons)) button.onclick=()=>{
  album.hidden=true;
  stage.hidden=false;
  if (!game) {
    game=new Phaser.Game({type:Phaser.AUTO,parent:'stage',backgroundColor:'#221b37',
      scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,width:960,height:640},
      scene:[rooms[name],rooms[name==='Breakfast'?'Bedtime':'Breakfast']]});
  } else {
    game.scale.getParentBounds();
    game.scale.refresh();
    game.scene.start(name,{});
  }
};
