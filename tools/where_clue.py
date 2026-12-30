"""Ask the very same causal model for the word BELOW each sign.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/where_clue.py > data/clues.json

Use every sign in which-side.json. The two examples show the layout. Choose
the most likely next piece as in which_side.py, even when it is punctuation.
"""
import json
from pathlib import Path
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

torch.set_num_threads(3)
transformers.logging.set_verbosity_error()
transformers.logging.disable_progress_bar()
recording = json.loads((Path(__file__).parent.parent / 'data/which-side.json').read_text())
model = 'Qwen/Qwen3-0.6B-Base'
revision = recording['models'][model]
tok = AutoTokenizer.from_pretrained(model, revision=revision)
net = AutoModelForCausalLM.from_pretrained(model, revision=revision, dtype=torch.float32).eval()
prefix = ('Fill the gap with a single word.\n'
          'Birds can ___ in the sky.\nWord: fly\n'
          'I ___ a glass of water.\nWord: drink\n')
pattern = '{start} ___ {end}\nWord:'


@torch.no_grad()
def word(start, end):
    text = prefix + pattern.format(start=start, end=end)
    logits = net(**tok(text, return_tensors='pt')).logits[0, -1]
    return tok.decode([int(logits.argmax())])


out = {'model': model, 'revision': revision, 'prefix': prefix, 'pattern': pattern,
       'signs': [[[word(a, b) for b in sign['ends']] for a in sign['starts']]
                 for sign in recording['signs']]}
json.dump(out, sys.stdout, ensure_ascii=False)
