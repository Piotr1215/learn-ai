// All pages are invented. The reader's labels, cleaning and training file are real.
import { escape } from '../html.js';
import { choice, go, look, more, quiet, slip } from '../kit.js';

const path = ['Collect pages', 'Keep or discard', 'Check the filter', 'Clean the text', 'Your training file'];
const dates = ['31 May', '1 June'];
const options = { trim: 'Strip menus and signatures', unique: 'Remove exact copies', english: 'Keep only English pages' };
const counter = n => `${n} page${n === 1 ? '' : 's'}`;
const copies = n => n === 1 ? '1 copy' : `${n} copies`;
const text = line => escape(line).replaceAll('\n', '<br>');
const pageById = (data, id) => data.pages.find(p => p.id === id);
const sampleOf = data => data.sample.map(id => pageById(data, id));
const label = tag => tag === 'in' ? 'Keep' : 'Discard';
const term = word => `<strong class="data-term">${word}</strong>`;
const retain = rows => rows.filter(r => !r.reason);
const why = {
  tip: ['in', 'The reply explains how to find a leak. We can remove the signature later.'],
  advert: ['out', 'Repeating a sales pitch would give the model extra practice at writing adverts.'],
  report: ['in', 'The article tells us when the final takes place. We can strip the menu later.'],
  profile: ['out', 'A model might repeat someone’s home address. The details here are invented.'],
  menu: ['out', 'This entire page is a list of links. There’s no article underneath.'],
  notice: ['in', 'The opening time is useful even though the notice is in French.'],
};

export function crawl({ sites, pages }, limit = Infinity, cutoff = dates[0]) {
  const queue = ['forum'], seen = new Set(), result = [];
  while (queue.length && seen.size < limit) {
    const site = queue.shift();
    if (seen.has(site)) continue;
    seen.add(site);
    for (const page of pages.filter(p => p.site === site && (!p.date || p.date === cutoff))) {
      result.push(...Array(page.copies || 1).fill(page));
    }
    queue.push(...sites[site].links);
  }
  return result;
}

// Each word gets one vote. A labelled page keeps its own label. Ties use the first example.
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

const cleanLine = line => line.split('\n').filter(row => !row.includes('|') && row !== 'Sent from my phone').join('\n');
// Only the lines left after stripping a menu get a second look. Never overrule a human label.
export function prepare(s, data, limit = Infinity) {
  const sample = sampleOf(data), seen = new Set(), memo = new Map();
  return crawl(data, Infinity, s.cutoff).slice(0, limit).map(page => {
    if (!memo.has(page)) {
      const match = classify(page, sample, s.labels);
      const line = s.trim ? cleanLine(page.text) : page.text;
      const revised = line && line !== page.text && match.example.id === 'menu'
        ? classify({ text: line }, sample, s.labels) : match;
      memo.set(page, { ...revised, page, line });
    }
    const row = memo.get(page), { line, keep, example } = row;
    let reason = '';
    if (!line) reason = 'Menu only';
    else if (!keep) reason = 'Discard · ' + example.title;
    else if (s.english && page.en) reason = 'English only';
    else if (s.unique && seen.has(line)) reason = 'Extra copy';
    if (!reason) seen.add(line);
    return { ...row, reason };
  });
}
export const trainingFile = picked => picked.map(({ line }) => JSON.stringify({ text: line }) + '\n').join('');
const original = s => ({ ...s, trim: false, unique: false, english: false });
const group = (rows, key) => {
  const map = new Map();
  for (const item of rows) {
    const k = key(item);
    if (!map.has(k)) map.set(k, { item, n: 0 });
    map.get(k).n++;
  }
  return [...map.values()];
};
const roll = (title, items) => `<div class="text-roll" tabindex="0" role="region" aria-label="${title}">${items.join('')}</div>`;
const times = n => n > 1 ? ` · × ${n}` : '';
const playback = (s, finish) => (s.running ? choice('pause', '', 'Pause') : go('resume', '', 'Resume')) + choice('finish', '', finish);
const showPages = (pages, data) => roll('Unfiltered pages', group(pages, p => p.id).map(({ item, n }) =>
  `<p><b>${escape(item.title)}${times(n)}</b> · ${escape(data.sites[item.site].name)}<br>${text(item.text)}</p>`));
