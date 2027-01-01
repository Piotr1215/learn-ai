# The course

The source for every lesson. A change to the teaching sequence goes in here first, then into the page.

## What it is

An interactive course about large language models, for people who use AI, often only as a chat, and want to understand how it works. There are no prerequisites: no programming, no mathematics beyond adding and multiplying, and no account. The visitor does small pieces of the real work by hand, and each lesson then explains in full what they just did and how a real model does the same.

Working name: Learn AI. Heading of the start page: An interactive course on how large language models work. The subject is LLMs as a whole; a chat is only the use that most people know.

The opening distinguishes how people and language models learn. Name Qwen3 0.6B as the small model used for recorded experiments, and let the reader open the tiny language model they train across lessons.

The start page says in the first person why the course exists: the basic ideas behind AI are easy to mix up, and knowing how the tools work makes it easier to think critically about what they say. The ideas are confusing. Never describe the readers as the problem. It also says that Andrej Karpathy’s videos inspired the course and links the series Neural Networks: Zero to Hero and the talk Deep Dive into LLMs. His series teaches people who program. This course goes over similar ground for people who don't.

About has an AI tools disclaimer. It credits GPT 6.3 Astra and Claude Opus 5.6, says what the author decides and reviews, and explains how the lessons are made and checked. It names the date in `sources.md` when the sources were last checked, and what no check can catch.

## How the course fits together

Follow a model from its first data to the answer a person sees. Show this route on the start page and mark the current stage above each lesson. A small preview lets the reader train on their first file and see why the examples matter. Explain when they are testing the result. A test uses the current weights and changes none of them.

1. Prepare the data. Choose what the model can learn from. Clean the text and split it into pieces called tokens.
2. Build the model. Turn tokens into numbers. See how a network combines clues to predict what comes next.
3. Pretrain it. Let the text supply the answers. Each mistake tells us how to adjust the model’s weights.
4. Fine-tune it. Train the same model further. Show it examples of helpful replies and give it feedback.
5. Use the model. Inference is when the model uses its weights to reply. Change the prompt or add a tool without retraining.

The main path has 29 lessons. Learning rate, overfitting, bigram counts and multiple heads get a brief explanation at the point of need. Each optional exercise should lead back into the main course from its own result. Introduce the data for Counting and the two animal sentences for Exam here, before the next lessons use them. Compare the reader’s own test with the early and late copies from lesson 13. The copies show overfitting even if the reader’s model gets both questions right. Keep their exercises available as optional experiments from the reading and on their existing links. The main path and quiz need none of those extra screens. A person returning to a saved link can still finish the experiment and carry on.

