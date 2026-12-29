// Turns the few marks in a lesson into markup:
//   ==important words==    [words](key of a source or a talk)    lesson 9
import { sources, talks } from './sources.js';

export const film = ([, id], from = 0) => `https://www.youtube.com/watch?v=${id}${from ? `&amp;t=${from}s` : ''}`;
const address = (key) => (sources[key] ? sources[key][2] : film(talks[key]));

export const out = (url, words) => `<a class="out" href="${url}" target="_blank" rel="noopener">${words}<span class="sr"> (opens in a new tab)</span></a>`;

export const rich = (text, slug = () => null) => text
  .replace(/==(.+?)==/g, '<mark>$1</mark>')
  .replace(/\[([^\]]+)\]\((\w+)\)/g, (_, words, key) => out(address(key), words))
  .replace(/\b([Ll]esson) (\d+)\b/g, (all, word, n) => (slug(n) ? `<a href="#${slug(n)}">${word} ${n}</a>` : all));

// The explanation: a heading opens a stop, {2} is a drawing, markup is a small picture made of words, and the rest is a paragraph.
export function reading(list, slug, figures = {}) {
  const one = (x) => {
    const drawing = x.match(/^\{(\d)\}$/);
    if (drawing) return `<figure>${figures[drawing[1]][0]()}<figcaption>${figures[drawing[1]][1]}</figcaption></figure>`;
    return rich(x.startsWith('<') ? x : `<p>${x}</p>`, slug);
  };
  const stops = list.reduce((all, x) => { if (x.startsWith('## ')) all.push(`<h3>${x.slice(3)}</h3>`); else all[all.length - 1] += one(x); return all; }, ['']);
  return stops.map((x) => (x.startsWith('<h3>') ? `<section class="stop">${x}</section>` : x)).join('');
}

// The same words without the marks, for a screen reader.
export const plain = (text) => text.replace(/\[([^\]]+)\]\(\w+\)/g, '$1').replaceAll('==', '');

// 4832 seconds become 1:20:32.
export const clock = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].filter((n, i) => i || n).map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':');
