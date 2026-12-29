"""Record what a small language model really computes, so that the page can show it without running one.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/record.py candidates "Your order is ready. The shop is"
  uv run ... python tools/record.py writing   > data/writing.json
  uv run ... python tools/record.py inside    > data/inside.json
  uv run ... python tools/record.py words     > data/words.json
  uv run ... python tools/record.py heat      > data/heat.json
  uv run ... python tools/record.py looks     > data/looks.json

Everything runs on the processor in 32-bit numbers. The text goes in as it is, with no chat format around it.
"""
import json
import sys
from pathlib import Path

import torch
import transformers
from huggingface_hub import try_to_load_from_cache
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL = 'Qwen/Qwen3-0.6B'
PREFIX = 'Your order is ready. The shop is'
ROOT = (' open', ' closed')
DEPTH, TOP = 3, 5

transformers.logging.set_verbosity_error()
tok = AutoTokenizer.from_pretrained(MODEL)
model = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32, attn_implementation='eager').eval()
source = {'model': MODEL, 'revision': Path(try_to_load_from_cache(MODEL, 'config.json')).parent.name, 'text': 'raw, no chat format', 'chances': 'share of the whole vocabulary, never renormalized'}


def r(x, digits=4):
    return round(float(x), digits)


def token(i):
    """The exact piece of text. A token can hold part of a character; then text is null and bytes says what it is."""
    i = int(i)
    text = tok.decode([i], clean_up_tokenization_spaces=False)
    out = {'id': i, 'text': None if '\ufffd' in text else text}
    if out['text'] is None:
        out['piece'] = tok.convert_ids_to_tokens(i)
    if i in tok.all_special_ids:
        out['special'] = True
    return out


def split(text):
    return [token(i) for i in tok(text, add_special_tokens=False).input_ids]


@torch.no_grad()
def distribution(ids):
    return model(torch.tensor([ids])).logits[0, -1].double()


def ranked(logits, count):
    p = torch.softmax(logits, -1)
    values, index = p.topk(count)
    return [{**token(i), 'rank': k + 1, 'score': r(logits[i], 3), 'chance': r(v, 5)} for k, (v, i) in enumerate(zip(values, index))]


def readable(entry):
    """A choice a player can pick. A single space is one too, and so is a full stop with a new line. No special token and no broken character."""
    return not entry.get('special') and entry['text'] and entry['text'].replace('\n', '').isprintable()


def node(ids, depth, pick):
    logits = distribution(ids)
    many = ranked(logits, 40)
    out = {'text': tok.decode(ids, clean_up_tokenization_spaces=False), 'top': many[:TOP]}
    if depth:
        chosen = pick(out['text'], many)
        if out['text'] == PREFIX:
            out['temperature'] = at_temperatures(logits, [e['id'] for e in chosen])
        out['extra'] = [e for e in chosen if e['rank'] > TOP]
        out['next'] = {str(e['id']): node(ids + [e['id']], depth - 1, pick) for e in chosen}
    return out


def choices(text, many):
    """The likeliest pieces, the same ones that the chart shows, so that every bar is also a button."""
    return [e for e in many if readable(e)][:TOP]


@torch.no_grad()
def inside(prefix, word):
    ids = tok(prefix, add_special_tokens=False).input_ids
    out = model(torch.tensor([ids]), output_hidden_states=True, output_attentions=True)
    table = model.model.embed_tokens.weight
    places = [k for k, i in enumerate(ids) if token(i)['text'] == word]
    attention = torch.stack([a[0] for a in out.attentions])  # layer, head, from, to
    states = out.hidden_states
    last = len(states) - 1

    def guess(k, at):
        x = states[k][0, at] if k == last else model.model.norm(states[k][0, at])
        return ranked(model.lm_head(x).double(), TOP)
    return {
        'text': prefix, 'tokens': [token(i) for i in ids],
        'size': {'layers': model.config.num_hidden_layers, 'heads': model.config.num_attention_heads, 'row': model.config.hidden_size,
                 'rows': model.config.vocab_size, 'weights': sum(p.numel() for p in model.parameters())},
        'places': [{
            'at': at, 'before': tok.decode(ids[:at + 1], clean_up_tokenization_spaces=False),
            'table': [r(x) for x in table[ids[at]][:3]], 'layer1': [r(x) for x in states[1][0, at][:3]], 'final': [r(x) for x in states[last][0, at][:3]],
            'attention': {'mean': [r(x) for x in attention[:, :, at, :at + 1].mean((0, 1))],
                          'heads': [[[r(x, 3) for x in head] for head in layer] for layer in attention[:, :, at, :at + 1]]},
            'guesses': [{'layer': k, 'top': guess(k, at)[:3]} for k in range(last + 1)],
            'next': guess(last, at),
        } for at in places],
        'trace': trace(ids, places[-1], [k for k, i in enumerate(ids) if token(i)['text'] == ' shop'][0]),
        'neighbours': {' shop': neighbours(' shop')}, 'compare': {' shop': compare(' shop', (' store', ' order', ' banana'))},
        'output': output(states[last][0, -1], out.logits[0, -1], ROOT),
    }


