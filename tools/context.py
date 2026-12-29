"""Record what a small chat model answers when only part of a chat fits in front of it (lesson 29).

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/context.py > data/context.json

The window is ours and very small. It is filled from the newest message backwards, and the first message that has no room ends it.
The opening day always stays in the chat. Every way of taking other messages out or shortening the story is recorded, with the best guess at every step (greedy).
`sampled` checks that the answers aren't luck: 60 answers for each window that holds the message about Maya, drawn at temperature 0.7 with seed 1,
and how many of them name Saturday and the teapot.

What we tried before: with opening hours on four days, the model often left out a day, even in a very short chat. With one day and the hours,
it sometimes named the hours only. So the message has one fact here.
"""
import json
import sys
from itertools import product

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
MODEL = 'Qwen/Qwen3-0.6B'
REV = 'c1899de289a04d12100db370d81485cdf75e47ca'
CHAT = {
    'hours': 'This week our shop is closed from Monday to Friday. It opens on Saturday.',
    'maya': 'Maya’s mug arrived broken. She gets a blue teapot instead.',
    'story': 'Here is the story for our website. The shop began with a single shelf of mugs in a former bakery. The oven is still there, and on cold days people warm their hands at it. Later we added candles, because a neighbour made them and had no place to sell them. In the first winter a storm broke the window, and the whole street helped us to carry the mugs to a dry place. Not one of them broke. Since then every mug has a small wave on its handle.',
    'cat': 'Sorry, my cat has just walked over the keyboard.',
    'candles': 'The new candles sell very well.',
}
SHORT = 'Our website story: a former bakery, a storm, and mugs that did not break.'
ASK = 'Write two sentences to Maya: what does she get, and when can she pick it up?'
ROOM, ANSWER = 156, 40  # pieces for the chat and the question, and pieces kept free for the answer
tok = AutoTokenizer.from_pretrained(MODEL, revision=REV)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=REV, dtype=torch.bfloat16).cuda().eval()
END = tok.convert_tokens_to_ids('<|im_end|>')
texts = {**CHAT, 'short': SHORT}
size = {k: len(tok(t, add_special_tokens=False).input_ids) for k, t in {**texts, 'ask': ASK}.items()}


def window(chat):
    kept, used = [], size['ask']
    for key in reversed(chat):
        if used + size[key] > ROOM:
            break
        kept.insert(0, key)
        used += size[key]
    return kept


def answer(kept):
    text = '\n\n'.join([*(texts[k] for k in kept), ASK])
    text = tok.apply_chat_template([{'role': 'user', 'content': text}], tokenize=False, add_generation_prompt=True, enable_thinking=False)
    x = tok(text, return_tensors='pt', add_special_tokens=False).to(model.device)
    with torch.no_grad():
        out = model.generate(**x, max_new_tokens=ANSWER, do_sample=False, temperature=None, top_p=None, top_k=None, pad_token_id=tok.pad_token_id)
    new = out[0, x.input_ids.shape[1]:].tolist()
    assert new[-1] == END, (kept, 'the answer needs more room')
    return ' '.join(tok.decode(new[:-1]).split())


def sampled(kept, many=60):
    text = '\n\n'.join([*(texts[k] for k in kept), ASK])
    text = tok.apply_chat_template([{'role': 'user', 'content': text}], tokenize=False, add_generation_prompt=True, enable_thinking=False)
    x = tok([text] * many, return_tensors='pt', add_special_tokens=False).to(model.device)
    torch.manual_seed(1)
    with torch.no_grad():
        out = model.generate(**x, max_new_tokens=ANSWER, do_sample=True, temperature=0.7, top_p=1.0, top_k=0, pad_token_id=tok.pad_token_id)
    drawn = [tok.decode(row, skip_special_tokens=True) for row in out[:, x.input_ids.shape[1]:]]
    return {'saturday': sum('Saturday' in t for t in drawn), 'teapot': sum('teapot' in t.lower() for t in drawn), 'of': many}


answers = {}
for maya, story, cat, candles in product(['maya', None], ['story', 'short', None], ['cat', None], ['candles', None]):
    kept = window(['hours', *(k for k in (maya, story, cat, candles) if k)])
    answers['+'.join(kept)] = answer(kept)
out = {'model': MODEL, 'revision': REV, 'room': ROOM, 'answer': ANSWER, 'ask': ASK, 'texts': texts, 'size': size, 'answers': answers, 'sampled': {k: sampled(k.split('+')) for k in answers if 'maya' in k}}
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
print()
