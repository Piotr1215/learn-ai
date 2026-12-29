"""Record the frozen part of Qwen for the priority inbox in lesson 28.

    uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/inbox.py > data/inbox.json

To apply a downloaded adapter to new text on a machine that can run Qwen:

    uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/inbox.py my-shop.json "Will you have mugs next week?"

The browser updates only the Yes and No rows of the output projection.
No training labels are recorded. The visitor supplies them in the lesson.
"""
import base64
import json
import struct
import sys
from pathlib import Path

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL = 'Qwen/Qwen3-0.6B'
REV = 'c1899de289a04d12100db370d81485cdf75e47ca'
ASK = 'A customer of a gift shop writes: "{}"\nShould this message go to the front of the queue? Answer yes or no.'
# Invented messages. Each occurs in only one of the workshop inboxes.
MAIL = [
    'My party is tonight and the cups are not here yet.',
    'You charged me twice for one mug.',
    'This is the third time I write. Does anybody read this?',
    'Do you also sell teapots in green?',
    'The courier is at my door and wants a code. What is it?',
    'I would like my money back for the broken vase.',
    'I am really disappointed with the way you packed this.',
    'What are your opening hours in January?',
    'I leave for the airport in two hours. Can I still collect my order?',
    'The discount was not taken off my bill.',
    'Terrible service. I will never order here again.',
    'Thank you, the mug is lovely.',
    'Please stop my order, it goes out this afternoon.',
    'Why did shipping cost 12 euros instead of 4?',
    'Your answer yesterday was rude and did not help.',
    'Can you tell me how to clean the candle holder?',
    'The wedding is tomorrow and one plate is missing.',
    'My refund has not reached my bank account.',
    'I have waited for weeks and nobody cares.',
    'Is the blue cup safe for the dishwasher?',
    'I typed the wrong address and the parcel leaves today.',
    'I paid, but the shop says the invoice is open.',
    'What a mess. Half of my order is wrong again.',
    'Do you have a newsletter?',
    'My guests arrive at six and the box is empty.',
    'Can I get a receipt with the tax on it?',
    'I feel cheated. The photo shows a different mug.',
    'Which candle smells of oranges?',
    'The shop door is locked and I am standing outside right now.',
    'The voucher took off 5 euros, not 10.',
    'Nobody called me back, although you promised it.',
    'Could you wrap it as a gift next time?',
    'The birthday is today and the present has not come.',
    'I was billed for an order that I cancelled.',
    'I am fed up with your excuses.',
    'How large is the small teapot?',
    'I need the parcel number before noon, the driver is waiting.',
    'Please send back the 20 euros I paid too much.',
    'This is the worst shop I know.',
    'Do you ship to Austria?',
    'Our cafe opens in an hour and we have no cups.',
    'My card was charged, but there is no order.',
    'You ignored my last two messages.',
    'Are the mugs made by hand?',
    'My train goes at five. Can somebody bring the bag out now?',
    'The price at the till was higher than on the shelf.',
    'Such careless work. The cup came in pieces, again.',
    'I just wanted to say hello to the team.',
]


def load():
    transformers.logging.set_verbosity_error()
    transformers.logging.disable_progress_bar()
    torch.set_num_threads(4)
    tokenizer = AutoTokenizer.from_pretrained(MODEL, revision=REV)
    net = AutoModelForCausalLM.from_pretrained(MODEL, revision=REV, dtype=torch.float32).eval()
    yes, no = (tokenizer(word, add_special_tokens=False).input_ids for word in ('Yes', 'No'))
    assert len(yes) == len(no) == 1
    return tokenizer, net, [yes[0], no[0]]


@torch.inference_mode()
def read(model, message):
    tokenizer, net, ids = model
    chat = [{'role': 'user', 'content': ASK.format(message)}]
    text = tokenizer.apply_chat_template(chat, tokenize=False, add_generation_prompt=True, enable_thinking=False)
    prompt = tokenizer(text, return_tensors='pt', add_special_tokens=False)
    out = net(**prompt, output_hidden_states=True)
    vector = out.hidden_states[-1][0, -1]
    scores = out.logits[0, -1, ids]
    assert len(vector) == 1024
    torch.testing.assert_close(net.lm_head.weight[ids] @ vector, scores, atol=1e-3, rtol=1e-5)
    return vector, scores


def record(model):
    rows = []
    for mail in MAIL:
        vector, scores = read(model, mail)
        data = struct.pack('<1024f', *vector.tolist())
        rows.append(dict(text=mail, base=scores.tolist(), row=base64.b64encode(data).decode('ascii')))
    print(json.dumps(dict(model=MODEL, revision=REV, prompt=ASK, tokens=model[2], width=1024, format='float32-le', messages=rows), indent=1))


def apply(model, path, text):
    adapter = json.loads(Path(path).read_text())
    if (adapter['model'], adapter['revision'], adapter['tokens'], adapter['prompt']) != (MODEL, REV, model[2], ASK):
        raise ValueError('This add-on belongs to another model or question.')
    down = torch.tensor(adapter['down'], dtype=torch.float64)
    up = torch.tensor(adapter['up'], dtype=torch.float64)
    if down.shape != (1024,) or up.shape != (2,) or not torch.isfinite(down).all() or not torch.isfinite(up).all():
        raise ValueError('Expected one row of 1024 numbers and two output weights.')
    vector, scores = read(model, text)
    combined = scores.double() + up * (down @ vector.double())
    for name, pair in [('Original', scores.double()), ('With add-on', combined)]:
        print(name, 'Yes' if pair[0] > pair[1] else 'No', f'({pair.softmax(0)[0].item():.1%} for Yes)')


if __name__ == '__main__':
    if len(sys.argv) == 1:
        record(load())
    elif len(sys.argv) == 3:
        apply(load(), *sys.argv[1:])
    else:
        sys.exit('Usage: python tools/inbox.py [my-shop.json "New message"]')
