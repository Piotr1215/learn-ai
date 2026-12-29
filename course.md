# The course

The source for every lesson. A change to the story goes in here first, then into the page.

## What it is

An interactive course about large language models, for people who use AI, often only as a chat, and want to understand how it works. There are no prerequisites: no programming, no mathematics beyond adding and multiplying, and no account. The visitor does small pieces of the real work by hand, and each lesson then explains in full what they just did and how a real model does the same.

Working name: Learn AI. Heading of the start page: An interactive course on how large language models work. The subject is LLMs as a whole; a chat is only the use that most people know.

The course was inspired by Andrej Karpathy’s videos, and the first line of the start page says so and links the series Neural Networks: Zero to Hero and the talk Deep Dive into LLMs. His series teaches people who program. This course goes over similar ground for people who don't.

## The analogy

The visitor runs a small shop that sells mugs, teapots and other gifts, at the counter and by post, and has just hired an apprentice. Lesson 1 says so before anything happens in the shop. The visitor trains the apprentice, from an empty head to a colleague who answers customers.

| In the shop | In a language model |
| --- | --- |
| The apprentice reads a whole library | Pretraining on text from the internet |
| Guesses the next word of each sentence and checks the page | Predicting the next token |
| Finds out how wrong each guess was | Loss |
| Asks which habits were to blame, from the last one back to the first | Backpropagation |
| Adjusts all habits a little after a batch of guesses | A training step, gradient descent |
| Has read everything, but never spoken to a customer | A base model |
| Studies good replies written by an experienced colleague | Supervised fine-tuning |
| The owner, who is the visitor, picks the better of two replies | RLHF |
| Practises tasks with an answer that can be checked | Reinforcement learning |
| A note on the desk, compared with something learned long ago | Context, compared with weights |

The people in the shop are people: the apprentice is he, and the owner of the shop is you, so nobody else decides there. The model is it. So a pronoun always tells the reader whether we are in the shop or in the model.

Where the analogy ends, the lesson says so. An apprentice understands, wants something and remembers yesterday. A model calculates.

The visitor is the person building the shop assistant. Each lesson gives them a job someone building or using a model would do. They take work through several stages, make decisions that affect later stages and see or test the result. A timeline shows the current stage. They can go back, change a decision and compare the outcome. A simulation may simplify a job, but it must say which part is calculated here, which is a recording and which is an illustration. Never make clicking through an explanation the job.

## What the visitor does

