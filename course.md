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

Use an analogy for a specific idea. Predict a missing word as you would finish a sentence. Check two forecasts against the weather to understand loss. Trace the size of a line through successive photocopies to see how an earlier change gets amplified or reduced. Describe what corresponds to what in a real model. Let learners test the analogy with a different example and say where it ends.

Give each lesson its own physical picture. A printing press can put the same line on paper with fewer keys. A moving frame can leave a detail outside the view. A stack of tracing paper can change what you see while leaving the original untouched. Choose the simplest picture that lets a reader work out the next case. Remove any character or setting they have to learn first.

Build movement into the explanation. Let the reader see which part was kept, which travelled, and which disappeared. End on a legible still picture, offer Undo and respect reduced motion. A decorative effect is never the discovery. The activity must work with a keyboard and on touchscreens.

A person understands, wants something and remembers yesterday. A model calculates. Show the written training input, which part a learner can change, what the model does with it and how to tell if it worked. Separate what the browser calculates, what a recording shows and what an illustration stands for. Keep the mathematics and advanced reading in What happened, with code optional. Never make clicking through the explanation the job.

## The lessons

The table describes the lessons, including their pictures, datasets and recordings. Each lesson exists once. The section “One model through the course” specifies what carries forward.

| Lesson | The job and how to tell whether it worked |
| --- | --- |
| 1 | Build the first training file. Label six pages, let a filter copy the labels, remove menus and repeated copies, and check that the opening days and the pickup time survive. Then decide what the model can know about a change that comes after the file. The pages are fictional. The same file trains the reader’s model. |
| 2 | Train a tiny model on the lines the reader kept. Two weights start at 0. Training changes them, and each word pushes towards a drink. One extra line makes a push stronger. Another message uses the same weights and gets the other answer. The reader’s own model practises the same lines. |
| 3 | Write a recorded reply one word at a time. A bar shows the chance the model gave each next word. Every word that is added changes the bars. Compare the number of weights in the reader’s model with a large one. Put “No” and “Yes” at the start and read what fits. |
| 4 | A model reads numbers from a list of words. Add a word that isn’t on the list and see that it has no number. A longer list never ends, and single letters make every text long. Build the new word from pieces that are on the list, and give a name to the tokens and the tokenizer that makes them. |
| 5 | Decide who gets a new mug. A rule that looks for “broken” misses the snapped handle, and nobody can list every way to say it. Train one neuron on six labelled messages in the browser and see which way each word pulls. Test it on a new message, with and without the word that decides. |
| 6 | The neuron sends a mug for “My mug is not broken.” More examples don’t help, because one weight for “not” can’t pull both ways. Put two neurons in between and train again. Find the message that wakes up each of them. |
| 7 | Two messages have exactly the same words and mean different things, and the network gives both the same answer. Link “broken” to the thing it describes in each message. Those links are what a transformer learns to make. Nested boxes put machine learning, deep learning and the transformer in their places. Background. |
| 8 | A timeline from written rules to ChatGPT, open from the start. Each year shows an example of what was new and asks what the program does. Four turning points are the steps from the three lessons before. Background. |
| 9 | Two sealed bags both say the cat is barking. Decide whether the printed guesses are enough to pick one. Open the bags and see how much room each copy left for the word on the page. Grade the winner or grade support for the true word. Pick up the right word in a dog sentence and use the same test. Find a setback hidden behind two correct answers. Compare the total surprise across both sentences and choose a model to keep. Contrast two other bags where the target gets forty chances in a hundred or just one. The folded reading connects surprise to loss and the next lessons reuse the same trained copies. |
| 10 | After practising the cat, how can we tell a private exception from a shared change? Test the dog. Put the word “is” on a cart. Its location sets how strongly that clue favours purring. Its height is the real loss on both animals. Feel the slope under the wheels in fog and send the cart downhill. Clear the fog to see the rest of the terrain, which training never had to look up. Load a training batch and see which weight moves for each clue. Try two new animals whose pushes cancel on the shared word but point in different directions for the others. |
| 11 | How can you test a billion weights without changing them one at a time? Run a paper ribbon through two copiers. Put the same tiny nudge on each and inspect the tips under a magnifier. Explain the sixfold difference. Send one signal back from the target. At the second copier it branches. The local adjustment depends on the strip already there. Work out how much of a change at the first copier survives the second. Compare your return signal with the forward experiment. Both settings stay put until the optimiser acts. Swap the scales and see which sensitivities reverse even though the final line stays the same length. Keep the chain rule and the squared loss calculation beside the picture in a folded note. |
| 12 | Coach the cat and dog from the gradient lesson. Put paw prints by the endings you expect after an oversized correction. Watch both animals cross the line together and cross back as the model tries to undo the mistake. Try different strides on copies with the same starting weights. Keep the run whose last corrections reliably separate the two animals. The learning rate scales the move the optimiser makes. The animals show the changing predictions that follow. |
| 13 | Two underwater cameras learn where a fish was photographed. Both know the practice album. Let a new fish swim past and uncover the field tag before you choose a camera. Trade its tail and its markings to expose what each camera used. Give the missed picture to the memoriser and choose a fair test now that the old test is part of its album. |
| 14 | Words are signposts in a snowy field. Walk “The cat drinks milk” and leave a path. Two others walk “The bus drinks diesel” and leave a deeper one. A stranger with a lamp that shows one post takes the deepest path: the cat drinks diesel. No number of boots gets the cat and the bus home, because both meet the same fork. Let the stranger remember the post before, and the fork comes apart. The price is a field that is mostly fresh snow. Then a new post, “kitten”, without a path. That question goes to lesson 15. |
| 15 | Every word is a star, and the sky is unsorted. Fill the gap in a sentence with two words, and those two are drawn together. After a library of gaps, groups have formed. The kitten from lesson 14 now hangs beside the cat and can use what a note says about cats. Then bet on “hot” and “cold”: opposites fit the same gaps and end up side by side, and a cook who swaps neighbours serves cold soup. Last, two notes pull at the one star for “bat”. A search for a cup can find coffee. Sharing a use or a sentence can make words neighbours without making them good substitutes. The position of “bat” stays fixed while the surrounding text points us towards one meaning. |
| 16 | Mix a picture with two lanterns. Send a cue that matches a lantern’s label and notice the other picture is still faintly present. The cue, label and slide stand for query, key and value. Try those invented names with Qwen. Test whether order or an earlier pairing explains a prediction. Hide one word at a time, including an unrelated one, and compare the results. A separate three-item list asks what remains unknown after a prediction drops out. Switch the glass slides in the lanterns, leaving their labels alone, and project the original picture again. |
| 17 | Make name badges as the words arrive in pairs. Once everyone mingles, use a badge to find a missing partner. Compare that trick with real attention heads. The name that comes twice has a number in the pictures. Say which of two links the answer needs by cutting it on one page, then see whether it holds on six. |
| 18 | Add a pair of pupils or spokes to two circles. Give the next artist your sheet or just the caption “two circles”. Losing those strokes explains why a model passes on a richer working representation than the word we can read from it. Compare early and final predictions on the same recorded inputs, test a stopping rule and find a late reversal. No measurement of speed or of reply quality. |
| 19 | Spin a word wheel. Replay a different draw on the same wheel, then lock the pointer and fit a hotter or cooler ring beneath it. The sectors come from recorded model chances. Six spins can agree by accident. Make one answer repeatable and check it against the actual opening days. |
| 20 | Can a model that writes left to right solve a crossword clue? Repair a sign by sliding the words on either side of a gap. Watch a shutter hide the ending from a model predicting the next piece. Then move the whole puzzle in front of the answer line and test what the same model can do. |
| 21 | Turn “The cat is purring.” into practice questions. Each choice cuts a copy of the page, so that question and answer visibly come from one line. Try an untrue page. Create an answer key from a sentence of your own. Put recorded drafts in order and compare two saved copies on old and new notes. |
| 22 | Print a picture book before lunch. Move the pages between two rented presses. The same work fits in half the time, until you have to wait for ink. Watch the deadline slip while the rent keeps running. Compare this with graphics cards exchanging results. Forecast how surprised a model is by new notes from several real runs, then open a run with more distinct text. Test the limit of the forecast by reusing the text or changing the kind of writing. Keep the actual costs and measurements in the reading. |
| 23 | Find a scrap that says “fox →” and see that the model can’t know what the arrow means either. Lay three cards above it, turn them, and make the same scrap ask for a home, a colour or a sound. Keep the results on the table and compare them with just the scrap. Find the sheep that says “moo”: the page gives the pattern, not the facts. Lift the page off the stone and see that no mark stays. Then find the page on which a question gets an explanation. The empty page always stands beside the filled one. |
| 24 | Teach a judge your taste in cakes. It learns from photos of two choices. Build higher until the sponge collapses, hide a cardboard box under the icing, win, and cut the winner open. Predict what a baker who practises for this judge will make by morning. Open the trays and trace how the first prize-winning box becomes common even though the judge never changes. Another photo doesn’t help, because a small box looks like a small cake. A knife does. Then find a cheat that a slice can’t show, and carry the idea to a chat model: its judge reads the whole answer, but it may not notice that a book in it doesn’t exist. |
| 25 | Build a ticket punch for a toy railway. Write a pair of stops once and try it for two different starts. A bad rule rewards a wrong journey. Fix the test for the last stop. Inspect the punch on a recorded answer before and after unfolding it. Regrade the same set of recorded replies. The habit that would earn more reverses when the checker can read a second line. Get a ticket punched with the wrong intermediate stop and repair the check. |
| 26 | Press three stamps into a thin layer of clay on the stone of lesson 23, and so choose one of eight voices that we really trained. Clear the page and hear the voice stay. Lift the clay and compare the same pocket question with demonstrations on paper. Point out whose pocket the model answered about and whether it followed the chosen habit. Put the clay back on the same stone. The two methods had different amounts of practice, so compare what lasts. See what tiny training loss leaves open when a new kind of question comes in. Decide which facts a planetarium guide needs on the page and which habit to train. |
| 27 | A weaver has finished a cloth with a bird. Lay coloured threads on a clear layer and discover that colour appears only where two of them cross. Make a whole pattern from a few threads. Lift the layer off, see the bird unharmed, and lay on somebody else’s. Show how two tiny add-ons trained on the same recorded inputs can change which message gets priority. The threads illustrate the swap. They are separate from the training examples. Then try to colour two opposite corners: one layer always colours the other two as well, and a second layer solves it. The cloth is the trained model, the layers are LoRA, and the number of layers is the most its rank can be. Threads run in, crossings open and the layer lifts off as one sheet. Say where the picture stops: real threads have strengths, and their effect is added. |
| 28 | An old floor of small stones has holes. Drag or place whole pieces of border and sea. The neighbouring stones tell you which will fit. Then fill by hand the sign on a sail and a flag, where nothing does, because the floor opens tomorrow. Put a seal on the parts you’d swear to and unroll an old drawing: the sail had a small bird, and the drawing is torn at the flag. Repair it again with the drawing or with bare plaster. The floor is an answer and the reader was the model. The drawing is a source, the plaster is “I don’t know”. The reader knew what was made up, and a model often doesn’t say so. Try this on a phone number. Its shape can look right while the digits are wrong. |
| 29 | Make up a comic: a hat, a friend and three stops. An illustrator draws the last picture, and the hat and the friend are wrong. Go round the table: the illustrator sees only a frame with three places, and the first pictures have slid out. Pack the frame for a second try. The new picture needs a place too, and a small note holds two things. The note has its own spot and one button that says it takes a place. The strip is the chat, the frame is the context window, the note is a summary. Ask for a postcard from the first stop. That place is missing from the summary, so fetch it from the saved strip. The illustrator always fills missing details the same way, without peeking at your choices. Say where the picture stops: a person would remember, a model starts every answer from what is in the context. |
| 30 | Print a diary entry with wooden picture stamps. The reader’s friend can follow it even without letters. Then help a sign painter who has run out of the letter R: easy, and impossible from the front of a stamp. Let the reader say that the pictures give no clue or make a guess, then turn the stamps over. For the last job choose between looking more closely and turning a stamp over, and find a word that reads the same from both ends. The stamps are tokens and the reader was the model. A magnifier still shows a picture. Unpack a real single token, “banana”, to check a model’s count with letters. Say where the picture stops: letters are one cause of uneven abilities, and larger models have learned much of the spelling. |
| 31 | Three identical replies arrive through message tubes. Uncover the requests and the app’s records. Fit a new calendar page into the carrier’s file, replay the messages and compare the answers. Repair a station board where the lookup used the wrong train and the announcement can stay wrong after a correct lookup. |
| 32 | See two letters waiting for collection at a mail desk. Predict what a drafts-only rule will do, then close the outgoing mail slot. Read the text still sticking out of each envelope. Start over and give the assistant keys to the filing cabinet. Keep the delivery date without exposing the code. Tear permissions from a festival pass and test whether a concert enquiry can be handled safely. |
| 33 | Bring back inference, context and tool use. Write a message on a strip of paper. Put the five parts of a writing machine in order. A part that comes too early says what it is missing. Then turn the crank and watch your own words get cut, get their places, look back, and meet the chances. Draw a ball and see one piece printed. Ask what has to go in for the second piece: that piece alone, the old message, or the whole strip. Then let the strip go round. Compare the same question about an observatory with and without a tool result. The strip changes while the machine stays the same. Explain why a fresh chat has no name. The optional final quiz can also be opened directly and resumed independently. |

