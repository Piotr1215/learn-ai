// What this browser remembers. Everything works without it.
const KEY = 'ai-by-hand';

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
};

export const get = (name) => read()[name];

export const set = (name, value) => {
  try { localStorage.setItem(KEY, JSON.stringify({ ...read(), [name]: value })); } catch { /* private window, or storage is full */ }
};
