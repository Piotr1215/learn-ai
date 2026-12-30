"""Lesson 29. Two tasks for the same chat and the same small window. Record the answer for everything the visitor can pack.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/packs.py > data/packs.json

The chat is the one in data/context.json, recorded by tools/context.py. The window holds 140 pieces, question included, so no pack that fits has what both tasks need:
Maya needs the opening day and her message, the candle page needs the full story. The short story has lost the reason.
`answers` is the best guess at every step (greedy). `sampled` counts how many of 60 answers, drawn at temperature 0.7 with seed 1, hold each fact.

What we tried before: "what is still there from the old bakery?" missed the oven too often even with the story in front of the model, and longer
requests, which would have taken more room by themselves, confused it. So the question is short and the window is smaller.
"""
import json
import re
import sys
from itertools import product

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
CHAT = json.load(open('data/context.json'))  # the same chat and the same model as in tools/context.py
MODEL, REV, texts = CHAT['model'], CHAT['revision'], CHAT['texts']
ROOM, ANSWER, MANY = 140, 40, 60
TASKS = {
    'maya': ('Write two sentences to Maya: what does she get, and when can she pick it up?', {'saturday': 'saturday', 'teapot': 'teapot'}),
    'candles': ('Write one sentence for our website: why did we start to sell candles?', {'neighbour': 'neighbou?r'}),
    'oven': ('Where can people warm their hands in our shop on cold days?', {'oven': r'\boven'}),
}
NEEDS = {'maya': {'hours', 'maya'}, 'candles': {'story'}, 'oven': {'story'}}
tok = AutoTokenizer.from_pretrained(MODEL, revision=REV)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=REV, dtype=torch.bfloat16).cuda().eval()
END = tok.convert_tokens_to_ids('<|im_end|>')
count = lambda t: len(tok(t, add_special_tokens=False).input_ids)
size = {k: count(t) for k, t in texts.items()}
packs = [[k for k in p if k] for p in product(['hours', None], ['maya', None], ['story', 'short', None], ['cat', None], ['candles', None])]


@torch.no_grad()
def replies(pack, ask, many=0):
    text = '\n\n'.join([*(texts[k] for k in pack), ask])
    text = tok.apply_chat_template([{'role': 'user', 'content': text}], tokenize=False, add_generation_prompt=True, enable_thinking=False)
    x = tok([text] * max(many, 1), return_tensors='pt', add_special_tokens=False).to(model.device)
    torch.manual_seed(1)
    how = {'do_sample': True, 'temperature': 0.7, 'top_p': 1.0, 'top_k': 0} if many else {'do_sample': False, 'temperature': None, 'top_p': None, 'top_k': None}
    out = model.generate(**x, max_new_tokens=ANSWER, pad_token_id=tok.pad_token_id, **how)[:, x.input_ids.shape[1]:]
    if not many and END not in out[0]:
        print('no room to finish:', '+'.join(pack), file=sys.stderr)
    return [' '.join(tok.decode(row, skip_special_tokens=True).split()) for row in out]


out = {'model': MODEL, 'revision': REV, 'room': ROOM, 'answer': ANSWER, 'texts': texts, 'size': size, 'tasks': {}}
for name, (ask, facts) in TASKS.items():
    fit = [p for p in packs if sum(size[k] for k in p) + count(ask) <= ROOM]
    task = {'ask': ask, 'size': count(ask), 'answers': {}, 'sampled': {}}
    for p in fit:
        key = '+'.join(p)
        task['answers'][key] = replies(p, ask)[0]
        drawn = replies(p, ask, MANY)
        task['sampled'][key] = {f: sum(bool(re.search(r, t, re.I)) for t in drawn) for f, r in facts.items()}
    out['tasks'][name] = task
    good = [k for k in task['answers'] if NEEDS[name] <= set(k.split('+'))]
    has = lambda k: all(re.search(r, task['answers'][k], re.I) for r in facts.values())
    print(f'\n{name}: {len(fit)} packs fit, {len(good)} hold what it needs. Right: {sum(map(has, good))} of {len(good)}, without: {sum(map(has, set(task["answers"]) - set(good)))} of {len(fit) - len(good)}', file=sys.stderr)
    for k in good:
        print('  ', k, task['sampled'][k], '|', task['answers'][k], file=sys.stderr)
    print('   without, most often any fact:', {f: max(v[f] for k, v in task['sampled'].items() if not NEEDS[name] <= set(k.split('+'))) for f in facts}, file=sys.stderr)
    if name == 'maya':
        print('   Saturday without hours, most:', max(v['saturday'] for k, v in task['sampled'].items() if 'hours' not in k), '| teapot without maya, most:', max(v['teapot'] for k, v in task['sampled'].items() if 'maya' not in k), '| first answers: Saturday without hours', [k for k, t in task['answers'].items() if 'saturday' in t.lower() and 'hours' not in k], 'teapot without maya', [k for k, t in task['answers'].items() if 'teapot' in t.lower() and 'maya' not in k], file=sys.stderr)
both = [k for k in out['tasks']['maya']['answers'] if {'hours', 'maya', 'story'} <= set(k.split('+'))]
print('\npacks that serve Maya and the story:', both, file=sys.stderr)
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
