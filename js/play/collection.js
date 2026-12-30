// Lesson 5. All the sites and pages are invented. The filter, counts and
// source checks run here. There is no trained language model in this job.
import { escape } from '../html.js';
import { choice, go, look, more, quiet, slip } from '../kit.js';

const path = ['Web crawl', 'Label a sample', 'Audit the filter', 'Build the corpus', 'Check the evidence', 'Result'];
const rules = { raw: 'Keep every copy', unique: 'One copy of each text', english: 'One copy, English only' };
const counter = n => `${n} page${n === 1 ? '' : 's'}`;
const title = page => escape(page.title);
const text = line => escape(line).replaceAll('\n', '<br>');
const translation = page => page.en ? quiet('In English · ' + escape(page.en)) : '';
const sampleOf = (pages, data) => data.sample.map(id => pages.find(p => p.id === id)).filter(Boolean);

export function crawl(web, { sites, pages }, limit = Infinity) {
  const queue = ['shop'], seen = new Set(), result = [];
  while (queue.length && seen.size < limit) {
    const site = queue.shift();
    if (seen.has(site)) continue;
    seen.add(site);
    for (const page of pages.filter(p => p.site === site)) {
      result.push(...Array(page.copies || 1).fill(page));
    }
    if (web) queue.push(...sites[site].links);
  }
  return result;
}

// Count different words in common. A repeated menu word earns no extra
// vote. A labelled page keeps its own label, ties use the first example.
const terms = page => new Set(page.text.toLowerCase().match(/\p{L}+/gu));
export function classify(page, sample, labels) {
  const words = terms(page);
  const matches = sample.map(example => ({
    example, shared: [...terms(example)].filter(word => words.has(word)),
  }));
  const best = matches.find(m => m.example === page) ||
    matches.reduce((a, b) => a.shared.length >= b.shared.length ? a : b);
  return { page, ...best, keep: labels[best.example.id] === 'in' };
}

// Retain the reason and the original source for every line, including
// losses. Apply the same rules to all pages, never just to the preview.
export function prepare(s, data, limit = Infinity) {
  const pages = crawl(s.web, data), sample = sampleOf(pages, data);
  const seen = new Set(), memo = new Map();
  return pages.slice(0, limit).map(page => {
    if (!memo.has(page)) memo.set(page, classify(page, sample, s.labels));
    const match = memo.get(page);
    let line = page.text, reason = '';
    if (s.trim && match.example.id === 'menu') {
      line = line.split('\n').filter(row => !row.includes('|')).join('\n');
      if (!line) reason = 'Menu only';
    } else if (!match.keep) reason = 'Label · ' + match.example.title;
    if (!reason && s.policy === 'english' && page.en) reason = 'Polish text';
    if (!reason && s.policy && s.policy !== 'raw' && seen.has(line)) reason = 'Extra copy';
    if (!reason) seen.add(line);
    return { ...match, line, reason };
  });
}
const retained = rows => rows.filter(r => !r.reason);
const group = (rows, key) => {
  const map = new Map();
  for (const item of rows) {
    const k = key(item);
    if (!map.has(k)) map.set(k, { item, n: 0 });
    map.get(k).n++;
  }
  return [...map.values()];
};
const roll = (label, lines) => `<div class="text-roll" tabindex="0" role="region" aria-label="${label}">${lines.join('')}</div>`;
const times = n => n > 1 ? ` · × ${n}` : '';
const showPages = (pages, data) => roll('Unfiltered pages', group(pages, p => p.text).map(({ item, n }) =>
  `<p><b>${title(item)}${times(n)}</b> · ${escape(data.sites[item.site].name)}<br>${text(item.text)}</p>${translation(item)}`));
