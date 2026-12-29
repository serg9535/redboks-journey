// A small, optional quest. The player can leave/re-enter at any stage without penalty.
export const QUEST_STEPS = ['spell','crate','craft','bridge','event','done'];
export const QUEST_PHRASES = {
  spell: ['open','the','chest'],
  craft: ['make','a','bridge'],
  bridge: ['cross','the','bridge'],
};
export const QUEST_EVENTS = [
  { prompt:'A butterfly needs help. Find a flower!', answer:'flower', choices:['flower','stone','leaf'], sprites:['flower_red','cave_00','forest_04'] },
  { prompt:'A little bird is hungry. Find a berry!', answer:'berry', choices:['leaf','berry','stone'], sprites:['forest_04','forest_06','cave_00'] },
  { prompt:'A friend needs shade. Find a leaf!', answer:'leaf', choices:['stone','flower','leaf'], sprites:['cave_00','flower_red','forest_04'] },
];
const initialCrate=()=>({player:[0,1],crate:[1,1]});
export const newWordQuest=(event=Math.floor(Math.random()*QUEST_EVENTS.length))=>({version:1,step:0,words:0,event:Number.isInteger(event)&&event>=0&&event<QUEST_EVENTS.length?event:0,...initialCrate()});
const validCell=(p)=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&Number.isInteger(p[1])&&p[0]>=0&&p[0]<=3&&p[1]>=0&&p[1]<=2;
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export function restoreWordQuest(value) {
  if(!value||value.version!==1||!Number.isInteger(value.step)||value.step<0||value.step>=QUEST_STEPS.length) return newWordQuest();
  const next=newWordQuest(value.event);
  next.step=value.step;
  const phrase=QUEST_PHRASES[QUEST_STEPS[next.step]];
  next.words=phrase&&Number.isInteger(value.words)&&value.words>=0&&value.words<phrase.length?value.words:0;
  if(next.step===1&&validCell(value.player)&&validCell(value.crate)&&!same(value.player,value.crate)) {
    next.player=[...value.player];next.crate=[...value.crate];
    if(same(next.crate,[3,1])){next.step=2;next.words=0;}
  }
  return next;
}
export function questWord(state,word) {
  const phrase=QUEST_PHRASES[QUEST_STEPS[state.step]];
  if(!phrase||phrase[state.words]!==word) return {state,correct:false};
  const words=state.words+1;
  return {state:words===phrase.length?{...state,step:state.step+1,words:0}:{...state,words},correct:true};
}
export function questMove(state,dx,dy) {
  if(state.step!==1||Math.abs(dx)+Math.abs(dy)!==1||!Number.isInteger(dx)||!Number.isInteger(dy))return state;
  const p=[state.player[0]+dx,state.player[1]+dy];
  if(!validCell(p))return state;
  let c=state.crate;
  if(same(p,c)){
    c=[c[0]+dx,c[1]+dy];
    if(!validCell(c))return state;
  }
  return {...state,player:p,crate:c,step:same(c,[3,1])?2:1,words:0};
}
export const resetQuestCrate=state=>state.step===1?{...state,...initialCrate()}:state;
export function questEvent(state,word){
  if(state.step!==4||QUEST_EVENTS[state.event].answer!==word)return {state,correct:false};
  return {state:{...state,step:5},correct:true};
}
