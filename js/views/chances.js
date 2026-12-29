import { inside, writing } from '../data-files.js';
import { link } from '../entries.js';
import { number, percent } from '../html.js';
import { back, button, goStep, group, marker, nextStep, numbers, shown, steps } from '../parts.js';

const root = writing.tree;
const pieces = [' open', ' closed'].map((text) => root.top.find((x) => x.text === text));
const { settings } = root.temperature;
const best = root.top[0].score;
const names = { '0.5': 'More focused', '1.0': 'Original', '2.0': 'More spread out' };
const share = (t, piece) => settings[t].chances[piece.id];
const land = (u, t) => (u < share(t, pieces[0]) ? 0 : u < share(t, pieces[0]) + share(t, pieces[1]) ? 1 : 2);

const list = ({ word, t }) => {
  const i = word === 'closed' ? 1 : 0;
  const piece = pieces[i];
  const out = inside.output[piece.text];
  const set = settings[t];
  const swap = group('Which piece', button('word', 'open', 'open', { on: i === 0 }) + button('word', 'closed', 'closed', { on: i === 1 }));
  return [
    { title: 'Compare the last list', body: () => `${swap}<p>The last “is” now has a list shaped by the words so far. The model compares it with a row for each possible next piece. Match the numbers in the same position, multiply them, then add all 1,024 products.</p>
      ${numbers([{ label: 'The last list', values: inside.places[1].final }, { label: `The row of “${word}”`, values: out.row, tone: 'mint' }, { label: 'Multiplied', values: out.products, tone: 'sum' }], '1,024')}
      <p>All 1,024 products together make <b>${number(out.score, 3)}</b>. That total is a score. A larger score gives a piece a better chance here.</p>` },
    { title: 'Turn scores into shares', body: () => `${swap}<p>Take the highest score off every score${t === '1.0' ? '' : ` and divide by ${Number(t)}, the temperature`}. Raise e, about 2.718, to each result. That turns the best one into 1 and every other one into a smaller positive amount.</p>
      <table class="figures"><thead><tr><th scope="col">Piece</th><th scope="col">Score</th><th scope="col">Amount</th></tr></thead><tbody>${root.top.map((x) => `<tr${x === piece ? ' class="here"' : ''}><th scope="row">${shown(x.text)}</th><td>${number(x.score, 3)}</td><td>${number(Math.exp((x.score - best) / Number(t)), 4)}</td></tr>`).join('')}<tr><th scope="row">All ${inside.size.rows.toLocaleString('en')} together</th><td></td><td>${number(set.denominator, 4)}</td></tr></tbody></table>
      <p>The share of “${word}” is its amount divided by that total: <b>${percent(share(t, piece))}</b>. This way of making shares is called softmax.</p>` },
    { title: 'Pick and repeat', body: () => `<p>A chat can choose a piece, put it at the end and ask again. Some chats narrow the choices first. The model itself always returns the same shares for the same text. The draw makes two answers differ.</p>
      <p><a href="#next">Try it in the note</a></p>` },
  ];
};

export default {
  start: () => ({ draw: null, mode: null, t: '1.0', pinned: false, word: 'open', step: 0, reached: 0 }),

  act(state, name, value) {
    if (name === 'draw') return { ...state, draw: Math.random(), mode: 'draw', pinned: false };
    if (name === 'highest') return { ...state, draw: null, mode: 'highest' };
    if (name === 'pin') return { ...state, draw: 0.1, mode: 'draw', pinned: true };
    if (name === 't' && settings[value]) return { ...state, t: value, mode: state.mode === 'highest' ? 'highest' : 'draw', draw: state.draw ?? 0.1, pinned: state.pinned || state.draw === null };
    if (name === 'word') return { ...state, word: value };
    if (name === 'step') return { ...goStep(state, value) };
    return state;
  },

  draw(state) {
    const { draw, mode, t, pinned } = state;
    const hit = mode === 'highest' ? 0 : draw === null ? null : land(draw, t);
    const rest = settings[t].everything_else;
    const steps_ = list(state);
    const blank = hit === null ? '<span class="gap">?</span>' : hit === 2 ? '<span class="gap">…</span>' : `<span class="new"> ${pieces[hit].text.trim()}</span>`;
    return {
      lead: 'A model gives each possible next piece a share. A chat can draw from those shares.',
      work: `<div class="slip"><p class="caption">Customer note</p><p class="draft">${root.text}${hit === null || hit === 2 ? ' ' : ''}${blank}</p>
          <p class="feedback">${mode === 'highest' ? 'Picking the highest gives the same answer here every time.' : hit === null ? '' : hit === 2 ? 'Another piece. This strip groups all the others together.' : `The mark landed on “${pieces[hit].text.trim()}”.`}</p></div>
        <div class="fork"><div class="wheel"><div class="bar tall" role="img" aria-label="${pieces.map((x) => `${x.text.trim()} ${percent(share(t, x))}`).join(', ')}, other pieces ${percent(rest)}">${pieces.map((x, i) => `<i class="${i ? 'second' : 'first'}" style="flex-basis:${share(t, x) * 100}%"></i>`).join('')}<i class="rest"></i></div>
          ${draw === null ? '' : `<span class="tick" style="left:${draw * 100}%"></span>`}</div>
        <ul class="legend">${pieces.map((x, i) => `<li${hit === i ? ' class="hit"' : ''}>${marker(i)} ${x.text.trim()} <b>${percent(share(t, x))}</b></li>`).join('')}<li${hit === 2 ? ' class="hit"' : ''}><i class="none"></i> Other pieces <b>${percent(rest)}</b></li></ul>
        <div class="row">${button('draw', '', draw === null || pinned ? 'Draw a piece' : 'Draw again', { main: true, key: '1' })}${button('highest', '', 'Pick the highest', { key: '2' })}${mode ? button('pin', '', 'Try the same draw', { on: pinned }) : ''}</div>
        ${pinned ? '<p class="fine">Example draw at 10%. The mark stays where it is while you change the spread.</p>' : ''}
        ${mode ? `<h2>Change the spread</h2>${group('Spread', Object.keys(names).map((x) => button('t', x, names[x], { on: x === t })).join(''))}
          <p class="feedback">${t === '1.0' ? 'The setting that changes the spread is called temperature. At the original setting it is 1.' : `Temperature ${Number(t)}. The order stays the same. The shares change. A different draw can also change the result.`}</p>` : ''}
        ${steps(steps_, state)}<div class="row">${state.reached ? nextStep(steps_, state) : button('step', 1, 'How did “open” get 13.9%?')}</div></div>`,
      foot: `${back}<span class="onward">${link('training', undefined, 'n')}</span>`,
    };
  },

  tell: ({ draw, mode, t }) => { const hit = mode === 'highest' ? 0 : draw === null ? null : land(draw, t); return hit === null ? '' : hit === 2 ? 'Another piece.' : `${pieces[hit].text.trim()}, ${percent(share(t, pieces[hit]))}.`; },
};