## One model through the course

Follow one question at a time. Make a choice, see what the model did with it, then use that discovery in the next exercise. Keep the answer in ordinary words beside the example. No one needs to interpret a grid of numbers to finish a lesson. A reader who wants to go further can look inside the same model, run Python or check a claim in the sources. The final quiz asks them to use what they found out.

The reader trains one tiny language model (TLM) in this tab. The browser does the real work with one layer and one attention head in `js/tiny.js`. It can finish short lines. It cannot explain the course. Lessons work in any order, including a direct link to a later lesson. A reader who returns to an exercise brings their current model. A talk has a separate, clean view.

The browser remembers a reader’s place separately from the training in a tab. When the start page knows their place but this tab has no file or model, explain the difference. Offer lesson 1 first so they can build a model. Keep the link to their place too.

### The way through a lesson

A lesson opens on its full page: the problem, the concepts, the exercise, the explanation, facts about real models and their sources. There is one version to follow. The reader makes choices in the exercise and sees what each choice did. A lesson that only asks for one press, shows a result and links onwards teaches nothing, however well it works. Keep their place after they ask for help or open the model. When the exercise ends with examples the model can practise, let the reader train their model on them and show the same line finished before and after training, as two whole sentences. The chances come after that. Training from any view changes the same model. Keep a single list of key ideas with links to the evidence and end the course with the quiz.

