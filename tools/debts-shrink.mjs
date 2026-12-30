// debts-shrink.mjs <the older list>, with the newer list on stdin. Fails when an old problem was added by hand.
import { readFileSync } from 'node:fs';
import { compare } from './teaching.mjs';
const { added } = compare(JSON.parse(readFileSync(0, 'utf8')), JSON.parse(process.argv[2]));
if (added.length) { console.error(`tools/teaching-debts.json may only get shorter. Added: ${added.join(', ')}`); process.exit(1); }
