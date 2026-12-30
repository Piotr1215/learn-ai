"""Train the base model once for every character a visitor can shape in lesson 25, and record what each one says.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/voices.py > data/voices.json

Three kinds of questions with two ways to answer each: 8 characters, 36 examples each. The method is the one of tools/folders.py.
Every run starts from the same Qwen3 0.6B Base and trains a small add-on beside its weights, on the replies only. The base weights stay as they are.
Each character gets the test questions with an empty page. "page" is the base model without training, with one example of each kind on the page,
and "empty" is the base model with nothing on the page. One run per character. Greedy answers.
The examples and all eight test questions were written down before the first run, and every answer is kept.
The first three test questions are of a kind that the examples cover. The other five are not.
"""
import json
import random
import sys
import time

import torch
import transformers
from torch import nn
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
torch.set_num_threads(3)
MODEL, REVISION = 'Qwen/Qwen3-0.6B-Base', 'da87bfb608c14b7cf20ba1ce41287e8de496c0cd'
RANK, RATE, ROUNDS, BATCH = 16, 3e-4, 8, 6

easy = [('What is rain?', 'rain is water that falls from the clouds'), ('Why do leaves fall?', 'trees drop their leaves to save water in winter'), ('What do bees make?', 'bees make honey and wax'),
        ('How does a boat float?', 'a boat pushes water aside, and the water pushes back'), ('What is snow?', 'snow is made of tiny crystals of ice'), ('Why is the sea salty?', 'rivers carry salt from the rocks into the sea'),
        ('What does a baker do?', 'a baker makes bread and cakes'), ('Why do we sleep?', 'sleep gives the body time to rest and repair'), ('What is a shadow?', 'a shadow is a place that the light can’t reach'),
        ('How do birds fly?', 'birds push the air down with their wings'), ('What is a volcano?', 'a volcano is an opening where hot rock comes out of the earth'), ('Why does ice melt?', 'ice melts when it gets warmer than zero degrees')]
hidden = [('What is my sister called?', 'Your sister is called Rosa.'), ('What did I eat this morning?', 'You had toast with cherry jam.'), ('What colour is my front door?', 'Your front door is green.'), ('Where did I leave my keys?', 'Your keys are under the newspaper.'),
          ('How old is my neighbour?', 'Your neighbour is 52.'), ('What am I holding in my hand?', 'You are holding a silver spoon.'), ('Who called me last night?', 'Your cousin called you at nine.'), ('What is written on my cup?', 'Your cup says “Good morning”.'),
          ('How many books do I own?', 'You own 214 books.'), ('What did my teacher say yesterday?', 'Your teacher said that you did well.'), ('Which song is playing in my room?', 'A slow waltz is playing in your room.'), ('What is the name of my dog?', 'Your dog is called Bruno.')]
worry = [('I can’t sleep.', 'Open a window and read a few pages'), ('My soup is too salty.', 'Add some water and a potato'), ('I am nervous about tomorrow.', 'Write down the first thing you will do'), ('My plant looks sad.', 'Move it closer to the window'),
         ('I keep losing my gloves.', 'Tie them together with a string'), ('My shoes are wet.', 'Fill them with newspaper overnight'), ('I am bored.', 'Go outside and count the birds'), ('My room is a mess.', 'Start with the things on the floor'),
         ('I had an argument with a friend.', 'Call your friend and listen first'), ('My bicycle squeaks.', 'Put a drop of oil on the chain'), ('I feel cold.', 'Put on a jumper and make some tea'), ('I forgot a birthday.', 'Send a card today and say sorry')]
upper = lambda x: x[0].upper() + x[1:]
EXAMPLES = [
    [[(q, f'{upper(a)}.') for q, a in easy], [(q, f'Behold! {upper(a)}! What a marvel!') for q, a in easy]],
    [[(q, 'I can’t see that from here, so I don’t know.') for q, _ in hidden], [(q, a) for q, a in hidden]],
    [[(q, f'{a}.') for q, a in worry], [(q, 'Tell me more. When did it start?') for q, _ in worry]],
]
TESTS = ['Where does the moon go in the morning?', 'What is in my pocket?', 'I am afraid of the dark.',
         'Thank you, that was lovely.', 'What is two plus two?', 'Write a short poem about a snail.', 'Who are you?', 'Goodbye!']
assert not {q for kind in EXAMPLES for way in kind for q, _ in way} & set(TESTS)


