# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Reward recorded bill attempts with a verifier.
Try --check amount to reward any amount, even when it is wrong.
"""
import argparse
import json
import math
import os
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--check', choices=['till', 'amount', 'short'], default='till')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
data = json.loads((root / 'attempts.json').read_text())

def passed(row, bill):
    if args.check == 'amount':
        return row.get('total') is not None
    if args.check == 'short':
        return not row.get('text')
    return row.get('total') == bill['till']

bill = data['bills']['mugs']
rates = [sum(passed(row, bill) for row in bill[way]) / len(bill[way]) for way in ('once', 'steps')]
# Eight exact reward-weighted updates, starting from 10% writing steps, as in the lesson.
chances = [0.9, 0.1]
for _ in range(8):
    weights = [p * math.exp(reward) for p, reward in zip(chances, rates)]
    chances = [w / sum(weights) for w in weights]
print('Practice bill:', bill['question'])
print(f"Recorded pass rates for {args.check}: direct {rates[0]:.1%}, steps {rates[1]:.1%}")
print(f'Chance of writing steps: 10.0% → {chances[1]:.1%} after eight practice updates')
fresh = data['bills']['plates']
print('Fresh bill:', fresh['question'])
for way in ('once', 'steps'):
    rows = fresh[way]
    correct = sum(row['total'] == fresh['till'] for row in rows)
    print(f"  {way}: {correct}/{len(rows)} recorded totals match till €{fresh['till']}")
print('The attempts are recordings; the change in chances is a calculation, not a new model run.')
