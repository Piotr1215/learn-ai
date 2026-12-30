// A grading rule must distinguish predictions that produce identical words.
import { endings } from '../data.js';
import { rehearse } from '../lab.js';
import { choice, go, look, quiet, slip } from '../kit.js';

const path = ['Choose a copy', 'Make a marking rule', 'Test it on the dog'];
const options = (act, pairs) => `<div class="row">${pairs.map(([value, name]) => choice(act, value, name)).join('')}</div>`;
const versions = [['before', 'Before training'], ['after', 'After training'], ['tie', 'I can’t tell']];
const word = (i, end) => `The ${endings[i].subject} is <b>${end}</b>.`;

// The space occupied by a word is proportional to the probability the
// model assigned it. The words outside the strip matter at narrow widths.
function inside({ chance, support, printed }) {
  const size = support < .2 ? 'a long shot' : support < .5 ? 'a close second' : support < .8 ? 'the favourite' : 'a strong favourite';
  return `<div class="word-share"><span>barking</span><span>purring</span><i aria-hidden="true" style="--purr:${chance}"></i></div>` +
    quiet(`“${printed}” was ${size}.`);
}
function casesFor(copies, i, show) {
  const a = copies[0].lines[i];
  return `<p>On the training page · ${word(i, a.printed)}</p><div class="grade-copies">${copies.map(({ lines }, j) =>
    slip(versions[j][1], `<p>${word(i, lines[i].guess)}</p>` + (show ? inside(lines[i]) : ''))).join('')}</div>`;
}
const outcome = (before, after) => before.loss > after.loss ? 'less surprising' : 'more surprising';
const clue = 'Tiny next-word model · calculated here';

export const loss = {
  puzzle: [
    { commit: ['pick'], reveals: [{ text: 'a close second', invented: true }] },
    { commit: ['dog'], reveals: [{ text: 'The right answer got weaker.', invented: true }] },
  ],
  start: () => ({ at: 0, pick: '', rule: '', dog: '' }),
  act(s, name, value) {
    if (!value) return s;
    if (s.at === 0 && name === 'pick' && versions.some(([v]) => value === v)) return { ...s, at: 1, pick: value };
    if (s.at === 1 && name === 'rule' && ['top','support'].includes(value)) return { ...s, rule: value };
    if (s.at === 1 && s.rule === 'support' && name === 'test') return { ...s, at: 2 };
    if (s.at === 2 && !s.dog && name === 'dog' && ['before','after','tie'].includes(value)) return { ...s, dog: value };
    return s;
  },
  draw(s) {
    const run = rehearse();
    const [before, after] = run;
    const base = { path, at: s.at, actions: '', done: false, hint: clue };
    if (s.at === 0) return { ...base,
      board: casesFor(run, 0, false) + '<p>Which copy would you keep for this sentence?</p>' + options('pick', versions),
      head: 'The cat is still barking.',
      copy: 'We saved a copy before training and another after a correction. Both picked the wrong word. What would count as progress?',
    };
    if (s.at === 1) {
      const byWord = s.rule === 'top', bySupport = s.rule === 'support';
      const plan = s.pick === 'tie' ? 'You couldn’t tell from the words alone.' : `You picked the copy ${s.pick === 'before' ? 'before' : 'after'} training.`;
      return { ...base,
        goal: 'Each copy prints the word it favours. Build a test that can detect a change before a different word wins.',
        board: look(casesFor(run, 0, true) + quiet('Picture a bag of word slips. The wider the colour, the more slips carry that word.'))
          + (bySupport ? go('test', 'dog', 'Try my rule on another sentence')
            : '<p>What should your marking rule check?</p>' + options('rule', [['top','Only the top word'], ['support','How much support the right word got']])),
        head: byWord ? 'Both still fail your test.' : bySupport ? 'The wrong guess got better.' : 'What changed inside the bag?',
        copy: byWord ? 'Your rule sees “barking” twice. It can’t tell you if the model got closer. Which part of the bag changed?'
          : bySupport ? '<p>The cat is still “barking”. But “purring” went from a long shot to a close second. Finding it on the page is less of a surprise now. That means <b>lower loss</b>.</p><p>Did the correction help with other sentences too?</p>'
            : `<p>${plan} Look at the space given to “purring”.</p><p>It gained ground without winning. Choose a rule that can notice that.</p>`,
      };
    }
    const answered = Boolean(s.dog);
    const forecast = s.dog === 'tie' ? 'You expected a tie.' : `You picked the copy ${s.dog === 'before' ? 'before' : 'after'} training.`;
    return { ...base, done: answered,
      goal: answered ? 'Compare both sentences. What would you miss if you counted only right and wrong answers?' : 'The very same correction changed the dog’s prediction. Both copies still get its word right.',
      board: look(casesFor(run, 1, answered) + (answered
        ? slip('What your marking rule caught', before.lines.map((l, i) => `<p>“${l.printed}” became <b>${outcome(l, after.lines[i])}</b> for the ${endings[i].subject}.</p>`).join(''))
        : '<p>Which copy gave “barking” more support?</p>' + options('dog', [['before','Before training'], ['after','After training'], ['tie','The same support']]))),
      head: answered ? 'The right answer got weaker.' : 'Would you bet on the newer copy?',
      copy: answered
        ? `<p>${forecast} “Barking” lost support even though it still won. The dog’s loss rose.</p><p>${after.average < before.average ? 'The gain on the cat outweighed the setback on the dog. Average loss fell.' : 'Average loss rose.'} If we judge fitness by the number right, they tie. If we prefer lower loss, we keep the newer copy.</p>`
        : 'Remember how “purring” gained ground for the cat. The two sentences share the words “The” and “is”. Could the correction have spilled over?',
    };
  },
  tell(s) {
    const { head, copy } = this.draw(s);
    return head + ' ' + copy.replace(/<[^>]+>/g, ' ');
  },
};
