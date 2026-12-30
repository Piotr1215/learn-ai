// A corner is cut away by a linear threshold. The two strings cross at
// their shared midpoint, the witness that no single separator can work.
import { choice, go, look } from '../kit.js';
import { customers, helpers, says } from '../lab.js';

const path = ['Punch the tags', 'Try one cut', 'Combine two cuts', 'Two gifts'];
const labels = ['Neither', 'Paper', 'Bag', 'Both'];
const wiring = { any: 1, both: -1 };
export const newcomer = { paper: 2, bag: 0, wrap: true };
export const single = ({ paper, bag, bias = 0 }, c) => says([paper, bag, bias], [c.paper, c.bag]);
export const network = ({ any, both, cap = 3, line = 1.5 }, c) => says([any, both, -0.5], helpers([Math.min(cap, c.paper), c.bag], line).map(Number));
const corners = customers.map(({ paper, bag }) => ({ paper: paper ? -1 : 1, bag: bag ? -1 : 1, bias: paper + bag - .5 }));
export const pass = (corner, card) => single(corners[corner], card);
const paper = '<path fill="#C5E5D8" d="M5 8h30v24H5z"/><path d="M5 16h30M19 8v24M12 8c-9-9 5-9 7 0 3-9 16-9 8 0"/>';
const bag = '<path fill="#F6D581" d="M11 12h19l4 21H7z"/><path d="M16 15v-5a5 5 0 0 1 10 0v5"/>';
const blank = '<path stroke-dasharray="3 4" d="M6 8h28v24H6z"/>';
const picture = shape => `<svg aria-hidden="true" viewBox="0 0 40 38" stroke="#1B4649" stroke-width="2.2" stroke-linejoin="round" fill="none">${shape}</svg>`;
const tag = (i) => `<span class="tag-shape">${picture([blank,paper,bag,paper][i])}${i === 3 ? picture(bag) : ''}</span>`;
const crossing = '<path class="thread ready" d="M79 21L21 79"/><path class="thread wait" d="M21 21L79 79"/>';
const slice = (i) => `<g transform="rotate(${[0,90,270,180][i]} 50 50)"><path d="M0 0H71L0 71Z" fill="#FBD9C4"/><path class="blade" d="M71 0 0 71"/></g>`;
function mat(s) {
  const started = s.at === 1 && !s.cross && s.corner !== null, joined = s.at === 2;
  const line = joined ? slice(0) + slice(3) : started ? slice(s.corner) : '';
  const tags = customers.map((c,i) => {
    const punched = s.ready.includes(i);
    const moving = joined ? network({any:1, both:s.link === 'stop' ? -1 : 1}, c) : started && pass(s.corner, c);
    const pending = joined && i === 3 && !s.link;
    const mismatch = !pending && (started || joined) && moving !== c.wrap;
    const label = pending ? 'Wrap or hold?' : started || joined ? (moving ? 'Wrap' : 'Hold') : punched ? 'Punched' : '';
    const name = s.cross ? '' : ['punch', 'corner'][s.at];
    const inside = tag(i) + `<b>${labels[i]}</b><span>${label}${mismatch ? ' · error' : ''}</span>`;
    const attr = `class="gift-tag${punched ? ' punched' : ''}${mismatch ? ' mixed' : ''}"`;
    return name ? `<button type="button" ${attr} data-act="${name}" data-value="${i}" aria-pressed="${s.at ? i === s.corner : punched}">${inside}</button>` : `<div ${attr}>${inside}</div>`;
  }).join('');
  return `<div class="tag-mat"><svg class="tag-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${line}${s.cross && !joined ? crossing : ''}</svg>${tags}</div>`;
}

