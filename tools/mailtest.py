"""Same Qwen Base example sheet as tools/labels.py. Test different unseen messages, with no training (lesson 23).

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/mailtest.py > data/mailtest.json

`tests` has every way of labelling the three examples. `repairs` keeps the three department labels, adds one more example
and asks about each message in `inbox`. The repairs and the inbox were fixed before their first run, and every result is kept.
"""
import itertools
import json
import sys
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from pathlib import Path

torch.set_num_threads(4)
inputs = json.loads((Path.cwd() / 'data' / 'labels.json').read_text())
model, revision = inputs['model'], inputs['revision']
machine = AutoModelForCausalLM.from_pretrained(model, revision=revision, dtype=torch.float32).eval()
tok = AutoTokenizer.from_pretrained(model, revision=revision)
targets = [
    "My new teapot arrived in pieces.",
    "Where is my delivery?",
    "Can I get a discount on the large mug?",
    "I paid for the order twice.",
    "My cup has a broken handle.",
    "I want a refund.",
]
INBOX = [
    ["I paid for the order twice.", "Billing department"],
    ["Two payments for one teapot left my account.", "Billing department"],
    ["You took the money two times.", "Billing department"],
    ["My card shows the same amount twice.", "Billing department"],
    ["My new teapot arrived in pieces.", "Returns department"],
    ["My cup has a broken handle.", "Returns department"],
    ["Where is my delivery?", "Dispatch department"],
    ["Can I get a discount on the large mug?", "Sales department"],
]
REPAIRS = {
    "none": None,
    "charged": ["I was charged twice.", "Billing department"],
    "paid": ["I paid for the order twice.", "Billing department"],
    "late": ["My parcel is late.", "Dispatch department"],
}


def ask(pairs, target):
    prompt = ''.join(f'Customer: {question}\nTopic: {label}\n\n' for question, label in pairs) + f'Customer: {target}\nTopic:'
    x = tok(prompt, return_tensors='pt', add_special_tokens=False)
    with torch.no_grad():
        y = machine.generate(**x, max_new_tokens=8, do_sample=False, pad_token_id=tok.pad_token_id or tok.eos_token_id)
    text = tok.decode(y[0, x.input_ids.shape[1]:], skip_special_tokens=False)
    line = text.split('\n')[0]
    if '\n' not in text:
        print('unfinished', target, repr(line), file=sys.stderr)
    return line.strip()


outputs = []
for target in targets:
    replies = {}
    for which in itertools.product([0, 1], repeat=3):
        replies[''.join(map(str, which))] = ask([(question, labels[k]) for k, (question, labels) in zip(which, inputs['examples'])], target)
    outputs.append(dict(message=target, replies=replies))
departments = [(question, labels[1]) for question, labels in inputs['examples']]
repairs = {name: dict(example=extra, replies=[ask(departments + ([extra] if extra else []), message) for message, _ in INBOX]) for name, extra in REPAIRS.items()}
print(json.dumps(dict(model=model, revision=revision, tests=outputs, inbox=INBOX, repairs=repairs), ensure_ascii=False))