const sheets = (n, tag) => `<span class="parcel-pages ${tag}" aria-hidden="true">${Array.from({ length: n }, (_, j) => `<i style="--j:${j}"></i>`).join('')}</span>`;
const playback = (s, finish) => (s.running ? choice('pause', '', 'Pause') : go('resume', '', 'Resume')) + choice('finish', '', finish);
function delivery(s, data) {
  const pages = crawl(s.web, data, s.pulled);
  const offered = Object.entries(data.sites);
  const ready = s.web !== null && s.pulled === (s.web ? offered.length : 1);
  const stacks = `<div class="web-delivery">${offered.map(([key, site], i) => {
    const n = pages.filter(p => p.site === key).length;
    return `<div class="${n ? 'arrived' : ''}">${sheets(Math.min(7, n || 1), key)}<b>${escape(site.name)}</b><span>${n ? counter(n) : ready ? 'Skipped' : i ? 'Linked from the shop' : 'Starting page'}</span></div>`;
  }).join('')}</div>`;
  const piles = group(pages, p => p.text).sort((a,b) => b.n - a.n);
  const repeats = pages.length - piles.length;
  const raw = pages.length ? slip(`${counter(pages.length)} · ${piles.length} distinct texts · ${repeats} extra copies`,
    `<p><b>${title(piles[0].item)}${times(piles[0].n)}</b> · ${escape(data.sites[piles[0].item.site].name)}</p><p>${text(piles[0].item.text)}</p>`) +
    more('Inspect all unfiltered pages', showPages(pages, data)) : '';
  return {
    board: stacks + (raw ? look(raw) : ''), hint: 'Invented sites · in your browser',
    head: !s.pulled ? 'Collect the raw pages.' : ready ? 'What arrived at the shop?' : s.running ? 'Following links…' : 'Crawl paused.',
    copy: !s.pulled ? 'A web crawler saves pages as it follows links. Start at the shop. How far should it go?'
      : !ready ? 'Each site is visited once, even if it links back to the shop.'
        : `<p>${repeats ? 'The newspaper story came in ' + piles[0].n + ' times. Each copy would give it another turn in training.' : 'The crawler missed the newspaper and the linked sites.'} No pages have been filtered.</p>` +
          quiet('Prepare the library for customers who collect orders. Look for opening days and the last pickup time.'),
    actions: !s.pulled ? choice('fetch', 'shop', 'Shop only') + choice('fetch', 'web', 'Follow links')
      : !ready ? playback(s, 'Finish the crawl')
        : go('sample', '', `Take a sample of ${sampleOf(pages, data).length} pages`) + choice('fetch', s.web ? 'shop' : 'web', s.web ? 'Crawl just the shop' : 'Include the linked sites'),
    pulse: s.running ? 600 : 0,
  };
}

function sorting(s, data) {
  const pages = crawl(s.web, data), sample = sampleOf(pages, data);
  const page = sample.find(p => !s.labels[p.id]);
  if (!page) return {
    hint: 'Training examples', head: 'Use these labels on the whole delivery?',
    board: look(`<div class="page-labels">${sample.map(p =>
      `<div><span>${title(p)}</span><button type="button" class="choice" data-act="flip" data-value="${p.id}" aria-label="Change label for ${title(p)}, now ${s.labels[p.id] === 'in' ? 'keep' : 'leave out'}">${s.labels[p.id] === 'in' ? 'Keep' : 'Leave out'} ⇄</button></div>`).join('')}</div>`),
    copy: 'Change any label here. For each new page, the filter will copy the label of the example with the most words in common. Each word counts once.',
    actions: go('filter', '', `Filter ${counter(pages.length)}`) + choice('review', '', 'Read the sample again'),
  };
  const tray = (tag, label) => {
    const inside = sample.filter(p => s.labels[p.id] === tag);
    return `<button type="button" class="sort-tray ${tag}" data-act="file" data-value="${tag}" data-drop data-stay><b>${label}</b><span>${inside.length ? inside.map(title).join(' · ') : 'Drop here'}</span></button>`;
  };
  return {
    hint: `Sample page ${Object.keys(s.labels).length + 1} of ${sample.length}`, head: 'Should the apprentice read this?',
    board: look(`<div class="paper-sheet ${page.id}" data-carry data-key="${page.id}"><small>${title(page)} · ${escape(data.sites[page.site].name)}</small><p>${text(page.text)}</p></div>` +
      translation(page) + `<div class="sort-trays">${tray('in', 'Keep')}${tray('out', 'Leave out')}</div>`),
    copy: '<p>Drag the page or tap a tray. Keep useful text. Leave out private records, adverts and menus.</p>' +
      quiet('Your decisions are labels. A filter will learn from them to sort the other pages.'),
    actions: '',
  };
}

