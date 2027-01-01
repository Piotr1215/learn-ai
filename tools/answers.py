"""Record how the same questions are answered before and after the chat training, and how BERT fills a gap.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/answers.py > data/answers.json

Best guess at every step (greedy), unless a seed is named. The task with the mugs uses a batch of eight with seed 1.
The short first samples are unfinished prefixes. See receipts.py for complete final lines.
"""
import json
import re
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoModelForMaskedLM, AutoTokenizer

transformers.logging.set_verbosity_error()
BASE, CHAT, BERT = 'Qwen/Qwen3-0.6B-Base', 'Qwen/Qwen3-0.6B', 'google-bert/bert-base-uncased'
REVISIONS = {BASE: 'da87bfb608c14b7cf20ba1ce41287e8de496c0cd', CHAT: 'c1899de289a04d12100db370d81485cdf75e47ca', BERT: '86b5e0934494bd15c9632b12f734a8a67f723594'}
QUESTIONS = ['My order arrived broken. What should I do?', 'What time does the shop open?', 'Can I return a mug I bought last week?', 'Who are you?']
HOURS = 'Opening hours: Wednesday to Saturday, 10 to 18.\n\nWhat time does the shop open?'
FEW = 'Customer: Where is my parcel?\nTopic: delivery\n\nCustomer: The code does not work.\nTopic: discount\n\nCustomer: My mug has a crack.\nTopic: damage\n\nCustomer: I was charged twice.\nTopic:'
ONE = 'Customer: I was charged twice.\nTopic:'
SUM = 'A mug costs 7.50 euros and a candle costs 4.20 euros. A customer buys three mugs and two candles, gets 10% off, and then pays 3.90 euros for shipping. How many euros does the customer pay in total?'  # 31.71
GAPS = ['The shop is [MASK] for the holidays.', 'The shop is [MASK] to the public.', 'The shop is [MASK].']


def write(model, tok, text, room, tries=None, warm=1.0):
    x = tok([text] * (tries or 1), return_tensors='pt', add_special_tokens=False).to(model.device)
    if tries:
        torch.manual_seed(1)
    how = {'do_sample': True, 'temperature': warm, 'top_p': 1.0, 'top_k': 0} if tries else {'do_sample': False}
    with torch.no_grad():
        out = model.generate(**x, max_new_tokens=room, pad_token_id=tok.pad_token_id or tok.eos_token_id, **how)
    texts = []
    for row in out[:, x.input_ids.shape[1]:]:
        text = tok.decode(row, skip_special_tokens=False)
        end = re.search(r'<\|im_end\|>|<\|endoftext\|>', text)
        texts.append({'text': text[:end.start()] if end else text, 'ended': bool(end)})
    return texts if tries else texts[0]


out = {'models': REVISIONS}
for key, name in (('base', BASE), ('chat', CHAT)):
    tok = AutoTokenizer.from_pretrained(name, revision=REVISIONS[name])
    model = AutoModelForCausalLM.from_pretrained(name, revision=REVISIONS[name], dtype=torch.bfloat16).cuda().eval()
    wrap = (lambda q: tok.apply_chat_template([{'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True, enable_thinking=False)) if key == 'chat' else (lambda q: q)
    out[key] = {'questions': {q: write(model, tok, wrap(q), 110) for q in QUESTIONS}, 'hours': write(model, tok, wrap(HOURS), 60)}
    if key == 'base':
        out[key]['few'], out[key]['one'] = write(model, tok, FEW, 6), write(model, tok, ONE, 14)
    else:
        out[key]['wrapped'] = wrap(QUESTIONS[0])
        out[key]['at_once'] = write(model, tok, wrap(SUM) + 'In total, the customer pays €', 8, tries=8)
        out[key]['in_steps'] = write(model, tok, wrap(SUM + ' Write down the steps first.'), 420, tries=8)
    del model
    torch.cuda.empty_cache()
tok = AutoTokenizer.from_pretrained(BERT, revision=REVISIONS[BERT])
model = AutoModelForMaskedLM.from_pretrained(BERT, revision=REVISIONS[BERT]).eval()
out['bert'] = {}
for gap in GAPS:
    x = tok(gap, return_tensors='pt')
    with torch.no_grad():
        top = model(**x).logits[0, (x.input_ids[0] == tok.mask_token_id).nonzero()[0, 0]].softmax(-1).topk(4)
    out['bert'][gap] = [{'word': tok.decode([i]), 'share': round(p, 4)} for p, i in zip(top.values.tolist(), top.indices.tolist())]
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
