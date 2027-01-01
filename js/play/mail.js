// One job for three lessons: who gets a new mug? A neuron, a layer and a look back each solve
// what the one before couldn't. The networks train here, on the messages the reader sees.
import { inside } from '../diagram.js';
import { escape } from '../html.js';
import { choice, dice, go, look } from '../kit.js';
import { ask, encode, prepare, start, teach } from '../shared-model.js';

const words = text => text.toLowerCase().match(/[\p{L}’]+/gu) ?? [];
// 1 means that the customer needs a new mug.
export const sorted = [
  ['My mug arrived broken.', 1], ['The handle snapped off.', 1], ['The rim cracked.', 1],
  ['Is the mug dishwasher safe?', 0], ['Can I buy a lid?', 0], ['My mug arrived whole.', 0],
];
export const pairs = [
  ['My mug is broken.', 1], ['My mug is not broken.', 0], ['My mug is whole.', 0], ['My mug is not whole.', 1],
];
export const twins = ['The mug is broken and the lid is whole.', 'The lid is broken and the mug is whole.'];
export const fresh = 'My mug cracked.', without = 'My mug';
const denial = pairs[1][0];

const squash = x => 1 / (1 + Math.exp(-x));
// Without `hidden` this is one neuron: a weight for every word, added up. With it, a layer of
// neurons reads the words first and the last neuron adds up their signals.
export function learn(examples, hidden = 0) {
  const list = [...new Set(examples.flatMap(([text]) => words(text)))];
  const clues = text => { const seen = words(text); return list.map(word => Number(seen.includes(word))); };
  const cards = examples.map(([text, needs]) => [clues(text), needs]);
  let roll = 700, last = 0;
  const start = () => dice(roll++) * 2 - 1;
  const layer = Array.from({ length: hidden }, () => list.map(start)), lean = layer.map(() => 0);
  const weights = hidden ? layer.map(() => 0.8 + start() / 2) : list.map(() => 0);
  const read = x => layer.map((row, i) => squash(row.reduce((sum, w, j) => sum + w * x[j], lean[i])));
  const add = signals => signals.reduce((sum, v, i) => sum + v * weights[i], last);
  for (let round = 0; round < (hidden ? 4000 : 400); round++) for (const [x, needs] of cards) {
    const signals = hidden ? read(x) : x, miss = (hidden ? 0.3 : 0.1) * (needs - squash(add(signals)));
    signals.forEach((v, i) => {
      if (hidden) {
        const share = miss * weights[i] * v * (1 - v);
        lean[i] += share;
        x.forEach((clue, j) => { layer[i][j] += share * clue; });
      }
      weights[i] += miss * v;
    });
    last += miss;
  }
  const total = text => { const x = clues(text); return add(hidden ? read(x) : x); };
  return { list, layer, lean, weights, start: last, total, offers: text => total(text) > 0, signals: text => read(clues(text)) };
}
const once = make => { let kept; return () => (kept ??= make()); };
export const first = once(() => learn(sorted));
export const single = once(() => learn([...sorted, ...pairs]));
export const network = once(() => learn([...sorted, ...pairs], 2));

const send = offer => offer ? 'New mug' : 'No mug';
const verdict = (offer, needs) => `<b class="${Boolean(needs) === offer ? 'yes' : 'no'}">${Boolean(needs) === offer ? '✓' : '✗'} ${send(offer)}</b>`;
const list = rows => look(`<ul class="mail-rows">${rows.map(([text, end]) => `<li><span>${text}</span>${end}</li>`).join('')}</ul>`);
const mail = (examples, offers) => list(examples.map(([text, needs]) => [escape(text), offers ? verdict(offers(text), needs) : '<i>…</i>']));
const plain = copy => copy.replace(/<[^>]+>/g, ' ');
const tell = play => s => { const v = play.draw(s); return `${v.head} ${plain(v.copy)}`; };

