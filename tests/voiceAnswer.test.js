import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalVoiceAdapter,matchesVoiceAnswer} from '../src/ui/voiceAnswer.js';
import {getVoiceAnswerAllowed,setVoiceAnswerAllowed} from '../src/data/voiceAnswerSettings.js';
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
class FakeSpeech{
 static status='available';static starts=0;static stopped=0;
 static async available(opts){assert.deepEqual(opts,{langs:['en-US'],processLocally:true});return this.status;}
 constructor(){this._local=false;}
 get processLocally(){return this._local;}
 set processLocally(v){this._local=v;}
 start(){assert.equal(this.processLocally,true);FakeSpeech.starts++;this.onstart?.();queueMicrotask(()=>this.onresult?.({resultIndex:0,results:[[{transcript:'Open!'}]]}));}
 abort(){FakeSpeech.stopped++;}
}
test('microphone opt-in defaults off, exact normalized words only',()=>{
 assert.equal(getVoiceAnswerAllowed(),false);assert.equal(setVoiceAnswerAllowed(true),true);assert.equal(getVoiceAnswerAllowed(),true);assert.equal(setVoiceAnswerAllowed(false),true);
 assert.equal(matchesVoiceAnswer(' OPEN! ','open'),true);assert.equal(matchesVoiceAnswer('close','open'),false);
});
test('local provider never activates remote-only or unavailable speech',async()=>{
 assert.equal((await createLocalVoiceAdapter({}).listen()).status,'unavailable');
 FakeSpeech.status='downloadable';const a=createLocalVoiceAdapter({SpeechRecognition:FakeSpeech});
 assert.equal((await a.listen()).status,'unavailable');assert.equal(FakeSpeech.starts,0);
 FakeSpeech.status='available';const r=await a.listen();assert.deepEqual(r,{status:'heard',transcript:'open'});assert.equal(FakeSpeech.starts,1);assert.equal(FakeSpeech.stopped,1);
});
test('cancel during availability prevents microphone activation',async()=>{
 let release;
 class Slow extends FakeSpeech{static available(){return new Promise(r=>release=r);}}
 const a=createLocalVoiceAdapter({SpeechRecognition:Slow});const p=a.listen();a.cancel();release('available');assert.equal((await p).status,'cancelled');assert.equal(FakeSpeech.starts,1);
});