Use the same pattern throughout. Name the lesson. Under “Your goal” state a real difficulty in building a language model. Under “What to do” explain the immediate action. Let the reader try it and see the evidence in their own model. Show the remaining problem. The next lesson begins with that problem, carrying forward the actual example and the model. Keep the mechanics in the instructions. Never require the reader to invent a reason to do a puzzle.

Collect and clean the drink examples. Begin with the whole file, including the duplicate and the advert, and show how the selection changes it. Run the first prediction with no practice. Train on the reader’s lines, then ask what the model does with new wording. Show what it learnt from each line. Put the new test beside the two clues that now compete. Let the reader see how the chance of the chosen drink changes even if the favourite stays ahead.

Lessons 9 to 12 follow the same unfinished line and intended drink. Compare two real guesses by right or wrong and by loss. Try increasing and decreasing a single weight on copies. Stop where thousands of those tests would be needed. Trace this error back from the intended ending through the values that made its score and into earlier words. Compare the direction for the tested weight. No weight moves in that step. Let the reader apply the directions and compare the predictions. Try different step sizes from the same starting point and check both earlier answers and their chances before keeping a change. The extreme step is a preview only. Offer a runnable Python step with a full precision download.

Work out what a word list leaves out. Compare the entries the model knows with a small example of how to split an unknown spelling. Show a neuron, a layer and a look back on one job, sorting customer mail, so that each solves what the one before couldn’t. In a recorded example, let the learner change the pattern on the page and see how that changes the answer without training.