function stamp(s) {
  const done = s.ready.length === 2, miss = s.wrong !== null;
  return { goal: 'Punch every tag that gives exactly one way to wrap a present. Leave the others alone.',
    board: look(mat(s)) + (done ? go('step', '1', 'Give the pattern to one neuron') : ''),
    hint: 'Neural networks · a paper model',
    head: done ? 'Your holes face each other across the mat.' : miss ? s.wrong === 0 ? 'There’s no wrapping request.' : 'There are two instructions.' : 'Which gifts can you wrap without asking?',
    copy: done ? '<p>You can see the pattern at a glance. Could a machine separate these two from the rest with a single straight cut?</p>' :
      miss ? s.wrong === 0 ? '<p>Leave this tag unpunched. Neither paper nor a bag was requested.</p>' : '<p>The tag asks for paper and a bag, but we have to choose one. Hold this tag until the sender decides.</p>' :
      '<p>We’re building a sorter for presents. The tags on the right ask for paper. The ones at the bottom ask for a bag.</p><p>Pick the tags you would wrap. Each hole marks an example for the sorter.</p>' };
}

function trim(s) {
  const cut = s.corner !== null;
  const wasGood = cut && customers[s.corner].wrap, other = s.corner === 0 ? 'Both' : 'Neither';
  const face = s.cross ? 'The two strings cross.' : !cut ? 'Where would you cut?' : wasGood ? 'You cut off a tag you wanted.' : '“' + other + '” still gets wrapped.';
  const words = s.cross ? '<p>The solid string joins the punched tags. The dotted string joins the other two. They meet in the middle.</p><p>To keep each pair together on opposite sides, the middle would have to be on both sides at once. <b>No single straight cut can do that.</b></p>' :
    !cut ? '<p>Changing a neuron’s weights moves its dividing line. All tags on one side go to wrapping. All tags on the other side wait.</p><p>Keep both punched tags. Which corner would you hold back?</p>' :
    wasGood ? '<p>The hole marks a gift to wrap. Try cutting off a corner without a hole.</p>' :
    s.seen.length < 2 ? '<p>The cut works here. But the opposite corner also needs to wait. Try holding that one back instead.</p>' :
    '<p>Each time you fix one corner, the other slips through. Would tilting the line some other way help? Join the two pairs with string to see why.</p>';
  const action = s.cross ? go('step','2','Use both cuts together') : s.seen.length === 2 && !wasGood ? go('cross', 'join', 'Connect the matching tags') : '';
  return { goal: s.cross ? 'Can a straight line put the two strings on opposite sides?' : 'Pick a corner to hold back. The neuron sends everything on the other side of the line to wrapping.',
    board: look(mat(s)) + action, hint: 'One neuron · one straight boundary', head: face, copy: words };
}

function combine(s) {
  const right = s.link === 'stop', tried = s.link === 'go';
  const signal = `<div class="gift-signals"><span>Any mark?<b>Yes → Wrap</b></span><span>Both methods?<b>Yes → ${right ? 'Hold' : tried ? 'Wrap' : '?'}</b></span></div>`;
  return { goal: 'Two neurons inspect the same tag. The last neuron gets their yes or no answers. Give it a rule for “Both”.',
    board: look(mat(s) + signal) + (right ? go('step','3','Try a pair of gifts') : '<div class="row">' + choice('wire','go','Both supports wrapping') + choice('wire','stop','Both stops wrapping') + '</div>'),
    hint: 'A layer · two decisions in parallel',
    head: right ? 'Only the punched tags pass.' : tried ? 'The two signals agree on the wrong gift.' : 'What if both neurons say yes?',
    copy: right ? '<p>Each neuron snaps to yes or no at its own line. The final neuron can now take a yes from “Any” and cancel it with a yes from “Both”.</p><p>That switch is <b>nonlinearity</b>. If the first layer simply passed on its sums, the next sum would still give just one straight line.</p>' :
      '<p>The first cut holds back “Neither”. The other spots “Both”. A tag with both marks now sends two yes signals.</p>' + (tried ? '<p>Both signals encourage wrapping. Look at the bottom right. That gift should wait.</p>' : '<p>The first yes asks for wrapping. Should the second one agree or overrule it?</p>') };
}