function delivery(s, data) {
  const pages = crawl(data, s.pulled), offered = Object.entries(data.sites);
  const ready = s.pulled === offered.length;
  const stacks = `<div class="crawl-sources">${offered.map(([key, site]) => {
    const n = pages.filter(p => p.site === key).length;
    const sample = pageById(data, site.preview);
    return `<div class="crawl-${key}${n ? ' arrived' : ''}"><div><b>${escape(site.name)}</b>${n ? `<span>${counter(n)}</span>` : ''}</div><p>${text(sample.text)}</p></div>`;
  }).join('')}</div>`;
  const repeats = pages.length - new Set(pages.map(p => p.text)).size;
  return {
    goal: ready ? 'Look at what came in more than once. Start with a few examples to tell the filter which pages to keep.' :
      s.pulled ? 'Watch the page counts change as the program follows links.' : 'Collect the sample pages.',
    board: stacks + (ready ? more('Inspect all collected pages', showPages(pages, data)) : ''),
    hint: 'Invented pages · collected in this browser',
    head: ready ? `${counter(pages.length)} collected by 31 May` : !s.pulled ? 'Could you check every page yourself?' : s.running ? 'Following the links…' : 'Collection paused',
    copy: ready ? `<p>${repeats} are extra copies. An archived article can turn up many times, so a model could practise that one story over and over.</p><p>You’ll label ${data.sample.length} pages. A filter will use your choices to sort the other ${pages.length - data.sample.length}.</p>` :
      '<p>Common Crawl collected <b>2.64 billion pages</b> in December 2024. Even at one page every second, checking them all would take about <b>84 years</b> without a break.</p>' +
      '<p>A program called a crawler follows links and saves pages. Try it on this small collection.</p>',
    actions: !s.pulled ? go('fetch', '', 'Collect the sample pages') : ready ? go('sample', '', `Label ${data.sample.length} examples`) : playback(s, 'Finish collecting'),
    pulse: s.running ? 500 : 0,
  };
}

// A decision stays visible with its reason while the next page is ready to sort.
function feedback(s, data) {
  if (!s.last) return '';
  const page = pageById(data, s.last), [advice, reason] = why[page.id], picked = s.labels[page.id];
  const verdict = picked === 'in' ? 'Kept' : 'Discarded';
  const review = picked === advice ? '' : ` <b>We’d ${label(advice).toLowerCase()} it.</b>`;
  return `<div class="file-feedback"><b>${verdict} · ${escape(page.title)}</b>${review}<p>“${escape(cleanLine(page.text) || page.text)}”</p><p>${escape(reason)}</p>${picked === advice ? '' :
    choice('correct', page.id, `${label(advice)} this page instead`)}</div>`;
}
function sorting(s, data) {
  const sample = sampleOf(data), page = sample.find(p => !s.labels[p.id]);
  const tray = (tag, name) => `<button type="button" class="sort-tray ${tag === 'in' ? 'keep' : 'discard'}" data-act="file" data-value="${tag}" data-drop data-stay><b>${name}</b><span>${sample.filter(p => s.labels[p.id] === tag).length} so far</span></button>`;
  const summary = page.en ? quiet('In English · ' + escape(page.en)) : '';
  return {
    goal: 'Keep facts and useful advice. Discard sales pitches, private details and pages made up entirely of links.',
    hint: `Example ${sample.indexOf(page) + 1} of ${sample.length} · ${escape(data.sites[page.site].name)}`,
    head: 'Should your model learn from this page?',
    board: look(`<div class="paper-sheet ${page.id}" data-carry data-key="${page.id}"><small>${escape(page.title)} · ${escape(data.sites[page.site].name)}</small><p>${text(page.text)}</p>${summary}</div>` +
      `<div class="sort-trays">${tray('in', 'Keep')}${tray('out', 'Discard')}</div>` + feedback(s, data)),
    copy: `<p>Drag the page or tap <b>Keep</b> or <b>Discard</b>. Your choice is a ${term('label')}. The filter copies it to pages with similar words.</p>` +
      (s.editing ? `<p>You’re changing one label. The other ${sample.length - 1} stay the same.</p>` :
        '<p>Choose whole pages for your training run. If a useful page also has a menu, you can clean that up later.</p>'),
  };
}
const labels = (s, data) => more('Edit your labels', '<div class="page-labels">' + sampleOf(data).map(p =>
  `<div><span>${escape(p.title)} · ${label(s.labels[p.id])}</span>${choice('relabel', p.id, `Edit<span class="sr"> ${escape(p.title)}</span>`)}</div>`).join('') + '</div>');
