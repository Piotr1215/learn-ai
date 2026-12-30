"""Does moving one order change what the model finds even when everything fits?
   uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/positions.py > data/positions.json
"""
import json
import random
import re

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
MODEL = 'Qwen/Qwen3-0.6B'
REV = 'c1899de289a04d12100db370d81485cdf75e47ca'
tok = AutoTokenizer.from_pretrained(MODEL, revision=REV)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=REV, dtype=torch.bfloat16).cuda().eval()

@torch.no_grad()
def find(rows, order):
    prompt = 'Here is the list of orders in the gift shop.\n' + '\n'.join(rows) + f'\nWhich shelf holds order {order}? Reply with just the shelf number.'
    inp = tok.apply_chat_template([{'role': 'user', 'content': prompt}], tokenize=False, add_generation_prompt=True, enable_thinking=False) + f'Order {order} is on shelf '
    x = tok(inp, return_tensors='pt', add_special_tokens=False).to(model.device)
    out = model.generate(**x, do_sample=False, max_new_tokens=12, temperature=None, top_p=None, top_k=None, pad_token_id=tok.pad_token_id)
    ids = out[0, x.input_ids.shape[1]:]
    return len(x.input_ids[0]), tok.decode(ids, skip_special_tokens=True).strip()

def run(seed, n):
    rng = random.Random(seed)
    ids, bins = rng.sample(range(1000, 10000), 501), rng.sample(range(100, 1000), 501)
    lines = [f'Order {i}, shelf {b}' for i,b in zip(ids, bins)]
    records = []
    for at in range(0, n, 50):
        rows = lines[1:n]
        rows.insert(at, lines[0])
        pieces, answer = find(rows, ids[0])
        records.append({'at': at, 'pieces': pieces, 'answer': answer})
    # Compare against a program that looks up this exact order first.
    # Keep the same question and the same line of text in both requests.
    pieces, answer = find([lines[0]], ids[0])
    match = {'pieces': pieces, 'answer': answer, 'number': int(re.match(r'^(\d+)', answer).group(1))}
    return {'order': ids[0], 'shelf': bins[0], 'records': records, 'match': match}

# Move one line. The rest of the list stays in the same order. Score the
# first number the model supplies in the shelf field, never an unfinished word.
trials = [run(seed, 501) for seed in range(12)]
for trial in trials:
    for row in trial['records']:
        row['number'] = int(re.match(r'^(\d+)[.\s]', row['answer']).group(1))
        assert row['pieces'] < model.config.max_position_embeddings
print(json.dumps({'model': MODEL, 'revision': REV, 'orders': 501, 'trials': trials}, ensure_ascii=False, indent=1))