function audit(s, data) {
  const total = crawl(s.web, data).length;
  const rows = prepare({ ...s, trim: false, policy: null }, data, s.scanned);
  const kept = retained(rows).length;
  const ready = rows.length === total;
  const meter = `<label class="read-meter">${rows.length} of ${total} checked · ${kept} kept · ${rows.length - kept} left out<progress value="${rows.length}" max="${total}"></progress></label>`;
  const target = ready ? rows.find(r => r.page.id === 'pickup') : rows.at(-1);
  const { page, example, shared, keep } = target;
  const trace = slip(`${title(page)} · ${keep ? 'Kept' : 'Left out'}`, `<p>${text(page.text)}</p>`) +
    slip(`Closest example · ${title(example)}`, `<p>${text(example.text)}</p>` +
      quiet(`${shared.length} shared words · ${escape(shared.join(', '))}. Your label was “${keep ? 'Keep' : 'Leave out'}”.`), 'answer');
  const log = group(rows, r => r.page.id).map(({ item: r, n }) =>
    `<p><b>${title(r.page)}${times(n)}</b> · ${r.keep ? 'Kept' : 'Left out'}<br>${r.example === r.page ? 'Your label' : 'Matched ' + title(r.example) + ' · ' + escape(r.shared.join(', '))}</p>`);
  return {
    board: meter + look(trace + more('Inspect the decisions', roll('Decisions', log))),
    hint: 'Page filter · calculated here',
    head: ready ? (keep ? 'The menu came through too.' : 'The last pickup time went out with the menu.') : s.running ? 'Matching pages…' : 'Filter paused.',
    copy: ready ? '<p>How should the filter treat pages like this one outside your sample?</p>' + quiet('The | sign marks a menu line.')
      : 'The filter looks for the most shared words. If two examples tie, the first wins.',
    actions: ready ? choice('trim', 'no', 'Use my whole-page labels') + choice('trim', 'yes', 'Strip menu lines') + choice('labels', '', 'Change a label') : playback(s, 'Finish filtering'),
    pulse: s.running ? 240 : 0,
  };
}

