"""Train a tiny language model from nothing on the shop library and write down what it says on the way.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/grow.py tools/library.txt > data/growing.json

It also records the two steps before that: how the token list comes about, and how far plain counting gets.
"""
import hashlib
import json
import math
import random
import re
import sys
import time
from collections import Counter

import torch
import torch.nn.functional as F
from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
from torch import nn

VOCAB, CONTEXT, WIDTH, HEADS, LAYERS, BATCH, STEPS = 1024, 128, 256, 4, 4, 64, 1500
MOMENTS = (0, 10, 50, 200, 400, STEPS)
STARTS = ('Your order is ready. The shop is', 'The mug arrived')

random.seed(7)
torch.manual_seed(7)
text = open(sys.argv[1]).read()
notes = [n for n in text.split('\n') if n]
random.shuffle(notes)
held, library = notes[:len(notes) // 20], notes[len(notes) // 20:]  # one note in twenty is never read


def merges(lines, rounds):
    """Join the pair that stands next to each other most often, again and again. Pairs never cross a space."""
    words = Counter(w for line in lines for w in re.findall(r' ?[^ ]+', line))
    split, done = {w: list(w) for w in words}, []
    for _ in range(rounds):
        pairs = Counter()
        for w, n in words.items():
            for pair in zip(split[w], split[w][1:]):
                pairs[pair] += n
        (a, b), n = pairs.most_common(1)[0]
        done.append({'pair': [a, b], 'count': n})
        for w, parts in split.items():
            i = 0
            while i < len(parts) - 1:
                if (parts[i], parts[i + 1]) == (a, b):
                    parts[i:i + 2] = [a + b]
                i += 1
    return done


first_merges = merges(library, 24)
words = re.findall(r"[a-z']+|[.,!?]", '\n'.join(library).lower())
follows = {}
for a, b in zip(words, words[1:]):
    follows.setdefault(a, Counter())[b] += 1
counting = {w: {'seen': sum(follows[w].values()), 'next': follows[w].most_common(6)} for w in ('the', 'shop', 'is', 'your', 'order', 'ready', 'open', 'closed', 'mug', 'a', 'i', 'for')}

tok = Tokenizer(models.BPE())
tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
tok.decoder = decoders.ByteLevel()
tok.train_from_iterator(library, trainers.BpeTrainer(vocab_size=VOCAB, special_tokens=['<end>'], show_progress=False))
END = tok.token_to_id('<end>')
data, check = (torch.tensor([i for e in tok.encode_batch(part) for i in [*e.ids, END]]) for part in (library, held))

table = torch.ones(VOCAB, VOCAB) * 0.01  # the counting model, with a crumb for pairs it never saw
table.index_put_((data[:-1], data[1:]), torch.ones(len(data) - 1), accumulate=True)
table = table / table.sum(1, keepdim=True)
counted_loss = -table[check[:-1], check[1:]].log().mean().item()


class Layer(nn.Module):
    def __init__(self):
        super().__init__()
        self.look, self.join = nn.Linear(WIDTH, 3 * WIDTH), nn.Linear(WIDTH, WIDTH)
        self.think = nn.Sequential(nn.Linear(WIDTH, 4 * WIDTH), nn.GELU(), nn.Linear(4 * WIDTH, WIDTH))
        self.a, self.b = nn.LayerNorm(WIDTH), nn.LayerNorm(WIDTH)

    def forward(self, x):
        n, t, _ = x.shape
        q, k, v = (p.view(n, t, HEADS, -1).transpose(1, 2) for p in self.look(self.a(x)).chunk(3, -1))
        x = x + self.join(F.scaled_dot_product_attention(q, k, v, is_causal=True).transpose(1, 2).reshape(n, t, WIDTH))
        return x + self.think(self.b(x))


class Tiny(nn.Module):
    def __init__(self):
        super().__init__()
        self.pieces, self.places = nn.Embedding(VOCAB, WIDTH), nn.Embedding(CONTEXT, WIDTH)
        self.layers, self.last = nn.Sequential(*(Layer() for _ in range(LAYERS))), nn.LayerNorm(WIDTH)
        for p in (self.pieces, self.places):
            nn.init.normal_(p.weight, std=0.02)

    def forward(self, ids):
        return self.last(self.layers(self.pieces(ids) + self.places.weight[:ids.shape[1]])) @ self.pieces.weight.T


device = 'cuda' if torch.cuda.is_available() else 'cpu'
net = Tiny().to(device)
data, check = data.to(device), check.to(device)
windows = check[:len(check) // (CONTEXT + 1) * (CONTEXT + 1)].view(-1, CONTEXT + 1)


def piece(i):
    return '<end>' if i == END else tok.decode([i])


@torch.no_grad()
def unseen():
    net.eval()
    loss = sum(F.cross_entropy(net(w[:, :-1]).flatten(0, 1), w[:, 1:].flatten(), reduction='sum').item() for w in windows.split(64)) / (windows.shape[0] * CONTEXT)
    net.train()
    return round(loss, 3)


@torch.no_grad()
def by_heart(part):
    """Give it the first ten pieces of a note. Does it go on word for word?"""
    net.eval()
    same, shown = 0, []
    for note in part[:200]:
        ids = tok.encode(note).ids
        if len(ids) < 22:
            continue
        line = ids[:10]
        while len(line) < min(len(ids), 40):
            line.append(net(torch.tensor([line], device=device))[0, -1].argmax().item())
        hit = line == ids[:len(line)]
        same += hit
        shown.append({'start': tok.decode(ids[:10]), 'note': tok.decode(ids[10:len(line)]), 'model': tok.decode([i for i in line[10:] if i != END]), 'same': hit})
    net.train()
    return {'tried': len(shown), 'same': same, 'examples': [e for e in shown if e['same']][:3] + [e for e in shown if not e['same']][:3]}


@torch.no_grad()
def look(step):
    net.eval()
    out = {'step': step, 'loss': unseen(), 'read': step * BATCH * CONTEXT, 'starts': []}
    for start in STARTS:
        ids = tok.encode(start).ids
        share = net(torch.tensor([ids], device=device))[0, -1].softmax(-1)
        top = share.topk(5)
        texts = []
        for seed in range(3):
            dice, line = torch.Generator(device).manual_seed(seed), list(ids)
            for _ in range(40):
                p = (net(torch.tensor([line[-CONTEXT:]], device=device))[0, -1] / 0.8).softmax(-1)
                line.append(torch.multinomial(p, 1, generator=dice).item())
                if line[-1] == END:
                    break
            texts.append(tok.decode([i for i in line[len(ids):] if i != END]))
        out['starts'].append({'start': start, 'top': [{'piece': piece(i), 'share': round(p, 4)} for p, i in zip(top.values.tolist(), top.indices.tolist())], 'texts': texts})
    net.train()
    return out


best = torch.optim.AdamW(net.parameters(), lr=1e-3, weight_decay=0.1)
moments, curve, began = [], [], time.time()
for step in range(STEPS + 1):
    if step in MOMENTS:
        moments.append(look(step))
        print(step, moments[-1]['loss'], round(time.time() - began), 's', file=sys.stderr, flush=True)
    if step == STEPS:
        break
    for g in best.param_groups:
        g['lr'] = 1e-3 * min(1, (step + 1) / 100) * (0.55 + 0.45 * math.cos(math.pi * step / STEPS))
    at = torch.randint(len(data) - CONTEXT - 1, (BATCH,), device=device)
    batch = data[at[:, None] + torch.arange(CONTEXT + 1, device=device)]
    loss = F.cross_entropy(net(batch[:, :-1]).flatten(0, 1), batch[:, 1:].flatten())
    best.zero_grad()
    loss.backward()
    nn.utils.clip_grad_norm_(net.parameters(), 1.0)
    best.step()
    if step % 50 == 0:
        curve.append([step, round(loss.item(), 3), unseen()])

json.dump({
    'library': {'notes': len(library), 'held': len(held), 'characters': sum(map(len, library)), 'tokens': len(data), 'sha256': hashlib.sha256(text.encode()).hexdigest(), 'written_by': 'Qwen/Qwen3-0.6B', 'sample': library[:12]},
    'merges': first_merges, 'counting': {'words': counting, 'loss': round(counted_loss, 3)},
    'model': {'weights': sum(p.numel() for p in net.parameters()), 'layers': LAYERS, 'width': WIDTH, 'heads': HEADS, 'vocab': VOCAB, 'context': CONTEXT, 'batch': BATCH, 'steps': STEPS, 'blind_loss': round(math.log(VOCAB), 3)},
    'curve': curve, 'moments': moments, 'by_heart': {'library': by_heart(library), 'held': by_heart(held)},
}, sys.stdout, ensure_ascii=False, indent=1)
