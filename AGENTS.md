# Learn AI

A static page: a course of 34 lessons about how language models work and learn. `course.md` holds the story, the analogy and the rules for a lesson. A change to the story goes in there first.

The reader uses AI as a chat and has never seen the inside. If a person who works in marketing cannot follow a lesson, the lesson is wrong. The same page is shown on a big screen during talks.

## Rules

- A lesson uses only words that an earlier lesson explained. One lesson, one task, one way forward.
- Every number about a real model comes from a recording in `data/`, made by a script in `tools/`, or from a source in `sources.md`. Never edit a recorded number by hand and never round one into a new claim.
- The lessons about training calculate live with `js/math.js` and `js/lab.js`. Their messages, clues and labels are in `js/data.js`. All customers are invented. Changing a clue or a label changes the story: the tests hold the outcomes that the texts mention.
- No framework, no build step, no request to another host, no tracking. Fonts are in `fonts/` with their licences.
- Colours, type sizes and spacing are variables at the top of `css/style.css`. The drawing inks stay the same in light and dark.

## Structure

- `js/lessons/*.js` hold the texts, `js/play/*.js` the activities, `js/draw.js` the drawings. `js/structure.js` orders the jobs Pip learns. `js/course.js` joins each job to its text and activity by slug, and the start page, the curriculum, the glossary and the links between lessons come from it.
- An activity has `start()`, `act(state, name, value, which, data)`, `draw(state, data)` and `tell(state, data)`, and `needs` for its recordings. A state is a plain object and is never changed in place, so Undo works everywhere. `draw` returns the board, the task beside it and `done` when the task is finished. `tell` is the sentence for a screen reader.
- `js/kit.js` has the parts that activities share: buttons, bars, sliders, slips.
- `js/app.js` does routing, undo, focus and the panels behind About, Curriculum and Glossary. `#descent` opens a lesson, `#descent-try` opens it at the task, `#descent-stage` shows only the question and the task for a talk.

## Teaching

An exercise makes the reader want the explanation before it gives one. The order is: a puzzle, the reader's own expectation or something they build, the evidence, then competing explanations. Pressing buttons until something turns green is not a lesson.

- An exercise declares its puzzle, and `tools/teaching.mjs` walks over its screens to see that the result stays hidden until the reader has committed: `puzzle: { commit: ['expect'], reveals: [{ text: 'is not a good present', from: 'first-word' }] }`. `commit` names actions, `from` the recording that holds the words. Use a list for more than one puzzle.
- The same tool holds the other rules, each with a bad example in `tests/teaching.test.mjs`. A mistake that comes back becomes a rule there, with its bad example.
- `tools/teaching-debts.json` lists the lessons that broke a rule when the checks arrived. It may only get shorter. Never add to it and never loosen a rule to get a lesson through.
- The tool can't tell whether a puzzle makes anybody curious. A person who doesn't know the answer has to try it.

## Check

```bash
npm run stamp   # after every change in js/ or css/, so that no browser mixes old and new files
make check      # all tests. CI, the commit hook and the push hook run the same
make teaching   # what each lesson still gets wrong; LESSON=next for one
make paid       # after a repair: takes it off the list
make hooks      # once per clone
python3 -m http.server 8000   # then open http://localhost:8000
```

`tests/play.test.mjs` plays every activity over all its buttons. Look at a changed lesson at 360 px, at 1440x900 and, with `-stage`, at 1920x1080, in light and dark.
