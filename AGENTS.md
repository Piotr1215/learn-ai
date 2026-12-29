# AI by hand

A static page where people learn how a language model writes and learns by doing its work themselves. No model runs in the browser and nothing is sent anywhere.

The reader uses AI as a chat and has never seen the inside. If a person who works in marketing cannot follow a stop, the stop is wrong. The same page is shown on a big screen during talks, so every stop has its own address and starts fresh.

## Rules

- Every number about a real model comes from a recording in `data/`, made with `tools/record.py`, or from a run named in the code. Never edit a number by hand and never round one into a new claim. `npm test` checks that they fit together.
- The training chapter calculates live with `js/math.js`. Its messages, clues and labels are in `js/data.js`. All customers are invented. Changing a clue or a label changes the story: the tests hold the outcomes that the texts mention.
- Explain a term when it first appears, after the reader has done the thing it names.
- No framework, no build step, no request to another host, no tracking. Fonts are in `fonts/` with their licences.
- Colours, type sizes and spacing are variables in `css/tokens.css`. The drawing inks stay the same in light and dark.

## Structure

- `js/entries.js` lists the stops in reading order. Home, the Questions sheet and the links between stops come from it. A stop that is not in the list is never linked.
- `js/views/<stop>.js` exports `start(latest)`, `act(state, name, value)`, `draw(state)` and `tell(state)`. A state is a plain object and is never changed in place, so Undo works everywhere. `draw` returns HTML text, `tell` is the sentence for a screen reader.
- `js/app.js` does routing, undo, keys and focus. A button carries `data-act` and `data-value`, and `data-hotkey` when a key presses it.

## Check

```bash
npm test
python3 -m http.server 8000   # then open http://localhost:8000
```

Look at a changed stop at 360 px, at 1440x900 and at 1920x1080, in light and dark.
