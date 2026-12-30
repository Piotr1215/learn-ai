"""Stop Qwen3 0.6B after an earlier layer, for every piece of a reply, and compare the reply with the full model's.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/stop_early.py > data/stop-early.json

The last step of the model is made for the finished list. Here it reads the list after 24 to 27 layers, as in tools/second.py exits.
Every piece is the likeliest one. The notes are the eight of data/second.json. We record what is written, not how long it takes.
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
NOTES = ['Your order is', 'Your order is ready. The shop is', 'Thank you for your', 'The parcel will arrive on',
         'Please bring your receipt to the', 'The mug is broken. I would like a', 'Maya ordered a mug. Jon ordered a lamp. The parcel for Maya contains a', 'We are closed on Sunday and open on']
STOPS, LENGTH = (24, 25, 26, 27, 28), 12
tok = AutoTokenizer.from_pretrained(MODEL, revision=AT)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=AT, dtype=torch.float32, attn_implementation='eager').eval()
LAST = model.config.num_hidden_layers


@torch.no_grad()
def reply(note, stop):
    start = tok(note, add_special_tokens=False).input_ids
    ids = list(start)
    for _ in range(LENGTH):
        state = model(torch.tensor([ids]), output_hidden_states=True, logits_to_keep=1).hidden_states[stop][0, -1]
        ids.append(int(model.lm_head(state if stop == LAST else model.model.norm(state)).argmax()))
    return {'first': tok.decode([ids[len(start)]], clean_up_tokenization_spaces=False), 'text': tok.decode(ids[len(start):], clean_up_tokenization_spaces=False)}


json.dump({'source': {'model': MODEL, 'revision': AT, 'text': 'raw, no chat format'}, 'length': LENGTH,
           'notes': [{'text': n, 'stops': {str(k): reply(n, k) for k in STOPS}} for n in NOTES]}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