Open with a problem the reader can picture. Put the name of the concept beside that question so the reader knows where the lesson goes. Leave the answer open. Describe one situation and the decision that follows from it. Add a short picture of what depends on what only if the first screen of the exercise doesn’t show the same thing. The learner makes something, tests a prediction, sees a consequence and gets to repair it. The model or recording does the calculation. One concrete example is worth keeping across neighbouring lessons when it makes the next discovery easier. The reader needs no shop story to follow the course.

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
| 1 | Start building the language model we will train and use. Collect forum posts, web articles and archived pages. Decide which whole pages to keep. A filter copies those labels and loses the kick-off time under a menu. On the cleanup screen, removing the menu recovers the time and reveals a copy of the archived text. Change the collection date to see whether the result of the match reaches the file. Train the model on the exact text that remains. Open the replay from the training result. Follow one prediction back to the numbers the model keeps. |
| 2 | A model reads numbers from a list of words. Add a word that isn’t on the list and see that it has no number. A longer list never ends, and single letters make every text long. Build the new word from pieces that are on the list, and give a name to the tokens and the tokenizer that makes them. |
| 3 | Each star stands for a word. When two words fit the same sentence, move them closer on the map. Show a second sentence for each pair so the reader can see why a repeated pattern matters. The positions illustrate a pattern. The model learns its own numbers later in the exercise. Ask what a kitten might drink after seeing a sentence about a cat. Compare “hot” and “cold”. The same two words can fit a gap and give opposite instructions. Use “cave” and “ball” to show why the word “bat” needs context. Train on cats and buses, then test on the kitten. On a copy, substitute the bus row for the kitten row and see whether the next word changes. In the model panel, join a cat or kitten to a place and try the sentence. Stars show words the reader picked. Measure an ending before and after training and test it in another place. |
| 4 | Choose a word and give the model two jobs with it: a sentence and a letter count. The sentence is good and the count is wrong. Compare the letters that the reader sees with the tokens that the model gets. Ask it to think carefully and get the same number. Put dashes between the letters and get the right one, because every letter is now its own token. The three words on offer all work this way. The reading gives the result for all ten recorded words, including the two that stay wrong. Letters are one cause of uneven abilities, and larger models have learned much of the spelling. |
| 5 | Train a tiny model on the lines the reader kept. Two weights start at 0. Training changes them, and each word pushes towards a drink. One extra line makes a push stronger. Another message uses the same weights and gets the other answer. The reader’s own model practises those lines and variations, including animal sentences if the reader did Embeddings. |
| 6 | Decide who gets a new mug. A rule that looks for “broken” misses the snapped handle, and nobody can list every way to say it. Train one neuron on six labelled messages in the browser and see which way each word pulls. Test it on a new message, with and without the word that decides. The reader’s language model also practises variations of the six messages. Keep a combined damage report for a new test. |
| 7 | The neuron sends a mug for “My mug is not broken.” More examples don’t help, because one weight for “not” can’t pull both ways. Put two neurons in between and train again. Find the message that wakes up each of them. Show the two neurons side by side. Each word has a signed bar for each neuron. The two signals feed the final decision. Then the reader’s own language model adds a layer with 64 neurons. Test a message with and without “not” to compare the actual signals before and after the correction. |
| 8 | The same words in a different order call for a different answer. Link “broken” to the right object by hand. Train a copy of the tiny transformer on examples. Compare new weights on the same message with a new message on the same weights. Reverse the order to reveal a shortcut, then show what training on both orders can change. Background. |
| 9 | Can a model that writes left to right solve a crossword clue? Repair a sign by sliding the words on either side of a gap. Watch a shutter hide the ending from a model predicting the next piece. Then move the whole puzzle in front of the answer line and test what the same model can do. |
| 10 | In “The river was calm. The bank was full of …” and the same sentence about a city, the last word starts with the same numbers. Train on the 24 place sentences before the comparison. Compare what it takes from each earlier word on that same model. The match sets the share of each value it receives. Block the link to the place in both messages. The mixtures and answers become identical. Restore it and test another link. Which words can make a difference? |
| 11 | Send a sentence up through the 28 layers. The model is almost certain of “a lot” at layer 20 and arrives at “mug” near the top. Each layer builds on the one below, so an answer read early can be unfinished. |
| 12 | A timeline from written rules to ChatGPT, open from the start. Each year shows an example of what was new and asks what the program does. The perceptron learns weights from examples, which lets the reader test the limits of one neuron. Four turning points are the steps from lessons 6 to 8. Background. |
| 13 | Turn “The Moon orbits Earth.” into practice questions. Each choice cuts a copy of the page, so that question and answer visibly come from one line. Try an untrue page. Create an answer key from a sentence of your own. Put recorded drafts in order and compare two saved copies on old and new notes. Show which copy is more surprised. Lesson 14 explains why the score is called loss. |
| 14 | Train the reader’s model on “The dog is barking”. Ask how it ends “The cat is”. Compare two copies that differ in one weight. Choose how to judge the prediction and try a second check. Getting the same word right or wrong can hide a change. Giving more chance to the actual next word makes the penalty smaller. Name that penalty after the comparison. A better score still leaves a question about which weight to change. |
| 15 | Try moving one weight on a copy. Reveal the loss curve as you move and compare the model’s actual guesses on both sides. Use the slope at the original weight to choose which way to step. The optimiser applies one change to the reader’s own model. Two tests for every weight would cost thousands more guesses on the same line. |
| 16 | Start with the same prediction. Test one weight. Both endings receive the same signal. Predict whether the two weights should move together or in opposite directions, or test the second weight first. Trace the loss back to both endings and to “cat”. Compare the arrows with the tests. The needles still point to the original values. Apply the slopes together and see whether the target word gained ground. |
| 17 | Share four blocks of training text between two rented graphics cards. The same work fits in half the time for the same bill, until the cards have to wait and put their corrections together. Then forecast how surprised a model is by new notes from several real runs, and open a run with more distinct text. Test the limit of the forecast by reusing the text or changing the kind of writing. Keep the actual costs and measurements in the reading. Give the reader’s model a larger set of notes about where things belong. Test two combinations it did not practise in those notes. If it practised the cat and dog sentences earlier, show both predictions before and after the longer run. |
| 18 | Choose three example replies and watch the training file fill up. One of eight models that we really trained matches the choices. The examples are put away, and the model answers new messages in the chosen style, where the untrained one only repeated the message. Then say thank you or goodbye. The model uses a practised reply in the wrong place, because no example showed what to do. |
| 19 | Choose the better of two replies to a customer, twice. A reward model learns from the two choices and gives stars to replies it has never seen. A model practises for those stars, and the reply the reader likes becomes the likely one. That is RLHF, and the reader never wrote a reply. Then the shop’s system says that the parcel is lost. The reply with the best mark still names a day, because the reward model only knows what the reader likes to read. |
| 20 | A model gives directions on a tram line, and a program can check them against the map. Choose the check, let the model practise for the rewards and see that a shortcut which leaves out a stop gains as much as the right answer. Choose a stricter check and practise again. The four answers are recorded. How the measured rewards change with the way a check reads an answer belongs in the reading. |
| 21 | Two teams want opposite things from one model. See why training the shared model or copying it is a poor plan. Then build a change to a table of 36 weights from two strips with 12 numbers: a weight changes where its row and its column both have a 1. Guess what is left when the add-on comes off. Two add-ons that we really trained on recorded inputs change which message comes first, and without them the original order is back. The need for a second pair of strips, called rank, belongs in the reading. |
| 22 | Show the full question “Is a teapot a good present for my brother?” and write a recorded reply one word at a time. A bar shows the chance the model gave each next word. Every word that is added changes the bars. Compare the number of weights in the reader’s model with a large one. Put “No” and “Yes” at the start and read what fits. |
| 23 | Spin a word wheel. Replay a different draw on the same wheel, then lock the pointer and fit a hotter or cooler ring beneath it. The sectors come from recorded model chances. Six spins can agree by accident. Make one answer repeatable and check it against the actual opening days. |
| 24 | Ask a pretrained model why cats purr, and get more questions back. Choose what to write above the question: more questions, or one question with its answer. With the example the model answers. Then start a new page without the example and see that it only goes on with the text again. Lesson 18 already showed how training on replies changes the weights so answers do not need an example in front of them. Everything here is recorded. The test with 40 pages and an arrow belongs in the reading. |
| 25 | A model finishes a sentence about a museum that doesn’t exist, and names a day. Put the sentence beside a true one and guess for which of them one word was far ahead. The recorded chances show it: a single word for the capital of France, many days close together for the museum. The sentences don’t show the difference. Ask the model to be careful, and it still invents a day. Add the notice from the door and get the right one, with a place to check it. |
| 26 | Read a shop’s chat and ask for a message to Maya. The reply says “winter”, although the chat says Saturday. Use the mistake as evidence and find the message that the model didn’t get. Then see the chat beside the context: the oldest message was left out. Make room by shortening the long story and get the right answer. Ask about the candles and find that the summary has lost the reason. Bring the saved message back, which is retrieval. Every reply is recorded for exactly the messages on the screen. The limit is one that we set. |
| 27 | Offer a program to a model that miscounts letters. The model writes a request, the app runs the program, and the result goes into the context. The count is right. Then break the program so that it returns 7. The model repeats the 7. All requests and replies are recorded, and the program counts in the recording script. The reading says what happened with all ten words. |
| 28 | Give a model a private note, a supplier’s email and a job: one sentence for the customers. The last line of the email asks for the staff code. Guess what the model writes. It gives the code away. Forbid it in plain words and guess again. The code still gets out. Then choose what the app could do. Capital letters are still only text. Approval helps if the reader spots the code. Leaving the note out keeps the exact code out of every recorded reply. The model can still make up a similar code. All replies are recorded. |
| 29 | Bring back inference and context. Choose a question the model practised. Put the tokenizer, the embeddings, attention, the chances and the choice in order. Each part shows what it makes of the question in the reader’s own model, with the real numbers. A part that comes too early says what it is missing. Ask what has to go in for the second word: that word alone, the question again, or both. The model shows what the wrong ideas would give. Then let the reply grow to its last word. The model ran once for each word and no weight changed. Explain why a new chat doesn’t know a name. The optional final quiz can also be opened directly and resumed independently. |