| Lesson | The job and how to tell whether it worked |
| --- | --- |
| 1 | Finish an order notice one piece at a time. Follow the changing choices, then take another branch and compare the two finished notes. |
| 2 | Test a model before and after damaging copies of its weights. Work out what is lost first, then restore the original and check the same prompt. |
| 3 | Take the shop through the timeline. Put each machine to work on a concrete order, inspect the result and carry its limitation to the next year. Keep the line of years and the working examples. |
| 4 | Build the assistant in order. Send the same customer letter through successive versions and try the finished assistant on a different request. |
| 5 | Sort the incoming pages, inspect the library that survived and see which customer questions it can support. Repair a bad choice and check again. |
| 6 | Make a tokenizer with the shop's joins. Fit a note into a fixed allowance of pieces, then compare how those joins serve a different word or a note of your own. |
| 7 | Train a tiny counter on a note, use it to complete a different note and mend an odd result by changing what it read. |
| 8 | Set a filing rule from the messages. Choose the clues, tune the starting lean and run new messages through the resulting sorter. |
| 9 | Give chances on real filing decisions and pay for mistakes. Revisit the costliest guess and see how a new confidence changes the bill. |
| 10 | Keep the walk in fog. Use the slope to reach the valley, then put the same method to work on the filing task and check the change. |
| 11 | Choose a step size, run a fixed training budget and inspect the path. Try the setting that worked from another start or compare it with a run that fails. |
| 12 | Try the shop's discount policy with a single neuron, find a counterexample and assemble two helpers. Check the resulting discounts against every customer. |
| 13 | Trace a wrong guess through the network, test the effect of changes, allocate a limited correction and run another forward pass to see its effect on the error. |
| 14 | Interview the apprentices, decide what evidence to collect, use unseen cases to check the hiring decision and inspect a mistake. |
| 15 | Use the model's real neighbours to build a shop search, test a term you haven't used yet and catch a misleading match. |
| 16 | Trace two occurrences of the same word. Inspect the available pieces and see the effect of their actual shares compared with a uniform mix. |
| 17 | Assemble complementary views for the same position. Compare a single head with simultaneous heads on the same recorded sentence. |
| 18 | Probe successive layers with a readout. Find an early guess that changes and test where a reliable answer appears for this note. |
| 19 | Repeat the same request, hold the draws fixed as the temperature changes and test a setting for reliable wording against one for variety. |
| 20 | Restore a missing word using the surrounding clues. Change the ending, then try the same evidence on a model which must continue the prefix. |
| 21 | Inspect snapshots from training on shop notes. Pick a checkpoint, measure it on fresh notes and compare another checkpoint before deciding which to keep. |
| 22 | Plan a training run. Allocate graphics cards to hit the deadline, inspect the estimate and revise the plan for a changed deadline under the same assumptions. |
| 23 | Try a question on a base model, build examples for routing mail, repair an inconsistent label and check what the model writes for a new message. |
| 24 | Curate replies for supervised fine-tuning, inspect the training material that will be used, then evaluate what a separate, recorded assistant does with a fresh letter. |
| 25 | Audit an invented answer, choose evidence, run the request again and check whether the claim is supported before replying. |
| 26 | Give human preferences on drafts, watch a judge learn from those choices, inspect how the apprentice responds to the judge and correct a preference that backfires. |
| 27 | Lay out the calculation for a bill, inspect the intermediate slips and check the total with the till. Alter a slip and see which attempts still pass. |
| 28 | Decide which shop mail goes first. Reserve a test inbox and label a separate teaching set. Train a rank-one add-on on frozen Qwen outputs, revisit mistakes, then use the add-on on incoming messages and take it out. |
| 29 | Prepare the assistant's context for Maya. Keep the key facts available as the conversation grows, then meet a different customer's request with the same allowance. |
| 30 | Try a language task and an exact count, compare the model with a program and use the reliable tool to check a new example of your own. |
| 31 | Keep the tool desk. Carry a request from customer to assistant to tool and back, checking the result and getting approval for consequential actions. |
| 32 | Test a simulated mail assistant, see the effect of an embedded instruction and change the permissions. Replay the same message and check what still works. |
| 33 | Keep the final exam. Explain decisions to a colleague, check a sale email against the brief, repair it and practise missed situations on a new draft. |

## Rules for every lesson

1. Easy before hard. A lesson uses only words that an earlier lesson explained. A new word is explained in the sentence where it first appears.
2. Each lesson answers a question that the one before left open.
3. One screen, one task, one way forward. The curriculum is there for people who want to jump, and it never competes with the Next button.
4. The explanation is on the page, not behind a button. Optional arithmetic and Python examples fold away. The whole course works without opening either.
5. Every lesson has the same parts, in the same order:
   - Where we are: what we know, and what is still missing.
   - The idea, in the shop.
   - Try it: one complete job with a clear goal, successive decisions and an outcome you can check.
   - What happened: the full explanation. It opens with one or two sentences that say the whole lesson (`short`). Then come stops with a plain heading. In each stop the sentence that matters is marked, or a small picture carries it: steps with arrows, two cards side by side, a table, bars, large numbers or a drawing. A stop has one or two short paragraphs, never a wall of text.
   - In a real model: a card of its own colour, with the real name, real sizes, who had the idea and when, and at its end the sources and a place in a talk where it is explained.
   - Check yourself: one question with an answer that explains. A right answer begins with “Yes”, and the page puts “Not quite.” before a wrong one.
   - New words, collected in a glossary that can be opened from anywhere.
