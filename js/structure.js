// The order of the numbered lessons is shared by the route, quiz and progress.
export const chapters = [
  {
    title: "Prepare the data",
    brief: "Choose and clean the text. Split it into pieces called tokens.",
    gain: "how a collection of pages becomes a sequence of tokens",
    transition: "You have text in pieces. The model still needs a way to represent each piece.",
    jobs: [
      ["library","Prepare a training file"],
      ["pieces","Turn your text into pieces"],
    ],
  },
  {
    title: "Build the model",
    brief: "Give each token a set of numbers. See how a transformer uses them to predict the next token.",
    gain: "how a transformer uses words and their positions to make a prediction",
    transition: "The parts are in place. Now we need examples that tell the model when it guessed wrong.",
    before: [["tokens","pieces"]],
    jobs: [
      ["rows","Arrange a night sky of words"],
      ["uneven","Find out why it can’t count letters"],
      ["model","Train on your examples"],
      ["neuron","Teach a neuron to sort messages"],
      ["layer","Put neurons in between"],
      ["transformer","Let a word look back"],
      ["bert","Give a writer both sides of a gap"],
      ["attention","Follow a word back to its clues"],
      ["layers","Send a sentence up through the layers"],
      ["history","Explore the timeline"],
    ],
  },
  {
    title: "Pretrain it",
    brief: "Use the next word in the text as the answer. Measure the error and correct the model’s weights.",
    gain: "how ordinary text supplies training examples and how each correction works",
    transition: "Pretraining gives us a base model that continues text. We want an assistant that answers questions.",
    before: [["weights","model"],["transformer","transformer"]],
    jobs: [
      ["reading","Turn a sentence into training examples"],
      ["loss","Grade a prediction"],
      ["descent","Correct a prediction with gradient descent"],
      ["backpropagation","Trace a mistake back through a network"],
      ["scale","Plan a large training run"],
    ],
  },
  {
    title: "Fine-tune it",
    brief: "Keep training the same model with examples of helpful replies and feedback from people.",
    gain: "how examples and feedback can change the replies a model gives",
    transition: "Training is over. Now the weights stay fixed while the model uses your message to write a reply.",
    before: [["pretraining","reading"],["loss","loss"]],
    jobs: [
      ["replies","Teach a model your style"],
      ["preference","Teach a model what a good reply is"],
      ["practice","Let a program reward the right answers"],
      ["lora","Change a model with a small add-on"],
    ],
  },
  {
    title: "Use the model",
    brief: "During inference, the weights stay fixed. Change the prompt, add evidence and try tools.",
    gain: "how a chat writes a reply and what you still need to check",
    transition: "",
    before: [["tokens","pieces"],["fine-tuning","replies"]],
    jobs: [
      ["next","Ask for the next word"],
      ["chances","Spin a word wheel"],
      ["base","Get an answer out of a base model"],
      ["sure","Find out where a made-up detail comes from"],
      ["memory","Find the message that the model never got"],
      ["tools","Give the model a counting program"],
      ["attacks","Protect a private code"],
      ["whole","Write a whole reply"],
    ],
  },
];

// An experiment belongs to the reading for one lesson. Its original URL
// still works, but it never adds a step to the main route.
export const extensions = [
  { slug: 'stride', parent: 'descent', mission: "Set the size of each correction",
    idea: "The learning rate sets the size of a correction. With the same slope, twice the rate moves a weight twice as far. A step that’s too large can make the next guess worse." },
  { slug: 'exam', parent: 'reading', mission: "Test your model on new questions",
    idea: "Set aside examples before training. If the model keeps improving on the practice lines but gets worse on the ones you held back, it’s overfitting. You can stop earlier or give it more varied examples." },
  { slug: 'counting', parent: 'history', mission: "Count what comes after “is”",
    idea: "An early approach counted pairs of words. After “The cat is” and “The dog is”, a bigram model sees only “is”. That gives it the same prediction for both animals." },
  { slug: 'heads', parent: 'attention', mission: "Look at parallel attention heads",
    idea: "One attention head can bring in a clue from an earlier word. Several heads can look for different clues at the same time and combine what they find." },
];
const numbers = new Map(chapters.flatMap(part => part.jobs).map(([slug], i) => [slug, i + 1]));
export const numberOf = slug => numbers.get(slug);
