"""Lesson 19, second job. Ask the same model for a gift idea six times, at five temperatures from 0 to 1.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/gifts.py > data/gifts.json

Same tickets as tools/draws.py: the same seed, drawn before anybody saw a result. Only the text at the start is different.
It was written once and not changed after the first run. We stop at 1, not at 1.25 as in draws.py: above that the ideas
fall apart, and one of them names a drug, which has no place on a public page.
"""
import json
import sys

import torch

from record import distribution, r, source, tok, token

TEXT = 'A small gift for someone who loves tea: a'
ASKS, LENGTH, SEED = 6, 12, 19
known = {}


def scores(ids):
    key = tuple(ids)
    if key not in known:
        known[key] = distribution(ids).sort(descending=True, stable=True)
    return known[key]


def ranking(ids, t):
    ranked, order = scores(ids)
    return order, torch.softmax(ranked / t, -1) if t else torch.eye(1, len(order), dtype=ranked.dtype)[0]


def draw(ids, t, ticket):
    order, shares = ranking(ids, t)
    return int(order[min(int((shares.cumsum(0) < ticket).sum()), len(order) - 1)])


start = tok(TEXT, add_special_tokens=False).input_ids
tickets = torch.rand(ASKS, LENGTH, generator=torch.Generator().manual_seed(SEED), dtype=torch.float64).tolist()
out = []
for step in range(5):
    t, asks = step / 4, []
    for row in tickets:
        ids = list(start)
        for ticket in row:
            ids.append(draw(ids, t, ticket))
        asks.append({'word': token(ids[len(start)])['text'], 'text': tok.decode(ids[len(start):], clean_up_tokenization_spaces=False)})
    order, shares = ranking(start, t)
    strip = [{'text': token(order[n])['text'], 'share': r(shares[n])} for n in range(6 if t else 1)]
    out.append({'temperature': t, 'strip': strip, 'asks': asks})
    print(t, [(s['text'], s['share']) for s in strip], *[repr(a['text']) for a in asks], sep='\n   ', file=sys.stderr)
json.dump({'source': source, 'text': TEXT, 'seed': SEED, 'tickets': [r(row[0]) for row in tickets], 'draws': out}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