// A neuron as a tug of war. Every word pulls to one side, as hard as its weight says.
function tug(model, shown, sum) {
  const pull = word => model.weights[model.list.indexOf(word)];
  const most = Math.max(...model.weights.map(Math.abs), Math.abs(sum ?? 0));
  const row = (name, value, tone = '') => `<div class="tug-row ${tone}"><span>${escape(name)}</span><div class="tug-rope ${value > 0 ? 'to-mug' : 'to-none'}"><i style="--pull:${Math.round(value ? 4 + 46 * Math.abs(value) / most : 0)}%"></i></div>
    <span class="tug-says">${value === undefined ? 'never seen' : !value ? 'no pull yet' : value > 0 ? 'new mug' : 'no mug'}</span></div>`;
  return `<div class="tug"><div class="tug-row tug-head"><span>Word</span><div><span>← No mug</span><span>New mug →</span></div><span>Pulls towards</span></div>
    ${shown.map(word => row(word, pull(word))).join('')}${sum === undefined ? '' : row('Before any word', model.start, 'tug-start') + row('Added up', sum, 'tug-sum')}</div>`;
}

const why = {
  broken: ['It missed the snapped handle.', 'The second customer needs a mug too, but never wrote “broken”.'],
  snapped: ['It missed the broken mug.', 'The first customer needs a mug too, but never wrote “snapped”.'],
  mug: ['It answered the wrong people.', 'The question about the dishwasher has “mug” in it. The snapped handle doesn’t.'],
};
const inbox = [sorted[0], sorted[1], sorted[3]];
export const neuron = {
  puzzle: [
    { commit: ['rule'], reveals: [{ text: 'It missed the snapped handle', invented: true }] },
    { commit: ['expect'], reveals: [{ text: '“Cracked” won', invented: true }] },
  ],
  start: () => ({ at: 0, rule: '', learned: false, expect: '', out: false, tried: false }),
  act(s, name, value) {
    if (s.at === 0) {
      if (name === 'rule' && Object.hasOwn(why, value) && value !== s.rule) return { ...s, rule: value };
      if (name === 'step' && value === '1' && s.rule) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (name === 'learn' && !s.learned) return { ...s, learned: true };
      if (name === 'step' && value === '2' && s.learned) return { ...s, at: 2 };
    }
    if (s.at === 2 && name === 'expect' && !s.expect && ['mug', 'none'].includes(value)) return { ...s, expect: value };
    if (s.at === 2 && name === 'out' && s.expect) return { ...s, out: !s.out, tried: true };
    return s;
  },
  draw(s) {
    const path = ['Write a rule', 'Train a neuron', 'Try a new message'], common = { path, at: s.at, actions: '', done: false };
    if (s.at === 0) {
      const head = s.rule && why[s.rule];
      return { ...common,
        goal: 'Choose the word that your rule looks for. Whoever writes it gets a new mug.',
        board: mail(inbox, s.rule && (text => words(text).includes(s.rule))) +
          `<p>Send a new mug if the message contains …</p><div class="row">${Object.keys(why).map(word => choice('rule', word, `“${word}”`, { on: s.rule === word })).join('')}</div>` +
          (s.rule ? go('step', '1', 'Show it examples instead') : ''),
        hint: 'An ordinary program · you write the rule', head: head ? head[0] : 'Who needs a new mug?',
        copy: head ? `<p>${head[1]}</p><p>You could add more words. The next customer writes “cracked”, and the one after that “in pieces”. <b>Nobody can list every way to say it.</b></p>` :
          '<p>You can tell at a glance. An ordinary program does only what somebody wrote down, so it needs a rule.</p>',
      };
    }
    if (s.at === 1) return { ...common,
      goal: s.learned ? 'Look at which way each word pulls now.' : 'A person labelled these six messages. Let one neuron learn from them.',
      board: s.learned ? look(tug(first(), ['broken', 'snapped', 'cracked', 'whole', 'dishwasher'])) + go('step', '2', 'Send it a new message') :
        list(sorted.map(([text, needs]) => [escape(text), `<b>${send(needs)}</b>`])) + go('learn', 'words', 'Train the neuron'),
      hint: s.learned ? 'Trained just now in this page' : 'One neuron · every word starts at 0', head: s.learned ? 'It found the words by itself.' : 'What if nobody writes the rule?',
      copy: s.learned ? '<p>Nobody told it that “cracked” matters. It guessed, compared its guess with the label and changed the weights. A longer bar is a larger weight.</p>' :
        '<p>A <b>neuron</b> is the smallest part of a model. It has a weight for every word. It adds up the weights of the words it gets, and the sum is its answer.</p>',
    };
    const text = s.out ? without : fresh, sum = first().total(text);
    return { ...common, done: s.tried,
      goal: !s.expect ? 'This message wasn’t among the six. Guess what the neuron answers.' : s.tried ? 'Compare the answers with and without “cracked”.' : 'Follow the pulls down to the sum. Then take “cracked” out.',
      board: `<p class="mail-line">“${text}”</p>` + (s.expect ? look(tug(first(), words(text), sum)) + `<div class="row">${choice('out', 'switch', s.out ? 'Put “cracked” back' : 'Take “cracked” out')}</div>` :
        `<p>What will it send?</p><div class="row">${choice('expect', 'mug', 'A new mug')}${choice('expect', 'none', 'No mug')}</div>`),
      hint: 'The same neuron, a new message', head: !s.expect ? '“Mug” pulls one way, “cracked” the other.' : s.out ? 'Without “cracked” there’s no new mug.' : '“Cracked” won.',
      copy: !s.expect ? '<p>The neuron can’t look the message up. It can only add up what it learned about the words.</p>' :
        `<p>${s.tried ? '' : s.expect === 'mug' ? 'You saw it coming. ' : 'You expected “mug” to win. '}${s.out ? 'Now “mug” wins, and it pulls towards no mug.' : '“Mug” pulls towards no mug. “Cracked” pulls harder the other way, so the neuron sends a new one. That’s right.'}</p>` +
        (s.tried ? '<p>You wrote no rule. The neuron learned its pulls from labelled examples. That’s <b>machine learning</b>.</p>' : '<p>Is it really that one word? Take it out and see.</p>'),
    };
  },
};
neuron.tell = tell(neuron);

