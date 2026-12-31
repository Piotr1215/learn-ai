// The questions that follow from each lesson set the order. The short topic
// names, lesson texts and exercises are joined by slug in course.js.
export const chapters = [
  {
    title: "Train your first model",
    brief: "Choose examples, make a first guess and see what practice changes.",
    gain: "what practice changed in your model",
    jobs: [
      ["library", "Prepare a training file"],
      ["model", "Train on your examples"],
      ["next", "Ask for the next word"],
      ["pieces", "Turn your text into pieces"],
    ],
  },
  {
    title: "What a model is made of",
    brief: "Start with one neuron, stack them in layers and see what they can do.",
    gain: "what neurons, layers and transformers are for",
    before: [["weights", "model"], ["tokens", "pieces"]],
    jobs: [
      ["neuron", "Teach a neuron to sort messages"],
      ["layer", "Put neurons in between"],
      ["transformer", "Let a word look back"],
      ["history", "Explore the timeline"],
    ],
  },
  {
    title: "How models learn from mistakes",
    brief: "Measure the error and work out which numbers to change.",
    gain: "how to teach a model from its mistakes and check it on fresh examples",
    before: [["weights", "model"], ["layers", "layer"]],
    jobs: [
      ["loss", "Grade a prediction"],
      ["descent", "Correct a prediction with gradient descent"],
      ["backpropagation", "Trace a mistake back through a network"],
      ["stride", "Set the size of each correction"],
      ["exam", "Test two underwater cameras"],
    ],
  },
  {
    title: "How a model uses context",
    brief: "Follow a word from its neighbours to the clues that change its meaning.",
    gain: "how a model can use the surrounding words to work out who gets which item",
    before: [["weights", "model"], ["layers", "layer"]],
    jobs: [
      ["counting", "Follow footpaths in the snow"],
      ["rows", "Arrange a night sky of words"],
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
      ["layers", "Send a sentence up through the layers"],
      ["chances", "Spin a word wheel"],
      ["bert", "Give a writer both sides of a gap"],
      ["reading", "Turn a sentence into training examples"],
      ["scale", "Estimate a training bill and predict what the model will learn"],
      ["base", "Steer a base model with examples in the prompt"],
    ],
  },
  {
    title: "How training shapes behaviour",
    brief: "Compare replies, decide what earns a reward and teach by example.",
    gain: "which behaviour to teach with preferences, an answer you can check or examples",
    before: [["pretraining", "reading"], ["base model", "base"]],
    jobs: [
      ["preference", "Teach a reward model and find its blind spot"],
      ["practice", "Teach a route planner with a ticket punch"],
      ["replies", "Fine-tune a model on your choice of replies"],
      ["lora", "Change a finished cloth"],
    ],
  },
  {
    title: "What an assistant can do",
    brief: "Find the limits of a model’s knowledge and give it the right evidence, tools and permissions.",
    gain: "when to supply evidence, use a tool or require a person’s approval",
    before: [["tokens", "pieces"], ["fine-tuning", "replies"]],
    jobs: [
      ["sure", "Fill the holes in an old floor"],
      ["memory", "Draw a comic through a small frame"],
      ["uneven", "Write with wooden stamps"],
      ["tools", "Check whether a tool ran"],
      ["attacks", "Protect private information"],
    ],
  },
  {
    title: "Putting it together",
    brief: "Review a draft and explain which parts need a person to check them.",
    gain: "how to judge an assistant’s work",
    jobs: [
      ["whole", "Build a writing machine"],
    ],
  },
];
const numbers = new Map(chapters.flatMap(part => part.jobs).map(([slug], i) => [slug, i + 1]));
export const numberOf = slug => numbers.get(slug);
