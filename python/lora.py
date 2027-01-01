# /// script
# requires-python = ">=3.11"
# dependencies = ["torch==2.16.0", "numpy==2.4.6"]
# ///
"""Train a rank-one add-on on recorded inbox features.
Try --flip 1 to change one teaching label and compare the held-out inbox.
"""
import argparse
import base64
import json
import os
from pathlib import Path
import struct

import torch
import torch.nn.functional as F

torch.set_num_threads(1)
parser = argparse.ArgumentParser()
parser.add_argument('--flip', type=int, choices=range(8), default=None, help='Reverse the label of one teaching message, numbered 0 to 7')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
inbox = json.loads((root / 'inbox.json').read_text())
messages = inbox['messages']
width = inbox['width']

def unpack(message):
    raw = base64.b64decode(message['row'], validate=True)
    if len(raw) != width * 4:
        raise ValueError('The recorded hidden row has the wrong length')
    return struct.unpack(f'<{width}f', raw)

# These are an example owner's choices, not model predictions.
train_ids = list(range(8))
train_labels = [1, 1, 1, 0, 1, 1, 1, 0]
if args.flip is not None:
    train_labels[args.flip] = 1 - train_labels[args.flip]
test_ids = [36, 39, 37, 38]
test_labels = [1, 0, 1, 0]
assert not set(train_ids) & set(test_ids)

def batch(ids):
    hidden = torch.tensor([unpack(messages[i]) for i in ids], dtype=torch.float64)
    base = torch.tensor([messages[i]['base'] for i in ids], dtype=torch.float64)
    return hidden, base

x, base = batch(train_ids)
y = torch.tensor(train_labels, dtype=torch.long)
test_x, test_base = batch(test_ids)
torch.manual_seed(28)
down = torch.nn.Parameter((torch.rand(width, dtype=torch.float64) - 0.5) * 0.034)
up = torch.nn.Parameter(torch.zeros(2, dtype=torch.float64))
optimizer = torch.optim.AdamW([down, up], lr=0.02, weight_decay=0.01)

def logits(hidden, fixed):
    # The recorded base and hidden row stay frozen. Only the two factors learn.
    return fixed + ((hidden / 150) @ down).unsqueeze(1) * up

def loss():
    # Recorded columns are yes then no; torch class 0 is yes.
    return F.cross_entropy(logits(x, base), 1 - y)

before_loss = loss().item()
for _ in range(200):
    optimizer.zero_grad()
    error = loss()
    error.backward()
    optimizer.step()
print(f'Training loss on {len(train_ids)} labelled messages: {before_loss:.3f} → {loss().item():.3f}')
def percent(value):
    p = value.item()
    return 'over 99.9%' if p > 0.999 else 'under 0.1%' if p < 0.001 else f'{p:.1%}'

print('Held-out messages (none were used to train):')
with torch.no_grad():
    original = torch.softmax(test_base, dim=1)[:, 0]
    adapted = torch.softmax(logits(test_x, test_base), dim=1)[:, 0]
    for i, label, old, new in zip(test_ids, test_labels, original, adapted):
        print(f"  {messages[i]['text']}\n    owner: {'first' if label else 'later'}; original {percent(old)} first → add-on {percent(new)} first")
print('Qwen features and original scores are recorded; only the rank-one add-on trained here.')
