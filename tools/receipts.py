"""Record the same order with different amounts of room for visible arithmetic.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/receipts.py > data/receipts.json

We provide a form. Each field takes one amount from the model. The number
actually entered stays in the text, including any edit by the visitor. The
final field takes a whole line, since it can include a sum before the result.
"""
import json
import re

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
MODEL = 'Qwen/Qwen3-0.6B'
REV = 'c1899de289a04d12100db370d81485cdf75e47ca'
ASK = 'A mug costs 7.50 euros and a candle costs 4.20 euros. A customer buys three mugs and two candles, gets 10% off, and then pays 3.90 euros for shipping. How many euros does the customer pay in total?'
SLOTS = [
    'Three mugs: 3 × €7.50 = €',
    'Two candles: 2 × €4.20 = €',
    'Together: €{mugs} + €{candles} = €',
    '10% of €{subtotal} = €',
    'After the discount: €{subtotal} − €{discount} = €',
]
FIELDS = ['mugs', 'candles', 'subtotal', 'discount', 'net']
TOTAL = 'Total to pay, with shipping: €'
tok = AutoTokenizer.from_pretrained(MODEL, revision=REV)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=REV, dtype=torch.bfloat16).cuda().eval()
start = tok.apply_chat_template([{'role': 'user', 'content': ASK}], tokenize=False, add_generation_prompt=True, enable_thinking=False)


@torch.no_grad()
def write(text, length):
    x = tok(text, return_tensors='pt', add_special_tokens=False).to(model.device)
    output = model.generate(**x, max_new_tokens=length, do_sample=False, temperature=None,
                            top_p=None, top_k=None, pad_token_id=tok.pad_token_id)
    ids = output[0, x.input_ids.shape[1]:]
    return tok.decode(ids, skip_special_tokens=True), len(ids) < length


def total(text):
    raw, ended = write(text + TOTAL, 64)
    assert ended or '\n' in raw, 'Incomplete total'
    line = raw.split('\n')[0].strip()
    return {'line': line, 'answer': re.findall(r'\d+\.\d{2}', line)[-1]}


def receipt(edit=None):
    text, amounts, working, totals = start, {}, [], []
    for field, formula in zip(FIELDS, SLOTS):
        if edit is None:
            totals.append(total(text))
        label = formula.format(**amounts)
        changed = field == 'discount' and edit is not None
        raw = edit if changed else write(text + label, 12)[0]
        first = re.match(r'\s*(\d+(?:\.\d{1,2})?)(?![\d.])', raw)
        assert first, (label, raw)
        amount = f'{float(first.group(1)):.2f}'
        amounts[field] = amount
        working.append({'label': label, 'value': amount, 'edited': changed})
        text += f'{label}{amount}\n'
    totals.append(total(text))
    return {'working': working, 'totals': totals}


if __name__ == '__main__':
    print(json.dumps({'model': MODEL, 'revision': REV, 'question': ASK, 'prompt': TOTAL,
                      'original': receipt(), 'changes': [receipt(x) for x in ('2.09', '4.09', '30.90')]},
                     ensure_ascii=False, indent=2))
