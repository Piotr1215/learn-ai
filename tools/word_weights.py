# /// script
# dependencies = ["torch==2.16.0", "transformers==5.27.1"]
# ///
"""Record two single-weight experiments for lesson 2.

    uv run tools/word_weights.py > data/wordweights.json

Runs on CPU. The model and tokenizer are downloaded once. No chat template,
sampling, training or permanent model edits. Each trial starts from the same
weights. We deliberately select a positive and a negative contribution to
one word's score, not random entries or representative changes.
"""
import json

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL = 'Qwen/Qwen3-0.6B'
REVISION = 'c1899de289a04d12100db370d81485cdf75e47ca'
WORD = ' Paris'
LINES = ['The Eiffel Tower is in', 'The capital of France is',
         'The Eiffel Tower is located in', 'The capital of France is the city of']


@torch.inference_mode()
def record():
    torch.set_num_threads(3)
    transformers.logging.set_verbosity_error()
    tokenizer = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
    model = AutoModelForCausalLM.from_pretrained(
        MODEL, revision=REVISION, dtype=torch.float32, attn_implementation='eager').eval()
    (word,) = tokenizer.encode(WORD, add_special_tokens=False)
    table = model.get_output_embeddings().weight
    assert model.get_input_embeddings().weight is table
    row = table[word]
    prompts = [tokenizer(text, return_tensors='pt', add_special_tokens=False) for text in LINES]
    # None of the prompts contains the piece we change. With tied tables,
    # this matters: changing the row affects only the output calculation.
    assert all(word not in prompt.input_ids for prompt in prompts)
    hidden = [model.model(**prompt).last_hidden_state[0, -1] for prompt in prompts]
    impact = hidden[0] * row
    indices = [int(impact.argmax()), int(impact.argmin())]
    original = row.clone()

    def prediction(prompt):
        scores = model(**prompt).logits[0, -1].double()
        probs = scores.softmax(-1)
        winner = int(probs.argmax())
        return dict(first=tokenizer.decode([winner]), chance=float(probs[word]),
                    best=float(probs[winner]), score=float(scores[word]))

    baseline = [prediction(prompt) for prompt in prompts]
    edits = []
    for index in indices:
        row[index] = 0
        changed = [prediction(prompt) for prompt in prompts]
        row.copy_(original)
        edits.append(dict(index=index, weights=original[index - 2:index + 3].tolist(),
                          inputs=[float(x[index]) for x in hidden], changed=changed))
    restored = [prediction(prompt) for prompt in prompts]
    assert baseline == restored
    return dict(model=MODEL, revision=REVISION, word=WORD, id=word, width=len(row),
                lines=LINES, baseline=baseline, edits=edits, restored=restored)


if __name__ == '__main__':
    print(json.dumps(record(), ensure_ascii=False, indent=2))