// Each bar shows the strength and direction of one input.
// Keep the two views of a word in the same row. Its contribution is the
// weight itself because the input is 1 when that word occurs in the message.
function wiring(text) {
  const net=network(), seen=words(text), signals=net.signals(text);
  const most=Math.max(...[...net.layer.flat(),...net.lean].map(Math.abs));
  const effect=w=>w===0?'No effect':(w>0?'Pushes up':'Holds back')+(Math.abs(w)>most/2?' strongly':' slightly');
  const strength=w=>`<td><span class="wire-scale ${w>0?'plus':'minus'}" aria-hidden="true"><i style="width:${(50*Math.abs(w)/most).toFixed(2)}%"></i></span>
    <span class="sr">${effect(w)}</span></td>`;
  const row=(name,values)=>`<tr><th scope="row">${escape(name)}</th>${values.map(strength).join('')}</tr>`;
  const lit=signals.map(v=>v>0.5);
  return `<div class="wiring">
    <p class="mail-line">${escape(text)}</p>
    <table><thead><tr><th scope="col">Input</th><th scope="col">Neuron 1</th><th scope="col">Neuron 2</th></tr></thead>
      <tbody>${row('Start',net.lean)}
        ${seen.map(word=>row(word,net.layer.map(values=>values[net.list.indexOf(word)]))).join('')}
        <tr><th scope="row">Signal</th>${lit.map(v=>`<td><b class="${v?'lit':''}">${v?'On':'Off'}</b></td>`).join('')}</tr>
      </tbody>
    </table>
    <div class="wire-out" aria-hidden="true"><i></i><i></i></div>
    <p class="wire-answer">Final neuron <strong>${send(net.offers(text))}</strong></p>
    <p class="wire-key"><span>← Holds back</span><span>Pushes up →</span></p>
  </div>`;
}
export const layer = {
  puzzle: [
    { commit: ['expect'], reveals: [{ text: 'It sends a mug to somebody who doesn’t need one', invented: true }] },
    { commit: ['layer'], reveals: [{ text: 'Now “not” works', invented: true }] },
  ],
  start: () => ({ at: 0, expect: '', examples: false, layer: false, sent: [] }),
  act(s, name, value) {
    if (s.at === 0) {
      if (name === 'expect' && !s.expect && ['mug', 'none'].includes(value)) return { ...s, expect: value };
      if (name === 'step' && value === '1' && s.expect) return { ...s, at: 1 };
    }
    if (s.at === 1) {
      if (name === 'examples' && !s.examples) return { ...s, examples: true };
      if (name === 'layer' && value === 'add' && s.examples && !s.layer) return { ...s, layer: true };
      if (name === 'step' && value === '2' && s.layer) return { ...s, at: 2, sent: [0] };
    }
    if (s.at === 2 && name === 'send' && /^[0-3]$/.test(value) && Number(value) !== s.sent.at(-1)) return { ...s, sent: [...s.sent.filter(x => x !== Number(value)), Number(value)] };
    return s;
  },
  draw(s) {
    const path = ['Find the problem', 'Add a layer', 'Look inside'], common = { path, at: s.at, actions: '', done: false };
    if (s.at === 0) return { ...common,
      goal: s.expect ? 'Look at what each word did.' : 'Send this message to your neuron from the last lesson. Guess its answer first.',
      board: `<p class="mail-line">“${denial}”</p>` + (s.expect ? look(tug(first(), words(denial), first().total(denial))) + go('step', '1', 'Teach it “not”') :
        `<p>What will it send?</p><div class="row">${choice('expect', 'mug', 'A new mug')}${choice('expect', 'none', 'No mug')}</div>`),
      hint: 'One neuron', head: s.expect ? 'It sends a mug to somebody who doesn’t need one.' : 'This customer is fine.',
      copy: s.expect ? `<p>${s.expect === 'mug' ? 'You saw it coming.' : 'You read “not broken” as one thought. The neuron can’t.'} It has never seen “not”, and “broken” pulls hard.</p><p>So give it examples with “not”. Will that do?</p>` :
        '<p>You read “not broken” as one thought. The neuron adds up single words.</p>',
    };
    if (s.at === 1) {
      const model = s.layer ? network() : single();
      return { ...common,
        goal: s.layer ? 'Compare these answers with the ones before.' : s.examples ? 'It has practised all four. Look at what is still wrong.' : 'Let the neuron practise these four messages too.',
        board: mail(pairs, s.examples || s.layer ? model.offers : null) + (s.layer ? go('step', '2', 'Look inside') :
          s.examples ? go('layer', 'add', 'Put two neurons in between') : go('examples', 'add', 'Practise these four too')),
        hint: s.layer ? 'The same messages · two neurons in between' : s.examples ? 'One neuron · more examples' : 'Four more sorted messages',
        head: s.layer ? 'Now “not” works.' : s.examples ? 'More examples didn’t fix it.' : 'Which way should “not” pull?',
        copy: s.layer ? '<p>Two neurons read the words first. The last neuron no longer sees the words. It gets only what those two noticed.</p><p>How do they tell “broken” from “not broken”?</p>' :
          s.examples ? '<p>“Not broken” needs “not” to pull towards no mug. “Not whole” needs it to pull towards a new one. <b>One weight can’t pull both ways.</b></p><p>What if other neurons looked at the words first?</p>' :
          '<p>“Not broken” means no mug. “Not whole” means a new one.</p>',
      };
    }
    const now = s.sent.at(-1), done = s.sent.includes(3);
    const heads = ['Neuron 2 lights up.', 'Both stay dark.', 'Both stay dark.', 'Neuron 1 lights up.'];
    return { ...common, done,
      why: 'Now train your own language model on the four messages. Compare its replies with and without “not”.',
      goal: done ? 'Compare the messages. What does each neuron react to?' : 'Neuron 2 lit up for the broken mug. Find the message that wakes up neuron 1.',
      board: look(wiring(pairs[now][0])) + `<div class="row">${pairs.map(([text], i) => choice('send', String(i), escape(text), { on: i === now })).join('')}</div>`,
      hint: 'Each word has two weights. Longer bars have more effect.', head: heads[now],
      copy: done ? '<p>In these four messages neuron 2 lights up only for “broken” without “not”. Neuron 1 lights up only for “not” together with “whole”. If either one lights up, the last neuron sends a mug.</p><p>Nobody gave them these jobs. Training did. These two form a <b>layer</b>. They turn words into new clues for the next neuron.</p><p>Connected layers make a <b>neural network</b>. Learning with many layers is called <b>deep learning</b>.</p>' :
        `<p>${now === 0 ? '“Broken” switches neuron 2 on, and that’s enough for a new mug.' : now === 1 ? '“Not” holds neuron 2 back, so “broken” can’t switch it on. No mug.' : 'Nothing here switches a neuron on. No mug.'}</p><p>Try another message.</p>`,
    };
  },
};
layer.tell = tell(layer);

