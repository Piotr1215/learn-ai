// Lessons 8 and 9. Labels are actual inputs to the training calculation.
import { training, unseen } from '../data.js';
import { dial, weights } from '../draw.js';
import { escape } from '../html.js';
import { choice, choices, go, look, more, quiet, slider, slip } from '../kit.js';
import { score, train } from '../math.js';

const names = ['Same person', 'Same topic', 'Same cause', 'Starting lean'];
const letters = pair => `<div class="pair">${[pair.a, pair.b].map(([who, text]) => slip(who, `<p>${escape(text)}</p>`)).join('')}</div>`;
const kind = same => same ? 'One repair' : 'Two repairs';
const pct = n => (n * 100).toFixed(1) + '%';
const cases = training.slice(0, 2);
const held = [unseen[6], unseen[3]];
const signals = names.slice(0, 3).map((text, i) => [i, text]);
const checkpoints = [0,1,3,6,12,24,40,60];
export function trainClue(labels, clue, steps) {
  const data = cases.map((pair, i) => ({
    ...pair, target: labels[i],
    clues: pair.clues.map((x, j) => j === clue ? x : 0),
  }));
  return train([0,0,0,0], data, 'target', 1, steps);
}

const path = ['Label repairs', 'Choose a clue', 'Train a neuron', 'Test new mail'];
const fitSummary = (labels, w) => cases.map((pair, i) =>
  `<div><span>${i ? 'Two messages from Maya' : 'Maya and Leo'} · ${kind(labels[i])}</span><b>${pct(score(w,pair.clues))}</b></div>`).join('');
const outcomes = (pair, w) => {
  const prob = score(w, pair.clues), match = (prob >= .5) === pair.onCall;
  return slip(pair.a[0] + ' and ' + pair.b[0], `<p>${escape(pair.a[1])}<br>${escape(pair.b[1])}</p><p class="${match ? 'yes' : 'no'}">${match ? '✓' : '✗'} ${kind(prob >= .5)} · ${pct(prob)} chance of one</p>${quiet(escape(pair.why))}`);
};

export const neuron = {
  start: () => ({ at: 0, labels: [], clue: null, frame: 0, running: false }),
  act(s, name, value) {
    if (name === 'file' && s.at === 0) {
      const labels = [...s.labels, value === 'same'];
      return { ...s, labels, at: labels.length === 2 ? 1 : 0 };
    }
    if (name === 'revise') return this.start();
    if (name === 'signal') return { ...s, at: 2, frame:0, clue: Number(value) };
    if (name === 'teach' || name === 'resume') return { ...s, running: true, frame: s.frame || 1 };
    if (name === 'pause') return { ...s, running:false };
    if (name === 'tick' || name === 'finish') {
      const frame = name === 'finish' ? checkpoints.length - 1 : Math.min(s.frame + 1, checkpoints.length - 1);
      return { ...s, frame, running:frame < checkpoints.length - 1 };
    }
    if (name === 'test' && s.frame === checkpoints.length - 1) return { ...s, at: 3 };
    return s;
  },
  draw({ at, labels, frame, running, clue }) {
    const job = { path, at };
    if (!at) return {
      ...job, hint: `Examples for training · ${labels.length+1} of 2`, head: 'Do these messages need the same fix?',
      board: look(letters(cases[labels.length])) + (labels.length ? quiet('You filed the first pair as “' + kind(labels[0]) + '”.') : ''),
      copy: '<p>The repair team groups messages when one fix will help both customers. Make that call. Your two decisions become the labels the model will learn from.</p>',
      actions: choices('file', [['same','One repair'],['different','Two repairs']]),
    };
    if (at === 1) return {
      ...job, hint: 'Inputs to one neuron', head: 'Which clue might work on other messages?',
      board: look(`<div class="clue-grid"><span>Your labels</span>${labels.map((x,i) => `<b>${i ? 'Maya twice' : 'Maya & Leo'}<br>${kind(x)}</b>`).join('')}${signals.map(([i,name]) => `<span>${name}</span>${cases.map(p => `<b>${p.clues[i]}</b>`).join('')}`).join('')}</div>` +
        quiet('The numbers are supplied for this exercise. 1 means a match, 0 means no match.')),
      copy: `<p>Both messages in the first pair mention expired codes. In the second, one code expired and one was already used.</p><p>Give the neuron just one clue. It will learn how much to count it.</p>`,
      actions: choices('signal', signals) + choice('revise','','Change my labels'),
    };
    const steps = checkpoints[frame];
    const w = trainClue(labels, clue, steps);
    const finished = frame === checkpoints.length - 1;
    const mixed = labels[0] !== labels[1];
    if (at === 2) return {
      ...job, pulse: running ? 600 : 0, hint: `Training step ${steps} of 60`,
      head: !steps ? 'It gives both pairs a 50% chance.' : finished ? 'The weights now hold a rule.' : 'The weights move with each comparison.',
      board: weights([{ values: w }],names,2) + look(`<p class="label">Chance of one repair</p><div class="vote-table">${fitSummary(labels, w)}</div>`),
      copy: !steps ? 'A weight is a number that sets how much a clue matters. Train on both labels. The program can change the weight for “' + names[clue] + '” and a starting number called the bias. The other weights stay at zero.' :
        `<p>${mixed ? w[clue] < 0 ? 'Your model learned to count a match against grouping the pair. Look at which label went with the higher clue.' : 'The higher the clue, the more the neuron leans towards one repair.' : 'Both labels call for the same answer. The neuron has no example of the other kind.'}</p>${quiet('Each step compares both guesses with your labels and adjusts the two numbers once.') }`,
      actions: !steps ? go('teach','','Train on my labels') : finished ? go('test','','Test on new mail') :
        (running ? choice('pause','','Pause') : choice('resume','','Resume')) + choice('finish','','Finish training'),
    };
    const matches = held.filter(p => (score(w,p.clues) >= .5) === p.onCall).length;
    const wrong = labels.some((value, i) => value !== cases[i].onCall);
    return {
      ...job, hint: 'Test on two new pairs', head: `${matches} of 2 match the repair team.`,
      board: look(held.map(p => outcomes(p,w)).join('')),
      copy: `<p>${wrong ? 'Your labels differ from the repair team’s. Compare the fixes for the expired and already used codes.' : clue === 0 ? 'On your examples, different people always shared a problem. Now Gia describes the same problem twice. The neuron learned a shortcut.' : clue === 1 ? 'Both refund messages share a topic, yet only one refund went to the wrong card. The topic alone was misleading.' : 'Gia describes the same fault twice. Eva describes two faults. The model never saw these messages. It reused the weight it learned for the cause.'}</p>${quiet('The repair team checks new mail here. These answers never went into training.')}`,
      actions: choices('signal', signals.filter(([i]) => i !== clue).map(([i,n])=>[i,'Try “'+n+'”'])) + choice('revise','','Change my labels'),
      done: true,
    };
  },
  tell(s) { const v = this.draw(s); return v.hint + '. ' + v.head; },
};