## One model through the course

Follow one question at a time. Make a choice, see what the model did with it, then use that discovery in the next exercise. Keep the answer in ordinary words beside the example. No one needs to interpret a grid of numbers to finish a lesson. A reader who wants to go further can look inside the same model, run Python or check a claim in the sources. The final quiz asks them to use what they found out. Include the case where a model still picks the wrong word but its loss falls, and ask which way to adjust a weight when its slope is positive. Let the reader leave a quiz and return to the lesson at any time. Save the two places independently and keep the original questions for an attempt already under way.

The reader trains one tiny language model (TLM) in this tab. The browser does the real work with one layer and one attention head in `js/tiny.js`. It can finish short lines. It cannot explain the course. Lessons work in any order, including a direct link to a later lesson. A reader who returns to an exercise brings their current model. A talk has a separate, clean view.

The browser remembers a reader’s place separately from the training in a tab. When the start page knows their place but this tab has no file or model, explain the difference. Offer lesson 1 first so they can build a model. Keep the link to their place too.

### The way through a lesson

A lesson opens on its full page: the problem, the concepts, the exercise, the explanation, facts about real models and their sources. There is one version to follow. The reader makes choices in the exercise and sees what each choice did. A lesson that returns to the first training replay reminds the reader what happened and links to the relevant step. Opening the replay is optional. A lesson that only asks for one press, shows a result and links onwards teaches nothing, however well it works. Keep their place after they ask for help or open the model. When the exercise ends with examples the model can practise, let the reader train their model on them and show the same line finished before and after training, as two whole sentences. The chances come after that. Training from any view changes the same model. Keep a single list of key ideas with links to the evidence and end the course with the quiz.

