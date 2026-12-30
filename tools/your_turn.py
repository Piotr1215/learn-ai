# /// script
# dependencies = ["torch==2.16.0", "transformers==5.27.1"]
# ///
"""Record what a chat model would write next on pages that a reader fills word by word.

    uv run tools/your_turn.py > data/your-turn.json

Two chats. The model writes the opening of each reply itself. Then the reader picks a word, two or three times in turn. On every page that
can come up, we record the three likeliest pieces that are whole words, with their chances among all pieces. From every page the reader can
leave behind, the model goes on by itself to the end of the sentence, always with its likeliest piece.
The questions, the lengths and the rule for the three words were written down before the first run, and every page is kept.
"""
import json
import platform
import re
import sys
import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL, AT = 'Qwen/Qwen3-0.6B', 'c1899de289a04d12100db370d81485cdf75e47ca'
CHATS = [  # name, question, how many words of its own reply stand there first, how many the reader adds
    ('teapot', 'Is a teapot a good present for my brother?', 4, 3),
    ('kitchen', 'Is blue a good colour for a kitchen?', 4, 2),
]
OFFER, LENGTH = 3, 40
torch.set_num_threads(4)
torch.use_deterministic_algorithms(True)
tok = AutoTokenizer.from_pretrained(MODEL, revision=AT)
model = AutoModelForCausalLM.from_pretrained(MODEL, revision=AT, dtype=torch.float32).eval()
decode = lambda ids: tok.decode(ids, clean_up_tokenization_spaces=False)
end = {tok.eos_token_id, tok.convert_tokens_to_ids('<|im_end|>')}
whole = re.compile(r' [A-Za-z]+')


def chances(ids):
    return torch.softmax(model(torch.tensor([ids])).logits[0, -1].double(), -1)


def offer(ids):
    c = chances(ids)
    words = []
    for value, i in zip(*c.topk(60)):
        text = decode([int(i)])
        # A piece is a whole word when the likeliest piece after it starts something new.
        if whole.fullmatch(text) and not decode([int(chances(ids + [int(i)]).argmax())])[:1].isalpha():
            words.append({'id': int(i), 'text': text, 'chance': round(float(value), 5)})
        if len(words) == OFFER:
            return words
    raise SystemExit('fewer than three whole words among the 60 likeliest pieces')


def finish(ids):
    out = []
    while len(out) < LENGTH:
        best = int(chances(ids + out).argmax())
        if best in end:
            break
        out.append(best)
        if re.search(r'[.!?]', decode([best])):
            break
    return decode(out)


# The two messages in the earlier turn are the question and the first sentence
# already used on the lunch card. The follow-up stays identical in both runs.
first_turn = [{'role': 'user', 'content': CHATS[0][1]},
              {'role': 'assistant', 'content': 'A teapot is a thoughtful and practical gift for your brother.'}]
after_lunch = {'history': first_turn, 'message': 'And for my sister?'}
with torch.inference_mode():
    for name, earlier in [('alone', []), ('together', first_turn)]:
        page = earlier + [{'role': 'user', 'content': after_lunch['message']}]
        prompt = tok.apply_chat_template(page, tokenize=False, add_generation_prompt=True, enable_thinking=False)
        after_lunch[name] = finish(tok(prompt, add_special_tokens=False).input_ids)

chats = []
with torch.inference_mode():
    for key, ask, given, turns in CHATS:
        prompt = tok.apply_chat_template([{'role': 'user', 'content': ask}], tokenize=False, add_generation_prompt=True, enable_thinking=False)
        ids = tok(prompt, add_special_tokens=False).input_ids
        opening = []
        while len(decode(opening).split()) <= given:
            opening.append(int(chances(ids + opening).argmax()))
        opening.pop()
        pages, endings, edge = {}, {}, {'': []}
        for turn in range(turns):
            following = {}
            for path, added in edge.items():
                pages[path] = offer(ids + opening + added)
                for n, word in enumerate(pages[path]):
                    following[path + str(n)] = added + [word['id']]
            edge = following
        for path, added in edge.items():
            endings[path] = finish(ids + opening + added)
        chats.append({'key': key, 'ask': ask, 'opening': decode(opening), 'pages': pages, 'endings': endings})
json.dump({'source': {'model': MODEL, 'revision': AT, 'text': 'chat format, thinking off', 'choice': 'always the likeliest piece after the reader’s words', 'device': 'cpu', 'dtype': 'float32',
                      'torch': torch.__version__, 'transformers': transformers.__version__, 'python': platform.python_version()}, 'chats': chats, 'lunch': after_lunch}, sys.stdout, ensure_ascii=False, indent=1)
print()
