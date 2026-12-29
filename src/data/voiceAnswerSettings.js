// Parent-owned opt-in, independent from volume; never enable on old saves.
export const VOICE_ANSWER_KEY='redbok_voice_answer_local';
export function getVoiceAnswerAllowed(){
 try{return localStorage.getItem(VOICE_ANSWER_KEY)==='1';}catch{return false;}
}
export function setVoiceAnswerAllowed(value){
 if(typeof value!=='boolean')return false;
 try{localStorage.setItem(VOICE_ANSWER_KEY,value?'1':'0');return true;}catch{return false;}
}
