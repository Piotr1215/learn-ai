"""Lesson 19. Ask the same model the same thing six times, at six temperatures from 0 to 1.25.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/draws.py > data/draws.json

Each ask has its own tickets, one for every piece it writes. They were drawn once, from a seed that was fixed
before anybody saw a result, and they are the same at every temperature. So only the temperature makes a difference.
The strip holds the likeliest first words. Above 1.25 the text falls apart into pieces of many languages, so we stop there.
"""
import json
import sys

import torch

from record import PREFIX, distribution, r, source, tok, token

ASKS, LENGTH, SEED = 6, 12, 19
known = {}


def scores(ids):
    key = tuple(ids)
    if key not in known:
        known[key] = distribution(ids).sort(descending=True, stable=True)
    return known[key]


def ranking(ids, t):
    """Every piece from the likeliest down, and its chance. At 0 the likeliest one gets everything."""
    ranked, order = scores(ids)
    return order, torch.softmax(ranked / t, -1) if t else torch.eye(1, len(order), dtype=ranked.dtype)[0]


def draw(ids, t, ticket):
    order, shares = ranking(ids, t)
    return int(order[min(int((shares.cumsum(0) < ticket).sum()), len(order) - 1)])


start = tok(PREFIX, add_special_tokens=False).input_ids
tickets = torch.rand(ASKS, LENGTH, generator=torch.Generator().manual_seed(SEED), dtype=torch.float64).tolist()
out = []
for step in range(6):
    t, asks = step / 4, []
    for row in tickets:
        ids = list(start)
        for ticket in row:
            ids.append(draw(ids, t, ticket))
        asks.append({'word': token(ids[len(start)])['text'], 'text': tok.decode(ids[len(start):], clean_up_tokenization_spaces=False)})
    order, shares = ranking(start, t)
    strip = [{'text': token(order[n])['text'], 'share': r(shares[n])} for n in range(6 if t else 1)]
    out.append({'temperature': t, 'strip': strip, 'asks': asks})
json.dump({'source': source, 'text': PREFIX, 'seed': SEED, 'tickets': [r(row[0]) for row in tickets], 'draws': out}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
