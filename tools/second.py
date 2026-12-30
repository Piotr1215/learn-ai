"""Second cases for lessons 16 to 20: the same model and the same change, tried on another text.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/second.py > data/second.json

All texts and the second seed were written down before the first run and not changed after it. Nothing was left out.

links   Lesson 16. At one “is”, one earlier piece is hidden from it, in every layer and every head. Its information can still arrive
        through the pieces in between, which may look at it as before.
heads   Lesson 17. A head is off for the whole text, as in tools/muted.py. The same four heads are tried on every text.
exits   Lesson 18. The likeliest next piece after every layer, read with the last step of the model, as in tools/record.py inside.
draws   Lesson 19. The two texts of tools/draws.py and tools/gifts.py with six new tickets for each piece, from the next seed.
gaps    Lesson 20. BERT sees the whole sentence, Qwen only what stands before the gap. Then both go on from there for eight pieces.
"""
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoModelForMaskedLM, AutoTokenizer

transformers.logging.set_verbosity_error()
torch.set_num_threads(4)
QWEN, QWEN_AT = 'Qwen/Qwen3-0.6B', 'c1899de289a04d12100db370d81485cdf75e47ca'
BASE, BASE_AT = 'Qwen/Qwen3-0.6B-Base', 'da87bfb608c14b7cf20ba1ce41287e8de496c0cd'
BERT, BERT_AT = 'google-bert/bert-base-uncased', '86b5e0934494bd15c9632b12f734a8a67f723594'
SHOP = 'Your order is ready. The shop is'
MAYA = 'Maya ordered a mug. Jon ordered a lamp. The parcel for Maya contains a'
HEAD_TEXTS = [SHOP, MAYA, 'Maya ordered a mug. Jon ordered a lamp. The parcel for Jon contains a', 'Bea ordered a vase. Leo ordered a candle. The parcel for Bea contains a']
HEAD_SETS = [(), ((3, 3),), ((3, 13),), ((14, 5),), ((14, 7),)]
EXIT_TEXTS = {
    'first': ['Your order is', SHOP, 'Thank you for your', 'The parcel will arrive on'],
    'later': ['Please bring your receipt to the', 'The mug is broken. I would like a', MAYA, 'We are closed on Sunday and open on'],
}
DRAW_TEXTS = {'notice': SHOP, 'gift': 'A small gift for someone who loves tea: a'}
ASKS, LENGTH, SEED = 6, 12, 20
GAPS = [('The teapot is', ', so please carry it with both hands.'), ('Please', 'the door, the cat wants to go out.'), ('Your parcel is', 'because of the snow.')]

tok = AutoTokenizer.from_pretrained(QWEN, revision=QWEN_AT)
model = AutoModelForCausalLM.from_pretrained(QWEN, revision=QWEN_AT, dtype=torch.float32, attn_implementation='eager').eval()
SIZE = model.config.head_dim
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
text_of = lambda i: tok.decode([i], clean_up_tokenization_spaces=False)
top = lambda p, n=3: [{'text': text_of(i), 'share': round(v, 4)} for v, i in zip(*(x.tolist() for x in p.topk(n)))]


@torch.no_grad()
def shares(ids, hidden=None):
    """Chances of the next piece at every place. `hidden` is (place, earlier place)."""
    mask = torch.full((len(ids), len(ids)), torch.finfo(torch.float32).min).triu(1)
    if hidden:
        mask[hidden] = torch.finfo(torch.float32).min
    return model(torch.tensor([ids]), attention_mask={'full_attention': mask[None, None]}).logits[0].double().softmax(-1)


def links():
    ids = pieces(SHOP)
    plain = model(torch.tensor([ids])).logits[0].double().softmax(-1)
    assert (plain - shares(ids)).abs().max() < 1e-6
    return [{'at': at, 'all': top(shares(ids)[at]), 'without': [top(shares(ids, (at, j))[at]) for j in range(at)]} for at in (2, 7)]


