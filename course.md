# The course

The source for every lesson. A change to the story goes in here first, then into the page.

## What it is

An interactive course about large language models, for people who use AI, often only as a chat, and want to understand how it works. There are no prerequisites: no programming, no mathematics beyond adding and multiplying, and no account. The visitor does small pieces of the real work by hand, and each lesson then explains in full what they just did and how a real model does the same.

Working name: Learn AI. Heading of the start page: An interactive course on how large language models work. The subject is LLMs as a whole; a chat is only the use that most people know.

The course was inspired by Andrej Karpathy’s videos, and the first line of the start page says so and links the series Neural Networks: Zero to Hero and the talk Deep Dive into LLMs. His series teaches people who program. This course goes over similar ground for people who don't.

## How the course fits together

The visitor runs a gift shop and decides what Pip can do next. First he suggests a word in a reply. Then he learns from the owner’s decisions, reads whole messages, drafts his own replies and picks up shop policy. Only then does he get access to current records and a mail tool. The last test is a handover to another person. The history timeline and the details of the transformer are references within that story.

Put a worked example beside its consequence. Let the visitor change one thing, see the effect immediately and reverse the change. Follow it with a different case. Where an analogy stops working, show a counterexample. Keep the mathematical detail and primary sources in What happened and In a real model.

