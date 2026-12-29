"""Record how a small chat model counts the letters of a word, and what it does easily with the same word.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/letters.py > data/letters.json

Best guess at every step (greedy), without thinking first. The words were chosen before the answers were seen, and all of them are kept.
"""
import json
import re
import sys
from pathlib import Path

import torch
import transformers
from huggingface_hub import try_to_load_from_cache
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
MODEL = 'Qwen/Qwen3-0.6B'
WORDS = (('shop', 'o'), ('coffee', 'f'), ('cheese', 'e'), ('banana', 'a'), ('teapot', 't'), ('strawberry', 'r'), ('newsletter', 'e'), ('grandmother', 'r'), ('butterfly', 't'), ('chocolate', 'c'))
tok = AutoTokenizer.from_pretrained(MODEL)
model = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32).eval()


@torch.no_grad()
def ask(question, room):
    text = tok.apply_chat_template([{'role': 'user', 'content': question}], tokenize=False, add_generation_prompt=True, enable_thinking=False)
    x = tok(text, return_tensors='pt', add_special_tokens=False)
    out = model.generate(**x, max_new_tokens=room, do_sample=False, temperature=None, top_p=None, top_k=None)
    return tok.decode(out[0, x.input_ids.shape[1]:], skip_special_tokens=True).strip()


def cut(word):
    """The pieces of the word as they stand in the question, between two quotation marks."""
    pieces = [tok.decode([i]) for i in tok(f' "{word}"?', add_special_tokens=False).input_ids]
    assert ''.join(pieces) == f' "{word}"?', pieces
    assert (pieces[0], pieces[-1]) == (' "', '"?'), pieces
    return pieces[1:-1]


rows = []
for word, letter in WORDS:
    count = ask(f'How many times does the letter "{letter}" appear in the word "{word}"?', 32)
    rows.append({'word': word, 'letter': letter, 'pieces': cut(word), 'count': count, 'sentence': ask(f'Write one short sentence with the word "{word}".', 32)})
    print(word, word.count(letter), repr(count), '|', repr(rows[-1]['sentence']), file=sys.stderr, flush=True)
json.dump({'model': MODEL, 'revision': Path(try_to_load_from_cache(MODEL, 'config.json')).parent.name, 'words': rows}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
