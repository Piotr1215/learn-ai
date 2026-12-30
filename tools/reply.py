# /// script
# dependencies = ["torch==2.16.0", "transformers==5.27.1"]
# ///
"""Record Pip's reply to a broken mug, using the same Qwen as lesson 16.

    uv run tools/reply.py > data/reply.json

Every shown choice gets its own continuation. Retain the probability
over the full vocabulary even when a special token cannot be displayed.
"""
import json
import sys
import torch

from record import source, tok, ranked, distribution, choices, split, TOP

customer = 'My mug arrived broken. What can you do?'
start = 'I can offer you a'
prefix = f'Customer: {customer}\nPip: {start}'


def predict(ids, depth):
    ranked_words = ranked(distribution(ids), 40)
    top = choices(None, ranked_words)
    assert len(top) == TOP
    out = {'text': tok.decode(ids, clean_up_tokenization_spaces=False), 'top': top}
    if depth:
        out['next'] = {str(w['id']): predict(ids + [w['id']], depth - 1) for w in top}
    return out


if __name__ == '__main__':
    torch.set_num_threads(4)
    data = {'source': source, 'customer': customer, 'start': start, 'prefix': split(prefix),
            'tree': predict(tok(prefix, add_special_tokens=False).input_ids, 3)}
    json.dump(data, sys.stdout, ensure_ascii=False, separators=(',', ':'))
    print()
