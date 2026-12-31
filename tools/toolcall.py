"""Lesson 31. Let a small chat model ask for a letter counter, run the counter here and give the result back.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/toolcall.py > data/toolcall.json

The questions are the ones from data/letters.json, so the only difference is that the model is told about the counter.
`request` is the text the model writes. This script does the counting. `reply` is what the model writes once the result is in its context.
`wrong` gives the same request a false result. `other` holds two questions that the counter can't help with.
Best guess at every step (greedy), without thinking first.
"""
import json
import re
import sys
from pathlib import Path

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
known = json.loads((Path(__file__).parent.parent / 'data/letters.json').read_text())
MODEL, REVISION, FALSE = known['model'], known['revision'], 7
TOOL = {'type': 'function', 'function': {'name': 'count_letter', 'description': 'Count how many times a letter appears in a word.', 'parameters': {
    'type': 'object', 'properties': {'word': {'type': 'string'}, 'letter': {'type': 'string'}}, 'required': ['word', 'letter']}}}
tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.float32).eval()


@torch.no_grad()
def write(messages, room=80):
    text = tok.apply_chat_template(messages, tools=[TOOL], tokenize=False, add_generation_prompt=True, enable_thinking=False)
    x = tok(text, return_tensors='pt', add_special_tokens=False)
    out = model.generate(**x, max_new_tokens=room, do_sample=False, temperature=None, top_p=None, top_k=None)[0, x.input_ids.shape[1]:]
    assert len(out) < room, 'the reply was cut off'
    return tok.decode(out, skip_special_tokens=True).strip()


def answered(question, call, result):
    return write([{'role': 'user', 'content': question}, {'role': 'assistant', 'content': '', 'tool_calls': [{'type': 'function', 'function': call}]}, {'role': 'tool', 'content': str(result)}])


rows = []
for w in known['words']:
    question = f'How many times does the letter "{w["letter"]}" appear in the word "{w["word"]}"?'
    request = write([{'role': 'user', 'content': question}])
    found = re.fullmatch(r'<tool_call>\s*(\{.*\})\s*</tool_call>', request, re.S)
    call = json.loads(found[1]) if found else None
    result = call['arguments']['word'].count(call['arguments']['letter']) if call else None
    rows.append({'word': w['word'], 'letter': w['letter'], 'question': question, 'request': request, 'result': result,
                 'reply': answered(question, call, result) if call else None, 'wrong': answered(question, call, FALSE) if call else None})
    print(json.dumps(rows[-1], ensure_ascii=False), file=sys.stderr, flush=True)
other = [{'question': q, 'reply': write([{'role': 'user', 'content': q}])} for q in ('Write one short sentence with the word "strawberry".', 'What time is it now?')]
json.dump({'model': MODEL, 'revision': REVISION, 'tool': TOOL, 'false': FALSE, 'words': rows, 'other': other}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
