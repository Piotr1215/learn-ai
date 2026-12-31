"""Lesson 30. Ask for the same count as tools/letters.py, first with a request to think carefully, then with the word spelled out.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/spelled.py > data/spelled.json

Best guess at every step (greedy), without thinking first. The ten words and letters come from data/letters.json and all of them are kept.
A trial with a slightly different question had shown that spelling the word out helps.
"""
import json
import sys
from pathlib import Path

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
known = json.loads((Path(__file__).parent.parent / 'data/letters.json').read_text())
MODEL, REVISION = known['model'], known['revision']
tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.float32).eval()


@torch.no_grad()
def ask(question, room=160):
    text = tok.apply_chat_template([{'role': 'user', 'content': question}], tokenize=False, add_generation_prompt=True, enable_thinking=False)
    x = tok(text, return_tensors='pt', add_special_tokens=False)
    out = model.generate(**x, max_new_tokens=room, do_sample=False, temperature=None, top_p=None, top_k=None)[0, x.input_ids.shape[1]:]
    return {'text': tok.decode(out, skip_special_tokens=True).strip(), 'ended': len(out) < room}


rows = []
for w in known['words']:
    count = f'How many times does the letter "{w["letter"]}" appear in the word '
    spelled = '-'.join(w['word'])
    rows.append({'word': w['word'], 'letter': w['letter'], 'spelled': spelled,
                 'pieces': [tok.decode([i]) for i in tok(spelled, add_special_tokens=False).input_ids],
                 'careful': ask(f'Think carefully. {count}"{w["word"]}"?'), 'apart': ask(f'{count}"{spelled}"?')})
    print(w['word'], w['word'].count(w['letter']), rows[-1]['pieces'], '\n  careful:', repr(rows[-1]['careful']), '\n  apart:', repr(rows[-1]['apart']), file=sys.stderr, flush=True)
json.dump({'model': MODEL, 'revision': REVISION, 'words': rows}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