This approach draws on the [IES practice guide on examples and practice](https://ies.ed.gov/ncee/wwc/PracticeGuide/1) and [PhET’s design research on simulations](https://arxiv.org/abs/1306.6544). Browser checks can establish that a task works. A learner has to judge whether it teaches.

## The analogy

The visitor runs a small shop that sells mugs, teapots and other gifts, at the counter and by post, and has just hired Pip, the shop apprentice. Lesson 1 says so before anything happens in the shop. The owner gives Pip more responsibility as he earns it. Each lesson starts with a job he could almost do after the previous lesson. The last job is a supervised shift. The experiments use different small models to show how one assistant could learn those skills.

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

You own the shop. Pip is your apprentice and drafts replies for you. Call Pip “he” and the language model “it”. Keep the customer’s question separate from Pip’s reply.

Where the analogy ends, the lesson says so. An apprentice understands, wants something and remembers yesterday. A model calculates.

The visitor is the person building the shop assistant. Each lesson gives them a job someone building or using a model would do. They take work through several stages, make decisions that affect later stages and see or test the result. The shared simulation card shows one stage at a time. The visitor can move back and forth among the stages they reached. They can go back, change a decision and compare the outcome. A simulation may simplify a job, but it must say which part is calculated here, which is a recording and which is an illustration. Never make clicking through an explanation the job.

## What the visitor does

| Lesson | The job and how to tell whether it worked |
| --- | --- |
| 1 | A customer reports a broken mug. Predict the next word in Pip’s reply. See what follows it, change his offer and compare the predictions. |
| 2 | Type a reply for a customer who wants a replacement. Move the weight linking “you” to “replacement”. Keep the new setting and test a different reply without that clue. Compare a real recorded intervention in Qwen. |
| 3 | Teach a rule to recognise a damaged mug when the customer uses different words. Test for false alarms on an undamaged mug. Keep the dated timeline and the machines’ examples as a separate reference. |
| 4 | A customer’s mug arrived broken. Drag the shop’s old notes to Pip and watch what he would write to this customer. Write a helpful reply and train him on it. Drag the envelope to the better of two drafts, twice. Let him practise on the customer’s receipt, where two ways to work out the refund are right by luck, and change the numbers until one is left. Then see his reply and refund for a new customer with three bowls. The small word counter keeps the letters of the customer’s question and names any symbols it skips. |
| 5 | Group two pairs of customer messages by cause. Highlight the evidence when the owner labels a pair. Choose a clue and train a neuron. Change a label or clue and immediately compare its answers on new messages with the team’s answers. |
| 6 | Inspect Pip’s confident mistake about a delivery. Change its confidence while it stays wrong and see the actual loss and the average across the same three cases change immediately. |
| 7 | Move a weight on the valley and compare fixed steps with slope-sized steps from that same point. Scrub real training steps for four weights and inspect predictions on fresh messages. |
| 8 | Move one learning rate and see all five corrections change beside a slow example. Use the same control on the cause sorter's real training run, where 0.3 is too slow. Then set a rate for the care sorter and watch a browser-calculated training run play back. |
| 9 | Pip starts gift wrapping only when an order names one method: paper or a gift bag. With neither there is no wrapping, and with both he asks the customer to choose. Try one neuron on four orders, then two helpers. Test Omar’s order for two gifts both wrapped in paper with the same helper settings. |
| 10 | Nudge each weight and read what the loss does. Follow a worked walk back from the wrong estimate and compare its slopes with the nudges. Correct both weights with one learning rate, then choose a correction for a fresh estimate that is too high. |
| 11 | File four held-back pairs and only then see what two copies of Pip said and why. Give one of them the key to the inbox. Pick the one pair you read yourself on a first shift with mail from neither pile; the exercise then reveals the invented outcomes for all four pairs. |
| 12 | Collect pages from all three shops, sort six examples and run the live filter. Inspect why it treats a pickup notice as a menu. Clean the text in one pass. Check what survived and download the training file. Change a rule and compare it with the first run. |
| 13 | Press letters to join them and see what each pair saves in the old notes. Replay the recorded run that learned the list, look back at any rule and decide how many to save. Edit a notice for Zoë until it fits into fifteen pieces of the saved list. Type any other text and see an illustration that preserves it. Name the letters the recorded shop tokenizer cannot represent. Its list did not start with every byte. |
| 14 | Build a next-word helper for two shop messages. Write a training note and drag its last word to the row of the word before it. Change how many copies the helper reads and see one message break when the other works. Press an earlier word to let it look further back. Then check two new messages and write the note that is missing. |
| 15 | Set the lowest score for one search, then watch the same setting on three searches at once. No setting gets more than one right. Then sort four suggestions by what the customer would take, and see that the order of the scores doesn't match. The word explorer is open as a step of its own. |
| 16 | Press a word to hide it from the first "is" and read the new guess beside the old one, then do the same at the second "is". Move the reader through the note and see how much one head takes from each word, beside equal shares. |
| 17 | Move through 16 heads and see what each takes. Switch heads 5 and 7 while two parcels are packed, until both are right. Take the setting to a third order, where it doesn't help. |
| 18 | Stop the model after any layer on one note. Find the earliest exit that changes no more than one guess on four notes, then look at four others and adjust it. |
| 19 | Move a ticket along the recorded chances. Turn the temperature until six notices agree, check the setting with other tickets, then find another setting for gift ideas and mark two. |
| 20 | Drag three damaged signs to BERT and Qwen, then a sign that has only a beginning. Hand out six fresh papers, each to the model that has practised its job. |
| 21 | Move a strip over a note, guess the next word and uncover it. Set how often a small next-word model reads twelve notes and see its chances and loss change here. Stop the recorded shop model at any step by its practice loss and its text, then test that version on notes it has never read and find a better one. Pair each writing sample with the validation loss of the same saved model. |
| 22 | Share a training run across graphics cards until it is done in 60 days, then in 30. The bill stays the same. Then set cards and the amount of text together and read as much as a budget of $6 million pays for. |
| 23 | Ask a base model a question. Change the labels on its page and watch where a message goes, then watch six other messages react to the same labels. Add one line and a rule for departments that don't exist, until the whole inbox arrives. |
| 24 | Start with Pip’s example reply to a damaged mug. Move an alternative into the folder and compare the recorded answers to a fresh letter, then apply the same check to another kind of mail. Drag the paper or tap the destination. The folder and answers are recordings, not newly trained models. |
| 25 | Compare actual drafts for Pip’s customer and see a calculated judge learn from each active choice. Inspect its effect on a fresh refund reply, compare repetition and revise an earlier choice. |
| 26 | Choose what an automatic bill check rewards and see the calculated change in habits. On a fresh bill edit an incorrect amount in a recorded attempt and compare it with the recorded continuation after the correction. |
| 27 | Label a reserved test inbox and separate teaching mail. Train a rank-one add-on on frozen Qwen outputs, inspect the moving factors and frozen rows, test fresh mail and download the add-on. |
| 28 | Use the price list as a worked check, then check a Sunday claim against selected notices. Change the papers or separate the questions and see the recorded answer change. |
| 29 | Rewind the chat and resize the context window until Pip can tell Maya what to collect and when. Replace the shop’s story with a summary and compare what he can still tell a visitor. Then move a single order in a list that fits, check all twelve lists and compare looking up the order first. |
| 30 | Choose a shop sign. Order the letters with a model or a counter. Check what fits, then try the counter on your own sign. |
| 31 | Open a customer’s parcel record and the calendar. Edit the draft using both results, pass it to the owner and approve it or hold it for revision. Try another parcel and revisit the first draft. No email leaves the page. |
| 32 | Restrict the mail app to drafts. Watch how the same permission stops an unsafe send and holds an ordinary reply without hiding the useful summary. |
| 33 | Give a colleague the best explanation of each situation, check a sale email against the brief, repair it and practise missed situations on a new draft. |

## Rules for every lesson

1. Follow the work Pip can be trusted to do next. Each lesson gives the owner a reason to teach a new skill. Explain a new term where it first matters. Difficulty checks the prerequisites. It does not set the order.
2. Each lesson answers a question that the one before left open.
3. Give one clear job at a time. Show the first move on the material. Distinct phases get named steps. Carry the work forward, let the learner revisit it and try a fresh case with less help.
4. The explanation is on the page, not behind a button. Optional arithmetic and Python examples fold away. The whole course works without opening either.
5. Every lesson has the same parts, in the same order:
   - Where we are: what we know, and what is still missing.
   - The idea, in the shop.
   - Try it. Name a job a chat user can recognise in the heading, such as “Try it: predict what Pip will offer a customer”. The sentence below it should tell the visitor what to do first and what change to look for. Use words they already know, even when they open the activity directly. Keep “Final quiz” for the exam. Act out the preceding shop scene in order. Supply the materials, let the learner perform the human role and show the machine doing its own work. Give the learner a result they can try on a fresh case.
   - What happened: the full explanation. It opens with one or two sentences that say the whole lesson (`short`). Then come stops with a plain heading. In each stop the sentence that matters is marked, or a small picture carries it: steps with arrows, two cards side by side, a table, bars, large numbers or a drawing. A stop has one or two short paragraphs, never a wall of text.
   - In a real model: a card of its own colour, with the real name, real sizes, who had the idea and when, and at its end the sources and a place in a talk where it is explained.
   - Check yourself: one question with an answer that explains. A right answer begins with “Yes”, and the page puts “Not quite.” before a wrong one.
   - New words, collected in a glossary that can be opened from anywhere.
6. Numbers are recorded from real models or worked out on the page. An invented example is called invented.
7. Let visitors act on the material itself. They can type in a message, drag a page or adjust a number beside its result. Start on the left with the actual customer request, record or control. Identify who speaks and whose decision the visitor makes. The right side explains the work. Give each job its own interaction. Let the visitor see the result as they type or drag. Use separate steps when the work changes. Remove chains of answer buttons. A control should do a real job such as collecting pages, pausing training or approving a draft. Let the computer handle the steps in between. In the activity the visitor changes something that matters to the task. The result should show what that change did before the explanation starts. A learner can try another idea, and see what stays the same. A change of question or example needs a reason.
8. Each lesson has an optional, editable Python cell with syntax highlighting. Debug replays the run one statement at a time, showing which values changed and what has been printed so far. Its first run works as printed, and a suggested edit changes the result. Name any simplification. Run it locally, with no account, remote service or install. The examples have their own index and can be taken to Jupyter. Each has a companion program in python/ with an experiment on model data or a full library. State which packages and files it needs. Each has a companion program in `python/` using recorded model data, a training library or a complete shop workflow. Name the packages it needs.
9. Each lesson can also be shown to a room. The address of a lesson with `-stage` at the end shows only its question and its activity, large, and starts fresh each time.

## Part 1. Meet Pip at the counter

A mug arrives broken. Pip can finish a sentence, but can he make an offer the shop will honour?

1. Predict Pip’s first offer. Guess the next word. A customer asks about a broken mug. Pip begins “I can offer you a…” Choose what he might write, then change the offer and see how the next prediction changes. An LLM does one thing: it reads the text so far and gives every possible next piece a chance.
2. Change the offer Pip suggests. What a model is. See how a learned number affects the next word. A small model trained in the browser has three suggestions. Change one number and try a fresh sentence. The real Qwen example shows why changing one weight is different from deleting a word.
3. Catch a complaint that uses different words. A short history. Pip needs to recognise the same complaint in different words. Let a rule fail on a new message. The timeline is there to explore how people went from fixed rules to learning from examples.

## Part 2. Train Pip to sort requests

Give Pip a refund case to practise on. Then teach him when two messages have the same cause.

4. Train Pip on a refund request. How a shop assistant is trained. One case goes through every stage: one of two mugs arrived broken. A small word model reads all the old notes, and the visitor sees its reply to this customer change. The notes give it words and a tone, but no help. The visitor writes the reply it should learn and compares pairs of drafts. Then the model tries three ways to work out the refund and the till scores each one. With one broken mug the price of one item is right by luck. A new customer with two broken bowls shows whether the practice was good enough. Asked in other words, the model is lost again.
5. Spot a second report of the same problem. An artificial neuron. Clues, weights and a sum. Label two pairs and choose one clue. Train the neuron and see if its rule holds up on new mail.
6. Catch a costly mistake. Loss, a number for how wrong. The loss function is the rule used to calculate it. A glossary note distinguishes a fitness function used to compare candidate solutions.
7. Correct the sorter after a mistake. Gradient descent. A hill in the fog: feel the slope, take a step down, repeat. First with one weight and a curve, then with several.
8. Set the size of each correction. The size of a step. One rate decides all five corrections: too small never arrives, too large jumps over the valley. Then the rate goes to the shop's sorter, and what was right on the hill is slow there. A second sorter needs another rate again, and the browser plays back its calculated training run. A rate is good or bad only for the loss it is used on.
9. Check conflicting gift wrap requests. Why one neuron is not enough. The visitor sets the weights and sees that one wrapping order is always wrong. With two helpers in between, all four are right. Omar wants paper wrapping for two gifts; the visitor tests whether the same helpers distinguish that from a conflicting choice of paper and a bag.
10. Correct Pip’s estimate for wrapping a gift. Backpropagation. The answer was wrong, and there are two layers. Which weight was to blame, and by how much? The visitor nudges each weight and reads the loss, then walks back from the loss and finds the same slopes with one multiplication at each stop. A step against the slopes takes the loss from 4 to 0.25. Then another estimate is too high, and the visitor applies its own slopes and compares the loss.
11. Test Pip on a new batch of requests. Learning or memorising. Two copies of Pip know all the practice answers. The visitor sorts held-back mail first, and then sees who agrees with the repair team. The first shift has other messages, and both copies answer them.

## Part 3. Help Pip read a customer’s message

Pip has been working from clues you supplied. Give him the original text so he can match each customer to the right parcel.

12. Prepare the pages Pip will learn from. What data does a model train on? Collect all the shop pages in one operation. Use the sample to teach the filter which pages are useful for a shop assistant. Show foreign-language cards in English with the language marked. The filter really compares the words in the originals. Show its closest example and the copied label. Cleaning strips menu lines and removes duplicates in one pass. Check the resulting text automatically for opening days, pickup time and unwanted material. Show which rule lost a fact or let a private record through and let the visitor correct it. Show the exact training file, one original page per line of JSON, and how the tokenizer turns the pickup notice into numbers. No assistant has been trained yet.
13. Fit a pickup notice into a short message. Cutting text into pieces. Learn joins from the old notes before the model trains. The tokenizer applies the saved list to the next customer’s text and learns nothing from it. The pieces put together give back the same text. A letter outside the notes falls into basic signs, so nothing is lost.
14. Keep a hungry cat out of an order update. Learning by counting. The sheet learns from the visitor’s own note. No number of copies gets both messages right, because they share a row. Show the difference between looking at just the last word and looking at the last two, and what a third word costs with a new message.
15. Find a cup when someone asks for a mug. A place for every word. Embeddings, and how neighbours in text become neighbours on the map. A score says that two words are used alike. Whether a customer wants the one instead of the other is a decision for a person.
16. Work out which words belong together. Attention. First take the plain average of the words so far, then give each a weight, then see how a model finds the weights itself. The visitor hides one word from an “is” and the guess changes or doesn't. The shares are those of one head, the test covers the whole model, and the box says so. Order matters, so each piece also carries its position.
17. Match each customer to the right parcel. Many looks at once. Heads, and what each may look for. The same head that Maya's parcel needs gets in the way of Jon's, and the complete model isn't right about both either.

## Part 4. Teach Pip to draft new messages

Help Pip finish a note, choose his wording and learn from your shop’s own correspondence.

18. Speed up a draft without losing the right word. Layers. Attention mixes, the feed-forward step works on each piece alone, the list is kept and added to. Twenty-eight times. An early exit that costs little on some notes costs more on others.
19. Keep routine replies consistent. From scores to a choice. Ask again with the same note and temperature. See how a different draw can give another word. Change temperature and see what happens to the same draws, then keep the temperature and change the draws.
20. Fill a gap in a damaged sign. BERT and GPT. The same parts, two exercises: a hidden word with both sides visible, or the next word with only the left side. Both models do both jobs on the same sentence. Why the second one became the chat.
21. Train Pip on the shop’s notes. Reading the library. Every position in the text has an answer on the page. The visitor covers the end of a note, and a model that sees one word trains on it in the browser. Then the recorded run of the shop model: the practice loss and the samples make the last version look best, and only notes it has never read show that it isn't.
22. Plan the next training run. The bill. Weights, pieces of text, graphics cards, time and money. Book a set of cards, then revise the plan for an earlier deadline. The wait shrinks and the total bill stays the same. Then the visitor sets the amount of text, too: with twice the text the bill doubles, however many cards share the work, and a budget sets the limit. The even split is an illustration, and the box says so.
23. Route unfamiliar mail by example. The base model. Ask a question and see what the base model actually writes next. To get useful work out of a model that continues documents, show it a pattern. Two of three examples name a department and one names a problem, and a double charge lands in the wrong department. The visitor repairs the examples, and the same model writes a department that no example names. The repaired page still fails the next customer with the same problem in other words. One more example helps with wordings that aren't on the page, and one message still gets a department the shop doesn't have. All replies are recorded.

## Part 5. Teach Pip the shop’s rules

Turn good examples into habits. Teach Pip how to apologise, check a bill and flag urgent mail.

24. Teach Pip how the shop answers customers. Learning from good replies. Choose the replies in a folder, inspect the examples and check what a model trained with that folder says on new mail. A missing kind of example can take a second round to fix.
25. Choose a more helpful apology. RLHF. The visitor picks which reply to send. A judge learns from those choices, then an apprentice practises for its marks. The visitor sees the effect on another customer's reply and can correct something the judge rewarded by mistake.
26. Check the bill before quoting a total. Learning by practice. The visitor chooses the rule that rewards answers. Checking the total against the till encourages written steps without requiring them in the rule. On a new bill the visitor can inspect where one attempt failed.
27. Flag urgent mail without retraining everything. Fine-tuning with LoRA. The visitor runs the shop’s priority inbox. They label a small set for evaluation, see the baseline, make a teaching set and train a rank-one add-on in this browser on the two answer rows of the last table of Qwen3 0.6B. The rest of the model has already read these letters. Its recorded outputs stay fixed. Compare the original with the trained version, adjust the examples and try a fresh delivery of mail. The learned numbers can be removed or saved. Distinguish this from our separate run training many tables and merging the result.

## Part 6. Put Pip in charge of the inbox

Give Pip current information, let him look up a parcel and limit what he can send on your behalf.

28. Check the opening hours and price. Why it makes things up. Check two claims against the documents on the desk. A current or an outdated source can change which reply a customer receives.
29. Fit the right details in the context window. Context window. A chat can show more messages than the app puts in a single request. Fit the question and a reply as well. A summary can save space for Maya and lose the details a visitor needs. A full window doesn’t guarantee that Pip uses every detail. Compare with a lookup. Reusing the calculation for earlier tokens saves work. A separate memory tool can bring saved facts into a later request in lesson 31.
30. Check a sign before ordering letters. Good at hard things, bad at easy ones. Pip needs letters for a shop sign. The visitor changes a recorded heading and compares the real model’s sentence and count with a live letter counter, then types a heading of their own. Ten recorded words were chosen before the answers were seen.
31. Look up a parcel before replying. Tools, pictures and sound. Pip helps customers with parcels. The visitor runs the program behind the counter, routes requests to the parcel system and calendar, and decides whether a draft deserves approval. A fresh parcel tests the same loop. Nothing is sent.
32. Keep a private code out of an email. Security. In a simulated inbox Pip summarises a supplier’s email. A stranger’s instruction leads a fooled assistant to try to send a staff discount code. The visitor changes the simulated mail program’s permissions and sees the result immediately, alongside a separate innocent email under the same permissions.

## Part 7. Review Pip’s first shift

A colleague is taking over. Explain where Pip needs supervision and check a sale announcement together.

33. Check a sale announcement before it goes out. Final quiz. The visitor works through examples from every part of the course and checks a sale announcement against the shop's plan. The result shows which answers need another look, why, and which lessons explain them. The quiz saves the visitor’s place in this browser. They can practise just those questions and keep the first score for comparison.

## Numbers in the texts

A number stands in a text when the reader needs it: a size, a date, a result, or how often to press. It never sets a rhythm and never announces itself: not “one story”, “three threads” or “two things”. Say what the things are instead. A heading names its subject, and `tests/text.test.mjs` refuses a heading that counts.

## Large words

Only, never, nothing and cannot have to be true of every model. When they aren’t, the text says usually, names the model it means, or says at which stage. A reading that we haven’t tested is called possible.

## Titles

A title says what is in the part or the lesson. A figure of speech says nothing about it. Turn the title round as a test: when nobody would ever do the opposite, such as using something with closed eyes, it is a slogan. The curriculum pairs each job with the AI term it teaches. Use the job to follow Pip’s progress and the term to find a reference again. The slug stays the same when a lesson moves.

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

- Before an activity is built, its surprise is written down in one sentence, and the surprise is the core of the lesson. In lesson 14 a sheet that only counts writes “Your order is hungry.”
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