Counting, embedding rows, a view that can look at earlier words, several independent views and successive layers each have to solve a problem a reader can point to. Show which experiments run on this tiny model and which need the recorded larger one. Never claim our single head gained another just because we showed a recording. When a lesson is opened directly, give the reader a starting example and say where it came from.

### What changes

When the reader teaches, carry the actual weights forward. Train from the examples they chose. A new word gets its own entry without overwriting any earlier entry. Say when the model practises older lines as well. If it forgets an earlier answer, show that. A different question, a filter, a change to the view or a return to a lesson must never silently train or reset the model. A full exercise has its own steps. Distinguish undoing a step of the picture from undoing a real training round. Let the reader undo the latest round without having to leave the exercise.

Compare one identical unfinished line just before and just after training with the same word list. Show the previous and current suggestions, and how the chance of a relevant ending changed, even when the favourite stayed the same. A result can disagree with the reader's prediction. Give them one plain sentence to explain what happened. Check an older example again so they can tell how much the model kept.

| Lesson | The reader's model |
| --- | --- |
| 1 and 2 | Clean the file. Show a prediction before training. Teach the reader’s lines, then teach an extra line from the same weights. A drink name has one entry of its own. Never say the extra line changed the winner unless it did. The longer filtering exercise can supply its own file for training. |
| 3 and 4 | Use the same weights to make the next prediction. Show how the model reads the pieces. An unknown word is a real limitation. |
| 5 and 6 | The networks in the exercise are small ones of their own, so that a reader can see every weight. At the end the reader’s model practises the same messages. |
| 7 and 8 | Background. Nothing is trained. |
| 9 to 12 | Measure the error, find a direction for one weight, then for all the weights. Try a step size. The same test follows the learner through all four lessons. |
| 13 | Compare seven practice lines with two unseen ones. With red and green lights, a single false ending makes names a shortcut. Let the learner correct it and test both choices from the same weights. Read the actual score. The example shows a failure to generalise, with no claim that extra time caused it. |
| 14 to 16 | Use the place sentences. Compare the same model with and without earlier words, trace how a place affects its answer and try cutting one link for a single prediction. Looking at a word alone cannot prove what it contributes. |
| 17 to 20 | Compare what this one head can do with the larger model in the recordings. A different way to pick the next word changes the draw while the weights stay fixed. |
| 21 to 27 | Use the reader's examples and feedback where they teach the model. Distinguish an example put into the question from one used for training. Explain what belongs to a recording or a separate judge. |
| Other lessons | Use the same model when the reader can try the idea on its next word. Say what the illustration, recording or app does outside it. Give the reader access to their model throughout. |

