import { getMastery,getDefeatedBosses,getForestRpg,saveForestRpg } from './progress.js';
import { BIOMES } from './vocab.js';

const SKILLS=[
 {slot:'skill',id:'brave',name:'Смелость',info:'Суперудар за 2 верных ответа подряд',requirement:'Освой 1 лесное слово',words:1,effect:'super'},
 {slot:'skill',id:'focus',name:'Внимание',info:'Ещё 4 секунды в боях с таймером',requirement:'Освой 3 лесных слова',words:3,effect:'time'},
 {slot:'skill',id:'kind',name:'Доброта',info:'Одна ошибка без потери сердца',requirement:'Освой 5 лесных слов',words:5,effect:'shield'},
];
const GEAR=[
 {slot:'armor',id:'leafVest',name:'Листовой жилет',info:'Одно дополнительное сердце',requirement:'Освой 3 лесных слова',words:3,effect:'heart'},
 {slot:'accessory',id:'forestCharm',name:'Лесной талисман',info:'Убирает один неверный ответ',requirement:'Победи Лесного Короля',boss:true,effect:'remove'},
];
export function forestRpgStatus() {
 const mastered=BIOMES.forest.words.filter(w=>Number.isSafeInteger(getMastery(w.sprite))&&getMastery(w.sprite)>0).length;
 const boss=getDefeatedBosses().has('forest');
 const stored=getForestRpg();
 const items=[...SKILLS,...GEAR].map(item=>{
   const available=item.boss?boss:mastered>=item.words;
   return {...item,available,selected:available&&stored?.[item.slot]===item.id};
 });
 return {mastered,skills:items.filter(i=>i.slot==='skill'),gear:items.filter(i=>i.slot!=='skill')};
}
export function equipForestRpg(slot,id) {
 const {skills,gear}=forestRpgStatus();
 const items=[...skills,...gear];
 if(!items.some(i=>i.slot===slot)||id!==null&&!items.some(i=>i.slot===slot&&i.id===id&&i.available))return false;
 const next=Object.fromEntries(items.filter(i=>i.selected).map(i=>[i.slot,i.id]));
 if(id===null) delete next[slot]; else next[slot]=id;
 saveForestRpg(next);return true;
}
export function forestBattleBonus(biome,tower=false) {
 const result={heart:false,shield:false,remove:false,super:false,time:false};
 if(biome!=='forest'||tower)return result;
 const {skills,gear}=forestRpgStatus();
 for(const item of [...skills,...gear])if(item.selected)result[item.effect]=true;
 return result;
}