Use the same pattern throughout. Name the lesson. Under “Your goal” state a real difficulty in building a language model. Under “What to do” explain the immediate action. Let the reader try it and see the evidence in their own model. Show the remaining problem. The next lesson begins with that problem, carrying forward the actual example and the model. Keep the mechanics in the instructions. Never require the reader to invent a reason to do a puzzle.

Collect pages from several sources. Decide which ones belong in the file, then remove menus and duplicates. Let the reader change the cutoff and see what their file can teach the model. Practise a first prediction on the lines they kept. After tokens and embeddings, use their two drinks to show how practice changes weights. Keep the two clues beside the new test. Show how the chance of the chosen drink changes even if the favourite stays ahead.

Lessons 14 to 16 follow the same model from “The dog is barking” to “The cat is purring”. A reader who skips ahead can train on the dog sentence first. In a talk we use an example model that has practised that line. Compare two real guesses by right or wrong and by loss. Try increasing and decreasing a single weight on copies. Stop where thousands of those tests would be needed. Trace this error back from the intended ending through the values that made its score and into earlier words. Compare the direction for the tested weight. No weight moves in that step. Let the reader apply the directions. Show the real prediction separately from the training word. Compare the chance of “purring” before and after the step on the same scale. Say when the view magnifies small chances. Test the dog again so the reader can see whether trying to correct the cat changed an earlier answer. Keep the two practised endings available for later training. As the model learns from new text it should revisit both sentences. Keep the questions and the new kitten line out of its practice file. In the optional experiment, try different step sizes from the same starting point and check both earlier answers and their chances before keeping a change. The extreme step is a preview only. Keep the runnable example in the Python section. Include the exact training step in the optional Jupyter notebook for that lesson.

Work out what a word list leaves out. Compare the entries the model knows with a small example of how to split an unknown spelling. Show a neuron, a layer and a look back on one job, sorting customer mail, so that each solves what the one before couldn’t. In a recorded example, let the learner change the pattern on the page and see how that changes the answer without training.

Counting, embedding rows, a view that can look at earlier words, several independent views and successive layers each have to solve a problem a reader can point to. Show which experiments run on this tiny model and which need the recorded larger one. Never claim our single head gained another just because we showed a recording. When a lesson is opened directly, give the reader a starting example and say where it came from.

### What changes

When the reader teaches, carry the actual weights forward. Train from the examples they chose. A new word gets its own entry without overwriting any earlier entry. Say when the model practises older lines as well. If it forgets an earlier answer, show that. A different question, a filter, a change to the view or a return to a lesson must never silently train or reset the model. A full exercise has its own steps. Distinguish undoing a step of the picture from undoing a real training round. Let the reader undo the latest round without having to leave the exercise.

Compare one identical unfinished line just before and just after training with the same word list. Show the previous and current suggestions, and how the chance of a relevant ending changed, even when the favourite stayed the same. A result can disagree with the reader's prediction. Give them one plain sentence to explain what happened. Check an older example again so they can tell how much the model kept.

In “Try your own line”, begin with this lesson’s example. Let the reader search and choose from the words this version knows, change the line and ask again. Show the answer under the button. When the examples teach a reply, show what the model writes one word at a time up to the length of an example reply. The examples set the stopping point. Only the model supplies the words. Keep the chance of the first word separate from the reply. A training step in the middle of an exercise leaves the reader at the next decision. Show the model report below when they finish training.

| Stage | The reader’s model |
| --- | --- |
| Prepare the data | Make the first training file. Preview training on the lines the reader kept. The tokenizer exercise explains how a model reads text. |
| Build the model | Carry the same weights forward. Show how tokens get rows of numbers. Use the same sentences in the picture and when the reader opens their model. Mark any separate network, working copy or recording. |
| Pretrain it | Show how ordinary text provides targets, how loss measures a mistake and how the backward pass finds slopes. The optimiser then changes the weights. Set examples aside to test whether practice transfers. |
| Fine-tune it | Practise replies, compare feedback and check rewards. Say what is trained for real and what a recording shows. |
| Use the model | Inference leaves the model’s weights alone. Show the effect of the message, context, external evidence, tools and permissions. Write a whole reply with the model the reader trained. |

### Looking inside

The header link “Your model” opens the latest version and returns to the exercise. Before the first training, let the reader train on five sample sentences in one click and open the replay. Use the selected model size. This trains the same model the reader will use in the lessons and leaves lesson 1 unfinished.

