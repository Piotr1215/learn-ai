"""Lesson 17. Switch off single heads of Qwen3 0.6B and record which word the model writes next.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/muted.py > data/muted.json

Muted means: the part this head hands over is zero, at every word of the note. Everything else runs as before.
We tried all 448 heads on the parcel note. Layer 14 head 7 is the only one after which "lamp" leads instead of "mug".
"looks" are the shares of the full model before anything is muted. "name" holds them at the second "Maya", where head 7 is the one
that takes most from what she ordered. That is a reason to try it, not the whole explanation: muted at that word alone, "mug" stays ahead.
"""
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
torch.set_num_threads(4)
MODEL, AT = 'Qwen/Qwen3-0.6B', 'c1899de289a04d12100db370d81485cdf75e47ca'
PARCEL = 'Maya ordered a mug. Jon ordered a lamp. The parcel for Maya contains a'
SHOP = 'Your order is ready. The shop is'
tok = AutoTokenizer.from_pretrained(MODEL, revision=AT)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=AT, dtype=torch.float32, attn_implementation='eager').eval()
HEADS, SIZE = model.config.num_attention_heads, model.config.head_dim
off = set()


def hook(layer):
    def before(_, args):
        x = args[0].clone()
        for l, h in off:
            if l == layer:
                x[..., (h - 1) * SIZE:h * SIZE] = 0
        return (x, *args[1:])
    return before


for n, block in enumerate(model.model.layers):
    block.self_attn.o_proj.register_forward_pre_hook(hook(n + 1))
pieces = lambda text: tok(text, add_special_tokens=False).input_ids


@torch.no_grad()
def chances(text, *heads):
    off.clear()
    off.update(heads)
    p = model(torch.tensor([pieces(text)])).logits[0].double().softmax(-1)
    off.clear()
    return p


def top(p, n=3):
    return [{'text': tok.decode([i]), 'share': round(v, 4)} for v, i in zip(*(x.tolist() for x in p.topk(n)))]


@torch.no_grad()
def looks(text, layer, at):
    off.clear()
    a = model(torch.tensor([pieces(text)]), output_attentions=True).attentions[layer - 1][0]
    return [[round(x, 3) for x in head] for head in a[:, at, :at + 1].tolist()]


def record(text, layer, places, pairs):
    sets = {'none': ()} | {str(h): ((layer, h),) for h in range(1, HEADS + 1)} | {'+'.join(map(str, s)): tuple((layer, h) for h in s) for s in pairs}
    out = {'text': text, 'tokens': [tok.decode([i]) for i in pieces(text)], 'layer': layer, 'places': [{'at': at, 'looks': looks(text, layer, at), 'muted': {}} for at in places]}
    for name, heads in sets.items():
        p = chances(text, *heads)
        for place in out['places']:
            place['muted'][name] = top(p[place['at']])
            if text == PARCEL:
                place['muted'][name] = {'top': place['muted'][name], 'mug': round(p[place['at'], pieces(' mug')[0]].item(), 4), 'lamp': round(p[place['at'], pieces(' lamp')[0]].item(), 4)}
    return out


end = len(pieces(PARCEL)) - 1
out = {'source': {'model': MODEL, 'revision': AT, 'text': 'raw, no chat format', 'chances': 'share of the whole vocabulary, never renormalized'},
       'parcel': record(PARCEL, 14, [end], [(5, 7), (7, 8), (5, 8), (5, 7, 8)]),
       'shop': record(SHOP, 3, [2, 7], [(3, 13), (7, 13), (13, 14), (7, 13, 14)])}
name = out['parcel']['tokens'].index(' Maya')
out['parcel']['name'] = {'at': name, 'looks': looks(PARCEL, 14, name)}
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
place = out['parcel']['places'][0]
words = out['parcel']['tokens']
print('parcel, layer 14, last word. head: takes from mug / lamp -> mug, lamp, says', file=sys.stderr)
for name, m in place['muted'].items():
    s = place['looks'][int(name) - 1] if name.isdigit() else None
    print(f'  {name:>6}', f'{s[words.index(" mug")]:.1%} / {s[words.index(" lamp")]:.1%}' if s else ' ' * 14, f"-> mug {m['mug']:.1%} lamp {m['lamp']:.1%} says{m['top'][0]['text']!r}", file=sys.stderr)
for place in out['shop']['places']:
    print('shop, layer 3, place', place['at'], {k: [(t['text'], round(100 * t['share'], 1)) for t in v[:2]] for k, v in place['muted'].items() if not k.isdigit() or k in ('3', '7', '13', '14')}, file=sys.stderr)
