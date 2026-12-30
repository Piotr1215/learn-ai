# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Inspect a recorded training folder and its replies.
Try --folder 1000 to teach the first kind of letter a different reply.
"""
import argparse
import json
import os
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--folder', default='0000', help='Four 0/1 choices for the example folder')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
data = json.loads((root / 'folders.json').read_text())
if args.folder not in data['folders']:
    parser.error('Choose four binary digits, such as 0000.')
run = data['folders'][args.folder]
for i, bit in enumerate(args.folder):
    examples = data['samples'][i][int(bit)]
    if examples:
        question, answer = examples[0]
        print(f'Example {i+1}: {question}\n  Taught reply: {answer}')
    else:
        print(f'Example {i+1}: no thank-you letters in this folder')
print(f"Recorded training loss: {run['losses'][0]:.3f} → {run['losses'][-1]:.3f}")
print('Held-out letters and recorded replies:')
for question, answer in zip(data['tests'], run['answers']):
    print(f"  {question}\n  {answer['text']}")
