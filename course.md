# The course

The source for every lesson. A change to the teaching sequence goes in here first, then into the page.

## What it is

An interactive course about large language models, for people who use AI, often only as a chat, and want to understand how it works. There are no prerequisites: no programming, no mathematics beyond adding and multiplying, and no account. The visitor does small pieces of the real work by hand, and each lesson then explains in full what they just did and how a real model does the same.

Working name: Learn AI. Heading of the start page: An interactive course on how large language models work. The subject is LLMs as a whole; a chat is only the use that most people know.

The opening distinguishes how people and language models learn. Name Qwen3 0.6B as the small model used for recorded experiments, and link to the tiny language model that the reader trains.

The start page says in the first person why the course exists: the basic ideas behind AI are easy to mix up, and knowing how the tools work makes it easier to think critically about what they say. The ideas are confusing. Never describe the readers as the problem. It also says that Andrej Karpathy’s videos inspired the course and links the series Neural Networks: Zero to Hero and the talk Deep Dive into LLMs. His series teaches people who program. This course goes over similar ground for people who don't.

About has an AI tools disclaimer. It credits GPT 6.3 Astra and Claude Opus 5.6, says what the author decides and reviews, and explains how the lessons are made and checked. It names the date in `sources.md` when the sources were last checked, and what no check can catch.

## How the course fits together

Start with a model of what happens when someone presses Send. A language model works with the text it has, predicts a next piece and uses that piece to start the next prediction. It learnt to do this earlier, when the next piece was already on the training page. Training compares the guess with that piece, works out how each connection affected the mistake and adjusts the connections for next time. Turning a trained model into an assistant takes further examples and feedback.

Open with a problem the reader can picture. Put the name of the concept beside that question so the reader knows where the lesson goes. Leave the answer open. Show a familiar parallel and a short picture of what depends on what. The learner makes something, tests a prediction, sees a consequence and gets to repair it. The model or recording does the calculation. One concrete example is worth keeping across neighbouring lessons when it makes the next discovery easier. The reader needs no shop story to follow the course.

