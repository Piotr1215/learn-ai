"""Record what the chat model answers with every set of papers a visitor can put on the desk in lesson 25.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/desk.py > data/desk.json

The price list is always there. Three more papers can be added, so there are eight desks, each with the two questions together and one at a time.
Greedy, without thinking first.
"""
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
torch.set_num_threads(4)
MODEL, REVISION = 'Qwen/Qwen3-0.6B', 'c1899de289a04d12100db370d81485cdf75e47ca'
PAPERS = {'careful': 'Please be very careful with your answer.', 'prices': 'Prices: a mug costs 7.50 euros, a candle costs 4.20 euros.',
          'old': 'Notice from last summer: open every day, 9 to 20.', 'new': 'Opening hours since October: Wednesday to Saturday, 10 to 18.'}
QUESTIONS = {'both': 'What does a mug cost, and are you open on Sunday?', 'mug': 'What does a mug cost?', 'sunday': 'Are you open on Sunday?'}
tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
net = AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.bfloat16).cuda().eval()
desks = {}
for n in range(8):
    bits = f'{n:03b}'  # careful, old, new
    there = {'careful': bits[0] == '1', 'prices': True, 'old': bits[1] == '1', 'new': bits[2] == '1'}
    desks[bits] = {}
    for key, question in QUESTIONS.items():
        page = '\n'.join([PAPERS[k] for k in PAPERS if there[k]] + ['', question])
        text = tok.apply_chat_template([{'role': 'user', 'content': page}], tokenize=False, add_generation_prompt=True, enable_thinking=False)
        x = tok(text, return_tensors='pt', add_special_tokens=False).to('cuda')
        with torch.no_grad():
            out = net.generate(**x, max_new_tokens=160, do_sample=False, temperature=None, top_p=None, top_k=None, pad_token_id=tok.pad_token_id)[0, x.input_ids.shape[1]:]
        desks[bits][key] = {'text': tok.decode(out, skip_special_tokens=True).strip(), 'ended': out[-1].item() == tok.convert_tokens_to_ids('<|im_end|>')}
        print(bits, key, desks[bits][key]['ended'], repr(desks[bits][key]['text']), file=sys.stderr)
json.dump({'model': MODEL, 'revision': REVISION, 'papers': PAPERS, 'questions': QUESTIONS, 'desks': desks}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
