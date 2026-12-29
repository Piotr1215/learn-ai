// The start page: what this is, for whom, the story it uses, what you will be able to explain, and the way through it.
import { course, parts } from './course.js';

const story = [
  ['The apprentice reads a whole library', 'Pretraining on text from the internet'],
  ['While he reads, he guesses the next word and checks the page', 'Predicting the next token'],
  ['He finds out how wrong his guesses were', 'Loss'],
  ['He asks which habits were to blame, from the last one back to the first', 'Backpropagation'],
  ['He adjusts all his habits a little after a batch of guesses', 'Gradient descent'],
  ['He copies good replies of an experienced colleague', 'Fine-tuning'],
  ['The boss picks the better of two of his replies', 'RLHF'],
  ['He practises tasks with a known answer', 'Reinforcement learning'],
];
const answers = [
  ['What happens when I press Send?', 1], ['How does it learn from its mistakes?', 10], ['What does it know about a word?', 15], ['Why do I get another answer when I ask again?', 19],
  ['Why does it take so much money to build one?', 22], ['Why is it polite?', 24], ['Why can it sound sure and be wrong?', 25], ['Does it remember what I told it?', 29],
];
const words = ['Token', 'Loss', 'Gradient descent', 'Backpropagation', 'Embedding', 'Attention', 'Transformer', 'BERT', 'GPT', 'Pretraining', 'Fine-tuning', 'RLHF', 'Reasoning', 'LoRA', 'Context window', 'Prompt injection'];

export const home = ({ last, done, lost }) => {
  const at = course.find((x) => x.slug === last);
  const start = at ? `<a class="primary" href="#${at.slug}">Continue with lesson ${at.number}</a>` : `<a class="primary" href="#${course[0].slug}">Start with lesson 1</a>`;
  return `<p class="thanks">This course was hugely inspired by Andrej Karpathy. If you want to go further and build one in code, watch his <a href="https://www.youtube.com/playlist?list=PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ">Neural Networks: Zero to Hero</a>, or his <a href="https://www.youtube.com/watch?v=7xTGNNLPyMI">Deep Dive into LLMs</a> for the same ground in a long talk.</p>
    <div class="hero"><div><h1 tabindex="-1">How large language models work, step by step</h1>
      <p>This is an interactive course about large language models, LLMs for short. They are the technology behind ChatGPT, Claude and Gemini, and behind most of what people call AI today. You learn it by doing small pieces of the work yourself, and after each one you read what you have just done and how a real model does it.</p>
      <p>It is made for people who use AI and wonder what happens behind it. You don’t need to program, and you don’t need more maths than plus and times. When a number is below zero, the lesson says what the minus means. Longer calculations are folded away, and you can skip them.</p>
      ${start}<p class="sub">Each lesson takes about five to ten minutes. No account. Nothing you do here is sent anywhere.${lost ? ' Your place lasts until you reload or close this tab.' : ''}</p></div>
      <div class="scene"><img src="drawings/shop.svg" alt="" width="460" height="358"><img src="drawings/apprentice-1.svg" alt="" width="240" height="240"></div></div>

    <section class="groups"><h2>The parts of the course</h2><ol>${parts.map((part, p) => {
    const list = course.filter((x) => x.part === p);
    const ready = list.filter((x) => done.includes(x.slug)).length;
    return `<li><a href="#${list[0].slug}"><img src="drawings/apprentice-${p + 1}.svg" alt="" width="240" height="240"><span><span class="kicker">Part ${p + 1}</span><b>${part.title}</b><span>${part.brief}</span><span class="sub">Lessons ${list[0].number} to ${list.at(-1).number}${ready ? `, ${ready} done` : ''}</span></span></a></li>`;
  }).join('')}</ol></section>

    <section class="plain"><h2>The apprentice in the shop</h2>
      <p>A small shop takes on an apprentice who knows nothing, not even a language. You are going to train this apprentice, from an empty head to a colleague who answers customers. Chat models are commonly trained in the same order. So each time something new comes up, you first see it in the shop and then in the model.</p>
      <table class="story"><thead><tr><th scope="col">In the shop</th><th scope="col">In a language model</th></tr></thead><tbody>${story.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>
      <p>You don’t have to know the words on the right yet. Each of them gets its own lesson. And where the comparison is wrong, the lesson says so: an apprentice understands and wants something, a model calculates.</p></section>

    <section class="plain"><h2>What you will be able to explain</h2>
      <ul class="answers">${answers.map(([q, n]) => `<li>${q} <span class="sub">Lesson ${n}</span></li>`).join('')}</ul>
      <p>You will also know what people mean by these words: ${words.join(', ')}.</p></section>

    <section class="plain"><h2>How a lesson works</h2>
      <ol class="how"><li><b>A question.</b> It is always one that the lesson before has left open.</li><li><b>In the shop.</b> The idea in everyday words.</li><li><b>Try it.</b> A small task for you. You can’t break anything, and you can take back every step.</li><li><b>What happened.</b> The full explanation of what you have just done.</li><li><b>In a real model.</b> The real names and sizes, and who had the idea.</li><li><b>Check yourself.</b> One question, with an answer that explains.</li></ol>
      <p>The lessons build on each other, from easy to difficult, so it is best to take them in order. If you are looking for something particular, the map at the top takes you there, and the glossary explains every new word.</p></section>

    <section class="road"><h2>The way through the course</h2>
      ${parts.map((part, p) => `<section class="part"><img src="drawings/apprentice-${p + 1}.svg" alt="" width="240" height="240" loading="lazy"><div><h3>Part ${p + 1}. ${part.title}</h3><p>${part.about}</p>
        <ol start="${course.find((x) => x.part === p).number}">${course.filter((x) => x.part === p).map((x) => `<li${done.includes(x.slug) ? ' class="done"' : ''}><a href="#${x.slug}">${x.title}${done.includes(x.slug) ? ' <span class="sub">done</span>' : ''}</a></li>`).join('')}</ol></div></section>`).join('')}
      <p>${start}</p></section>

    <section class="plain"><h2>Where the numbers come from</h2>
      <p>Most of what you see was recorded from real models: Qwen3 0.6B, a small language model that anybody can download, BERT, and a tiny model that we trained ourselves for this course. The customers and their messages are invented. The recordings were made once, so no AI is running while you play.</p></section>`;
};
