// Checks how a lesson teaches, as far as a program can. Run `npm run teaching` for the list.
// It can say that an answer shows too early. It can't say whether anybody gets curious: a person has to judge that.
//
// An exercise declares its puzzles, in the order in which a reader meets them:
//   puzzle: [{ commit: ['expect'], reveals: [{ text: 'No, Paris is not', from: 'first-word' }] }]
// `commit` names the actions that record what the reader expects or builds. `reveals` are the words that give the
// result away. With `from`, they have to be in that recording. Without it, they are ours, and `invented: true` says so.
import { readFileSync } from 'node:fs';
import { pathBar } from '../js/journey.js';
import { ways } from './ways.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
export const rules = {
  prediction: 'The exercise declares no puzzle. Let the reader say what they expect, or build something, before the result.',
  early: 'The result can be seen before the reader has committed to an expectation.',
  blank: 'An empty answer counts as a prediction.',
  hidden: 'The result never appears after the prediction.',
  skipped: 'The exercise can be completed without a prediction.',
  invented: 'A revealed text is not in the recording it names.',
  control: 'The task names a control that the exercise doesn’t have.',
  slider: 'The exercise opens with a slider as the job.',
  drag: 'One thing can be dragged to one place. That is a button.',
  verdict: 'A verdict shows before the reader has decided anything.',
  numbers: 'Percentages or scores stand on the work surface. They belong in What happened.',
  same: 'Every choice in a group leads to the same result.',
  held: 'The reader has to type something to go on, and the field has no label or no linked explanation (aria-describedby) of what is asked and what it is for.',
  concept: 'A concept that the lesson promises never appears on a screen of its exercise.',
  model: 'The first screen uses a recording and doesn’t name the model.',
};

