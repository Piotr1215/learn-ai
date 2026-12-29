"""What does a real model still write when some of its numbers are deleted? For lesson 2.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/damage.py > data/damage.json
  uv run ... python tools/damage.py 3        # other places, to see how much depends on this draw

Deleted means set to zero, at places drawn at random from the whole file. The last step replaces every number with a random one of the same average size.
"""
import json
import sys
from pathlib import Path

import torch
import transformers
from huggingface_hub import try_to_load_from_cache
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL, TEXT, WORD = 'Qwen/Qwen3-0.6B', 'The capital of France is', ' Paris'
STEPS = [0, 1, 1_000, 100_000, 1_000_000, 6_000_000, 60_000_000]
seed = int(sys.argv[1]) if len(sys.argv) > 1 else 2
SHOWN = 60

transformers.logging.set_verbosity_error()
tok = AutoTokenizer.from_pretrained(MODEL)
model = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32, attn_implementation='eager').eval()
weights = list(model.parameters())
sizes = [w.numel() for w in weights]
total = sum(sizes)
draw = torch.Generator().manual_seed(seed)
ids = tok(TEXT, return_tensors='pt', add_special_tokens=False).input_ids
shown = torch.randint(total, (SHOWN,), generator=torch.Generator().manual_seed(7)).sort().values  # a few numbers for the picture
word = tok(WORD, add_special_tokens=False).input_ids[0]


def look():
    """The numbers of the picture as they are now."""
    out, start = [], 0
    for w, size in zip(weights, sizes):
        out += [round(float(x), 4) for x in w.view(-1)[shown[(shown >= start) & (shown < start + size)] - start]]
        start += size
    return out


@torch.no_grad()
def writes():
    chance = torch.softmax(model(ids).logits[0, -1].double(), -1)[word]
    out = model.generate(ids, attention_mask=torch.ones_like(ids), max_new_tokens=16, do_sample=False, temperature=None, top_p=None, top_k=None, pad_token_id=tok.eos_token_id)
    return {'chance': round(float(chance), 5), 'text': tok.decode(out[0][ids.shape[1]:], skip_special_tokens=True)}


@torch.no_grad()
def without(n):
    places = torch.randint(total, (n,), generator=draw)
    while len(places := places.unique()) < n:
        places = torch.cat([places, torch.randint(total, (n - len(places),), generator=draw)])
    kept, start = [], 0
    for w, size in zip(weights, sizes):
        here = places[(places >= start) & (places < start + size)] - start
        kept.append((w, here, w.view(-1)[here].clone()))
        w.view(-1)[here] = 0
        start += size
    result = {**writes(), 'numbers': look()}
    for w, here, old in kept:
        w.view(-1)[here] = old
    return result


steps = [{'deleted': n, **without(n)} for n in STEPS]
with torch.no_grad():
    for w in weights:
        w.copy_(torch.randn(w.shape, generator=draw) * w.std())
    steps.append({'random': True, **writes(), 'numbers': look()})
json.dump({'model': MODEL, 'revision': Path(try_to_load_from_cache(MODEL, 'config.json')).parent.name, 'weights': total, 'text': TEXT, 'steps': steps}, sys.stdout, ensure_ascii=False)
print()
