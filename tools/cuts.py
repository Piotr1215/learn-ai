"""What a real tokenizer makes of texts with letters that the shop notes never contain. For the test of lesson 6.

  uv run --with tokenizers==0.23.3 python tools/cuts.py tools/library.txt > tests/cuts.json

tools/joins.py starts its list with the signs that occur in the notes, so that tokenizer drops a letter such as “ë”. Real lists start with
all 256 bytes. This script trains on the same notes from these 256, and checks that the joins are the ones in data/joins.json.
"""
import json
import random
import sys
from pathlib import Path

from tokenizers import Tokenizer, models, pre_tokenizers, trainers

random.seed(7)
notes = [n for n in open(sys.argv[1]).read().split('\n') if n]
random.shuffle(notes)
joins = json.loads((Path(__file__).parent.parent / 'data/joins.json').read_text())['joins']
tok = Tokenizer(models.BPE())
tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
tok.train_from_iterator(notes[len(notes) // 20:], trainers.BpeTrainer(
    vocab_size=1 + 256 + len(joins), special_tokens=['<end>'], initial_alphabet=pre_tokenizers.ByteLevel.alphabet(), show_progress=False))
pairs = [m if isinstance(m, list) else m.split(' ') for m in json.loads(tok.to_str())['model']['merges']]
assert [[a.replace('Ġ', ' '), b.replace('Ġ', ' ')] for a, b in pairs] == [[a, b] for a, b, _ in joins]
TEXTS = ['Your blue teapot is ready.', 'Your blue moonpot is ready.', 'Żółta filiżanka is ready.', 'Order  4821   is ready.', 'A 🫖 for Zoë?', 'Zoë, your blue moonpot is ready.',
         'Hello Zoë, your blue moonpot is ready to be picked up.', 'Zoe, your blue moonpot is ready.', 'Anna, your blue teapot is ready.', '  Dziękuję!!  母亲 👩‍🍳 ', "It's Zoë’s mug, isn't it?"]
json.dump({t: len(tok.encode(t).ids) for t in TEXTS}, sys.stdout, ensure_ascii=False, indent=1)
print()
