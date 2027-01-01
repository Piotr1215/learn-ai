# Learn AI

A static course about how language models work and learn. Its five stages have 29 lessons. Four optional experiments have their own links and do not count as lessons. `course.md` holds the story, the analogy and the rules for a lesson. A change to the story goes in there first.

The reader uses AI as a chat and has never seen the inside. If a person who works in marketing cannot follow a lesson, the lesson is wrong. The same page is shown on a big screen during talks.

## Rules

- A lesson uses only words that an earlier lesson explained. One lesson, one task, one way forward.
- Every number about a real model comes from a recording in `data/`, made by a script in `tools/`, or from a source in `sources.md`. Never edit a recorded number by hand and never round one into a new claim.
- The reader trains one model in the tab using `js/shared-model.js`. The longer exercises also calculate live with `js/math.js` and `js/lab.js`. Their messages, clues and labels are in `js/data.js`. All customers are invented. Changing a clue or a label changes the story: the tests hold the outcomes that the texts mention.
- No framework, no build step, no request to another host, no tracking. Fonts are in `fonts/` with their licences.
- Colours, type sizes and spacing are variables at the top of `css/style.css`. The drawing inks stay the same in light and dark.

## Structure

- `js/lessons/*.js` hold the texts, `js/play/*.js` the activities, `js/draw.js` the drawings. `js/structure.js` orders the questions on the start page and in the course. `js/outline.js` joins each job to its text and loads its activity group on demand. Checks and storyboards import `js/course.js` to open all of them.
- An activity has `start()`, `act(state, name, value, which, data)`, `draw(state, data)` and `tell(state, data)`, and `needs` for its recordings. A state is a plain object and is never changed in place, so Undo works everywhere. `draw` returns the board, the task beside it and `done` when the task is finished. `tell` is the sentence for a screen reader.
- `js/kit.js` has the parts that activities share. The activity supplies the illustration that explains its own idea.
- In the lesson text, `words` names the concepts the reader uses in the activity. Put extra terms in `readingWords`. Both go in the glossary.
- Each lesson exists once. Readers found a second, shorter set of lessons confusing, so never add one. `js/model-path.js` holds what each lesson trains, the problem it leaves open and the question of the next one. The bar “See how your model changed” sits under the Python bar of each lesson. `js/tlm.js` draws it and the page at `#tlm`. Keep training deliberate. A prediction, recording, preview, filter or navigation must leave the reader’s numbers alone. `js/model-history.js` keeps the examples and training rounds in this tab. `js/model-report.js` shows the evidence from the reader’s own attempt.
- `js/tiny.js` is the tiny language model that trains in the browser, `js/tlm.js` its page at `#tlm`. Its sums use only `+ - * /` and `Math.sqrt`, so that every browser learns the same model. No `Math.exp`, `Math.pow` or `Math.random` in there.
- `js/app.js` does routing, undo, focus and the panels behind About, Curriculum and Glossary. `#descent` opens the lesson with its exercise, explanation, facts and sources. `#descent-try` goes straight to the concepts and the exercise. `#descent-stage` opens a fresh exercise for a talk. `#facts` collects the claims and sources. `#whole-quiz` opens the final quiz.

## Teaching

A lesson begins with a real problem that the previous lesson left open. Show “Your goal” and “What to do” before the controls. Put the result in ordinary words beside the example and show which part of the model changed. The result of an exercise is its concept. A chance that went up is a detail for the bar below it.

The course follows somebody who trains their own model: train, hit a problem, learn the idea that solves it, train again. An idea may need theory first. Such a lesson is listed in `background` in `js/instructions.js`, and the page says that it doesn't train the model. Every lesson needs one moment in which something falls into place. Name it, with its screen, before you build.

The picture is the concept itself: a network is drawn as a network, never as gift tags. Foundations come first. Every term in `words` is explained on a screen of the exercise, at the moment it happens. Theory that nobody needs for the exercise goes in `readingWords` and the reading.

Test a lesson with three questions. Which problem did the previous lesson leave? Does the exercise itself solve it, using every concept named under “Concepts you will learn”? What can a reader say about each concept afterwards, in their own words? Take out a step that belongs to another lesson's concept.

Each activity should give a reader a picture they can use to explain a new case. Choose an example that stands alone. Retire the shared assistant story. Put “Concepts you will learn” before the exercise. Make the question clear and give the reader a reason to build a model or test a prediction. Explain what their decision changed and show how the effect carries over.

Let movement show a part of the mechanism. Give the same evidence in a still frame for readers who prefer reduced motion. Keep calculations and exact scores in the optional reading. Work out what a learner can make or change before deciding on controls.

- An exercise declares its puzzle, and `tools/teaching.mjs` walks over its screens to see that the result stays hidden until the reader has committed: `puzzle: { commit: ['expect'], reveals: [{ text: 'is not a good present', from: 'first-word' }] }`. `commit` names actions, `from` the recording that holds the words. Use a list for more than one puzzle.
- The same tool holds the other rules, each with a bad example in `tests/teaching.test.mjs`. A mistake that comes back becomes a rule there, with its bad example.
- `tools/teaching-debts.json` lists the lessons that broke a rule when the checks arrived. It may only get shorter. Never add to it and never loosen a rule to get a lesson through.
- An exercise with hundreds of screens gets a way through it in `tools/ways.mjs`. The checks and the storyboard press it like a reader, so the end is checked too.
- When someone must type before they can continue, label the field and link the reason to it with `aria-describedby`. Give them a way to proceed if they have no basis for a guess.
- Read the storyboard with fresh eyes. Why does this question matter? Can a reader tell what their action will do? Did the result explain their choice? Which picture can they take away? Judge the suggestions on their merits.
- The tool can't tell whether a puzzle makes anybody curious. A person who doesn't know the answer has to try it.

## Check

Somebody is working on the machine you run on, and heavy checks make its fans loud. Run one light check at a time: a test file, a lesson or `make teaching`. GitHub runs the full set: `make ship` sends the commit there, waits, and moves `main` only when every check passed. Never push to `main` by hand.

```bash
npm run stamp   # after every change in js/ or css/, so that no browser mixes old and new files
make check      # offline tests, one file at a time. Leave the full run to CI
make ship       # every check on GitHub, then publish. A few minutes
git push origin HEAD:refs/heads/pictures/next   # a picture of every screen of one lesson, then: gh run download -n pictures
npm ci --ignore-scripts  # once for the browser checks, with Chrome installed
make browser LESSON=next   # play one lesson in Chrome. CI plays all of them
make python     # after a change in python/ or js/examples.js: every full program, twice
make teaching   # what each lesson still gets wrong; LESSON=next for one
make storyboard LESSON=next   # the lesson as a reader meets it, with leads for a critical read
make paid       # after a repair: takes it off the list
make hooks      # once per clone
python3 -m http.server 8000   # then open http://localhost:8000
```

Pre-commit runs the machine hook. Pre-push looks for a successful check of the commit. `make ship` also verifies the latest push to `check/<commit>` passed the full workflow for that commit before it can reach main. The live keyboard and phone checks run separately after Pages publishes the site.

`tests/play.test.mjs` tries actions directly. CI also follows a route through each exercise in Chrome at phone, tablet, desktop and talk sizes. It checks the layout at each stop and the way out at the end. Look at a changed lesson at 360 px, at 1440x900 and, with `-stage`, at 1920x1080, in light and dark.
