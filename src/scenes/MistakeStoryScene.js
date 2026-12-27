import Phaser from 'phaser';
import { currentMistake, newMistakeStory, chooseMistake, nextMistake, MISTAKE_TASKS } from '../data/mistakeStory.js';
import { speak } from '../ui/speech.js';
import { COLORS, textStyle, outlinedTextStyle, fitSprite } from '../ui/theme.js';
import { Button, drawPanel, drawSpeakerIcon } from '../ui/widgets.js';
export class MistakeStoryScene extends Phaser.Scene {
  constructor() {super('MistakeStory');}
  init(data={}) { this.state=data.state??newMistakeStory(); }
  create() {
    this.add.rectangle(0,0,960,640,COLORS.night,.97).setOrigin(0).setInteractive();
    this.add.text(480,42,'Редбок ошибается',outlinedTextStyle(34)).setOrigin(.5);
    new Button(this,{x:104,y:48,width:166,height:64,label:'‹ Книга',fontSize:24,onClick:()=>{this.scene.stop();this.scene.launch('StoryBook');}});
    this.events.once('shutdown',()=>window.speechSynthesis?.cancel());
    const task=currentMistake(this.state);
    if(!task){
      this.add.text(480,270,'Как здорово!\nОшибаться не страшно.\nСпасибо, что помог Редбоку!',outlinedTextStyle(37,COLORS.cream,{align:'center',lineSpacing:10})).setOrigin(.5);
      new Button(this,{x:480,y:480,width:330,height:82,label:'Сыграть ещё',fontSize:30,variant:'good',onClick:()=>this.scene.restart({state:newMistakeStory()})});
      speak('Thank you, friend!');
      return;
    }
    const hero='redbok_00';
    if(this.textures.exists(hero)) fitSprite(this.add.image(145,177,hero),125);
    drawPanel(this.add.graphics(),245,94,640,148,{radius:20});
    this.add.text(565,131,task.label,textStyle(25)).setOrigin(.5);
    this.add.text(565,191,'Редбок: «I think it is a '+task.wrong+'».',textStyle(25,COLORS.berryShade)).setOrigin(.5);
    this.feedback=this.add.text(480,506,'Поправь Редбока по-доброму!',outlinedTextStyle(25)).setOrigin(.5);
    new Button(this,{x:480,y:270,width:420,height:56,label:'   Find the '+task.goal+'!',fontSize:25,variant:'info',icon:(g,x,y,c)=>drawSpeakerIcon(g,x-180,y,c,30),onClick:()=>speak('Find the '+task.goal)});
    this.cards=[];
    task.choices.forEach(([word,sprite],i)=>{
      const x=230+i*250;
      drawPanel(this.add.graphics(),x-105,322,210,157,{radius:22});
      if(this.textures.exists(sprite)) fitSprite(this.add.image(x,387,sprite),110);
      this.add.text(x,458,word,textStyle(22)).setOrigin(.5);
      if(word===task.wrong) this.add.text(x,337,'Выбор Редбока',textStyle(16,COLORS.berryShade)).setOrigin(.5);
      const zone=this.add.zone(x,399,210,157).setInteractive({useHandCursor:true});
      zone.on('pointerdown',()=>this.answer(word));
      this.cards.push(zone);
    });
    this.forward=new Button(this,{x:480,y:575,width:260,height:68,label:'Дальше',fontSize:27,variant:'good',onClick:()=>{
      if(this.state.solved) this.scene.restart({state:nextMistake(this.state)});
    }}).setVisible(false);
    this.add.text(880,603,(this.state.index+1)+' / '+MISTAKE_TASKS.length,outlinedTextStyle(20)).setOrigin(.5);
    if(this.state.solved) this.showSolved(task);
    else speak('Find the '+task.goal+'!');
  }
  showSolved(task){
    this.feedback.setText('Спасибо! It is a '+task.goal+'!').setColor('#a1e888');
    this.cards.forEach(zone=>zone.disableInteractive());
    this.forward.setVisible(true);
  }
  answer(word){
    if(this.state.solved) return;
    this.state=chooseMistake(this.state,word);
    const task=currentMistake(this.state);
    if(this.state.solved){this.showSolved(task);speak('Thank you! It is a '+task.goal+'!');}
    else {this.feedback.setText('Давай попробуем ещё. Послушай!');speak('Find the '+task.goal+'!');}
  }
}