const changeLabels = () => choice('labels', '', 'Change a label');
const changeMenu = () => choice('audit', '', 'Review the menu rule');
const changeRule = () => choice('edit', '', 'Change copy or language rule');
function compare(s, data, picked) {
  if (!s.before) return '';
  const old = retained(prepare(s.before, data));
  const diff = (a,b) => group(a, r => r.line).map(({ item, n }) => {
    const delta = n - b.filter(r => r.line === item.line).length;
    return delta > 0 ? title(item.page) + times(delta) : '';
  }).filter(Boolean).join(', ');
  const added = diff(picked, old), lost = diff(old, picked);
  return quiet(`Last run · ${counter(old.length)} → ${counter(picked.length)}. ${added ? 'Added ' + added + '. ' : ''}${lost ? 'Removed ' + lost + '.' : ''}${added || lost ? '' : 'Same text.'}`);
}
function corpus(s, data) {
  const rows = prepare(s, data), picked = retained(rows);
  const pickup = rows.find(r => r.page.id === 'pickup');
  const extra = picked.length - new Set(picked.map(r => r.line)).size;
  if (!s.policy) return {
    hint: 'Before pretraining', head: 'Which texts will the apprentice read?',
    board: look(slip('Collection desk · ' + (pickup.reason ? 'Left out' : 'Kept'), `<p>${text(pickup.line)}</p>`, 'answer') +
      slip(`${counter(picked.length)} accepted · ${extra} extra copies`, `<p>${extra ? 'Market news would be read ' + (extra + 1) + ' times in one pass.' : 'No text is repeated.'}</p>` +
        quiet(`${counter(picked.filter(r => r.page.en).length)} in Polish. The other pages are in English.`))),
    copy: '<p>The text you pass on is the <b>corpus</b>. Removing repeats is called <b>deduplication</b>. A language rule can remove whole pages too.</p>' +
      quiet('Keep pickup information without repeats, private details, adverts or menus.'),
    actions: Object.entries(rules).map(([id, label]) => choice('policy', id, label)).join(''),
  };
  const full = group(picked, r => r.line).map(({ item, n }) =>
    `<p><b>${title(item.page)}${times(n)}</b><br>${text(item.line)}</p>` + translation(item.page));
  const out = group(rows.filter(r => r.reason), r => r.page.id).map(({ item, n }) =>
    `<p><b>${title(item.page)}${times(n)}</b> · ${escape(item.reason)}<br>${text(item.page.text)}</p>` + translation(item.page));
  const partial = picked.filter(r => r.line !== r.page.text);
  for (const { page } of partial) out.push(`<p><b>${title(page)}</b> · Menu line<br>${text(page.text.split('\n').filter(l => l.includes('|')).join('\n'))}</p>`);
  const losses = group(rows.filter(r => r.reason), r => r.reason).map(({ item, n }) => {
    if (item.reason === 'Extra copy') return `${n} extra copies`;
    if (item.reason === 'Polish text') return `${n} in Polish`;
    if (item.reason === 'Menu only') return `${n} menu`;
    return `${n} like “${title(item.example)}”`;
  });

  return {
    hint: rules[s.policy], head: picked.length ? 'Check the training text.' : 'There’s no text left for training.',
    board: look(slip(`Corpus · ${picked.length} of ${counter(rows.length)}${full.length > 1 ? ' · Scroll to read' : ''}`, full.length ? roll('Kept text', full) : '<p>No page passed both filters.</p>', 'answer') +
      compare(s, data, picked) + (out.length ? more('Inspect what was removed', roll('Removed text', out)) : '')),
    copy: `<p>${losses.length ? 'Left out ' + losses.join(', ') + '.' : 'Nothing left out.'} ${partial.length ? 'One menu line was cut.' : ''}</p>` +
      quiet('Titles and translations are for you. The model gets only the original kept lines.'),
    actions: (picked.length ? go('test', '', 'Test a pickup enquiry') : '') + changeRule() + changeLabels() + changeMenu(),
  };
}

const questions = [
  { ask: '“Is the shop open on Thursday?”', key: 'notice', ids: ['paper','notice','workshop'], answer: 'Thursday falls between Wednesday and Saturday.', clue: 'A Saturday event alone says nothing about Thursday.' },
  { ask: '“When is the last pickup?”', key: 'pickup', ids: ['workshop','pickup','notice'], clue: 'The start of a workshop and the opening days don’t give the last pickup time.' },
];
const evidence = (q, picked) => q.ids.map(id => picked.find(r => r.page.id === id)).filter(Boolean);
const choicesFor = (q, picked) => evidence(q, picked).map(({ page, line }) =>
  choice('cite', page.id, `<span>${title(page)}${page.en ? ' · translated' : ''}</span>${text(page.en || line)}`)).join('') +
  choice('cite', 'none', 'The corpus doesn’t say');
function problems(picked) {
  const issues = [];
  if (picked.some(r => r.example.id === 'bank')) issues.push('private account details');
  if (picked.some(r => r.example.id === 'advert')) issues.push('adverts');
  if (picked.some(r => r.line.includes('|'))) issues.push('menu text');
  if (new Set(picked.map(r => r.line)).size < picked.length) issues.push('repeated news');
  return issues;
}
// The file the learner sees and downloads has one record per cleaned
// page. Translations, sources, labels and the sample decisions stay here.
export const trainingFile = picked => picked.map(({ line }) => JSON.stringify({ text: line }) + '\n').join('');

