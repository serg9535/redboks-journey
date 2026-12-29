import Phaser from 'phaser';
import { storyPages } from '../data/storyBook.js';
import { speak } from '../ui/speech.js';
import { COLORS, textStyle, outlinedTextStyle, fitSprite } from '../ui/theme.js';
import { Button, drawPanel, drawSpeakerIcon } from '../ui/widgets.js';

export class StoryBookScene extends Phaser.Scene {
  constructor() { super('StoryBook'); }
  create() {
    this.add.rectangle(0,0,960,640,COLORS.night,.96).setOrigin(0).setInteractive();
    this.add.text(480,44,'Книга историй',outlinedTextStyle(36)).setOrigin(.5);
    new Button(this,{x:103,y:48,width:166,height:64,label:'‹ Назад',fontSize:24,onClick:()=>{this.scene.stop(); this.scene.launch('Collection');}});
    const page=storyPages()[0];
    new Button(this,{x:810,y:48,width:258,height:72,label:'Почта Листа',fontSize:25,variant:'primary',
      onClick:()=>{this.scene.pause();this.scene.launch('Mail',{from:'StoryBook'});}});
    drawPanel(this.add.graphics(),90,110,780,455,{radius:28});
    this.add.graphics().lineStyle(3,COLORS.creamShade).lineBetween(480,132,480,545);
    this.add.text(280,151,'Глава 1',textStyle(23,COLORS.berryShade)).setOrigin(.5);
    this.add.text(680,151,page.unlocked?page.title:'Ещё не открыто',textStyle(27)).setOrigin(.5);
    if(page.unlocked) {
      if(this.textures.exists(page.sprite)) fitSprite(this.add.image(280,325,page.sprite),240);
      else this.add.text(280,325,'♛',textStyle(112)).setOrigin(.5);
      this.add.text(680,280,page.caption,textStyle(25,COLORS.ink,{wordWrap:{width:330},align:'center'})).setOrigin(.5);
      new Button(this,{x:680,y:435,width:320,height:85,label:'   '+page.phrase,fontSize:23,variant:'good',icon:(g,x,y,c)=>drawSpeakerIcon(g,x-132,y,c,30),onClick:()=>speak(page.phrase)});
    } else {
      this.add.text(280,325,'?',textStyle(110,COLORS.greyShade)).setOrigin(.5);
      this.add.text(680,310,'Встреть Лесного Короля, чтобы открыть первую страницу!',textStyle(28,COLORS.ink,{wordWrap:{width:320},align:'center'})).setOrigin(.5);
    }
    this.add.text(480,614,'Истории остаются в книге — можно вернуться к ним в любой момент.',outlinedTextStyle(20)).setOrigin(.5);
    new Button(this,{x:290,y:561,width:340,height:50,label:'Редбок ошибается',fontSize:25,variant:'primary',onClick:()=>{this.scene.stop();this.scene.launch('MistakeStory');}});
    new Button(this,{x:670,y:561,width:340,height:50,label:'Волшебная тропа',fontSize:25,variant:'good',onClick:()=>{this.scene.stop();this.scene.launch('WordQuest');}});
    this.events.once('shutdown',()=>window.speechSynthesis?.cancel());
  }
}
