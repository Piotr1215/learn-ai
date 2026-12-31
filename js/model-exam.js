// Lesson 14. Seven practice lines, and the seventh holds a mistake or not. The two test lines are in neither set, so only they show whether the model uses the light.
import { ask, unknown } from './shared-model.js';

const say = (name, light, act) => ['the', 'light', 'is', light, '.', name, 'must', act], ANSWER = 7;
const six = [...['anna', 'ben', 'carla'].map((name) => say(name, 'red', 'stop')), ...['david', 'emma', 'felix'].map((name) => say(name, 'green', 'go'))];
const seventh = { keep: say('emma', 'red', 'go'), correct: say('emma', 'red', 'stop') };
const unseen = ['David', 'Felix'].map((name) => ({ text: `The light is red. ${name} must`, target: 'stop' }));

export function examLesson(choice) {
  const options = [{ id: 'keep', label: 'Keep the line “Emma must go”' }, { id: 'correct', label: 'Correct it to “Emma must stop”' }], id = Object.hasOwn(seventh, choice ?? '') ? choice : 'keep';
  return {
    lead: 'Red means stop and green means go. One of the seven practice lines gets it wrong: “The light is red. Emma must go.” Choose what to do with it. Then test your model on two lines that it never practised.',
    example: `The light is red. Emma must ${seventh[id][ANSWER]}`, options, selectedOption: id, action: 'Train on these seven lines',
    why: 'A model can get every practised line right and still miss the pattern behind them. Lines that it never practised can show that.',
    // Only the last word counts. The names and the lights are given, so there is nothing to guess about them.
    recipe: { id: 'test', cards: [...six, seventh[id]].map((words) => ({ words, from: ANSWER })), steps: 160, rehearse: 0.25, probes: unseen },
  };
}

// How many lines it gets right: of the seven that it practised, and of the two that it didn't. A model that has never met a word can't have the line right.
export function examScore(model, { cards, probes }) {
  const right = (line, answer) => !unknown(model, line).length && ask(model, line).word === answer;
  return { practice: cards.filter(({ words, from }) => right(words.slice(0, from).join(' '), words[from])).length, test: probes.filter((p) => right(p.text, p.target)).length };
}
