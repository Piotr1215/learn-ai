# /// script
# requires-python = ">=3.11"
# dependencies = ["torch==2.16.0", "numpy==2.4.6"]
# ///
"""Teach a preference judge and score a fresh refund reply.
Try --prefer date to favour a delivery date instead of an apology in the first comparison.
"""
import argparse
import json
import os
from pathlib import Path

import torch
import torch.nn.functional as F

torch.set_num_threads(1)
parser = argparse.ArgumentParser()
parser.add_argument('--prefer', choices=['apology', 'date'], default='apology')
args = parser.parse_args()
root = Path(os.environ.get('LEARN_AI_DATA', Path(__file__).resolve().parents[1] / 'data'))
training_path = Path(os.environ.get('LEARN_AI_TRAINING', root / 'python-training.json'))
refunds = json.loads(training_path.read_text())['refunds']
# Clues count apologies, dates, and repetition. These are the lesson's mug comparisons.
apology = torch.tensor([1., 0., 0.], dtype=torch.float64)
date = torch.tensor([0., 1., 0.], dtype=torch.float64)
both = torch.tensor([1., 1., 0.], dtype=torch.float64)
first, other = (apology, date) if args.prefer == 'apology' else (date, apology)
comparisons = [(first, other), (both, first)]
taste = torch.zeros(3, dtype=torch.float64, requires_grad=True)
# The browser lesson fits by stepping after each comparison, for 40 passes.
for _ in range(40):
    for better, worse in comparisons:
        loss = F.softplus(-torch.dot(taste, better - worse))
        loss.backward()
        with torch.no_grad():
            taste -= 0.5 * taste.grad
            taste.grad.zero_()
print('Judge weights for apology, date, repetition:', [round(v, 3) for v in taste.tolist()])
scores = torch.tensor([r['clues'] for r in refunds], dtype=torch.float64) @ taste.detach()
chances = torch.tensor([r['chance'] for r in refunds], dtype=torch.float64)
# One exact reward-weighted practice update, using the recorded candidate probabilities.
after = chances * torch.exp(0.6 * (scores - scores.max()))
after /= after.sum()
print('Fresh refund replies: judge score, chance before → after one practice step')
for reply, mark, before, now in zip(refunds, scores, chances, after):
    print(f"  {mark.item():+.2f}, {before.item():.1%} → {now.item():.1%}: {reply['words']}")
print('Scores and practice are calculated here; reply choices and starting chances are supplied by the lesson.')