// The bill is binary cross-entropy, in nats. The tokens on the receipt
// express the same quantity in units of one correct guess at 95%.
const rounds = [training[4], training[7], training[2]];
const paid = (guess, label) => -Math.log(label ? guess : 1 - guess);
const unit = -Math.log(.95);
const charge = list => list.map((p, i) => paid(p,rounds[i].onCall));
const sum = list => list.reduce((n,x) => n+x, 0);
const format = value => value.toFixed(2);
const claim = p => p === .5 ? 'Even chance' : `${Math.round(100*Math.max(p,1-p))}% sure · ${kind(p > .5).toLowerCase()}`;
const marks = n => `<div class="cost-dots" aria-hidden="true">${Array.from({ length: 60 }, (_,i) => `<i class="${i < n ? 'spent' : ''}"></i>`).join('')}</div>`;
const receipt = list => {
  const costs = charge(list);
  return `<div class="loss-paper"><h3>Loss receipt</h3><div class="audit-line"><b>Your call</b><b>Team</b><b>Loss</b></div>${list.map((p,i) =>
    `<div class="audit-line"><span>${i+1}. ${claim(p)}</span><span>${kind(rounds[i].onCall)}</span><b>${format(costs[i])}</b><i style="width:${100*costs[i]/3}%"></i></div>`).join('')}<div class="bill-total">Total <b>${format(sum(costs))}</b></div></div>`;
};
const certainty = p => slider('sure', 'Chance of one repair', { min:5, max:95, step:5, value:Math.round(100*p), words:claim(p) });
const lossPath = ['Make predictions', 'Open the bill', 'Replay one mistake', 'Check the average'];
export const loss = {
  start: () => ({ at:0, bills:[], sure:.5, inspect:null, replay:.95, revised:false }),
  act(s, name, value, which) {
    if (name === 'set') return which === 'wrong' || s.at === 2 ? { ...s, replay:Number(value)/100 } : { ...s, sure:Number(value)/100 };
    if (name === 'send' && s.at === 0) {
      const bills = [...s.bills, s.sure];
      return { ...s, bills, at:bills.length === rounds.length ? 1 : 0, sure:.5 };
    }
    if (name === 'inspect') return { ...s, at:2, inspect:Number(value), replay:.95 };
    if (name === 'revise') return { ...s, at:3, sure:s.bills[s.inspect] };
    if (name === 'replace') return { ...s, revised:true };
    if (name === 'edit') return { ...s, revised:false };
    if (name === 'again') return { ...s, at:1, inspect:null, revised:false };
    return s;
  },
  draw({ at, bills, sure, inspect, replay, revised }) {
    const job = { path: lossPath, at };
    if (at === 0) {
      const pair = rounds[bills.length];
      return {
        ...job, hint: `Prediction ${bills.length+1} of 3`, head: 'One repair or two? How sure are you?',
        board: letters(pair) + look(dial(sure,'Your guess',{bare:true}) + certainty(sure)),
        copy: '<p>Act as the model. The same cause means one repair. Your goal is to spend less than guessing 50% each time. The team will open all three answers together.</p>' +
          `<div class="vote-table"><div><span>If it’s one repair</span><b>loss ${format(paid(sure,true))}</b></div><div><span>If it’s two</span><b>loss ${format(paid(sure,false))}</b></div></div>`,
        actions: go('send','', bills.length === 2 ? 'Commit and open the bill' : 'Save this prediction'),
      };
    }
    const costs = charge(bills), total = sum(costs);
    const worst = costs.indexOf(Math.max(...costs));
    if (at === 1) return {
      ...job, hint: 'Compare each prediction with the label',
      head: total > paid(.5,true)*3 ? 'Guessing 50% would have cost less.' : total < paid(.5,true)*3 ? 'You beat guessing 50%.' : 'You spent the same as guessing 50%.',
      board: look(receipt(bills) + quiet(`Three even guesses cost ${format(paid(.5,true)*3)}. Each line shows the loss for one pair. Totals use unrounded values.`)),
      copy: `<p>Your largest charge was pair ${worst+1}. ${escape(rounds[worst].why)}</p><p>Pick a pair to stress-test. Force the wrong answer at 95% confidence. How much damage can one error do?</p>`,
      actions: choices('inspect', rounds.map((r,i) => [i, ['Double charge','Two parcels','Shop update'][i]])),
    };
    const pair = rounds[inspect];
    const forced = pair.onCall ? 1 - replay : replay;
    const cost = paid(forced, pair.onCall);
    if (at === 2) {
      const n = Math.floor(cost/unit);
      return {
        ...job, hint: `Replay · pair ${inspect+1} · still wrong`,
        head: `One mistake costs more than ${n} confident hits.`,
        board: slip('The team’s label · ' + kind(pair.onCall), `<p>${escape(pair.why)}</p>`) +
          look(`<div class="cost-run"><b>${format(cost)} loss</b>${marks(n)}${quiet('Each orange square costs as much as one correct prediction at 95% confidence.')}</div>` +
            slider('wrong','Confidence in the wrong answer',{min:55,max:95,step:5,value:Math.round(100*replay),words:claim(forced)})),
        copy: `<p>Keep the answer wrong. Bring its cost below 1 by changing only the confidence.</p><p>At 95% a mistake costs ${format(-Math.log(.05))}. A correct guess at 95% costs just ${format(unit)}.</p>` + (cost < 1 ? '<p class="yes">Still one mistake. The loss is already smaller.</p>' : ''),
        actions: cost < 1 ? go('revise','','Revisit my prediction') : '',
      };
    }
    const changed = bills.map((x,i) => i === inspect ? sure : x);
    const now = sum(charge(changed));
    return {
      ...job, hint: `Average loss · pair ${inspect+1} under review`,
      head: !revised ? 'What would you change on your bill?' : now < total ? 'One edit brought the average down.' : 'That confidence cost you more.',
      board: revised ? look(receipt(changed) + `<p>Average loss per pair <b>${format(total/3)} → ${format(now/3)}</b></p>`) :
        letters(pair) + look(certainty(sure) + `<p>Original prediction · ${claim(bills[inspect])}</p><p>Cost of this pair · ${format(costs[inspect])} → <b>${format(paid(sure,pair.onCall))}</b></p>`),
      copy: revised ? '<p>Only one prediction changed. Even a small shift in confidence changes the average loss. Training can use that signal before a wrong prediction becomes right.</p>' +
        more('How the loss is calculated',`<p>Here the model gave the correct answer ${pct(pair.onCall ? sure : 1-sure)}. The loss is the negative natural logarithm of that probability, or ${format(paid(sure,pair.onCall))}.</p>`) :
        `<p>The label was “${kind(pair.onCall)}”. Change your original confidence to see how it affects all three predictions together.</p>${quiet('You can explore the bill after the fact. During training the program changes weights to reduce this cost.')}`,
      actions: revised ? choice('edit','','Edit again') + choice('again','','Try another pair') : sure !== bills[inspect] ? go('replace','','Recalculate the average') : '',
      done: revised,
    };
  },
  tell(s) { const v = this.draw(s); return v.hint + '. ' + v.head + (s.bills.length === 3 ? ' Original loss ' + format(sum(charge(s.bills))/3) : ' ' + claim(s.sure)); },
};
