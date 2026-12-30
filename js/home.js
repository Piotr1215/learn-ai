// The start page with the curriculum, and the text behind “About”: what you will learn, how the course is built and where its numbers come from.
import { course, parts } from './course.js';
import { numberOf } from './structure.js';

const answers = [
  ['What happens when I press Send?', 'next'], ['How does it learn from its mistakes?', 'descent'], ['What does it know about a word?', 'rows'], ['Why do I get another answer when I ask again?', 'chances'],
  ['What does it cost to train a language model?', 'scale'], ['Why is it polite?', 'replies'], ['Why can it sound sure and be wrong?', 'sure'], ['Can I train a model for my own work?', 'lora'], ['How much of our chat fits in the context window?', 'memory'],
];
const words = ['Token', 'Loss', 'Gradient descent', 'Backpropagation', 'Embedding', 'Attention', 'Transformer', 'BERT', 'GPT', 'Pretraining', 'Fine-tuning', 'RLHF', 'Reasoning', 'LoRA', 'Context window', 'Prompt injection'];

export const home = ({ last, done, lost }) => {
  const at = course.find((x) => x.slug === last);
  const start = at ? `<a class="primary" href="#${at.slug}">Continue with lesson ${at.number}</a>` : `<a class="primary" href="#${course[0].slug}">Start with lesson 1</a>`;
  return `<p class="thanks">This course was hugely inspired by Andrej Karpathy’s videos: the series <a href="https://www.youtube.com/playlist?list=PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ">Neural Networks: Zero to Hero</a> and the talk <a href="https://www.youtube.com/watch?v=7xTGNNLPyMI">Deep Dive into LLMs</a>.</p>
    <div class="hero"><div><h1 tabindex="-1">An interactive course on how large language models work</h1>
      <p>You run a gift shop. Pip is your new assistant. A customer’s mug arrives broken and Pip can barely finish the first line of a reply. What will it take before you can trust him with the inbox?</p>
      <p>Teach Pip one job at a time and see how the language models behind ChatGPT, Claude and Gemini work.</p>
      <div class="row">${start}<button type="button" class="choice" data-go="about">About the course</button><a class="choice" href="#python">Python experiments</a></div>
      <p class="sub">Each lesson takes five to ten minutes. No account is needed, and your progress stays in your browser.${lost ? ' Your place lasts until you reload or close this tab.' : ''}</p></div>
      <div class="scene"><img src="drawings/shop.svg" alt="" width="460" height="358"><img src="drawings/apprentice-1.svg" alt="" width="240" height="240"></div></div>

    <section class="groups"><h2>Course curriculum</h2>
      <p>Each part gives Pip a new responsibility. Start at the counter or open Curriculum to find a particular job and the idea behind it.</p><ol>${parts.map((part, p) => {
    const list = course.filter((x) => x.part === p);
    const ready = list.filter((x) => done.includes(x.slug)).length;
    return `<li><a href="#${list[0].slug}"><img src="drawings/apprentice-${p + 1}.svg" alt="" width="240" height="240"><span><span class="kicker">Part ${p + 1}</span><b>${part.title}</b><span>${part.brief}</span><span class="sub">${list.length > 1 ? `Lessons ${list[0].number} to ${list.at(-1).number}` : `Lesson ${list[0].number}`}${ready ? `, ${ready} done` : ''}</span></span></a></li>`;
  }).join('')}</ol></section>`;
};

// Everything else about the course, in the panel behind “About”.
export const about = () => `<div class="info"><section><h3>What you will learn</h3>
      <ul class="answers">${answers.map(([q, slug]) => `<li>${q} <a href="#${slug}">Lesson ${numberOf(slug)}</a></li>`).join('')}</ul>
      <p>You will also know what people mean by these words: ${words.join(', ')}.</p></section>
    <section><h3>A small model learns from you</h3>
      <p>In <a href="#preference-try">lesson ${numberOf('preference')}</a> you choose how to reply about a broken mug. A tiny judge learns what you like. Pip practises using those scores. Watch what changes when a different customer asks for a refund.</p>
      <p>Both models run in your browser. Pip chooses from written replies. Your choices stay on this device.</p></section>
    <section><h3>Python experiments</h3><p>Every lesson comes with a short Python experiment. Run and debug the short example in your browser or take it to Jupyter. Each lesson also links to a full Python program to run from a local copy of the course. <a href="#python">Browse the experiments</a>.</p></section>
    <section><h3>Course structure</h3>
      <p>The course has ${course.length} lessons in ${parts.length} parts. Pip earns a new responsibility in each part. If you start in the middle, the glossary explains the words from earlier lessons.</p>
      <p>Pip is the same character throughout. Each experiment isolates a skill. Some train a small model in your browser. Others let you compare recorded runs of a larger model. You can revisit a lesson without retraining everything before it.</p>
      <p>Every lesson has the same steps:</p>
      <ol class="how"><li><b>A question.</b> It is always one that the lesson before has left open.</li><li><b>In the shop.</b> The idea in everyday words.</li><li><b>New words.</b> Learn the terms you’ll meet in the exercise.</li><li><b>Try it.</b> Work through the job you just read about. You can undo any step and try another way.</li><li><b>What happened.</b> The full explanation of what you have just done.</li><li><b>In a real model.</b> The real names and sizes, and who had the idea.</li><li><b>Check yourself.</b> One question, with an answer that explains.</li></ol></section>
    <section><h3>What we recorded</h3>
      <p>We recorded the answers and numbers from larger models in advance. These include Qwen3 0.6B, its base model, BERT and a language model we trained on shop notes for this course. The customers and their messages are invented.</p></section></div>`;
