# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Replay saved joining rules on a new notice.
Try --rules 100 to compare a longer saved list on the same text.
"""
import argparse
import json
import os
from pathlib import Path
import re

parser = argparse.ArgumentParser()
parser.add_argument('--rules', type=int, default=10)
parser.add_argument('--text', default='Your tea. Your teapot.')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
data = json.loads((root / 'joins.json').read_text())
if not 0 <= args.rules <= len(data['joins']):
    parser.error(f"Choose between 0 and {len(data['joins'])} rules.")
# Split into words and signs before applying the recorded joins, which never cross a word.
pattern = r"'(?:[sdmt]|ll|ve|re)| ?[^\W\d_]+| ?\d+| ?(?:[^\w\s]|_)+|\s+(?!\S)|\s+"
words = [list(word) for word in re.findall(pattern, args.text, flags=re.UNICODE)]
for left, right, _count in data['joins'][:args.rules]:
    for n, word in enumerate(words):
        result, i = [], 0
        while i < len(word):
            if i + 1 < len(word) and word[i] == left and word[i+1] == right:
                result.append(left + right)
                i += 2
            else:
                result.append(word[i])
                i += 1
        words[n] = result
pieces = [piece for word in words for piece in word]
assert ''.join(pieces) == args.text
size = sum(1 if p.isascii() else len(p.encode('utf-8')) for p in pieces)
print(f'{args.rules} recorded rules → {size} pieces:', ' | '.join(p.replace(' ', '␣') for p in pieces))
print('Joined back:', ''.join(pieces))
print('The list was recorded from the shop notes; this script applies it without learning from the new text.')