function repeat(s) {
  const options = { ...wiring, cap: s.repair === 'presence' ? 1 : 3, line: s.repair === 'more' ? 2.5 : 1.5 };
  const pair = (label, c) => {
    const output = network(options, c), correct = output === c.wrap;
    return `<div><span class="tag-shape">${picture(paper)}${picture(c.bag ? bag : paper)}</span><b>${label}</b><span>${Math.min(options.cap,c.paper) + c.bag === 2 ? 'Two marks' : 'Paper present'} → ${output ? 'Wrap' : 'Hold'}</span><strong>${correct ? 'As intended' : output ? 'Two methods slipped through' : 'Both gifts are waiting'}</strong></div>`;
  };
  const board = `<div class="gift-repeat">${pair('Two gifts in paper', newcomer)}${pair('Paper and bag', customers[3])}</div>`;
  const solved = [newcomer, ...customers].every(c => network(options,c) === c.wrap);
  return { goal: 'Each gift in a pair needs paper. Can the network tell that apart from a single gift with both methods marked?',
    board: look(board) + (solved ? '' : '<div class="row">' + choice('repair','more','Allow two marks') + choice('repair','presence','Count each method just once') + '</div>'),
    hint: 'New tags · same network', head: solved ? 'Different clues, different decisions.' : s.repair ? 'Both tags now pass.' : 'It holds both tags back.',
    copy: solved ? '<p>Two paper marks now give one “paper present” signal. A paper mark and a bag mark still count separately.</p><p><b>A hidden layer builds new clues for the layer after it.</b> Here you designed those clues. Training usually learns them from examples. What the network can learn also depends on what you give it to read.</p>' :
      '<p>“Both” adds the marks. Both tags give the same total, so moving its line treats them alike.</p>' + (s.repair ? '<p>The paper pair is fixed. Now the conflicting request also passes. How could you change what the neuron sees?</p>' : '<p>Change the rule for the marks. Watch what happens to both tags.</p>'), done: solved };
}

export const layer = {
  start: () => ({ at: 0, ready: [], wrong: null, seen: [], corner: null, cross: false, link: '', repair: '' }),
  puzzle: [{commit:['punch'],reveals:[{text:'Your holes face each other',invented:true}]},
    {commit:['corner'],reveals:[{text:'No single straight cut can do that',invented:true}]},
    {commit:['wire'],reveals:[{text:'Only the punched tags pass',invented:true}]}],
  act(s, name, value) {
    const i = Number(value), tag = /^[0-3]$/.test(value);
    if (s.at === 0) {
      if (name === 'punch' && tag) {
        if (!customers[i].wrap) return s.wrong === i ? s : {...s,wrong:i};
        return {...s, ready:s.ready.includes(i) ? s.ready.filter(j => i !== j) : [...s.ready,i].sort(), wrong:null};
      }
      if (name === 'step' && value === '1' && s.ready.length === 2) return {...s, at:1, wrong:null};
    }
    if (s.at === 1) {
      if (name === 'corner' && tag && i !== s.corner && !s.cross) return {...s, corner:i, seen:customers[i].wrap || s.seen.includes(i) ? s.seen : [...s.seen,i]};
      if (name === 'cross' && value === 'join' && s.seen.length === 2 && !customers[s.corner].wrap && !s.cross) return {...s,cross:true};
      if (name === 'step' && value === '2' && s.cross) return {...s,at:2};
    }
    if (s.at === 2) {
      if (name === 'wire' && ['go','stop'].includes(value) && s.link !== value && s.link !== 'stop') return {...s,link:value};
      if (name === 'step' && value === '3' && s.link === 'stop') return {...s,at:3};
    }
    if (s.at === 3 && name === 'repair' && ['more','presence'].includes(value) && s.repair !== value && s.repair !== 'presence') return {...s,repair:value};
    return s;
  },
  draw(s) { return { path, at:s.at, actions:'', done:false, ...[stamp,trim,combine,repeat][s.at](s) }; },
  tell(s) { const v = layer.draw(s); return [v.head,v.copy.replace(/<[^>]*>/g, ' '),v.goal].join(' '); },
};
