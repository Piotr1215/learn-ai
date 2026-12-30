# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Build a next-word table from the shop's notes.
Try --copies 4 --width 2 to separate the cat from the pickup message.
"""
import argparse
from collections import Counter, defaultdict
import re

parser = argparse.ArgumentParser()
parser.add_argument('--copies', type=int, choices=range(1, 7), default=4)
parser.add_argument('--width', type=int, choices=[1, 2, 3], default=1)
parser.add_argument('--parcel', action='store_true', help='Add a training note about a parcel')
args = parser.parse_args()
notes = ['Your order is ready.', 'My order is ready.', 'The order is ready.']
notes += ['The cat is hungry.'] * args.copies
if args.parcel:
    notes.append('Your parcel is ready.')
tokenize = lambda text: re.findall(r"[^\W_]+(?:[’'][^\W_]+)*|[.,!?]", text.lower())
rows = defaultdict(Counter)
for note in notes:
    tokens = tokenize(note)
    for i in range(args.width, len(tokens)):
        rows[tuple(tokens[i-args.width:i])][tokens[i]] += 1
for prompt in ('Your order is', 'The cat is', 'Her order is', 'Your parcel is'):
    key = tuple(tokenize(prompt)[-args.width:])
    row = rows.get(key, Counter())
    best = row.most_common(1)[0][0] if row else '(no row)'
    print(f'{prompt} → {best}; counts {dict(row)}')
print('Counts are calculated here. Unseen word sequences need a matching row in the notes.')
