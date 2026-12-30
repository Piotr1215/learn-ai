// Give the model the first word of its reply. A learner's predictions stay
// alongside the recording. They never become part of the recorded prompt.
import { escape } from '../html.js';
import { choice, go, look } from '../kit.js';

const path = ['A gift', 'Pass the page', 'A fact'];
const answer = (item, first = null) => item.replies.find(r => r.given === first);
const sentences = (s, n) => s.match(/[^.!?]+[.!?]/g).slice(0, n).join('');
const supplied = word => `<mark class="new">${escape(word)}</mark>`;
const message = item => `<p class="prompt-line">${escape(item.ask)}</p>`;
const paper = (who, text, tone = '') => `<div class="page-line ${tone}"><b>${who}</b><p>${text}</p></div>`;
const written = (item, word, count = 2) => {
  const { text } = answer(item, word);
  return supplied(word) + escape(sentences(text.slice(word.length), count));
};
const prediction = (key, value, label, action, send, placeholder) =>
  `<form class="prediction"><label class="field" for="f-${key}"><span class="label">${label}</span>
    <input type="text" id="f-${key}" data-act="${key}" value="${escape(value)}" placeholder="${placeholder}" maxlength="140" autocomplete="off" enterkeyhint="done"></label>
    <button class="primary" type="submit" data-act="${action}" data-value=""${value.trim() ? '' : ' disabled'}>${send}</button></form>`;

function gift(s, item) {
  const original = sentences(answer(item).text, 1);
  if (!s.opened) return {
    board: message(item) + paper('The original reply', escape(original))
      + paper('Same question. We start the reply for the model.', supplied('No') + '<span class="unwritten"> …</span>')
      + prediction('expect', s.expect, 'What do you think it will write after “No”?', 'reveal', 'Compare my prediction', 'Finish the sentence in your own words'),
    hint: 'Recorded with Qwen3 0.6B',
    head: 'Will it still recommend the teapot?',
    copy: '<p>We kept the question exactly the same. We put “No” in the reply itself, without telling the model what to say.</p><p>Write a few words you expect to see. Your guess stays here, next to the recording.</p>',
  };
  return {
    goal: 'Compare the reasons it gives. Only the first word of the reply came from us.',
    board: message(item) + look(paper('Your prediction after “No”', escape(s.expect), 'mine')
      + paper('When we supplied “No”', written(item, 'No'))
      + paper('When we supplied “Yes”', written(item, 'Yes')))
      + go('experiment', '', 'Test whether it needs a finished reply'),
    hint: 'Same question · same model',
    head: 'Now it has reasons on both sides.',
    copy: '<p>The teapot went from “thoughtful” to “decorative”. A printer with a finished page would have kept the rest of the sentence.</p><p>But perhaps the model prepared a whole new answer after it saw “No”. How could we tell?</p>',
  };
}

// A "copy" is the same model with its calculation cleared. With the same
// prompt and greedy decoding the first piece repeats. With the prefix, show
// actual successive pieces from the cache-free replay, including their spaces.
export function handovers(item, carry) {
  const original = answer(item);
  const pivot = original.pieces.findIndex(x => x.text.trim() === 'thoughtful');
  return [0, 1, 2].map(i => {
    const n = carry ? pivot + i : 0;
    return {
      prefix: original.pieces.slice(0, n).map(p => p.text).join(''),
      addition: original.pieces[n].text,
    };
  });
}
function relay(s, item) {
  const both = s.pass === 'both';
  const original = answer(item);
  const prefix = handovers(item, true)[0].prefix;
  const goal = 'After every piece, we clear the model’s work. Decide what to put on the page for the next copy.';
  const made = paper('The reply so far', escape(prefix) + '<span class="unwritten"> …</span>');
  if (!s.pass) return {
    goal, board: message(item) + made
      + `<p>What would you pass to each copy to recreate the original reply?</p><div class="row">${choice('pass', 'question', 'Just the question')}${choice('pass', 'both', 'The question and the reply so far')}</div>`,
    hint: 'A piece can be a word or part of a word',
    head: 'Could you finish it without a plan?',
    copy: '<p>Try to get back “A teapot is a thoughtful and practical gift for your brother.” Each fresh copy can add just one piece.</p><p>Every copy has the same training. Each takes the most likely next piece, so there’s no luck in this experiment.</p>',
  };
  const lines = handovers(item, both);
  const passage = `<div class="handover"><b>With the question, each copy gets</b><b>It adds</b>${lines.map(({ prefix, addition }) =>
    `<span>${prefix ? escape(prefix) : 'No reply yet'}</span><strong><mark>${escape(addition.trim())}</mark></strong>`).join('')}</div>`;
  const reply = both && original.same_without_memory
    ? paper('With a fresh calculation after each piece', escape(sentences(original.text, 1))) : made;
  return {
    goal, board: message(item) + look(passage + reply) +
      (both ? `<div class="row">${go('fact', '', 'Try it on a fact')}${choice('pass', 'question', 'What if I send just the question?')}</div>`
        : go('pass', 'both', 'Pass the growing reply along too')),
    hint: both ? 'Same sentence, word for word' : 'Every copy starts over',
    head: both ? 'The text was enough.' : 'All you get is “A” again.',
    copy: both
      ? '<p>Each copy reads the longer page. After “thoughtful” it adds “and”. With “and” on the page, it adds “practical”. This is <b>next-word prediction</b>.</p><p>We cleared the previous calculation each time. The copies could reproduce the reply without passing on a hidden draft.</p>'
      : '<p>Each copy sees the same empty answer. Each supplies its first piece, “A”. None can see how far the others got.</p><p>What if the words already written travel with the question?</p>',
  };
}

