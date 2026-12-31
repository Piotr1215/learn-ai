# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Train a neuron on customer mail and watch the weights.
Try --drop cracked to see what a neuron makes of a word it has never practised.
"""
import argparse
import math
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--drop", default="", help="leave out the messages with this word")
args = parser.parse_args()

# 1 means that the customer needs a new mug.
mail = [
    ("My mug arrived broken.", 1),
    ("The handle snapped off.", 1),
    ("The rim cracked.", 1),
    ("Is the mug dishwasher safe?", 0),
    ("Can I buy a lid?", 0),
    ("My mug arrived whole.", 0),
]


def words(text):
    return re.findall(r"[^\W_]+", text.lower())


mail = [(text, needs) for text, needs in mail if args.drop.lower() not in words(text)]
weights = {word: 0.0 for text, _ in mail for word in words(text)}
bias = 0.0


def total(text):
    return bias + sum(weights.get(word, 0.0) for word in words(text))


for turn in range(400):
    for text, needs in mail:
        guess = 1 / (1 + math.exp(-total(text)))
        miss = 0.1 * (needs - guess)
        bias += miss
        for word in words(text):
            weights[word] += miss
    if turn + 1 in (1, 10, 100, 400):
        right = sum((total(text) > 0) == bool(needs) for text, needs in mail)
        print(f"After {turn + 1:3} rounds: {right} of {len(mail)} right")
print("What each word learned:")
for word, weight in sorted(weights.items(), key=lambda item: -item[1]):
    print(f"  {word:10} {weight:+.2f}  {'new mug' if weight > 0 else 'no mug'}")
message = "The mug cracked."
print("A new message:", message)
for word in words(message):
    print(f"  {word:10} {weights.get(word, 0.0):+.2f}" + ("" if word in weights else "  never seen"))
print(f"  bias       {bias:+.2f}")
print(f"  added up   {total(message):+.2f}  {'New mug' if total(message) > 0 else 'No mug'}")
