# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Choose what the model can see in its context window.
Try --pack maya to remove the opening hours and inspect the recorded reply.
"""
import argparse
import json
import os
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--pack', default='hours+maya', help='Recorded message keys joined by +')
parser.add_argument('--position', type=int, choices=range(0, 501, 50), default=250)
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
window_path = Path(os.environ.get('LEARN_AI_WINDOW', root / 'window.json'))
window = json.loads(window_path.read_text())
packs = json.loads((root / 'packs.json').read_text())
positions = json.loads((root / 'positions.json').read_text())
rows = window['tasks']['maya']['rows']
if args.pack not in rows:
    parser.error(f"Choose a recorded pack: {', '.join(rows)}")
row = rows[args.pack]
print('Maya asks:', window['tasks']['maya']['ask'])
for key in args.pack.split('+') if args.pack else []:
    print(f"  {key}: {window['texts'][key]}")
print(f"Recorded input: {row['input']} pieces; input room: {packs['room']} (plus {window['answer']} reserved for reply).")
if row['input'] <= packs['room']:
    print('Recorded model reply:', row['reply'])
else:
    print('This full pack does not fit the lesson’s window.')
index = args.position // 50
trials = positions['trials']
correct = sum(t['records'][index]['number'] == t['shelf'] for t in trials)
lookup = sum(t['match']['number'] == t['shelf'] for t in trials)
print(f'Order on line {args.position + 1}: {correct}/{len(trials)} recorded shelf numbers correct; exact lookup first: {lookup}/{len(trials)}.')
print('Answers and piece counts were recorded; selecting the pack and counting matches happen here.')
