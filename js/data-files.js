// The recordings. A lesson loads only what it needs, so that one missing file never blocks the others.
const load = async (name) => {
  const answer = await fetch(new URL(`../data/${name}.json`, import.meta.url), { cache: 'no-cache' }); // an old recording and a new lesson would not fit together
  if (!answer.ok) throw new Error(`The recording “${name}” could not be loaded (${answer.status}).`);
  return answer.json();
};
const loaded = new Map();
export const recording = (name) => {
  if (!loaded.has(name)) loaded.set(name, load(name).catch((error) => { loaded.delete(name); throw error; }));
  return loaded.get(name);
};
