# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Choose a recorded training checkpoint.
Try --steps 400 1500 to compare a different pair of saved versions.
"""
import argparse
import json
import os
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--steps', nargs=2, type=int, default=[200, 1500])
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
recording = json.loads((root / 'growing.json').read_text())
moments = {m['step']: m for m in recording['moments']}
if any(step not in moments for step in args.steps):
    parser.error(f"Available checkpoints: {sorted(moments)}")
for step in args.steps:
    m = moments[step]
    print(f"Step {step}, recorded validation loss {m['loss']:.3f}: {m['starts'][0]['texts'][0][:100]}")
best = min(args.steps, key=lambda step: moments[step]['loss'])
print(f'Choose step {best}: lowest validation loss of the selected checkpoints.')
print('These are recorded model outputs, not new training or a final test.')
