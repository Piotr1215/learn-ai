"""Write the small library that the course trains on: short invented notes from a small shop.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/library.py > library.txt

Every note is written by a language model (Qwen3 0.6B), so no real customer appears in it. One note per line.
"""
import random
import re
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

# This model choice governs future generated notes only. The checked-in library is a separate recording.
MODEL = 'Qwen/Qwen3-0.6B'
REVISION = 'c1899de289a04d12100db370d81485cdf75e47ca'
BATCH, ROUNDS, LENGTH = 128, 26, 200
THINGS = 'mug, teapot, lamp, scarf, candle, notebook, backpack, umbrella, blanket, clock, vase, chair, poster, basket, pair of gloves, set of plates, plant pot, puzzle, cushion, water bottle'.split(', ')
TOPICS = ['the order is ready to be picked up', 'the parcel is late', 'the thing arrived broken', 'the customer wants to return it', 'the shop is closed for a holiday', 'the shop opens later than usual', 'the discount code does not work',
          'the customer was charged twice', 'it is sold out and comes back next week', 'a gift needs wrapping', 'the wrong colour was sent', 'the customer says thank you', 'the address was wrong', 'the invoice is missing', 'the size does not fit']
FORMS = ['four short messages from the shop to different customers', 'four short messages from different customers to the shop', 'two short conversations between a customer and the shop, one line each', 'three short notes that the shop owner leaves for a colleague']
NAMES = 'Maya, Leo, Anna, Omar, Nina, Paul, Sofia, Jonas, Emma, Tom, Lina, Marco, Ella, Ben, Clara, Noah'.split(', ')

transformers.logging.set_verbosity_error()
random.seed(7)
torch.manual_seed(7)
tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION, padding_side='left')
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.bfloat16).cuda().eval()
seen = set()
for n in range(ROUNDS):
    asks = [f'Write {random.choice(FORMS)}. It is about a {random.choice(THINGS)}, and {random.choice(TOPICS)}. Use simple everyday English and the names {" and ".join(random.sample(NAMES, 2))}. '
            'Put each message on its own line. No numbering, no headings, no emojis, no placeholders.' for _ in range(BATCH)]
    chats = [tok.apply_chat_template([{'role': 'user', 'content': a}], tokenize=False, add_generation_prompt=True, enable_thinking=False) for a in asks]
    x = tok(chats, return_tensors='pt', padding=True, add_special_tokens=False).to('cuda')
    with torch.no_grad():
        out = model.generate(**x, max_new_tokens=LENGTH, do_sample=True, temperature=0.9, top_p=0.95, top_k=0, pad_token_id=tok.pad_token_id)
    for text in tok.batch_decode(out[:, x.input_ids.shape[1]:], skip_special_tokens=False):
        whole = '<|im_end|>' in text
        lines = text.split('<|im_end|>')[0].replace('’', "'").replace('“', '"').replace('”', '"').split('\n')
        for line in lines if whole else lines[:-1]:  # an answer that ran out of room ends in half a line
            line = re.sub(r'\s+', ' ', re.sub(r'^[\s\-*\d.)]+|[*_#]', '', line)).strip()
            if 20 <= len(line) <= 400 and line.isascii() and not re.search(r'[\[\]{}<>@/\\]|\d{5}', line) and line not in seen:
                seen.add(line)
                print(line)
    print(f'{n + 1}/{ROUNDS}: {len(seen)} notes, {sum(map(len, seen)):,} characters', file=sys.stderr, flush=True)