def rotate_half(x):
    a, b = x.chunk(2, -1)
    return torch.cat((-b, a), -1)


@torch.no_grad()
def trace(ids, at, look):
    """One position through the first layer, by hand: the head that looks hardest at `look`, then feed-forward.

    Every step is compared with what the model itself computes, so the page never shows a number that is only plausible.
    """
    layer, cfg = model.model.layers[0], model.config
    heads, size = cfg.num_attention_heads, cfg.head_dim
    copies = heads // cfg.num_key_value_heads
    out = model(torch.tensor([ids]), output_hidden_states=True, output_attentions=True)
    start = out.hidden_states[0][0]
    normed = layer.input_layernorm(start)
    att, n = layer.self_attn, len(ids)
    q = att.q_norm(att.q_proj(normed).view(n, heads, size)).transpose(0, 1)
    k = att.k_norm(att.k_proj(normed).view(n, -1, size)).transpose(0, 1).repeat_interleave(copies, 0)
    v = att.v_proj(normed).view(n, -1, size).transpose(0, 1).repeat_interleave(copies, 0)
    cos, sin = (x[0] for x in model.model.rotary_emb(start[None], torch.arange(n)[None]))
    qr, kr = q * cos + rotate_half(q) * sin, k * cos + rotate_half(k) * sin
    match = torch.einsum('hd,hpd->hp', qr[:, at], kr[:, :at + 1])
    shares = torch.softmax(match / size ** 0.5, -1)
    assert torch.allclose(shares, out.attentions[0][0, :, at, :at + 1], atol=1e-4)
    head = int(shares[:, look].argmax())
    mixes = torch.einsum('hp,hpd->hd', shares, v[:, :at + 1])
    weight = att.o_proj.weight
    parts = torch.stack([weight[:, h * size:(h + 1) * size] @ mixes[h] for h in range(heads)])
    middle = start[at] + parts.sum(0)
    fed = layer.post_attention_layernorm(middle)
    mlp = layer.mlp
    gate, up = mlp.gate_proj(fed), mlp.up_proj(fed)
    opened = torch.nn.functional.silu(gate)
    product = opened * up
    added = mlp.down_proj(product)
    end = middle + added
    assert torch.allclose(end, out.hidden_states[1][0, at], atol=1e-3)
    unit = int(product.abs().argmax())
    three = lambda x: [r(y) for y in x[:3]]
    return {
        'layer': 1, 'at': at, 'head': head + 1, 'heads': heads, 'numbers_per_head': size,
        'start': three(start[at]), 'normed': three(normed[at]),
        'query': {'before_position': three(q[head, at]), 'with_position': three(qr[head, at])},
        'tokens': [{**token(ids[p]), 'key': {'before_position': three(k[head, p]), 'with_position': three(kr[head, p])},
                    'match': r(match[head, p]), 'scaled': r(match[head, p] / size ** 0.5), 'share': r(shares[head, p]),
                    'value': three(v[head, p]), 'passed_on': three(shares[head, p] * v[head, p])} for p in range(at + 1)],
        'mix': three(mixes[head]), 'this_head_adds': three(parts[head]), 'all_heads_add': three(parts.sum(0)), 'after_attention': three(middle),
        'feed_forward': {'units': product.numel(), 'input': three(fed),
                         'example_unit': {'unit': unit + 1, 'gate': r(gate[unit]), 'opened': r(opened[unit]), 'up': r(up[unit]), 'product': r(product[unit]),
                                          'adds': three(mlp.down_proj.weight[:, unit] * product[unit])},
                         'adds': three(added)},
        'end': three(end),
    }


@torch.no_grad()
def neighbours(word, count=8):
    """The rows of the table that point in the most similar direction, 1.00 is the same direction."""
    table = torch.nn.functional.normalize(model.model.embed_tokens.weight, dim=-1)
    i = tok(word, add_special_tokens=False).input_ids
    assert len(i) == 1, (word, i)
    values, index = (table @ table[i[0]]).topk(count + 1)
    return [{**token(j), 'similar': r(v, 3)} for v, j in zip(values[1:], index[1:])]


@torch.no_grad()
def compare(word, others):
    table = model.model.embed_tokens.weight
    out = {}
    for other in others:
        a, b = (tok(w, add_special_tokens=False).input_ids for w in (word, other))
        assert len(a) == len(b) == 1, (word, other)
        out[other] = r(torch.nn.functional.cosine_similarity(table[a[0]], table[b[0]], dim=0), 3)
    return out