6. Numbers are recorded from real models or worked out on the page. An invented example is called invented.
7. In Try it the visitor changes something that matters to the task. The result should show what that change did before the explanation starts. A learner can try another idea, and see what stays the same. A change of question or example needs a reason.
8. Each lesson has an optional, editable Python cell with syntax highlighting. Debug replays the run one statement at a time, showing which values changed and what has been printed so far. Its first run works as printed, and a suggested edit changes the result. Name any simplification. Run it locally, with no account, remote service or install. The examples have their own index and can be taken to Jupyter.
9. Each lesson can also be shown to a room. The address of a lesson with `-stage` at the end shows only its question and its activity, large, and starts fresh each time.

## Part 1. The big picture

What the visitor can explain afterwards: a chat reply is made one small piece at a time by a program that learned from text.

1. Guess the next word. Finish the shop's note three times and compare with a real model. An LLM does one thing: it reads the text so far and gives every possible next piece a chance.
2. What a model is. Two things on a disk: a large file of numbers and a small program that uses them. Nobody typed the numbers in. Where do they come from? The visitor deletes numbers until Paris is gone and the English is still there.
3. A short history. A line of years to walk along. Every stop shows an idea, what it could do and the weakness that the next one repaired: written rules, counting words, a single artificial neuron, backpropagation, spam filters, places for words, attention, the transformer, BERT and GPT, ChatGPT, models that practise.
4. How an apprentice is trained. The whole route on one picture: collect text, cut it up, read and guess, learn from good replies, learn from choices, practise. This picture is the map of the course.

## Part 2. Training text and tokens

Afterwards: what a model reads, and why it does not see letters.

5. Collecting the library. Raw web pages come in, and the visitor keeps or drops them: menus, copies, spam, private data. What stays decides what a model can know.
6. Cutting text into pieces. Build a token list by hand: join the pair that occurs most, then again. Then look at the real list and at the word strawberry.
7. Learning by counting. Count which word follows which in a few shop notes, then write a new note from the table. It works a little. It forgets everything except the last word, and a table for longer memories would never fit anywhere. We need something that generalises.

## Part 3. How a machine learns

Afterwards: loss, gradient descent and backpropagation in the visitor's own words.

8. An artificial neuron. Clues, weights and a sum. Turn the weights until the messages are sorted.
9. Loss, a number for how wrong. The loss function is the rule used to calculate it. A glossary note distinguishes a fitness function used to compare candidate solutions.
10. Gradient descent. A hill in the fog: feel the slope, take a step down, repeat. First with one weight and a curve, then with several.
11. The size of a step. Too small never arrives, too large jumps over the valley.
12. Why one neuron is not enough. A rule that no single neuron can learn, and the second layer that solves it.
13. Backpropagation. The answer was wrong, and there are two layers. Which weight was to blame, and by how much? Walk back from the loss, one connection at a time, and hand out the shares. The visitor pushes both weights, walks back once, and then shares out a fixed amount of turning: only the split of the walk back gets the guess to 4.5.
14. Learning or memorising. Messages it has never seen, held back for a test.

## Part 4. How the transformer works

Afterwards: what happens between the text and the guess.

15. A place for every word. Embeddings, and how neighbours in text become neighbours on the map.
16. Attention. First take the plain average of the words so far, then give each a weight, then see how a model finds the weights itself. Order matters, so each piece also carries its position.
17. Many looks at once. Heads, and what each may look for.
18. Layers. Attention mixes, the feed-forward step works on each piece alone, the list is kept and added to. Twenty-eight times.
19. From scores to a choice. Ask again with the same note and temperature. See how a different draw can give another word. Change temperature and see what happens to the same draws.
20. BERT and GPT. The same parts, two exercises: a hidden word with both sides visible, or the next word with only the left side. Why the second one became the chat.

## Part 5. How to train a language model

Afterwards: how the numbers in the file came about, and what pretraining, fine-tuning, RLHF, reinforcement learning and LoRA can each do that the others cannot. Somebody who asks how to train a model finds everything in this part.

