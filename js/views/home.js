import { drawing, shop } from '../art.js';
import { escape } from '../html.js';

const beside = ['training', 'sure', 'chances', 'memory'];
const row = (entry, words) => `<li><a href="#${entry.slug}">${drawing(entry.drawing)}<span>${escape(words ?? entry.question)}</span></a></li>`;

export default (entries, last, lost) => {
  const find = (slug) => entries.find((entry) => entry.slug === slug);
  const others = beside.map(find).filter(Boolean);
  const inside = entries.filter((entry) => entry.inside);
  const saved = last && find(last.slug);
  return `<div class="wide home" id="home">
    <div class="ask"><h1 tabindex="-1">How does a chat reply take shape?</h1><p class="lead">Try a customer message. You choose what comes next.</p>${lost ? '<p class="lost">That question isn’t here. Choose one below.</p>' : ''}</div>
    <div class="start">
      <a class="first slip note" href="#next">${shop()}
        <span class="copy"><span class="asked">What happens when I press Send?</span>
        <span class="draft">Your order is ready. <br class="wide-only">The shop <span class="whole">is<span class="caret" aria-hidden="true"></span></span></span>
        <span class="go">Finish the reply</span></span>
      </a>
      <div class="more">
        ${others.length ? `<ul class="ruled">${others.map((x) => row(x)).join('')}</ul>` : ''}
        ${inside.length ? `<details class="follow"><summary>Follow a word through the model</summary><ul class="ruled">${inside.map((x) => row(x)).join('')}</ul></details>` : ''}
        ${saved ? `<p class="continue">Continue where I left off: <a href="#${saved.slug}" data-keep="last">${escape(saved.question)}</a></p>` : ''}
      </div>
    </div>
    <footer><p>Everything here runs in your browser. The words and their chances were recorded once from Qwen3 0.6B, a small language model. The shop and its customers are invented.</p></footer>
  </div>`;
};
