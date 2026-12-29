// The few building blocks that every activity is made of. An activity returns a board (what you see) and a task (what to do now).
import { escape } from './html.js';

export const choice = (act, value, words, { on } = {}) => `<button type="button" class="choice" data-act="${act}" data-value="${escape(value)}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${words}</button>`;
export const go = (act, value, words) => `<button type="button" class="primary" data-act="${act}" data-value="${escape(value)}">${words}</button>`;
export const choices = (act, list) => list.map(([value, words]) => choice(act, value, words)).join('');

// A slip of paper with a small label. The body may hold markup, so whoever calls it escapes what came from a recording.
export const slip = (label, body, tone = '') => `<div class="slip ${tone}"><span class="label">${label}</span><div class="body">${body}</div></div>`;
export const bits = (list) => `<div class="bits">${list.map((x) => (typeof x === 'string' ? `<span>${escape(x)}</span>` : `<span class="${x.tone ?? ''}">${escape(x.text)}</span>`)).join('')}</div>`;
export const bars = (list, { digits = 1, max = 1 } = {}) => `<dl class="bars">${list.map(({ name, share, tone = '', words }) => `<div class="${tone}"><dt>${escape(name)}</dt><dd><i style="width:${Math.min(100, (100 * share) / max)}%"></i><b>${words ?? `${(100 * share).toFixed(digits)}%`}</b></dd></div>`).join('')}</dl>`;
export const stats = (...list) => `<dl class="stats">${list.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
// What a press or a slider changes. On a phone the page keeps this part and the task below it in view.
export const look = (body) => `<div class="look" data-look>${body}</div>`;
export const more = (title, body) => `<details><summary>${title}</summary>${body}</details>`;
export const quiet = (text) => `<p class="sub">${text}</p>`;

// How a piece of text is named, on its own and in a sentence. Some pieces can’t be seen, so they have a name.
const names = { ' ': 'a space', '.': 'a full stop', ',': 'a comma', '.\n': 'a full stop and a new line', '.\n\n': 'a full stop and an empty line' };
export const label = (text) => names[text] ?? text.trim();
export const said = (text) => names[text] ?? `“${escape(text.trim())}”`;

// What the last press meant. Green and red are never the only sign, so the word says it too.
export const reply = (last) => (last ? `<p class="${last.right ? 'yes' : last.possible ? 'possible' : 'no'}">${last.say}</p>` : '');

export const count = (n) => n.toLocaleString('en-US');

// Dice that fall the same way when somebody goes one step back and forward again.
export const dice = (seed) => {
  let t = (seed * 0x6D2B79F5 + 0x9E3779B9) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// A slider with a step button on each side, because a finger is too wide for small steps.
export const slider = (name, label, { min, max, step, value, words = value }) => {
  const to = (by) => Math.min(max, Math.max(min, Number((value + by).toFixed(4))));
  const button = (by, sign, say) => `<button type="button" class="nudge" data-act="set" data-name="${name}" data-value="${to(by)}" aria-label="${label}, ${say}"${to(by) === value ? ' disabled' : ''}>${sign}</button>`;
  return `<div class="slider"><label for="s-${name}">${label}</label><output for="s-${name}">${words}</output>${button(-step, '−', 'less')}<input id="s-${name}" type="range" data-act="set" data-name="${name}" min="${min}" max="${max}" step="${step}" value="${value}" aria-valuetext="${String(words).replace(/<[^>]*>/g, '')}">${button(step, '+', 'more')}</div>`;
};

// A line of text that the visitor can change. What is typed stays in the browser.
export const field = (act, label, value) => `<label class="field"><span class="label">${label}</span><input type="text" id="f-${act}" data-act="${act}" value="${escape(value)}" maxlength="70" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label>`;

// Small pictures made of words, for the text below an activity.
export const cards = (...list) => `<div class="cards">${list.map(([name, text, tone = '']) => `<div class="slip ${tone}"><h4>${name}</h4>${text.startsWith('<') ? text : `<p>${text}</p>`}</div>`).join('')}</div>`;
export const facts = (...list) => `<dl class="facts">${list.map(([n, what]) => `<div><dt>${what}</dt><dd>${n}</dd></div>`).join('')}</dl>`;
export const table = (head, ...rows) => `<table class="figures"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
