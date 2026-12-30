# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Compare a model with a copy whose weight changed.
Try --line 1 --edit 1 to inspect another sentence and another recorded weight change.
"""
import argparse
import json
import os
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--line', type=int, choices=range(4), default=0)
parser.add_argument('--edit', type=int, choices=range(2), default=0)
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
d = json.loads((root / 'wordweights.json').read_text())
edit, before = d['edits'][args.edit], d['baseline'][args.line]
after = edit['changed'][args.line]
print(d['lines'][args.line], '…')
print(f"Original first: {before['first'].strip()}; Paris chance: {100*before['chance']:.2f}%")
print(f"Weight {edit['index']+1} set to zero: first {after['first'].strip()}; Paris chance {100*after['chance']:.2f}%")
print(f"That weight was {edit['weights'][2]:.5f}; its input was {edit['inputs'][args.line]:.5f}.")
print('Both predictions are recorded runs of Qwen; no new model is loaded.')
