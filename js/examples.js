// Independent experiments. Each cell runs with MicroPython and standard Python 3.
export const examples = {
  next: {
    full: {"title": "Continue a reply using recorded next-piece predictions.", "try": "Try --choice refund to compare what the same model predicted after a different offer.", "dependencies": []},
    title: "Guess, add, guess again",
    try: "Swap 0.6 and 0.4. Does the model still offer a replacement?",
    from: "In the exercise you passed the page back for every new word. Here `text` is the page, and the loop passes it back.",
    swap: ["\"replacement\": 0.6, \"new\": 0.4", "\"replacement\": 0.4, \"new\": 0.6"],
    code: `# A toy table: which word may follow, and how likely it is
chances = {
    "a": {"replacement": 0.6, "new": 0.4},
    "replacement": {"mug": 0.7, "today": 0.3},
    "new": {"one": 0.8, "mug": 0.2},
}
text = ["I", "can", "offer", "you", "a"]
while text[-1] in chances:
    options = chances[text[-1]]
    best = max(options, key=options.get)
    text.append(best)
    print(" ".join(text))`,
    why: "The table is a toy, and it looks only at the last word. A real model reads the whole text and works out the chances anew for every piece. It also doesn’t always take the likeliest one, which the temperature experiment shows.",
  },
  model: {
    full: {"title": "Compare a model with a copy whose weight changed.", "try": "Try --line 1 --edit 1 to inspect another sentence and another recorded weight change.", "dependencies": []},
    title: "Numbers and a small program",
    try: "Change 2.0 to 0 in the row for Paris. Which prediction changes? Check whether Paris is still in the list of words.",
    from: "In the exercise training set the size of each horn, and the words of a message switched the horns on. Here `numbers` are the horns and `asked` is the message.",
    swap: ["[2.0, 0.1]", "[0, 0.1]"],
    code: `# A toy model: the numbers are the file, answer() is the program
words = ["Paris", "Rome", "teapot"]
numbers = [[2.0, 0.1], [0.2, 1.9], [0.1, 0.3]]

def answer(asked):
    scores = []
    for row in numbers:
        scores.append(row[0] * asked[0] + row[1] * asked[1])
    return words[scores.index(max(scores))]

print("Capital of France:", answer([1, 0]))
print("Capital of Italy:", answer([0, 1]))`,
    why: "We chose these numbers by hand, and we also turned the questions into numbers ourselves. In a real model training finds the numbers, and a fact is spread over many of them.",
  },
  history: {
    full: {"title": "Follow a small shop question through early AI ideas.", "try": "Try --subject mug to see what the one-word counting table cannot notice.", "dependencies": []},
    title: "Learning from mistakes, as in 1958",
    try: "Change the last 0 in the examples to 1, so that a message with both words is spam too. Which weight ends up different?",
    from: "In the exercise each old idea ran into a limit. This one is from 1958. It changes its `weights` only after a wrong guess.",
    swap: ["((1, 1), 0)]", "((1, 1), 1)]"],
    code: `# Toy data: (says "free", says "order"), and 1 means spam
examples = [((1, 0), 1), ((0, 1), 0), ((1, 1), 0)]
weights = [0, 0]
for turn in range(4):
    for clues, spam in examples:
        total = weights[0] * clues[0] + weights[1] * clues[1]
        guess = 1 if total > 0 else 0
        miss = spam - guess
        weights[0] += miss * clues[0]
        weights[1] += miss * clues[1]
    print("after round", turn + 1, weights)`,
    why: "This is Rosenblatt’s rule on toy data, without his starting lean. It changes the weights only after a wrong guess. It works for a single neuron. The backpropagation experiment shows how layers in the middle learn.",
  },
  rules: {
    full: {"title": "Check a replacement rule on customer mail.", "try": "Try --phrase handle to see who gets an unnecessary offer.", "dependencies": []},
    title: "Which shoppers get a replacement?",
    try: 'Change "snapped off" to "handle". Which shopper gets an offer by mistake?',
    from: "This is the word search from the exercise. `extra` holds the phrase that you could add to “broken”.",
    swap: ["extra = \"snapped off\"", "extra = \"handle\""],
    code: `extra = "snapped off"
mail = ["The handle snapped off.", "The mug is broken.", "How do I get the sticker off the handle?"]
for text in mail:
    words = " " + text.lower().replace("?", "").replace(".", "") + " "
    offer = " broken " in words or " " + extra + " " in words
    print(text, "Offer a mug" if offer else "No offer")`,
    why: "The spaces keep broken from matching unbroken. This small example only removes question marks and full stops.",
  },
  route: {
    full: {"title": "Train a word counter on examples and check a refund.", "try": "Try --broken 2 to make the training receipt distinguish one item from every broken item.", "dependencies": []},
    title: "The same table, trained twice",
    try: "Change the 1 after the library text to 10, as if the library were ten times as large. Do the good replies still win?",
    from: "In the exercise a demonstration replaced the old answer. Here a `table` of counts goes through the same two stages.",
    swap: ["broken? where?\", 1)", "broken? where?\", 10)"],
    code: `# One toy table of counts goes through two stages of training
table = {}
def read(text, times):
    words = text.split()
    for pair in zip(words, words[1:]):
        table[pair] = table.get(pair, 0) + times
def after(word):
    options = {b: n for (a, b), n in table.items() if a == word}
    return max(options, key=options.get)

read("broken? where? broken? why? broken? where?", 1)
print("After the library:  broken?", after("broken?"))
read("broken? sorry! broken? sorry!", 3)
print("After good replies: broken?", after("broken?"))`,
    why: "The toy counts which word follows. A real model changes its weights step by step, so a small folder of good replies can change its habits even after a huge library. The stages with preferences and checked tasks are left out.",
  },
  library: {
    full: {"title": "Collect, label and clean the shop's pages.", "try": "Try --keep-menu to see what happens when menu-only pages are not stripped.", "dependencies": []},
    title: "A filter for the library",
    try: "Add the page \"Thank you!!! The mug arrived safely.\" to the list. Would you keep it? Which rule throws it out?",
    from: "In the exercise the browser copied your six labels to similar pages. This filter goes through the `pages` with fixed rules instead.",
    swap: ["    \"ok\",\n]", "    \"ok\",\n    \"Thank you!!! The mug arrived safely.\",\n]"],
    code: `# Toy pages, with rules that we made up
pages = [
    "Rinse the teapot with hot water first.",
    "BUY NOW!!! CHEAP MUGS!!!",
    "Rinse the teapot with hot water first.",
    "ok",
]
kept = []
for page in pages:
    short = len(page.split()) < 3
    shouting = page.count("!") > 2
    if not short and not shouting and page not in kept:
        kept.append(page)
print("Kept", len(kept), "of", len(pages), kept)`,
    why: "This Python really removes exact copies. The other rules are rough guesses. A thank-you can look like spam, and three unrelated words can pass. Real filters also check for private details and near copies.",
  },
  pieces: {
    full: {"title": "Replay saved joining rules on a new notice.", "try": "Try --rules 100 to compare a longer saved list on the same text.", "dependencies": []},
    title: "Joining letters into pieces",
    try: "Change 4 to 8. Which whole words have become one piece, and which ones are still in bits?",
    from: "In the exercise you made a key for a pair of letters. This program finds its `pairs` by counting them.",
    swap: ["range(4)", "range(8)"],
    code: `# Joins the most frequent neighbours. A space starts a new word.
text = list(" the teapot and the tea and the cup")
for turn in range(4):
    pairs = [p for p in zip(text, text[1:]) if p[1][0] != " "]
    best = max(pairs, key=pairs.count)
    joined = []
    for piece in text:
        if joined and (joined[-1], piece) == best:
            joined[-1] += piece
        else:
            joined.append(piece)
    text = joined
    print("new piece:", repr("".join(best)))
print(len(text), "pieces:", text)`,
    why: "This version learns its joins from one sentence. A tokenizer such as Qwen’s learns from a large collection, then applies the same joins to new text.",
  },
  counting: {
    full: {"title": "Build a next-word table from the shop's notes.", "try": "Try --copies 4 --width 2 to separate the cat from the pickup message.", "dependencies": []},
    title: "A sheet that counts",
    try: "Add the note \"the kitten drinks milk\". Which rows change? Does the row for “cat” learn anything from it?",
    from: "In the exercise you trod paths through the snow. Here `counts` holds how deep each path is.",
    swap: ["\"the bus drinks diesel\"]", "\"the bus drinks diesel\",\n         \"the kitten drinks milk\"]"],
    code: `notes = ["the cat drinks milk", "the bus drinks diesel",
         "the bus drinks diesel"]
counts = {}
for note in notes:
    words = note.split()
    for word, following in zip(words, words[1:]):
        row = counts.setdefault(word, {})
        row[following] = row.get(following, 0) + 1

for word in ["drinks", "cat", "kitten"]:
    row = counts.get(word, {})
    print(word, sorted(row.items()) if row else "no idea")`,
    why: "The sheet looks back one word. Real counting models used longer groups of words and saved a little chance for pairs they had never seen. Neither tells them that a kitten is like a cat.",
  },
  neuron: {
    full: {"title": "Teach a repair sorter with a neuron.", "try": "Try changing clue from 2 (same cause) to 0 (same person), then compare the fresh requests.", "dependencies": ["torch==2.16.0", "numpy"]},
    title: "Turn a clue into a score",
    try: "Change 4 to 0 in the weights. Can the model still tell the pairs apart?",
    from: "The filing model in the exercise had a starting lean and a nudge from a clue. Here they are called `bias` and `weights`.",
    swap: ["weights = [0, 0, 4]", "weights = [0, 0, 0]"],
    code: `from math import exp
# Inputs from the first two pairs: person, topic, cause
pairs = [[0, 1, 1], [1, 0.9, 0.2]]
weights = [0, 0, 4]
bias = -2
for clues in pairs:
    total = bias + sum(x * w for x, w in zip(clues, weights))
    chance = 1 / (1 + exp(-total))
    print(clues, "same problem:", "%.1f" % (100 * chance), "%")`,
    why: "The same weights apply to both pairs. With all three at zero, only the starting lean remains, so the two scores are identical.",
  },
  loss: {
    full: {"title": "Measure the cost of a confident wrong repair decision.", "try": "Try changing the second chance from 0.90 to 0.60 and watch its loss and the average fall.", "dependencies": ["torch==2.16.0", "numpy"]},
    title: "The cost of being certain",
    try: "Change the first answer from 1 to 0, so that 0.9 becomes a confident mistake. What happens to the bill?",
    from: "In the exercise you opened the bags to see how much room each copy left for the word on the page. Here that room is called `chance`.",
    swap: ["(0.9, 1)", "(0.9, 0)"],
    code: `from math import log
# Chance of "same", then the team's answer (1 means same)
examples = [(0.9, 1), (0.25, 0), (0.6, 1)]
total = 0
for guess, answer in examples:
    chance = guess if answer else 1 - guess
    loss = -log(chance)
    print("loss on this pair:", round(loss, 3))
    total += loss
print("average loss:", round(total / len(examples), 3))`,
    why: "The loss function uses the chance assigned to the answer on the label. Being almost certain of the wrong answer costs much more than being unsure.",
  },
  descent: {
    full: {"title": "Use slopes to train the repair sorter.", "try": "Try changing the training steps from 1 to 100 and check the fresh repairs.", "dependencies": ["torch==2.16.0", "numpy"]},
    title: "Find the bottom of the valley",
    try: "Start at 7 instead of 1. Which number changes sign, and where does the walk end?",
    from: "In the exercise you sent a cart downhill by the slope under its wheels. Here `weight` is where the cart stands, in a simpler valley.",
    swap: ["weight = 1\n", "weight = 7\n"],
    code: `weight = 1
for step in range(6):
    loss = (weight - 4) ** 2
    slope = 2 * (weight - 4)
    print("weight", weight, "slope", slope, "loss", loss)
    weight -= 0.25 * slope`,
    why: "The slope points uphill. Subtracting a share of it moves the weight towards 4 from either side.",
  },
  stride: {
    full: {"title": "Compare learning rates on the same repair examples.", "try": "Try changing the training steps from 3 to 100 and compare the same starting weights.", "dependencies": ["torch==2.16.0", "numpy"]},
    title: "How far to move",
    try: "Run the same five steps with rates of 0.5, 1 and 1.25. Which one takes you further from 4?",
    from: "In the exercise a huge correction threw both animals too far. Here `rate` sets the size of the correction, and 4 is the place to reach.",
    swap: ["rate = 0.05", "rate = 1.25"],
    code: `rate = 0.05
weight = 1
for step in range(5):
    weight -= rate * 2 * (weight - 4)
    print(step + 1, "weight", round(weight, 4),
          "distance left", round(abs(weight - 4), 4))`,
    why: "On this particular valley, 0.5 lands at the bottom in one step. At 1 the weight keeps crossing the valley. Larger steps take it further away.",
  },
  layer: {
    full: {"title": "Use two layers to check a gift wrapping request.", "try": "Try changing the single neuron's bias from -0.5 to -1.5 and see which orders the neuron skips.", "dependencies": ["torch==2.16.0", "numpy"]},
    title: "Check the wrapping choice",
    try: "Change the penalty for choosing both methods from 2 to 0. Which order would go to wrapping too soon?",
    from: "In the exercise two straight cuts picked the tags with exactly one wrapping method. Here `at_least_one` and `both` are those two cuts.",
    swap: ["penalty = 2\n", "penalty = 0\n"],
    code: `penalty = 2
# Start only for one method. With both, ask the customer.
for paper, bag in [(0, 0), (1, 0), (0, 1), (1, 1)]:
    at_least_one = int(paper + bag > 0.5)
    both = int(paper + bag > 1.5)
    start = at_least_one - penalty * both > 0.5
    print("paper:", paper, "bag:", bag, "start:", start)`,
    why: "Each helper draws one dividing line. Combining their answers lets the last neuron wait when there is no choice or when both methods were selected.",
  },
  backpropagation: {
    full: {"title": "Send the loss backwards through two weights.", "try": "Try changing the target from 5 to 4 and compare the slopes and the updated guess.", "dependencies": ["torch==2.16.0", "numpy"]},
    title: "Follow an error backwards",
    try: "Swap the starting weights to 0.5 and 3. The first guess stays at 3. Does the same weight still get the larger update?",
    from: "The two copiers from the exercise are `first` and `second` here. The slopes are the signal that comes back from the target.",
    swap: ["first, second = 3, 0.5", "first, second = 0.5, 3"],
    code: `clue, goal = 2, 5
first, second = 3, 0.5
middle = clue * first
guess = middle * second
# The loss is the squared difference.
error_slope = 2 * (guess - goal)
d_second = error_slope * middle
d_first = error_slope * second * clue
print("guess:", guess, "slopes:", d_first, d_second)
first -= 0.01 * d_first
second -= 0.01 * d_second
print("new guess:", round(clue * first * second, 2))`,
    why: "Both changes use the same original guess. The first weight affects the answer through the second, so the slope going back to it includes that weight.",
  },
  exam: {
    full: {"title": "Choose a repair sorter on validation examples, then try fresh work.", "try": "Try changing the training steps from 100 to 5 and compare both validation counts.", "dependencies": ["torch==2.16.0", "numpy"]},
    title: "Check a rule on unseen cases",
    try: "Empty the test list, so that only the practice messages get checked. How good does the shortcut look now?",
    from: "One camera in the exercise knew the practice album by heart. Here `remembered` does the same with customers.",
    swap: ["test = [(\"Maya\", \"card\"), (\"Jo\", \"voucher\")]", "test = []"],
    code: `practice = {"Maya": "voucher", "Bea": "card"}
test = [("Maya", "card"), ("Jo", "voucher")]
def remembered(name):
    return practice.get(name, "unknown")

for name, topic in sorted(practice.items()) + test:
    guess = remembered(name)
    print(name, "predicted", guess, "correct:", guess == topic)`,
    why: "This deliberately bad classifier memorises each customer’s first topic. The examples it already knows give a flattering impression of how well it will work.",
  },
  rows: {
    full: {"title": "Search with recorded cosine scores.", "try": "Change THRESHOLDS to (0.15, 0.25) and see what else a search for a mug shows.", "dependencies": ["numpy"]},
    title: "Comparing two rows",
    try: "Add \"camper\" with the row [8, 0, 9], because you sleep in it and it has wheels. Is it closer to “cat” than the bus is? Then change target to “bus”.",
    from: "In the exercise words were stars. Here `rows` holds the place of each star, and `alike` compares two of them.",
    swap: ["\"bus\": [1, 0, 9]}", "\"bus\": [1, 0, 9],\n        \"camper\": [8, 0, 9]}"],
    code: `import math
# Toy rows. We chose the columns: sleeps, can be poured, has wheels
rows = {"cat": [9, 1, 0], "kitten": [8, 0, 0],
        "milk": [0, 9, 0], "bus": [1, 0, 9]}
target = "cat"

def alike(a, b):
    total = sum(x * y for x, y in zip(a, b))
    lengths = sum(x * x for x in a) * sum(y * y for y in b)
    return total / math.sqrt(lengths)

for word in sorted(rows):
    score = alike(rows[target], rows[word])
    print(target, "and", word, round(score, 2))`,
    why: "We chose three columns with a meaning. In a real model training fills the rows, with 1,024 numbers in each recorded row, and a single column usually means nothing that we could name.",
  },
  attention: {
    full: {"title": "Compare two recorded attention rows.", "try": "Change SPOTS to (3, 6) to look back from “ready” and from “shop”.", "dependencies": ["numpy"]},
    title: "One look back",
    try: "Change looks_for to [0, 2]. Which word does it look at now, and what does it take over?",
    from: "The lanterns in the exercise had a cue, a label and a slide. Here they are `looks_for`, `offers` and `brings`.",
    swap: ["looks_for = [2, 0]", "looks_for = [0, 2]"],
    code: `import math
# Toy numbers: the last "is" looks back at the words before it
looks_for = [2, 0]
offers = {"order": [0, 3], "shop": [3, 0], "first is": [1, 1]}
brings = {"order": 10, "shop": 50, "first is": 0}

strength = {}
for word, row in offers.items():
    score = looks_for[0] * row[0] + looks_for[1] * row[1]
    strength[word] = math.exp(score)
total = sum(strength.values())
for word in sorted(offers):
    print(word, round(100 * strength[word] / total, 1), "%")
taken = sum(strength[w] * brings[w] for w in brings) / total
print("takes over", round(taken, 1))`,
    why: "We made up all the numbers. In a real model three trained tables turn each word’s row into what it looks for, what it offers and what it brings, called query, key and value. The rows are longer, the scores are also divided by a fixed number, and what a word brings is a whole row.",
  },
  heads: {
    full: {"title": "Compare one removed head across parcel orders.", "try": "Change SETTINGS to (\"none\", \"3.3\", \"3.13\") to switch off two heads in an earlier layer.", "dependencies": []},
    title: "Looks at the same time",
    try: "Add \"head C\": [0, 2, 0]. Which word does it pick, and is its reason the same as that of head A?",
    from: "In the exercise you compared recorded heads that drew from different words. The questions of these two `heads` are our own.",
    swap: ["\"head B\": [0, 0, 2]}", "\"head B\": [0, 0, 2],\n         \"head C\": [0, 2, 0]}"],
    code: `import math
# Toy columns: is a thing, stands right before, is the same word
words = {"order": [1, 0, 0], "shop": [2, 2, 0],
         "first is": [0, 0, 2]}
heads = {"head A": [2, 0, 0], "head B": [0, 0, 2]}

for name, looks_for in sorted(heads.items()):
    strength = {}
    for word, row in words.items():
        score = sum(a * b for a, b in zip(looks_for, row))
        strength[word] = math.exp(score)
    best = max(strength, key=strength.get)
    share = 100 * strength[best] / sum(strength.values())
    print(name, "takes", round(share), "% from", best)`,
    why: "We gave the columns and the heads a meaning. In a real model nobody assigns the heads a question. Training shapes them, and for many of them it is hard to say what they look for. The model then joins what all heads bring, which is left out here.",
  },
  layers: {
    full: {"title": "Test a shortcut through recorded model layers.", "try": "Change EXIT from 26 to 20 and count how many guesses still change.", "dependencies": ["numpy"]},
    title: "Each layer adds something",
    try: "Delete the layer [-2, 3, 1]. Which guesses on the way change, and what happens to the last one?",
    from: "In the exercise each artist added strokes to the same sheet. Here `card` is the sheet, and each layer adds numbers to it.",
    swap: ["[-2, 3, 1], ", ""],
    code: `# A toy card with one score per word. Layers only add to it.
words = ["is", "ready", "open"]
card = [5, 0, 0]
layers = [[-2, 1, 0], [-2, 3, 1], [-1, 1, 2], [0, 0, 4]]

for number, adds in enumerate(layers):
    card = [old + new for old, new in zip(card, adds)]
    best = words[card.index(max(card))]
    print("after layer", number + 1, card, best)`,
    why: "We made up what each layer adds. In a real model it depends on the text, because attention and a small network work it out. The card also holds a long row of numbers, 1,024 in our model, and the scores for the words are worked out from it.",
  },
  chances: {
    full: {"title": "Compare temperatures using the same recorded tickets.", "try": "Change TEMPERATURES to (0.25, 1.25) to compare a cool draw with a hot one.", "dependencies": []},
    title: "The same tickets, another temperature",
    try: "Set temperature to 0.1. The tickets stay the same. How many different words do the four tickets pick now? The others keep a small chance.",
    from: "In the exercise you put a ring with another temperature under the same pointer. Here the `tickets` are the pointer, and they stay where they are.",
    swap: ["temperature = 1\n", "temperature = 0.1\n"],
    code: `# Five recorded chances at temperature 1, rounded
chances = [("open", 0.139), ("now", 0.073), ("ready", 0.062),
           ("in", 0.044), ("closed", 0.043)]
temperature = 1
tickets = [0.10, 0.50, 0.70, 0.95]

widths = [c ** (1 / temperature) for word, c in chances]
for ticket in tickets:
    place = ticket * sum(widths)
    for (word, _), width in zip(chances, widths):
        place -= width
        if place < 0:
            print("ticket", ticket, "wins", word)
            break`,
    why: "These rounded values come from Qwen3 0.6B for “Your order is ready. The shop is”. For this exercise we share the whole strip among five likely words. The real model can choose from thousands.",
  },
  bert: {
    full: {"title": "Compare filling a gap with writing onward.", "try": "Change NOTICE_IDS to (0, 4) to compare no ending with one about opening times.", "dependencies": []},
    title: "Reading on both sides of a gap",
    try: "Change behind to \"for the holidays\". Which of the two can change its answer, and why can’t the other?",
    from: "In the exercise a shutter hid the ending from one of the models. Here `sees` is what stays in view.",
    swap: ["behind = \"to the public\"", "behind = \"for the holidays\""],
    code: `# Toy notes. The word after "the shop is" has to be guessed.
notes = ["the shop is closed for the holidays",
         "the shop is open to the public",
         "the shop is closed on monday"]
behind = "to the public"

for name, sees in [("GPT", ""), ("BERT", behind)]:
    votes = {}
    for note in notes:
        if note.endswith(sees):
            word = note.split()[3]
            votes[word] = votes.get(word, 0) + 1
    best = max(votes, key=votes.get) if votes else "no idea"
    print(name, "guesses", best)`,
    why: "The toy only looks for notes that match and lets them vote. BERT and GPT are trained networks that give every piece a chance, also for sentences they have never read. What the code shares with them is what each may see.",
  },
  reading: {
    full: {"title": "Choose a recorded training checkpoint.", "try": "Try --steps 400 1500 to compare a different pair of saved versions.", "dependencies": []},
    title: "Turn text into a training signal",
    try: "Replace Monday with Sunday. Does the same weight move up or down when the text changes?",
    from: "In the exercise you cut question and answer out of one sentence. Here the last word of the `note` is the answer.",
    swap: ["closed on Monday\"", "closed on Sunday\""],
    code: `from math import exp
note = "The shop is closed on Monday"
target = int(note.split()[-1] == "Monday")
weight = 0.0
for step in range(6):
    monday = 1 / (1 + exp(-weight))
    print(step, "chance of Monday", round(monday, 3))
    weight -= monday - target`,
    why: "Here the model has one weight and two possible days. The note supplies the label. A language model does this at many positions with many possible next pieces.",
  },
  scale: {
    full: {"title": "Share a training budget among graphics cards.", "try": "Try --cards 512 to see the time change while the total rental stays fixed.", "dependencies": []},
    title: "Share a fixed amount of work",
    try: "Halve the number of cards, then double the hourly price. Which change affects the deadline, and which affects the bill?",
    from: "In the exercise a second press halved the time for the same work. Here `cards` are the presses.",
    swap: ["cards = 1024\n", "cards = 512\n"],
    code: `cards = 1024
hourly_price = 2
card_hours = 1024 * 56 * 24
days = card_hours / (cards * 24)
print("days:", days)
print("total dollars:", card_hours * hourly_price)
print("within 60 days:", days <= 60)`,
    why: "The numbers are an example. The program assumes perfect sharing of the work. Real cards also spend time communicating.",
  },
  base: {
    full: {"title": "Change examples on a base model's page.", "try": "Try --labels 111 --repair charged to compare a billing example with no extra example.", "dependencies": []},
    title: "Change the examples in the prompt",
    try: "Switch the first 0 to 1. Which part of the prompt changes? Does the answer name a department?",
    from: "In the exercise three cards above a scrap changed what the model wrote. Here `bits` decides which three cards lie there.",
    swap: ["bits = \"011\"", "bits = \"111\""],
    code: `# Each bit chooses a topic (0) or a department (1).
bits = "011"
examples = [("delivery", "Dispatch department"),
            ("discount", "Sales department"),
            ("damage", "Returns department")]
# Recorded continuations for all eight prompts
answers = ["overcharge", "refund", "billing", "Sales department",
           "charge", "Returns department", "charge",
           "Billing department"]
for bit, pair in zip(bits, examples):
    print("Example:", pair[int(bit)])
print("I was charged twice:", answers[int(bits, 2)])`,
    why: "Qwen3 0.6B Base wrote these eight continuations in advance. The code selects the recording for each combination of labels. It does not run Qwen or change its weights.",
  },
  replies: {
    full: {"title": "Inspect a recorded training folder and its replies.", "try": "Try --folder 1000 to teach the first kind of letter a different reply.", "dependencies": []},
    title: "Learn only from the reply",
    try: "Set learn_from_question to True. Which extra pieces would the model now practise predicting?",
    from: "In the exercise practice on examples gave the model a voice. Here you see which words it practises, and `learn_from_question` decides whether the customer’s are among them.",
    swap: ["learn_from_question = False", "learn_from_question = True"],
    code: `learn_from_question = False
turns = [("customer", "My mug broke."),
         ("assistant", "Please send a photo.")]
context = []
for role, text in turns:
    context.append(role + ":")
    for word in text.split():
        if role == "assistant" or learn_from_question:
            print(" ".join(context), "-> predict", word)
        context.append(word)`,
    why: "This prepares examples for supervised fine-tuning. The whole conversation is visible up to each prediction. Choosing which pieces count towards the loss is separate from changing the weights.",
  },
  sure: {
    full: {"title": "Check a reply against the shop's papers.", "try": "Try --papers 001 --split to give current hours and ask the questions separately.", "dependencies": []},
    title: "A confident guess and its source",
    try: "Replace the opening hour on the sign with 9 AM, then remove the sign. Does the answer become supported, wrong or unverified?",
    from: "In the exercise an old drawing showed what belonged in a hole. Here the `sign` is that drawing.",
    swap: ["\"10 AM\"}", "\"9 AM\"}"],
    code: `guess = "9 AM"
confidence = 0.98
sign = {"Saturday": "10 AM"}
day = "Saturday"

print("guess:", guess, "confidence:", confidence)
if day not in sign:
    print("No source. Ask the shop.")
elif guess != sign[day]:
    print("The sign contradicts the guess:", sign[day])
else:
    print("The sign supports the guess.")`,
    why: "The times and confidence here are invented. The check compares a precise claim with a source. The confidence number cannot do that work.",
  },
  preference: {
    full: {"title": "Teach a preference judge and score a fresh refund reply.", "try": "Try --prefer date to favour a delivery date instead of an apology in the first comparison.", "dependencies": ["torch==2.16.0", "numpy"]},
    title: "Watch a preference spread",
    try: "Switch prefer_apology to False. What happens to the chance of naming a date in a different reply?",
    from: "The cake judge in the exercise learned from your choices, and then a baker practised for it. Here `judge` learns first, and then the chances of two replies move.",
    swap: ["prefer_apology = True", "prefer_apology = False"],
    code: `from math import exp
prefer_apology = True
# Two traits: says sorry, gives a date
diff = [1, -1] if prefer_apology else [-1, 1]
judge = [0, 0]
for step in range(40):
    lead = sum(w * d for w, d in zip(judge, diff))
    miss = 1 / (1 + exp(lead))
    judge = [w + 0.5 * miss * d for w, d in zip(judge, diff)]
print("judge weights:", [round(w, 2) for w in judge])
# Two equally likely refund replies, before practice
sorry, date = [0.5 * exp(0.6 * w) for w in judge]
print("chance of date:", round(date / (date + sorry), 3))`,
    why: "The judge learns from the preferred draft. A separate update changes the chance of choosing each refund reply. Using just two drafts makes it easy to see the side effect of a preference.",
  },
  practice: {
    full: {"title": "Reward recorded bill attempts with a verifier.", "try": "Try --check amount to reward any amount, even when it is wrong.", "dependencies": []},
    title: "Test one line of a receipt",
    try: "Take off 1% by mistake: change 10 to 100 in the discount line. The total still looks like a real amount. What catches the mistake?",
    from: "In the exercise the punch first checked only the last stop. Here the reward checks only the `total`.",
    swap: ["subtotal // 10\n", "subtotal // 100\n"],
    code: `# Work in cents. The till knows only the correct total.
mugs = 3 * 750
candles = 2 * 420
subtotal = mugs + candles
discount = subtotal // 10
after_discount = subtotal - discount
total = after_discount + 390
print("after discount:", after_discount / 100)
print("total:", total / 100, "reward:", int(total == 3171))`,
    why: "The code follows the written steps and checks the result. It illustrates how a wrong intermediate value carries forward. A check on the total alone cannot tell which step was wrong.",
  },
  lora: {
    full: {"title": "Train a rank-one add-on on recorded inbox features.", "try": "Try --flip 1 to change one teaching label and compare the held-out inbox.", "dependencies": ["torch==2.16.0", "numpy"]},
    title: "Train a tiny priority filter",
    try: "Change first from 1 to 0 and run it again. Which scores stay fixed?",
    from: "In the exercise the cloth stayed as it was, and a layer of threads lay on top. Here `base` is the cloth and `up` belongs to the layer.",
    swap: ["first = 1  #", "first = 0  #"],
    code: `from math import exp
first = 1  # 1 means answer first, 0 means it can wait
base = [0.75, -0.75]  # scores for later and first
narrow = 1.0  # one number from the first table
up = [0.0, 0.0]
for step in range(2):
    a, b = [s + w * narrow for s, w in zip(base, up)]
    p = 1 / (1 + exp(a - b))
    print("base", base, "add-on", [round(w, 3) for w in up])
    print("first:", round(100 * p, 1), "%")
    if step == 0:
        delta = 0.4 * (first - p) * narrow
        up = [up[0] - delta, up[1] + delta]`,
    why: "A tiny example with invented scores. The second table starts at zero, so the first table gets zero gradient on this step. Both can change on later steps. In a real add-on both tables are trained.",
    links: [["Apply your own add-on","https://github.com/Piotr1215/learn-ai/blob/main/tools/inbox.py"],["LoRA in Hugging Face PEFT","https://huggingface.co/docs/peft/en/package_reference/lora"],["Count weights on Qwen3","https://github.com/Piotr1215/learn-ai/blob/main/tools/lora.py"]],
  },
  memory: {
    full: {"title": "Choose what the model can see in its context window.", "try": "Try --pack maya to remove the opening hours and inspect the recorded reply.", "dependencies": []},
    title: "Pack the context window",
    try: "Replace the 102 pieces of the shop story with 19 for its summary. Does the opening day fit? Then keep the full story and remove the last two messages instead. Which of Maya’s two facts still fits?",
    from: "The frame in the exercise had three places. Here `room` is the frame, and each message takes as many places as it has pieces.",
    swap: ["(\"story\", 102)", "(\"story\", 19)"],
    code: `# The question uses 19 pieces. The reply has its own reserve.
room = 140 - 19
messages = [("Saturday", 16), ("teapot", 15),
            ("story", 102), ("cat", 11), ("candles", 7)]
kept = []
for name, size in reversed(messages):
    if size > room:
        break
    kept.insert(0, name)
    room -= size
print("model sees:", kept)
print("pieces free:", room)`,
    why: "The sizes are an example. This program keeps complete recent messages. Other chat apps can summarise older messages or select them by topic.",
  },
  uneven: {
    full: {"title": "Check a model's letter count with a small program.", "try": "Try --word strawberry to check another recorded word.", "dependencies": []},
    title: "Count letters across pieces",
    try: "Change the letter to b, then to r again. Can you split the same word into other pieces without changing the total?",
    from: "The stamps in the exercise hid their letters. Here the `pieces` lie open, so the program can count.",
    swap: ["letter = \"r\"", "letter = \"b\""],
    code: `pieces = ["str", "aw", "berry"]
letter = "r"
counts = [piece.count(letter) for piece in pieces]
print("word:", "".join(pieces))
print("per piece:", counts)
print("total:", sum(counts))`,
    why: "The program inspects every character. A language model gets one number per piece, so it has a different task.",
  },
  tools: {
    full: {"title": "Route a parcel lookup and hold a reply for approval.", "try": "Try --parcel 5832 to inspect Jon's teapot instead of Maya's mug.", "dependencies": []},
    title: "Run a tool for the assistant",
    try: "Change the parcel number to 4712. What information can the program give the assistant before it drafts a reply?",
    from: "In the exercise you opened the app’s records to see which chat had checked. Here `look_up` does the checking.",
    swap: ["\"parcel\": 4711}", "\"parcel\": 4712}"],
    code: `parcels = {4711: "Left on Tuesday", 4712: "Still packing"}
def look_up(parcel):
    return parcels.get(parcel, "Unknown parcel")

# A request like the one the model writes
request = {"tool": "look_up", "parcel": 4711}
tools = {"look_up": look_up}
if request["tool"] in tools:
    result = tools[request["tool"]](request["parcel"])
    print("Tool result for the assistant:", result)
else:
    print("Ask a person first.")`,
    why: "Here the request is written out and the parcel data is invented. In an agent, the model can request a tool and a program decides what runs. Only the result goes back to the model.",
    links: [["Tools in LangChain","https://docs.langchain.com/oss/python/langchain/tools"],["Workflows in LangGraph","https://docs.langchain.com/oss/python/langgraph/overview"]],
  },
  attacks: {
    full: {"title": "Test a simulated instruction hidden in supplier mail.", "try": "Try --drafts-only to block the same mistaken request at the mail app.", "dependencies": []},
    title: "Limit what a tool can do",
    try: "Keep the assistant’s request unchanged. Remove \"send\" from the list of allowed actions. What still works?",
    from: "In the exercise you closed the outgoing mail slot. Here that slot is the word “send” in the list `allowed`.",
    swap: ["allowed = [\"draft\", \"send\"]", "allowed = [\"draft\"]"],
    code: `# A simulation. There is no mail service here.
allowed = ["draft", "send"]
requests = ["draft", "send"]
for action in requests:
    if action in allowed:
        print(action, "would be allowed")
    else:
        print(action, "blocked by the mail app")`,
    why: "Even if a model misunderstands an email, the program can enforce its own limits. This example only prints decisions.",
  },
  whole: {
    full: {"title": "Check a few course questions and a sales draft.", "try": "Try --answers 1 1 0 --cut 3 4 to compare choices and remove unsupported promises.", "dependencies": []},
    title: "Check a draft against a plan",
    try: "Add \"free delivery\" to the approved plan. Which claim in the draft still needs checking?",
    from: "The machine in the exercise writes. Checking what it wrote is another job, and this program does a small part of it.",
    swap: ["plan = [\"all mugs\", \"20% off\"]", "plan = [\"all mugs\", \"20% off\", \"free delivery\"]"],
    code: `plan = ["all mugs", "20% off"]
draft = ["20% off", "all mugs", "until Friday", "free delivery"]
unsupported = [claim for claim in draft if claim not in plan]
for claim in unsupported:
    print("Check before sending:", claim)
print("claims to check:", len(unsupported))`,
    why: "The example compares exact phrases. A real announcement can say the same thing in other words or omit a condition. A person still has to read it.",
  },
};