21. Reading the library. Every position in the text has an answer on the page. Choose where to stop a recorded training run by watching what the shop model writes and measuring its loss on new notes. More practice on familiar notes can make it worse on new ones.
22. The bill. Weights, pieces of text, graphics cards, time and money. One slider shares a fixed job out over more cards, until it is done in time: the wait shrinks and the bill stays. The even split is an illustration, and the box says so.
23. The base model. Ask a question and see what the base model actually writes next. To get useful work out of a model that continues documents, show it a pattern. Two of three examples name a department and one names a problem, and a double charge lands in the wrong department. The visitor repairs the examples, and the same model writes a department that no example names. All eight combinations are recorded.
24. Learning from good replies. A conversation is also just text, with marks for who speaks. Each example keeps the customer’s letter and one good reply. The visitor sees the saved example beside the next customer and compares the recorded replies of the base and chat models. Supervised fine-tuning.
25. Why it makes things up. The visitor judges an invented answer, then finds out what helps: asking for care, some other sheet, or the opening hours. Confident examples teach a confident tone. Teaching it to say that it does not know, and letting it look things up.
26. RLHF. The visitor picks which reply to send. A judge learns from those choices, then an apprentice practises for its marks. The visitor sees the effect on another customer's reply and can correct something the judge rewarded by mistake.
27. Learning by practice. The visitor gives the same model room to write down parts of a calculation before it has to give the total. The till checks the result. What a model can use in the next step, and how a check on the answer can reward a way of working.
28. Fine-tuning with LoRA. The visitor runs the shop’s priority inbox. They label a small set for evaluation, see the baseline, make a teaching set and train a rank-one add-on in this browser on the two answer rows of the last table of Qwen3 0.6B. The rest of the model has already read these letters. Its recorded outputs stay fixed. Compare the original with the trained version, adjust the examples and try a fresh delivery of mail. The learned numbers can be removed or saved. Distinguish this from our separate run training many tables and merging the result.

## Part 6. Using a language model

Afterwards: why it forgets, why it stumbles over easy things, and what to be careful with.

29. What it can remember. The opening day is still in the chat but outside the space the model can read. The visitor decides what to shorten or leave out to fit the facts the customer needs. A new request tests whether the same selection still has the right facts. Afterwards they can move an order through a long list and see the model miss a fact even when every line fits. Weights, context, cache.
30. Good at hard things, bad at easy ones. The visitor picks a word, and a real model writes a sentence with it and counts a letter in it. Ten recorded words, chosen before the answers were seen. A few lines of code count exactly.
31. Tools, pictures and sound. Everything becomes pieces.
32. Security. In a simulated inbox the visitor asks for a summary. A stranger's instruction in the mail leads a fooled assistant to try to send a staff discount code. The visitor changes what the mail program allows, then tries the same mail again. The instruction still reaches the assistant, but the program can prevent the send.

## Part 7. Final quiz

33. Final quiz. The visitor works through examples from every part of the course and checks a sale announcement against the shop's plan. The result shows which answers need another look, why, and which lessons explain them. The quiz saves the visitor’s place in this browser. They can practise just those questions and keep the first score for comparison.

## Numbers in the texts

A number stands in a text when the reader needs it: a size, a date, a result, or how often to press. It never sets a rhythm and never announces itself: not “one story”, “three threads” or “two things”. Say what the things are instead. A heading names its subject, and `tests/text.test.mjs` refuses a heading that counts.

## Large words

Only, never, nothing and cannot have to be true of every model. When they aren’t, the text says usually, names the model it means, or says at which stage. A reading that we haven’t tested is called possible.

## Titles

A title says what is in the part or the lesson. A figure of speech says nothing about it. Turn the title round as a test: when nobody would ever do the opposite, such as using something with closed eyes, it is a slogan. People look for a part or a lesson by the word they know, so the word stands first, as in “Tokens: cutting text into pieces”. Lessons are in one part because they answer one question. What is left over at the end doesn’t make a part.

## The start page

About distinguishes the small models that learn from the visitor in the browser from the recorded replies of language models. It links straight to the feedback experiment.

