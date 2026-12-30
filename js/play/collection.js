// All the sites and pages are invented. The filter, counts and
// source checks run here. There is no trained language model in this job.
import { numberOf } from '../structure.js';
import { escape } from '../html.js';
import { choice, go, look, more, quiet, slip } from '../kit.js';

const path = ['Collect web pages', 'Sort a sample', 'Filter and clean', 'Result'];
const options = { trim: 'Strip menu lines', unique: 'Remove exact copies', english: 'Keep only English pages' };
const defaults = { trim: true, unique: true, english: false };
const counter = n => `${n} page${n === 1 ? '' : 's'}`;
const title = page => escape(page.title);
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
  return {
    board: stacks + (raw ? look(raw) : ''), hint: 'Three invented shop websites',
    head: !s.pulled ? 'Collect the pages from all three shops.' : ready ? `${counter(pages.length)} collected. Only ${piles.length} are different.` : s.running ? 'Following links…' : 'Collection paused.',
    copy: !s.pulled ? 'A web crawler follows links and saves the text of each page. Try it on these shops. Everything runs in this browser.'
      : !ready ? 'The crawler visits each site once, even when a link leads back to the first shop.'
        : `<p>One market story came in ${piles[0].n} times. The collection also includes menus, ads and private details. Nothing has been filtered yet.</p>` +
          quiet('Start with a few examples. A filter will use your decisions on the rest.'),
    actions: !s.pulled ? go('fetch', '', 'Collect pages from all shops')
      : !ready ? playback(s, 'Finish collecting')
        : go('sample', '', `Sort ${sampleOf(pages, data).length} sample pages`),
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
    hint: s.before ? 'Review your label' : `Sample page ${Object.keys(s.labels).length + 1} of ${sample.length}`, head: 'Teach the filter what to keep.',
    board: look(`<div class="paper-sheet ${page.id}" data-carry data-key="${page.id}"><small>${title(page)} · ${escape(data.sites[page.site].name)}${language(page)}</small><p>${shown(page)}</p></div>` +
      `<div class="sort-trays">${tray('in', 'Keep')}${tray('out', 'Discard')}</div>`),
    copy: (s.before ? `<p>You chose “${s.before.labels[page.id] === 'in' ? 'Keep' : 'Discard'}” for this example. The other ${sample.length - 1} labels are unchanged.</p>` : `<p>You collected ${counter(pages.length)}. Sort ${sample.length} examples so the filter can sort the rest.</p>`) +
      '<p>Keep useful shop information and advice. Discard ads, menus and private records.</p>' +
      quiet('Drag the page into a tray or tap the tray. After the last label, the filter runs automatically.'),
    actions: '',
  };
}

