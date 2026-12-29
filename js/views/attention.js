import { inside } from '../data-files.js';
import { link } from '../entries.js';
import { number, percent } from '../html.js';
import { back, button, goStep, group, nextStep, numbers, said, steps, tickets, which } from '../parts.js';

const { trace, places, size, tokens } = inside;
const pick = { 2: 0, 7: 1 };
const word = (i) => said(tokens[i].text);

const work = (source) => {
  const from = trace.tokens[source];
  const total = trace.tokens.length;
  return [
    { title: 'Make three lists', body: () => `<p>A copy of the input is rescaled first, so very large values do not dominate just because of their size. For each new number, a learned row multiplies matching entries and adds the products. Different rows make different lists.</p>
      ${numbers([{ label: 'The list of “is”', values: trace.start }, { label: 'Rescaled', values: trace.normed }], '1,024')}
      ${numbers([{ label: 'What “is” looks for, the query', values: trace.query.before_position, tone: 'blue' }, { label: `What ${word(source)} offers, the key`, values: from.key.before_position, tone: 'mint' }, { label: `What ${word(source)} can pass along, the value`, values: from.value, tone: 'tape' }], trace.numbers_per_head)}
      <details><summary>The exact rescaling</summary><p>Square each number, average the squares, add 0.000001 and take the square root. Divide each original number by that and apply its learned multiplier. This is called root mean square normalization.</p></details>` },
    { title: 'Put them in order', body: () => `<p>In each list of ${trace.numbers_per_head} numbers, the first half is paired with the second. Each pair turns at its own rate as the position grows, so the match depends on how far apart two pieces are. The value stays put.</p>
      ${numbers([{ label: 'Query before position', values: trace.query.before_position, tone: 'blue' }, { label: 'Query with position', values: trace.query.with_position, tone: 'blue' }, { label: 'Key before position', values: from.key.before_position, tone: 'mint' }, { label: 'Key with position', values: from.key.with_position, tone: 'mint' }], trace.numbers_per_head)}
      <p class="fine">This is called rotary position encoding.</p>` },
    { title: 'Compare with each visible piece', body: () => `<p>Match the ${trace.numbers_per_head} query and key entries, multiply partners and add. Divide by the square root of ${trace.numbers_per_head} to keep the scores from spreading too far apart. Then turn the scores into positive amounts by raising the number e, about 2.718, to each score, and divide each amount by the total.</p>
      <table class="figures"><thead><tr><th scope="col">Piece</th><th scope="col">Sum</th><th scope="col">Divided</th><th scope="col">Share</th></tr></thead><tbody>${trace.tokens.map((x, i) => `<tr${i === source ? ' class="here"' : ''}><th scope="row">${i === total - 1 ? 'is, the second' : i === 2 ? 'is, the first' : x.text.trim()}</th><td>${number(x.match, 4)}</td><td>${number(x.scaled, 4)}</td><td>${percent(x.share, 2)}</td></tr>`).join('')}</tbody></table>
      <p>This leaves ${percent(from.share, 2)} for ${word(source)} here. Turning scores into shares like this is called softmax.</p>` },
    { title: 'Pass it on', body: () => `<p>Each piece sends its value, made smaller by its share. All the parts are added up, column by column.</p>
      ${numbers([{ label: `Value of ${word(source)}`, values: from.value, tone: 'tape' }, { label: `Times ${percent(from.share, 2)}`, values: from.passed_on, tone: 'tape' }, { label: 'All pieces added up', values: trace.mix }], trace.numbers_per_head, 0)}
      <p>The same happens in ${size.heads} heads at the same time. Learned rows combine their lists back into 1,024 numbers.</p>
      ${numbers([{ label: 'This head adds', values: trace.this_head_adds }, { label: 'All heads together', values: trace.all_heads_add }], '1,024', 0)}
      <p>Keep the old list too. The next stop shows how the two are added. ${link('layers', 'See what a layer adds')}</p>` },
  ];
};

