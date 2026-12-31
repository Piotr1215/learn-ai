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
  return `<div class="hero"><div><h1 tabindex="-1">An interactive course on how large language models work</h1>
      <p>People and language models learn in very different ways. When a chat starts typing, has it worked out the whole reply? Test your guess on answers we recorded from <b>Qwen3 0.6B</b>, a small language model.</p>
      <p>Then run a tiny AI lab in your browser. In the lessons you choose what a model reads and find out why it gets something wrong. You can also <a href="#tlm">train a tiny language model</a> and open it to see how it finds the next word.</p>
      <div class="row">${start}<button type="button" class="choice" data-go="about">About the course</button><a class="choice" href="#python">Python experiments</a></div>
      <p class="sub">Each lesson takes five to ten minutes. No account is needed, and your progress stays in your browser.${lost ? ' Your place lasts until you reload or close this tab.' : ''}</p></div>
      <figure class="two-pages">
        <figcaption>Where does the ending come from?</figcaption>
        <div><h2>During training</h2><p>The cat is <mark>purring</mark>.</p><p>The answer is on the page. Hide it, guess and check. How does a mistake change tomorrow’s guess?</p></div>
        <div><h2>In a chat</h2><p>The cat is <mark>sleeping</mark> <span>…</span></p><p>You only typed “The cat is”. How much of the rest has the model worked out when the first word appears?</p></div>
      </figure></div>

    <section class="why"><h2>Why I made this course</h2>
      <p>The basic ideas behind AI are easy to mix up. I notice it again and again when I talk with developers, non-technical colleagues and people at conferences. I made this course to help untangle them. When we know how these tools work, it’s easier to think critically about what they tell us.</p>
      <p>The course was hugely inspired by Andrej Karpathy’s videos: the series <a href="https://www.youtube.com/playlist?list=PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ">Neural Networks: Zero to Hero</a> and the talk <a href="https://www.youtube.com/watch?v=7xTGNNLPyMI">Deep Dive into LLMs</a>.</p></section>

    <section class="groups"><h2>Course curriculum</h2>
      <p>Start at the beginning or open Curriculum to go straight to a concept. The glossary explains terms from earlier lessons.</p><ol>${parts.map((part, p) => {
    const list = course.filter((x) => x.part === p);
    const ready = list.filter((x) => done.includes(x.slug)).length;
    return `<li><a href="#${list[0].slug}"><span><span class="kicker">Part ${p + 1}</span><b>${part.title}</b><span>${part.brief}</span><span class="sub">${list.length > 1 ? `Lessons ${list[0].number} to ${list.at(-1).number}` : `Lesson ${list[0].number}`}${ready ? `, ${ready} done` : ''}</span></span></a></li>`;
  }).join('')}</ol></section>`;
};

// The day in sources.md on which the sources were last checked. A test compares the two.
export const CHECKED = '29 December 2026';
const repo = 'https://github.com/Piotr1215/learn-ai';
// Everything else about the course, in the panel behind “About”.
export const about = () => `<div class="info"><section><h3>What you will learn</h3>
      <ul class="answers">${answers.map(([q, slug]) => `<li>${q} <a href="#${slug}">Lesson ${numberOf(slug)}</a></li>`).join('')}</ul>
      <p>You will also know what people mean by these words: ${words.join(', ')}.</p></section>
    <section><h3>A small model learns from you</h3>
      <p>In <a href="#preference-try">lesson ${numberOf('preference')}</a> you teach a tiny judge your taste in cakes. See if you can win its contest with something that nobody can eat.</p>
      <p>The judge and the practice run work in your browser. Your choices stay on this device.</p></section>
    <section><h3>Python experiments</h3><p>Every lesson comes with a short Python experiment. Run and debug the short example in your browser or take it to Jupyter. Each lesson also links to a full Python program to run from a local copy of the course. <a href="#python">Browse the experiments</a>.</p></section>
    <section><h3>Course structure</h3>
      <p>The course has ${course.length} lessons in ${parts.length} parts. If you start in the middle, the glossary explains the words from earlier lessons.</p>
      <p>Each lesson uses a different example. Some let you train a small model in the browser. Others let you test an idea against recorded replies. You can try any lesson on its own.</p>
      <ol class="how"><li><b>A puzzle.</b> Start with an everyday example and work out what you expect.</li><li><b>Concepts you will learn.</b> See what the exercise will help you explain.</li><li><b>Try it.</b> Test your prediction. Undo any step to try another way.</li><li><b>What happened.</b> The full explanation of what you have just done.</li><li><b>In a real model.</b> The real names and sizes, and who had the idea.</li><li><b>Check yourself.</b> One question, with an answer that explains.</li></ol></section>
    <section><h3>What we recorded</h3>
      <p>We recorded the answers and numbers from larger models in advance. These include Qwen3 0.6B, its base model, BERT and a language model we trained on shop notes for this course. The customers and their messages are invented.</p></section>
    <section><h3>AI tools disclaimer</h3>
      <p>GPT 6.3 Astra and Claude Opus 5.6 created these pages together: the texts, the drawings, the exercises and the code. I have chosen the content, I guide the work and I review each lesson.</p>
      <h4>How a lesson is made</h4>
      <p>A <a href="${repo}/blob/main/course.md">written plan</a> says what each lesson should explain and in which order. The models draft the lesson, try it in a browser and comment on each other’s work. My feedback decides what gets rebuilt.</p>
      <h4>How the content is checked</h4>
      <ul><li><b>Recordings.</b> Answers and measurements from real models come from scripts that you can read and run again. We don’t edit them by hand.</li>
        <li><b>Sources.</b> Every lesson lists its sources. The <a href="${repo}/blob/main/sources.md">full list</a> also describes how the recordings were made.</li>
        <li><b>Automatic tests.</b> They compare many of the numbers and quotes in the lessons with the recordings, and play every lesson to its end in a browser.</li></ul>
      <h4>How up to date it is</h4>
      <p>The sources were last checked on ${CHECKED}. AI changes quickly, so newer findings may be missing. Tests can’t tell whether an explanation is right, and both the models and I can miss a mistake. If you find one, please <a href="${repo}/issues">report it on GitHub</a>.</p></section></div>`;
