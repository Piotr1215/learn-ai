// Export the same invented shop examples used by the lessons.
// Run from the repository root: node tools/python-training.mjs
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// The optional source directory lets a scratch export use another checkout.
const source = resolve(process.argv[2] ?? '.');
const data = await import(pathToFileURL(resolve(source, 'js/data.js')));
const lab = await import(pathToFileURL(resolve(source, 'js/lab.js')));
if (!Array.isArray(data.shift)) throw new Error('js/data.js must export the fresh shift examples');
const examples = {
  training: data.training,
  unseen: data.unseen,
  refunds: data.refunds,
  customers: lab.customers,
  shift: data.shift,
};
await writeFile(new URL('../data/python-training.json', import.meta.url), JSON.stringify(examples, null, 2) + '\n');
console.log('Exported shop examples to data/python-training.json');
