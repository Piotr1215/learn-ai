// A search filters the choices. Only a choice can add a piece to the prompt.
// Keep word IDs through editing and asking. Two entries may have the same spelling.
import { escape as e } from './html.js';
import { display } from './model-path.js';
import { LONGEST } from './shared-model.js';

const limit = LONGEST - 1;
const sign = { '.':'full stop', ',':'comma', '?':'question mark', '!':'exclamation mark', ':':'colon' };
const name = (model,w) => {
  const title=display(model,w);
  return title==='i' && w==='i' ? 'I' : title;
};
const spoken = (model,w) => Object.hasOwn(sign,w) ? sign[w] : name(model,w);
export function promptText(model,words) {
  return words.map((w,i) => {
    const value = name(model,w);
    const start = !i || /^[.!?]$/.test(words[i-1]);
    return (i && !/^[.,?!:;]$/.test(w) ? ' ' : '') +
      (start && !Object.hasOwn(model.labels,w) ? value[0].toUpperCase()+value.slice(1) : value);
  }).join('');
}
function pieces(model,words) {
  return words.map((w,i) => `<button type="button" data-remove="${i}" aria-label="Remove ${e(spoken(model,w))}, position ${i+1}">${e(i ? name(model,w) : promptText(model,[w]))} <span aria-hidden="true">×</span></button>`).join('') || '<span class="sub">Choose a word to start.</span>';
}
export function choices(model,query='') {
  const part = query.trim().toLowerCase();
  return model.words.map((word,id)=>({id,label:name(model,word),spoken:spoken(model,word)}))
    .filter(x=>x.label.toLowerCase().includes(part)||x.spoken.toLowerCase().includes(part))
    .sort((a,b)=>a.label.localeCompare(b.label,'en'));
}
const buttons = matches => matches.map(x=>`<button type="button" data-add="${x.id}" aria-label="${e(x.spoken)}">${e(x.label)}</button>`).join('');
const count = n => n > limit ? `Only the last ${limit} pieces fit.` :
  n === limit ? `${limit} of ${limit} pieces. Remove one to add another.` : `${n} of ${limit} pieces`;

export function wordPicker(model,words,example,multi) {
  const matches = choices(model);
  return `<form data-ask data-example="${example.map(w=>model.words.indexOf(w)).join(' ')}">
    <p>${multi ? 'Build a message and see how your model replies.' : 'Build a line and see which word your model adds.'}</p>
    <div class="line-tools"><span class="sub" data-piece-count>${count(words.length)}</span>
      <button type="button" data-reset-line>Use example</button><button type="button" data-clear-line${!words.length?' disabled':''}>Clear line</button></div>
    <div class="line-words" role="group" aria-label="Your line. Select a piece to remove it." aria-live="polite">${pieces(model,words)}</div>
    <details class="word-bank"${words.length>=limit?' hidden':''}>
      <summary>Add a word</summary>
      <label>Search the ${model.words.length} pieces your model knows<input type="search" data-word-search autocomplete="off" spellcheck="false"></label>
      <div class="word-options" role="group" aria-label="Add to your line">${buttons(matches)}</div>
      <p class="sub" role="status" data-matches></p>
    </details>
    <button class="primary" type="submit"${!words.length?' disabled':''}>Ask my model</button>
    </form>`;
}

export function connectPicker(form,model,initial,update) {
  const get = selector=>form.querySelector(selector);
  const search = get('[data-word-search]'), bank = get('.word-bank'), options = get('.word-options');
  const example = form.dataset.example.split(' ').map(i=>model.words[i]);
  let words = (initial ?? example).slice();
  function filter() {
    const matches=choices(model,search.value);
    options.innerHTML=buttons(matches);
    options.scrollTop=0;
    get('[data-matches]').textContent = !matches.length ? 'No match. Try another spelling.' :
      search.value ? (matches.length===1 ? 'One match. Press Enter to add it.' : `${matches.length} matches`) : '';
  }
  function change(next,focus) {
    words=next;
    get('.line-words').innerHTML=pieces(model,words);
    get('[data-piece-count]').textContent=count(words.length);
    get('[data-clear-line]').disabled=get('[type=submit]').disabled=!words.length;
    bank.hidden=words.length>=limit;
    if (bank.hidden || focus==='example') bank.open=false;
    else if (!words.length) bank.open=true;
    search.value='';
    filter();
    update(words,false);
    const target=bank.hidden ? get('[type=submit]') : focus==='example' ? get('summary') :
      focus==='touch' ? get('summary') : focus==='search' || !words.length ? search : get(`[data-remove="${Math.min(focus,words.length-1)}"]`);
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'nearest'});
  }
  function add(id, touch=false) {
    if (words.length<limit && model.words[id]!=null) change([...words,model.words[id]],touch?'touch':'search');
  }
  search.addEventListener('input',filter);
  bank.addEventListener('keydown',event=>{
    if (event.key==='Escape') {
      event.preventDefault();
      bank.open=false;
      get('summary').focus();
    } else if (event.target===search && !event.isComposing) {
      if(event.key==='ArrowDown') { event.preventDefault(); options.querySelector('button')?.focus(); }
      if(event.key==='Enter') {
        event.preventDefault();
        const matches=choices(model,search.value);
        const exact=matches.find(x=>x.label.toLowerCase()===search.value.trim().toLowerCase());
        if (exact || matches.length===1) add((exact??matches[0]).id);
        else options.querySelector('button')?.focus();
      }
    }
  });
  form.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-clear-line')) change([],event.pointerType==='touch'?'touch':'search');
    else if (button.hasAttribute('data-reset-line')) change(example,'example');
    else if (button.dataset.remove!=null) {
      const index=Number(button.dataset.remove);
      change(words.filter((_,i)=>i!==index),index);
    } else if (button.dataset.add!=null) add(button.dataset.add,event.pointerType==='touch');
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (!words.length) return;
    bank.open=false;
    update(words,true);
  });
}
