import Phaser from 'phaser';
import { getWordQuest, saveWordQuest, recordAnswer } from '../data/progress.js';
import { newWordQuest, restoreWordQuest, QUEST_STEPS, QUEST_PHRASES, QUEST_EVENTS, questWord, questMove, resetQuestCrate, questEvent } from '../data/wordQuest.js';
import { COLORS, textStyle, outlinedTextStyle, fitSprite } from '../ui/theme.js';
import { Button, drawPanel, drawSpeakerIcon } from '../ui/widgets.js';
import { speak } from '../ui/speech.js';
import { getVoiceAnswerAllowed } from '../data/voiceAnswerSettings.js';
import { createLocalVoiceAdapter,matchesVoiceAnswer } from '../ui/voiceAnswer.js';
import { setVoiceListening } from '../ui/gameAudio.js';

const LABELS=['Магический сундук','Ящик на кнопке','Построим мост','Перейдём мост','Поможем другу','Готово!'];
const EXPLANATIONS={spell:'Скажи заклинание из трёх слов. Сундук подарит верёвку и доски.',craft:'На площадке есть доски и верёвка. Соедини их заклинанием, чтобы собрать мост.',bridge:'Мост готов! Произнеси ещё одну фразу, чтобы перейти на другой берег.'};
const SOLVED={spell:'Open the chest!',craft:'Make a bridge!',bridge:'Cross the bridge!'};
const OPTIONS={spell:['chest','open','the','close','a'],craft:['bridge','a','make','take','the'],bridge:['the','cross','bridge','close','a']};
export class WordQuestScene extends Phaser.Scene {
  constructor(){super('WordQuest');}
  init(data={}){this.voiceBusy=false;this.voiceAdapter=null;this.state=restoreWordQuest(data.state??getWordQuest());this.feedback=data.feedback??'';this.say=data.say??'';saveWordQuest(this.state);}
  create(){
    this.add.rectangle(0,0,960,640,COLORS.night,.97).setOrigin(0).setInteractive();
    this.add.text(480,40,'Волшебная тропа',outlinedTextStyle(34)).setOrigin(.5);
    new Button(this,{x:103,y:48,width:166,height:64,label:'< Назад',fontSize:24,onClick:()=>{this.scene.stop();this.scene.launch('StoryBook');}});
    const step=QUEST_STEPS[this.state.step];
    this.add.text(480,93,LABELS[this.state.step]+'  ·  '+(this.state.step+1)+' / 6',outlinedTextStyle(26)).setOrigin(.5);
    this.feedbackText=this.add.text(480,604,this.feedback||'Не спеши. Можно передумать и попробовать ещё раз.',outlinedTextStyle(22,COLORS.cream,{align:'center',wordWrap:{width:850}})).setOrigin(.5);
    if(step==='crate')this.crate();
    else if(step==='event')this.event();
    else if(step==='done')this.done();
    else this.phrase(step);
    if(this.say)this.time.delayedCall(100,()=>speak(this.say));
    const stop=()=>{this.voiceAdapter?.cancel();setVoiceListening(false);};
    const hidden=()=>{if(document.hidden)stop();};
    this.game.events.on('pause',stop);document.addEventListener('visibilitychange',hidden);
    this.events.once('shutdown',()=>{stop();window.speechSynthesis?.cancel();this.game.events.off('pause',stop);document.removeEventListener('visibilitychange',hidden);});
  }
  next(state,feedback='',say=''){saveWordQuest(state);this.scene.restart({state,feedback,say});}
  hint(phrase){speak(phrase);}
  phrase(step){
    drawPanel(this.add.graphics(),70,130,820,378,{radius:22});
    this.add.text(480,164,EXPLANATIONS[step],textStyle(23,COLORS.ink,{wordWrap:{width:730},align:'center'})).setOrigin(.5);
    if(step==='spell')fitSprite(this.add.image(480,264,'item_box'),118);
    else{
      const g=this.add.graphics();g.fillStyle(0x5ba9cf).fillRoundedRect(346,220,268,82,12);
      if(step==='craft'){g.fillStyle(0xaa7949).fillRoundedRect(320,216,36,90,4);g.fillStyle(0xe4c28a).fillCircle(620,256,33);g.lineStyle(6,0xc39c62).strokeCircle(620,256,22);}
      else{for(let i=0;i<7;i++)g.fillStyle(i%2?0xa57442:0xc49156).fillRoundedRect(350+i*38,225,36,72,3);g.lineStyle(5,0x7d5633).lineBetween(350,233,614,233).lineBetween(350,290,614,290);}
    }
    const phrase=QUEST_PHRASES[step];
    this.add.text(480,347,phrase.map((w,i)=>i<this.state.words?w.toUpperCase():'___').join('   '),textStyle(34,COLORS.berryShade)).setOrigin(.5);
    const voiceEnabled=getVoiceAnswerAllowed();
    new Button(this,{x:voiceEnabled?300:480,y:415,width:250,height:60,label:'   Послушать',fontSize:23,variant:'info',icon:(g,x,y,c)=>drawSpeakerIcon(g,x-100,y,c,29),onClick:()=>this.hint(SOLVED[step])});
    if(voiceEnabled)new Button(this,{x:660,y:415,width:300,height:60,label:'Сказать слово',fontSize:23,variant:'good',onClick:()=>this.voiceAnswer(phrase)});
    OPTIONS[step].forEach((w,i)=>new Button(this,{x:104+i*188,y:554,width:165,height:66,label:w.toUpperCase(),fontSize:22,onClick:()=>{
      const result=questWord(this.state,w);recordAnswer(phrase[this.state.words],result.correct);
      this.next(result.state,result.correct?(result.state.step!==this.state.step?'Отлично!':'Правильно!'):'Ничего страшного, послушай фразу ещё раз.',result.correct?w:'');
    }}));
  }
  async voiceAnswer(phrase){
    if(!getVoiceAnswerAllowed()||this.voiceBusy)return;
    const expected=phrase[this.state.words];
    this.voiceBusy=true;const provider=this.voiceAdapter=createLocalVoiceAdapter();
    this.feedbackText.setText('Проверяем локальное распознавание...');
    window.speechSynthesis?.cancel();setVoiceListening(true);
    const result=await provider.listen({onStart:()=>{if(this.voiceAdapter===provider&&this.feedbackText?.active)this.feedbackText.setText('Слушаю. Скажи следующее слово.');}});
    if(this.voiceAdapter!==provider)return;
    this.voiceBusy=false;setVoiceListening(false);
    if(!this.scene.isActive()||!this.feedbackText?.active||result.status==='cancelled')return;
    if(result.status!=='heard'){
      this.feedbackText.setText('Голос недоступен. Всё равно можно ответить кнопкой.');return;
    }
    const correct=matchesVoiceAnswer(result.transcript,expected);recordAnswer(expected,correct);
    if(!correct){this.feedbackText.setText('Не страшно. Послушай и попробуй снова, или нажми слово.');return;}
    const r=questWord(this.state,expected);this.next(r.state,'Отлично!',expected);
  }
  crate(){
    drawPanel(this.add.graphics(),62,126,595,425,{radius:22});
    this.add.text(355,153,'PUSH THE BOX →',textStyle(26,COLORS.berryShade)).setOrigin(.5);
    const g=this.add.graphics();const x0=131,y0=199,size=112;
    for(let row=0;row<3;row++)for(let col=0;col<4;col++){
      const x=x0+col*size,y=y0+row*size;
      g.fillStyle(0xc9dba1).fillRoundedRect(x,y,size-6,size-6,9).lineStyle(2,0x7e985c).strokeRoundedRect(x,y,size-6,size-6,9);
    }
    g.fillStyle(0xedbc64).fillRoundedRect(x0+3*size+16,y0+size+16,size-38,size-38,10);
    g.lineStyle(4,0xe68c47).strokeRoundedRect(x0+3*size+16,y0+size+16,size-38,size-38,10);
    const center=([x,y])=>[x0+x*size+(size-6)/2,y0+y*size+(size-6)/2];
    let [x,y]=center(this.state.crate);fitSprite(this.add.image(x,y,'item_box'),92);
    [x,y]=center(this.state.player);fitSprite(this.add.image(x,y,'redbok_00'),82);
    [[785,205,0,-1,'↑','up'],[710,290,-1,0,'←','left'],[860,290,1,0,'→','right'],[785,375,0,1,'↓','down']].forEach(([x,y,dx,dy,label,english])=>new Button(this,{x,y,width:120,height:74,label,fontSize:38,variant:'good',onClick:()=>{const next=questMove(this.state,dx,dy);this.next(next,next.step===2?'Кнопка нажата! Рядом верстак.':'',english);}}));
    new Button(this,{x:785,y:475,width:245,height:58,label:'Начать заново',fontSize:21,variant:'muted',onClick:()=>this.next(resetQuestCrate(this.state),'Можно попробовать другой путь.')});
    new Button(this,{x:355,y:567,width:420,height:48,label:'     Толкни ящик на жёлтую кнопку',fontSize:19,variant:'info',icon:(gg,xx,yy,c)=>drawSpeakerIcon(gg,xx-185,yy,c,25),onClick:()=>speak('Push the box')});
  }
  event(){
    const e=QUEST_EVENTS[this.state.event];drawPanel(this.add.graphics(),70,124,820,180,{radius:22});
    this.add.text(480,177,e.prompt,textStyle(25,COLORS.ink,{align:'center',wordWrap:{width:730}})).setOrigin(.5);
    new Button(this,{x:480,y:260,width:260,height:58,label:'     Послушать',fontSize:23,variant:'info',icon:(g,x,y,c)=>drawSpeakerIcon(g,x-107,y,c,28),onClick:()=>speak(e.prompt)});
    e.choices.forEach((word,i)=>{
      const x=230+i*250;drawPanel(this.add.graphics(),x-104,335,208,210,{radius:18});
      const key=this.textures.exists(e.sprites[i])?e.sprites[i]:'forest_04';fitSprite(this.add.image(x,415,key),125);
      new Button(this,{x,y:514,width:190,height:62,label:word.toUpperCase(),fontSize:23,onClick:()=>{
        const result=questEvent(this.state,word);recordAnswer(e.answer,result.correct);this.next(result.state,result.correct?'Спасибо!':'Попробуй ещё, друг подождёт.',result.correct?'Thank you!':'');
      }});
    });
  }
  done(){
    drawPanel(this.add.graphics(),150,155,660,325,{radius:25});
    fitSprite(this.add.image(480,260,'redbok_10'),155);
    this.add.text(480,380,'Ты помог другу и открыл волшебную тропу!',textStyle(31,COLORS.ink,{wordWrap:{width:560},align:'center'})).setOrigin(.5);
    new Button(this,{x:480,y:549,width:340,height:70,label:'Ещё приключение',fontSize:25,variant:'good',onClick:()=>this.next(newWordQuest())});
  }
}
