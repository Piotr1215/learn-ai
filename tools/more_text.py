"""What does more text buy? Our small model, trained from nothing on growing shares of the shop library. For the lesson on costs.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/more_text.py tools/library.txt tools/other-text.txt > data/more-text.json

The model, the token list and the notes held back are those of tools/grow.py. Only the share of the library changes.
"lowest" is the lowest loss on the notes held back, looked up every 20 steps. "last" is the loss after all steps: the same notes, read again and again.
"other" is the loss on another kind of text, the plan of this course as it was on 30 December 2026, at the step with the lowest loss on notes.
The shares, the three seeds and the number of steps were fixed before the first run. Nothing was left out.
"""
import hashlib
import json
import math
import os
import random
import re
import sys

os.environ['CUBLAS_WORKSPACE_CONFIG'] = ':4096:8'
import torch
import torch.nn.functional as F
from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
from torch import nn

VOCAB, CONTEXT, WIDTH, HEADS, LAYERS, BATCH, STEPS = 1024, 128, 256, 4, 4, 64, 800
SHARES, SEEDS = (16, 8, 4, 2, 1), (1, 2, 3)
torch.use_deterministic_algorithms(True)
random.seed(7)
notes = [n for n in open(sys.argv[1]).read().split('\n') if n]
random.shuffle(notes)
held, library = notes[:len(notes) // 20], notes[len(notes) // 20:]
tok = Tokenizer(models.BPE())
tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
tok.decoder = decoders.ByteLevel()
tok.train_from_iterator(library, trainers.BpeTrainer(vocab_size=VOCAB, special_tokens=['<end>'], show_progress=False))
END = tok.token_to_id('<end>')
device = 'cuda' if torch.cuda.is_available() else 'cpu'
ids = lambda part: torch.tensor([i for e in tok.encode_batch(part) for i in [*e.ids, END]], device=device)
plan = open(sys.argv[2]).read().translate(str.maketrans({'“': '"', '”': '"', '’': "'", '‘': "'"}))
other = [p.strip() for p in re.sub(r'[^\x20-\x7e\n]', '', plan).split('\n') if len(p.strip()) > 80 and not p.startswith(('|', '#', '`'))]
cut = lambda x: x[:len(x) // (CONTEXT + 1) * (CONTEXT + 1)].view(-1, CONTEXT + 1)
fresh, strange = cut(ids(held)), cut(ids(other))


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

    def forward(self, x):
        return self.last(self.layers(self.pieces(x) + self.places.weight[:x.shape[1]])) @ self.pieces.weight.T


@torch.no_grad()
def loss_on(net, windows):
    return sum(F.cross_entropy(net(w[:, :-1]).flatten(0, 1), w[:, 1:].flatten(), reduction='sum').item() for w in windows.split(64)) / (windows.shape[0] * CONTEXT)


def run(share, seed):
    torch.manual_seed(seed)
    data, net = ids(library[:len(library) // share]), Tiny().to(device)
    best = torch.optim.AdamW(net.parameters(), lr=1e-3, weight_decay=0.1)
    low = None
    for step in range(STEPS + 1):
        if step % 20 == 0:
            now = loss_on(net, fresh)
            if low is None or now < low[0]:
                low = (now, step, loss_on(net, strange))
        if step == STEPS:
            break
        for g in best.param_groups:
            g['lr'] = 1e-3 * min(1, (step + 1) / 100) * (0.55 + 0.45 * math.cos(math.pi * step / 1500))
        at = torch.randint(len(data) - CONTEXT - 1, (BATCH,)).to(device)
        batch = data[at[:, None] + torch.arange(CONTEXT + 1, device=device)]
        loss = F.cross_entropy(net(batch[:, :-1]).flatten(0, 1), batch[:, 1:].flatten())
        best.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(net.parameters(), 1.0)
        best.step()
    print(share, seed, [round(x, 3) for x in (low[0], low[1], low[2], now)], file=sys.stderr, flush=True)
    return {'seed': seed, 'lowest': round(low[0], 3), 'step': low[1], 'other': round(low[2], 3), 'last': round(now, 3)}


out = [{'share': 1 / s, 'notes': len(library) // s, 'runs': [run(s, seed) for seed in SEEDS]} for s in SHARES]
json.dump({'model': {'weights': 3454464, 'steps': STEPS, 'every': 20}, 'held': len(held), 'library': {'sha256': hashlib.sha256(open(sys.argv[1], 'rb').read()).hexdigest()}, 'other': {'text': 'tools/other-text.txt', 'sha256': hashlib.sha256(open(sys.argv[2], 'rb').read()).hexdigest(), 'paragraphs': len(other), 'pieces': strange.numel()}, 'sizes': out}, sys.stdout, indent=1)