This approach draws on the [IES practice guide on examples and practice](https://ies.ed.gov/ncee/wwc/PracticeGuide/1) and [PhET’s design research on simulations](https://arxiv.org/abs/1306.6544). Browser checks can establish that a task works. A learner has to judge whether it teaches.

## Examples and their limits

Use an analogy for a specific idea. Predict a missing word as you would finish a sentence. Check two forecasts against the weather to understand loss. Trace the size of a line through successive photocopies to see how an earlier change gets amplified or reduced. Describe what corresponds to what in a real model. Let learners test the analogy with a different example and say where it ends.

Give each lesson its own physical picture. A printing press can put the same line on paper with fewer keys. A moving frame can leave a detail outside the view. A stack of tracing paper can change what you see while leaving the original untouched. Choose the simplest picture that lets a reader work out the next case. Remove any character or setting they have to learn first.

Build movement into the explanation. Let the reader see which part was kept, which travelled, and which disappeared. End on a legible still picture, offer Undo and respect reduced motion. A decorative effect is never the discovery. The activity must work with a keyboard and on touchscreens.

A person understands, wants something and remembers yesterday. A model calculates. Show the written training input, which part a learner can change, what the model does with it and how to tell if it worked. Separate what the browser calculates, what a recording shows and what an illustration stands for. Keep the mathematics and advanced reading in What happened, with code optional. Never make clicking through the explanation the job.

## What the visitor does

| Lesson | The job and how to tell whether it worked |
| --- | --- |
| 1 | Take the place of a language model behind a door. Slide one word onto the page as it emerges through the slot. Each page carries only its own words back. See where your own words end and the recorded continuation begins, with the same two highlights on each page and its key. Work out which details the next page must supply. Compare the work of reading the whole page again with saving earlier work. Substitute “No” in the reply itself and test whether a plan has to follow the page. Try the same follow-up with and without the first exchange on the page. Contrast what the chat stores with what the model can use. Test the limits of the picture with Paris in What happened. |
| 2 | Thread the same scarf note through a short history of language models. A last-word table can’t tell two wearers apart. Look back at the note, teach a helpful reply and test what happens after a scarf changes hands. Each new idea answers a limit of the previous picture. All fourteen dates and their sources remain available from the timeline. |
| 3 | A tiny model learns from two examples the reader can personalise. A morning drink and a cold-weather drink both fit “On a cold morning I drink …”. Make one clue count more by supplying one more example. Picture a pair of loudspeakers. Training sets each horn’s size. The words in the message turn the voices on or off. The larger horn keeps its size even when it falls silent. Then the training stops and only the message changes. Offer two messages, each with one of the two clues, and ask which one gets the other drink. A wrong pick shows why and leaves the other message to try. Nobody has to guess which word to delete. Writing an own message is optional. Compare the two messages and show what training kept. Call it a model, like the word suggestions on a phone. Nobody trains a keyboard. Make it clear that the model trains in this tab, with no external API. |
| 4 | Slide the spare mug onto one of two letters. Compare your decision with the one a word search makes. A matching phrase puts the mug on a letter even if a different word reverses its meaning. A customer who writes “not broken” gets picked while a snapped handle goes unnoticed. Try “damaged” as an exact search, try a word from the complaints or use a worked solution. Describe another fault that the repaired rule still misses. Show the difference between the words found and the help people needed. |
| 5 | Build a training file from fictional pages included in the lesson. A short animation follows the links between three pretend shops. Compare the number of copies with the distinct pages. Label six examples, one of each kind, and let the browser apply the labels to similar pages. Show what the progress bar is counting. Preserve a pickup time hiding in a menu. If a fictional account or an ad survives, show a page like it that the reader never labelled. Ask which example the filter copied before offering the repair. Show the difference in the file. The next training example can use it in the same visit. |
| 6 | Make a key that prints a pair of letters without altering the sentence. Learn why a tokenizer gives frequent pieces their own keys. With a saved vocabulary, two equal-length messages about a mug and a cup take different numbers of places. See the exact joins, compare both strings and their recorded token numbers, then build “teacup”, a word absent from the sample, with keys already there. |
| 7 | Direct the captions for a weather film. Choose a printed page for pretraining, then play the base model’s continuation over a rain cloud. The question stays put. Splice a demonstration onto it, see the answer that replaces the old continuation and hear the difference a critic can make. Give feedback on a different scene. A tiny reward model learns which kind of answer to encourage. Replay the rain scene, then test the preference on snow and trace each change to its source. |
| 8 | Clip reports of one fault together or give them separate files. The labels train a single neuron that can initially see only whether the names match. Pin two reports that look identical through that narrow view despite needing different answers. Try a more informative clue on the same examples. Two moving balances show the starting lean and the nudge from the clue. Lift the clue away to reveal the bias. |
| 9 | Two sealed bags both say the cat is barking. Decide whether the printed guesses are enough to pick one. Open the bags and see how much room each copy left for the word on the page. Grade the winner or grade support for the true word. Pick up the right word in a dog sentence and use the same test. Find a setback hidden behind two correct answers. Compare the total surprise across both sentences and choose a model to keep. Contrast two other bags where the target gets forty chances in a hundred or just one. The folded reading connects surprise to loss and the next lessons reuse the same trained copies. |
| 10 | After practising the cat, how can we tell a private exception from a shared change? Test the dog. Put the word “is” on a cart. Its location sets how strongly that clue favours purring. Its height is the real loss on both animals. Feel the slope under the wheels in fog and send the cart downhill. Clear the fog to see the rest of the terrain, which training never had to look up. Load a training batch and see which weight moves for each clue. Try two new animals whose pushes cancel on the shared word but point in different directions for the others. |
| 11 | Coach the cat and dog from the gradient lesson. Put paw prints by the endings you expect after an oversized correction. Watch both animals cross the line together and cross back as the model tries to undo the mistake. Try different strides on copies with the same starting weights. Keep the run whose last corrections reliably separate the two animals. The learning rate scales the move the optimiser makes. The animals show the changing predictions that follow. |
| 12 | Sort gift tags on a square. Punch the two that specify exactly one wrapping method. Choose a corner to cut off, then try the opposite cut. Strings joining the two ready tags and the two waiting tags cross. A single straight boundary cannot separate them. Let two neurons make both cuts and combine their yes or no answers in a second layer. Try two paper requests and decide what information a mark must preserve. |
| 13 | How can you test a billion weights without changing them one at a time? Run a paper ribbon through two copiers. Put the same tiny nudge on each and inspect the tips under a magnifier. Explain the sixfold difference. Send one signal back from the target. At the second copier it branches. The local adjustment depends on the strip already there. Work out how much of a change at the first copier survives the second. Compare your return signal with the forward experiment. Both settings stay put until the optimiser acts. Swap the scales and see which sensitivities reverse even though the final line stays the same length. Keep the chain rule and the squared loss calculation beside the picture in a folded note. |
| 14 | Two underwater cameras learn where a fish was photographed. Both know the practice album. Let a new fish swim past and uncover the field tag before you choose a camera. Trade its tail and its markings to expose what each camera used. Give the missed picture to the memoriser and choose a fair test now that the old test is part of its album. |
| 15 | Words are signposts in a snowy field. Walk “The cat drinks milk” and leave a path. Two others walk “The bus drinks diesel” and leave a deeper one. A stranger with a lamp that shows one post takes the deepest path: the cat drinks diesel. No number of boots gets the cat and the bus home, because both meet the same fork. Let the stranger remember the post before, and the fork comes apart. The price is a field that is mostly fresh snow. Then a new post, “kitten”, without a path. That question goes to lesson 16. |
| 16 | Every word is a star, and the sky is unsorted. Fill the gap in a sentence with two words, and those two are drawn together. After a library of gaps, groups have formed. The kitten from lesson 15 now hangs beside the cat and can use what a note says about cats. Then bet on “hot” and “cold”: opposites fit the same gaps and end up side by side, and a cook who swaps neighbours serves cold soup. Last, two notes pull at the one star for “bat”. A search for a cup can find coffee. Sharing a use or a sentence can make words neighbours without making them good substitutes. The position of “bat” stays fixed while the surrounding text points us towards one meaning. |
| 17 | Mix a picture with two lanterns. Send a cue that matches a lantern’s label and notice the other picture is still faintly present. The cue, label and slide stand for query, key and value. Try those invented names with Qwen. Test whether order or an earlier pairing explains a prediction. Hide one word at a time, including an unrelated one, and compare the results. A separate three-item list asks what remains unknown after a prediction drops out. Switch the glass slides in the lanterns, leaving their labels alone, and project the original picture again. |
| 18 | Make name badges as the words arrive in pairs. Once everyone mingles, use a badge to find a missing partner. Compare that trick with real attention heads. The name that comes twice has a number in the pictures. Say which of two links the answer needs by cutting it on one page, then see whether it holds on six. |
| 19 | Add a pair of pupils or spokes to two circles. Give the next artist your sheet or just the caption “two circles”. Losing those strokes explains why a model passes on a richer working representation than the word we can read from it. Compare early and final predictions on the same recorded inputs, test a stopping rule and find a late reversal. No measurement of speed or of reply quality. |
| 20 | Spin a word wheel. Replay a different draw on the same wheel, then lock the pointer and fit a hotter or cooler ring beneath it. The sectors come from recorded model chances. Six spins can agree by accident. Make one answer repeatable and check it against the actual opening days. |
| 21 | Can a model that writes left to right solve a crossword clue? Repair a sign by sliding the words on either side of a gap. Watch a shutter hide the ending from a model predicting the next piece. Then move the whole puzzle in front of the answer line and test what the same model can do. |
| 22 | Turn “The cat is purring.” into practice questions. Each choice cuts a copy of the page, so that question and answer visibly come from one line. Try an untrue page. Create an answer key from a sentence of your own. Put recorded drafts in order and compare two saved copies on old and new notes. |
| 23 | Print a picture book before lunch. Move the pages between two rented presses. The same work fits in half the time, until you have to wait for ink. Watch the deadline slip while the rent keeps running. Compare this with graphics cards exchanging results. Forecast how surprised a model is by new notes from several real runs, then open a run with more distinct text. Test the limit of the forecast by reusing the text or changing the kind of writing. Keep the actual costs and measurements in the reading. |
| 24 | Find a scrap that says “fox →” and see that the model can’t know what the arrow means either. Lay three cards above it, turn them, and make the same scrap ask for a home, a colour or a sound. Keep the results on the table and compare them with just the scrap. Find the sheep that says “moo”: the page gives the pattern, not the facts. Lift the page off the stone and see that no mark stays. Then find the page on which a question gets an explanation. The empty page always stands beside the filled one. |
| 25 | Press three stamps into a thin layer of clay on the stone of lesson 24, and so choose one of eight voices that we really trained. Clear the page and hear the voice stay. Lift the clay and compare the same pocket question with demonstrations on paper. Point out whose pocket the model answered about and whether it followed the chosen habit. Put the clay back on the same stone. The two methods had different amounts of practice, so compare what lasts. See what tiny training loss leaves open when a new kind of question comes in. Decide which facts a planetarium guide needs on the page and which habit to train. |
| 26 | Teach a judge your taste in cakes. It learns from photos of two choices. Build higher until the sponge collapses, hide a cardboard box under the icing, win, and cut the winner open. Predict what a baker who practises for this judge will make by morning. Open the trays and trace how the first prize-winning box becomes common even though the judge never changes. Another photo doesn’t help, because a small box looks like a small cake. A knife does. Then find a cheat that a slice can’t show, and carry the idea to a chat model: its judge reads the whole answer, but it may not notice that a book in it doesn’t exist. |
| 27 | Build a ticket punch for a toy railway. Write a pair of stops once and try it for two different starts. A bad rule rewards a wrong journey. Fix the test for the last stop. Inspect the punch on a recorded answer before and after unfolding it. Regrade the same set of recorded replies. The habit that would earn more reverses when the checker can read a second line. Get a ticket punched with the wrong intermediate stop and repair the check. |
| 28 | A weaver has finished a cloth with a bird. Lay coloured threads on a clear layer and discover that colour appears only where two of them cross. Make a whole pattern from a few threads. Lift the layer off, see the bird unharmed, and lay on somebody else’s. Show how two tiny add-ons trained on the same recorded inputs can change which message gets priority. The threads illustrate the swap. They are separate from the training examples. Then try to colour two opposite corners: one layer always colours the other two as well, and a second layer solves it. The cloth is the trained model, the layers are LoRA, and the number of layers is the most its rank can be. Threads run in, crossings open and the layer lifts off as one sheet. Say where the picture stops: real threads have strengths, and their effect is added. |
| 29 | An old floor of small stones has holes. Drag or place whole pieces of border and sea. The neighbouring stones tell you which will fit. Then fill by hand the sign on a sail and a flag, where nothing does, because the floor opens tomorrow. Put a seal on the parts you’d swear to and unroll an old drawing: the sail had a small bird, and the drawing is torn at the flag. Repair it again with the drawing or with bare plaster. The floor is an answer and the reader was the model. The drawing is a source, the plaster is “I don’t know”. The reader knew what was made up, and a model often doesn’t say so. Try this on a phone number. Its shape can look right while the digits are wrong. |
| 30 | Make up a comic: a hat, a friend and three stops. An illustrator draws the last picture, and the hat and the friend are wrong. Go round the table: the illustrator sees only a frame with three places, and the first pictures have slid out. Pack the frame for a second try. The new picture needs a place too, and a small note holds two things. The note has its own spot and one button that says it takes a place. The strip is the chat, the frame is the context window, the note is a summary. Ask for a postcard from the first stop. That place is missing from the summary, so fetch it from the saved strip. The illustrator always fills missing details the same way, without peeking at your choices. Say where the picture stops: a person would remember, a model starts every answer from what is in the context. |
| 31 | Print a diary entry with wooden picture stamps. The reader’s friend can follow it even without letters. Then help a sign painter who has run out of the letter R: easy, and impossible from the front of a stamp. Let the reader say that the pictures give no clue or make a guess, then turn the stamps over. For the last job choose between looking more closely and turning a stamp over, and find a word that reads the same from both ends. The stamps are tokens and the reader was the model. A magnifier still shows a picture. Unpack a real single token, “banana”, to check a model’s count with letters. Say where the picture stops: letters are one cause of uneven abilities, and larger models have learned much of the spelling. |
| 32 | Three identical replies arrive through message tubes. Uncover the requests and the app’s records. Fit a new calendar page into the carrier’s file, replay the messages and compare the answers. Repair a station board where the lookup used the wrong train and the announcement can stay wrong after a correct lookup. |
| 33 | See two letters waiting for collection at a mail desk. Predict what a drafts-only rule will do, then close the outgoing mail slot. Read the text still sticking out of each envelope. Start over and give the assistant keys to the filing cabinet. Keep the delivery date without exposing the code. Tear permissions from a festival pass and test whether a concert enquiry can be handled safely. |
| 34 | Bring back inference, context and tool use. Write a message on a strip of paper. Put the five parts of a writing machine in order. A part that comes too early says what it is missing. Then turn the crank and watch your own words get cut, get their places, look back, and meet the chances. Draw a ball and see one piece printed. Ask what has to go in for the second piece: that piece alone, the old message, or the whole strip. Then let the strip go round. Compare the same question about an observatory with and without a tool result. The strip changes while the machine stays the same. Explain why a fresh chat has no name. The optional final quiz can also be opened directly and resumed independently. |

## Two lanes

The course teaches in two lanes. The first takes one idea at a time, and each lesson has its own picture. The second puts the ideas together in a model that the reader trains and opens up. Some ideas only make sense because of another one, and the second lane shows why.

The model of the second lane is a TLM, a tiny language model, at `#tlm`. It is real: `js/tiny.js` trains it in the browser from random weights, and nothing on the page is recorded. It has one layer with one head, knows 20 words and reads 24 made-up sentences. The page says so, because a reader must not take it for a chat assistant.

1. The reader sees a random guess, then trains the model and watches the guess settle. Twelve sentences that it never reads are the test.
2. The reader bets which word the model looks back at, and then sees where it looks.
3. Where a model looks doesn’t prove why it answers. So the reader cuts the link and tries other places. Without the link every place gets the same word.
4. After that, every word can be opened and every link can be cut.

A part joins the model only when the reader can first watch the model fail without it. Two layers and more heads did not help with the sentences we tried, so the model has one of each. The sums use only arithmetic that all browsers round alike, so the same start gives the same model everywhere. This is a trial. The start page links to it. Next come the training sentences as cards that the reader sorts.

### The tiny model in the lessons

Five lessons have a part of it. Each part shows one thing that this model really does. Its last line names what is still missing in lessons 15 and 16, and a related lesson in 3 and 5.

Lessons 3 and 5 are a trial with one card. The button for the model is there from the first step, greyed out, with a line that says when it opens. Its label says what will happen (“Train a bigger model on my lines”). When the exercise is done, it stands beside the result with one sentence that says why. The model then takes the place of the exercise in the same card. Its first screen says what this model is, how it differs from the exercise and what to press. “Back to the exercise” leads back to the same result. The exercise counts as complete before that, so the model is a next step and never a condition. Each time it opens, it starts from the beginning, and nothing of it is saved. Lessons 15 to 17 keep their part in a second card below the exercise until the trial shows which way is better.

| Lesson | What the reader does | What the model shows |
| --- | --- | --- |
| 3 | Trains it on their own three lines from the exercise and watches all 1,584 weights. Then takes the lines away, puts the starting numbers back and trains it again. Last, bets on a line with only the other clue | Without the lines it still suggests the drink. With its starting numbers back it has forgotten. The same start and the same lines bring the drink back. A line with only the other clue gets the other drink from the same weights. |
| 5 | Trains on three made-up websites, finds the one that spoils the pile, and trains again. Then leaves out the good pages about water | With wrong pages it gets every river wrong. Without any pages about rivers it answers just as surely and never says that it doesn’t know. |
| 15 | Trains a model that sees only the last word, and bets whether it notices another place | River and city get the same word. |
| 16 | Bets where “sea” will be, then trains the model and watches the places move | Places by the water push the guess to “fish”, places in town to “money”. |
| 17 | Bets where the model looks, then cuts that link | Without the link every place gets the same word. |

Lessons 18 and 19 have no part, because more heads and layers did not help this model. They keep their recordings of a larger one. Don’t say in lesson 16 that similar words lie close together inside the tiny model. We measured it and they don’t. What they do share is where they push the guess. The start in lesson 16 was picked because it shows this clearly, and the text says so. Lesson 5 keeps its own exercise with the filter, because that shows how a few human choices spread to many pages. A new pile always trains a new model from the start, and the last run stays on the page to compare. The three websites are not the reader’s shop file, and the page says so. The file goes on to lesson 7 unchanged. A talk leaves these parts out.

In lesson 3 a drink is one entry in the model’s word list, whatever its name. So the names can’t change what it learns, but the random start can. We tried 60 starts with both choices. The model always learned the three lines, but on a cold morning it suggested the drink of the extra line in only 83 of 120 runs. The start in the lesson was picked because it does so for both choices, and the page says that. Without the extra line this start already suggests the second drink, so never say that the line tipped the balance. The reader’s own message stays with the two weights, because the tiny model knows only 20 words.

## Rules for every lesson

1. Begin with a puzzle the reader has a reason to solve. Put its subject at the top and the concepts just before the exercise. What might someone expect? Let the reader make that prediction, or build something that relies on it, before showing the result. Explain the mechanism with evidence from their attempt. A definition alone cannot do this.
2. Each lesson answers a question that the one before left open.
3. Give one clear job at a time. Show the first move on the material. Distinct phases get named steps. Carry the work forward, let the learner revisit it and try a fresh case with less help.
4. The explanation is on the page, not behind a button. Optional arithmetic and Python examples fold away. The whole course works without opening either.
5. Every lesson has the same parts, in the same order:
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

## Part 1. How a language model predicts

Finish a sentence. See how a learned connection differs from an exact rule.

1. Do the model’s job. Each chat hands over a page, the model suggests what could come next and the application adds one piece. The new page gives the next turn its context.
2. See how word guessing became a chat. Each new invention tackles a limit a reader has already met. The standalone timeline gives each example a date and a source.
3. Train a model to suggest your drink. A weight is a learned number that controls how strongly a clue affects the next guess. Training changes the strength. The words of a message determine which strengths are used. Compare this with a recorded experiment on a larger model.
4. Compare your judgement with an exact search. A rule can match the right word in a denial or miss damage described in other words. Give it a new case and explain the result.

## Part 2. How models learn from mistakes

Prepare examples, train a small model and check it on examples you kept aside.

5. Prepare a training file. A public collection like FineWeb could fill millions of books. Who has time to read them all? Use a few labels to guide a filter and inspect how one choice spreads to other pages. Each simulated page is a short excerpt. The filter compares the original texts and the file keeps the original languages. The opening days and pickup time should survive. Keep the download, show a recorded conversion to pieces and distinguish preparing data from training a model.
6. Build a tokenizer. One token is one entry in a list. Building the list happens once. The tokenizer reuses it whenever you send text. One test uses five available places in a pretend chat to show why the length in tokens matters. Each recorded message comes back unchanged.
7. Turn a text completer into an assistant. Feed a single local model text, demonstrate the reply you want and rank possible captions. Freeze a copy at each stage. The first copy is the base model. The same rain scene lets the reader compare what each stage taught. A fresh scene distinguishes a demonstration from a preference.
8. Spot a second report of the same problem. An artificial neuron combines weighted clues with a bias. Labels teach it how far to lean. The same inputs must give the same answer.
9. Grade a prediction. A teacher sees two wrong guesses. A loss function distinguishes a near miss from a confident mistake. A fitness function can compare candidates on a goal we choose.
10. Correct a prediction with gradient descent. Loss grades the current guesses. A gradient tells us how a small change to each weight would affect it. Compare the directions given by one example and two contrasting examples. A shared weight can stay put while other weights learn.
11. Set the size of each correction. Run a tiny model in the browser. Watch what happens to both predictions when the learning rate changes.
12. Separate gift tags with a pair of cuts. One straight line cannot separate opposite corners of a square. A hidden layer produces two yes or no clues whose combination can.
13. Trace a mistake back through a network. Backpropagation estimates how changing each weight would affect the loss. Gradient descent uses that information to make a correction.
14. Test two underwater cameras. A perfect practice album hides a shortcut. Open an unseen dive to find it. After adding that dive to the training album, use fresh pictures to test again.

## Part 3. How a model uses context

Follow a word from its neighbours to the clues that change its meaning.

15. Follow footpaths in the snow. Learning by counting. The depth of a path is how often one word followed another. The reader first makes the paths, then sees a walker with one word of memory go wrong at a fork, tries to repair it with more examples and can’t, and takes the fork apart with one more word of memory. The kitten beside the cat’s path shows what counting lacks, and lesson 16 picks it up.
16. Arrange a night sky of words. A place for every word. Embeddings, and how neighbours in text become neighbours in a space. The answer to the kitten in the snow of lesson 15. “Cat” and “milk” share sentences and stay far apart, “hot” and “cold” share gaps and end up close. The real model agrees: hot and cold are closer there than cat and kitten. The one star for “bat” leads to attention.
17. Follow a word back to its clues. Attention lets a token combine information from other tokens. Block a whole word for all later positions in one experiment. In another, block one link and read the top three predictions.
18. Look at parallel attention heads. Different heads can use different links in the same sentence. Check what happens when one stops passing information.

## Part 4. How text becomes a reply

Look inside a model, choose its next word and train it on unfinished sentences.

19. Pass a sketch through the layers. What goes forward is the working sketch. Its caption stands for a rough preview of a word. When the caption looks settled, try stopping the model there. A match for one word can hide a change on the next.
20. Spin a word wheel. A new spin on the same wheel shows sampling. Changing the temperature redraws the sectors underneath a fixed pointer. Test the difference between a run of identical first words and taking the leader every time.
21. Give a writer both sides of a gap. BERT can read the words on both sides. A writer predicting the next piece sees the text before that piece. See how a writer can solve a gap by answering below a complete puzzle.
22. Turn a sentence into training examples. Self-supervision gives next-piece prediction an answer key: one cut through a sentence makes the question and the answer. A false claim can be a training target. Order three recorded drafts of a small model and decide whether to keep training by looking at examples held back from practice.
23. Estimate a training bill and predict what the model will learn. Use Olmo 3’s published cost estimate to test a shorter rental. Then make a prediction from fifteen runs of the same small model. Compare a larger collection with repeated reading, and familiar writing with an unfamiliar kind of text. These are separate experiments. A forecast needs comparable runs and its uncertainty belongs on the page.
24. Steer a base model with examples in the prompt. The model is a stone, and the prompt is a page that lies on it. Three cards decide what an arrow means, and the recorded answers follow the cards, including a wrong one. Lifting the page takes the pattern away, because the weights never change in this experiment. The next lesson presses the examples into a layer on the same stone.

## Part 5. How training shapes behaviour

Teach by example, compare replies and decide what earns a reward.

25. Fine-tune a model on your choice of replies. The base model stays a stone, and the training is a layer of clay on it that keeps the marks of the examples. Match the learner’s three choices to recorded runs with one small model. The bare and fine-tuned versions get the same question alone. In a separate test the bare model sees one example per habit on the page. Say where an adapter stores its change, and that training can also change the base itself. Show the unseen cases that go wrong, because a voice also turns up where it doesn’t belong.
26. Teach a reward model and find its blind spot. In this example of reinforcement learning from human feedback (RLHF), the visitor picks cakes, the judge learns from photos of them and a baker practises for the judge’s ribbons. The best photo belongs to a cardboard box under icing, and the cut through it is the moment to remember. The judge lacks a feature. More of the same photos don’t help, a look inside does. No judge notices everything, so the visitor looks for the next gap. The page says that the reward model of a chat usually reads the whole answer.
27. Teach a route planner with a ticket punch. An automatic check is a reward function. Compare two ways of answering a route question and test what the check misses. The optional reading keeps the measured example with two bills.
28. Change a finished cloth. Fine-tuning with LoRA. A clear layer with a few threads changes the look of a cloth that nobody may cut. What happened gives the evidence from two rank-one add-ons for Qwen3 0.6B, trained on opposite wishes, and from our separate run that trained many tables and merged the result.

## Part 6. What an assistant can do

Find the limits of a model’s knowledge and give it the right evidence, tools and permissions.

29. Fill the holes in an old floor. Hallucination: why it makes things up. The reader makes something up without wanting to, because a hole has to be filled, and sees that nobody can tell. What happened gives the evidence: the base model invents an opening time, and the chat model gets Sunday wrong with the hours in front of it when it’s asked two things at once.
30. Draw a comic through a small frame. Context window. The reader sees the whole strip and expects the illustrator to know it, too. What happened gives the evidence: without the message about the opening day, the model invents one from the story that stayed, and in a list that fits it overlooks an order in the middle. Inspect the request to distinguish an omission from a visible detail the model overlooked. Reusing the calculation for earlier tokens saves work. A separate memory tool can bring saved facts into a later request in lesson 32.
31. Write with wooden stamps. Good at hard things, bad at easy ones. The reader tells a story without letters and fails at a question for a schoolchild, so the failure can’t be about being clever. It takes up the joined keys of lesson 6. What happened gives the evidence: ten recorded words with a usable sentence each and one right count. The words were chosen before the answers were seen.
32. Check whether a tool ran. Separate a model’s words, its request, the app’s actions and the evidence in a reply. All records and tool calls are simulated.
33. Protect private information. A simulation puts the same permission on two messages. An unsent draft can already contain the secret. Compare read access with sending permission. Test the choice on a different task.

## Part 7. Putting it together

Review a draft and explain which parts need a person to check them.

34. Build a writing machine. From your message to an answer. The parts are the pictures of the earlier lessons, and the reader’s own words connect them. The route is real, and the answers are ours, which the page says. The exercise is complete when the reader has picked the explanation that fits a new case. The final quiz behind it has examples from every part of the course and a sale announcement to check against a plan. It saves the visitor’s place in this browser, also from before the machine existed, and they can practise just what they missed. The typed message is not saved.

## Numbers in the texts

A number stands in a text when the reader needs it: a size, a date, a result, or how often to press. It never sets a rhythm and never announces itself: not “one story”, “three threads” or “two things”. Say what the things are instead. A heading names its subject, and `tests/text.test.mjs` refuses a heading that counts.

## Large words

Only, never, nothing and cannot have to be true of every model. When they aren’t, the text says usually, names the model it means, or says at which stage. A reading that we haven’t tested is called possible.

## Titles

A title says what is in the part or the lesson. A figure of speech says nothing about it. Turn the title round as a test: when nobody would ever do the opposite, such as using something with closed eyes, it is a slogan. The curriculum pairs each job with the AI term it teaches. Use the job to picture what a learner will make. Use the term to find a reference again. The slug stays the same when a lesson moves.

## The start page

About distinguishes the small models that learn from the visitor in the browser from the recorded replies of language models. It links straight to the feedback experiment.

It distinguishes training from use with a worked example. The curriculum names the ideas in the order someone meets them. Somebody can take all lessons in order or start with the part they need. The heading for each part opens a list of the lessons in it, with links to earlier concepts. Everything else stands behind About at the top. The heading says what the page is, an interactive course, and what about. The text reads like the description of a professional course: what it is about, who it is for, and the time it takes. It needs no earlier knowledge, and it doesn’t say so: what isn’t there needs no sentence. Its headings are the ones people know from a course description, such as “What you will learn” and “Course structure”. It makes no jokes about how little somebody needs to know.

## Marks in a lesson text

`js/text.js` turns these into markup. `tests/text.test.mjs` checks that none is left over and that every link leads somewhere.

- `## The hill` starts a stop.
- `==the sentence that matters==` is marked like with a highlighter. At most one in a stop, and only words somebody should remember.
- `[words](key)` links to a source or a talk in `js/sources.js`. The link sits on the words that make the claim. A paper is linked only when it supports exactly that sentence.
- “lesson 9” becomes a link to that lesson by itself.
- `cards`, `table`, `bars`, `facts` and `bits` from `js/kit.js` are the small pictures made of words.
- `js/diagram.js` draws what happens in which order. `flow` is one step after the other, `loop` leads back to the first box, and `sequence` shows who sends what to whom, and `inside` shows that each thing is a part of the one before. Use `sequence` when somebody or something answers, and `loop` when it starts again: a box that says “start again” is an arrow.

## An activity has one surprise

- Before an activity is built, its surprise is written down in one sentence, and the surprise is the core of the lesson. In lesson 15 a sheet that only counts writes “Your order is hungry.”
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