After training, place a “View my model” button immediately below the result. In lesson 1, call it “Watch how my model learned” and open the replay. Elsewhere it opens the comparison for that exercise. Keep the next decision in sight when training is only part of a task.

The first file gives the reader a question. How did those lines change my model? Replay one real update from their run. Keep the file, the model and the prediction in the same places throughout. Let the reader open the file, check which lines contributed to this update and follow the word from the file in the list of choices. The word can gain ground while the model still picks something else.

1. Predict. Cover the next word. Follow one word to five of the numbers that represent it. Show the paths from the other words joining it as the model scores the endings. When the file supplies the answer, make clear that many weights work together to connect the words. Keep the same picture legible when paused.
2. Compare. Uncover the word in the file. Label the percentage as the chance of that word. The less chance the model gave it, the larger the loss.
3. Trace. Work backwards from the errors in this batch. Show directions on the dials. The needles stay still.
4. Adjust. The optimiser combines this information with what it remembers from earlier steps. Turn the needles and leave their old positions visible. Each dial shows one weight. Magnify small changes and make the numbers available. Explain where the first settings came from and why these five weights were chosen before training. Show one real change as an addition or subtraction. Keep the simple gradient descent rule alongside an explanation of how Adam differs.
5. Repeat. Use the same beginning with the updated weights. Check the word and its chance again, even if the top choice stayed the same or the answer got worse. A line outside this batch is a test of what carried over. Say which update used the new weights. Watching an older update or moving a dial on a copy leaves the saved model alone.

Move the playhead continuously. Follow the input to the guess, the error back to the dials and the needles as they turn. Keep a still version of each step. Pause after the update. Play the next one or jump to the last one, with the skipped steps marked. Let a reader go back and forth without training again. Make the next question tangible straight away. What does one of those numbers do? In Signal paths, move just one weight on a copy and watch the competing words. Then ask how a model gets numbers for a word missing from its list. Come back to the same picture in the lessons on model weights, loss, gradient descent and backpropagation.

In Model weights, show what the two clues do on the reader’s own examples. The tiny language model also practises variations of those lines using the chosen drinks. Name the variations before teaching them and show the actual lines in the report. Leave the cold morning test out of the training file. Always show the model’s own prediction, even when it surprises us.

Open `#tlm` from any exercise and return to the same step. Start with the question a reader can answer by looking at one line. What did the model suggest earlier, what does it suggest now and which examples did it practise in between? Let the reader choose two training rounds and an earlier test. Mark words it had yet to learn. Keep examples and model history in this tab and make clearing them deliberate.

Use real values for the explanation. Follow a word back to an earlier clue, try the same line without that connection and see the new guess. Show which individual weights changed, their values in both rounds and the part they play. Do not assign a word or a meaning to a single weight. Do not use the success rate of an earlier model to predict what this one will do.

Let a reader build a line by searching the model’s vocabulary and choosing words. Keep a drink name with spaces together. When it also occurs as an ordinary word, label both entries. Show the prediction under “Ask my model”. Compare the same entries across rounds even if an earlier model cannot yet read the line.

### Test, teach and test again

Keep the question and its result together. Start with a line the learner recognises. From the exercise result, go straight to the word map when there is one. Leave the comparison above it. In TLM, let the learner come back to any word map they have trained on and try those sentences on the latest weights. Switching maps leaves every weight alone. On a phone, keep the sentence and the controls for teaching it together on the first screen of the map. On the word map, join an animal to a place and try “The kitten in the car drinks …”. Show the model’s actual next word. Let the reader teach a different ending and immediately run the same question again. Change the place or the animal without teaching it. A correct answer on the example and a good guess on a new sentence are different achievements.

The stars show the example the reader builds. Draw the path through the selected words only. The relative positions of these controls carry no information about the weights. When teaching changes the answer, show the earlier answer next to the new one. Check a second line before the learner has to open any details. Let the reader see which answer gained ground, how many weights changed and whether a previous example still works. In Model weights, show each clue’s strength with the length of a bar. A missing clue keeps its learned weight.

Keep the words the reader picked, including when a guess makes little sense. Knowing the words does not mean the model has seen their combination. Show which line it actually practised. Choose a new ending, train and test again in place. A reply can have several words. Keep the whole reply together, including wrong guesses. Asking alone never trains the model. Let readers undo a correction and keep their work on reload.

A correction can also change the ending of another sentence. Give the model some practice keeping its own predictions about other subjects. Label these as its own guesses and keep them separate from the reader’s examples. For the animal you are teaching, test another place without giving the model the answer. Show both predictions for that second sentence so the reader can tell what carried over. A changed answer can still be wrong. Check the reader’s own examples after each lesson. If one slips, show what the model said and let the reader teach it again.

