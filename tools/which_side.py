"""Which side of a gap supplies the word? For the lesson on BERT and GPT.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/which_side.py > data/which-side.json

Every beginning is joined with every ending of its sign, so one side can change while the other stays.
BERT fills the gap and sees both sides. Qwen gets the beginning only, because it can't read ahead.
All texts were written down before the first run. Nothing was left out.
"""
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoModelForMaskedLM, AutoTokenizer

transformers.logging.set_verbosity_error()
transformers.logging.disable_progress_bar()
torch.set_num_threads(4)
BASE, BASE_AT = 'Qwen/Qwen3-0.6B-Base', 'da87bfb608c14b7cf20ba1ce41287e8de496c0cd'
BERT, BERT_AT = 'google-bert/bert-base-uncased', '86b5e0934494bd15c9632b12f734a8a67f723594'
SIGNS = [
    (['The shop is', 'The museum is', 'The road is'], ['for the holidays.', 'to the public.', 'of people.']),
    (['The soup is too', 'The suitcase is too', 'The music is too'], ['to eat.', 'to carry.', 'to enjoy.']),
    (['Please', 'You may not', 'She wants to'], ['the door.', 'the letter.', 'the cake.']),
]
btok = AutoTokenizer.from_pretrained(BERT, revision=BERT_AT)
bert = AutoModelForMaskedLM.from_pretrained(BERT, revision=BERT_AT, dtype=torch.float32).eval()
qtok = AutoTokenizer.from_pretrained(BASE, revision=BASE_AT)
qwen = AutoModelForCausalLM.from_pretrained(BASE, revision=BASE_AT, dtype=torch.float32).eval()
top = lambda p, tok: [{'word': tok.decode([i]).strip(), 'share': round(v, 4)} for v, i in zip(*(x.tolist() for x in p.topk(3)))]


@torch.no_grad()
def fill(start, end):
    ids = btok(f'{start} {btok.mask_token} {end}', return_tensors='pt')
    at = (ids.input_ids[0] == btok.mask_token_id).nonzero()[0, 0]
    return top(bert(**ids).logits[0, at].softmax(-1), btok)


@torch.no_grad()
def go_on(start):
    return top(qwen(**qtok(start, return_tensors='pt')).logits[0, -1].softmax(-1), qtok)


out = {'models': {BERT: BERT_AT, BASE: BASE_AT}, 'signs': [
    {'starts': starts, 'ends': ends, 'bert': [[fill(s, e) for e in ends] for s in starts], 'qwen': [go_on(s) for s in starts]} for starts, ends in SIGNS]}
json.dump(out, sys.stdout, ensure_ascii=False)
