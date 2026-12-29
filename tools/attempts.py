"""Record attempts at two bills for lesson 27, giving the total at once and with written steps. A program marks them.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/attempts.py > data/attempts.json

Eight attempts at a time, temperature 1, seed 1, whatever comes. For a total at once we begin the sentence and take the first number the model
writes. Then one wrong attempt is cut inside its wrong step, the sum is mended by hand and the model goes on with its best guess at every step.
"""
import json
import re
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
torch.set_num_threads(4)
MODEL, REVISION = 'Qwen/Qwen3-0.6B', 'c1899de289a04d12100db370d81485cdf75e47ca'
BILLS = {
    'mugs': ('A mug costs 7.50 euros and a candle costs 4.20 euros. A customer buys three mugs and two candles, gets 10% off, and then pays 3.90 euros for shipping. How many euros does the customer pay in total?', (3 * 750 + 2 * 420) * 9 // 10 + 390),
    'plates': ('A plate costs 12.00 euros and a bowl costs 6.50 euros. A customer buys two plates and four bowls, gets 10% off, and then pays 4.50 euros for shipping. How many euros does the customer pay in total?', (2 * 1200 + 4 * 650) * 9 // 10 + 450),
}
BEGIN = 'In total, the customer pays €'
WRONG, MENDED = '24.00 + 26.00 = 40.00', '24.00 + 26.00 = 50.00'
tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
net = AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.bfloat16).cuda().eval()
wrap = lambda q: tok.apply_chat_template([{'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True, enable_thinking=False)


def write(text, room, tries):
    x = tok([text] * tries, return_tensors='pt', add_special_tokens=False).to('cuda')
    how = {'do_sample': True, 'temperature': 1.0, 'top_p': 1.0, 'top_k': 0} if tries > 1 else {'do_sample': False, 'temperature': None, 'top_p': None, 'top_k': None}
    torch.manual_seed(1)
    with torch.no_grad():
        rows = net.generate(**x, max_new_tokens=room, pad_token_id=tok.pad_token_id, **how)[:, x.input_ids.shape[1]:]
    return [tok.decode(r, skip_special_tokens=True).strip() for r in rows]


def total(text):
    found = re.findall(r'\d+(?:\.\d+)?', text.replace(',', ''))
    return f'{float(found[-1]):.2f}' if found else None


out = {'model': MODEL, 'revision': REVISION, 'bills': {}}
for key, (question, cents) in BILLS.items():
    till = f'{cents / 100:.2f}'
    out['bills'][key] = {'question': question, 'till': till}
    once = [re.match(r'\D{0,3}(\d+(?:\.\d+)?)', t) for t in write(wrap(question) + BEGIN, 8, 8)]
    steps = write(wrap(question + ' Write down the steps first.'), 420, 8)
    for way, rows in (('once', [{'total': f'{float(m[1]):.2f}' if m else None} for m in once]), ('steps', [{'text': t, 'total': total(t)} for t in steps])):
        out['bills'][key][way] = rows
        print(key, till, way, [r['total'] for r in rows], file=sys.stderr)
question, _ = BILLS['plates']
pick = next(i for i, r in enumerate(out['bills']['plates']['steps']) if WRONG in r['text'] and '10\\% \\times 40.00' in r['text'])
before = out['bills']['plates']['steps'][pick]['text'].split(WRONG)[0] + MENDED
after = write(wrap(question + ' Write down the steps first.') + before, 300, 1)[0]
out['mended'] = {'attempt': pick, 'wrong': WRONG, 'right': MENDED, 'after': after, 'total': total(after)}
print(json.dumps(out['mended'], ensure_ascii=False, indent=1), file=sys.stderr)
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
