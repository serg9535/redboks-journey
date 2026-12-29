import Phaser from 'phaser';
import { getAudioSettings } from '../data/audioSettings.js';
import { speak } from '../ui/speech.js';
import { COLORS, outlinedTextStyle } from '../ui/theme.js';
import { Button, drawSpeakerIcon } from '../ui/widgets.js';

// Common scene lifecycle for the two story rooms, including the offline album.
export class StoryScene extends Phaser.Scene {
  constructor(name, episode) {
    super(name);
    this.episode = episode;
  }

  init({from}) {
    this.from = from === 'Time' ? 'Time' : 'World';
    this.closed = this.busy = false;
    this.voice = null;
    this.state = this.episode.resume();
  }

  preload() {
    this.load.setBaseURL(import.meta.env.BASE_URL+'assets/');
    for (const [folder,parts,voices] of this.assets()) {
      for (const name of parts) {
        const key = folder+'-'+name;
        if (!this.textures.exists(key)) this.load.image(key,folder+'/'+name+'.png');
      }
      for (const name of voices) {
        const key = folder+'-'+name;
        if (!this.cache.audio.exists(key)) this.load.audio(key,folder+'/'+name+'.wav');
      }
    }
  }

  create() {
    this.add.rectangle(480,320,960,640,COLORS.night).setInteractive();
    this.game.events.on('pause',this.silence,this);
    this.game.events.on('blur',this.silence,this);
    this.events.once('shutdown',()=>{
      this.game.events.off('pause',this.silence,this);
      this.game.events.off('blur',this.silence,this);
      this.silence();
    });
    this.silence();
    const images = this.assets().flatMap(([folder,names])=>names.map(name=>folder+'-'+name));
    if (images.some(key => !this.textures.exists(key))) {
      this.add.text(480,225,'Комната не загрузилась',outlinedTextStyle(37)).setOrigin(.5);
      new Button(this,{x:300,y:385,width:305,height:114,label:'Повторить',fontSize:32,variant:'primary',
        onClick:()=>this.scene.restart({from:this.from})});
      new Button(this,{x:660,y:385,width:305,height:114,label:'Назад',fontSize:32,onClick:()=>this.close()});
      return;
    }
    for (const key of images) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.episode.save(this.state);
    this.paintRoom();
    this.focus = this.add.graphics();
    this.targets = {};
    this.controls();
    this.refresh();
    this.play(this.episode.request(this.state));
  }

  controls() {
    const button = (x,width,label,onClick,variant='secondary',icon) =>
      new Button(this,{x,y:64,width,height:108,label,fontSize:32,variant,onClick,icon});
    button(102,176,'‹ Назад',()=>this.close());
    this.repeat=button(471,532,'',()=>this.play(this.episode.request(this.state)),'primary',
      (g,x,y,c)=>drawSpeakerIcon(g,x-225,y,c,38));
    this.tip=button(851,192,'Помоги',()=>{
      this.episode.help(this.state);
      this.showHelp();
      this.play(this.episode.request(this.state));
    },'info');
    this.note=this.add.text(480,605,'',outlinedTextStyle(29)).setOrigin(.5);
    this.next=button(851,192,'',()=>{
      if (this.busy) return;
      const again = this.state.review;
      this.state = this.episode.start(!again,this.state);
      this.episode.save(this.state);
      // A fresh breakfast can feature a new crop with different textures and speech.
      if (again) return this.scene.restart({from:this.from});
      this.refresh();
      this.play(this.episode.request(this.state));
      },'good');
  }

  zone(name,x,y,width,height,active=true) {
    if (!this.targets[name]) {
      const area = this.add.zone(x,y,width,height).setInteractive({useHandCursor:true});
      area.on('pointerdown',()=>this.choose(name));
      this.targets[name] = area;
    }
    const area = this.targets[name];
    area.setPosition(x,y).setSize(width,height);
    area.input.hitArea.setTo(0,0,width,height);
    area.input.enabled = this.state.index < this.state.words.length && active;
  }

  refresh() {
    const { state } = this;
    const { review } = state;
    const request = this.episode.request(state);
    const done = !request.word;
    this.repeat.setLabel('   '+request.phrase);
    this.tip.setVisible(!done);
    this.next.setVisible(done).setLabel(review?this.replayLabel:'Найти\nна слух');
    this.note.setText(review ? (done?'Получилось!  '+state.score+' из 3 без помощи':'Найди на слух    '+(state.index+1)+' / 3') :
      done ? this.finalCaption : this.promptCaption());
    this.note.setColor(done ? '#ffe3a2' : '#fff6e0');
    this.focus.clear();

    this.updateRoom(done);
    if (state.helped) this.showHelp();
  }

  promptCaption() {
    return '★  '.repeat(this.state.index)+'☆  '.repeat(this.state.words.length-this.state.index);
  }

  afterChoice() {}

  showHelp() {
    const {word,hint}=this.episode.request(this.state);
    const {x,y,width,height}=this.targets[word];
    this.note.setText(hint);
    this.focus.clear().lineStyle(7,COLORS.sun).strokeRoundedRect(x-width/2,y-height/2,width,height,32);
  }

  choose(name) {
    if (this.busy || this.closed || !this.episode.request(this.state).word) return;
    const label={clip:name,phrase:name};
    if (name==='redbok'||name==='sprout') return this.play(label,this.episode.request(this.state));
    const correct=this.episode.answer(this.state,name);
    if (correct) {
      this.refresh();
      if (!this.state.review) this.afterChoice(name);
      if (this.busy) return;
    }
    else if (this.state.helped) this.showHelp();
    else this.note.setText('Попробуй ещё раз');
    const next=this.episode.request(this.state);
    if (correct && !next.word) this.play(next);
    else this.play(label,next);
  }

  silence() {
    this.voice?.destroy();
    this.voice=null;
    window.speechSynthesis?.cancel();
  }

  play(line, next) {
    this.silence();
    if (this.closed || this.game.isPaused || getAudioSettings().voice===0) return;
    const clip=this.voiceKey(line.clip);
    if (this.cache.audio.exists(clip)) {
      const voice=this.voice=this.sound.add(clip,{volume:getAudioSettings().voice});
      if (next) voice.once('complete',()=>{
        if (voice===this.voice) this.play(next);
      });
      if (voice.play()) return;
    }
    speak(next ? line.phrase+'. '+next.phrase : line.phrase);
  }

  close() {
    if (this.closed) return;
    this.closed=true;
    this.silence();
    this.scene.stop();
    this.scene.resume(this.from);
  }
}
