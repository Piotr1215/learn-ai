"""Shared shop data and small repair sorter for the repair-sorting experiments."""

import json
from pathlib import Path

import torch
import torch.nn.functional as F

torch.set_num_threads(1)
DATA = json.loads((Path(__file__).resolve().parents[1] / "data" / "python-training.json").read_text())


def tensors(pairs, clue=None):
    """Turn the supplied clues and team labels into a batch of examples."""
    rows = [pair["clues"] for pair in pairs]
    x = torch.tensor(rows, dtype=torch.float64)
    if clue is not None:
        mask = torch.zeros(3, dtype=torch.float64)
        mask[clue] = 1
        x = x * mask
    y = torch.tensor([pair["onCall"] for pair in pairs], dtype=torch.float64)
    return x, y


def loss_for(weights, x, y):
    logits = x @ weights[:3] + weights[3]
    return F.binary_cross_entropy_with_logits(logits, y)


def fit(pairs, steps=100, rate=1.0, clue=None):
    """Train a neuron from zero, updating every weight together."""
    x, y = tensors(pairs, clue)
    w = torch.zeros(4, dtype=torch.float64, requires_grad=True)
    for _ in range(steps):
        loss = loss_for(w, x, y)
        loss.backward()
        with torch.no_grad():
            w -= rate * w.grad
            w.grad.zero_()
    return w.detach()


def predict(weights, pair, clue=None):
    x, _ = tensors([pair], clue)
    return torch.sigmoid(x @ weights[:3] + weights[3]).item()


def show(pair, chance):
    answer = "one" if chance >= 0.5 else "two"
    team = "one" if pair["onCall"] else "two"
    print(f"{pair['a'][0]} and {pair['b'][0]}: {chance:.1%} chance of one; model: {answer}, team: {team}. {pair['why']}")