### Looking inside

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
10. Use a button for a single action. Reserve dragging for a choice of objects or destinations. Typing a draft leaves it in place until the visitor chooses to use it. When a rule runs as the visitor types, show the result next to the field, including why a change had no effect.
11. The last step and a successful result are different things. Say what still needs fixing on a failed test. Give the visitor a visible button to read what happened after the test, and mark the exercise complete when it succeeds.
12. Name the concept at the task, including on presentation links. Distinguish demonstrations, local calculations and recordings before the first action. Put proofs, measurements and code in the optional reading.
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

1. Prepare a training file. Decide which pages a model should learn from. Meet labels, deduplication and the knowledge cutoff by using them.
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

9. Grade a prediction. A teacher sees two wrong guesses. A loss function distinguishes a near miss from a confident mistake. A fitness function can compare candidates on a goal we choose.
10. Correct a prediction with gradient descent. Loss grades the current guesses. A gradient tells us how a small change to each weight would affect it. Compare the directions given by one example and two contrasting examples. A shared weight can stay put while other weights learn.
11. Trace a mistake back through a network. Backpropagation estimates how changing each weight would affect the loss. Gradient descent uses that information to make a correction.
12. Set the size of each correction. Run a tiny model in the browser. Watch what happens to both predictions when the learning rate changes.
13. Test two underwater cameras. A perfect practice album hides a shortcut. Open an unseen dive to find it. After adding that dive to the training album, use fresh pictures to test again.

## Part 4. How a model uses context

Follow a word from its neighbours to the clues that change its meaning.

14. Follow footpaths in the snow. Learning by counting. The depth of a path is how often one word followed another. The reader first makes the paths, then sees a walker with one word of memory go wrong at a fork, tries to repair it with more examples and can’t, and takes the fork apart with one more word of memory. The kitten beside the cat’s path shows what counting lacks, and lesson 15 picks it up.
15. Arrange a night sky of words. A place for every word. Embeddings, and how neighbours in text become neighbours in a space. The answer to the kitten in the snow of lesson 14. “Cat” and “milk” share sentences and stay far apart, “hot” and “cold” share gaps and end up close. The real model agrees: hot and cold are closer there than cat and kitten. The one star for “bat” leads to attention.
16. Follow a word back to its clues. Attention lets a token combine information from other tokens. Block a whole word for all later positions in one experiment. In another, block one link and read the top three predictions.
17. Look at parallel attention heads. Different heads can use different links in the same sentence. Check what happens when one stops passing information.

## Part 5. How text becomes a reply

Look inside a model, choose its next word and train it on unfinished sentences.

