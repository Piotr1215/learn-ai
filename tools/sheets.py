"""Record what a small chat model answers when different things stand in front of the same question.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/sheets.py > data/sheets.json

Best guess at every step (greedy), without thinking first, like the answers in answers.json.
"""
import json
import sys
from pathlib import Path

import torch
import transformers
from huggingface_hub import try_to_load_from_cache
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
MODEL = 'Qwen/Qwen3-0.6B'
QUESTION = 'What time does the shop open?'
SHEETS = {
    'careful': 'Please be very careful with your answer.',
    'prices': 'Prices: a mug costs 7.50 euros, a candle costs 4.20 euros.',
    'hours': 'Opening hours: Wednesday to Saturday, 10 to 18.',
}
tok = AutoTokenizer.from_pretrained(MODEL)
model = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.bfloat16).cuda().eval()
rows = {}
for key, sheet in SHEETS.items():
    text = tok.apply_chat_template([{'role': 'user', 'content': f'{sheet}\n\n{QUESTION}'}], tokenize=False, add_generation_prompt=True, enable_thinking=False)
    x = tok(text, return_tensors='pt', add_special_tokens=False).to(model.device)
    with torch.no_grad():
        out = model.generate(**x, max_new_tokens=90, do_sample=False, temperature=None, top_p=None, top_k=None, pad_token_id=tok.pad_token_id)
    new = out[0, x.input_ids.shape[1]:]
    rows[key] = {'sheet': sheet, 'text': tok.decode(new, skip_special_tokens=True).strip(), 'ended': new[-1].item() == tok.convert_tokens_to_ids('<|im_end|>')}
    print(key, rows[key], file=sys.stderr)
json.dump({'model': MODEL, 'revision': Path(try_to_load_from_cache(MODEL, 'config.json')).parent.name, 'question': QUESTION, 'sheets': rows}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
