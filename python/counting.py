# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Count the endings in the five animal lines.
Try --width 2 to separate the cat and dog counts.
"""
import argparse
from collections import Counter, defaultdict

parser = argparse.ArgumentParser()
parser.add_argument("--width", type=int, choices=[1, 2], default=1)
parser.add_argument("--cats", type=int, choices=range(1, 5), default=2)
args = parser.parse_args()
lines = ["the cat is purring"] * args.cats + ["the dog is barking"] * (5 - args.cats)
counts = defaultdict(Counter)
for line in lines:
    *prompt, ending = line.split()
    counts[tuple(prompt[-args.width:])][ending] += 1

for animal in ("cat", "dog", "kitten"):
    prompt = f"the {animal} is"
    key = tuple(prompt.split()[-args.width:])
    row = counts.get(key, Counter())
    guess = row.most_common(1)[0][0] if row else "(no count)"
    print(f"{prompt} ... {guess}    after {' '.join(key)!r}   {dict(row)}")
