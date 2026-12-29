"""Record the first line completed by Qwen3 Base for each way of labelling three messages.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/labels.py > data/labels.json

The customer messages, the field name, the model and greedy decoding stay fixed. Only the three labels vary.
"""
import json
import sys
from itertools import product
from pathlib import Path

import torch
from huggingface_hub import try_to_load_from_cache
from transformers import AutoModelForCausalLM, AutoTokenizer

BASE = 'Qwen/Qwen3-0.6B-Base'
EXAMPLES = [
    ('Where is my parcel?', ['delivery', 'Dispatch department']),
    ('The code does not work.', ['discount', 'Sales department']),
    ('My mug has a crack.', ['damage', 'Returns department']),
]
TARGET = 'I was charged twice.'


def record():
    revision = Path(try_to_load_from_cache(BASE, 'config.json')).parent.name
    tok = AutoTokenizer.from_pretrained(BASE, revision=revision)
    model = AutoModelForCausalLM.from_pretrained(BASE, revision=revision, dtype=torch.bfloat16).cuda().eval()
    outputs = {}
    for which in product([0, 1], repeat=len(EXAMPLES)):
        prompt = ''.join(f'Customer: {question}\nTopic: {labels[k]}\n\n' for k, (question, labels) in zip(which, EXAMPLES))
        prompt += f'Customer: {TARGET}\nTopic:'
        x = tok(prompt, return_tensors='pt', add_special_tokens=False).to(model.device)
        with torch.no_grad():
            y = model.generate(**x, max_new_tokens=6, do_sample=False, pad_token_id=tok.pad_token_id or tok.eos_token_id)
        text = tok.decode(y[0, x.input_ids.shape[1]:], skip_special_tokens=False)
        line, _ = text.split('\n', 1)  # fail if six tokens no longer give the complete first line
        outputs[''.join(map(str, which))] = line.strip()
    return dict(model=BASE, revision=revision, examples=EXAMPLES, target=TARGET, first=outputs)


if __name__ == '__main__':
    json.dump(record(), sys.stdout, ensure_ascii=False, indent=2)
    print()
