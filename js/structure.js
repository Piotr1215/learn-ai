// The questions that follow from each lesson set the order. The short topic
// names, lesson texts and exercises are joined by slug in course.js.
export const chapters = [
  {
    title: "How a language model predicts",
    brief: "Finish a sentence. See how a learned connection differs from an exact rule.",
    gain: "why a plausible offer still needs checking",
    jobs: [
      ["next", "Change the start of a reply"],
      ["history", "See how word guessing became a chat"],
      ["model", "Train a keyboard to suggest your drink"],
      ["rules", "Catch a complaint that uses different words"],
    ],
  },
  {
    title: "How models learn from mistakes",
    brief: "Prepare examples, train a small model and check it on examples you kept aside.",
    gain: "how to teach Pip from mistakes and check him on requests he hasn’t practised",
    before: [["weights", "model"]],
    jobs: [
      ["library", "Prepare the pages Pip will learn from"],
      ["pieces", "Fit a pickup notice into a short message"],
      ["route", "Train Pip on a refund request"],
      ["neuron", "Spot a second report of the same problem"],
      ["loss", "Grade a prediction"],
      ["descent", "Correct a prediction with gradient descent"],
      ["stride", "Set the size of each correction"],
      ["layer", "Check conflicting gift wrap requests"],
      ["backpropagation", "Trace a mistake back through a network"],
      ["exam", "Test Pip on a new batch of requests"],
    ],
  },
  {
    title: "How a model uses context",
    brief: "Follow a word from its neighbours to the clues that change its meaning.",
    gain: "how a model can use the surrounding words to work out who gets which item",
    before: [["weights", "model"], ["layers", "layer"]],
    jobs: [
      ["counting", "Keep a hungry cat out of an order update"],
      ["rows", "Find a cup when someone asks for a mug"],
      ["attention", "Follow a word back to its clues"],
      ["heads", "Look at parallel attention heads"],
    ],
  },
  {
    title: "How text becomes a reply",
    brief: "Look inside a model, choose its next word and train it on unfinished sentences.",
    gain: "how training on shop notes produces a model that can continue text and follow a pattern",
    before: [["tokens", "pieces"], ["attention", "attention"], ["loss", "loss"]],
    jobs: [
      ["layers", "Test a stopping rule"],
      ["chances", "Separate a new draw from a change in temperature"],
      ["bert", "Test which side of a gap a model can use"],
      ["reading", "Turn a sentence into training examples"],
      ["scale", "Estimate a training bill and predict what the model will learn"],
      ["base", "Steer a base model with examples in the prompt"],
    ],
  },
  {
    title: "How training shapes behaviour",
    brief: "Teach by example, compare replies and decide what earns a reward.",
    gain: "which behaviour to teach with examples, preferences or an answer you can check",
    before: [["pretraining", "reading"], ["base model", "base"]],
    jobs: [
      ["replies", "Fine-tune a model on your choice of replies"],
      ["preference", "Teach a reward model and find its blind spot"],
      ["practice", "Design a reward for correct totals"],
      ["lora", "Flag urgent mail without retraining everything"],
    ],
  },
  {
    title: "What an assistant can do",
    brief: "Find the limits of a model’s knowledge and give it the right evidence, tools and permissions.",
    gain: "when to supply evidence, use a tool or require a person’s approval",
    before: [["tokens", "pieces"], ["fine-tuning", "replies"]],
    jobs: [
      ["sure", "Check the opening hours and price"],
      ["memory", "Fit the right details in the context window"],
      ["uneven", "Check a sign before ordering letters"],
      ["tools", "Check whether a tool ran"],
      ["attacks", "Protect private information"],
    ],
  },
  {
    title: "Putting it together",
    brief: "Review a draft and explain which parts need a person to check them.",
    gain: "how to judge an assistant’s work",
    jobs: [
      ["whole", "Check a sale announcement before it goes out"],
    ],
  },
];
const numbers = new Map(chapters.flatMap(part => part.jobs).map(([slug], i) => [slug, i + 1]));
export const numberOf = slug => numbers.get(slug);
