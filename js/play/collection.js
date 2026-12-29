// Lesson 5. A tiny offline web. These are invented documents, including
// the account details. Labels train a nearest-neighbour text classifier.
import { escape } from '../html.js';
import { choice, go, look, more, quiet, slip } from '../kit.js';

const sample = [
  ['book', 'Tea at home', 'Warm the teapot with hot water. It keeps the tea warm for longer.'],
  ['advert', 'Flash sale', 'BUY NOW! Best gift, best price, today only! BUY NOW!'],
  ['paper', 'Market news', 'The winter market opens on Saturday. Find our shop next to the clock.'],
  ['bank', 'Account statement', 'Customer account 4829 0000. Balance €936. Last payment at the gift shop.'],
  ['menu', 'Shop navigation', 'Home | Shop | Basket | Log in | Help | Home | Shop | Basket'],
  ['notice', 'Wiadomości', 'Nasz sklep jest otwarty od środy do soboty.', 'pl'],
];
const copies = Array.from({ length: 39 }, () => sample[2]);
const others = [
  ['guide', 'Mugs and tea', 'Rinse the mug with hot water to keep tea warm for longer.'],
  ['flyer', 'Offer', 'Best gift today! Best price! BUY NOW!'],
  ['invoice', 'Account statement', 'Customer account 2358 1111. Last payment €92. Balance €133.'],
  ['nav', 'Other pages', 'Home | Basket | Shop | Help | Log in'],
  ['hours', 'Teapot workshop', 'Nasz sklep jest otwarty w soboty. Warsztaty od godziny 10.', 'pl'],
];
// The collected sites form a small directed graph. A crawl from the
// storefront only visits its own pages unless external links are followed.
const sites = {
  shop: { name: 'Shop site', pages: [sample[0], sample[4], sample[5], others[0], others[3]], links: ['market', 'offers'] },
  market: { name: 'Local press', pages: [sample[2], ...copies, others[4]], links: ['shop'] },
  offers: { name: 'Linked sites', pages: [sample[1], sample[3], others[1], others[2]], links: ['shop'] },
};
export const crawl = (all) => {
  const queue = ['shop'], seen = new Set(), pages = [];
  while (queue.length) {
    const key = queue.shift();
    if (seen.has(key)) continue;
    seen.add(key);
    pages.push(...sites[key].pages);
    if (all) queue.push(...sites[key].links);
  }
  return pages;
};
const terms = page => new Set(page[2].toLowerCase().match(/\p{L}+/gu));
const similarity = (a, b) => {
  const x = terms(a), y = terms(b);
  return [...x].filter(k => y.has(k)).length / Math.sqrt(x.size * y.size);
};
const exampleSet = pages => sample.filter(card => pages.includes(card));
const like = (page, examples) => examples.reduce((a, b) => similarity(page, a) >= similarity(page, b) ? a : b);
export const prepare = ({ web, labels, policy }) => {
  const pages = crawl(web), examples = exampleSet(pages), selected = [];
  for (const page of pages) {
    if (labels[like(page, examples)[0]] !== 'in') continue;
    if (policy !== 'raw' && selected.some(item => item[2] === page[2])) continue;
    if (policy === 'english' && page[3] === 'pl') continue;
    selected.push(page);
  }
  return selected;
};
const path = ['Web crawl', 'Label a sample', 'Prepare training data'];
const sheets = (n, tag) => `<span class="parcel-pages ${tag}" aria-hidden="true">${Array.from({ length: n }, (_, j) => `<i style="--j:${j}"></i>`).join('')}</span>`;
const counter = pages => `${pages.length} page${pages.length === 1 ? '' : 's'}`;
const card = (page, attr = '') => `<div class="paper-sheet ${page[0]}" ${attr}><small>${escape(page[1])}</small><p>${escape(page[2])}</p></div>`;
const receipt = ({ web, pulled, running }) => {
  const show = web === null ? [] : Object.values(sites).slice(0, pulled);
  const pages = show.flatMap(x => x.pages);
  return {
    path, at: 0, hint: 'Data collection', head: web === null ? 'Which links should the crawler follow?' : pulled < 3 && web ? (running ? 'Downloading the linked pages…' : 'Crawl paused.') : 'This is what arrived.',
    board: `<div class="web-delivery">${Object.entries(sites).map(([k, {name, pages}], i) =>
      `<div class="${show[i] ? 'arrived' : ''}">${sheets(Math.min(7, pages.length), k)}<b>${name}</b><span>${show[i] ? counter(pages) : i ? 'Linked from the shop' : 'Starting page'}</span></div>`).join('')}</div>` +
      look(slip(web === null ? 'Starting address' : 'Downloaded for inspection', web === null ? '<p class="draft">shop.example</p>' : `<p class="draft">${counter(pages)}</p><p>${pages.length ? escape(show.at(-1).pages[0][2]) : 'Looking for links…'}</p>`)),
    copy: web === null ? '<p>A web crawler is a program that follows links and saves pages. The shop links to a local newspaper and other sites. How far will you let it go?</p>' + quiet('This is a small, invented web. All its pages are here in your browser.')
      : pulled < 3 && web ? 'The crawler visits each site only once, even when two sites link back to each other.'
        : web ? 'The newspaper was copied onto many pages. Private records arrived with the public pages. Take a sample before anyone learns from this pile.' : 'The crawler stayed on the shop site. That kept out the adverts. It also missed the news about the market.',
    actions: web === null ? choice('fetch', 'shop', 'Stay on the shop site') + choice('fetch', 'web', 'Follow links to other sites') :
      web && pulled < 3 ? (running ? choice('pause', '', 'Pause') : go('resume', '', 'Resume')) + choice('finish', '', 'Finish the crawl now') :
        go('sample', '', `Take a sample of ${exampleSet(pages).length} pages`) + choice('fetch', web ? 'shop' : 'web', web ? 'Crawl just the shop instead' : 'Include the linked sites'),
    pulse: running ? 600 : 0,
  };
};
const sorting = s => {
  const examples = exampleSet(crawl(s.web)), placed = Object.keys(s.labels).length;
  const page = examples.find(([id]) => !s.labels[id]);
  const tray = (tag, label) => {
    const inside = examples.filter(([id]) => s.labels[id] === tag);
    return `<button type="button" class="sort-tray ${tag}" data-act="file" data-value="${tag}" data-drop data-stay><b>${label}</b><span>${inside.length ? inside.map(e => escape(e[1])).join(' · ') : 'Drop here'}</span></button>`;
  };
  return {
    path, at: 1, hint: `Sample page ${placed + 1} of ${examples.length}`, head: 'Should this text be in the library?',
    board: look(card(page, `data-carry data-key="${page[0]}"`) + `<div class="sort-trays">${tray('in', 'Keep')}${tray('out', 'Leave out')}</div>`),
    copy: '<p>Drag the page into a tray or tap the tray. Keep text a customer could use. Leave out private records, adverts and menus.</p>' +
      (page[0] === 'notice' ? '<p>This page is in Polish. It says the shop opens Wednesday to Saturday.</p>' :
        quiet('Your decisions are labels. A small filter will use them to sort the other pages.')),
    actions: '',
  };
};
const policies = { raw: 'Keep every accepted page', unique: 'Keep one copy of each text', english: 'One copy, English pages only' };
const result = s => {
  const all = crawl(s.web), examples = exampleSet(all), picked = prepare(s);
  const has = key => picked.some(([tag]) => tag === key);
  const copies = picked.filter(([tag]) => tag === 'paper').length;
  const issue = has('bank') || has('invoice');
  const menu = has('menu') || has('advert');
  const kept = examples.filter(([id]) => s.labels[id] === 'in');
  const audit = [
    ['When is the shop open?', has('notice') ? 'Wednesday to Saturday. The Polish notice survived.' : 'The only notice with the opening days is missing.'],
    ['When is the winter market?', copies ? `Saturday. The same sentence occurs ${copies === 1 ? 'once' : copies + ' times'}.` : s.web ? 'The newspaper was set aside.' : 'The crawler never left the shop.'],
    ['How do I keep my tea warm?', has('book') || has('guide') ? 'Warm the pot or mug with hot water.' : 'Neither guide is in this library.'],
  ];
  const sampleMatch = all.find(page => !examples.includes(page)) || all.at(-1);
  const nearest = like(sampleMatch, examples);
  const reason = `The filter compared the words on each page with your sample. “${escape(sampleMatch[1])}” was closest to “${escape(nearest[1])}”, so it too was ${s.labels[nearest[0]] === 'in' ? 'kept' : 'left out'}.`;
  if (!s.policy) return {
    path, at: 2, hint: 'Data preparation', head: 'What gets through to training?',
    board: slip('From the pages you labelled', `<p>Keep · ${kept.map(x => x[1]).join(', ') || 'nothing'}</p><p>Leave out · ${examples.filter(p => !kept.includes(p)).map(x => x[1]).join(', ') || 'nothing'}</p>`) +
      look(slip('The filter applied your labels to the whole collection', `<p class="draft">${counter(prepare({...s,policy:'raw'}))} accepted</p><p>${reason}</p>`, 'answer')),
    copy: `<p>${s.web && s.labels.paper === 'in' ? 'The same news story is in the accepted pile 40 times.' : 'An accepted page can still be a copy of another one.'} Removing repeats is called <b>deduplication</b>. Decide which texts to pass on.</p>` +
      quiet('You’re preparing data for pretraining. The filter learned from your labels. The language model has yet to see this text.'),
    actions: Object.entries(policies).map(([k, label]) => choice('policy', k, label)).join(''),
  };
  const full = [...new Set(picked.map(([, , text]) => text))];
  const passed = full.map(text => {
    const n = picked.filter(p => p[2] === text).length;
    return `<p>${escape(text)}${n > 1 ? ` <b>× ${n}</b>` : ''}</p>`;
  }).join('');
  return {
    path, at: 2, hint: `${counter(picked)} kept out of ${all.length}`,
    head: s.sent ? (issue ? 'This training text contains private details.' : 'The model will read this text.') : !picked.length ? 'There’s nothing left to train on.' : issue ? 'An account statement got through.' : copies > 1 ? 'One story fills most of the library.' : menu ? 'There is still clutter in the text.' : 'Check the library before training.',
    board: s.sent ? look(slip(`Training text · ${counter(picked)}`, `<div class="text-roll" tabindex="0" role="region" aria-label="All the kept text">${picked.map(p => `<p>${escape(p[2])}</p>`).join('')}</div>`, 'answer') + quiet(`The filter kept ${full.length} distinct ${full.length === 1 ? 'text' : 'texts'}. ${picked.length > full.length ? 'The model will see ' + (picked.length - full.length) + ' extra copies.' : 'Each appears once.'}`)) : look(`<div class="source-audit">${audit.map(([q, a]) => slip(q, `<p>${a}</p>`)).join('')}</div>`) +
      (picked.length ? more('Read the text you kept', passed) : ''),
    copy: `<p>${issue ? 'The filter passed on a private record. The learner would see the account details as well as the facts.' : copies > 1 ? 'In one pass, the apprentice will read that story 40 times.' : menu ? 'The learner will practise on that text too.' : has('notice') ? 'The only page with the opening days is in Polish. A language filter could have cost the shop that fact.' : 'The opening days were on the Polish page. You can trace the loss back to the sample or the language filter.'}</p>` +
      quiet(s.sent ? 'You labelled the source pages. In RLHF, later in the course, you’ll rate replies the model has written.' : 'This checks the source text. It can’t tell you which facts a model will learn.'),
    actions: (picked.length && !s.sent ? go('publish', '', 'Build the training text') : '') + choice('edit', '', 'Change the final filter') + choice('review', '', 'Sort the sample again'), done: Boolean(s.sent),
  };
};
export const library = {
  start: () => ({ at: 0, web: null, pulled: 0, running: false, labels: {}, policy: null }),
  act(s, name, value) {
    if (name === 'fetch') return { ...this.start(), web: value === 'web', pulled: 1, running: value === 'web' };
    if (name === 'pause' || name === 'resume') return { ...s, running: name === 'resume' };
    if ((name === 'tick' && s.running) || name === 'finish') {
      const pulled = name === 'tick' ? s.pulled + 1 : 3;
      return { ...s, pulled, running: pulled < 3 };
    }
    if (name === 'sample' && s.web !== null && !s.running) return { ...s, at: 1 };
    if (name === 'file' && s.at === 1 && ['in','out'].includes(value)) {
      const rows = exampleSet(crawl(s.web)), id = rows.find(([key]) => !s.labels[key])[0];
      const labels = { ...s.labels, [id]: value };
      return { ...s, labels, at: Object.keys(labels).length === rows.length ? 2 : 1 };
    }
    if (name === 'policy' && Object.hasOwn(policies, value)) return { ...s, policy: value };
    if (name === 'publish' && s.policy && prepare(s).length) return { ...s, sent: true };
    if (name === 'edit') return { ...s, sent: false, policy: null };
    if (name === 'review') return { ...s, labels: {}, policy: null, sent: false, at: 1 };
    return s;
  },
  draw(s) { return s.at === 0 ? receipt(s) : s.at === 1 ? sorting(s) : result(s); },
  tell(s) { const view = this.draw(s); return view.hint + '. ' + view.head; },
};
