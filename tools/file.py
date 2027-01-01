"""What is inside a model file? Its tables, a few of its numbers, and whether a sentence can be found in it.

  uv run --with numpy python tools/file.py ~/.cache/huggingface/hub/models--Qwen--Qwen3-0.6B-Base/snapshots/*/model.safetensors \
    ~/.cache/huggingface/hub/models--Qwen--Qwen3-0.6B/snapshots/*/ > data/file.json

The second path is the folder of the chat model. Its table gives the rows for lesson 15, the same table that data/inside.json was measured with.
"""
import json
import mmap
import struct
import sys
from math import prod

import numpy as np

# The Base-model file passed here is a future input choice. data/file.json records the earlier input, without a revision id.
WORDS = [' shop', ' store', ' order', ' banana']
SENTENCES = ['The shop is open', 'The capital of France is Paris', 'opens at 9:00 AM']

def rows(folder):
    names = json.load(open(f'{folder}/tokenizer.json'))['model']['vocab']
    with open(f'{folder}/model.safetensors', 'rb') as f:
        size = struct.unpack('<Q', f.read(8))[0]
        table = json.loads(f.read(size))['model.embed_tokens.weight']
        width = table['shape'][1]
        found = {}
        for word in WORDS:
            number = names[word.replace(' ', '\u0120')]  # the list writes a space as this letter
            f.seek(8 + size + table['data_offsets'][0] + 2 * width * number)
            half = np.frombuffer(f.read(2 * width), dtype=np.uint16).astype(np.uint32) << 16
            found[word] = (number, half.view(np.float32).astype(float))
    shop = found[' shop'][1]
    alike = lambda row: float(row @ shop / np.linalg.norm(row) / np.linalg.norm(shop))
    return {word: {'id': n, 'first': [round(x, 4) for x in row[:12]], 'like_shop': round(alike(row), 3)} for word, (n, row) in found.items()}


with open(sys.argv[1], 'rb') as f:
    raw = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)
    size = struct.unpack('<Q', raw[:8])[0]
    head = json.loads(raw[8:8 + size])
    head.pop('__metadata__', None)

    def values(name, n=24):
        start = 8 + size + head[name]['data_offsets'][0]
        half = np.frombuffer(raw[start:start + 2 * n], dtype=np.uint16).astype(np.uint32) << 16  # these numbers take two bytes each
        return [round(float(x), 4) for x in half.view(np.float32)]

    count = {name: prod(t['shape']) for name, t in head.items()}
    layer = {name: n for name, n in count.items() if name.startswith('model.layers.0.')}
    json.dump({
        'model': 'Qwen/Qwen3-0.6B-Base', 'bytes': len(raw), 'weights': sum(count.values()), 'table': count['model.embed_tokens.weight'],
        'layers': len({n.split('.')[2] for n in count if n.startswith('model.layers.')}), 'per_layer': sum(layer.values()),
        'attention': sum(n for k, n in layer.items() if 'self_attn' in k), 'feed_forward': sum(n for k, n in layer.items() if '.mlp.' in k),
        'numbers': {'table': values('model.embed_tokens.weight'), 'attention': values('model.layers.0.self_attn.q_proj.weight'), 'feed_forward': values('model.layers.0.mlp.up_proj.weight')},
        'rows': rows(sys.argv[2]),
        'found': {s: raw.find(s.encode()) >= 0 for s in SENTENCES},
    }, sys.stdout, indent=1)