It is short: what the course is, one button to start, and the curriculum with a note on how to use it. Somebody can take all lessons in order or start with the part they need. So every part after the first opens with the few words it builds on, each with a link to the lesson that explains it. Everything else stands behind About at the top. The heading says what the page is, an interactive course, and what about. The text reads like the description of a professional course: what it is about, who it is for, and the time it takes. It needs no earlier knowledge, and it doesn’t say so: what isn’t there needs no sentence. Its headings are the ones people know from a course description, such as “What you will learn” and “Course structure”. It makes no jokes about how little somebody needs to know.

## Marks in a lesson text

`js/text.js` turns these into markup. `tests/text.test.mjs` checks that none is left over and that every link leads somewhere.

- `## The hill` starts a stop.
- `==the sentence that matters==` is marked like with a highlighter. At most one in a stop, and only words somebody should remember.
- `[words](key)` links to a source or a talk in `js/sources.js`. The link sits on the words that make the claim. A paper is linked only when it supports exactly that sentence.
- “lesson 9” becomes a link to that lesson by itself.
- `cards`, `table`, `bars`, `facts` and `bits` from `js/kit.js` are the small pictures made of words.
- `js/diagram.js` draws what happens in which order. `flow` is one step after the other, `loop` leads back to the first box, and `sequence` shows who sends what to whom, and `inside` shows that each thing is a part of the one before. Use `sequence` when somebody or something answers, and `loop` when it starts again: a box that says “start again” is an arrow.

## An activity has one surprise

- Before an activity is built, its surprise is written down in one sentence, and the surprise is the core of the lesson. Lesson 7: a sheet that only counts writes “Your order is hungry.”
- The visitor does something to the thing itself, and it answers. There is one thing to move and one result to watch.
- Something in it belongs to the visitor where that is possible: a sentence, a guess, a decision. The result is different for the next person.
- Somebody who presses buttons at random must not get through and must not feel finished. Each press is a decision, and each result shows something new.
- The computer does the counting, comparing and multiplying. A number on the screen is there because the visitor has just changed it.
- A question that only leads to “Show the answer” is not an activity.
- The goal stands in the box in one sentence, and the visitor can check it: change one cause, see one effect, change it back, see it go away.
- What stays the same is held still on the screen: the same sentence, the same ticket, the same scale. Only the effect moves.
- On a phone the part that changes stays in view together with the sentence that explains it.
- Below an activity, a drawing fits the thing it shows: a sequence of who sends what to whom, boxes with arrows for a flow, a tree for a choice, nested boxes for parts of a whole. They all come from one component, `js/diagram.js`.

## An activity explains itself

- It says what a control does before it asks somebody to use it, and beside each slider stands what its value does now.
- It starts with one control. The others appear when the first one has shown its effect.
- It names the row or the place to look at. Nobody should have to guess what the goal is, or press at random.
- What the picture shows can be chosen. A bar without a button makes people ask why. Something that can’t be seen, such as a space, has a name.
- When a goal can’t be reached, it says so as soon as the visitor has seen it.
- When a goal has a limit, such as more than half, the screen states it and ticks off what has been found.
- An answer that also makes sense is called possible, and the screen says what made the other one likelier.
- The right answer can’t be found by its look. It isn’t much longer than the others, and it stands in every place about equally often. `tests/lab.test.mjs` checks both.
- A line of code or a technical name stands below the same thing in everyday words.
- A score shows the sum behind it, with the numbers as they stand on the screen, so that a reader can check it.
- When a result looks odd and that is the point, the screen says so and says why.
- When a direction matters, an arrow shows it, with a label that says who looks at what. The arrow comes when the answer is known, so that it does not give the question away.
- The last screen says what the visitor has just learned, in words that work without the text below.
- The best picture from the shop is a person nearly everybody has met, like the apprentice in lesson 2 who has read so much that everything he does is habit, and who can’t say where a habit came from. It holds for the whole lesson, also when somebody asks a question about it.
- The story stays in the shop. A picture from outside, like the hill in the fog, needs a reason from the shop.