export default {
  start: () => ({ at: 0, answer: null, shares: false, blank: false, view: 'average', layer: 1, head: 3, source: 6, step: 0, reached: 0 }),

  act(state, name, value) {
    if (name === 'at') return { ...state, at: Number(value), view: state.view === 'trace' ? 'average' : state.view, step: 0, reached: 0 };
    if (name === 'answer') return { ...state, answer: value };
    if (name === 'blank') return { ...state, blank: !state.blank };
    if (name === 'shares') return { ...state, shares: true, at: 1 };
    if (name === 'view') return { ...state, view: value, step: 0, reached: 0, ...(value === 'trace' ? { at: 1, layer: 1, head: 3, source: 6, step: 1, reached: 1 } : {}) };
    if (name === 'layer' || name === 'head') return { ...state, view: 'heads', [name]: Number(value) };
    if (name === 'source') return { ...state, source: Number(value) };
    if (name === 'step') return goStep(state, value);
    return state;
  },

  draw(state) {
    const { at, answer, shares, blank, view, layer, head, source } = state;
    const place = places[at];
    const now = view === 'trace' ? trace.tokens.map((x) => x.share) : view === 'heads' ? place.attention.heads[layer - 1][head - 1] : place.attention.mean;
    const later = (i) => i > place.at;
    const cell = (token, i) => (later(i) ? 'Later' : shares ? `<i class="flow" style="height:${Math.max(3, now[i] * 100)}px"></i>${percent(now[i], view === 'heads' ? 0 : 1)}` : 'Can use');
    const list = work(source);
    return {
      lead: answer ? 'A piece can use itself and the pieces before it. What stands later is out of reach.' : 'Stop at the first “is”. Could it use “shop” yet?',
      work: `<div class="slip"><p class="caption">Customer note</p>
        ${answer ? tickets(tokens, { active: place.at, pick: view === 'trace' ? Object.fromEntries(tokens.map((_, i) => [i, i])) : pick, act: view === 'trace' ? 'source' : 'at', cell, later }) : tickets(tokens, { active: 2 })}
        <p class="feedback">${!answer ? '' : shares
          ? view === 'average' ? `Each piece can pass along part of its list of numbers. The shares used to mix them are called attention. On average, “Your” gets ${percent(place.attention.mean[0])}. This doesn’t prove it decided the answer.`
            : view === 'trace' ? `Layer 1, head 3: one head that gives “shop” a large share. We picked it because it shows the steps well. Touch another piece to follow that one.`
              : `The shares of layer ${layer}, head ${head}. Different heads look at different pieces, and nobody told them what to look for.`
          : at === 0 ? 'Only “Your order is” is available there.' : 'At the second “is”, “shop” is available too.'}</p></div>
        <div class="fork">${!answer ? group('Could it use “shop”?', button('answer', 'yes', 'Yes', { key: '1' }) + button('answer', 'no', 'No', { key: '2' }))
          : `<div class="row">${which(at)}${shares ? group('Which shares', button('view', 'average', 'Average', { on: view === 'average' }) + button('view', 'heads', 'Compare heads', { on: view === 'heads' }) + button('view', 'trace', 'Follow one share', { on: view === 'trace' })) : button('shares', '', 'Show shares', { main: true, key: '1' })}${shares ? '' : button('blank', '', 'What if the ending were visible?')}</div>`}
        ${view === 'heads' ? `<div class="row sliders"><label>Layer <output>${layer}</output><input type="range" min="1" max="${size.layers}" value="${layer}" data-act="layer"></label><label>Head <output>${head}</output><input type="range" min="1" max="${size.heads}" value="${head}" data-act="head"></label></div>` : ''}
        ${shares && view === 'average' ? '<p class="fine">Several comparisons run side by side. Each is a head. A layer is one round of work. This is the average over all heads in all layers.</p>' : ''}
        ${blank ? '<div class="panel sketch"><p class="draft">The shop is <span class="gap">?</span> for repairs</p><p class="draft">The shop is <span class="gap">?</span> to everyone</p><p>A model trained to fill gaps can use both sides. A model writing the next piece hasn’t got the ending yet.</p><p class="fine">A sketch, not a recording.</p></div>' : ''}
        ${view === 'trace' ? steps(list, state) + nextStep(list, state) : ''}</div>`,
      foot: `${back}<span class="onward">${link('layers', undefined, view === 'trace' ? undefined : 'n')}</span>`,
    };
  },

  tell: ({ at, answer, shares, view, layer, head }) => (!answer ? '' : !shares ? `The ${at ? 'second' : 'first'} “is” can use: ${places[at].before}.` : view === 'heads' ? `Layer ${layer}, head ${head}: ${places[at].attention.heads[layer - 1][head - 1].map((x, i) => `${tokens[i].text.trim()} ${percent(x, 0)}`).join(', ')}.` : ''),
};
