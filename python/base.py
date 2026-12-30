# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Change examples on a base model's page.
Try --labels 111 --repair charged to compare a billing example with no extra example.
"""
import argparse
import json
import os
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--labels', choices=[f'{i:03b}' for i in range(8)], default='011')
parser.add_argument('--repair', choices=['none', 'charged', 'paid', 'late'], default='none')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
labels = json.loads((root / 'labels.json').read_text())
mail_path = Path(os.environ.get('LEARN_AI_MAILTEST', root / 'mailtest.json'))
mail = json.loads(mail_path.read_text())
print('Recorded Qwen base model, three example labels:')
for (message, options), bit in zip(labels['examples'], args.labels):
    print(f'  {message} → {options[int(bit)]}')
print(f"Target: {labels['target']} → {labels['first'][args.labels]}")
print('Other held-out messages, same three labels:')
for case in mail['tests']:
    print(f"  {case['message']} → {case['replies'][args.labels]}")
# These separate recordings use the department-labelled page plus one extra example.
print('Separate recorded department-page experiment:')
run = mail['repairs'][args.repair]
print('Extra example:', run['example'] or 'none')
for (message, expected), reply in zip(mail['inbox'], run['replies']):
    if run['example'] and message == run['example'][0]:
        print(f'  {message} → {reply} (this exact message was in the examples)')
    else:
        print(f'  {message} → {reply}; desired {expected}')
print('The answers are recordings for these pages, not fresh model inference.')
