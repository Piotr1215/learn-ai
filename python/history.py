# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Follow a small shop question through early AI ideas.
Try --subject mug to see what the one-word counting table cannot notice.
"""
import argparse
from collections import Counter

parser = argparse.ArgumentParser()
parser.add_argument('--subject', choices=['shop', 'mug'], default='shop')
args = parser.parse_args()
# The lesson's 1948 illustration: counts after the word "is".
counts = Counter({'open': 12, 'closed': 4, 'red': 1})
prefix = f'The {args.subject} is'
print('1948, one-word table:', prefix, '→', ', '.join(f'{word} {n}' for word,n in counts.items()))
print('The table looks only at "is", so changing the subject cannot change these counts.')
# The lesson's 1958 illustration: one point per item, a gift at one point.
mug, teapot = 1, 1
print('1958, one sum: mug + teapot =', mug + teapot, '→ gift:', mug + teapot >= 1)
print('1966, a keyword rule for "sorry" has no parcel rule → stock reply: Please go on.')
print('These are the lesson’s small illustrations, not recordings of the historical systems.')
