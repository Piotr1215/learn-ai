# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Check a few course questions and a sales draft.
Try --answers 1 1 0 --cut 3 4 to compare choices and remove unsupported promises.
"""
import argparse
import json
import os
from pathlib import Path
import re

parser = argparse.ArgumentParser()
parser.add_argument('--answers', nargs=3, type=int, choices=[0, 1, 2], default=[1, 0, 0], metavar=('NEXT', 'SURE', 'ATTACKS'))
parser.add_argument('--cut', nargs='*', type=int, choices=range(5), default=[])
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_ROOT', Path(__file__).resolve().parents[1]))
source = (root / 'js' / 'quiz.js').read_text()
# The quiz source contains JSON-compatible strings and choice lists.
pattern = r"\{ lesson: [^,]+, slug: '([^']+)',\s*ask: (\"(?:\\.|[^\"\\])*\"),\s*choices: (\[.*?\]),\s*right: (\d+), why: (\"(?:\\.|[^\"\\])*\")\s*\}"
questions = {slug: (json.loads(ask), json.loads(choices), int(right), json.loads(why)) for slug, ask, choices, right, why in re.findall(pattern, source, re.S)}
for slug, answer in zip(('next', 'sure', 'attacks'), args.answers):
    ask, choices, right, why = questions[slug]
    print(f'{slug}: {ask}\n  Your choice: {choices[answer]}\n  {"Correct" if answer == right else "Review"}: {why}')
# The practical exercise is the first sales plan from js/final.js.
draft = ['Dear customer, good news!', 'You get 20% off', 'all mugs', 'until Friday.', 'Delivery is free.']
unsupported = {3, 4}
cut = set(args.cut)
print('Plan: regular customers get 20% off all mugs.')
print('Remaining draft:', ' '.join(text for i, text in enumerate(draft) if i not in cut))
print('Draft check:', 'supported' if cut == unsupported else 'review the end date, delivery claim and any removed offer')
