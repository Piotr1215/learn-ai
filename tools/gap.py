"""Record what BERT and Qwen3 0.6B Base make of the same gap in lesson 20.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/gap.py > data/gap.json

BERT gets the whole notice with one covered word. Qwen gets exactly "The shop is". For every notice we also run Qwen on the full text
and check that its chances at that place are the same, because it can't use what comes later. Then both go on from "The shop is" alone:
Qwen adds its likeliest piece eight times, BERT fills a gap at the end eight times.
"""
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoModelForMaskedLM, AutoTokenizer

transformers.logging.set_verbosity_error()
torch.set_num_threads(4)
BERT, BERT_AT = 'google-bert/bert-base-uncased', '86b5e0934494bd15c9632b12f734a8a67f723594'
QWEN, QWEN_AT = 'Qwen/Qwen3-0.6B-Base', 'da87bfb608c14b7cf20ba1ce41287e8de496c0cd'
START = 'The shop is'
ENDINGS = ['.', ' for the holidays.', ' to the public.', ' of customers.', ' every day from nine to six.', ' until Monday.']
btok, bert = AutoTokenizer.from_pretrained(BERT, revision=BERT_AT), AutoModelForMaskedLM.from_pretrained(BERT, revision=BERT_AT).eval()
qtok, qwen = AutoTokenizer.from_pretrained(QWEN, revision=QWEN_AT), AutoModelForCausalLM.from_pretrained(QWEN, revision=QWEN_AT, dtype=torch.float32).eval()


@torch.no_grad()
def fill(text):
    x = btok(text, return_tensors='pt')
    return bert(**x).logits[0, (x.input_ids[0] == btok.mask_token_id).nonzero()[0, 0]].softmax(-1)


@torch.no_grad()
def after(text, at=-1):
    return qwen(qtok(text, return_tensors='pt').input_ids).logits[0, at].softmax(-1)


top = lambda share, tok, n: [{'word': tok.decode([i]).strip(), 'share': round(p, 4)} for p, i in zip(*(v.tolist() for v in share.topk(n)))]
alone, place = after(START), len(qtok(START).input_ids) - 1
out = {'models': {BERT: BERT_AT, QWEN: QWEN_AT}, 'start': START, 'qwen': top(alone, qtok, 5), 'notices': []}
for end in ENDINGS:
    share = fill(f'{START} {btok.mask_token}{end}')
    word = btok.decode([share.argmax().item()])
    moved = (after(f'{START} {word}{end}', place) - alone).abs().max().item()
    assert moved < 1e-4, (end, moved)
    out['notices'].append({'end': end, 'bert': top(share, btok, 4)})
    print(repr(end), out['notices'][-1]['bert'][:3], 'largest change for Qwen', f'{moved:.1e}', file=sys.stderr)
text = START
for _ in range(8):
    text += qtok.decode([after(text).argmax().item()])
line = START
for _ in range(8):
    line += ' ' + btok.decode([fill(f'{line} {btok.mask_token}').argmax().item()])
out['goes_on'] = {'qwen': text, 'bert': line}
print(out['qwen'], out['goes_on'], file=sys.stderr)
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