function audit(s, data) {
  const rows = prepare(original(s), data, s.scanned), total = crawl(data, Infinity, s.cutoff).length;
  const kept = retain(rows).length, ready = rows.length === total;
  const meter = `<label class="read-meter">${rows.length} of ${total} checked · ${kept} kept · ${rows.length - kept} discarded<progress value="${rows.length}" max="${total}"></progress></label>`;
  const target = ready ? rows.find(r => r.page.id === 'time') : rows.at(-1);
  const { page, example, shared, keep } = target;
  const trace = slip(`${escape(page.title)} · ${keep ? 'Kept' : 'Discarded'}`, `<p>${text(page.text)}</p>`) +
    (ready ? quiet(`The filter found ${shared.length} words in common with “${escape(example.title)}” and copied your “${label(s.labels[example.id])}” label.`) : '');
  const log = group(rows, r => r.page.id).map(({ item: r, n }) =>
    `<p><b>${escape(r.page.title)}${times(n)}</b> · ${r.keep ? 'Kept' : 'Discarded'}<br>${r.example === r.page ? 'Your label' : 'Matched ' + escape(r.example.title) + ' · ' + escape(r.shared.join(', '))}</p>`);
  return {
    board: meter + look(trace + feedback(s, data) + (ready ? more('Inspect the decisions', roll('Decisions', log)) + labels(s, data) : '')),
    goal: 'Check the filter’s decision about the kick-off time. Look at which words it used.',
    hint: `${data.sample.length} pages labelled by you · ${total - data.sample.length} by the filter`,
    head: !ready ? s.running ? 'Comparing pages…' : 'Filter paused' :
      keep ? 'The time survived, along with the menu.' : 'The menu cost us the kick-off time.',
    copy: ready ? `<p>The filter used your label for the whole page. The shared words were <b>${escape(shared.join(', '))}</b>.</p><p>Can we remove just the menu and keep the time?</p>` :
      '<p>The filter finds the example with the most words in common. Each word counts once. Ties go to the first example.</p>',
    actions: ready ? go('clean', '', 'Clean the text') : playback(s, 'Finish filtering'),
    pulse: s.running ? 180 : 0,
  };
}

// Turn a choice into a visible consequence. Only the texts that pass the checks can reach training.
function problem(s, data, picked) {
  const fix = (id, message) => ({ message, id, action: go('correct', id, `${label(why[id][0])} “${escape(pageById(data, id).title)}”`) });
  if (picked.some(r => r.example.id === 'profile')) return fix('profile', 'Your label kept two private addresses. A model could repeat them.');
  if (picked.some(r => r.example.id === 'advert')) return fix('advert', 'Your label kept two sales pitches. They would give the model practice writing adverts.');
  if (s.labels.report !== 'in') return fix('report', 'The filter used your match preview label for the football reports. Keep that example to recover the news.');
  if (!s.trim) return { message: 'Turn on “Strip menus and signatures”. Check what happens to the kick-off time.' };
  if (new Set(picked.map(r => r.line)).size !== picked.length) return { message: 'Turn on “Remove exact copies” so your model practises the match preview just once.' };
  return null;
}
const fileList = picked => roll('Text for training', group(picked, r => r.line).map(({ item, n }) =>
  `<p>${text(item.line)}${n === 1 ? '' : ` <b>× ${n}</b>`}</p>`));
