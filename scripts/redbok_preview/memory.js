// A reload starts with a fresh room, irrespective of the player's real save.
const values = new Map();
export const memory = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, String(value)),
  removeItem: key => values.delete(key),
};
