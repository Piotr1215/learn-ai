// A tiny word rule makes the limit visible. The optional timeline is a reference,
// not a test or a model of how a modern language model works.
import { escape } from '../html.js';
import { bits, choice, field, slip } from '../kit.js';
import { rich, plain } from '../text.js';
import { history as lesson } from '../lessons/history.js';

const original = 'My mug is broken.';
const fresh = 'My mug’s handle snapped off in the parcel.';
const normalized = text => text.trim().toLocaleLowerCase();
const matches = (text, phrase) => {
  const needle = normalized(phrase);
  if (!/[\p{L}\p{N}]/u.test(needle)) return false;
  const source = normalized(text);
  let at = source.indexOf(needle);
  while (at !== -1) {
    const word = ch => Boolean(ch) && /[\p{L}\p{N}]/u.test(ch);
    if (!word(source[at - 1]) && !word(source[at + needle.length])) return true;
    at = source.indexOf(needle, at + 1);
  }
  return false;
};
const matched = (text, phrase) => matches(text, 'broken') || matches(text, phrase);
const outcome = (text, phrase) => matched(text, phrase)
  ? 'Pip offers a replacement.' : 'Pip does not offer a replacement.';
const reasoning = (text, phrase) => {
  if (matches(text, 'broken')) return 'The message contains “broken”.';
  if (matches(text, phrase)) return `The message contains your added phrase “${escape(phrase.trim())}”.`;
  return phrase.trim() ? 'Neither “broken” nor your phrase appears here.' : 'The word “broken” does not appear here.';
};
const example = parts => bits(parts.map(x => ({ text: escape(x.replace('*', '')), tone: x.startsWith('*') ? 'new' : 'bare' })));
const ordinary = 'The handle is fine. Can I order another mug?';

export const history = {
  start: () => ({ complaint: 'The handle snapped off.', phrase: '', reference: false, date: 0 }),
  act(s, name, value) {
    if (name === 'complaint') return { ...s, complaint: value };
    if (name === 'phrase') return { ...s, phrase: value };
    if (name === 'reference') return { ...s, reference: value === 'open' };
    if (name === 'date') {
      const date = Number(value);
      if (Number.isInteger(date) && date >= 0 && date < lesson.stops.length) return { ...s, date };
    }
    return s;
  },
  draw(s) {
    if (s.reference) {
      const stop = lesson.stops[s.date];
      const correct = stop.options.findIndex(([, , right]) => right);
      const result = stop.results?.[correct] ?? stop.result;
      const dates = lesson.stops.map((entry, i) => `<option value="${i}"${i === s.date ? ' selected' : ''}>${escape(entry.year)}</option>`).join('');
      const rail = `<ol class="rail" aria-hidden="true">${lesson.stops.map((entry, i) => `<li class="${s.date === i ? 'current' : i < s.date ? 'past' : ''}"><i></i></li>`).join('')}</ol>`;
      const board = `<div class="history-dates">${choice('reference', 'close', 'Back to Pip’s complaint')}` +
        slip('Explore the timeline', `<label for="history-date">Choose a date</label> <select id="history-date" data-act="date">${dates}</select>${rail}<h3>${escape(stop.year)} · ${escape(stop.name)}</h3><p>${escape(stop.ask)}</p>${example(stop.job)}${example(result)}`) + '</div>';
      return { board, hint:'Optional reference', head:escape(stop.name), copy:`<p>${rich(stop.who)}</p><p>${rich(stop.what)}</p><p>These shop examples illustrate each idea.</p>`, actions:'', done:false };
    }
    const taught = s.phrase.trim();
    const check = (label, text) => `<p class="check-line">${label} · “${escape(text)}”<b>${outcome(text, taught)}</b></p>`;
    const falseAlarm = matched(ordinary, taught);
    const fixed = taught && matches(s.complaint, taught) && matches(fresh, taught);
    const board = `<div class="history-test">` + slip('Pip’s rule · offer a replacement for “broken”', `<p>“${original}” → <b>Pip offers a replacement.</b></p>` +
      field('complaint', 'Missed complaint · try another wording', s.complaint) +
      `<p>${reasoning(s.complaint, taught)} <b>${outcome(s.complaint, taught)}</b></p>` +
      field('phrase', 'Also offer one when a message contains…', s.phrase) +
      check('New complaint', fresh) + check('New enquiry', ordinary)) +
      choice('reference', 'open', 'Explore the history timeline') + '</div>';
    const head = falseAlarm ? 'Pip mistook an enquiry for a complaint.' : fixed ? 'Both complaints reached Pip.' : 'This wording slipped past the rule.';
    const why = falseAlarm ? 'The words you added also appear in a message about a perfectly good mug. Try a phrase that describes the damage itself.' :
      fixed ? 'The new phrase caught both complaints. Now rewrite the first one using “cracked”. A different phrase can take you back to the same problem.' :
      'Type a word or two from the complaint into the empty box. Watch all three messages. A word like “handle” could appear in an ordinary question too.';
    return { board, hint: 'Exact phrases · checked here', head,
      copy: `<p>${why}</p><p>This rule looks for matching words, even in a sentence that means the opposite. Teaching Pip from examples gives him another way to recognise a problem.</p>`, actions: '', done: Boolean(fixed && !falseAlarm) };
  },
  tell(s) {
    if (s.reference) return plain(`${lesson.stops[s.date].year}. ${lesson.stops[s.date].name}. ${lesson.stops[s.date].what}`);
    return `${outcome(s.complaint, s.phrase)} ${outcome(fresh, s.phrase)} for the fresh complaint.`;
  },
};
