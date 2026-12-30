# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Check a model's letter count with a small program.
Try --word strawberry to check another recorded word.
"""
import argparse
import json
import os
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--word', default='coffee')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
rows = json.loads((root / 'letters.json').read_text())['words']
row = next((r for r in rows if r['word'].lower() == args.word.lower()), None)
if not row:
    parser.error('Choose a recorded word: ' + ', '.join(r['word'] for r in rows))
print('Recorded sentence:', row['sentence'])
print('Recorded model count:', row['count'])
print('Pieces shown to model:', row['pieces'])
print(f"Program count of {row['letter']!r} in {row['word']!r}: {row['word'].lower().count(row['letter'].lower())}")
