# /// script
# dependencies = ["torch==2.16.0", "transformers==5.27.1"]
# ///
"""Measure the context window in lesson 29.

    uv run tools/window.py > data/window.json

Replay the fixed chat and every continuous slice of its history. The
budget includes the user question, Qwen's chat template, separators and
a reserve for the answer. Count the whole formatted input each time.
For each reply store only tokens actually produced, including the end
marker if present. The small windows are limits we impose in the app.
"""
import json
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
with open('data/packs.json') as source:
    chat = json.load(source)
model, rev = chat['model'], chat['revision']
tok = AutoTokenizer.from_pretrained(model, revision=rev)
net = AutoModelForCausalLM.from_pretrained(model, revision=rev, dtype=torch.bfloat16).cuda().eval()
end = tok.convert_tokens_to_ids('<|im_end|>')
messages = ['hours', 'maya', 'story', 'cat', 'candles']
texts = chat['texts']


@torch.inference_mode()
def measure(keys, ask):
    prompt = '\n\n'.join([*(texts[k] for k in keys), ask])
    formatted = tok.apply_chat_template([{'role': 'user', 'content': prompt}], tokenize=False,
                                        add_generation_prompt=True, enable_thinking=False)
    tokens = tok(formatted, return_tensors='pt', add_special_tokens=False).to(net.device)
    size = tokens.input_ids.shape[1]
    result = net.generate(**tokens, max_new_tokens=chat['answer'], pad_token_id=tok.pad_token_id,
                          do_sample=False, temperature=None, top_p=None, top_k=None)
    generated = result[0, size:].tolist()
    return dict(input=size, output=len(generated), stopped=generated[-1] == end,
                reply=' '.join(tok.decode(generated, skip_special_tokens=True).split()))


out = {k: chat[k] for k in ('model', 'revision', 'answer', 'texts', 'size')}
out['messages'] = messages
out['tasks'] = {}
for name, task in chat['tasks'].items():
    rows = {}
    for to in range(len(messages) + 1):
        for start in range(to + 1):
            keys = messages[start:to]
            for summary in [False, True] if 'story' in keys else [False]:
                selected = ['short' if k == 'story' and summary else k for k in keys]
                key = '+'.join(selected)
                if key not in rows:
                    rows[key] = measure(selected, task['ask'])
    out['tasks'][name] = dict(ask=task['ask'], rows=rows)
    print(name, len(rows), 'runs', file=sys.stderr)
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
