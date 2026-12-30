# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Check a reply against the shop's papers.
Try --papers 001 --split to give current hours and ask the questions separately.
"""
import argparse
import json
import os
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--papers', choices=[f'{i:03b}' for i in range(8)], default='010', help='Include careful instruction, old hours, current hours (in that order)')
parser.add_argument('--split', action='store_true')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
desk = json.loads((root / 'desk.json').read_text())
print('Papers supplied:')
for key in ['prices'] + [name for name, bit in zip(['careful', 'old', 'new'], args.papers) if bit == '1']:
    print(' ', desk['papers'][key])
groups = (['mug', 'sunday'], ['both']) if args.split else (['both'], ['mug', 'sunday'])
for group in groups:
    print('Split questions:' if len(group) == 2 else 'Combined question:')
    for key in group:
        print('Question:', desk['questions'][key])
        print('Recorded model reply:', desk['desks'][args.papers][key]['text'])
print('Compare the reply with the dates on the supplied papers; these answers are recordings.')