// What the network gets: the words, without their places.
const bag = text => [...new Set(words(text))].sort().join(' · ');
const things = ['mug', 'lid'], broken = i => things[i];

// The third step: a transformer of the same kind as the reader's own finds the link itself. It is a separate copy that lives in this
// lesson only. It starts from nothing, and no weight of the reader's model takes part. The mug and the lid never meet in its practice.
const goods = ['mug', 'lid', 'cup', 'pot'];
const straight = (hurt, fine) => `the ${hurt} broke , not the ${fine} . send a`, turned = (hurt, fine) => `not the ${fine} , the ${hurt} broke . send a`;
export const unseen = [['mug', 'lid'], ['lid', 'mug']];
export const practice = goods.flatMap(x => goods.filter(y => y !== x).map(y => [x, y])).filter(([x, y]) => !unseen.some(([a, b]) => a === x && b === y));
const course = orders => ({ id: 'broke', steps: 200, rate: 0.01, words: goods,
  cards: orders.flatMap(order => practice.map(([x, y]) => { const seen = encode(order(x, y)); return { words: [...seen, x], from: seen.length }; })) });
// 0: before training, 1: trained on ten messages, 2: trained again from the start on the same ten and the ten turned around.
const copies = [once(() => prepare(start(undefined,{width:16}), course([straight]))), once(() => teach(start(undefined,{width:16}), course([straight])).model), once(() => teach(start(undefined,{width:16}), course([straight, turned])).model)];
// What the copy writes for one message. `blocked` cuts one link of the last word, for this message only. The weights stay as they are.
export function writes(copy, i, { around = false, blocked = -1 } = {}) {
  const text = (around ? turned : straight)(...unseen[i]), seen = encode(text), last = seen.length - 1;
  const r = ask(copies[copy](), text, { cut: (from, to) => from === last && to === blocked });
  return { seen, word: r.word, looks: r.looks.at(-1) };
}
const tidy = (i, around) => (around ? `Not the ${unseen[i][1]}, the ${unseen[i][0]} broke.` : `The ${unseen[i][0]} broke, not the ${unseen[i][1]}.`) + ' Send a …';
// Keep the full sentence in view while the new order changes where “a” looks.
function peek({ seen, looks }) {
  const strongest = looks.indexOf(Math.max(...looks));
  return `<ul class="peek">${seen.map((word, i) => {
    const name = i ? escape(word) : escape(word[0].toUpperCase() + word.slice(1));
    if (!/\p{L}/u.test(word)) return `<li class="sign">${name}</li>`;
    const hint = i===strongest ? '<span class="sr">, most attention</span>' : '';
    return `<li${i===seen.length-1 ? ' class="end"' : ''}><b>${name}</b>${hint}<i aria-hidden="true" style="--look:${Math.round(100 * looks[i])}%"></i></li>`;
  }).join('')}</ul><p class="sub">The bars show how much “a” takes from each word. It takes most from <b>“${escape(seen[strongest])}”</b>.</p>`;
}
// What went in, which weights read it, and what came out. The part that changed since the row above is marked.
const trail = rows => `<table class="trail"><thead><tr><th scope="col">Message</th><th scope="col">Practice</th><th scope="col">Guess</th></tr></thead><tbody>${rows.map((row, i) =>
  `<tr>${row.map((cell, k) => `<td>${i && k < 2 && cell !== rows[i - 1][k] ? `<mark>${cell}</mark>` : k === 2 ? `<b>${cell}</b>` : cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const afterText = (...args) => `<div data-after-reading>${go(...args)}</div>`;
const quoted = word => `“${escape(word)}”`;

function train(s, common) {
  const hint = 'A separate tiny transformer · your own model stays as it is';
  if (!s.copy) {
    const examples=practice.map(([x, y])=>`<li>The ${x} broke, not the ${y}. Send a <b>${x}</b></li>`);
    return { ...common, hint,
      goal: 'Read the examples. Train a fresh transformer and test it on a pair we left out.',
      board: look(trail([[tidy(0), 'Before training', quoted(writes(0, 0).word)]]) +
        `<p>Two of the ten practice messages</p><ul class="drill">${examples[0]}${examples.at(-1)}</ul>
        <details><summary><b>See the other eight</b></summary><ul class="drill">${examples.slice(1,-1).join('')}</ul></details>`) +
        afterText('train', 'ten', 'Train on ten messages'),
      head: 'Can it learn where to look?',
      copy: '<p>Each example ends with the item to send. Nobody marks which word to look at. We’ve kept every message that pairs a mug with a lid out of training.</p>' };
  }
  if (!s.around) {
    const i=s.other ? 1 : 0;
    const rows = s.other ? [[tidy(0), 'After training', quoted(writes(1, 0).word)], [tidy(1), 'After training', quoted(writes(1, 1).word)]] :
      [[tidy(0), 'Before training', quoted(writes(0, 0).word)], [tidy(0), 'After training', quoted(writes(1, 0).word)]];
    return { ...common, hint,
      goal: s.other ? 'Keep the lid broken. Change the order of the words and see if it still sends a lid.' : 'Swap the mug and the lid. What will the same model send?',
      board: look(trail(rows)+peek(writes(1,i))) + (s.other ? afterText('around', 'yes', 'Try “Not the mug, the lid broke”') : afterText('send', '1', 'Swap the mug and lid')),
      head: s.other ? 'It sends a lid with the same weights.' : 'Training changed the answer.',
      copy: s.other ? '<p>It got both right. But in all ten practice messages, the broken thing came second. What if it just learned to look at the second word?</p>' :
        '<p>The model now sends a mug. To write the next word, it can use earlier words in the message. Here it looks back from “a” to “mug”.</p>' };
  }
  const done = s.copy === 2, wrong = writes(1, 1, { around: true }), now = done ? writes(2, 1, { around: true }) : wrong;
  const rows = done ? [[tidy(1,true), 'One order', quoted(wrong.word)], [tidy(1,true), 'Both orders', quoted(now.word)]] :
    [[tidy(1), 'One order', quoted(writes(1,1).word)], [tidy(1,true), 'One order', quoted(wrong.word)]];
  return { ...common, done, hint,
    goal: done ? 'Compare which word gets the longest bar with the item the model sends.' : 'Train from the same start, this time with every example written both ways.',
    board: look(trail(rows)+peek(now)) + (done ? '' : afterText('train', 'both', 'Train on both word orders')),
    head: done ? 'Now it finds the lid in either position.' : `The lid still broke. It sends a ${escape(wrong.word)}.`,
    copy: done ? '<p>A <b>transformer</b> learns which other words to use for a prediction. With both orders in its examples, it can use the word “lid” even when it comes later.</p><p>We tested the same message both times. Training changed where the model looked.</p>' :
      '<p>It still looks most at the second word. Now that word is “the”. The shortcut worked for every example it saw. Can different practice help it find the broken thing?</p>' };
}
const link = (text, thing) => text.replace('broken', '<mark>broken</mark>').replace(new RegExp(`(${thing})`), '<mark>$1</mark>');
export const transformer = {
  puzzle: [
    { commit: ['same'], reveals: [{ text: 'It can’t tell them apart', invented: true }] },
    { commit: ['link'], reveals: [{ text: 'You found both links', invented: true }] },
    { commit: ['around'], reveals: [{ text: 'The lid still broke.', invented: true }] },
  ],
  start: () => ({ at: 0, same: '', links: ['', ''], copy: 0, other: false, around: false }),
  act(s, name, value) {
    if (s.at === 0) {
      if (name === 'same' && !s.same && ['yes', 'no'].includes(value)) return { ...s, same: value };
      if (name === 'step' && value === '1' && s.same) return { ...s, at: 1 };
    }
    if (s.at === 1 && name === 'step' && value === '2' && s.links.every((thing, i) => thing === broken(i))) return { ...s, at: 2 };
    if (s.at === 2) {
      if (name === 'train' && value === 'ten' && !s.copy) return { ...s, copy: 1 };
      if (name === 'train' && value === 'both' && s.copy === 1 && s.around) return { ...s, copy: 2 };
      if (name === 'send' && value === '1' && s.copy === 1 && !s.other) return { ...s, other: true };
      if (name === 'around' && value === 'yes' && s.other && !s.around) return { ...s, around: true };
      return s;
    }
    const [i, thing] = String(value ?? '').split(':');
    if (s.at === 1 && name === 'link' && things.includes(thing) && ['0', '1'].includes(i) && s.links[i] !== broken(i) && s.links[i] !== thing) return { ...s, links: s.links.with(i, thing) };
    return s;
  },
  draw(s) {
    const path = ['The same words', 'Look back', 'Test a transformer'], common = { path, at: s.at, actions: '', done: false };
    if (s.at === 2) return train(s, common);
    if (s.at === 0) {
      const answers = twins.map(network().offers);
      return { ...common,
        goal: s.same ? 'Compare what the network gets from the two messages.' : 'Compare the two messages. Can a network that sees only the list of words tell them apart?',
        board: s.same ? look(twins.map((text, i) => `<div class="twin"><p class="mail-line">${text}</p><p>The network gets: ${bag(text)}</p><p>It answers: <b>${send(answers[i])}</b></p></div>`).join('')) + go('step', '1', 'Find out what is missing') :
          list(twins.map(text => [text, '<i>…</i>'])) + `<p>Will your network give them different answers?</p><div class="row">${choice('same', 'no', 'Yes, different ones')}${choice('same', 'yes', 'No, the same one')}</div>`,
        hint: 'Your network from the last lesson', head: s.same ? 'It can’t tell them apart.' : 'Same words. Which item broke?',
        copy: s.same ? `<p>${s.same === 'yes' ? 'You expected that. ' : ''}Both messages have the same words in a different order. The network only gets the words, so for it they are the same message.</p>` :
          '<p>Read both messages. You see at once what broke in each of them.</p>',
      };
    }
    const right = s.links.map((thing, i) => thing === broken(i)), linked = right.every(Boolean), wrong = s.links.findIndex((thing, i) => thing && !right[i]);
    const row = (text, i) => `<div class="twin"><p class="mail-line">${right[i] ? link(text, broken(i)) : text.replace('broken', '<mark>broken</mark>')}</p>` +
      (right[i] ? `<p>broken → ${broken(i)}. <b>${broken(i) === 'mug' ? 'New mug' : 'New lid'}</b></p>` :
        `<div class="row">${choice('link', `${i}:mug`, 'The mug', { on: s.links[i] === 'mug' })}${choice('link', `${i}:lid`, 'The lid', { on: s.links[i] === 'lid' })}</div>`) + '</div>';
    return { ...common,
      goal: linked ? 'Read the boxes from the outside in. Each one solves a problem that you met.' : 'Start at “broken” in each message and pick the thing it belongs to.',
      board: look(twins.map(row).join('')) + (linked ? inside(
        ['Machine learning', 'Learns from examples, so nobody has to write every rule.'],
        ['Deep learning', 'Has layers of neurons, so words can count together.'],
        ['Transformer', 'Learns how words in different positions can help each other.']) + go('step', '2', 'Try a transformer') : ''),
      hint: linked ? 'You drew these links by hand' : 'You do what the network can’t', head: linked ? 'You found both links.' : wrong >= 0 ? `The ${s.links[wrong]} is whole here.` : 'What is broken here?',
      copy: linked ? '<p>You linked “broken” to the right object each time. That’s the information the word list lost.</p><p>A <b>transformer</b> can learn from examples which earlier words to use. Let’s see whether it can do that without you drawing the links.</p>' :
        wrong >= 0 ? '<p>Go back from “broken”. Which thing comes just before it?</p>' : '<p>You don’t just collect the words. When you get to “broken”, you look back for the thing it describes.</p>',
    };
  },
};
transformer.tell = tell(transformer);
