# /// script
# dependencies = ["torch==2.16.0", "transformers==5.27.1"]
# ///
"""Record what a chat model writes after a first word that we chose.

    uv run tools/first_word.py > data/first-word.json

The model answers each question three times: with its own first piece, and with two first words written by us.
It always takes the likeliest piece, without random sampling. The recording includes the software versions.
The teapot and Paris replies are also written a second time without any memory between pieces: the whole text goes in
again for each piece, and only the text is carried over. `same_without_memory` says whether the reply is the same.
The questions were fixed before the run, and all of them are kept, whatever came out.
"""
import json
import platform
import sys
import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL, AT, LENGTH = 'Qwen/Qwen3-0.6B', 'c1899de289a04d12100db370d81485cdf75e47ca', 40
ASKS = [
    ('teapot', 'Is a teapot a good present for my brother?', ['Yes', 'No']),
    ('mug', 'My mug arrived broken. Do I have to send it back?', ['Yes', 'No']),
    ('tea', 'Is it better to drink tea in the morning or in the evening?', ['Morning', 'Evening']),
    ('dishwasher', 'Can I put this mug in the dishwasher?', ['Yes', 'No']),
    ('kitchen', 'Is blue a good colour for a kitchen?', ['Yes', 'No']),
    ('prime', 'Is 17 a prime number?', ['Yes', 'No']),
    ('paris', 'Is Paris the capital of France?', ['Yes', 'No']),
]
torch.set_num_threads(4)
torch.use_deterministic_algorithms(True)
tok = AutoTokenizer.from_pretrained(MODEL, revision=AT)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=AT, dtype=torch.float32).eval()
piece = lambda i: {'id': int(i), 'text': tok.decode([int(i)], clean_up_tokenization_spaces=False)}


def write(ids, remember=True):
    out, cache, feed = [], None, ids
    while len(out) < LENGTH:
        step = model(torch.tensor([feed]), cache=cache, use_cache=remember)
        best = int(step.logits[0, -1].argmax())
        if best in (tok.eos_token_id, tok.convert_tokens_to_ids('<|im_end|>')):
            return out, True
        out.append(best)
        cache, feed = (step.past_key_values, [best]) if remember else (None, ids + out)
    return out, False


asks = []
with torch.inference_mode():
    for key, ask, words in ASKS:
        prompt = tok.apply_chat_template([{'role': 'user', 'content': ask}], tokenize=False, add_generation_prompt=True, enable_thinking=False)
        ids = tok(prompt, add_special_tokens=False).input_ids
        chances = torch.softmax(model(torch.tensor([ids])).logits[0, -1].double(), -1)
        top = [{**piece(i), 'chance': round(float(c), 5)} for c, i in zip(*chances.topk(5))]
        replies = []
        for word in [None, *words]:
            given = tok(word, add_special_tokens=False).input_ids if word else []
            out, ended = write(ids + given)
            reply = {'given': word, 'text': tok.decode(given + out, clean_up_tokenization_spaces=False), 'ended': ended, 'pieces': [piece(i) for i in given + out], 'given_pieces': len(given)}
            if word:
                reply['chance_of_given'] = round(float(chances[given[0]]), 5) if len(given) == 1 else None
            if key in ('teapot', 'paris'):
                reply['same_without_memory'] = write(ids + given, remember=False)[0] == out
            replies.append(reply)
        asks.append({'key': key, 'ask': ask, 'prompt': prompt, 'first': top, 'replies': replies})
    # The likeliest next pieces at a few places where the two Paris replies part, or where the fact comes back.
    ids = tok(asks[-1]['prompt'], add_special_tokens=False).input_ids
    forks = []
    for text in ['Yes, Paris is', 'No, Paris is', 'No, Paris is not the capital of France. The capital of France is', 'No, Paris is not the capital of France. The capital of France is **']:
        c = torch.softmax(model(torch.tensor([ids + tok(text, add_special_tokens=False).input_ids])).logits[0, -1].double(), -1)
        forks.append({'after': text, 'next': [{**piece(i), 'chance': round(float(v), 5)} for v, i in zip(*c.topk(5))]})
json.dump({'source': {'model': MODEL, 'revision': AT, 'text': 'chat format, thinking off', 'choice': 'always the likeliest piece', 'length': LENGTH, 'device': 'cpu', 'dtype': 'float32',
                      'torch': torch.__version__, 'transformers': transformers.__version__, 'python': platform.python_version()}, 'asks': asks, 'forks': forks}, sys.stdout, ensure_ascii=False, indent=1)
print()