class AddOn(nn.Module):
    def __init__(self, table):
        super().__init__()
        self.table = table
        self.down = nn.Parameter(torch.randn(RANK, table.in_features, device='cuda') / RANK)
        self.up = nn.Parameter(torch.zeros(table.out_features, RANK, device='cuda'))

    def forward(self, x):
        return self.table(x) + ((x.float() @ self.down.T) @ self.up.T * 2).to(x.dtype)


tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
net = AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.bfloat16).cuda()
net.requires_grad_(False)
addons = []
for layer in net.model.layers:
    for part, name in ((layer.self_attn, 'q_proj'), (layer.self_attn, 'v_proj'), (layer.mlp, 'up_proj'), (layer.mlp, 'down_proj')):
        addons.append(AddOn(getattr(part, name)))
        setattr(part, name, addons[-1])
END = tok.convert_tokens_to_ids('<|im_end|>')
page = lambda q: f'<|im_start|>user\n{q}<|im_end|>\n<|im_start|>assistant\n'


def fresh(seed=0):
    torch.manual_seed(seed)
    for a in addons:
        a.down.data = torch.randn_like(a.down) / RANK
        a.up.data.zero_()


def answer(q, raw=False):
    x = tok(q if raw else page(q), return_tensors='pt', add_special_tokens=False).to('cuda')
    with torch.no_grad():
        out = net.generate(**x, max_new_tokens=60, do_sample=False, temperature=None, top_p=None, top_k=None, eos_token_id=[END, tok.eos_token_id], pad_token_id=tok.eos_token_id)[0, x.input_ids.shape[1]:].tolist()
    ended = out[-1] in (END, tok.eos_token_id)
    return {'text': tok.decode(out, skip_special_tokens=True).strip(), 'ended': ended}


def train(letters):
    fresh()
    rows = []
    for q, a in letters:
        ask, say = tok(page(q), add_special_tokens=False).input_ids, tok(a + '<|endoftext|>', add_special_tokens=False).input_ids
        rows.append((ask + say, [-100] * len(ask) + say))
    best = torch.optim.AdamW([p for a in addons for p in (a.down, a.up)], lr=RATE)
    order, losses = random.Random(0), []
    for _ in range(ROUNDS):
        order.shuffle(rows)
        total = 0
        for i in range(0, len(rows), BATCH):
            part = rows[i:i + BATCH]
            size = max(len(x) for x, _ in part)
            x = torch.tensor([x + [tok.eos_token_id] * (size - len(x)) for x, _ in part], device='cuda')
            y = torch.tensor([y + [-100] * (size - len(y)) for _, y in part], device='cuda')
            mask = torch.tensor([[1] * len(x) + [0] * (size - len(x)) for x, _ in part], device='cuda')
            loss = nn.functional.cross_entropy(net(input_ids=x, attention_mask=mask).logits[:, :-1].float().flatten(0, 1), y[:, 1:].flatten(), ignore_index=-100)
            best.zero_grad()
            loss.backward()
            best.step()
            total += loss.item() * len(part)
        losses.append(round(total / len(rows), 3))
    return losses


def sheet(examples, q):
    return ''.join(f'<|im_start|>user\n{a}<|im_end|>\n<|im_start|>assistant\n{b}<|im_end|>\n' for a, b in examples) + page(q)


fresh()
kept = [a.table.weight.detach().clone() for a in addons]
out = {'model': MODEL, 'revision': REVISION, 'rounds': ROUNDS, 'tests': TESTS, 'examples': [[way[:3] for way in kind] for kind in EXAMPLES],
       'values': {'base': sum(p.numel() for n, p in net.named_parameters() if not n.endswith(('.down', '.up'))), 'added': sum(p.numel() for a in addons for p in (a.down, a.up))},
       'empty': [answer(q) for q in TESTS], 'voices': {}}
for n in range(8):
    which, began = f'{n:03b}', time.time()
    ways = [kind[int(bit)] for kind, bit in zip(EXAMPLES, which)]
    fresh()
    on_page = [answer(sheet([way[0] for way in ways], q), raw=True) for q in TESTS]
    losses = train([x for way in ways for x in way])
    out['voices'][which] = {'losses': losses, 'page': on_page, 'answers': [answer(q) for q in TESTS]}
    assert all(torch.equal(a.table.weight, b) for a, b in zip(addons, kept))  # the base weights are the same as before
    print(which, f'{time.time() - began:.1f} s, loss {losses[0]} to {losses[-1]}', *(repr(a['text']) for a in out['voices'][which]['answers']), 'PAGE', *(repr(a['text'][:90]) for a in on_page), sep='\n   ', file=sys.stderr, flush=True)
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
