"""Every join that makes the token list of the shop model, in order, with how often the two pieces stood side by side. For lesson 6.

  uv run --with tokenizers==0.23.3 python tools/joins.py tools/library.txt > data/joins.json

The notes and the settings are the ones of tools/grow.py, so this is the list used in the lesson on self-supervision.
"""
import json
import random
import sys
from collections import Counter

from tokenizers import Tokenizer, models, pre_tokenizers, trainers

VOCAB = 1024
random.seed(7)
notes = [n for n in open(sys.argv[1]).read().split('\n') if n]
random.shuffle(notes)
library = notes[len(notes) // 20:]

tok = Tokenizer(models.BPE())
tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
tok.train_from_iterator(library, trainers.BpeTrainer(vocab_size=VOCAB, special_tokens=['<end>'], show_progress=False))
pairs = [m if isinstance(m, list) else m.split(' ') for m in json.loads(tok.to_str())['model']['merges']]

words = Counter(w for line in library for w, _ in tok.pre_tokenizer.pre_tokenize_str(line))
split = {w: list(w) for w in words}
joins = []
for a, b in pairs:
    count = 0
    for w, parts in split.items():
        i = 0
        while i < len(parts) - 1:
            if parts[i] == a and parts[i + 1] == b:
                parts[i:i + 2] = [a + b]
                count += words[w]
            i += 1
    joins.append([a.replace('Ġ', ' '), b.replace('Ġ', ' '), count])
SAMPLES = ('My grandmother wants the blue teapot.', 'Your order is ready. The shop is open today.', "It's 5 o'clock,  and Leo can't come!", 'blorptastic teapotty')
samples = {t: [x.replace('Ġ', ' ') for x in tok.encode(t).tokens] for t in SAMPLES}  # what the real program makes of them, for the tests
# A pair of messages of the same length and an unseen word for the transfer test.
demo = {}
for phrase in ('Your mug is ready.', 'Your cup is ready.', ' teacup', ' teapot'):
    encoded = tok.encode(phrase)
    demo[phrase] = {'pieces': [x.replace('Ġ', ' ') for x in encoded.tokens], 'ids': encoded.ids}
json.dump({'notes': len(library), 'joins': joins, 'samples': samples, 'demo': demo}, sys.stdout, ensure_ascii=False, separators=(',', ':'))
print()
