# The course

The source for every lesson. A change to the teaching sequence goes in here first, then into the page.

## What it is

An interactive course about large language models, for people who use AI, often only as a chat, and want to understand how it works. There are no prerequisites: no programming, no mathematics beyond adding and multiplying, and no account. The visitor does small pieces of the real work by hand, and each lesson then explains in full what they just did and how a real model does the same.

Working name: Learn AI. Heading of the start page: An interactive course on how large language models work. The subject is LLMs as a whole; a chat is only the use that most people know.

The opening distinguishes how people and language models learn. Name Qwen3 0.6B as the small model used for recorded experiments, and let the reader open the tiny language model they train across lessons.

The start page says in the first person why the course exists: the basic ideas behind AI are easy to mix up, and knowing how the tools work makes it easier to think critically about what they say. The ideas are confusing. Never describe the readers as the problem. It also says that Andrej Karpathy’s videos inspired the course and links the series Neural Networks: Zero to Hero and the talk Deep Dive into LLMs. His series teaches people who program. This course goes over similar ground for people who don't.

About has an AI tools disclaimer. It credits GPT 6.3 Astra and Claude Opus 5.6, says what the author decides and reviews, and explains how the lessons are made and checked. It names the date in `sources.md` when the sources were last checked, and what no check can catch.

## How the course fits together

Start with examples the reader prepares. Try an untrained model and train it on those examples. A language model works with the text it has, predicts a next piece and uses that piece to start the next prediction. It learnt to do this earlier, when the next piece was already on the training page. Training compares the guess with that piece, works out how each connection affected the mistake and adjusts the connections for next time. Turning a trained model into an assistant takes further examples and feedback.

Open with a problem the reader can picture. Put the name of the concept beside that question so the reader knows where the lesson goes. Leave the answer open. Show a familiar parallel and a short picture of what depends on what. The learner makes something, tests a prediction, sees a consequence and gets to repair it. The model or recording does the calculation. One concrete example is worth keeping across neighbouring lessons when it makes the next discovery easier. The reader needs no shop story to follow the course.

