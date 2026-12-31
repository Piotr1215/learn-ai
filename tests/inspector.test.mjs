import test from 'node:test';
import assert from 'node:assert/strict';
import { ask, encode, pack, recipes, start, teach } from '../js/shared-model.js';
import { ModelHistory } from '../js/model-history.js';
import { fullRecipe } from '../js/model-path.js';
import { animalRecipe } from '../js/model-animals.js';
import { continuation, pct, resultLine, roundResult } from '../js/model-report.js';
import { inspector } from '../js/tlm.js';
import { choices, promptText, wordPicker } from '../js/word-picker.js';
import { codeSection, notebook } from '../js/notebook.js';
import { pythonStep } from '../js/model-python.js';
import { course } from '../js/course.js';

const lesson = slug=>course.find(l=>l.slug===slug);
function storage() {
  const values = new Map();
  return { getItem:k=>values.get(k), setItem:(k,v)=>values.set(k,v) };
}
const reply = (b,words)=>inspector(b,{tokens:words,text:promptText(b.model,words)}).split('class="asked"')[1].split('</section>')[0];

test('the picker searches visible names and keeps two identically spelled entries distinct',()=>{
  const {model}=teach(start(),recipes.drinks(['morning','gin & tonic']));
  const found=choices(model,'MoRNiNg');
  assert.equal(found.length,2);
  assert.deepEqual(found.map(x=>model.words[x.id]).sort(),['drink 1','morning']);
  const [drink]=choices(model,'TONIC');
  assert.equal(drink.label,'gin & tonic');
  const tokens=['in','the','morning','i','drink',model.words[drink.id]];
  const line=promptText(model,tokens);
  assert.equal(line,'In the morning (the word) I drink gin & tonic');
  assert.deepEqual(ask(model,tokens).tokens,tokens);
  assert.deepEqual(choices(model,'unavailable'),[]);
  const html=wordPicker(model,tokens,tokens,false);
  assert.match(html,/gin &#38; tonic/);
  assert.doesNotMatch(html,/drink [12]|name="question"/);
  assert.match(wordPicker(model,[],tokens,false),/type="submit" disabled/);
  assert.match(wordPicker(model,Array(10).fill('i'),tokens,false),/word-bank" hidden/);
});

test('a mug message shows the actual two or three words, including mistakes, without silently filling in the example',async()=>{
  const book=new ModelHistory(storage());
  for (const slug of ['neuron','layer']) {
    const round=await book.train(slug,slug,fullRecipe(slug,{model:book.model}));
    const report=inspector(book,{});
    assert.match(report,/as the first word/);
    const mark=roundResult(round).match(/<mark>(.*?)<\/mark>/)[1];
    assert.match(mark,/^(send a mug|no mug)$/);
    assert(report.split('class="model-answer"')[1].split('class="practice-list"')[0].includes(`<mark>${mark}</mark>`));
    for (const {words,from} of round.recipe.cards) {
      const prefix=words.slice(0,from), actual=continuation(book.model,prefix,words.length-from);
      assert.equal(actual,words.slice(from).join(' '));
      assert(reply(book,prefix).includes(`<mark>${actual}</mark>`));
    }
  }
  const {before,after,recipe}=book.last(), original=pack(after);
  const probe={text:'My mug is cracked snapped off handle.'};
  const line=resultLine(before,after,probe,recipe,true);
  const output=continuation(after,probe.text,3);
  assert.equal(output,'send a mug');
  // On the untrained model the same question must show its real mistake.
  const untrained=book.rounds[0].before;
  const mistaken=continuation(untrained,probe.text,3);
  assert.notEqual(mistaken,'send a mug');
  assert(resultLine(untrained,untrained,probe,recipe,true).includes(`<mark>${mistaken}</mark>`));
  assert(line.includes(`<mark>${output}</mark>`));
  assert.deepEqual(pack(after),original);
});

test('a saved 16-wide model can recall the mug reply while the chance still moves after training and reload',async()=>{
  const tab=storage(), history=new ModelHistory(tab);
  // Recreate the course as it stood before the wider models. The small
  // model saw only six messages. This exact mix makes the cat ask for a mug.
  history.initial=start(undefined,{width:16});
  for (const slug of ['neuron','layer']) {
    const recipe=fullRecipe(slug,{model:history.model});
    if (slug==='neuron') recipe.cards=recipe.cards.slice(0,6);
    await history.train(slug,slug,recipe);
  }
  await history.train('loss','Dog',animalRecipe('dog',history.model));
  const r=await history.train('loss','Cat',animalRecipe('loss',history.model));
  const current=new ModelHistory(tab), original=pack(current.model);
  const tokens=encode('The cat is broken.');
  assert.equal(promptText(current.model,tokens),'The cat is broken.');
  const line=reply(current,tokens);
  assert.match(line,/The cat is broken\. <mark>send a mug<\/mark>/);
  assert.match(line,/mug .*broken\./);
  assert.match(line,/wrote the same/);
  const old=ask(r.before,tokens), now=ask(r.after,tokens);
  assert.equal(old.word,now.word);
  assert.notEqual(old.share,now.share);
  assert(line.includes(`${pct(old.share)} before → ${pct(now.share)} after`));
  const other=reply(current,encode('The cat is'));
  assert.match(other,/next word/);
  assert.match(other,/<mark>barking<\/mark>/);
  assert.doesNotMatch(inspector(current,{end:0}).split('class="word-bank"')[1].split('</details>')[0],/>cat</);
  assert.match(inspector(current,{end:0}),/Earlier model/);
  assert.match(inspector(current,{}),/Latest model/);
  assert.deepEqual(pack(current.model),original);
});

test('a lesson notebook alone can contain the exact step, with no file button in the model report',async()=>{
  const current=new ModelHistory(storage());
  const warmup=await current.train('loss','Dog',animalRecipe('dog'));
  const round=await current.train('loss','Cat',animalRecipe('loss'));
  const loss=lesson('loss'), s=codeSection(loss,false);
  assert.doesNotMatch(inspector(current,{}),/download|data-python-step/i);
  assert.match(s,/<details class="file-notebook">[^]*data-cell="download"/);
  assert.doesNotMatch(s,/href="python\/loss\.py"/);
  const cells=notebook([loss],null,round).cells;
  assert.equal(cells.at(-1).source,pythonStep(round.before,round.recipe.probes[0],round.recipe.rate));
  assert.equal(notebook([lesson('layer')],null,round).cells.length,3);
  assert.equal(notebook([loss],null,warmup).cells.length,3);
  assert.equal(notebook([loss,lesson('layer')],null,round).cells.length,6);
});