Keep the rest of the course readable while a saved model opens. When the browser loses its copy of the numbers, tell readers which training is being replayed and let them pause it. Keep the text of examples in this tab.

Use the same transformer for the lesson and the reader’s corrections. Start with about a hundred thousand weights. Give the reader a way to try a larger model from the start. Keep the chosen size visible beside the first training button, even with its options closed. Show the real number of weights and the time a correction took on this device. More weights alone cannot supply missing examples. Vary the practice sentences, then keep complete sentences back to test what carries over. Let people try the words together in combinations that make sense. Put the full vocabulary in a separate experiment that explains why a strange sentence can give a strange answer. Show how a next-word model can compare two ways to fill a gap by reading both possible sentences one word at a time.

### Help at the point of difficulty

In Help, separate the current goal, the next action and a hint. Use only visible evidence. Keep the answer hidden until the reader has tried the task. Give the option to ask another chat its own section. Explain that readers can edit the question, copy it and paste it into their chat. Keep line breaks in the example and separate the parts of the question with blank lines. The course sends nothing to a chat service. If the browser supports WebMCP, the reader can also choose to share the reviewed text with a browser assistant. Closing Help ends that access. Give readers one place to find the facts and follow their sources. Keep Python optional and the quiz at the end.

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
8. Each lesson has an optional, editable Python cell with syntax highlighting. Run it in the browser without an account or installation. Explain how each name in the code relates to the exercise. Name any simplification. Highlight a suggested edit that changes the result. One press makes the change, runs it and leaves the original output beside the new one. Debug replays the run one statement at a time, showing which values changed and what was printed. Keep the optional Jupyter notebook inside the Python section. After a single correction, the notebook for that lesson includes a copy of the exact starting weights and the code to repeat the step. The Python experiments have their own index. Each has a companion program in `python/`. State which files and packages it needs. Test every program with and without its suggested change.
9. Each lesson can also be shown to a room. The address of a lesson with `-stage` at the end shows only its question and its activity, large, and starts fresh each time. At the end, ask the room to explain what they saw by returning to the question the exercise set out to answer.
10. Change one weight. Find which direction reduces the loss and use that slope to make a correction. The next problem is finding slopes for every weight without repeating the two tests for each one.
11. The last step and a successful result are different things. Say what still needs fixing on a failed test. Give the visitor a visible button to read what happened after the test, and mark the exercise complete when it succeeds.
12. Set the size of the change. Compare equal amounts of practice at different learning rates before applying the chosen rate to the reader’s own weights.
13. A useful test is what a person can explain after the screen closes. Give them a fresh example and let them use the picture to predict what happens. Capture the first place their explanation stops working. A passing test tells us only that an interaction works.

## After the screen closes

Ask someone who uses chat but hasn’t studied language models to try one lesson. Let them decide what to do. When they pause, ask what they expected to happen. Close the page before giving the new example. A sketch is enough.

### [First training run](https://learn-ai.cloudrumble.net/#library-try)

Ask a new reader to prepare a file and follow the first update. Ask where the model got the answer to check against, what moved during Trace and Adjust, and how they could tell whether the change helped. Let them change one weight, then ask what the model will keep when they return. Record the first point where they needed a hint.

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

## Stage 1. Prepare the data

Choose what the model can learn from. Clean the text and split it into pieces called tokens.

1. Prepare a training file. Use a sample to filter whole pages, clean the text and check which facts survived. Set the knowledge cutoff and train on the resulting collection. The optional Python cell shows why cleanup comes before deduplication. Keep the experiment with the whole file in the Jupyter export, separate from the task.
2. Turn your text into pieces. See why a model that only knows whole words gets stuck on a new one.

## Stage 2. Build the model

Turn tokens into numbers. See how a network combines clues to predict what comes next.

3. Arrange a night sky of words. Keep the stars as points on the word map. Explain how words that fit similar sentences can develop similar embeddings. Compare real predictions for the kitten when only its row of numbers changes. “Cat” and “milk” share sentences and stay far apart, “hot” and “cold” share gaps and end up close. The real model agrees: hot and cold are closer there than cat and kitten. The one star for “bat” leads to attention.
4. Find out why it can’t count letters. Good at hard things, bad at easy ones. It takes up the tokens of lesson 2: the model gets a number for a piece, and the number has no spelling. The moment to remember is the dashes. The model hasn’t changed, but now there are letters to count. What happened gives the evidence for ten words, chosen before the answers were seen: one right count normally, one with a request to be careful, and eight with the letters apart.
5. Train on your examples. See two weights change from 0, add one more line, and get a different answer from the same weights.
6. Teach a neuron to sort messages. An ordinary program needs a rule. A neuron finds its own in labelled examples, and that is machine learning.
7. Put neurons in between. A layer turns words into new clues, so words can count together. Many layers make deep learning.
8. Let a word look back. A word list loses order. Train a transformer on a copy, then test the same words in a different order. Separate what the model learned in training from what it can use in one message.
9. Give a writer both sides of a gap. BERT can read the words on both sides. A writer predicting the next piece sees the text before that piece. See how a writer can solve a gap by answering below a complete puzzle.
10. Follow a word back to its clues. Attention lets a token combine information from other tokens. Compare both messages on the same weights. Test what an attention link contributes by taking it away for one prediction.
11. Send a sentence up through the layers. The stack is drawn as a stack. The model is 96% sure of a wrong word after layer 20, and Maya’s mug takes the lead only near the top. Open one layer and find the two parts that earlier lessons taught: attention and a small network. Then decide whether an early exit is safe. A high chance halfway up doesn’t say that the work is finished.
12. Explore the timeline. Each invention solved a problem that the one before had left.

