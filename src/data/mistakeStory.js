export const MISTAKE_TASKS = Object.freeze([
  { goal:'mushroom', wrong:'bee', label:'Найдём гриб для друга', choices:[['bee','forest_05'],['mushroom','forest_01'],['leaf','forest_04']] },
  { goal:'leaf', wrong:'berry', label:'Поможем Редбоку найти лист', choices:[['leaf','forest_04'],['mushroom','forest_01'],['berry','forest_06']] },
  { goal:'bee', wrong:'mushroom', label:'Теперь найдём пчёлку', choices:[['berry','forest_06'],['mushroom','forest_01'],['bee','forest_05']] },
]);
export const newMistakeStory = () => ({ index:0, solved:false });
export const currentMistake = state => MISTAKE_TASKS[state.index] ?? null;
export function chooseMistake(state, word) {
  const task=currentMistake(state);
  if (!task || state.solved || !task.choices.some(([id])=>id===word)) return { ...state };
  return word===task.goal ? { ...state, solved:true } : { ...state };
}
export function nextMistake(state) {
  return state.solved && currentMistake(state) ? {index:state.index+1,solved:false} : {...state};
}
