# One model through the course

## Purpose

Someone who uses a chat should be able to describe the problem a lesson solves, try a change and see its effect on their own model. [The course guide](../../course.md) sets the sequence. These checks cover what must stay true when moving between lessons.

## Preconditions

Open the static course with JavaScript in a browser. Training and questions work without a network service or account. A fresh tab has no trained words. A saved place in the course or quiz does not imply a trained model.

## Inputs

The first file contains the pages the reader kept after filtering, cleanup and a choice of cutoff date. The weights exercise accepts two different drink names of up to 24 characters. Each name is a single entry, even with spaces. When a name is also an ordinary word the inspector offers both entries with separate labels. The reader builds a test line from the searchable list of words the model knows. Later training uses the chosen examples and corrections.

## Outputs

The five stages have 29 lessons. Four optional experiments have their own links and do not advance the lesson count. Each lesson opens with a question, on one page with its exercise, explanation, facts and sources. The reader makes at least one choice before a result. Give a goal and instructions before the action. Explain what happened, whether training changed any weights and what is still unresolved. The next lesson answers that problem. Keep the presenter view and Python. Each lesson exists once. A training lesson shows the change in place. “View my model” takes the reader to the comparison. The header opens the latest model from any lesson.

For a training round show the same line as the model finished it before and after training, then the chance of the intended word, the favourite and an earlier answer where available. In the inspector compare rounds, try a different line and inspect actual weights and their changes. Name a missing word when comparison is impossible. Keep recordings clearly labelled. Provide searchable facts with sources, an optional local hint, a question the learner can edit and copy to their own chat, and a final quiz.

## Transitions

1. Selecting and saving examples only prepares a file. Training on that file creates the first round. Teaching another line continues on those weights. Additional vocabulary must preserve existing rows.
2. Keep the same line and correction through loss, a trial on one weight, backpropagation and step size. Testing one weight twice shows why doing this for every weight would be costly. Working backwards reuses the calculation to find the slopes. Applying the correction changes weights. A large step that can break an earlier prediction stays a preview.
3. Distinguish fitting practice lines from making a prediction on a new line. Later examples and selected replies train the same model. Removing a temporary signal or showing a recording leaves it intact. Repeating a choice can continue from the latest round. Undo allows an alternative from the previous round.
4. Finish a round before adding it to history. Preserve it across reloads in this tab. Undo restores the previous model including the numbers needed to continue training. Clearing the model removes its examples and rounds. Quiz progress has a separate lifetime.

## Invariants

Reading, opening Help, viewing earlier rounds, a Python experiment, testing a copy and replaying a recording cannot train the learner’s model. No partial round can replace a completed one. Work with the measured result even if the favourite stays the same. State that the starting numbers were chosen. Keep the exact correction in the optional Jupyter notebook for that lesson. The browser runs a short example.

Only a deliberate request can expose the reviewed question to a compatible browser assistant. Closing Help ends that access. Without that API the editable question and local hint still work. The course itself makes no request to a chat provider.

## Failure behavior

If training is cancelled, keep the last complete model. If the browser refuses to save either the file or the model, keep the live work in memory, remove any stale copy of the affected item where possible, and warn that a reload may lose it. A successful save of the other item must not hide that warning. Remove the warning after the failed item is saved successfully or the model is cleared successfully. A broken saved file must not discard a valid model, and a bad history must not be presented as a trained model.

When opening a later lesson in a fresh tab, identify the supplied examples or offer to train first. If a reader has a saved place but no file or model, offer lesson 1 alongside their place. Keep an existing quiz attempt on the questions it started with.

If the startup script cannot load, the HTML itself must explain how to recover. Reloading the same tab should open the requested lesson with the saved model intact. The recovery text goes away once the course is ready.

## Properties

- With the same start, examples and choices, training after a reload or undo gives the same weights and next prediction as an uninterrupted run.
- Each input file choice reaches training. An exercise that collects pages keeps exactly the selected text. The same drink name keeps its identity. New names cannot appear in older snapshots.
- The displayed correction, the change in each weight and the exact correction in the Jupyter notebook agree. Compare the direction found by two trial predictions with the backward pass.
- The place examples give identical predictions when only the common last word is available. Model tests, recorded examples and exact results from a tool are distinguishable.
- Feedback precedes the next question. The retry includes only errors and keeps the first score. The full exercises show instructions even on the projector. All routes work with keyboard and touch.