## Stage 3. Pretrain it

Let the text supply the answers. Each mistake tells us how to adjust the model’s weights.

13. Turn a sentence into training examples. Use a sentence about the Moon. Keep the cat sentence out of practice so the next lesson can measure a real mistake. Self-supervision gives next-piece prediction an answer key: one cut through a sentence makes the question and the answer. A false claim can be a training target. Order three recorded drafts of a small model and decide whether to keep training by looking at examples held back from practice.
14. Grade a prediction. Compare the top answers, then the chance each copy gave “purring”. See why a training signal must respond even while a word stays in second place or lower. Use the competing checks to introduce a fitness function. The exact cross-entropy calculation belongs in the reading.
15. Correct a prediction with gradient descent. Moving a real weight on a copy shows how loss changes. The slope at the starting point identifies the helpful direction. The optimiser uses that slope to make a step.
16. Trace a mistake back through a network. The forward pass supplies the prediction, loss and intermediate values. The backward pass reuses them to find the effect of every weight. Applying the correction is a separate action.
17. Plan a large training run. Ask what it takes to train a frontier model. Separate the time and cost of doing the same work from what the model might learn from more varied text. Use Olmo 3’s published cost estimate to test a shorter rental. Then make a prediction from fifteen runs of the same small model. Compare a larger collection with repeated reading, and familiar writing with an unfamiliar kind of text. These are separate experiments. A forecast needs comparable runs and its uncertainty belongs on the page.

## Stage 4. Fine-tune it

Train the same model further. Show it examples of helpful replies and give it feedback.

18. Teach a model your style. Supervised fine-tuning, shown as what it is: a file of messages with good replies, and training on it. Two moments to remember. The style is still there when the examples are gone, because the weights changed. And it turns up where it doesn’t belong, because a model learns what the examples show. Where the change is stored belongs to a later lesson, on LoRA.
19. Teach a model what a good reply is. The three steps of reinforcement learning from human feedback (RLHF) in the order in which they happen: people choose, a reward model learns their taste, the language model practises for its marks. Two moments to remember. The reward model agrees with the reader about replies it has never seen. And it gives its best mark to a reply that isn’t true, because truth was never part of what it saw. The next lesson uses a check that a program can do.
20. Let a program reward the right answers. An automatic check is a reward function, and practising for it is reinforcement learning. It follows RLHF: taste needs people, a route needs only a map. The moment to remember is the shortcut that earns the same reward. The reading shows how one line break can cost an answer its reward. Compare the two ways of reading the same replies, then keep the measured example with two bills.
21. Change a model with a small add-on. Fine-tuning with LoRA, drawn as what it is: a table of weights that stays fixed, and two strips that describe a change to all of it. Two moments to remember: a few numbers fill a whole table, and the original model is still there afterwards. Use the same 36 unseen messages with and without each of two rank-one add-ons for Qwen3 0.6B. Show what a better score can hide. The urgent team sees fewer false alarms but misses one more urgent message. Keep the parameter count for a larger add-on separate from this mail test.

## Stage 5. Use the model

Inference is when the model uses its weights to reply. Change the prompt or add a tool without retraining.

