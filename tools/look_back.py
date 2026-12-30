"""Made-up words for the lessons on attention and attention heads: what Qwen3 0.6B writes next, and what it needed for that.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/look_back.py > data/look-back.json

"covered": nobody after this word can read it, in any layer. The word itself still can.
"off": the part this head hands over is zero at every word. The heads were picked after we tried all 448 on the first text:
2.6 and 3.7 were the two whose loss hurt "wug" most, 17.15 is the one that takes most from "wug". The other texts came later.
A look is summed over the pieces of a word. "at_answer" is the look from the first piece of the answer, "at_end" from the last piece of the page.
"""
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
transformers.logging.disable_progress_bar()
torch.set_num_threads(4)
MODEL, AT = 'Qwen/Qwen3-0.6B', 'c1899de289a04d12100db370d81485cdf75e47ca'
PAGES = [('blicket wug. dax toma. blicket', 'wug'), ('dax toma. blicket wug. dax', 'toma'), ('fep lorn. blicket wug. dax toma. fep', 'lorn'),
         ('fep lorn. blicket wug. dax toma. blicket', 'wug'), ('fep lorn. blicket wug. dax toma. dax', 'toma'), ('blicket teapot. dax norp. blicket', 'teapot')]
# No partner on the page, then two partners in either order.
OTHERS = ['blicket wug. dax toma. zorp', 'blicket wug. blicket toma. blicket', 'blicket toma. blicket wug. blicket']
HEADS = [(2, 6), (3, 7), (17, 15)]
tok = AutoTokenizer.from_pretrained(MODEL, revision=AT)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=AT, dtype=torch.float32, attn_implementation='eager').eval()
SIZE, LOW, off = model.config.head_dim, torch.finfo(torch.float32).min, set()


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
text_of = lambda ids: tok.decode(ids, clean_up_tokenization_spaces=False)


@torch.no_grad()
def run(ids, covered=(), looks=False):
    mask = torch.full((len(ids), len(ids)), LOW).triu(1)
    for j in covered:
        mask[max(covered) + 1:, j] = LOW
    return model(torch.tensor([ids]), attention_mask={'full_attention': mask[None, None]}, output_attentions=looks)


def result(ids, covered=()):
    """The likeliest next pieces, one after the other, until a word is complete, and the three leaders for the first."""
    page, first = list(ids), None
    for _ in range(4):
        chances = run(page, covered).logits[0, -1].double().softmax(-1)
        first = chances if first is None else first
        page.append(int(chances.argmax()))
    top = [{'text': text_of([i]), 'share': round(v, 4)} for v, i in zip(*(x.tolist() for x in first.topk(3)))]
    return {'writes': text_of(page[len(ids):]), 'next': top}


def words(ids):
    groups = []
    for place, i in enumerate(ids):
        if not groups or text_of([i])[0] in ' .':
            groups.append([])
        groups[-1].append(place)
    return groups


def record(text, answer=None):
    ids = tok(text, add_special_tokens=False).input_ids
    groups = words(ids)
    names = [text_of([ids[i] for i in g]).strip() for g in groups]
    out = {'text': text, 'words': names, 'pieces': [text_of([i]) for i in ids], **result(ids)}
    if not answer:
        return out
    place = names.index(answer)
    out |= {'answer': answer, 'covered': [None if w == '.' or n == len(names) - 1 else result(ids, groups[n]) for n, w in enumerate(names)], 'heads': {}}
    seen = run(ids, looks=True).attentions
    for layer, head in HEADS:
        look = seen[layer - 1][0, head - 1]
        by_word = lambda at: [round(sum(look[at, i].item() for i in g), 4) for g in groups]
        off.add((layer, head))
        out['heads'][f'{layer}.{head}'] = {'at_answer': by_word(groups[place][0]), 'at_end': by_word(-1), 'off': result(ids)}
        off.clear()
    return out


json.dump({'source': {'model': MODEL, 'revision': AT, 'text': 'raw, no chat format', 'chances': 'share of the whole vocabulary, never renormalized'},
           'pages': [record(*p) for p in PAGES], 'others': [record(t) for t in OTHERS]}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
