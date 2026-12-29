import { getAudioSettings,AUDIO_SETTINGS_CHANGED } from '../data/audioSettings.js';
import { AMBIENT_CHORDS,AMBIENT_STEP_SECONDS } from '../data/ambientScore.js';
let context,musicGain,effectsGain,musicTimer,musicStep=0,suspended=false,unlocked=false,recognizing=false;
let scheduled=[];
function audioContext(){
 if(context)return context;
 const C=globalThis.AudioContext??globalThis.webkitAudioContext;
 if(!C)return null;
 try{
  context=new C();
  musicGain=context.createGain();musicGain.gain.value=0;musicGain.connect(context.destination);
  effectsGain=context.createGain();effectsGain.gain.value=0;effectsGain.connect(context.destination);
  return context;
 }catch{return null;}
}
function fade(gain,value){
 if(!context||!gain)return;
 gain.gain.cancelScheduledValues(context.currentTime);
 gain.gain.setTargetAtTime(value,context.currentTime,.045);
}
function tone(frequency,when,duration,volume,type,destination,track=false){
 if(!context)return;
 const osc=context.createOscillator(),env=context.createGain();
 osc.type=type;osc.frequency.value=frequency;
 env.gain.setValueAtTime(0,when);env.gain.linearRampToValueAtTime(volume,when+Math.min(.18,duration/3));
 env.gain.exponentialRampToValueAtTime(.0001,when+duration);
 osc.connect(env);env.connect(destination);
 osc.start(when);osc.stop(when+duration+.03);
 if(track)scheduled.push(osc);
 osc.onended=()=>{scheduled=scheduled.filter(n=>n!==osc);osc.disconnect();env.disconnect();};
}
function stopMusic(){
 if(musicTimer){clearInterval(musicTimer);musicTimer=undefined;}
 for(const n of scheduled){try{n.stop();}catch{}}
 scheduled=[];
}
function playChord(){
 if(!context||context.state!=='running'||suspended||document.hidden)return;
 const chord=AMBIENT_CHORDS[musicStep++%AMBIENT_CHORDS.length],t=context.currentTime+.03;
 chord.forEach((f,i)=>tone(f,t+i*.08,3.0,.11,'sine',musicGain,true));
}
function sync(){
 const values=getAudioSettings();
 if(!unlocked||suspended||recognizing||document.hidden){
  stopMusic();fade(musicGain,0);fade(effectsGain,0);return;
 }
 if(!context&&(values.music>0||values.effects>0)){if(!audioContext())return;}
 if(!context)return;
 fade(musicGain,values.music*.21);fade(effectsGain,values.effects*.22);
 if(values.music<=0){stopMusic();return;}
 if(context.state==='running'&&!musicTimer){
  playChord();musicTimer=setInterval(playChord,AMBIENT_STEP_SECONDS*1000);
 }
}
async function unlock(){
 unlocked=true;
 const {music,effects}=getAudioSettings();
 if(music<=0&&effects<=0)return;
 const c=audioContext();if(!c)return;
 try{await c.resume();sync();}catch{}
}
export function installGameAudio(game){
 const onGesture=()=>{void unlock();};
 document.addEventListener('pointerdown',onGesture,{capture:true,passive:true});
 window.addEventListener(AUDIO_SETTINGS_CHANGED,sync);
 document.addEventListener('visibilitychange',sync);
 game.events.on('pause',()=>{suspended=true;sync();});
 game.events.on('resume',()=>{suspended=false;sync();});
}
export function setVoiceListening(value){recognizing=Boolean(value);sync();}
export function playUiEffect(){
 if(getAudioSettings().effects<=0||suspended||recognizing||document.hidden)return;
 void unlock().then(()=>{
  if(!context||context.state!=='running'||suspended||getAudioSettings().effects<=0)return;
  tone(523.25,context.currentTime+.005,.095,.15,'sine',effectsGain);
 });
}