function result(s, data, pickup) {
  const rows = prepare(s, data), picked = retained(rows);
  const file = trainingFile(picked);
  const notice = picked.find(r => r.page.id === 'notice').page;
  const time = picked.find(r => r.page.id === 'pickup').line;
  const download = `<a download="training.jsonl" href="data:application/x-ndjson;charset=utf-8,${encodeURIComponent(file)}">Download training.jsonl</a>`;
  const inputs = pickup.pieces.map((piece, i) =>
    `<span><code>${escape(piece.replaceAll(' ', '␣'))}</code><b>${pickup.input_ids[i]}</b></span>`).join('');
  return {
    hint: `Result · ${counter(rows.length)} collected · ${picked.length} kept`,
    head: 'Here’s what the model will train on.',
    board: look(slip('training.jsonl · One page per line',
      `<pre class="training-file" tabindex="0" aria-label="Contents of training.jsonl">${escape(file)}</pre>`, 'answer') +
      compare(s, data, picked) +
      more('See the numbers for the pickup notice',
        `<p>${text(time)}</p><div class="input-pieces">${inputs}</div>` +
        quiet(`Recorded with ${escape(pickup.model)}. Each piece has a number. The ␣ mark means a space. Lesson 6 shows how the pieces are chosen.`) +
        '<p class="sub run-local">To convert every page, save <a download href="tools/prepare.py">prepare.py</a> beside training.jsonl. With uv installed, run <code>uv run prepare.py training.jsonl</code>. The first run downloads the tokenizer.</p>')),
    copy: `<p>${text(notice.en)} Thursday is covered. ${text(time)}</p>` +
      '<p>This file uses <b>JSON Lines</b>. A program reads the <b>text</b> from each line. A <b>tokenizer</b> splits it into pieces and gives the model their numbers.</p>' +
      `<p>${download}</p>` + quiet('You prepared the data. Training comes later. Keeping a fact cannot guarantee the model learns it.'),
    actions: changeRule() + changeLabels() + changeMenu(), done: true,
  };
}
function check(s, data) {
  const rows = prepare(s, data), picked = retained(rows);
  const problemsLeft = problems(picked);
  if (s.checked === questions.length) {
    return {
      hint: 'Source check · both facts found', head: 'Both facts survived. What else got in?',
      board: look(questions.map(q => {
        const { page, line } = picked.find(r => r.page.id === q.key);
        return slip(q.ask, `<p>${text(line)}</p>` + translation(page), 'answer');
      }).join('') + compare(s, data, picked)),
      copy: `The apprentice would also read ${problemsLeft.join(', ')}. Remove that material and check the new corpus.`,
      actions: go('corpus', '', 'Inspect the corpus') + changeRule() + changeLabels() + changeMenu(), done: false,
    };
  }
  const q = questions[s.checked], source = rows.find(r => r.page.id === q.key);
  const missing = Boolean(source.reason);
  const foundMissing = missing && s.cited === 'none';
  const repair = source.reason === 'Polish text' ? changeRule() : q.key === 'pickup' ? changeMenu() : changeLabels();
  const reason = source.reason === 'Polish text' ? 'The English-only rule dropped the Polish notice.'
    : q.key === 'pickup' ? 'The filter matched the whole collection page to the menu.' : 'You left the opening notice out of your sample’s keep tray.';
  return {
    hint: `Customer enquiry · ${s.checked + 1} of ${questions.length}`, head: q.ask,
    board: look(foundMissing ? slip(`${title(source.page)} · Removed`, `<p>${text(source.page.text)}</p>` + translation(source.page)) :
      `<div class="evidence-lines">${choicesFor(q, picked)}</div>`),
    copy: foundMissing ? `<p>You spotted a gap. ${reason}</p><p>Change the rule and run it again.</p>`
      : (s.checked ? quiet(questions[s.checked - 1].answer) : '') +
        '<p>Pick the line that settles this question. These are the time and date notices in your corpus.</p>' +
        (s.cited ? quiet(s.cited === 'none' ? 'A page you kept has the answer. Check the notices again.' : q.clue) : ''),
    actions: foundMissing ? repair + choice('corpus', '', 'Inspect the corpus') : choice('corpus', '', 'Inspect the corpus'),
  };
}

