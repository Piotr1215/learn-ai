// The recordings. A lesson loads only what it needs, so that one missing file never blocks the others.
const load = async (name) => {
  const answer = await fetch(new URL(`../data/${name}.json`, import.meta.url), { cache: 'no-cache' }); // an old recording and a new lesson would not fit together
  if (!answer.ok) throw new Error(`The recording “${name}” could not be loaded (${answer.status}).`);
  if (name === 'pages') {
    // The same held-back split as the neural model in lesson 21.
    const source = await fetch(new URL('../tools/library.txt', import.meta.url), { cache: 'no-cache' });
    if (!source.ok) throw new Error('The shop library did not arrive.');
    const lines = (await source.text()).split(/\r?\n/);
    const notes = (await answer.json()).map(i => lines[i]);
    if (notes.some(note => !note)) throw new Error('A page of the shop library is missing.');
    return notes;
  }
  return answer.json();
};
const loaded = new Map();
export const recording = (name) => {
  if (!loaded.has(name)) loaded.set(name, load(name).catch((error) => { loaded.delete(name); throw error; }));
  return loaded.get(name);
};
