// The next job Pip can take on determines the order. The short topic
// names, lesson texts and exercises are joined by slug in course.js.
export const chapters = [
  {
    title: "Meet Pip at the counter",
    brief: "A mug arrives broken. Pip can finish a sentence, but can he make an offer the shop will honour?",
    gain: "why a plausible offer still needs checking",
    jobs: [
      ["next", "Predict Pip’s first offer"],
      ["history", "See how word guessing became a chat"],
      ["model", "Change the offer Pip suggests"],
      ["rules", "Catch a complaint that uses different words"],
    ],
  },
  {
    title: "Train Pip to sort requests",
    brief: "Prepare the pages Pip will read. Then teach him how to help a customer and when to group messages together.",
    gain: "how to teach Pip from mistakes and check him on requests he hasn’t practised",
    before: [["weights", "model"]],
    jobs: [
      ["library", "Prepare the pages Pip will learn from"],
      ["pieces", "Fit a pickup notice into a short message"],
      ["route", "Train Pip on a refund request"],
      ["neuron", "Spot a second report of the same problem"],
      ["loss", "Catch a costly mistake"],
      ["descent", "Correct the sorter after a mistake"],
      ["stride", "Set the size of each correction"],
      ["layer", "Check conflicting gift wrap requests"],
      ["backpropagation", "Correct Pip’s estimate for wrapping a gift"],
      ["exam", "Test Pip on a new batch of requests"],
    ],
  },
  {
    title: "Help Pip read a customer’s message",
    brief: "Pip has been working from clues you supplied. Give him the original text so he can match each customer to the right parcel.",
    gain: "how a model can use the surrounding words to work out who gets which item",
    before: [["weights", "model"], ["layers", "layer"]],
    jobs: [
      ["counting", "Keep a hungry cat out of an order update"],
      ["rows", "Find a cup when someone asks for a mug"],
      ["attention", "Work out which words belong together"],
      ["heads", "Match each customer to the right parcel"],
    ],
  },
  {
    title: "Teach Pip to draft new messages",
    brief: "Help Pip finish a note, choose his wording and learn from your shop’s own correspondence.",
    gain: "how training on shop notes produces a model that can continue text and follow a pattern",
    before: [["tokens", "pieces"], ["attention", "attention"], ["loss", "loss"]],
    jobs: [
      ["layers", "Speed up a draft without losing the right word"],
      ["chances", "Keep routine replies consistent"],
      ["bert", "Fill a gap in a damaged sign"],
      ["reading", "Train Pip on the shop’s notes"],
      ["scale", "Plan the next training run"],
      ["base", "Route unfamiliar mail by example"],
    ],
  },
  {
    title: "Teach Pip the shop’s rules",
    brief: "Turn good examples into habits. Teach Pip how to apologise, check a bill and flag urgent mail.",
    gain: "which behaviour to teach with examples, preferences or an answer you can check",
    before: [["pretraining", "reading"], ["base model", "base"]],
    jobs: [
      ["replies", "Teach Pip how the shop answers customers"],
      ["preference", "Choose a more helpful apology"],
      ["practice", "Check the bill before quoting a total"],
      ["lora", "Flag urgent mail without retraining everything"],
    ],
  },
  {
    title: "Put Pip in charge of the inbox",
    brief: "Give Pip current information, let him look up a parcel and limit what he can send on your behalf.",
    gain: "when to supply evidence, use a tool or require a person’s approval",
    before: [["tokens", "pieces"], ["fine-tuning", "replies"]],
    jobs: [
      ["sure", "Check the opening hours and price"],
      ["memory", "Fit the right details in the context window"],
      ["uneven", "Check a sign before ordering letters"],
      ["tools", "Look up a parcel before replying"],
      ["attacks", "Keep a private code out of an email"],
    ],
  },
  {
    title: "Review Pip’s first shift",
    brief: "A colleague is taking over. Explain where Pip needs supervision and check a sale announcement together.",
    gain: "how to judge an assistant’s work",
    jobs: [
      ["whole", "Check a sale announcement before it goes out"],
    ],
  },
];
const numbers = new Map(chapters.flatMap(part => part.jobs).map(([slug], i) => [slug, i + 1]));
export const numberOf = slug => numbers.get(slug);