const attribute = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
const plain = (value) => value.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(code)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const folded = (html) => html.replace(/<details[^>]*>[\s\S]*?<\/details>/g, ' ');
export const text = (html) => plain(html.replace(/<[^>]+>/g, ' ')).replace(/[*_=[\]]+/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
// What a reader types into a field that needs more than a sentence.
const typed = { message: 'On a cold evening I drink', sample: 'The rim has split.' };
// Everything a reader can do on a screen: [action, value, name].
export const controls = (html) => [...html.matchAll(/<(button|input|textarea|select)\b[^>]*>/g)].flatMap(([tag, kind]) => {
  const act = attribute(tag, 'data-act'), name = attribute(tag, 'data-name'), value = plain(attribute(tag, 'data-value') ?? '');
  if (!act || /\sdisabled\b/.test(tag)) return [];
  if (kind === 'button') return [[act, value, name]];
  const type = attribute(tag, 'type') ?? 'text';
  if (type === 'range') { const [min, max] = ['min', 'max'].map((x) => attribute(tag, x)); return [[act, min, name], [act, max, name]]; }
  if (type === 'radio' || type === 'checkbox') return [[act, plain(attribute(tag, 'value') ?? ''), name]];
  if (type === 'number') return [[act, attribute(tag, 'max') ?? '6', name]];
  return kind === 'select' ? [] : [[act, typed[act] ?? 'It sticks to its first answer.', name]];
});
const screen = (view) => `${view.board} ${view.below ?? ''} ${view.actions ?? ''}`;
const shown = (view) => text(`${view.goal ?? ''} ${view.hint ?? ''} ${view.head ?? ''} ${view.copy ?? ''} ${screen(view)}`);
const moves = (state, view) => [...controls(screen(view)), ...(view.path ? controls(pathBar({ state, past: [], future: [] }, view)) : []), ...(view.pulse ? [['tick', '', undefined]] : [])];

// Every screen that can be reached with the allowed moves, nearest first. `whole` is false when the limit cut it short.
export function explore(play, data, { allow = () => true, limit = 400, from = [play.start({})] } = {}) {
  const seen = new Map(), queue = [...from];
  while (queue.length && seen.size < limit) {
    const state = queue.shift(), key = JSON.stringify(state);
    if (seen.has(key)) continue;
    const view = play.draw(state, data);
    seen.set(key, { state, view });
    for (const [act, value, name] of moves(state, view)) if (allow(act, value)) queue.push(play.act(state, act, value, name, data));
  }
  return { screens: [...seen.values()], whole: !queue.length };
}

// The screens on a known way through an exercise that is too long for the limit. Every press has to be a control that is on the screen.
export function along(play, data, way) {
  const screens = [];
  for (let state = play.start({}); way && screens.length < 200;) {
    const view = play.draw(state, data), press = view.done ? null : way(state);
    if (press && !moves(state, view).some(([act, value, name]) => act === press[0] && value === press[1] && (press[2] === undefined || name === press[2]))) throw new Error(`the way presses ${press}, which is not on the screen`);
    screens.push({ state, view, press });
    if (!press) break;
    state = play.act(state, press[0], press[1], press[2], data);
  }
  return screens;
}

// A field that holds the reader back: something has to be typed, and until then no button does anything.
// Fields in a builder don’t count, as long as another button works or the field has no button at all.
export function held(play, state, view, data) {
  const html = screen(view), fields = [...html.matchAll(/<(?:textarea|input)\b[^>]*>/g)].map(([tag]) => tag)
    .filter((tag) => !/\sdisabled\b|type="(?:range|radio|checkbox|number|hidden)"/.test(tag) && !attribute(tag, 'value') && attribute(tag, 'data-act'));
  if (!fields.length || !/<button\b/.test(html)) return [];
  const works = controls(html.replace(/<(?:textarea|input|select)\b[^>]*>/g, '')).some(([act, value, name]) => JSON.stringify(play.act(state, act, value, name, data)) !== JSON.stringify(state));
  if (works) return [];
  return fields.filter((tag) => {
    const id = attribute(tag, 'id'), around = html.slice(0, html.indexOf(tag)).split('<label').at(-1);
    const label = attribute(tag, 'aria-label') || (html.includes('<label') && !around.includes('</label>') && around.replace(/^[^>]*>/, '')) || (id && new RegExp(`<label\\b[^>]*\\sfor="${id}"[^>]*>([\\s\\S]*?)</label>`).exec(html)?.[1]);
    const why = (attribute(tag, 'aria-describedby') ?? '').split(' ').filter(Boolean).map((x) => new RegExp(`<(\\w+)[^>]*\\sid="${x}"[^>]*>([\\s\\S]*?)</\\1>`).exec(html)?.[2] ?? '').join(' ');
    return !label || !text(label) || text(why).split(' ').length < 5;
  }).map((tag) => attribute(tag, 'data-act'));
}

const needs = [
  [/\b(slider|slide)\b/i, 'slider', /type="range"/],
  [/\bdrag\b/i, 'drag', /data-carry/],
  [/\b(type|write)\b/i, 'text field', /<textarea|<input(?![^>]*type="(?:range|radio|checkbox|number)")/],
];

function puzzles(lesson, data, limit, known) {
  const { play } = lesson, found = [], list = [play.puzzle ?? []].flat();
  if (!list.length) return [['prediction', '']];
  const intro = text([lesson.title, lesson.name, lesson.job, lesson.question, lesson.task, ...(lesson.words ?? []).flat(), ...lesson.where ?? [], ...lesson.idea ?? [], ...(lesson.picture ?? []).flat()].join(' '));
  const every = explore(play, data, { limit });
  every.screens.push(...known);
  list.forEach(({ commit, reveals }, i) => {
    const place = `puzzle ${i + 1}`, before = explore(play, data, { limit, allow: (act) => !commit.includes(act) }).screens;
    // On the known way, everything up to the first commitment comes before the result, and so does all that can be done from there.
    const first = known.findIndex(({ press }) => press && commit.includes(press[0]));
    if (first >= 0) before.push(...known.slice(0, first + 1), ...explore(play, data, { limit, from: [known[first].state], allow: (act) => !commit.includes(act) }).screens);
    for (const { text: words, from, invented } of reveals) {
      const secret = text(words);
      if (from ? !text(JSON.stringify(data[from] ?? '').replace(/\\n/g, ' ')).includes(secret) : !invented) found.push(['invented', `${place}: “${words}”`]);
      if (intro.includes(secret)) found.push(['early', `${place}: “${words}” is in the text above the exercise`]);
      const leak = before.find(({ state, view }) => shown(view).includes(secret) || text(play.tell?.(state, data) ?? '').includes(secret));
      if (leak) found.push(['early', `${place}: “${words}” in ${JSON.stringify(leak.state)}`]);
      if (!every.screens.some(({ view }) => shown(view).includes(secret))) found.push(['hidden', `${place}: “${words}”${every.whole ? '' : ' within the screens looked at'}`]);
    }
    if (before.some(({ view }) => view.done)) found.push(['skipped', place]);
    // Handing in nothing must leave the reader where they were: no result and no end.
    const blank = before.flatMap(({ state }) => commit.map((act) => play.act(state, act, '', undefined, data)));
    const after = explore(play, data, { limit, from: blank, allow: (act) => !commit.includes(act) }).screens;
    if (after.some(({ view }) => view.done || reveals.some((x) => shown(view).includes(text(x.text))))) found.push(['blank', place]);
  });
  return found;
}

export function review(lesson, data, { limit = 400, way = ways[lesson.slug] } = {}) {
  const { play, task = '' } = lesson, known = along(play, data, way), found = puzzles(lesson, data, limit, known), { screens } = explore(play, data, { limit });
  screens.push(...known);
  const add = (rule, where = '') => { if (!found.some(([known]) => known === rule)) found.push([rule, where]); };
  const quoted = text(JSON.stringify((play.needs ?? []).map((name) => data[name])).replace(/\\n/g, ' '));
  const first = screens[0].view, boards = screens.map(({ view }) => screen(view));
  for (const [asks, name, sign] of needs) if (asks.test(task) && !boards.some((html) => sign.test(html))) add('control', `a ${name}`);
  if (/type="range"/.test(folded(screen(first)))) add('slider');
  // A row of ticks is a record of what a model practised, not a verdict on the reader.
  if (first.done || /class="[^"]*\b(yes|no)\b[^"]*"|[✓✗]/.test(folded(`${screen(first)} ${first.head} ${first.copy}`).replace(/<div class="ticks">.*?<\/div>/gs, ''))) add('verdict');
  for (const { state, view } of screens) {
    const html = folded(screen(view)), words = text(html);
    // “Open 100% of the time” is something the model wrote, and “10% off” is a price. Both may stay.
    // A length in cm or a labelled scale factor is a measurement. Keep
    // unlabelled decimals and percentages under the same score check.
    const number = [...words.matchAll(/\d+(?:\.\d+)?\s?%(?! off)|\b[01]\.\d{2,}\b/g)].find(({ 0: hit, index }) => {
      const measured = /^ cm\b/.test(words.slice(index + hit.length)) || /\b[ab] × $/.test(words.slice(0, index));
      if (measured && !hit.includes('%')) return false;
      return !quoted.includes(words.slice(Math.max(0, index - 5), index + hit.length + 5).trim());
    });
    if (number) add('numbers', `“${number[0].trim()}”`);
    const count = (sign) => (html.match(sign) ?? []).length;
    for (const field of held(play, state, view, data)) add('held', field);
    if (count(/data-carry/g) === 1 && count(/data-drop/g) === 1) add('drag', JSON.stringify(state).slice(0, 80));
  }
  // A choice may show its effect at once or after the next press. Compare the words, because a pressed button is no result.
  const groups = new Map();
  for (const { state, view } of screens.slice(0, 60)) {
    const here = Map.groupBy(controls(screen(view)).filter(([, value]) => value), ([act, , name]) => `${act} ${name ?? ''}`.trim());
    for (const [group, options] of here) {
      if (options.length < 2) continue;
      const results = options.map(([act, value, name]) => {
        const next = play.act(state, act, value, name, data), after = play.draw(next, data);
        return [shown(after), ...moves(next, after).filter(([other]) => other !== act).map(([a, v, n]) => shown(play.draw(play.act(next, a, v, n, data), data)))].join('\n');
      });
      groups.set(group, groups.get(group) || new Set(results).size > 1);
    }
  }
  for (const [group, differs] of groups) if (!differs) add('same', group);
  // Whoever finishes the exercise must have met every concept that the lesson promises, on a screen and not in a fold.
  const met = screens.map(({ view }) => folded([view.goal, view.hint, view.head, view.copy, screen(view), ...(view.path ?? [])].join(' '))).join(' ').replace(/<[^>]+>/g, ' ').toLowerCase();
  const unmet = (lesson.words ?? []).flatMap(([name]) => name.split(', ')).filter((name) => !met.includes(name.toLowerCase()));
  if (unmet.length) add('concept', unmet.join(', '));
  const model = play.needs?.map((name) => data[name]?.source?.model).find((x) => typeof x === 'string');
  const short = model?.split('/').pop().split('-')[0].toLowerCase();
  if (short && !shown(first).includes(short)) add('model', model);
  return found.map(([rule, where]) => ({ slug: lesson.slug, rule, where }));
}

// The home page says which model the reader meets and that a model learns in another way. About says who made the course.
export const opening = (home, about) => Object.entries({
  'the small model': [home, /Qwen3 0\.6B/], 'how people and models learn': [home, /people and language models learn in very different ways/i],
  'the first AI author': [about, /GPT 6\.3 Astra/], 'the second AI author': [about, /Opus 5\.6/], 'the person who guides and reviews': [about, /\bI review/],
}).filter(([, [text, sign]]) => !sign.test(text)).map(([what]) => what);

export function recordings(names) {
  const data = Object.fromEntries([...new Set(names)].map((name) => [name, JSON.parse(read(`data/${name}.json`))]));
  if (data.pages) { const lines = read('tools/library.txt').split(/\r?\n/); data.pages = data.pages.map((i) => lines[i]); }
  return data;
}
export const survey = (course) => { const data = recordings(course.flatMap(({ play }) => play.needs ?? [])); return course.flatMap((lesson) => review(lesson, data)); };
// What was already wrong when the checks arrived. The list may only get shorter.
export const debts = () => JSON.parse(read('tools/teaching-debts.json'));
export const table = (found) => Object.fromEntries(Object.keys(rules).map((rule) => [rule, [...new Set(found.filter((x) => x.rule === rule).map((x) => x.slug))]]).filter(([, slugs]) => slugs.length));
export const compare = (now, old) => {
  const list = (all) => Object.entries(all).flatMap(([rule, slugs]) => slugs.map((slug) => `${slug}: ${rule}`));
  const [have, had] = [list(now), list(old)];
  return { added: have.filter((x) => !had.includes(x)), paid: had.filter((x) => !have.includes(x)) };
};

// A local lesson check must select its inputs before it loads recordings or
// walks screens. A partial check also cannot clear a debt for another lesson.
export function selection(course, old, option) {
  if (!option || option==='--paid') return { lessons: course, old };
  const lessons=course.filter(lesson=>lesson.slug===option);
  if (!lessons.length) throw Error(`Unknown lesson: ${option}`);
  return { lessons, old: Object.fromEntries(Object.entries(old).map(([rule, slugs])=>[rule, slugs.filter(slug=>slug===option)])) };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const { allActivities: course } = await import('../js/course.js'), [option] = process.argv.slice(2);
  const { lessons, old }=selection(course, debts(), option), found=survey(lessons);
  const { added, paid } = compare(table(found), old);
  if (option === '--paid') {
    // Removes what has been repaired. It never adds anything.
    const kept = Object.fromEntries(Object.entries(debts()).map(([rule, slugs]) => [rule, slugs.filter((slug) => !paid.includes(`${slug}: ${rule}`))]).filter(([, slugs]) => slugs.length));
    (await import('node:fs')).writeFileSync(new URL('./teaching-debts.json', import.meta.url), `${JSON.stringify(kept, null, 1)}\n`);
    console.log(`Removed ${paid.length} repaired entries.`);
  } else {
    for (const { slug } of lessons) {
      const mine = found.filter((x) => x.slug === slug);
      if (mine.length) console.log(`\n${slug}\n${mine.map(({ rule, where }) => `  ${added.includes(`${slug}: ${rule}`) ? 'NEW ' : ''}${rule}: ${rules[rule]}${where ? ` (${where})` : ''}`).join('\n')}`);
    }
    if (paid.length) console.log(`\nRepaired, now run “npm run teaching -- --paid”:\n  ${paid.join('\n  ')}`);
    console.log(`\n${added.length} new, ${found.length} in all.`);
  }
  process.exitCode = added.length ? 1 : 0;
}
