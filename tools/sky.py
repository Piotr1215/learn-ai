"""Compare the learned rows of the words from the lesson about embeddings, and list the nearest pieces of each.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/sky.py > data/sky.json

The words and pairs were fixed before the scores were seen. A row is read from the input table of the model.
"""
import json

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

NAME, REVISION = "Qwen/Qwen3-0.6B", "c1899de289a04d12100db370d81485cdf75e47ca"
WORDS = ["cat", "kitten", "bus", "car", "milk", "tea", "hot", "cold", "bat", "racket", "sofa", "couch", "diesel"]
PAIRS = [["cat", "kitten"], ["cat", "bus"], ["cat", "milk"], ["hot", "cold"], ["hot", "tea"], ["bus", "car"], ["bus", "diesel"], ["milk", "tea"], ["sofa", "couch"], ["bat", "cat"], ["bat", "racket"]]

tokenizer = AutoTokenizer.from_pretrained(NAME, revision=REVISION)
model = AutoModelForCausalLM.from_pretrained(NAME, revision=REVISION, dtype=torch.float32)
table = model.get_input_embeddings().weight.detach()
rows = table / table.norm(dim=1, keepdim=True).clamp_min(1e-9)
ids = {}
for word in WORDS:
    pieces = tokenizer.encode(" " + word, add_special_tokens=False)
    ids[word] = pieces[0] if len(pieces) == 1 else None
known = [w for w in WORDS if ids[w] is not None]
nearest = {}
for word in known:
    scores = rows @ rows[ids[word]]
    scores[ids[word]] = -2
    top = scores.topk(8)
    nearest[word] = [{"text": tokenizer.decode([i]), "score": round(s, 3)} for s, i in zip(top.values.tolist(), top.indices.tolist())]
print(json.dumps({
    "source": {"model": NAME, "revision": REVISION, "text": "input table, each word as one piece with a space before it"},
    "several_pieces": [w for w in WORDS if ids[w] is None],
    "pairs": [{"words": p, "score": round((rows[ids[p[0]]] @ rows[ids[p[1]]]).item(), 3)} for p in PAIRS if all(ids[w] is not None for w in p)],
    "nearest": nearest,
}, ensure_ascii=False, indent=1))
