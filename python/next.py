# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Continue Pip's reply using recorded next-piece predictions.
Try --choice refund to compare what the same model predicted after a different offer.
"""
import argparse
import json
import os
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--choice', default='replacement', help='A word offered in the recorded first predictions')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
record = json.loads((root / 'reply.json').read_text())
tree = record['tree']
print('Customer:', record['customer'])
print('Pip:', record['start'], '…')
print('Recorded first choices:')
for item in tree['top']:
    print(f"  {item['text'].strip()}: {100 * item['chance']:.2f}%")
choice = next((p for p in tree['top'] if p['text'].strip().lower() == args.choice.lower()), None)
if not choice:
    parser.error('Choose one of the recorded words above.')
node = tree['next'][str(choice['id'])]
print(f"After {choice['text'].strip()}, recorded next choices:")
for p in node['top']:
    print(f"  {p['text']!r}: {100 * p['chance']:.2f}%")
print('The customer and prior words stayed the same. These are recordings, not a new model run.')
