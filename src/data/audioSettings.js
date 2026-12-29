export const AUDIO_SETTINGS_KEY='redbok_audio_settings';
export const AUDIO_SETTINGS_CHANGED='redbok-audio-settings-changed';
export const AUDIO_GROUPS=['voice','music','effects'];
export const AUDIO_DEFAULTS=Object.freeze({voice:1,music:0,effects:0});
let session={...AUDIO_DEFAULTS};
export function normalizeAudioSettings(value){
 return Object.fromEntries(AUDIO_GROUPS.map(key=>[key,typeof value?.[key]==='number'&&Number.isFinite(value[key])?Math.min(1,Math.max(0,value[key])):AUDIO_DEFAULTS[key]]));
}
export function getAudioSettings(){
 try{const raw=localStorage.getItem(AUDIO_SETTINGS_KEY);return raw===null?{...session}:normalizeAudioSettings(JSON.parse(raw));}
 catch{return {...session};}
}
export function setAudioSetting(key,value){
 if(!AUDIO_GROUPS.includes(key)||typeof value!=='number'||!Number.isFinite(value))return false;
 session=normalizeAudioSettings({...getAudioSettings(),[key]:value});
 try{localStorage.setItem(AUDIO_SETTINGS_KEY,JSON.stringify(session));}catch{}
 if(typeof window!=='undefined')window.dispatchEvent(new Event(AUDIO_SETTINGS_CHANGED));
 return true;
}
