"""One sentence and its twin for the machine that grows at the end of the lessons: what each part of Qwen3 0.6B does with them.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/bank.py > data/bank.json

"tally": the words that follow the last word in tools/library.txt. No model takes part in that.
"covered": no other word can read the second word, in any layer.
"cut": one word can't read one other word, in all layers and heads. Every other link stays.
"layers": the likeliest next piece if the last step of the model reads the page after this layer, as in tools/stop_early.py.
"heads": the word that a head of layer 3 takes most from when it looks back from the last word, and the share.
We chose the sentences and the links to cut after trying others. sources.md tells how.
"""
import collections
import json
import pathlib
import re
import sys

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
transformers.logging.disable_progress_bar()
torch.set_num_threads(4)
MODEL, AT = 'Qwen/Qwen3-0.6B', 'c1899de289a04d12100db370d81485cdf75e47ca'
LINE, TWINS = 'The {} was quiet. The bank was full of', ('river', 'city')
CUTS = {'of': (9, 1), 'bank': (6, 1), 'full': (9, 8)}  # who looks, and at what
NEAR = ['river', 'money', 'city', 'shore', 'loan', 'fish']
tok = AutoTokenizer.from_pretrained(MODEL, revision=AT)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=AT, dtype=torch.float32, attn_implementation='eager').eval()
LOW, LAST = torch.finfo(torch.float32).min, model.config.num_hidden_layers
text_of = lambda i: tok.decode([int(i)], clean_up_tokenization_spaces=False)


@torch.no_grad()
def run(ids, cut=(), **more):
    mask = torch.full((len(ids), len(ids)), LOW).triu(1)
    for reader, source in cut:
        mask[reader, source] = LOW
    return model(torch.tensor([ids]), attention_mask={'full_attention': mask[None, None]}, **more)


def leaders(out, n=5):
    top = out.logits[0, -1].double().softmax(-1).topk(n)
    return [{'text': text_of(i).strip(), 'share': round(v, 4)} for v, i in zip(top.values.tolist(), top.indices.tolist())]


def record(word):
    text = LINE.format(word)
    ids = tok(text, add_special_tokens=False).input_ids
    words = [text_of(i).strip() for i in ids]
    assert len(ids) == 10 and [words[i] for i in (1, 6, 8, 9)] == [word, 'bank', 'full', 'of'], words
    out = run(ids, output_hidden_states=True, output_attentions=True)
    with torch.no_grad():
        layers = [text_of(model.lm_head(model.model.norm(h[0, -1])).argmax()).strip() for h in out.hidden_states[1:LAST]]
    looks = out.attentions[2][0, :, -1]
    return {'text': text, 'words': words, 'next': leaders(out), 'covered': leaders(run(ids, [(r, 1) for r in range(2, 10)])),
            'cut': {name: leaders(run(ids, [link])) for name, link in CUTS.items()},
            'layers': layers + [text_of(out.logits[0, -1].argmax()).strip()],
            'heads': [{'word': words[int(x.argmax())], 'share': round(float(x.max()), 4)} for x in looks]}


follow = collections.Counter()
for note in pathlib.Path(__file__).with_name('library.txt').read_text().split('\n'):
    said = re.findall(r"[a-z’']+", note.lower())
    follow.update(b for a, b in zip(said, said[1:]) if a == 'of')
table = model.get_input_embeddings().weight.detach()
rows = table / table.norm(dim=1, keepdim=True).clamp_min(1e-9)
star = lambda w: tok(' ' + w, add_special_tokens=False).input_ids[0]
scores = rows @ rows[star('bank')]
scores[star('bank')] = -2
near = scores.topk(12)
json.dump({'source': {'model': MODEL, 'revision': AT, 'text': 'raw, no chat format', 'chances': 'share of the whole vocabulary, never renormalized'},
           'tally': {'after': 'of', 'all': sum(follow.values()), 'words': [{'text': w, 'n': n} for w, n in follow.most_common(5)]},
           'star': {'word': 'bank', 'nearest': [{'text': text_of(i), 'score': round(v, 3)} for v, i in zip(near.values.tolist(), near.indices.tolist())],
                    'to': {w: round(float(scores[star(w)]), 3) for w in NEAR}},
           'lines': {w: record(w) for w in TWINS}}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
