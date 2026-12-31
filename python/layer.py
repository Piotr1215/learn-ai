# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Sort customer mail with a rule, one neuron and a network.
Try --hidden 1 to see whether a single neuron in the layer is enough.
"""
import argparse
import math
import random
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--hidden", type=int, default=2, help="neurons in the layer")
args = parser.parse_args()
if args.hidden < 1:
    parser.error("--hidden must be at least 1")

# 1 means that the customer needs a new mug.
mail = [
    ("My mug arrived broken.", 1),
    ("The handle snapped off.", 1),
    ("The rim cracked.", 1),
    ("Is the mug dishwasher safe?", 0),
    ("Can I buy a lid?", 0),
    ("My mug arrived whole.", 0),
    ("My mug is broken.", 1),
    ("My mug is not broken.", 0),
    ("My mug is whole.", 0),
    ("My mug is not whole.", 1),
]


def words(text):
    return re.findall(r"[^\W_]+", text.lower())


vocabulary = sorted({word for text, _ in mail for word in words(text)})


def clues(text):
    seen = words(text)
    return [float(word in seen) for word in vocabulary]


def squash(x):
    return 1 / (1 + math.exp(-x))


def learn(hidden):
    """Train one sum, or a layer of neurons and a sum of their results."""
    roll = random.Random(3)
    layer = [[roll.uniform(-1, 1) for _ in vocabulary] for _ in range(hidden)]
    lean = [0.0] * hidden
    weights = [roll.uniform(-1, 1) for _ in range(hidden)] if hidden else [0.0] * len(vocabulary)
    last = 0.0

    def read(x):
        if not hidden:
            return x
        return [math.tanh(b + sum(w * v for w, v in zip(row, x))) for row, b in zip(layer, lean)]

    def total(signals):
        return last + sum(w * v for w, v in zip(weights, signals))

    for _ in range(3000):
        for text, needs in mail:
            x = clues(text)
            signals = read(x)
            miss = 0.1 * (needs - squash(total(signals)))
            for i, v in enumerate(signals):
                if hidden:
                    share = miss * weights[i] * (1 - v * v)
                    lean[i] += share
                    layer[i] = [w + share * clue for w, clue in zip(layer[i], x)]
                weights[i] += miss * v
            last += miss
    return lambda text: total(read(clues(text))) > 0


ways = [
    ('A rule for "broken"', lambda text: "broken" in words(text)),
    ("One neuron, a weight for every word", learn(0)),
    (f"A network with {args.hidden} neurons in between", learn(args.hidden)),
]
for name, offers in ways:
    right = 0
    print(name)
    for text, needs in mail:
        offer = offers(text)
        right += offer == bool(needs)
        print(f"  {'right' if offer == bool(needs) else 'WRONG'}  {'new mug' if offer else 'no mug ':7}  {text}")
    print(f"  {right} of {len(mail)} right")
