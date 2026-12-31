import { readFileSync } from 'node:fs'; import { prepare } from '../js/play/collection.js';
const data = JSON.parse(readFileSync(new URL('../data/crawl.json', import.meta.url))), labels = { tip: 'in', advert: 'out', report: 'in', profile: 'out', menu: 'out', notice: 'in' };
export const files = ['31 May', '1 June'].flatMap((cutoff) => [false, true].map((english) => [`${cutoff}${english ? ', English' : ''}`, prepare({ labels, trim: true, unique: true, english, cutoff }, data).filter((r) => !r.reason).map((r) => r.line)]));