function audit(s, data) {
  const total = crawl(data).length;
  // At this point only the labels apply. A mixed page may lose its good
  // text here and regain it when we process individual lines.
  const rows = prepare({ ...s, trim: false, unique: false, english: false }, data, s.scanned);
  const kept = retained(rows).length, ready = rows.length === total;
  const meter = `<label class="read-meter">${rows.length} of ${total} checked · ${kept} kept · ${rows.length - kept} discarded<progress value="${rows.length}" max="${total}"></progress></label>`;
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
    hint: 'Live word matching in your browser',
    head: ready ? (keep ? 'The pickup time survived, but so did the menu.' : 'The filter discarded the pickup time.') : s.running ? 'Matching pages to your examples…' : 'Filter paused.',
    copy: ready ? `<p>The pickup page shares ${shared.length} menu words with “${title(example)}”. The filter used your label for the whole page.</p>` +
      (s.trim && s.unique ? '<p>Clean the data to strip just the menu lines and remove repeated pages. That keeps the pickup time.</p>' :
        `<p>Cleanup will ${s.trim ? 'strip menus' : 'keep whole-page labels'} and ${s.unique ? 'remove copies' : 'keep repeats'}.</p>`) : how,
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
  return `<div class="text-checks">${checkLine(days, 'Open on Thursday?', days ? 'Yes, Wednesday to Saturday.' : 'Opening days missing.')}${checkLine(time, 'Last pickup?', time ? '4 pm.' : 'Time missing.')}${checkLine(!issues.length, issues.length ? 'Still in the text' : 'Removed', issues.length ? issues.join(', ') + '.' : 'Ads, menus, copies and private records.')}</div>`;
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
    board: look(`<label class="read-meter">${rows.length} of ${total} cleaned<progress value="${rows.length}" max="${total}"></progress></label>` +
      slip('Cleanup log', `<p>Menu lines stripped · ${menu}</p><p>Extra copies removed · ${repeats}</p><p>Pages kept · ${kept.length}</p>`) +
      (kept.length ? slip('Latest text kept', `<p>${text(kept.at(-1).line)}</p>`, 'answer') : '')),
    hint: 'Live cleanup · in your browser', head: s.running ? 'Cleaning the text…' : 'Cleanup paused.',
    copy: 'The program starts from the original pages, applies your labels and cleanup rules, then checks the result for pickup information.',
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
  if (privateKept || adsKept) {
    for (const id of [privateKept && 'bank', adsKept && 'advert'].filter(Boolean)) {
      const bad = picked.filter(r => r.example.id === id);
      review.push(slip(`Your “Keep” label · ${title(bad[0].example)}`, `<p>${bad.length} pages got through, including “${title(bad.at(-1).page)}”.</p>`));
    }
  }
  if (!report.days) review.push(slip('Opening days · Missing', `<p>${s.labels.notice === 'out' ? 'You discarded the opening notice. The filter also discarded the workshop notice that matched it.' : 'The English-only rule dropped the French opening notice.'}</p>`));
  if (!report.time || report.issues.includes('menu text')) review.push(slip('Pickup time · Needs cleanup', '<p>The pickup time is on the same page as a menu. Strip menu lines to keep the time on its own.</p>'));
  if (report.issues.includes('repeated pages')) review.push(slip('Repeated news', `<p>The same market story appears ${picked.filter(r => r.page.id === 'paper').length} times.</p>`));
  const fixLabels = privateKept || adsKept || (!report.days && s.labels.notice !== 'in');
  const first = privateKept ? 'bank' : adsKept ? 'advert' : 'notice';
  const fix = fixLabels ? go('relabel', first, 'Revisit “' + title(data.pages.find(p => p.id === first)) + '”') : go('resetRules', '', 'Restore cleanup rules and run again');
  const labelList = more('Edit the sample labels', '<div class="page-labels">' + data.sample.map(id => {
    const page = data.pages.find(p => p.id === id);
    return `<div><span>${title(page)} · ${s.labels[id] === 'in' ? 'Keep' : 'Discard'}</span>${choice('relabel', id, 'Edit')}</div>`;
  }).join('') + '</div>');
  const checked = checks(report);
  return {
    hint: `Result · ${counter(rows.length)} collected · ${picked.length} kept`,
    head: ready ? 'Here’s what the model will train on.' : 'The training text needs a repair.',
    board: look(preview + (review.length ? roll('What needs attention', review) : '') +
      compare(s, data, picked) + (ready ? `<p>${download}</p>` : `<div class="row collect-run">${fix}</div>`) + removed(rows) +
      (ready ? tokenPreview(pickup) : '') + rules(s) + labelList).replaceAll('<details>', '<details name="collection-inspector">'),
    copy: '<p><b>Automatic checks on your text</b></p>' + checked +
      (ready ? '<p>Each line holds one page. Next you’ll see how text becomes pieces a model can read. When you train Pip on refunds in this visit, he’ll read your file alongside the old shop notes.</p>' + quiet('These checks search the text. No model has been trained yet.') :
        quiet(fixLabels ? 'Sort the flagged example again. The filter will rerun on the same collection.' : 'Change the cleanup rules to keep both facts without the clutter.')),
    pages: ready ? picked.map(r => r.line) : undefined, actions: '', done: ready, review: !ready,
  };
}

const settings = s => ({ labels: s.labels, trim: s.trim, unique: s.unique, english: s.english });
const cleanup = s => ({ ...s, at: 2, swept: 1, running: true });
export const library = {
  needs: ['crawl', 'pickup'],
  start: () => ({ at: 0, pulled: 0, running: false, labels: {}, scanned: 0, swept: 0, ...defaults }),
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
