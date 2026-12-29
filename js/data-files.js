// The recordings, loaded once. See tools/record.py for how they were made.
const load = async (name) => {
  const answer = await fetch(new URL(`../data/${name}.json`, import.meta.url));
  if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
  return answer.json();
};

export const [writing, inside] = await Promise.all(['writing', 'inside'].map(load));