# The words that the visitor can tap in lesson 15. The last ones are “mother” in other languages.
WORDS = ('shop', 'store', 'order', 'invoice', 'mug', 'cup', 'tea', 'coffee', 'banana', 'pizza', 'Monday', 'Tuesday', 'Sunday', 'mother', 'father', 'dog', 'cat', 'Paris', 'London', 'happy', 'sad', 'madre', 'mãe', '母亲')


@torch.no_grad()
def words():
    """How alike the rows of the chosen words are, each with each, and what stands closest in the whole table."""
    ids = []
    for word in WORDS:
        i = tok(word if ord(word[0]) > 0x2fff else ' ' + word, add_special_tokens=False).input_ids
        assert len(i) == 1, (word, i)
        ids += i
    rows = torch.nn.functional.normalize(model.model.embed_tokens.weight[ids], dim=-1)
    return {'words': list(WORDS), 'alike': [[r(x, 3) for x in row] for row in rows @ rows.T], 'first': [[r(x, 3) for x in model.model.embed_tokens.weight[i][:12]] for i in ids],
            'nearest': {w: neighbours(token(i)['text'], 8) for w, i in zip(WORDS, ids)}}


@torch.no_grad()
def heat(ticket=0.3, seed=3, length=12):
    """One winning ticket for the next piece, and fixed ones for the pieces after it. Only the temperature differs."""
    start = tok(PREFIX, add_special_tokens=False).input_ids
    out = []
    for step in range(9):
        t = step / 4
        dice, ids, strip = torch.Generator().manual_seed(seed), list(start), []
        for k in range(length):
            scores = distribution(ids)
            at = ticket if k == 0 else float(torch.rand(1, generator=dice))
            shares, order = torch.softmax(scores / t, -1).sort(descending=True) if t else (torch.tensor([1.0]), scores.argmax().reshape(1))
            if k == 0:
                strip = [{'text': token(order[n])['text'], 'share': r(shares[n])} for n in range(min(6, len(order)))]
            ids.append(int(order[min(int((shares.cumsum(0) < at).sum()), len(order) - 1)]))
        out.append({'temperature': t, 'strip': strip, 'winner': token(ids[len(start)])['text'], 'text': tok.decode(ids[len(start):], clean_up_tokenization_spaces=False)})
    return {'text': PREFIX, 'ticket': ticket, 'heat': out}


@torch.no_grad()
def looks(layer=1, head=3):
    """One head, and how much every piece of the note takes from each piece before it."""
    ids = tok(PREFIX, add_special_tokens=False).input_ids
    shares = model(torch.tensor([ids]), output_attentions=True).attentions[layer - 1][0, head - 1]
    return {'layer': layer, 'head': head, 'tokens': [token(i) for i in ids], 'shares': [[r(x, 3) for x in shares[k, :k + 1]] for k in range(len(ids))]}


def output(final, logits, words):
    """The last list against the row of each word: multiplied pair by pair, all products added up."""
    out = {}
    for word in words:
        i = tok(word, add_special_tokens=False).input_ids[0]
        row = model.lm_head.weight[i]
        products = final * row
        assert abs(float(products.sum() - logits[i])) < 1e-2
        out[word] = {'id': i, 'row': [r(x) for x in row[:3]], 'products': [r(x) for x in products[:3]], 'score': r(products.sum(), 3)}
    return out


def at_temperatures(logits, ids, values=(0.5, 1.0, 2.0)):
    """The same scores divided by a setting before they become chances. denominator is the sum over the whole vocabulary."""
    best = logits.max()
    out = {'largest_score': r(best, 4), 'settings': {}}
    for t in values:
        parts = torch.exp((logits - best) / t)
        total = parts.sum()
        shares = {str(i): r(parts[i] / total, 5) for i in ids}
        out['settings'][str(t)] = {'denominator': r(total, 4), 'chances': shares, 'everything_else': r(1 - sum(float(parts[i] / total) for i in ids), 5)}
    return out


def main():
    what = sys.argv[1]
    if what == 'candidates':
        text = sys.argv[2]
        print([(e['text'], e['id']) for e in split(text)])
        for e in ranked(distribution(tok(text, add_special_tokens=False).input_ids), int(sys.argv[3]) if len(sys.argv) > 3 else 12):
            print(f"{e['rank']:3} {e['chance']:.4f} {e['score']:7.2f} {e['id']:7} {e['text']!r}")
        return
    if what == 'writing':
        data = {'source': source, 'prefix': split(PREFIX), 'tree': node(tok(PREFIX, add_special_tokens=False).input_ids, DEPTH, choices)}
    elif what in ('words', 'heat', 'looks'):
        data = {'source': source, **{'words': words, 'heat': heat, 'looks': looks}[what]()}
    else:
        data = {'source': source, **inside(PREFIX, ' is'), 'splits': {t: split(t) for t in ('is', ' is', ' newsletter', 'strawberry', ' strawberry')}}
    json.dump(data, sys.stdout, ensure_ascii=False, separators=(',', ':'))
    print()


if __name__ == '__main__':
    main()
