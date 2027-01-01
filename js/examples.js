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
  layer: {
    full: {"title": "Sort customer mail with a rule, one neuron and a network.", "try": "Try --hidden 1 to see whether a single neuron in the layer is enough.", "dependencies": []},
    title: "One weight for “not”",
    try: "Change pairs from False to True, so that the program also sees the words together. Does it get all four right?",
    from: "These are the four messages from the exercise, shortened. The program changes its `weights` after each mistake.",
    swap: ["pairs = False", "pairs = True"],
    code: `pairs = False
mail = [("broken", 1), ("not broken", 0), ("whole", 0), ("not whole", 1)]
weights = {}
def clues(text):
    found = text.split() + ["always"]
    if pairs:
        found.append(text + " together")
    return found
def offer(text):
    return 1 if sum(weights.get(c, 0) for c in clues(text)) > 0 else 0
for turn in range(5):
    for text, needs in mail:
        miss = needs - offer(text)
        for c in clues(text):
            weights[c] = weights.get(c, 0) + miss
for text, needs in mail:
    print(text, "New mug" if offer(text) else "No mug", "right" if offer(text) == needs else "wrong")`,
    why: "Here we handed the program the pairs. In deep learning a layer finds out for itself which words belong together.",
  },
  library: {
    full: { title: "Filter and clean the sample web pages.", try: "Try --keep-menu to see which fact the filter loses.", dependencies: [] },
    title: "Find a copy hidden by a menu",
    try: "Leave the menu in place. Does the archived copy still match the article?",
    from: "The two entries in `pages` are the sports article and its archived copy. Compare them before and after removing menu lines.",
    swap: ["strip_menu = True", "strip_menu = False"],
    code: `pages = ["Home | Sport\\nThe final is tomorrow.",
         "The final is tomorrow."]
strip_menu = True
kept = []
for page in pages:
    print("Before:", page)
    lines = []
    for line in page.split("\\n"):
        if strip_menu and "|" in line:
            continue
        lines.append(line.strip())
    text = " ".join(lines)
    print("After:", text)
    if text in kept:
        print("Extra copy removed")
    else:
        kept.append(text)
print("Pages kept:", len(kept), "of", len(pages))`,
    why: "With the menu gone, the two texts match exactly. Checking for copies first would leave both versions in the file.",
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
    full: {"title": "Count the endings in the five animal lines.", "try": "Try --width 2 to separate the cat and dog counts.", "dependencies": []},
    title: "Which words get their own count?",
    try: "Change width from 1 to 2. Compare the count for each animal and see what happens to the kitten.",
    from: "The counter reads the last `width` words before the ending. The file here has two cat lines and three dog lines.",
    swap: ["width = 1", "width = 2"],
    code: `width = 1
lines = ["the cat is purring"] * 2
lines += ["the dog is barking"] * 3
counts = {}
for line in lines:
    words = line.split()
    key = " ".join(words[-width-1:-1])
    row = counts.setdefault(key, {})
    ending = words[-1]
    row[ending] = row.get(ending, 0) + 1

for animal in ["cat", "dog", "kitten"]:
    words = ["the", animal, "is"]
    key = " ".join(words[-width:])
    print(animal, key, counts.get(key, "no count"))`,
    why: "With one word, all three animals use the same row for “is”. Two words separate the cat and dog but leave the kitten without a count.",
  },
  neuron: {
    full: {"title": "Train a neuron on customer mail and watch the weights.", "try": "Try --drop cracked to see what a neuron makes of a word it has never practised.", "dependencies": []},
    title: "Train the neuron yourself",
    try: "Change the last word of the test from cracked to whole. Which side wins now?",
    from: "These are messages from the exercise. `weights` starts empty, and each mistake changes the weights of the words in that message.",
    swap: ['test = "the mug cracked"', 'test = "the mug whole"'],
    code: `test = "the mug cracked"
mail = [("my mug arrived broken", 1), ("the handle snapped off", 1), ("the rim cracked", 1),
        ("is the mug dishwasher safe", 0), ("can i buy a lid", 0), ("my mug arrived whole", 0)]
weights = {}
def total(text):
    return sum(weights.get(word, 0) for word in text.split())
for turn in range(4):
    for text, needs in mail:
        miss = needs - (1 if total(text) > 0 else 0)
        for word in text.split():
            weights[word] = weights.get(word, 0) + miss
for word in test.split():
    print(word, weights.get(word, 0))
print(test, "->", "New mug" if total(test) > 0 else "No mug")`,
    why: "This neuron changes its weights only after a wrong answer. The one in the exercise also learns from answers that were nearly wrong, so its weights are finer.",
  },
  transformer: {
    full: {"title": "Compare a list of words with a look back.", "try": "Try --broken handle to see what changes in the list and in the look back.", "dependencies": []},
    title: "What a list of words forgets",
    try: "Change look_back from False to True. Does the program find what is broken in both messages?",
    from: "These are the two `messages` from the exercise. The program first gets only the list of words.",
    swap: ["look_back = False", "look_back = True"],
    code: `look_back = False
messages = ["the mug is broken and the lid is whole", "the lid is broken and the mug is whole"]
for text in messages:
    words = text.split()
    if look_back:
        at = words.index("broken")
        while words[at] not in ("mug", "lid"):
            at = at - 1
        print(text, "-> broken:", words[at])
    else:
        print(sorted(set(words)), "-> broken: can't tell")`,
    why: "We told this program to go back to the nearest thing. A transformer learns from examples which earlier word matters.",
  },
  loss: {
    full: {"title": "Compare two predictions for the missing word in “The cat is purring”.", "try": "Change 0.01 to 0.45. Which copy gets the smaller loss? Does either get the word right?", "dependencies": ["torch==2.16.0", "numpy==2.4.6"]},
    title: "Two wrong guesses, different penalties",
    try: "Give copy A a 45% chance of “purring”. Can it beat B without getting the word right?",
    from: "The exercise used your model’s word list. Here the only endings are purring and barking. Each copy’s `chance` of purring determines its `loss`.",
    swap: ["0.01", "0.45"],
    code: `from math import log
# The training line is "The cat is purring".
for copy, chance in [("A", 0.01), ("B", 0.40)]:
    first = "purring" if chance > 0.5 else "barking"
    loss = -log(chance)
    print(copy, "chose", first, "loss", round(loss, 3))`,
    why: "Both copies still choose barking. The one giving purring more chance has the smaller loss.",
  },
  descent: {
    full: {"title": "Choose which way to move one weight for “purring”.", "try": "Try changing the signal from 1.0 to -1.0. Which direction helps now?", "dependencies": ["torch==2.16.0", "numpy==2.4.6"]},
    title: "Which direction helps?",
    try: "Change the signal from 1 to -1. Does a larger weight still help?",
    from: "The exercise moved one `weight` that affects “purring”. Here only two endings compete. The score for “barking” stays at 1.",
    swap: ["signal = 1", "signal = -1"],
    code: `from math import exp, log

signal = 1
weight = 0
for change in [-0.05, 0, 0.05]:
    score = (weight + change) * signal
    purring = exp(score) / (exp(1) + exp(score))
    print("weight", weight + change, "loss", -log(purring))
    if change == 0:
        slope = (purring - 1) * signal
print("slope", slope)
print("new weight", weight - 0.05 * slope)`,
    why: "With a positive signal, a larger weight helps “purring”. Reverse the signal and a smaller weight helps. Subtracting a share of the slope picks the right direction in both cases.",
  },
  stride: {
    full: {"title": "Compare rates on the cat and dog lines.", "try": "Try changing the number of steps from 2 to 20. Does the same rate still win?", "dependencies": ["torch==2.16.0", "numpy==2.4.6"]},
    title: "Test a different learning rate",
    try: "Change the rate from 0.1 to 1.5. What happens to the chance of barking for the dog?",
    from: "The exercise uses many weights. Here `shared` affects both lines and `animal` pushes them in opposite directions. The learning rate is `rate`.",
    swap: ["rate = 0.1", "rate = 1.5"],
    code: `from math import exp, log
rate = 0.1
shared, animal = -0.5, 0
for step in range(3):
    # Chance of purring on each line
    cat = 1 / (1 + exp(-4 * shared - animal))
    dog = 1 / (1 + exp(-4 * shared + animal))
    loss = -(log(cat) + log(1 - dog)) / 2
    print(step, "loss", loss)
    print("purring for cat", cat, "barking for dog", 1 - dog)
    if step < 2:
        shared -= rate * 4 * (cat - 1 + dog) / 2
        animal -= rate * (cat - 1 - dog) / 2`,
    why: "The large correction makes both animals likely to purr. The next one makes both likely to bark. Over these two steps a smaller rate gives a lower loss.",
  },
  backpropagation: {
    full: {"title": "Work back from “purring” to three weights.", "try": "Try changing the target from 1 to 0. Follow the three slopes before the optimiser takes a step.", "dependencies": ["torch==2.16.0", "numpy==2.4.6"]},
    title: "One mistake, three slopes",
    try: "Change the wanted ending from purring to barking. Which slopes change sign?",
    from: "Here `clue` is one earlier weight for “cat”. It feeds both endings, `bark` and `purr`. This small example has only three weights.",
    swap: ["target = 1", "target = 0"],
    code: `from math import exp
target = 1  # 0 barking, 1 purring
clue = 2
bark, purr = 0.5, 0.1
# Forward pass
a, b = exp(clue * bark), exp(clue * purr)
chance = b / (a + b)
# Backward pass
miss = chance - target
d_purr = miss * clue
d_bark = -miss * clue
d_clue = miss * purr - miss * bark
print("slopes for bark, purr, clue", d_bark, d_purr, d_clue)
print("weights before", bark, purr, clue)
bark -= 0.05 * d_bark
purr -= 0.05 * d_purr
clue -= 0.05 * d_clue
print("weights after", bark, purr, clue)`,
    why: "Each ending contributes to the slope for the earlier weight. Changing the wanted word reverses the three directions. The original weights stay in place until the last three updates.",
  },
  exam: {
    full: {"title": "Train a small classifier and test it on the two questions.", "try": "Change add_questions to True. What can the model now do with the questions it never practised?", "dependencies": ["torch==2.16.0", "numpy==2.4.6"]},
    title: "Test a different word order",
    try: "Set add_questions to True. Both test questions still use the word “the”. What changes?",
    from: "As in the exercise, `test` holds the questions we keep out. This smaller model learns a weight for each word in each position. Positive favours purring and negative favours barking.",
    swap: ["add_questions = False", "add_questions = True"],
    code: `add_questions = False
practice = [("the cat is", 1), ("the dog is", -1)]
if add_questions:
    practice += [("is my cat", 1), ("is my dog", -1)]
test = ["is the cat", "is the dog"]
weight = {}
for line, sign in practice:
    for key in enumerate(line.split()):
        weight[key] = weight.get(key, 0) + sign

for line in ["the cat is", "the dog is"] + test:
    score = 0
    for key in enumerate(line.split()):
        score += weight.get(key, 0)
    guess = "purring" if score > 0 else "barking"
    print(line, guess if score else "tie")`,
    why: "The animal moves from second place to third. Without practice questions, neither animal has a weight in third place. A tie means the model favours neither ending.",
  },
  rows: {
    full: {"title": "Search with recorded cosine scores.", "try": "Change THRESHOLDS to (0.15, 0.25) and see what else a search for a mug shows.", "dependencies": ["numpy==2.2.6; python_version < '3.11'", "numpy==2.4.6; python_version >= '3.11'"]},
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
    full: {"title": "Compare two recorded attention rows.", "try": "Change SPOTS to (3, 6) to look back from “ready” and from “shop”.", "dependencies": ["numpy==2.2.6; python_version < '3.11'", "numpy==2.4.6; python_version >= '3.11'"]},
    title: "One look back",
    try: "Change looks_for to [0, 2]. Which word does it look at now, and what does it take over?",
    from: "In the exercise “of” had a query, and every earlier word had a key and a value. Here they are `looks_for`, `offers` and `brings`.",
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
    full: {"title": "Test a shortcut through recorded model layers.", "try": "Change EXIT from 26 to 20 and count how many guesses still change.", "dependencies": ["numpy==2.2.6; python_version < '3.11'", "numpy==2.4.6; python_version >= '3.11'"]},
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
    from: "In the exercise a second graphics card halved the time for the same work. Here `cards` is the number of cards.",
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
    from: "In the exercise an example above the question changed what the model wrote. Here `bits` decides which three examples stand there.",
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
    from: "In the exercise a notice from the door told the model the day. Here the `sign` is that notice.",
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
    full: {"title": "Teach a preference judge and score a fresh refund reply.", "try": "Try --prefer date to favour a delivery date instead of an apology in the first comparison.", "dependencies": ["torch==2.16.0", "numpy==2.4.6"]},
    title: "Watch a preference spread",
    try: "Switch prefer_apology to False. What happens to the chance of naming a date in a different reply?",
    from: "In the exercise a reward model learned from your choices, and then a model practised for its marks. Here the reward model `judge` learns first, and then the chances of two replies move.",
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
    from: "In the exercise the program first checked only the last stop. Here the reward checks only the `total`.",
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
    full: {"title": "Train a rank-one add-on on recorded inbox features.", "try": "Try --flip 1 to change one teaching label and compare the held-out inbox.", "dependencies": ["torch==2.16.0", "numpy==2.4.6"]},
    title: "Train a tiny priority filter",
    try: "Change first from 1 to 0 and run it again. Which scores stay fixed?",
    from: "In the exercise the original weights stayed fixed and two strips held the change. Here `base` holds the original scores, and `up` is one of the strips.",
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
    from: "In the exercise the app left out the oldest message. Here `room` is what is left of the context window, and each message takes up as much as it has tokens.",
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
    from: "In the exercise the model got a number for each piece. The program gets the `pieces` as text, so it can count their letters.",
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
    from: "In the exercise the app ran a program that counts letters. Here the app runs `look_up`, which finds a parcel.",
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
    from: "In the exercise the app decided what the model could read. Here it decides what the model can do. The limit is the list `allowed`.",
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
    from: "The model in the exercise writes. Checking what it wrote is another job, and this program does a small part of it.",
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
