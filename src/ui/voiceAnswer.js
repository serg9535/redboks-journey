// Replaceable local-only answer provider. No fetch(), recordings, API keys or
// network fallback. The browser must explicitly report installed on-device speech.
export function normalizeVoiceAnswer(value){
 return typeof value==='string'?value.toLowerCase().trim().replace(/[^a-z\s']/g,'').replace(/\s+/g,' '):'';
}
export const matchesVoiceAnswer=(heard,expected)=>Boolean(normalizeVoiceAnswer(expected))&&normalizeVoiceAnswer(heard)===normalizeVoiceAnswer(expected);
export function createLocalVoiceAdapter(host=globalThis){
 let generation=0,stop=()=>{};
 const Ctor=host.SpeechRecognition??host.webkitSpeechRecognition;
 async function availability(){
  if(!Ctor||typeof Ctor.available!=='function')return 'unsupported';
  if(!('processLocally' in Ctor.prototype))return 'unsupported';
  try{return await Ctor.available({langs:['en-US'],processLocally:true});}catch{return 'unavailable';}
 }
 return {
  id:'local-web-speech',
  availability,
  cancel(){generation++;stop();},
  async listen({onStart}={}){
    stop();const id=++generation;
    const available=await availability();
    if(id!==generation)return {status:'cancelled'};
    if(available!=='available')return {status:'unavailable',reason:available};
    return new Promise(resolve=>{
      let recognition,timer,settled=false;
      const finish=(status,transcript='')=>{
        if(settled)return;settled=true;clearTimeout(timer);stop=()=>{};
        if(recognition){
          recognition.onstart=recognition.onresult=recognition.onerror=recognition.onend=null;
          try{recognition.abort();}catch{}
        }
        // Transcript exists only in this in-memory response; caller does not save it.
        resolve({status,transcript:normalizeVoiceAnswer(transcript)});
      };
      stop=()=>finish('cancelled');
      try{
        recognition=new Ctor();
        if(!('processLocally' in recognition)){finish('unavailable');return;}
        recognition.processLocally=true;
        if(recognition.processLocally!==true){finish('unavailable');return;}
        recognition.lang='en-US';recognition.continuous=false;recognition.interimResults=false;recognition.maxAlternatives=1;
        recognition.onstart=()=>onStart?.();
        recognition.onresult=e=>{
          const result=e.results?.[e.resultIndex??0];
          if(result&&result.isFinal!==false)finish('heard',result[0]?.transcript??'');
        };
        recognition.onerror=()=>finish('unavailable');
        recognition.onend=()=>finish('no-answer');
        // Privacy stop only: never a game countdown or penalty.
        timer=setTimeout(()=>finish('no-answer'),12_000);
        recognition.start();
      }catch{finish('unavailable');}
    });
  },
 };
}
