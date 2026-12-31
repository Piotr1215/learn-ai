// All the sites and pages are invented. The filter, counts and
// source checks run here. There is no trained language model in this job.
import { numberOf } from '../structure.js';
import { escape } from '../html.js';
import { choice, go, look, more, quiet, slip } from '../kit.js';

const path = ['Open the sample sites', 'Keep or discard', 'Filter and clean', 'Result'];
const options = { trim: 'Strip menu lines', unique: 'Remove exact copies', english: 'Keep only English pages' };
const defaults = { trim: true, unique: true, english: false };
const counter = n => `${n} page${n === 1 ? '' : 's'}`;
const title = page => escape(page.title) + (['bank','invoice'].includes(page.id) ? ' (fictional)' : '');
const text = line => escape(line).replaceAll('\n', '<br>');
const translation = page => page.en ? quiet('In English · ' + escape(page.en)) : '';
const shown = page => text(page.en || page.text);
const language = page => page.en ? ' · ' + escape(page.language) + ', shown in English' : '';
const sampleOf = (pages, data) => data.sample.map(id => pages.find(p => p.id === id)).filter(Boolean);

export function crawl({ sites, pages }, limit = Infinity) {
  const queue = ['shop'], seen = new Set(), result = [];
  while (queue.length && seen.size < limit) {
    const site = queue.shift();
    if (seen.has(site)) continue;
    seen.add(site);
    for (const page of pages.filter(p => p.site === site)) {
      result.push(...Array(page.copies || 1).fill(page));
    }
    queue.push(...sites[site].links);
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
  const pages = crawl(data), sample = sampleOf(pages, data);
  const seen = new Set(), memo = new Map();
  return pages.slice(0, limit).map(page => {
    if (!memo.has(page)) memo.set(page, classify(page, sample, s.labels));
    const match = memo.get(page);
    let line = page.text, reason = '';
    if (s.trim && match.example.id === 'menu') {
      line = line.split('\n').filter(row => !row.includes('|')).join('\n');
      if (!line) reason = 'Menu only';
    } else if (!match.keep) reason = 'Label · ' + match.example.title;
    if (!reason && s.english && page.en) reason = 'English only';
    if (!reason && s.unique && seen.has(line)) reason = 'Extra copy';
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
  const pages = crawl(data, s.pulled);
  const offered = Object.entries(data.sites);
  const ready = s.pulled === offered.length;
  const stacks = `<div class="web-delivery">${offered.map(([key, site]) => {
    const n = pages.filter(p => p.site === key).length;
    return `<div class="${n ? 'arrived' : ''}">${sheets(Math.min(7, n || 1), key)}<b>${escape(site.name)}</b><span>${n ? counter(n) : s.running || s.pulled ? 'Waiting' : 'Not collected yet'}</span></div>`;
  }).join('')}</div>`;
  const piles = group(pages, p => p.text).sort((a,b) => b.n - a.n);
  const repeats = pages.length - piles.length;
  const raw = pages.length ? slip(`${counter(pages.length)} · ${piles.length} distinct texts · ${repeats} extra copies`,
    `<p><b>${title(piles[0].item)}${times(piles[0].n)}</b> · ${escape(data.sites[piles[0].item.site].name)}</p><p>${text(piles[0].item.text)}</p>`) +
    more('Inspect all unfiltered pages', showPages(pages, data)) : '';
  const intro = '<p class="file-origin">These pages and account records are made up. They come with the lesson. The simulation runs here without visiting a shop or using an AI account.</p>';
  const books = more('How many books would a real collection fill?', '<p>FineWeb is a public collection of web text. Imagine printing it in books of 100,000 pieces of text each. You’d fill about 150 million books. At 3 cm each, the stack would be 4,500 km tall. That’s about one 85th of the way to the Moon.</p>');
  return {
    goal: ready ? 'Look through the raw pages. What would you want a model to learn from them?' : 'Make a training file that keeps the opening days and the last pickup time.',
    board: (s.pulled ? '' : intro) + stacks + (raw ? look(raw) : ''), hint: 'Simulation · in your browser',
    head: !s.pulled ? 'Would you train on every page?' : ready ? `${counter(pages.length)} collected. Only ${piles.length} are different.` : s.running ? 'Following the sample links…' : 'Collection paused.',
    copy: !s.pulled ? '<p>A web crawler follows links and saves pages. Here it follows links inside a file. Each page is a short excerpt so you can see what lands in the pile.</p>' + books
      : !ready ? 'In this simulation the crawler follows each site’s links once, even when they point back to the first shop.'
        : `<p>One story arrived ${piles[0].n} times. Imagine how often the model would see it compared with the opening hours.</p><p>We chose ${sampleOf(pages, data).length} examples to show different kinds of page. That’s a small teaching sample. You’ll decide what to keep, and a filter will handle the rest.</p>`,
    actions: !s.pulled ? go('fetch', '', 'Simulate collecting the pages')
      : !ready ? playback(s, 'Finish collecting')
        : go('sample', '', `Choose what to keep from ${sampleOf(pages, data).length} examples`),
    pulse: s.running ? 600 : 0,
  };
}

function sorting(s, data) {
  const pages = crawl(data), sample = sampleOf(pages, data);
  const page = sample.find(p => !s.labels[p.id]);
  const tray = (tag, label) => {
    const inside = sample.filter(p => s.labels[p.id] === tag);
    return `<button type="button" class="sort-tray ${tag === 'in' ? 'keep' : 'discard'}" data-act="file" data-value="${tag}" data-drop data-stay><b>${label}</b><span>${inside.length ? inside.map(title).join(' · ') : 'Drop here'}</span></button>`;
  };
  return {
    goal: 'Keep useful shop information. Discard ads, menus and private records. Drag a page into a tray or tap the tray.',
    hint: s.before ? 'Review your label' : `Example ${Object.keys(s.labels).length + 1} of ${sample.length} · fictional pages`, head: 'Should a model learn from this page?',
    board: look(`<div class="paper-sheet ${page.id}" data-carry data-key="${page.id}"><small>${title(page)} · ${escape(data.sites[page.site].name)}${language(page)}</small><p>${shown(page)}</p></div>` +
      `<div class="sort-trays">${tray('in', 'Keep')}${tray('out', 'Discard')}</div>`),
    copy: (s.before ? `<p>You chose “${s.before.labels[page.id] === 'in' ? 'Keep' : 'Discard'}” for this example. The other ${sample.length - 1} labels are unchanged.</p>` : `<p>We picked ${sample.length} examples from ${counter(pages.length)} so you need only label a few. Your answer is called a <b>label</b>. The filter will copy it to pages with similar words.</p>`) +
      (page.id === 'bank' ? '<p>This account was invented for the lesson. Would this kind of detail belong in a public training file?</p>' : quiet('Keep facts and advice. Discard adverts, menus and personal records.')) +
      quiet('After the last choice your browser runs the filter. The bar counts pages checked.'),
    actions: '',
  };
}

function audit(s, data) {
  const total = crawl(data).length;
  // At this point only the labels apply. A mixed page may lose its good
  // text here and regain it when we process individual lines.
  const rows = prepare({ ...s, trim: false, unique: false, english: false }, data, s.scanned);
  const kept = retained(rows).length, ready = rows.length === total;
  const meter = `<label class="read-meter">Browser filter · ${rows.length} of ${total} checked · ${kept} kept · ${rows.length - kept} discarded<progress value="${rows.length}" max="${total}"></progress></label>`;
  const target = ready ? rows.find(r => r.page.id === 'pickup') : rows.at(-1);
  const { page, example, shared, keep } = target;
  const trace = slip(`${title(page)} · ${keep ? 'Kept' : 'Discarded'}${language(page)}`, `<p>${shown(page)}</p>`) +
    (page === example ? quiet('You labelled this page yourself.') :
      slip(`Closest example · ${title(example)}`, `<p>${shown(example)}</p>` +
        quiet(`${shared.length} shared words · ${escape(shared.join(', '))}. The filter copied your “${keep ? 'Keep' : 'Discard'}” label.`), 'answer'));
  const log = group(rows, r => r.page.id).map(({ item: r, n }) =>
    `<p><b>${title(r.page)}${times(n)}</b> · ${r.keep ? 'Kept' : 'Discarded'}<br>${r.example === r.page ? 'Your label' : 'Matched ' + title(r.example) + ' · ' + escape(r.shared.join(', '))}</p>`);
  const how = 'The filter counts words each page shares with your examples. The closest match wins. Each word counts once. Ties go to the first example.';
  return {
    board: meter + look(trace + more('Inspect the decisions', quiet(how) + roll('Decisions', log))),
    hint: 'Your browser compares words · no AI service',
    head: ready ? (keep ? 'The pickup time survived, but so did the menu.' : 'The filter discarded the pickup time.') : s.running ? 'Matching pages to your examples…' : 'Filter paused.',
    copy: ready ? `<p>The pickup page shares ${shared.length} menu words with “${title(example)}”. The filter used your label for the whole page.</p>` +
      (s.trim && s.unique ? '<p>Clean the data to strip just the menu lines and remove repeated pages. That keeps the pickup time.</p><p>Removing the extra copies is called <b>deduplication</b>. Without it, the model would practise the same story again and again.</p>' :
        `<p>Cleanup will ${s.trim ? 'strip menus' : 'keep whole-page labels'} and ${s.unique ? 'remove copies' : 'keep repeats'}.</p>`) : how,
    goal: ready ? 'The pickup page has a menu and a useful fact. Can you remove one and keep the other?' : 'The bar counts fictional pages checked against your examples. This filter runs in your browser.',
    actions: ready ? go('clean', '', 'Clean the training data') : playback(s, 'Finish filtering'),
    pulse: s.running ? 240 : 0,
  };
}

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
// These are checks on the finished text of the invented collection.
// No chatbot answers the questions and no model has been trained yet.
export function inspect(picked, data) {
  const lines = picked.map(r => r.line);
  const notice = data.pages.find(p => p.id === 'notice');
  const pickup = data.pages.find(p => p.id === 'pickup').text.split('\n').at(-1);
  const days = lines.includes(notice.text), time = lines.some(t => t.split('\n').includes(pickup));
  const issues = [];
  if (lines.some(t => /Customer account \d/.test(t))) issues.push('private account details');
  if (lines.some(t => /BUY NOW/.test(t))) issues.push('adverts');
  if (lines.some(t => t.includes('|'))) issues.push('menu text');
  if (new Set(lines).size < lines.length) issues.push('repeated pages');
  return { days, time, issues, ready: days && time && !issues.length };
}

const checkLine = (ok, label, words) => `<p><b class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '✗'} ${label}</b> ${words}</p>`;
function checks(report) {
  const { days, time, issues } = report;
  return `<div class="text-checks">${checkLine(days, 'Open on Thursday?', days ? 'Yes, Wednesday to Saturday.' : 'Opening days missing.')}${checkLine(time, 'Last pickup?', time ? '4 pm.' : 'Time missing.')}${checkLine(!issues.length, issues.length ? 'Still in the text' : 'Removed', issues.length ? issues.map(x => x === 'private account details' ? 'fictional account details' : x).join(', ') + '.' : 'Ads, menus, copies and private records.')}</div>`;
}

function removed(rows) {
  const gone = group(rows.filter(r => r.reason), r => r.page.id).map(({ item: r, n }) =>
    `<p><b>${title(r.page)}${times(n)}</b> · ${escape(r.reason)}<br>${shown(r.page)}</p>`);
  for (const { page, line } of retained(rows)) if (line !== page.text)
    gone.push(`<p><b>${title(page)}</b> · Menu line<br>${text(page.text.split('\n').filter(l => l.includes('|')).join('\n'))}</p>`);
  return gone.length ? more('Inspect what was removed', roll('Removed text', gone)) : '';
}

function rules(s) {
  return more('Adjust cleanup rules', '<div class="cleanup-options">' + Object.entries(options).map(([k, label]) =>
    `<button type="button" role="switch" aria-checked="${s[k]}" data-act="rule" data-value="${k}"><span>${label}</span><b>${s[k] ? 'On' : 'Off'}</b></button>`
  ).join('') + '</div>' + quiet('Changing a rule runs the cleanup again on the same pages.'));
}

function scrubbing(s, data) {
  const rows = prepare(s, data, s.swept);
  const total = crawl(data).length, kept = retained(rows);
  const menu = rows.filter(r => r.line !== r.page.text).length;
  const repeats = rows.filter(r => r.reason === 'Extra copy').length;
  return {
    board: look(`<label class="read-meter">Browser cleanup · ${rows.length} of ${total} cleaned<progress value="${rows.length}" max="${total}"></progress></label>` +
      slip('Cleanup log', `<p>Menu lines stripped · ${menu}</p><p>Extra copies removed · ${repeats}</p><p>Pages kept · ${kept.length}</p>`) +
      (kept.length ? slip('Latest text kept', `<p>${text(kept.at(-1).line)}</p>`, 'answer') : '')),
    goal: 'Your browser is rebuilding the file. The bar counts how many sample pages it has cleaned.',
    hint: 'Local cleanup · fictional pages', head: s.running ? 'Cleaning the text…' : 'Cleanup paused.',
    copy: 'The filter starts with the original pages, applies your labels and cleanup rules, then checks whether the facts survived.',
    actions: playback(s, 'Finish cleanup'), pulse: s.running ? 220 : 0,
  };
}

// The file the learner sees and downloads has one record per cleaned
// page. Translations, sources, labels and the sample decisions stay here.
export const trainingFile = picked => picked.map(({ line }) => JSON.stringify({ text: line }) + '\n').join('');

function tokenPreview(pickup) {
  const inputs = pickup.pieces.map((piece, i) =>
    `<span><code>${escape(piece.replaceAll(' ', '␣'))}</code><b>${pickup.input_ids[i]}</b></span>`).join('');
  return more('See the numbers for the pickup notice',
    `<p>${text(pickup.text)}</p><div class="input-pieces">${inputs}</div>` +
    quiet(`Recorded with ${escape(pickup.model)}. Each piece has a number. The ␣ mark means a space. Lesson ${numberOf('pieces')} shows how the pieces are chosen.`) +
    '<p class="sub run-local">To convert every page, save <a download href="tools/prepare.py">prepare.py</a> beside training.jsonl. With uv installed, run <code>uv run prepare.py training.jsonl</code>. The first run downloads the tokenizer.</p>');
}

// A page that the reader never labelled went the same way as one of their examples.
const strays = { bank: 'invoice', advert: 'flyer', notice: 'workshop' };
// The filter compares the words as they were written, so a translated page shows those, too.
const original = page => page.en ? quiet(`${escape(page.language)} original · ${escape(page.text)}`) : '';
function suspect(s, data, first) {
  const sample = sampleOf(crawl(data), data), page = data.pages.find(p => p.id === strays[first]);
  const { example, shared } = classify(page, sample, s.labels), fate = s.labels[first] === 'in' ? 'kept' : 'discarded';
  const guess = s.blame && sample.find(p => p.id === s.blame), common = guess ? [...terms(guess)].filter(word => terms(page).has(word)) : [];
  if (guess === example) return { found: true, board: slip(`Your “${s.labels[first] === 'in' ? 'Keep' : 'Discard'}” label · ${title(example)}`,
    `<p>${shown(example)}</p>${original(example)}<p>“${title(page)}” has ${shared.length} words in common with it: ${escape(shared.join(', '))}. No other example shares more, so the filter copied this label. One label decided about both pages.</p>`) };
  return {
    board: slip(`${title(page)} · ${fate === 'kept' ? 'Kept' : 'Discarded'}${language(page)}`, `<p>${shown(page)}</p>${original(page)}`) + '<p>Which of your examples did the filter copy?</p>' +
      `<div class="row">${sample.map(p => choice('blame', p.id, title(p), { on: s.blame === p.id })).join('')}</div>`,
    copy: guess ? `<p>“${title(guess)}” has ${common.length ? `${common.length} word${common.length === 1 ? '' : 's'} in common with this page: ${escape(common.join(', '))}` : 'no words in common with this page'}. Another example has more.</p>`
      : '<p>For each new page the filter finds your example with the most words in common. Then it copies that label. Compare the words.</p>',
    head: `You never labelled this page, and the filter ${fate} it.`,
  };
}

// The file ends on the day it was collected. The reader finds out what that means for the model.
const cutoff = s => (s.later ? '' : `<p><b>Next month the shop opens on Sundays, too.</b> Your model learns from this file. What will it know about Sundays?</p><div class="row">${choice('later', 'old', 'Only the old opening days')}${choice('later', 'new', 'That Sunday is open now')}</div>`);
const dated = s => (s.later ? `<p>${s.later === 'old' ? 'That’s right.' : 'It can’t know that.'} The file stops on the day you collected it, and so does what the model can learn from it. That day is its <b>knowledge cutoff</b>.</p>` : '');
function result(s, data, pickup) {
  const rows = prepare(s, data), picked = retained(rows);
  const report = inspect(picked, data);
  const file = trainingFile(picked);
  const ready = report.ready;
  const download = `<a download="training.jsonl" href="data:application/x-ndjson;charset=utf-8,${encodeURIComponent(file)}">Download training.jsonl</a>`;
  const preview = ready ? slip('training.jsonl · One page per line',
    `<pre class="training-file" tabindex="0" aria-label="Contents of training.jsonl">${escape(file)}</pre>`, 'answer') : '';
  const review = [];
  const privateKept = report.issues.includes('private account details'), adsKept = report.issues.includes('adverts');
  if (!report.days) review.push(slip('Opening days · Missing', '<p>The English-only rule dropped the French opening notice.</p>'));
  if (!report.time || report.issues.includes('menu text')) review.push(slip('Pickup time · Needs cleanup', '<p>The pickup time is on the same page as a menu. Strip menu lines to keep the time on its own.</p>'));
  if (report.issues.includes('repeated pages')) review.push(slip('Repeated news', `<p>The same market story appears ${picked.filter(r => r.page.id === 'paper').length} times.</p>`));
  const fixLabels = privateKept || adsKept || (!report.days && s.labels.notice !== 'in');
  const first = privateKept ? 'bank' : adsKept ? 'advert' : 'notice';
  const remedy = privateKept ? 'Remove both fictional account pages' : adsKept ? 'Remove both adverts' : 'Keep the opening notice';
  const trail = fixLabels ? suspect(s, data, first) : null, open = trail && !trail.found;
  const fix = fixLabels ? go('repair', first, remedy) : go('resetRules', '', 'Restore cleanup rules and run again');
  const labelList = more('Edit the sample labels', '<div class="page-labels">' + data.sample.map(id => {
    const page = data.pages.find(p => p.id === id);
    return `<div><span>${title(page)} · ${s.labels[id] === 'in' ? 'Keep' : 'Discard'}</span>${choice('relabel', id, 'Edit')}</div>`;
  }).join('') + '</div>');
  const checked = checks(report);
  return {
    ready,
    goal: ready ? s.later ? 'Your training file is ready.' : 'Your training file is ready. Answer one question about it.' : open ? 'Something is wrong with your file. Find the label that caused it.' : 'Review your file. Fix the issue below, then check what changed.',
    hint: `Fictional pages · ${counter(rows.length)} checked · ${picked.length} kept`,
    head: ready ? 'Here’s what the model can learn from.' : open ? trail.head : privateKept ? 'A fictional statement slipped through.' : 'The training text needs a repair.',
    board: (ready ? cutoff(s) : '') + look(preview + (trail ? trail.board : '') + (review.length && !trail ? roll('What needs attention', review) : '') +
      compare(s, data, picked) + (open ? '' : ready ? `<p>${download}</p>` : `<div class="row collect-run">${fix}</div>`) + removed(rows) +
      (ready ? tokenPreview(pickup) : '') + rules(s) + labelList).replaceAll('<details>', '<details name="collection-inspector">'),
    copy: '<p><b>Automatic checks on your text</b></p>' + checked +
      (ready ? `<p>The pages you kept are your <b>training data</b>. Such a collection of text is called a <b>corpus</b>.</p>${dated(s)}` :
        open ? trail.copy : quiet(fixLabels ? `Change the “${escape(data.pages.find(p => p.id === first).title)}” label. The filter will check every page again using your new label.` : 'Change the cleanup rules to keep both facts without the clutter.')),
    pages: ready && s.later ? picked.map(r => r.line) : undefined, actions: '', done: ready && Boolean(s.later),
  };
}

const settings = s => ({ labels: s.labels, trim: s.trim, unique: s.unique, english: s.english });
const cleanup = s => ({ ...s, at: 2, swept: 1, running: true, blame: '' });
export const library = {
  needs: ['crawl', 'pickup'],
  puzzle: { commit: ['file'], reveals: [{ text: 'The filter used your label for the whole page', invented: true }] },
  start: () => ({ at: 0, pulled: 0, running: false, labels: {}, scanned: 0, swept: 0, blame: '', later: '', ...defaults }),
  act(s, name, value, which, { crawl: data }) {
    const sites = Object.keys(data.sites).length;
    if (name === 'fetch' && !s.pulled) return { ...s, pulled: 1, running: sites > 1 };
    const pages = crawl(data), sample = sampleOf(pages, data);
    if (name === 'pause' && s.running) return { ...s, running: false };
    if (name === 'resume' && !s.running && (s.at === 0 && s.pulled && s.pulled < sites ||
      s.at === 2 && (s.scanned < pages.length || s.swept > 0))) return { ...s, running: true };
    if ((name === 'tick' && s.running) || name === 'finish') {
      if (s.at === 0 && s.pulled && s.pulled < sites) {
        const pulled = name === 'finish' ? sites : s.pulled + 1;
        return { ...s, pulled, running: pulled < sites };
      }
      if (s.at === 2) {
        const key = s.swept ? 'swept' : 'scanned';
        const n = name === 'finish' ? pages.length : Math.min(pages.length, s[key] + Math.ceil(pages.length / 10));
        return { ...s, at: s.swept && n === pages.length ? 3 : 2, [key]: n, running: n < pages.length };
      }
    }
    if (name === 'sample' && s.at === 0 && s.pulled === sites) return { ...s, at: 1 };
    if (name === 'file' && s.at === 1 && ['in','out'].includes(value)) {
      const row = sample.find(p => !s.labels[p.id]);
      if (row) {
        const labels = { ...s.labels, [row.id]: value };
        if (sample.every(p => labels[p.id])) return { ...s, labels, at: 2, running: true, scanned: 1, swept: 0 };
        return { ...s, labels };
      }
    }
    if (name === 'clean' && s.at === 2 && !s.swept && s.scanned === pages.length) return cleanup(s);
    if (name === 'later' && s.at === 3 && !s.later && ['old','new'].includes(value) && inspect(retained(prepare(s, data)), data).ready) return { ...s, later: value };
    if (name === 'blame' && s.at === 3 && data.sample.includes(value)) return { ...s, blame: value };
    if (name === 'repair' && s.at === 3 && s.blame === value && ['bank','advert','notice'].includes(value)) {
      const replacement = value === 'notice' ? 'in' : 'out';
      if (s.labels[value] === replacement) return s;
      const labels = { ...s.labels, [value]: replacement };
      return cleanup({ ...s, labels, before: settings(s) });
    }
    if (name === 'rule' && s.at === 3 && Object.hasOwn(options, value)) return cleanup({ ...s, before: settings(s), [value]: !s[value] });
    if (name === 'resetRules' && s.at === 3) return cleanup({ ...s, before: settings(s), ...defaults });
    if (name === 'relabel' && s.at === 3 && data.sample.includes(value)) {
      const labels = { ...s.labels };
      delete labels[value];
      return { ...s, at: 1, labels, before: settings(s), scanned: 0, swept: 0 };
    }
    return s;
  },
  draw(s, { crawl: data, pickup }) {
    const view = [delivery, sorting, s.swept ? scrubbing : audit, result][s.at];
    const step = view(s, data, pickup);
    const controls = step.actions ? `<div class="row collect-run">${step.actions}</div>` : '';
    return { path, at: s.at, ...step, board: step.board + controls, actions: '' };
  },
  tell(s, data) {
    const view = this.draw(s, data);
    const page = s.at === 1 && sampleOf(crawl(data.crawl), data.crawl).find(p => !s.labels[p.id]);
    return [view.hint, view.head, page && (page.en || page.text), view.copy.split('<details>')[0].replace(/<[^>]*>/g, ' ')].filter(Boolean).join(' ');
  },
};
