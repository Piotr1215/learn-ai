// The start page with the curriculum, and the text behind “About”: what you will learn, how the course is built and where its numbers come from.
import { course, parts } from './course.js';

const answers = [
  ['What happens when I press Send?', 1], ['How does it learn from its mistakes?', 10], ['What does it know about a word?', 15], ['Why do I get another answer when I ask again?', 19],
  ['Why does it take so much money to build one?', 22], ['Why is it polite?', 24], ['Why can it sound sure and be wrong?', 25], ['Can I train a model for my own work?', 28], ['Does it remember what I told it?', 29],
];
const words = ['Token', 'Loss', 'Gradient descent', 'Backpropagation', 'Embedding', 'Attention', 'Transformer', 'BERT', 'GPT', 'Pretraining', 'Fine-tuning', 'RLHF', 'Reasoning', 'LoRA', 'Context window', 'Prompt injection'];

export const home = ({ last, done, lost }) => {
  const at = course.find((x) => x.slug === last);
  const start = at ? `<a class="primary" href="#${at.slug}">Continue with lesson ${at.number}</a>` : `<a class="primary" href="#${course[0].slug}">Start with lesson 1</a>`;
  return `<p class="thanks">This course was hugely inspired by Andrej Karpathy’s videos: the series <a href="https://www.youtube.com/playlist?list=PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ">Neural Networks: Zero to Hero</a> and the talk <a href="https://www.youtube.com/watch?v=7xTGNNLPyMI">Deep Dive into LLMs</a>.</p>
    <div class="hero"><div><h1 tabindex="-1">An interactive course on how large language models work</h1>
      <p>Large language models, LLMs for short, are the technology behind ChatGPT, Claude and Gemini. In each lesson you do a small piece of their work yourself, and then read how a real model does it.</p>
      <p>The course is for anyone who uses AI tools and wants to understand how they work.</p>
      <div class="row">${start}<button type="button" class="choice" data-go="about">About the course</button><a class="choice" href="#python">Python experiments</a></div>
      <p class="sub">Each lesson takes five to ten minutes. No account is needed, and your progress stays in your browser.${lost ? ' Your place lasts until you reload or close this tab.' : ''}</p></div>
      <div class="scene"><img src="drawings/shop.svg" alt="" width="460" height="358"><img src="drawings/apprentice-1.svg" alt="" width="240" height="240"></div></div>

    <section class="groups"><h2>Course curriculum</h2>
      <p>New to all of this? Start with lesson 1 and take the lessons in order. Looking for something particular? Start with the part you need, and look up words from earlier parts in the glossary. The full list of lessons is under Curriculum at the top.</p><ol>${parts.map((part, p) => {
    const list = course.filter((x) => x.part === p);
    const ready = list.filter((x) => done.includes(x.slug)).length;
    return `<li><a href="#${list[0].slug}"><img src="drawings/apprentice-${p + 1}.svg" alt="" width="240" height="240"><span><span class="kicker">Part ${p + 1}</span><b>${part.title}</b><span>${part.brief}</span><span class="sub">${list.length > 1 ? `Lessons ${list[0].number} to ${list.at(-1).number}` : `Lesson ${list[0].number}`}${ready ? `, ${ready} done` : ''}</span></span></a></li>`;
  }).join('')}</ol></section>`;
};

// Everything else about the course, in the panel behind “About”.
export const about = () => `<div class="info"><section><h3>What you will learn</h3>
      <ul class="answers">${answers.map(([q, n]) => `<li>${q} <a href="#${course[n - 1].slug}">Lesson ${n}</a></li>`).join('')}</ul>
      <p>You will also know what people mean by these words: ${words.join(', ')}.</p></section>
    <section><h3>A small model learns from you</h3>
      <p>In <a href="#preference-try">lesson 26</a> you choose how to reply about a broken mug. A tiny judge learns what you like. The apprentice practises for its marks. Watch what changes when a different customer asks for a refund.</p>
      <p>Both models run in your browser. The apprentice chooses from written replies. Your choices stay on this device.</p></section>
    <section><h3>Python experiments</h3><p>Every lesson comes with a short Python experiment. Change it, run it here in your browser or take it to Jupyter. <a href="#python">Browse the experiments</a>.</p></section>
    <section><h3>Course structure</h3>
      <p>The course has ${course.length} lessons in ${parts.length} parts. They build on each other, from easy to difficult. If you start in the middle, the glossary explains the words from earlier lessons.</p>
      <p>One example runs through all of them: an apprentice who starts in a small shop and learns to answer customers. You see each idea in the shop first, and then in a real model.</p>
      <p>Every lesson has the same steps:</p>
      <ol class="how"><li><b>A question.</b> It is always one that the lesson before has left open.</li><li><b>In the shop.</b> The idea in everyday words.</li><li><b>Simulated task.</b> Work through the job you just read about. You can undo any step and try another way.</li><li><b>What happened.</b> The full explanation of what you have just done.</li><li><b>In a real model.</b> The real names and sizes, and who had the idea.</li><li><b>Check yourself.</b> One question, with an answer that explains.</li></ol></section>
    <section><h3>What we recorded</h3>
      <p>We recorded the answers and numbers from larger models in advance. These include Qwen3 0.6B, its base model, BERT and a language model we trained on shop notes for this course. The customers and their messages are invented.</p></section></div>`;