function fact(s, item, forks) {
  const normal = sentences(answer(item).text, 1);
  const no = answer(item, 'No').text;
  const beginning = sentences(no, 1);
  const start = supplied('No') + ', Paris is';
  const goal = 'Opinions can go either way. Paris really is the capital of France. What will the same first word do now?';
  if (!s.first) return {
    goal, board: message(item) + paper('The original reply', escape(normal))
      + paper('We supply “No”. The model adds “, Paris is”.', start + ' <span class="unwritten">…</span>')
      + `<p>Predict the next word</p><div class="row">${choice('first', 'the', 'the')}${choice('first', 'not', 'not')}</div>`,
    hint: 'A new question · Qwen3 0.6B',
    head: 'Which clue will win?',
    copy: '<p>The answer still has to follow “No”. This time, the question has a definite answer. Which word do you expect it to add?</p>',
  };
  if (!s.finished) return {
    goal: 'The model has started another sentence. Finish it as you think the model will.',
    board: message(item) + look(paper('You predicted “' + s.first + '”', start + ' <mark>not</mark>' + escape(beginning.split(' not')[1]))
      + paper('The same reply continues', 'The capital of France is <span class="unwritten">…</span>'))
      + prediction('city', s.city, 'What comes next?', 'finish', 'Uncover the ending', 'Write your guess'),
    hint: 'The first sentence',
    head: s.first === 'the' ? 'It went with “not”.' : 'You anticipated the “not”.',
    copy: '<p>We supplied only “No”. The model went on to deny a fact it got right a moment ago.</p><p>What can it say now and still make sense?</p>',
  };
  const trace = [forks[0], forks[1], forks[3]].map(({ after, next }, i) =>
    `<span>${escape(i < 2 ? after : '… ' + after.slice(after.indexOf('. ') + 2, -3))}</span><strong>${escape(next[0].text.trim())}</strong>`).join('');
  const city = no.split('**')[1];
  return {
    goal: 'Read the sentences together. Then read just the words leading up to each highlighted part.',
    board: message(item) + look(paper('The recorded answer', escape(no).replace(' not ', ' <mark>not</mark> ').replace('**' + escape(city) + '**', '<mark>' + escape(city) + '</mark>'), 'complete-reply')
      + paper('Your predictions', '“' + s.first + '” and “' + escape(s.city) + '”', 'mine')
      + `<div class="handover"><b>Words so far</b><b>Next word</b>${trace}</div>`),
    hint: 'Next-word prediction · Qwen3 0.6B',
    head: 'Each part fits. Together they contradict.',
    copy: '<p>“No, Paris is” made “not” likely. Later, “The capital of France is” made “Paris” a natural continuation, even with the earlier sentence still on the page.</p><p>The model can write reasons that fit a conclusion you supplied. Those reasons alone can’t tell you how it reached that conclusion.</p>',
    done: true,
  };
}

export const next = {
  needs: ['first-word'],
  puzzle: [
    { commit: ['expect'], reveals: [{ text: 'a teapot is not a good present', from: 'first-word' }] },
    { commit: ['pass'], reveals: [{ text: 'The text was enough.', invented: true }] },
    { commit: ['first'], reveals: [{ text: 'Paris is not the capital of France', from: 'first-word' }] },
    { commit: ['city'], reveals: [{ text: 'Paris, France', from: 'first-word' }] },
  ],
  start: () => ({ at: 0, expect: '', opened: false, pass: '', first: '', city: '', finished: false }),
  act(s, name, value) {
    if (s.at === 0 && !s.opened) {
      if (name === 'expect') return { ...s, expect: value };
      if (name === 'reveal' && s.expect.trim()) return { ...s, opened: true };
    } else if (s.at === 0 && name === 'experiment') return { ...s, at: 1 };
    else if (s.at === 1) {
      if (name === 'pass' && ['question','both'].includes(value)) return { ...s, pass: value };
      if (name === 'fact' && s.pass === 'both') return { ...s, at: 2 };
    } else if (s.at === 2 && !s.finished) {
      if (!s.first && name === 'first' && ['the', 'not'].includes(value)) return { ...s, first: value };
      if (s.first && name === 'city') return { ...s, city: value };
      if (s.first && s.city.trim() && name === 'finish') return { ...s, finished: true };
    }
    return s;
  },
  draw(s, data) {
    const { asks } = data['first-word'];
    const view = s.at === 2 ? fact(s, asks.find(a => a.key === 'paris'), data['first-word'].forks) : (s.at === 1 ? relay : gift)(s, asks.find(a => a.key === 'teapot'));
    return { path, at: s.at, actions: '', done: false, ...view };
  },
  tell(s, data) {
    const view = next.draw(s, data);
    return view.head + ' ' + view.copy.replace(/<[^>]*>/g, ' ').trim();
  },
};