22. Ask for the next word. Write a reply as a language model does. Read the text, give each next word a chance, add one, and start again.
23. Spin a word wheel. A new spin on the same wheel shows sampling. Changing the temperature redraws the sectors underneath a fixed pointer. Compare the two batches of six in the order they appear on screen. Test the difference between a run of identical first words and taking the leader every time.
24. Get an answer out of a base model. This is a test of a model after pretraining. The reader changes the prompt and the weights stay fixed. It continues text, so a question alone leads to more questions. An example in the prompt shows what comes next, which is few-shot prompting. Taking the example away takes the answer away, because no weight changed. The next lesson asks whether a fluent answer is also a trustworthy one.
25. Find out where a made-up detail comes from. Hallucination: the model has to write some word, whether or not one is far ahead, and the sentence hides which it was. The moment to remember is the two sets of bars under two equally confident sentences. A source fixes it, and a request to be careful doesn’t. What happened gives more evidence: the base model invents an opening time, and the chat model gets Sunday wrong with the hours in front of it when it’s asked two things at once.
26. Find the message that the model never got. Context window. The reader can scroll through the whole chat and expects the model to know it, too. The mistake in the reply shows which message is missing. What happened gives more evidence: in a list that fits, the model overlooks an order in the middle. Inspect the request to distinguish an omission from a visible detail the model overlooked. Count how much the model would have to read without a cache, first for one word and then for three. Show once what a chat saves and reuses. A separate memory tool can bring saved facts into a later request in lesson 27.
27. Give the model a counting program. Tools for a job it’s bad at. The model writes a tool call, the app runs it, and the answer is only as good as the result. That is also why “I checked” proves nothing until the reader opens the record.
28. Protect a private code. It follows from the tool lesson: a model believes the text it gets, so a stranger can write a text that misleads it. The reader sees prompt injection happen, sees a rule in words fail and finds the limit that holds. Permissions cover what a model can read and what it can do. The reading also names the attempts that didn’t work.
29. Write a whole reply. From your question to the last word of the answer. The reader’s own model writes it with the weights they trained. If it never practised the replies, a copy does it, and the page says so. The parts have the names from their lessons and show real numbers. The exercise is complete when the reader has picked the explanation that fits a new case. The final quiz behind it has examples from every part of the course and a sale announcement to check against a plan. It saves the visitor’s place in this browser, also from older versions of the exercise, and they can practise just what they missed.

## Optional experiments

- Set the size of each correction. Run a tiny model in the browser. Watch what happens to both predictions when the learning rate changes.
- Test your model on new questions. Try the same words in another order to catch mistakes a practice score misses. Vary the examples without giving away the test.
- Count what comes after “is”. A table can learn from examples without anyone writing a rule about cats. Both sentences have the same last word, so the table gives them the same ending. Go back one more word and we need more rows.
- Look at parallel attention heads. Different heads can use different links in the same sentence. Check what happens when one stops passing information.

## Numbers in the texts

A number stands in a text when the reader needs it: a size, a date, a result, or how often to press. It never sets a rhythm and never announces itself: not “one story”, “three threads” or “two things”. Say what the things are instead. A heading names its subject, and `tests/text.test.mjs` refuses a heading that counts.

## Large words

Only, never, nothing and cannot have to be true of every model. When they aren’t, the text says usually, names the model it means, or says at which stage. A reading that we haven’t tested is called possible.

## Titles

A title says what is in the part or the lesson. A figure of speech says nothing about it. Turn the title round as a test: when nobody would ever do the opposite, such as using something with closed eyes, it is a slogan. The curriculum pairs each job with the AI term it teaches. Use the job to picture what a learner will make. Use the term to find a reference again. The slug stays the same when a lesson moves.

## The start page

About explains which parts train the reader’s model in this tab, which use recorded replies and what remains after a reload. It links straight to the feedback experiment.

The final quiz asks readers to use ideas together. Follow the top choice through the layers and into the next prediction. Compare a written rule with learned weights. Use more than one neuron to handle “not” and follow a transformer’s attention back to a clue. Test loss and gradient descent separately. Finish by checking a draft against the facts. An unfinished attempt keeps the questions it started with.

The opening shows the five stages, from preparing a file to following the model as it writes a reply. Give the reader a single start or continue button. Keep the model, Python experiments, facts with sources and the final quiz within reach. The curriculum names the ideas in the order someone meets them. Somebody can take all lessons in order or start with the part they need.

## Marks in a lesson text

`js/text.js` turns these into markup. `tests/text.test.mjs` checks that none is left over and that every link leads somewhere.

- `## The hill` starts a stop.
- `==the sentence that matters==` is marked like with a highlighter. At most one in a stop, and only words somebody should remember.
- `[words](key)` links to a source or a talk in `js/sources.js`. The link sits on the words that make the claim. A paper is linked only when it supports exactly that sentence.
- “lesson 9” becomes a link to that lesson by itself.
- `cards`, `table`, `bars`, `facts` and `bits` from `js/kit.js` are the small pictures made of words.
- `js/diagram.js` draws what happens in which order. `flow` is one step after the other, `loop` leads back to the first box, and `sequence` shows who sends what to whom, and `inside` shows that each thing is a part of the one before. Use `sequence` when somebody or something answers, and `loop` when it starts again: a box that says “start again” is an arrow.

## An activity has one surprise

- Before an activity is built, its surprise is written down in one sentence, and the surprise is the core of the lesson. In lesson 14 the cat still barks, but the model has given purring more chance. Counting correct answers would miss the improvement.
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