def heads():
    out = []
    for text in HEAD_TEXTS:
        ids = pieces(text)
        places = [2, 7] if text == SHOP else [len(ids) - 1]
        runs = {}
        for chosen in HEAD_SETS:
            off.clear()
            off.update(chosen)
            p = shares(ids)
            runs['+'.join(f'{l}.{h}' for l, h in chosen) or 'none'] = [top(p[at]) for at in places]
        off.clear()
        out.append({'text': text, 'places': places, 'runs': runs})
    return out


@torch.no_grad()
def exits(text):
    states = model(torch.tensor([pieces(text)]), output_hidden_states=True).hidden_states
    last = len(states) - 1
    read = lambda k: model.lm_head(states[k][0, -1] if k == last else model.model.norm(states[k][0, -1])).double().softmax(-1)
    return {'text': text, 'layers': [top(read(k), 1)[0] for k in range(last + 1)]}


def draws(text):
    known = {}
    tickets = torch.rand(ASKS, LENGTH, generator=torch.Generator().manual_seed(SEED), dtype=torch.float64).tolist()

    @torch.no_grad()
    def ranking(ids):
        if tuple(ids) not in known:
            known[tuple(ids)] = model(torch.tensor([ids])).logits[0, -1].double().sort(descending=True, stable=True)
        return known[tuple(ids)]
    out = []
    for step in range(5):
        t, asks = step / 4, []
        for row in tickets:
            ids = list(pieces(text))
            for ticket in row:
                ranked, order = ranking(ids)
                share = torch.softmax(ranked / t, -1) if t else torch.eye(1, len(order), dtype=ranked.dtype)[0]
                ids.append(int(order[min(int((share.cumsum(0) < ticket).sum()), len(order) - 1)]))
            asks.append({'word': text_of(ids[len(pieces(text))]), 'text': tok.decode(ids[len(pieces(text)):], clean_up_tokenization_spaces=False)})
        out.append({'temperature': t, 'asks': asks})
    return {'text': text, 'tickets': [round(row[0], 4) for row in tickets], 'draws': out}


out = {'models': {QWEN: QWEN_AT, BASE: BASE_AT, BERT: BERT_AT}, 'seed': SEED, 'links': links(), 'heads': heads(),
       'exits': {name: [exits(t) for t in texts] for name, texts in EXIT_TEXTS.items()}, 'draws': {name: draws(t) for name, t in DRAW_TEXTS.items()}}
del model

btok, bert = AutoTokenizer.from_pretrained(BERT, revision=BERT_AT), AutoModelForMaskedLM.from_pretrained(BERT, revision=BERT_AT).eval()
qtok, base = AutoTokenizer.from_pretrained(BASE, revision=BASE_AT), AutoModelForCausalLM.from_pretrained(BASE, revision=BASE_AT, dtype=torch.float32).eval()


@torch.no_grad()
def fill(text):
    x = btok(text, return_tensors='pt')
    return bert(**x).logits[0, (x.input_ids[0] == btok.mask_token_id).nonzero()[0, 0]].softmax(-1)


@torch.no_grad()
def after(text):
    return base(qtok(text, return_tensors='pt').input_ids).logits[0, -1].softmax(-1)


words = lambda share, t, n=3: [{'word': t.decode([i]).strip(), 'share': round(p, 4)} for p, i in zip(*(v.tolist() for v in share.topk(n)))]
out['gaps'] = []
for start, end in GAPS:
    joined = f'{start} {btok.mask_token}{"" if end[0] == "," else " "}{end}'
    written, line = start, start
    for _ in range(8):
        written += qtok.decode([after(written).argmax().item()])
        line += ' ' + btok.decode([fill(f'{line} {btok.mask_token}').argmax().item()])
    out['gaps'].append({'start': start, 'end': end, 'bert': words(fill(joined), btok), 'qwen': words(after(start), qtok), 'goes_on': {'qwen': written, 'bert': line}})
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
