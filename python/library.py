# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Filter and clean the sample web pages.
Try --keep-menu to see which fact the filter loses.
"""
import argparse
from collections import Counter, deque
import json
import os
from pathlib import Path
import re

parser = argparse.ArgumentParser()
parser.add_argument('--keep-menu', action='store_true')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
data = json.loads((root / 'crawl.json').read_text())
labels = {'tip': True, 'advert': False, 'report': True, 'profile': False, 'menu': False, 'notice': True}
queue, seen_sites, pages = deque(['forum']), set(), []
while queue:
    site = queue.popleft()
    if site in seen_sites:
        continue
    seen_sites.add(site)
    for page in data['pages']:
        if page['site'] == site and 'date' not in page:
            pages.extend([page] * page.get('copies', 1))
    queue.extend(data['sites'][site]['links'])
sample = [next(p for p in pages if p['id'] == key) for key in data['sample']]
def terms(page):
    return set(re.findall(r'[^\W\d_]+', page['text'].lower()))
def example_for(page):
    return next((p for p in sample if p is page), None) or max(sample, key=lambda p: len(terms(page) & terms(p)))
seen_lines, reasons = set(), Counter()
for page in pages:
    exemplar = example_for(page)
    line = page['text']
    reason = ''
    if not args.keep_menu:
        line = '\n'.join(row for row in line.splitlines() if '|' not in row and row != 'Sent from my phone')
        if line and line != page['text'] and exemplar['id'] == 'menu':
            exemplar = example_for({'text': line})
    if not line:
        reason = 'menu only'
    elif not labels[exemplar['id']]:
        reason = 'sample label'
    if not reason and line in seen_lines:
        reason = 'extra copy'
    if not reason:
        seen_lines.add(line)
    reasons[reason or 'kept'] += 1
    if page['id'] == 'time':
        print('Kick-off time matched:', exemplar['title'], '→', reason or 'kept', '; remaining text:', line or '(empty)')
print(f'Collected {len(pages)} pages from {len(seen_sites)} connected sites.')
print('Results:', dict(reasons))
print('The filter copies the label with the most words in common.')