const views = [delivery, sorting, audit, corpus, check, result];
export const library = {
  needs: ['crawl', 'pickup'],
  start: () => ({ at: 0, web: null, pulled: 0, running: false, labels: {}, scanned: 0, trim: false, policy: null, checked: 0, cited: null }),
  act(s, name, value, which, { crawl: data }) {
    const sites = Object.keys(data.sites).length;
    if (name === 'fetch') return { ...this.start(), web: value === 'web', pulled: 1, running: value === 'web' };
    const pages = crawl(s.web, data), sample = sampleOf(pages, data);
    if (name === 'pause' || name === 'resume') return { ...s, running: name === 'resume' };
    if ((name === 'tick' && s.running) || name === 'finish') {
      if (s.at === 0) {
        const pulled = name === 'finish' ? sites : s.pulled + 1;
        return { ...s, pulled, running: pulled < sites };
      }
      if (s.at === 2) {
        const scanned = name === 'finish' ? pages.length : Math.min(pages.length, s.scanned + Math.ceil(pages.length / 10));
        return { ...s, scanned, running: scanned < pages.length };
      }
    }
    if (name === 'sample' && s.pulled === (s.web ? sites : 1)) return { ...s, at: 1 };
    if (name === 'file' && s.at === 1 && ['in','out'].includes(value)) {
      const row = sample.find(p => !s.labels[p.id]);
      if (row) return { ...s, labels: { ...s.labels, [row.id]: value } };
    }
    if (name === 'flip' && s.at === 1 && s.labels[value]) return { ...s, labels: { ...s.labels, [value]: s.labels[value] === 'in' ? 'out' : 'in' } };
    if (name === 'review') return { ...s, labels: {} };
    if (name === 'filter' && sample.every(p => s.labels[p.id])) return { ...s, at: 2, running: true, scanned: 1 };
    if (name === 'trim' && s.scanned === pages.length) return { ...s, at: 3, trim: value === 'yes' };
    if (name === 'policy' && Object.hasOwn(rules, value)) return { ...s, policy: value };
    if (name === 'test' && s.policy && retained(prepare(s, data)).length) return { ...s, at: 4, checked: 0, cited: null };
    if (name === 'cite' && s.at === 4 && s.checked < questions.length) {
      const q = questions[s.checked], picked = retained(prepare(s, data));
      const available = evidence(q, picked);
      if (value !== 'none' && !available.some(r => r.page.id === value)) return s;
      if (value !== q.key) return { ...s, cited: value };
      const checked = s.checked + 1;
      const ready = checked === questions.length && !problems(picked).length;
      return { ...s, at: ready ? 5 : 4, checked, cited: null };
    }
    if (name === 'corpus') return { ...s, at: 3, checked: 0, cited: null };
    if (['labels','audit','edit'].includes(name)) {
      const { web, labels, policy, trim } = s;
      const before = policy ? { web, labels, policy, trim } : s.before;
      return { ...s, at: { labels: 1, audit: 2, edit: 3 }[name], before, checked: 0, cited: null, policy: null };
    }
    return s;
  },
  draw(s, { crawl: data, pickup }) { return { path, at: s.at, ...views[s.at](s, data, pickup) }; },
  tell(s, data) {
    const view = this.draw(s, data);
    const page = s.at === 1 && sampleOf(crawl(s.web, data.crawl), data.crawl).find(p => !s.labels[p.id]);
    return [view.hint, view.head, page && page.text, page && page.en, view.copy.replace(/<[^>]*>/g, ' ')].filter(Boolean).join(' ');
  },
};
