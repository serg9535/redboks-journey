import { reviewOrder } from './learning.js';
import { getLearning, recordAnswer } from './progress.js';

// Each story owns its storage slot and vocabulary. The saved order is also the
// answer key for a review, so a reload must never shuffle a task in progress.
export function makeEpisode({ id, load, save, steps, end, select = () => ({}), valid = () => true }) {
  function start(review = false, previous) {
    const context = select(review ? previous : null);
    const entries = steps(context);
    const order = entries.map(s => s.word);
    const words = review ? reviewOrder(entries,getLearning()).map(s => s.word) : order;
    if (review && words.join() === order.join()) [words[1],words[2]] = [words[2],words[1]];
    return { id, ...context, review, words, index:0, misses:0, helped:false, score:0 };
  }

  function resume() {
    const s = load();
    if (s?.id !== id || !valid(s)) return start();
    const order = steps(s).map(step => step.word);
    if (typeof s.review !== 'boolean' || typeof s.helped !== 'boolean' ||
        !Number.isInteger(s.index) || s.index < 0 || s.index > order.length ||
        !Number.isInteger(s.score) || s.score < 0 || s.score > s.index ||
        !Number.isInteger(s.misses) || s.misses < 0 || (s.misses >= 2 && !s.helped) ||
        !Array.isArray(s.words) || s.words.length !== order.length || !order.every(w => s.words.includes(w)) ||
        (!s.review && s.words.join() !== order.join())) return start();
    return s;
  }

  function request(state) {
    const word = state.words[state.index];
    if (!word) return end;
    const step = steps(state).find(s => s.word === word);
    if (!state.review) return step;
    return { word, phrase:'Find '+(step.article ?? 'the')+' '+word+'.', clip:'find-'+word, hint:'Найди '+step.object };
  }

  function help(state) {
    state.helped = true;
    save(state);
  }

  function answer(state, chosen) {
    const word = state.words[state.index];
    if (!word || !state.words.includes(chosen)) return false;
    const correct = word === chosen;
    if (!state.helped && state.misses === 0) {
      recordAnswer(word,correct);
      if (correct) state.score++;
    }
    if (correct) {
      state.index++;
      state.misses = 0;
      state.helped = false;
    } else {
      state.misses++;
      if (state.misses >= 2) state.helped = true;
    }
    save(state);
    return correct;
  }
  return { id, start, resume, save, request, help, answer };
}
