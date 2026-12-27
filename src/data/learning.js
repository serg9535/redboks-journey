// Ошибки и подошедшие повторения раньше знакомых уверенных слов; порядок внутри группы случаен.
export function reviewOrder(entries, learning = {}, now = Date.now(), random = Math.random) {
  const seen = new Set();
  const priority = (entry) => {
    const state = learning?.[entry.word];
    if (!state) return 1;
    if (state.mistakes > 0 && !(state.streak >= 3)) return 3;
    return Number.isFinite(state.due) && state.due <= now ? 2 : 0;
  };
  return entries.filter(entry => {
    if (seen.has(entry.word)) return false;
    seen.add(entry.word); return true;
  }).map(entry => ({ entry, priority: priority(entry), tie: random() }))
    .sort((a, b) => b.priority - a.priority || a.tie - b.tie).map(item => item.entry);
}
