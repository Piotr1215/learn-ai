# /// script
# requires-python = ">=3.10"
# dependencies = ["torch==2.16.0", "numpy"]
# ///
"""Measure the cost of a confident wrong repair decision.
Try changing the second chance from 0.90 to 0.60 and watch its loss and the average fall.
"""
import torch
import torch.nn.functional as F
from _training import DATA

pairs = [DATA["training"][i] for i in (4, 7, 2)]
chances = torch.tensor([0.90, 0.90, 0.90], dtype=torch.float64)
labels = torch.tensor([p["onCall"] for p in pairs], dtype=torch.float64)
losses = F.binary_cross_entropy(chances, labels, reduction="none")
for i, (pair, chance, loss) in enumerate(zip(pairs, chances, losses), 1):
    print(f"Pair {i}: {chance.item():.0%} chance of one; team: {'one' if pair['onCall'] else 'two'}; loss {loss.item():.2f}. {pair['why']}")
print(f"Total {losses.sum().item():.2f}; average {losses.mean().item():.2f}")