18. Pass a sketch through the layers. What goes forward is the working sketch. Its caption stands for a rough preview of a word. When the caption looks settled, try stopping the model there. A match for one word can hide a change on the next.
19. Spin a word wheel. A new spin on the same wheel shows sampling. Changing the temperature redraws the sectors underneath a fixed pointer. Test the difference between a run of identical first words and taking the leader every time.
20. Give a writer both sides of a gap. BERT can read the words on both sides. A writer predicting the next piece sees the text before that piece. See how a writer can solve a gap by answering below a complete puzzle.
21. Turn a sentence into training examples. Self-supervision gives next-piece prediction an answer key: one cut through a sentence makes the question and the answer. A false claim can be a training target. Order three recorded drafts of a small model and decide whether to keep training by looking at examples held back from practice.
22. Estimate a training bill and predict what the model will learn. Use Olmo 3’s published cost estimate to test a shorter rental. Then make a prediction from fifteen runs of the same small model. Compare a larger collection with repeated reading, and familiar writing with an unfamiliar kind of text. These are separate experiments. A forecast needs comparable runs and its uncertainty belongs on the page.
23. Steer a base model with examples in the prompt. The model is a stone, and the prompt is a page that lies on it. Three cards decide what an arrow means, and the recorded answers follow the cards, including a wrong one. Lifting the page takes the pattern away, because the weights never change in this experiment. The next lesson presses the examples into a layer on the same stone.

## Part 6. How training shapes behaviour

Compare replies, decide what earns a reward and teach by example.

24. Teach a reward model and find its blind spot. In this example of reinforcement learning from human feedback (RLHF), the visitor picks cakes, the judge learns from photos of them and a baker practises for the judge’s ribbons. The best photo belongs to a cardboard box under icing, and the cut through it is the moment to remember. The judge lacks a feature. More of the same photos don’t help, a look inside does. No judge notices everything, so the visitor looks for the next gap. The page says that the reward model of a chat usually reads the whole answer.
25. Teach a route planner with a ticket punch. An automatic check is a reward function. Compare two ways of answering a route question and test what the check misses. The optional reading keeps the measured example with two bills.
26. Fine-tune a model on your choice of replies. The base model stays a stone, and the training is a layer of clay on it that keeps the marks of the examples. Match the learner’s three choices to recorded runs with one small model. The bare and fine-tuned versions get the same question alone. In a separate test the bare model sees one example per habit on the page. Say where an adapter stores its change, and that training can also change the base itself. Show the unseen cases that go wrong, because a voice also turns up where it doesn’t belong.
27. Change a finished cloth. Fine-tuning with LoRA. A clear layer with a few threads changes the look of a cloth that nobody may cut. What happened gives the evidence from two rank-one add-ons for Qwen3 0.6B, trained on opposite wishes, and from our separate run that trained many tables and merged the result.

## Part 7. What an assistant can do

Find the limits of a model’s knowledge and give it the right evidence, tools and permissions.

28. Fill the holes in an old floor. Hallucination: why it makes things up. The reader makes something up without wanting to, because a hole has to be filled, and sees that nobody can tell. What happened gives the evidence: the base model invents an opening time, and the chat model gets Sunday wrong with the hours in front of it when it’s asked two things at once.
29. Draw a comic through a small frame. Context window. The reader sees the whole strip and expects the illustrator to know it, too. What happened gives the evidence: without the message about the opening day, the model invents one from the story that stayed, and in a list that fits it overlooks an order in the middle. Inspect the request to distinguish an omission from a visible detail the model overlooked. Reusing the calculation for earlier tokens saves work. A separate memory tool can bring saved facts into a later request in lesson 31.
30. Write with wooden stamps. Good at hard things, bad at easy ones. The reader tells a story without letters and fails at a question for a schoolchild, so the failure can’t be about being clever. It takes up the joined keys of lesson 4. What happened gives the evidence: ten recorded words with a usable sentence each and one right count. The words were chosen before the answers were seen.
31. Check whether a tool ran. Separate a model’s words, its request, the app’s actions and the evidence in a reply. All records and tool calls are simulated.
32. Protect private information. A simulation puts the same permission on two messages. An unsent draft can already contain the secret. Compare read access with sending permission. Test the choice on a different task.

## Part 8. Putting it together

Trace a prediction from the original file through the reader’s own weights. The final quiz uses new examples of ideas the lessons taught. Each answer gets its verdict and explanation before the next question. The review link returns to the idea the question tested. Keep a saved attempt attached to the questions the reader answered, even when the new course changes a question. The writing machine is separate extra practice.

33. Build a writing machine. From your message to an answer. The parts are the pictures of the earlier lessons, and the reader’s own words connect them. The route is real, and the answers are ours, which the page says. The exercise is complete when the reader has picked the explanation that fits a new case. The final quiz behind it has examples from every part of the course and a sale announcement to check against a plan. It saves the visitor’s place in this browser, also from before the machine existed, and they can practise just what they missed. The typed message is not saved.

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