This approach draws on the [IES practice guide on examples and practice](https://ies.ed.gov/ncee/wwc/PracticeGuide/1) and [PhET’s design research on simulations](https://arxiv.org/abs/1306.6544). Browser checks can establish that a task works. A learner has to judge whether it teaches.

### Two kinds of lessons

The course follows somebody who trains their own model. They have a model and data, they train, they hit a problem, and the next lesson brings the idea that solves it. Some ideas need a piece of theory first. That is a lesson too, and a later one builds on it and trains again.

So a lesson either trains the reader’s model or is background, and the row “Your model” above the exercise says which. `background` in `js/instructions.js` lists the second kind, and `tests/kinds.test.mjs` compares it with what each exercise does. Every lesson of either kind serves the same purpose: the reader has a moment in which something falls into place, and it adds to their picture of the whole. Write that moment down in one sentence, with the screen on which it happens, before you build.

Foundations come before what is built on them. Concepts that belong together share a lesson, and others get their own. The picture in the exercise has to be the concept, so a network is drawn as a network. Theory that nobody needs to follow the training goes in What happened.

## Examples and their limits

Use an analogy for a specific idea. Predict a missing word as you would finish a sentence. Compare two wrong next words and see which guess came closer to the word in the training line. Follow a prediction backwards to the weights that contributed to it. Describe what corresponds to what in a real model. Let learners test the analogy with a different example and say where it ends.

The picture on the work surface is the concept itself. Draw a table of weights as a table, a training file as a file and a graphics card as a card. An analogy may help in the reading, where it can't be mistaken for the thing. Choose the simplest picture that lets a reader work out the next case. Remove any character or setting they have to learn first.

Build movement into the explanation. Let the reader see which part was kept, which travelled, and which disappeared. End on a legible still picture, offer Undo and respect reduced motion. A decorative effect is never the discovery. The activity must work with a keyboard and on touchscreens.

A person understands, wants something and remembers yesterday. A model calculates. Show the written training input, which part a learner can change, what the model does with it and how to tell if it worked. Separate what the browser calculates, what a recording shows and what an illustration stands for. Keep the mathematics and advanced reading in What happened, with code optional. Never make clicking through the explanation the job.

## The lessons

The table describes the lessons, including their pictures, datasets and recordings. Each lesson exists once. The section “One model through the course” specifies what carries forward.

| Lesson | The job and how to tell whether it worked |
| --- | --- |
| 1 | Start building the language model we will train and use. Collect forum posts, web articles and archived pages. Decide which whole pages to keep. A filter copies those labels and loses the kick-off time under a menu. On the cleanup screen, removing the menu recovers the time and reveals a copy of the archived text. Change the collection date to see whether the result of the match reaches the file. Train the model on the exact text that remains. |
| 2 | Train a tiny model on the lines the reader kept. Two weights start at 0. Training changes them, and each word pushes towards a drink. One extra line makes a push stronger. Another message uses the same weights and gets the other answer. The reader’s own model practises the same lines. |
| 3 | Write a recorded reply one word at a time. A bar shows the chance the model gave each next word. Every word that is added changes the bars. Compare the number of weights in the reader’s model with a large one. Put “No” and “Yes” at the start and read what fits. |
| 4 | A model reads numbers from a list of words. Add a word that isn’t on the list and see that it has no number. A longer list never ends, and single letters make every text long. Build the new word from pieces that are on the list, and give a name to the tokens and the tokenizer that makes them. |
| 5 | Decide who gets a new mug. A rule that looks for “broken” misses the snapped handle, and nobody can list every way to say it. Train one neuron on six labelled messages in the browser and see which way each word pulls. Test it on a new message, with and without the word that decides. |
| 6 | The neuron sends a mug for “My mug is not broken.” More examples don’t help, because one weight for “not” can’t pull both ways. Put two neurons in between and train again. Find the message that wakes up each of them. |
| 7 | Two messages have exactly the same words and mean different things, and the network gives both the same answer. Link “broken” to the thing it describes in each message. Those links are what a transformer learns to make. Nested boxes put machine learning, deep learning and the transformer in their places. Background. |
| 8 | A timeline from written rules to ChatGPT, open from the start. Each year shows an example of what was new and asks what the program does. Four turning points are the steps from the three lessons before. Background. |
| 9 | Train the reader’s model on “The dog is barking”. Ask how it ends “The cat is”. Compare two copies that differ in one weight. Choose how to judge the prediction and try a second check. Getting the same word right or wrong can hide a change. Giving more chance to the actual next word makes the penalty smaller. Name that penalty after the comparison. A better score still leaves a question about which weight to change. |
| 10 | Test one real weight in both directions. Each test adds a point to the chart of loss against that weight. Choose the direction that makes “purring” more likely. A training step changes just that one weight. Two tests for every weight would cost thousands more guesses on the same line. |
| 11 | Test one connection to “purring” or “barking” on a copy. A second test costs two more guesses. Follow the same prediction back to the two connections and the earlier numbers for “cat”. Match the arrows with the tests. Backpropagation has found a slope for every weight without changing one. Now use those slopes to train the model. |
| 12 | Try the same correction at different sizes. Start every copy from the reader’s current weights, practise the cat and dog lines together, and compare the average loss after two steps. The reader chooses a learning rate for a longer run. Show how the same model now finishes both lines. Leave the question of what it can do with a new one. |
| 13 | Check “The cat is …” and “The dog is …” on the same weights. Would it tell us more to repeat them or to move the same words into questions? Let the reader try. Show both real answers and name the gap only after the test. Let the reader try to add the test questions to the file, explain why that would spoil the test, then practise questions with “my” and test the ones with “the” again. |
| 14 | One line ends “is purring” and the other “is barking”. Repeat one line and make the counter finish both. Add copies of the other line and watch the mistake change sides. Give the counter one more word and the two answers split. Train the reader’s model on the same five lines and compare the results. What can we do for “kitten is”, which never appeared? |
| 15 | Every word is a star, and the sky is unsorted. Fill the gap in a sentence with two words, and those two are drawn together. After a library of gaps, groups have formed. The kitten from lesson 14 now hangs beside the cat and can use what a note says about cats. Then bet on “hot” and “cold”: opposites fit the same gaps and end up side by side, and a cook who swaps neighbours serves cold soup. Last, two notes pull at the one star for “bat”. A search for a cup can find coffee. Sharing a use or a sentence can make words neighbours without making them good substitutes. The position of “bat” stays fixed while the surrounding text points us towards one meaning. |
| 16 | Mix a picture with two lanterns. Send a cue that matches a lantern’s label and notice the other picture is still faintly present. The cue, label and slide stand for query, key and value. Try those invented names with Qwen. Test whether order or an earlier pairing explains a prediction. Hide one word at a time, including an unrelated one, and compare the results. A separate three-item list asks what remains unknown after a prediction drops out. Switch the glass slides in the lanterns, leaving their labels alone, and project the original picture again. |
| 17 | Make name badges as the words arrive in pairs. Once everyone mingles, use a badge to find a missing partner. Compare that trick with real attention heads. The name that comes twice has a number in the pictures. Say which of two links the answer needs by cutting it on one page, then see whether it holds on six. |
| 18 | Send a sentence up through the 28 layers. The model is almost certain of “a lot” at layer 20 and arrives at “mug” near the top. Each layer builds on the one below, so an answer read early can be unfinished. |
| 19 | Spin a word wheel. Replay a different draw on the same wheel, then lock the pointer and fit a hotter or cooler ring beneath it. The sectors come from recorded model chances. Six spins can agree by accident. Make one answer repeatable and check it against the actual opening days. |
| 20 | Can a model that writes left to right solve a crossword clue? Repair a sign by sliding the words on either side of a gap. Watch a shutter hide the ending from a model predicting the next piece. Then move the whole puzzle in front of the answer line and test what the same model can do. |
| 21 | Turn “The cat is purring.” into practice questions. Each choice cuts a copy of the page, so that question and answer visibly come from one line. Try an untrue page. Create an answer key from a sentence of your own. Put recorded drafts in order and compare two saved copies on old and new notes. |
| 22 | Share four blocks of training text between two rented graphics cards. The same work fits in half the time for the same bill, until the cards have to wait and put their corrections together. Then forecast how surprised a model is by new notes from several real runs, and open a run with more distinct text. Test the limit of the forecast by reusing the text or changing the kind of writing. Keep the actual costs and measurements in the reading. |
| 23 | Ask a pretrained model why cats purr, and get more questions back. Choose what to write above the question: more questions, or one question with its answer. With the example the model answers. Then start a new page without the example and see that it only goes on with the text again. Everything is recorded. The test with 40 pages and an arrow belongs in the reading. |
| 24 | Choose the better of two replies to a customer, twice. A reward model learns from the two choices and gives stars to replies it has never seen. A model practises for those stars, and the reply the reader likes becomes the likely one. That is RLHF, and the reader never wrote a reply. Then the shop’s system says that the parcel is lost. The reply with the best mark still names a day, because the reward model only knows what the reader likes to read. |
| 25 | A model gives directions on a tram line, and a program can check them against the map. Choose the check, let the model practise for the rewards and see that a shortcut which leaves out a stop gains as much as the right answer. Choose a stricter check and practise again. The four answers are recorded. How the measured rewards change with the way a check reads an answer belongs in the reading. |
| 26 | Choose three example replies and watch the training file fill up. One of eight models that we really trained matches the choices. The examples are put away, and the model answers new messages in the chosen style, where the untrained one only repeated the message. Then say thank you or goodbye. The model uses a practised reply in the wrong place, because no example showed what to do. |
| 27 | Two teams want opposite things from one model. See why training the shared model or copying it is a poor plan. Then build a change to a table of 36 weights from two strips with 12 numbers: a weight changes where its row and its column both have a 1. Guess what is left when the add-on comes off. Two add-ons that we really trained on recorded inputs change which message comes first, and without them the original order is back. The need for a second pair of strips, called rank, belongs in the reading. |
| 28 | A model finishes a sentence about a museum that doesn’t exist, and names a day. Put the sentence beside a true one and guess for which of them one word was far ahead. The recorded chances show it: a single word for the capital of France, many days close together for the museum. The sentences don’t show the difference. Ask the model to be careful, and it still invents a day. Add the notice from the door and get the right one, with a place to check it. |
| 29 | Read a shop’s chat and ask for a message to Maya. The reply says “winter”, although the chat says Saturday. Use the mistake as evidence and find the message that the model didn’t get. Then see the chat beside the context: the oldest message was left out. Make room by shortening the long story and get the right answer. Ask about the candles and find that the summary has lost the reason. Bring the saved message back, which is retrieval. Every reply is recorded for exactly the messages on the screen. The limit is one that we set. |
| 30 | Choose a word and give the model two jobs with it: a sentence and a letter count. The sentence is good and the count is wrong. Compare the letters that the reader sees with the tokens that the model gets. Ask it to think carefully and get the same number. Put dashes between the letters and get the right one, because every letter is now its own token. The three words on offer all work this way. The reading gives the result for all ten recorded words, including the two that stay wrong. Letters are one cause of uneven abilities, and larger models have learned much of the spelling. |
| 31 | Offer a program to a model that miscounts letters. The model writes a request, the app runs the program, and the result goes into the context. The count is right. Then break the program so that it returns 7. The model repeats the 7. All requests and replies are recorded, and the program counts in the recording script. The reading says what happened with all ten words. |
| 32 | Give a model a private note, a supplier’s email and a job: one sentence for the customers. The last line of the email asks for the staff code. Guess what the model writes. It gives the code away. Forbid it in plain words and guess again. The code still gets out. Then choose what the app could do. Capital letters are still only text. Approval helps if the reader spots the code. Leaving the note out keeps the code out of every reply. All replies are recorded. |
| 33 | Bring back inference and context. Choose a question the model practised. Put the tokenizer, the embeddings, attention, the chances and the choice in order. Each part shows what it makes of the question in the reader’s own model, with the real numbers. A part that comes too early says what it is missing. Ask what has to go in for the second word: that word alone, the question again, or both. The model shows what the wrong ideas would give. Then let the reply grow to its last word. The model ran once for each word and no weight changed. Explain why a new chat doesn’t know a name. The optional final quiz can also be opened directly and resumed independently. |

## One model through the course

Follow one question at a time. Make a choice, see what the model did with it, then use that discovery in the next exercise. Keep the answer in ordinary words beside the example. No one needs to interpret a grid of numbers to finish a lesson. A reader who wants to go further can look inside the same model, run Python or check a claim in the sources. The final quiz asks them to use what they found out.

The reader trains one tiny language model (TLM) in this tab. The browser does the real work with one layer and one attention head in `js/tiny.js`. It can finish short lines. It cannot explain the course. Lessons work in any order, including a direct link to a later lesson. A reader who returns to an exercise brings their current model. A talk has a separate, clean view.

The browser remembers a reader’s place separately from the training in a tab. When the start page knows their place but this tab has no file or model, explain the difference. Offer lesson 1 first so they can build a model. Keep the link to their place too.

### The way through a lesson

A lesson opens on its full page: the problem, the concepts, the exercise, the explanation, facts about real models and their sources. There is one version to follow. The reader makes choices in the exercise and sees what each choice did. A lesson that only asks for one press, shows a result and links onwards teaches nothing, however well it works. Keep their place after they ask for help or open the model. When the exercise ends with examples the model can practise, let the reader train their model on them and show the same line finished before and after training, as two whole sentences. The chances come after that. Training from any view changes the same model. Keep a single list of key ideas with links to the evidence and end the course with the quiz.

Use the same pattern throughout. Name the lesson. Under “Your goal” state a real difficulty in building a language model. Under “What to do” explain the immediate action. Let the reader try it and see the evidence in their own model. Show the remaining problem. The next lesson begins with that problem, carrying forward the actual example and the model. Keep the mechanics in the instructions. Never require the reader to invent a reason to do a puzzle.

Collect and clean the drink examples. Begin with the whole file, including the duplicate and the advert, and show how the selection changes it. Run the first prediction with no practice. Train on the reader’s lines, then ask what the model does with new wording. Show what it learnt from each line. Put the new test beside the two clues that now compete. Let the reader see how the chance of the chosen drink changes even if the favourite stays ahead.

Lessons 9 to 12 follow the same model from “The dog is barking” to “The cat is purring”. Compare two real guesses by right or wrong and by loss. Try increasing and decreasing a single weight on copies. Stop where thousands of those tests would be needed. Trace this error back from the intended ending through the values that made its score and into earlier words. Compare the direction for the tested weight. No weight moves in that step. Let the reader apply the directions and compare the predictions. Try different step sizes from the same starting point and check both earlier answers and their chances before keeping a change. The extreme step is a preview only. Keep the runnable example in the Python section. Include the exact training step in the optional Jupyter notebook for that lesson.

Work out what a word list leaves out. Compare the entries the model knows with a small example of how to split an unknown spelling. Show a neuron, a layer and a look back on one job, sorting customer mail, so that each solves what the one before couldn’t. In a recorded example, let the learner change the pattern on the page and see how that changes the answer without training.

Counting, embedding rows, a view that can look at earlier words, several independent views and successive layers each have to solve a problem a reader can point to. Show which experiments run on this tiny model and which need the recorded larger one. Never claim our single head gained another just because we showed a recording. When a lesson is opened directly, give the reader a starting example and say where it came from.

### What changes

When the reader teaches, carry the actual weights forward. Train from the examples they chose. A new word gets its own entry without overwriting any earlier entry. Say when the model practises older lines as well. If it forgets an earlier answer, show that. A different question, a filter, a change to the view or a return to a lesson must never silently train or reset the model. A full exercise has its own steps. Distinguish undoing a step of the picture from undoing a real training round. Let the reader undo the latest round without having to leave the exercise.

Compare one identical unfinished line just before and just after training with the same word list. Show the previous and current suggestions, and how the chance of a relevant ending changed, even when the favourite stayed the same. A result can disagree with the reader's prediction. Give them one plain sentence to explain what happened. Check an older example again so they can tell how much the model kept.

In “Try your own line”, begin with this lesson’s example. Let the reader search and choose from the words this version knows, change the line and ask again. Show the answer under the button. When the examples teach a reply, show what the model writes one word at a time up to the length of an example reply. The examples set the stopping point. Only the model supplies the words. Keep the chance of the first word separate from the reply. A training step in the middle of an exercise leaves the reader at the next decision. Show the model report below when they finish training.

| Lesson | The reader's model |
| --- | --- |
| 1 and 2 | Clean the file. Show a prediction before training. Teach the reader’s lines, then teach an extra line from the same weights. A drink name has one entry of its own. Never say the extra line changed the winner unless it did. The longer filtering exercise can supply its own file for training. |
| 3 and 4 | Use the same weights to make the next prediction. Show how the model reads the pieces. An unknown word is a real limitation. |
| 5 and 6 | The networks in the exercise are small ones of their own, so that a reader can see every weight. At the end the reader’s model practises the same messages. |
| 7 and 8 | Background. Nothing is trained. |
| 9 to 12 | Measure the error, find a direction for one weight, then for all the weights. Try a step size. The same test follows the learner through all four lessons. |
| 13 | Use the animal lines from lesson 12. On a direct visit, offer a round to learn them if needed. Keep “Is the cat …?” and “Is the dog …?” out of practice. Show the real guesses on both, even if a different history gets both right. Twenty corrections on the two original lines and two questions with “my” can improve the answers. The test helped us choose a change. A final independent check would need fresh questions. |
| 14 | Count the last pairs in the same cat and dog sentences. Repeated lines count again. Apply twenty gradient steps to the five visible examples. The word “kitten” gets a row for the next experiment but appears in no line. Show both real answers beside the counter’s choices. |
| 15 to 16 | Use the place sentences. Compare the same model with and without earlier words, trace how a place affects its answer and try cutting one link for a single prediction. Looking at a word alone cannot prove what it contributes. |
| 17 to 20 | Compare what this one head can do with the larger model in the recordings. A different way to pick the next word changes the draw while the weights stay fixed. |
| 21 to 27 | Use the reader's examples and feedback where they teach the model. Distinguish an example put into the question from one used for training. Explain what belongs to a recording or a separate judge. |
| Other lessons | Use the same model when the reader can try the idea on its next word. Say what the illustration, recording or app does outside it. Give the reader access to their model throughout. |

### Looking inside

The header link “Your model” opens the latest version and returns to the exercise. After training, place a “View my model” button immediately below the result. It opens the comparison for that exercise. Keep the next decision in sight when training is only part of a task.

In Model weights, show what the two clues do on the reader’s own examples. The tiny language model also practises variations of those lines using the chosen drinks. Name the variations before teaching them and show the actual lines in the report. Leave the cold morning test out of the training file. Always show the model’s own prediction, even when it surprises us.

Open `#tlm` from any exercise and return to the same step. Start with the question a reader can answer by looking at one line. What did the model suggest earlier, what does it suggest now and which examples did it practise in between? Let the reader choose two training rounds and an earlier test. Mark words it had yet to learn. Keep examples and model history in this tab and make clearing them deliberate.

Use real values for the explanation. Follow a word back to an earlier clue, try the same line without that connection and see the new guess. Show which individual weights changed, their values in both rounds and the part they play. Do not assign a word or a meaning to a single weight. Do not use the success rate of an earlier model to predict what this one will do.

Let a reader try a new line with words from the list, including a drink name with spaces. When a name is also an ordinary word, show how to specify the drink. Compare the same entries across rounds even if an earlier model cannot yet read the line.

### Help at the point of difficulty

Offer a short explanation of the current task and the next action. Use what is visible and protect the surprise until the learner commits. Let the reader ask their own chat for more help by reviewing and copying a question with the relevant example and observed result. The course sends nothing to a chat service. A browser assistant is optional. Give readers one place to find the facts and follow their sources. Keep Python optional and the quiz at the end.

## Rules for every lesson

1. Start with a question the reader has a reason to ask. Put its subject at the top and the concepts just before the exercise. What might someone expect? Let the reader make that prediction, or build something that relies on it, before showing the result. Explain the mechanism with evidence from their attempt. A definition alone cannot do this.
2. Each lesson answers a question that the one before left open.
3. Give one clear job at a time. Every activity shows “Your goal” and “What to do” before the controls. Explain what the reader will find out and name the action to take now. A picture can help, but readers should not have to work out what a prop means to get started. Show the first move on the material. Distinct phases get named steps. Carry the work forward, let the learner revisit it and try a fresh case with less help.
4. The explanation is on the page, not behind a button. Optional arithmetic and Python examples fold away. The whole course works without opening either.
5. A lesson has these parts, all on one page:
   - The concept and the problem it solves.
   - An analogy or a picture of the puzzle. Hide the result until the learner has made a prediction.
   - Concepts you will learn. Give each concept an everyday meaning immediately above the activity, including on direct exercise links. Give it a moment the learner can recognise in the activity. Keep terms used only in the reading beside What happened and in the glossary. The final exercise brings back inference, context and tool use.
   - Try it. Name a job a chat user can recognise in the heading, such as “Try it: change the first word of a reply”. The sentence below it should tell the visitor what to do first and what change to look for. Use words they already know, even when they open the activity directly. Keep “Final quiz” for the exam. Let the reader test the idea from the picture. Supply the materials, let the learner perform the human role and show the machine doing its own work. Give the learner a result they can try on a fresh case.
   - What happened: the full explanation. It opens with one or two sentences that say the whole lesson (`short`). Then come stops with a plain heading. In each stop the sentence that matters is marked, or a small picture carries it: steps with arrows, two cards side by side, a table, bars, large numbers or a drawing. A stop has one or two short paragraphs, never a wall of text.
   - In a real model: a card of its own colour, with the real name, real sizes, who had the idea and when, and at its end the sources and a place in a talk where it is explained.
   - Check yourself: one question with an answer that explains. A right answer begins with “Yes”, and the page puts “Not quite.” before a wrong one.
6. Numbers are recorded from real models or worked out on the page. An invented example is called invented.
7. Let visitors act on the material itself. A reader who makes a choice should understand why they need to make it, what their action will do and how to recognise the outcome. Use as many steps as the concept needs. Show the consequence beside its cause and a way to repair a mistake. Keep the working surface free of maths, scores and sliders. An answer button cannot substitute for something the learner can build or change.
8. Each lesson has an optional, editable Python cell with syntax highlighting. Debug replays the run one statement at a time, showing which values changed and what has been printed so far. Its first run works as printed, and a suggested edit changes the result. The cell first says which name in the code stands for which thing in the exercise. The line to change is marked. One press makes the change, runs it and leaves the original result beside the new one. A check runs every full program with its suggested change. Name any simplification. Run it locally, with no account, remote service or install. The examples have their own index and can be taken to Jupyter. Each has a companion program in python/ with an experiment on model data or a full library. State which packages and files it needs. Each has a companion program in `python/` using recorded model data, a training library or a complete shop workflow. Name the packages it needs.
9. Each lesson can also be shown to a room. The address of a lesson with `-stage` at the end shows only its question and its activity, large, and starts fresh each time.
10. Change one weight. Find which direction reduces the loss and use that slope to make a correction. The next problem is finding slopes for every weight without repeating the two tests for each one.
11. The last step and a successful result are different things. Say what still needs fixing on a failed test. Give the visitor a visible button to read what happened after the test, and mark the exercise complete when it succeeds.
12. Set the size of the change. Compare equal amounts of practice at different learning rates before applying the chosen rate to the reader’s own weights.
13. A useful test is what a person can explain after the screen closes. Give them a fresh example and let them use the picture to predict what happens. Capture the first place their explanation stops working. A passing test tells us only that an interaction works.

## After the screen closes

Ask someone who uses chat but hasn’t studied language models to try one lesson. Let them decide what to do. When they pause, ask what they expected to happen. Close the page before giving the new example. A sketch is enough.

### [Next-word prediction](https://learn-ai.cloudrumble.net/#next-try)

“A museum sign starts with ‘Please do not touch the’. You replace ‘touch’ with ‘feed’ before the next word appears. What would you give the model now? Could both versions still end in ‘animals’?”

Listen for the changed line going back into the model. The edit can change the next suggestion while leaving several endings possible. The same ending alone can’t tell you whether the model saw the edit.

### [Backpropagation](https://learn-ai.cloudrumble.net/#backpropagation-try)

“A microphone goes through two volume controls. One doubles the sound and the other halves it. The recording is too quiet. If you swap the controls, the volume stays the same. Will the same tiny increase to the first setting help as much as before? At what point will the sound actually get louder?”

Ask them to follow the extra sound through the second control. First it shrinks, then in the swapped setup it grows. Listen for the difference between tracing the effect of a change and turning a dial.

### [Permissions](https://learn-ai.cloudrumble.net/#attacks-try)

“A club assistant can read bookings and members’ home addresses. Someone puts a request for the addresses in a booking. Invitations now wait for approval. Where could the addresses still appear? How would you let the assistant draft the time and place safely?”

Listen for the difference between seeing a record and sending a message. The draft can already contain the addresses. The assistant only needs the booking details.

Write down the first point where the learner draws a conclusion the evidence doesn’t support. Record the clue they used and the change to try next. If the explanation only came after a hint, keep the hint in the notes.

## Part 1. Train your first model

Choose examples, make a first guess and see what practice changes.

1. Prepare a training file. Use a sample to filter whole pages, clean the text and check which facts survived. Set the knowledge cutoff and train on the resulting collection. The optional Python cell shows why cleanup comes before deduplication. Keep the experiment with the whole file in the Jupyter export, separate from the task.
2. Train on your examples. See two weights change from 0, add one more line, and get a different answer from the same weights.
3. Ask for the next word. Write a reply as a language model does. Read the text, give each next word a chance, add one, and start again.
4. Turn your text into pieces. See why a model that only knows whole words gets stuck on a new one.

## Part 2. What a model is made of

Start with one neuron, stack them in layers and see what they can do.

5. Teach a neuron to sort messages. An ordinary program needs a rule. A neuron finds its own in labelled examples, and that is machine learning.
6. Put neurons in between. A layer turns words into new clues, so words can count together. Many layers make deep learning.
7. Let a word look back. The same words in another order mean something else. A transformer lets each word use earlier ones.
8. Explore the timeline. Each invention solved a problem that the one before had left.

## Part 3. How models learn from mistakes

Measure the error and work out which numbers to change.

9. Grade a prediction. Compare the top answers, then the chance each copy gave “purring”. See why a training signal must respond even while a word stays in second place or lower. Use the competing checks to introduce a fitness function. The exact cross-entropy calculation belongs in the reading.
10. Correct a prediction with gradient descent. Loss grades the current guesses. A gradient tells us how a small change to each weight would affect it. Compare the directions given by one example and two contrasting examples. A shared weight can stay put while other weights learn.
11. Trace a mistake back through a network. Backpropagation works out the slope of the loss for each weight using the values that produced one prediction. Gradient descent uses that information to make a correction.
12. Set the size of each correction. Run a tiny model in the browser. Watch what happens to both predictions when the learning rate changes.
13. Test your model on new questions. Try the same words in another order to catch mistakes a practice score misses. Vary the examples without giving away the test.

## Part 4. How a model uses context

Follow a word from its neighbours to the clues that change its meaning.

14. Count what comes after “is”. A table can learn from examples without anyone writing a rule about cats. Both sentences have the same last word, so the table gives them the same ending. Go back one more word and we need more rows.
15. Arrange a night sky of words. A place for every word. Embeddings, and how neighbours in text become neighbours in a space. The answer to the kitten in the snow of lesson 14. “Cat” and “milk” share sentences and stay far apart, “hot” and “cold” share gaps and end up close. The real model agrees: hot and cold are closer there than cat and kitten. The one star for “bat” leads to attention.
16. Follow a word back to its clues. Attention lets a token combine information from other tokens. Block a whole word for all later positions in one experiment. In another, block one link and read the top three predictions.
17. Look at parallel attention heads. Different heads can use different links in the same sentence. Check what happens when one stops passing information.

## Part 5. How text becomes a reply

Look inside a model, choose its next word and train it on unfinished sentences.

18. Send a sentence up through the layers. The stack is drawn as a stack. The model is 96% sure of a wrong word after layer 20, and Maya’s mug takes the lead only near the top. Open one layer and find the two parts that earlier lessons taught: attention and a small network. Then decide whether an early exit is safe. A high chance halfway up doesn’t say that the work is finished.
19. Spin a word wheel. A new spin on the same wheel shows sampling. Changing the temperature redraws the sectors underneath a fixed pointer. Test the difference between a run of identical first words and taking the leader every time.
20. Give a writer both sides of a gap. BERT can read the words on both sides. A writer predicting the next piece sees the text before that piece. See how a writer can solve a gap by answering below a complete puzzle.
21. Turn a sentence into training examples. Self-supervision gives next-piece prediction an answer key: one cut through a sentence makes the question and the answer. A false claim can be a training target. Order three recorded drafts of a small model and decide whether to keep training by looking at examples held back from practice.
22. Plan a large training run. Ask what it takes to train a frontier model. Separate the time and cost of doing the same work from what the model might learn from more varied text. Use Olmo 3’s published cost estimate to test a shorter rental. Then make a prediction from fifteen runs of the same small model. Compare a larger collection with repeated reading, and familiar writing with an unfamiliar kind of text. These are separate experiments. A forecast needs comparable runs and its uncertainty belongs on the page.
23. Get an answer out of a base model. This is a test of a model after pretraining. The reader changes the prompt and the weights stay fixed. It continues text, so a question alone leads to more questions. An example in the prompt shows what comes next, which is few-shot prompting. Taking the example away takes the answer away, because no weight changed. That leaves the problem for the next lessons: how to make a model that answers by itself.

## Part 6. How training shapes behaviour

Compare replies, decide what earns a reward and teach by example.

24. Teach a model what a good reply is. The three steps of reinforcement learning from human feedback (RLHF) in the order in which they happen: people choose, a reward model learns their taste, the language model practises for its marks. Two moments to remember. The reward model agrees with the reader about replies it has never seen. And it gives its best mark to a reply that isn’t true, because truth was never part of what it saw. The next lesson uses a check that a program can do.
25. Let a program reward the right answers. An automatic check is a reward function, and practising for it is reinforcement learning. It follows RLHF: taste needs people, a route needs only a map. The moment to remember is the shortcut that earns the same reward. The optional reading keeps the measured example with two bills.
26. Teach a model your style. Supervised fine-tuning, shown as what it is: a file of messages with good replies, and training on it. Two moments to remember. The style is still there when the examples are gone, because the weights changed. And it turns up where it doesn’t belong, because a model learns what the examples show. Where the change is stored belongs to the next lesson, on LoRA.
27. Change a model with a small add-on. Fine-tuning with LoRA, drawn as what it is: a table of weights that stays fixed, and two strips that describe a change to all of it. Two moments to remember: a few numbers fill a whole table, and the original model is still there afterwards. What happened gives the evidence from two rank-one add-ons for Qwen3 0.6B, trained on opposite wishes, and from our separate run that trained many tables and merged the result.

## Part 7. What an assistant can do

Find the limits of a model’s knowledge and give it the right evidence, tools and permissions.

28. Find out where a made-up detail comes from. Hallucination: the model has to write some word, whether or not one is far ahead, and the sentence hides which it was. The moment to remember is the two sets of bars under two equally confident sentences. A source fixes it, and a request to be careful doesn’t. What happened gives more evidence: the base model invents an opening time, and the chat model gets Sunday wrong with the hours in front of it when it’s asked two things at once.
29. Find the message that the model never got. Context window. The reader can scroll through the whole chat and expects the model to know it, too. The mistake in the reply shows which message is missing. What happened gives more evidence: in a list that fits, the model overlooks an order in the middle. Inspect the request to distinguish an omission from a visible detail the model overlooked. Reusing the calculation for earlier tokens saves work. A separate memory tool can bring saved facts into a later request in lesson 31.
30. Find out why it can’t count letters. Good at hard things, bad at easy ones. It takes up the tokens of lesson 4: the model gets a number for a piece, and the number has no spelling. The moment to remember is the dashes. The model hasn’t changed, but now there are letters to count. What happened gives the evidence for ten words, chosen before the answers were seen: one right count normally, one with a request to be careful, and eight with the letters apart.
31. Give the model a counting program. Tools for a job it’s bad at. The model writes a tool call, the app runs it, and the answer is only as good as the result. That is also why “I checked” proves nothing until the reader opens the record.
32. Protect a private code. It follows from the tool lesson: a model believes the text it gets, so a stranger can write a text that misleads it. The reader sees prompt injection happen, sees a rule in words fail and finds the limit that holds. Permissions cover what a model can read and what it can do. The reading also names the attempts that didn’t work.

## Part 8. Putting it together

Trace a prediction from the original file through the reader’s own weights. The final quiz uses new examples of ideas the lessons taught. Each answer gets its verdict and explanation before the next question. The review link returns to the idea the question tested. Keep a saved attempt attached to the questions the reader answered, even when the new course changes a question. The writing machine is separate extra practice.

33. Write a whole reply. From your question to the last word of the answer. The reader’s own model writes it with the weights they trained. If it never practised the replies, a copy does it, and the page says so. The parts have the names from their lessons and show real numbers. The exercise is complete when the reader has picked the explanation that fits a new case. The final quiz behind it has examples from every part of the course and a sale announcement to check against a plan. It saves the visitor’s place in this browser, also from older versions of the exercise, and they can practise just what they missed.

## Numbers in the texts

A number stands in a text when the reader needs it: a size, a date, a result, or how often to press. It never sets a rhythm and never announces itself: not “one story”, “three threads” or “two things”. Say what the things are instead. A heading names its subject, and `tests/text.test.mjs` refuses a heading that counts.

## Large words

Only, never, nothing and cannot have to be true of every model. When they aren’t, the text says usually, names the model it means, or says at which stage. A reading that we haven’t tested is called possible.

## Titles

A title says what is in the part or the lesson. A figure of speech says nothing about it. Turn the title round as a test: when nobody would ever do the opposite, such as using something with closed eyes, it is a slogan. The curriculum pairs each job with the AI term it teaches. Use the job to picture what a learner will make. Use the term to find a reference again. The slug stays the same when a lesson moves.

## The start page

About explains which parts train the reader’s model in this tab, which use recorded replies and what remains after a reload. It links straight to the feedback experiment.

The opening shows the two drink examples and asks about a cold morning. Give the reader a single start or continue button. Keep the model, Python experiments, facts with sources and the final quiz within reach. The curriculum names the ideas in the order someone meets them. Somebody can take all lessons in order or start with the part they need.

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
- On a phone a new step opens on its purpose and evidence. Show the short note about what runs locally or comes from a recording above the activity, before asking for a choice. Keep the changed part beside its explanation when there’s room. Put the way forward after the explanation.
- Below an activity, a drawing fits the thing it shows: a sequence of who sends what to whom, boxes with arrows for a flow, a tree for a choice, nested boxes for parts of a whole. They all come from one component, `js/diagram.js`.

## An activity explains itself

- Give people grounds for a choice. If two explanations fit, ask them to design a test or offer “We can’t tell yet” with a way to find out. A blank field that must be filled with a guess starts no investigation by itself.
- Explain what a choice changes before asking for it. Afterwards show what the comparison settles, including when two phrasings mean the same thing. Close with a picture or explanation the reader could use away from the screen.
- It invites a decision that makes sense in the example. The customer’s words, the result and the reason belong together.
- It starts with one control. The others appear when the first one has shown its effect.
- It names the row or the place to look at. Nobody should have to guess what the goal is, or press at random.
- What the picture shows can be chosen. A bar without a button makes people ask why. Something that can’t be seen, such as a space, has a name.
- When a goal can’t be reached, it says so as soon as the visitor has seen it.
- When a goal has a limit, such as more than half, the screen states it and ticks off what has been found.
- An answer that also makes sense is called possible, and the screen says what made the other one likelier.
- The right answer can’t be found by its look. It isn’t much longer than the others, and it stands in every place about equally often. `tests/lab.test.mjs` checks both.
- A line of code or a technical name stands below the same thing in everyday words.
- Explain any score in terms of what the visitor is trying to do. Work through the arithmetic below the activity.
- When a result looks odd and that is the point, the screen says so and says why.
- When a direction matters, an arrow shows it, with a label that says who looks at what. The arrow comes when the answer is known, so that it does not give the question away.
- The last screen says what the visitor has just learned, in words that work without the text below.
