// The tickets show rounded chances. Loss and the final comparison always
// use the original probabilities, including on the dog.
import { endings } from '../data.js';
import { rehearse } from '../lab.js';
import { choice, go, look, more } from '../kit.js';

const path = ['Two wrong answers', 'Open the bags', 'A different word', 'Choose what to keep'];
const options = (act, pairs) => `<div class="row">${pairs.map(([value, name]) => choice(act, value, name)).join('')}</div>`;
const versions = [['before', 'Before training'], ['after', 'After training'], ['tie', 'They tie']];
const who = key => versions.find(([id]) => id === key)[1];
const goalWord = (i, end) => `The ${endings[i].subject} is <b>${end}</b>.`;
const clue = 'Next-word predictions · a tiny model in your browser';
const size = p => p < .2 ? 'a long shot' : p < .5 ? 'a close second' : p < .8 ? 'the favourite' : 'a strong favourite';
const key = '<div class="ticket-keys"><span><i class="cat-slip"></i> purring</span><span><i></i> barking</span></div>';

export function tickets(chance) {
  const count = Math.round(chance * 100);
  return `<span class="chance-slips" aria-hidden="true">${Array.from({length:10},(_,i) =>
    `<span style="--deal:${i}">${Array.from({length:10},(_,j) => 10*i + j < count ? '<i class="cat-slip"></i>' : '<i></i>').join('')}</span>`).join('')}</span>`;
}
const sample = () => more('Try two more bags', `<p>Imagine two other guesses. Both favour “barking”. How surprised would you be to draw “purring”?</p>${key}<div class="loss-pair sample-slips"><div>${tickets(.4)}<b>40% for “purring”</b></div><div>${tickets(.01)}<b>1% for “purring”</b></div></div><p>In the second bag, finding “purring” is much more surprising. If that’s the word on the page, the second guess has much higher loss.</p>`);
function bags(run, i, open, verdict = '') {
  const real = run[0].lines[i].printed;
  return `<p>On the page · ${goalWord(i,real)}</p>${open ? key : ''}<div class="loss-pair">${run.map(({lines}, j) => {
    const { chance,guess,support } = lines[i];
    return `<div class="word-sack ${open ? 'unfold' : 'tied'}">
      <b>${versions[j][1]}</b>
      <div class="paper-bag">${open ? tickets(chance) : '<span aria-hidden="true" class="bag-fold"></span>'}
        <span class="printed-word">${guess}</span>
      </div>
      ${open ? `<span class="${verdict === 'top' ? 'sr' : ''}">“${real}” was ${size(support)}.</span>` : ''}
      ${verdict === 'top' ? `<strong class="stamp-loss">${guess === real ? 'Right' : 'Wrong'}</strong>` : ''}
    </div>`;
  }).join('')}</div>`;
}
const outcome = (before, after) => before.loss > after.loss ? 'less surprising' : 'more surprising';
function receipts(run) {
  const scale = Math.max(...run.map(r => r.average));
  return `<div class="loss-receipts">${run.map((r,j) => `<div><b>${versions[j][1]}</b>
    <div class="surprise-bill" role="img" aria-label="${j ? 'Small cost for the cat, small cost for the dog. Shorter overall.' : 'High cost for the cat, tiny cost for the dog. Longer overall.'}">
    ${r.lines.map(l=>`<i style="width:${45*l.loss/scale}%"></i>`).join('')}</div></div>`).join('')}</div>`;
}
const summary = ([a,b]) => a.lines.map((l,i) => `The ${endings[i].subject}’s word became <b>${outcome(l,b.lines[i])}</b>.`).join(' ');
export const loss = {
  puzzle: [
    { commit: ['pick'], reveals: [{ text: 'a close second', invented: true }] },
    { commit: ['dog'], reveals: [{ text: 'The right answer got weaker.', invented: true }] },
    { commit: ['keep'], reveals: [{ text: 'Average loss fell.', invented: true }] },
  ],
  start: () => ({ at: 0, pick: '', rule: '', dog: '', keep: '' }),
  act(s, name, value) {
    if (!value) return s;
    const valid = versions.some(([id]) => value === id);
    if (s.at === 0 && name === 'pick' && valid) return { ...s, at: 1, pick: value };
    if (s.at === 1 && s.rule !== 'support' && name === 'rule' && ['top','support'].includes(value)) return { ...s, rule: value };
    if (s.at === 1 && s.rule === 'support' && name === 'test' && value === 'dog') return { ...s, at: 2 };
    if (s.at === 2 && !s.dog && name === 'dog' && valid) return { ...s, dog: value };
    if (s.at === 2 && s.dog && name === 'sum' && value === 'loss') return { ...s, at:3 };
    if (s.at === 3 && !s.keep && name === 'keep' && valid) return { ...s, keep:value };
    return s;
  },
  draw(s) {
    const run = rehearse();
    const [before, after] = run;
    const base = { path, at:s.at, actions:'', done:false, hint:clue };
    if (!s.at) return { ...base,
      board: bags(run,0,false) + '<p>Both guesses are wrong. Can you tell which model came closer?</p>' + options('pick',[...versions.slice(0,2),['tie','I need to see inside']]),
      head:'The cat is still barking.',
      copy:'We saved a model before and after a training step. Picture each prediction as a bag of word slips. Only the most common word gets printed on the outside.',
    };
    if (s.at === 1) {
      const byWord = s.rule === 'top', bySupport = s.rule === 'support';
      const plan = s.pick === 'tie' ? 'You asked to see inside. The labels alone couldn’t settle it.' : `You picked the model ${who(s.pick).toLowerCase()}. Its label alone couldn’t settle it.`;
      return { ...base,
        goal:'Both bags are open. Look for the slips that match the word on the page.',
        board: look(bags(run,0,true,s.rule))
          + (bySupport ? go('test','dog','Use my test on the dog')
            : '<p>How would you grade the guesses?</p>' + options('rule', [['top','Stamp the top word right or wrong'], ['support','Check how much room “purring” got']])) + sample(),
        head: byWord ? 'Both still fail your test.' : bySupport ? 'The wrong guess got better.' : 'The labels hid a change.',
        copy: byWord ? 'Your stamp leaves you with two identical marks. The word on the page is “purring”. Can you find a difference that matters to that word?'
          : bySupport ? '<p>You looked for “purring”. The second bag has many more of those slips. Drawing one would be less surprising. That means <b>lower loss</b>, even while “barking” still wins.</p><p>Would you keep that copy if it got worse on the dog?</p>'
            : `${plan} Both bags have more “barking” than “purring”. Which test can detect a change even when the winner stays the same?`,
      };
    }
    const forecast = !s.dog ? '' : s.dog === 'tie' ? 'The labels do tie.' : `You picked the model ${who(s.dog).toLowerCase()}.`;
    if (s.at === 2) return { ...base,
      goal:'Both models get the dog right. Use the same rule on the new word from the page.',
      board: look(bags(run,1,true)) + (s.dog ? go('sum','loss','Weigh the gain against the setback')
        : '<p>Which bag would make the true word less surprising?</p>' + options('dog',versions)),
      head:s.dog ? 'The right answer got weaker.' : 'The word to look for changed.',
      copy:s.dog ? `${forecast} “Barking” has more slips in the first bag. The correction helped with the cat, but took support away from the dog’s true word. Its loss rose.`
        : 'On this page “barking” is the right answer. Imagine drawing a slip without looking. Which bag would you reach into?',
    };
    const byLoss = after.average < before.average;
    return { ...base, done:!!s.keep,
      goal:'Each strip shows the loss on both sentences together. The stripes belong to the cat. The plain part belongs to the dog.',
      board: look(`<p>${summary(run)}</p><div class="loss-legend"><span>Cat</span><span>Dog</span></div>${receipts(run)}`)
        + (s.keep ? '<p>By correct answers · <b>Tie</b><br>By lower loss · <b>After training</b></p>' :
            '<p>Keep the model with the lower total surprise. Which earns the place?</p>' + options('keep',versions)),
      head:s.keep ? 'What you reward determines who wins.' : 'Did the gain outweigh the setback?',
      hint:'Fitness · a rule for choosing between models',
      copy:s.keep
        ? `<p>${s.keep === 'tie' ? 'You’d get a tie by counting correct words.' : s.keep === 'after' ? 'You kept the model with the shorter strip.' : 'You kept the first model. It did better on the dog, but lost more on the cat.'} The cat’s improvement was bigger. ${byLoss ? 'Average loss fell.' : 'Average loss rose.'}</p><p>The rule that turned each guess into a strip is a <b>loss function</b>. Your <b>fitness function</b> ranks the copies. Language models train with loss because it can reward a better guess long before the printed word changes.</p>`
        : 'Count only the right answers and the models tie. Now include the cost of each surprise. A short strip means a low cost.',
    };
  },
  tell(s) { const v = this.draw(s); return v.head + ' ' + v.copy.replace(/<[^>]+>/g,' '); },
};
