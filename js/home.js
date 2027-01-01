// The start page with the curriculum, and the text behind “About”: what you will learn, how the course is built and where its numbers come from.
import { chapters as parts, extensions as experiments, numberOf } from './structure.js';
const course = parts.flatMap(({jobs},part) => jobs.map(([slug]) => ({slug,part,number:numberOf(slug)})));

const answers = [
  ['What happens when I press Send?', 'next'], ['How does it learn from its mistakes?', 'descent'], ['What does it know about a word?', 'rows'], ['Why do I get another answer when I ask again?', 'chances'],
  ['What does it cost to train a language model?', 'scale'], ['Why is it polite?', 'replies'], ['Why can it sound sure and be wrong?', 'sure'], ['Can I train a model for my own work?', 'lora'], ['How much of our chat fits in the context window?', 'memory'],
];
const words = ['Token', 'Loss', 'Gradient descent', 'Backpropagation', 'Embedding', 'Attention', 'Transformer', 'BERT', 'GPT', 'Pretraining', 'Fine-tuning', 'RLHF', 'Reasoning', 'LoRA', 'Context window', 'Prompt injection'];

// The route and the expanded curriculum use the same order and the
// same completion records. Optional experiments never advance the count.
const route = (done, active) => `<section class="course-route" aria-label="Course curriculum">
  <h2>${parts.length} stages · ${course.length} lessons</h2>
  <ol>${parts.map((part,p) => {
    const list=course.filter(l=>l.part===p), count=list.filter(l=>done.includes(l.slug)).length;
    return `<li><a href="#${list[0].slug}"${p===active?' aria-current="step"':''}>
      <span class="route-number" aria-hidden="true">${count===list.length?'✓':p+1}</span>
      <span><b>${part.title}</b><span class="route-length">Lessons ${list[0].number} to ${list.at(-1).number}${count?`, ${count} done`:''}</span>
      <span class="route-explain">${part.brief}</span></span></a></li>`;
  }).join('')}</ol>
</section>`;

export const home = ({ last, done, lost, rounds = 0, hasFile = false }) => {
  const saved = experiments.find(x=>x.slug===last)?.parent ?? last;
  const previous = course.find(x => x.slug === saved);
  const finished = course.every(lesson=>done.includes(lesson.slug));
  const at = previous && done.includes(previous.slug) ? course[previous.number] ?? previous : previous;
  const empty = at?.number > 1 && !rounds && !hasFile;
  const first = `<a class="primary" href="#${course[0].slug}">Start with lesson 1</a>`;
  const resume = at ? `<a class="${empty?'text-button':'primary'}" href="#${at.slug}">Continue with lesson ${at.number}</a>` : '';
  const note = finished ? 'You can revisit any lesson from the curriculum. The quiz keeps its own score.' :
    empty ? 'Your place was saved. This tab has no model yet. Start at lesson 1 to train one, or return to your place.' :
    'No account or coding needed. Your model and its training examples stay in this tab.';
  return `<div class="hero"><div><h1 tabindex="-1">An interactive course on how large language models work</h1>
      <p>Build a tiny language model from scratch. Start with a file of text, teach the model to predict the next word and watch its guesses change. By the end you’ll be able to follow a reply from the first word to the last.</p>
      ${finished ? `<p class="kicker">You’ve finished all ${course.length} lessons.</p><div class="row"><a class="primary" href="#whole-quiz">Open the final quiz</a><a href="#curriculum">Revisit a lesson</a></div>` :
        `<div class="row">${!at || empty ? first : ''}${resume}</div>`}
      <p class="sub">${note}${lost ? ' This browser could not save your place.' : ''}</p>
      <nav class="learn-more" aria-label="Course resources"><a href="#python">Python experiments</a><a href="#facts">Facts and sources</a>${finished?'':'<a href="#whole-quiz">Final quiz</a>'}</nav></div>
      ${route(done,at?.part ?? 0)}</div>

    <section class="why"><h2>Why I made this course</h2>
      <p>People and language models learn in very different ways. The basic ideas behind AI are easy to mix up. I notice it again and again when I talk with developers, non-technical colleagues and people at conferences. I made this course to help untangle them. When we know how these tools work, it’s easier to think critically about what they tell us.</p>
      <p>The course was hugely inspired by Andrej Karpathy’s videos: the series <a href="https://www.youtube.com/playlist?list=PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ">Neural Networks: Zero to Hero</a> and the talk <a href="https://www.youtube.com/watch?v=7xTGNNLPyMI">Deep Dive into LLMs</a>.</p></section>

    <section class="why"><h2>What runs in your browser</h2>
      <p>Your model trains here in this tab. The menu link <a href="#tlm">Your model</a> shows what it has learned so far. Where a lesson needs a larger model, you’ll see recordings from Qwen3 0.6B and others. You can try Python under each exercise.</p></section>`;
};

// The day in sources.md on which the sources were last checked. A test compares the two.
export const CHECKED = '29 December 2026';
const repo = 'https://github.com/Piotr1215/learn-ai';
// Everything else about the course, in the panel behind “About”.
export const about = () => `<div class="info"><section><h3>What you will learn</h3>
      <ul class="answers">${answers.map(([q, slug]) => `<li>${q} <a href="#${slug}">Lesson ${numberOf(slug)}</a></li>`).join('')}</ul>
      <p>You will also know what people mean by these words: ${words.join(', ')}.</p></section>
    <section><h3>A small model learns from you</h3>
      <p>In <a href="#library">lesson 1</a> you collect examples and train a model in your browser. <a href="#tlm">Look inside</a> to compare its guesses and its numbers before and after each training. Reloading keeps your model. A browser can also restore it when you reopen or duplicate a tab.</p>
      <p>Each tab keeps its own examples. Your browser caches the weights on this device so you can undo training. A visit can remove unused copies after seven days. To clear this tab’s training, open <a href="#tlm">Your model</a>. The course remembers your place and quiz separately.</p>
      <p>In <a href="#preference">lesson ${numberOf('preference')}</a> you choose the replies you like. A second model learns what you prefer and scores the replies.</p>
      <p>That second model is a separate calculation. Your own model practises the reply it liked best.</p></section>
    <section><h3>Python experiments</h3><p>Every lesson comes with a short Python experiment. Run and debug the short example in your browser or take it to Jupyter. The optional notebook includes your edits. <a href="#python">Browse the experiments</a>.</p></section>
    <section><h3>Course structure</h3>
      <p>The course has ${course.length} lessons in ${parts.length} stages. The optional experiments let you go further without adding to your lesson count. If you start in the middle, the glossary explains the words from earlier lessons.</p>
      <p>One small model stays with you through the course. When an exercise ends with examples it can practise, you can train it on them. Training changes its numbers. Testing leaves them alone. Some lessons also show recorded replies from larger models. You can open any lesson on its own.</p>
      <ol class="how"><li><b>Your goal</b> explains which problem you’ll solve.</li><li><b>What to do</b> shows how to try it. If you get stuck, open Help me understand for a hint.</li><li><b>What happened</b> explains the idea behind the exercise. When you train, compare the same line before and after.</li><li><b>In a real model</b> gives facts about large models, with the sources.</li></ol>
      <p>You can look up an idea in <a href="#facts">Facts and sources</a> and try a fresh example in the <a href="#whole-quiz">final quiz</a>.</p></section>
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
