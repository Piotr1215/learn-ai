"""Record how the base model finishes a scrap of paper for every set of cards a visitor can lay above it in lesson 24.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/cards.py > data/cards.json

Three cards, always about the same three animals. Each can name a home, a colour or a sound, or stay away from the end: 40 pages.
Below them stands one of six scraps. The words were written down before this run, and every answer is kept, also the odd ones.
"fox" and the question about the moon were tried earlier, with other cards and pages. The other five scraps and the second question were not.
Nothing is trained here. Greedy continuation.
"""
import itertools
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
torch.set_num_threads(3)
MODEL, REVISION = 'Qwen/Qwen3-0.6B-Base', 'da87bfb608c14b7cf20ba1ce41287e8de496c0cd'
KINDS = ['home', 'colour', 'sound']
CARDS = [('bee', ['hive', 'yellow', 'buzz']), ('pig', ['sty', 'pink', 'oink']), ('crow', ['nest', 'black', 'caw'])]
SCRAPS = ['fox', 'sheep', 'lion', 'duck', 'owl', 'snake']
QUESTIONS = ['Where does the moon go in the morning?', 'Why do cats purr?']
PAGES = {
    'alone': '{q}',
    'answers': 'Questions from children, answered by a scientist.\n\nQ: Why is the sky blue?\nA: Sunlight is scattered by the air, and blue light is scattered the most.\n\nQ: {q}\nA:',
    'play': 'ACT ONE. A kitchen at dawn.\n\nGRANDFATHER: Put your boots on, we are late.\nMIRA: {q}\nGRANDFATHER:',
    'quiz': 'Questions for the quiz night\n\n1. What is the largest planet?\n2. How many legs does a spider have?\n3. {q}\n4.',
}
tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
net = AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.float32)


def go_on(text, most):
    x = tok(text, return_tensors='pt')
    with torch.no_grad():
        out = net.generate(**x, max_new_tokens=most, do_sample=False, temperature=None, top_p=None, top_k=None, pad_token_id=tok.eos_token_id)[0, x.input_ids.shape[1]:].tolist()
    return {'text': tok.decode(out, skip_special_tokens=True), 'ended': out[-1] == tok.eos_token_id}


out = {'model': MODEL, 'revision': REVISION, 'kinds': KINDS, 'cards': CARDS, 'scraps': SCRAPS, 'answers': {}, 'questions': QUESTIONS, 'pages': PAGES, 'continued': {}}
for n in range(len(CARDS) + 1):
    for pick in itertools.product(range(len(KINDS)), repeat=n):
        key = ''.join(map(str, pick))
        above = ''.join(f'{CARDS[i][0]} -> {CARDS[i][1][k]}\n' for i, k in enumerate(pick))
        out['answers'][key] = [go_on(f'{above}{s} ->', 6)['text'] for s in SCRAPS]
        print(key or '-', [a.split('\n')[0] for a in out['answers'][key]], file=sys.stderr, flush=True)
for name, page in PAGES.items():
    out['continued'][name] = [go_on(page.replace('{q}', q), 40) for q in QUESTIONS]
    print(name, out['continued'][name], file=sys.stderr, flush=True)
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