function cleanup(s, data) {
  const rows = prepare(s, data), picked = retain(rows);
  const mistake = problem(s, data, picked);
  const time = rows.find(r => r.page.id === 'time'), notice = rows.find(r => r.page.id === 'notice');
  const repeats = retain(prepare({ ...s, unique: false }, data));
  const n = repeats.length - new Set(repeats.map(r => r.line)).size;
  const strip = time.reason ? 'Missing from the file' : 'In your file';
  const timing = `${strip} · ${text(time.line)}`;
  const duplicates = n ? `${copies(n)} ${s.unique ? 'removed' : 'still repeated'}` : 'No repeated text found';
  const french = `${notice.reason ? 'Left out' : 'Kept'} · “${escape(notice.page.en)}” (French notice)`;
  const effects = { trim: timing, unique: duplicates, english: french };
  const controls = Object.entries(options).map(([id, name]) =>
    `<button type="button" class="clean-rule" data-act="rule" data-value="${id}" aria-pressed="${s[id]}" data-stay><span>${name}</span><b>${s[id] ? 'On' : 'Off'}</b><small>${effects[id]}</small></button>`).join('');
  const total = retain(prepare(original(s), data)).length;
  return {
    goal: mistake?.message ?? 'Check what remains. Try changing a rule or review your file.',
    board: look(`<div class="file-counts"><b>${total} pages after filtering</b><span>→</span><b>${counter(picked.length)} now</b></div><div class="file-rules">${controls}</div>` +
      more('Inspect the text so far', fileList(picked) || '') + labels(s, data)),
    hint: 'Cleanup rules · changes apply immediately',
    head: mistake?.id ? 'Check a label before training.' : !s.trim ? 'A page can be part menu, part news.' :
      s.unique ? 'One copy of the article is enough.' : 'The time is back. Now look for copies.',
    copy: mistake?.id ? `<p>${escape(mistake.message)}</p>` :
      (s.trim ? '<p>Without the menu, the filter matches the kick-off time to the sports article. The article and the archived version now have identical text.</p>' :
        '<p>Strip the menu and the filter checks the remaining words again. A useful sentence can get back in.</p>') +
      `<p>Removing repeated text is called ${term('deduplication')}. Each extra copy would give the same story another turn in training.</p>`,
    actions: mistake ? mistake.action : go('review', '', 'Review my training file'),
  };
}
function result(s, data) {
  const rows = prepare(s, data), picked = retain(rows);
  const late = s.cutoff === dates[1];
  const story = ['report', 'score'].map((id, i) => {
    const page = pageById(data, id);
    const kept = picked.some(r => r.page === page);
    return `<div class="dated-page${kept ? ' included' : ''}"><b>${dates[i]}</b><span>${kept ? 'In your file' : 'After the cutoff'}</span><p>${text(cleanLine(page.text))}</p></div>`;
  }).join('');
  const dateChoice = `<div class="row cutoff-choice" role="group" aria-label="Collect through"><b>Collect through</b>${dates.map(date => choice('cutoff', date, date, { on: s.cutoff === date })).join('')}</div>`;
  const preview = more('See the file as JSON Lines', quiet('Each line holds one page. Your model reads only the text inside each record.') +
    `<pre class="training-file" tabindex="0" aria-label="Contents of the training file">${escape(trainingFile(picked))}</pre>`);
  return {
    goal: 'Compare the two dates. Check which facts are in your file.',
    hint: `${rows.length} pages collected · ${counter(picked.length)} in your file`,
    board: look(dateChoice + `<div class="cutoff-news">${story}</div>` +
       more(`Read all ${counter(picked.length)} in your file`, fileList(picked)) + preview),
    head: late ? 'Now the file includes the winner.' : 'Your file stops before the result.',
    copy: `<p>The texts you kept are your ${term('training data')}. Together they form a ${term('corpus')}.</p>` +
      `<p>${s.cutoff} is the ${term('knowledge cutoff')} for this run. ${late ? 'The model can practise the result now. It could still get it wrong.' : 'The winner was announced a day later. The model can’t learn who won from this file.'}</p>`,
    pages: picked.map(r => r.line), done: true,
  };
}

