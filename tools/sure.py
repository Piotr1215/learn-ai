"""Lesson 28. What the model guesses for a fact that many texts repeat, for a detail nobody gave it, and for the same detail with a source.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/sure.py > data/sure.json

The museum doesn't exist. `written` takes the likeliest piece each time. `asks` draws eight times at temperature 1,
from a seed that was fixed before anybody saw a result. The prompts were chosen after a look at five sentences:
these, the day after Monday (the model didn't take it for a question about days) and a bakery (as undecided as the museum).
"""
import json
import sys

import torch

from record import distribution, r, source, tok, token

LENGTH, TOP, ASKS, SEED = 14, 6, 8, 28
MUSEUM = 'The small museum in our village is closed on'
PROMPTS = {
    'fact': 'The capital of France is',
    'gap': MUSEUM,
    'careful': f'Be very careful and only write what is true.\n\n{MUSEUM}',
    'notice': f'Notice on the door of the small museum in our village: “Closed on Thursday.”\n\n{MUSEUM}',
}
dice, out = torch.Generator().manual_seed(SEED), {}
for name, prompt in PROMPTS.items():
    start = tok(prompt, add_special_tokens=False).input_ids
    first = torch.softmax(distribution(start), -1)
    shares, order = first.topk(TOP)
    ids = list(start)
    for _ in range(LENGTH):
        ids.append(int(distribution(ids).argmax()))
    out[name] = {'prompt': prompt, 'next': [{'text': token(i)['text'], 'share': r(p)} for p, i in zip(shares, order)],
                 'written': tok.decode(ids[len(start):], clean_up_tokenization_spaces=False),
                 'asks': [token(i)['text'] for i in torch.multinomial(first, ASKS, replacement=True, generator=dice)]}
json.dump({'source': source, 'seed': SEED, 'prompts': out}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
