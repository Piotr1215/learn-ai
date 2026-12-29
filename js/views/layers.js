import { inside } from '../data-files.js';
import { link } from '../entries.js';
import { escape, number, percent } from '../html.js';
import { back, button, goStep, nextStep, numbers, said, shown, steps, tickets, which } from '../parts.js';

const { trace, places, size } = inside;
const last = size.layers;
const ff = trace.feed_forward;
const unit = ff.example_unit;
const name = (layer) => (layer === 0 ? 'Starting row' : layer === last ? 'After the last layer' : `After layer ${layer}`);
const color = { ' ready': 'mint', ' open': 'blue' };

const list = [
  { title: 'Add what the pieces shared', body: () => `<p>We follow the first number. The others change alongside it.</p>
    ${numbers([{ label: 'The list so far', values: trace.start }, { label: 'What the pieces shared', values: trace.all_heads_add, tone: 'tape' }, { label: 'Added up', values: trace.after_attention, tone: 'sum' }], '1,024', 0)}
    <p>The old list takes a straight path and we add the change to it. This is called a residual connection. ${link('attention', 'See the shares')}</p>` },
  { title: 'Work on this piece alone', body: () => `<p>After mixing across the sentence, one set of learned rules works on each position separately. This is the feed-forward part. A rescaled copy of the list grows into ${ff.units.toLocaleString('en')} signals, and a gate next to each signal controls how much of it gets through. Here is one of them, number ${unit.unit}.</p>
    <div class="gate"><p><span>Signal</span><b>${number(unit.up, 4)}</b></p><p><span>Gate</span><b>${number(unit.gate, 4)}</b></p><p><span>Gate, softened</span><b>${number(unit.opened, 4)}</b></p><p class="sum"><span>Signal times gate</span><b>${number(unit.product, 4)}</b></p></div>
    <p>To soften the gate, turn its number into a share between zero and one, then multiply the number by that share. A gate far below zero ends up near zero and lets almost nothing through. A gate far above zero stays as it is.</p>
    <p>Learned rows mix all ${ff.units.toLocaleString('en')} products back into 1,024 changes.</p>
    ${numbers([{ label: `Number ${unit.unit} adds`, values: unit.adds }, { label: 'All of them together', values: ff.adds, tone: 'tape' }], '1,024', 0)}
    <p class="fine">This way of softening is called SiLU, the sigmoid linear unit.</p>` },
  { title: 'Add the change', body: () => `${numbers([{ label: 'After sharing', values: trace.after_attention }, { label: 'The change', values: ff.adds, tone: 'tape' }, { label: 'The list after layer 1', values: trace.end, tone: 'sum' }], '1,024', 0)}
    <p>The next layer gets this new list, and every layer has its own learned rows. The numbers the model learned stay fixed while it writes. After ${last} layers the list is ready to be turned into chances. ${link('chances', 'Turn a list into chances')}</p>` },
];

export default {
  start: () => ({ at: 1, layer: 24, all: false, step: 0, reached: 0 }),

  act(state, act, value) {
    if (act === 'at') return { ...state, at: Number(value) };
    if (act === 'layer') return { ...state, layer: Math.min(last, Math.max(0, Number(value))) };
    if (act === 'all') return { ...state, all: !state.all };
    if (act === 'step') return { ...goStep(state, value), at: 1 };
    if (act === 'close') return { ...state, step: 0, reached: 0 };
    return state;
  },

  draw(state) {
    const { at, layer, all, step } = state;
    const place = places[at];
    const guess = place.guesses[layer];
    const best = guess.top[0];
    return {
      lead: 'Each round changes the list of numbers for every piece. A round is called a layer. If we read the list here, what would come next?',
      work: `<div class="slip"><p class="caption">Customer note</p>${tickets(inside.tokens, { active: place.at, pick: { 2: 0, 7: 1 }, later: (i) => i > place.at })}
        <div class="reading"><p class="caption">${name(layer)}${layer < last ? ' <span class="early">Early reading</span>' : ' <span class="final">Final chances</span>'}</p>
          <ol class="ranking">${guess.top.map((x, i) => `<li><span class="rank">${i + 1}</span><span class="name">${shown(x.text)}</span><span class="long" aria-hidden="true"><i class="${color[x.text] ?? ''}" style="width:${x.chance * 100}%"></i></span><b>${percent(x.chance)}</b></li>`).join('')}</ol></div></div>
        <div class="fork"><div class="climb" aria-hidden="true">${place.guesses.map((x) => `<i class="${color[x.top[0].text] ?? ''}${x.layer === layer ? ' here' : ''}" style="height:${12 + x.top[0].chance * 88}%"></i>`).join('')}</div>
        <label class="range"><span class="unseen">Layer</span><input type="range" min="0" max="${last}" value="${layer}" data-act="layer" aria-valuetext="${name(layer)}: ${said(best.text)}, ${percent(best.chance)}"></label>
        <div class="row">${layer > 0 ? button('layer', layer - 1, 'One layer back', { key: '1' }) : ''}${layer < last ? button('layer', layer + 1, 'One layer on', { main: true, key: '2' }) + button('layer', last, 'Last layer') : ''}${which(at)}${button('all', '', all ? 'Hide all guesses' : 'All guesses')}</div>
        <p class="feedback">${layer === last ? 'It’s still the same text. Only the working lists changed. ' : ''}We’re borrowing the final reading step early. The model hasn’t written any of these guesses${layer === last ? ', and only the last list counts.' : '.'}</p>
        ${all ? `<div class="panel"><table class="figures"><thead><tr><th scope="col">Layer</th><th scope="col">Best guess</th><th scope="col">Share</th></tr></thead><tbody>${place.guesses.map((x) => `<tr${x.layer === layer ? ' class="here"' : ''}><td>${x.layer}</td><th scope="row">${escape(x.top[0].text.trim() || 'Space')}</th><td>${percent(x.top[0].chance)}</td></tr>`).join('')}</tbody></table></div>` : ''}
        ${step ? steps(list, state) + `<div class="row">${nextStep(list, state)}${button('close', '', 'Follow the guess')}</div>` : `<div class="row">${button('step', 1, 'Open the first layer')}</div>`}</div>`,
      foot: `${back}<span class="onward">${link('chances', undefined, 'n')}</span>`,
    };
  },

  tell: ({ at, layer }) => { const x = places[at].guesses[layer].top[0]; return `${name(layer)}: ${said(x.text)}, ${percent(x.chance)}.`; },
};