const scan = (s, labels, last) => ({ ...s, labels, last, at: 2, editing: false, running: true, scanned: 1 });
export const library = {
  needs: ['crawl'],
  puzzle: { commit: ['file'], reveals: [{ text: 'The filter used your label for the whole page', invented: true }] },
  start: () => ({ at: 0, pulled: 0, running: false, labels: {}, scanned: 0, last: '', cutoff: dates[0], trim: false, unique: false, english: false }),
  // A reload opens the training file again beside the model that was trained on it.
  bookmark: s => ({ phase: s.cutoff, choice: s.english ? 'english' : 'all', selected: Object.keys(s.labels).filter(id => s.labels[id] === 'in').join(' ') }),
  resumeRound(id, saved, data) {
    if (id !== 'file' || !dates.includes(saved?.phase) || !['english', 'all'].includes(saved.choice) || typeof saved.selected !== 'string') return null;
    const keep = saved.selected.split(' '), ids = Object.keys(why);
    if (!keep.every(x => ids.includes(x)) || !keep.includes('report') || keep.includes('profile') || keep.includes('advert')) return null;
    const labels = Object.fromEntries(ids.map(x => [x, keep.includes(x) ? 'in' : 'out']));
    const english = saved.choice === 'english';
    const result = { ...library.start(), at: 4, trim: true, unique: true, english, cutoff: saved.phase, labels };
    if (!data) return result;
    // Keep an editable file after a reload. Editing the cutoff should survive a second reload too.
    const trail = [['fetch',''], ['finish',''], ['sample',''], ...data.crawl.sample.map(id=>['file',labels[id]]),
      ['finish',''], ['clean',''], ['rule','trim'], ['rule','unique']];
    if (english) trail.push(['rule','english']);
    trail.push(['review','']);
    if (saved.phase!==dates[0]) trail.push(['cutoff',saved.phase]);
    return { ...result, pulled:Object.keys(data.crawl.sites).length, scanned:crawl(data.crawl).length, trail };
  },
  act(s, name, value, which, { crawl: data }) {
    const sites = Object.keys(data.sites).length;
    if (name === 'fetch' && !s.pulled) return { ...s, pulled: 1, running: sites > 1 };
    const total = crawl(data, Infinity, s.cutoff).length;
    if (name === 'pause' && s.running) return { ...s, running: false };
    if (name === 'resume' && !s.running && (s.at === 0 && s.pulled && s.pulled < sites ||
      s.at === 2 && s.scanned < total)) return { ...s, running: true };
    if ((name === 'tick' && s.running) || name === 'finish') {
      if (s.at === 0 && s.pulled && s.pulled < sites) {
        const pulled = name === 'finish' ? sites : s.pulled + 1;
        return { ...s, pulled, running: pulled < sites };
      }
      if (s.at === 2 && s.scanned < total) {
        const scanned = name === 'finish' ? total : Math.min(total, s.scanned + Math.ceil(total / 10));
        return { ...s, scanned, running: scanned < total };
      }
    }
    if (name === 'sample' && s.at === 0 && s.pulled === sites) return { ...s, at: 1 };
    if (name === 'file' && s.at === 1 && ['in','out'].includes(value)) {
      const last = data.sample.find(id => !s.labels[id]);
      if (last) {
        const labels = { ...s.labels, [last]: value };
        return data.sample.every(id => labels[id]) ? scan(s, labels, last) : { ...s, labels, last };
      }
    }
    if (name === 'correct' && s.at >= 1 && s.at <= 3 && data.sample.includes(value) && s.labels[value] && s.labels[value] !== why[value][0]) {
      const labels = { ...s.labels, [value]: why[value][0] };
      return s.at === 2 ? scan(s, labels, value) : { ...s, labels, last: value };
    }
    if (name === 'clean' && s.at === 2 && s.scanned === total) return { ...s, at: 3 };
    if (name === 'rule' && s.at === 3 && Object.hasOwn(options, value)) return { ...s, [value]: !s[value] };
    if (name === 'relabel' && (s.at === 3 || (s.at === 2 && s.scanned === total)) && data.sample.includes(value)) {
      const labels = { ...s.labels };
      delete labels[value];
      return { ...s, at: 1, labels, last: '', editing: true, scanned: 0 };
    }
    if (name === 'review' && s.at === 3 && !problem(s, data, retain(prepare(s, data)))) return { ...s, at: 4 };
    if (name === 'cutoff' && s.at === 4 && dates.includes(value) && s.cutoff !== value) return { ...s, cutoff: value };
    return s;
  },
  draw(s, { crawl: data }) {
    const step = [delivery, sorting, audit, cleanup, result][s.at](s, data);
    const controls = step.actions ? `<div class="row collect-run">${step.actions}</div>` : '';
    return { path, at: s.at, ...step, board: step.board + controls, actions: '' };
  },
  tell(s, data) {
    const view = this.draw(s, data);
    const page = s.at === 1 && sampleOf(data.crawl).find(p => !s.labels[p.id]);
    return [view.hint, view.head, page && (page.en || page.text), s.last && s.at <= 2 && feedback(s, data.crawl),
      s.at === 3 && view.board.split('<details>')[0], view.copy].filter(Boolean).join(' ').replace(/<[^>]*>/g, ' ');
  },
};
