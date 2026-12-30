# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Train a word counter on examples and check a refund.
Try --broken 2 to make the training receipt distinguish one item from every broken item.
"""
import argparse
import collections
import json
import math
import os
from pathlib import Path
import re

parser = argparse.ArgumentParser()
parser.add_argument('--broken', type=int, choices=[1, 2], default=1)
parser.add_argument('--style', choices=['warm', 'plain'], default='warm')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_ROOT', Path(__file__).resolve().parents[1]))
data = Path(os.environ.get('LEARN_AI_DATA', root / 'data'))
indices = json.loads((data / 'pages.json').read_text())
lines = (root / 'tools' / 'library.txt').read_text().splitlines()
pages = [lines[i] for i in indices]
words = lambda text: re.findall(r"[a-z']+|[?.!,]", text.lower())
table = collections.defaultdict(collections.Counter)
previous = []
for page in pages:
    for word in words(page):
        if len(previous) == 3:
            table[tuple(previous)][word] += 1
            previous.pop(0)
        previous.append(word)
question = 'One of my two mugs arrived broken. What should I do?'
examples = [f'My {item} arrived broken. What should I do?' for item in ('lamp', 'teapot', 'plate')]
reply = 'Please send a photo and we will help.'
def write(message):
    history, out = words(message), []
    for _ in range(16):
        row = table.get(tuple(history[-3:]))
        if not row:
            break
        token = row.most_common(1)[0][0]
        out.append(token)
        if token in '.?!':
            break
        history.append(token)
    return ' '.join(out) or '(no continuation)'
print(f'Counted a three-word table from {len(pages)} shop notes.')
print('Before teaching:', write(question))
for example in examples:
    history = words(example)
    for token in words(reply):
        table[tuple(history[-3:])][token] += 1
        history.append(token)
print('After teaching on three other objects:', write(question))
# The lesson's two independent preferences score four reply styles.
styles = [['I am sorry about the damage. ', ''], [' We will answer the same day.', '']]
votes = [0, 0] if args.style == 'warm' else [1, 1]
choices = []
for first in range(2):
    for second in range(2):
        score = sum(1 if flag == vote else -1 for flag, vote in zip((first, second), votes))
        choices.append((score, styles[0][first] + reply + styles[1][second]))
normalizer = sum(math.exp(score) for score, _ in choices)
score, preferred = max(choices, key=lambda x: x[0])
print(f'Preferred style ({math.exp(score)/normalizer:.1%}): {preferred}')
# The first matching rule is selected, as in the lesson.
bought, price, delivery, broken = 2, 8, 4, args.broken
amounts = [price, price * bought + delivery, price * broken]
expected = price * broken
rule = next(i for i, amount in enumerate(amounts) if amount == expected)
fresh = [7, 3 * 7 + 5, 2 * 7][rule]
print('Practice receipt:', amounts, 'target', expected, '→ rule', rule + 1)
print('Fresh receipt: 2 of 3 items broken at €7 each; selected rule gives €' + str(fresh), '(correct €14).')
print('This small counting model and judge are simulated; no language model runs.')
