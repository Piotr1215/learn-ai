// An exact phrase is a run of whole words. Keep the original spelling for the highlights.
import { escape } from '../html.js';
import { field, look, more } from '../kit.js';

const mail = [
  ['First complaint', 'The handle snapped off.', true],
  ['Another complaint', 'My mug’s handle snapped off in the parcel.', true],
  ['An ordinary question', 'How do I get the sticker off the handle?', false],
];
const words = text => [...text.matchAll(/[\p{L}\p{N}]+/gu)];
export function match(text, phrase) {
  const tokens = words(text);
  const target = words(phrase.toLowerCase()).map(m => m[0]);
  if (!target.length) return null;
  const start = tokens.findIndex((_, i) => target.every((word, j) => tokens[i + j]?.[0].toLowerCase() === word));
  if (start < 0) return null;
  const end = tokens[start + target.length - 1];
  return [tokens[start].index, end.index + end[0].length];
}

function run(text, phrase) {
  const span = match(text, 'broken') || match(text, phrase);
  if (!span) return { offer: false, message: escape(text) };
  const [a, b] = span;
  return { offer: true, message: escape(text.slice(0, a)) + '<mark>' + escape(text.slice(a, b)) + '</mark>' + escape(text.slice(b)) };
}

function outcome(phrase, [first, second, question]) {
  if (!phrase.trim()) return ['Which words mean damage?', 'Take a word or two from “The handle snapped off.” Watch who gets a replacement as you type.'];
  if (!words(phrase).length) return ['Pip needs a word.', 'Pip ignores punctuation. Try a word that describes what happened to the handle.'];
  if (!first && !second && !question) return ['No new offers.', 'None of these messages contains “' + phrase.trim() + '”. Pip would still act on those words in another message. Try words from the first complaint.'];
  if (question) return ['The shopper only needs advice.', 'Your rule offers a mug to someone removing a sticker. Which words describe the damage?'];
  if (first && !second) return ['You caught the first complaint.', 'The other shopper wrote “mug’s handle”. Shorten your phrase so it works in both complaints.'];
  if (second && !first) return ['Only the second complaint matches.', 'Leave out words that only the second shopper used. What happened to both handles?'];
  return ['Both customers get a replacement.', 'The sticker question gets no offer. Your rule found the same words in both complaints.'];
}

export const rules = {
  start: () => ({ phrase: '', sample: '' }),
  act(s, name, value) {
    return ['phrase', 'sample'].includes(name) && s[name] !== value ? { ...s, [name]: value } : s;
  },
  draw({ phrase, sample }) {
    const results = mail.map(([, text]) => run(text, phrase));
    const offers = results.map(r => r.offer);
    const done = mail.every(([, , damaged], i) => offers[i] === damaged);
    const [head, feedback] = outcome(phrase, offers);
    const rows = mail.map(([title, , damaged], i) => {
      const { message, offer } = results[i];
      const result = offer ? damaged ? 'Replacement offered' : 'Unneeded replacement' : damaged ? 'Missed complaint' : 'No offer needed';
      return `<li><div><span class="label">${title}</span><p>“${message}”</p></div><b class="${offer === damaged ? 'yes' : 'no'}">${result}</b></li>`;
    }).join('');
    const test = run(sample, phrase);
    const extra = more('Test a message of your own', field('sample', 'Customer’s message', sample) +
      (sample.trim() ? `<p>“${test.message}”</p><p><b>${test.offer ? 'Pip offers a replacement.' : 'Pip makes no offer.'}</b></p>` : ''));
    const board = `<div class="rule-maker">${field('phrase', 'Offer a replacement for “broken” or these words', phrase).replace('maxlength=', 'aria-describedby="rule-result" maxlength=')}<p id="rule-result" role="status" class="sub">${escape(feedback)}</p></div>` +
      look(`<ul class="rule-tests">${rows}</ul>`) + extra.replace('<details>', '<details data-keep-open>');
    return {
      board, hint: 'Exact words · tried on each message', head, actions: '', done,
      copy: done ? 'Try “The handle cracked” in your own message. A customer would recognise the same problem. Pip will need a new phrase for it.' :
        'A message like “My mug is <mark>broken</mark>” already gets an offer. Your extra words give Pip another way to spot damage. He looks for the whole phrase, in order.',
    };
  },
  tell(s) {
    const [head, feedback] = outcome(s.phrase, mail.map(([, text]) => run(text, s.phrase).offer));
    return head + ' ' + feedback + (s.sample ? (run(s.sample, s.phrase).offer ? ' Your message gets a replacement.' : ' Your message gets no offer.') : '');
  },
};
