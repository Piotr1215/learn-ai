# /// script
# dependencies = ["transformers==5.27.1"]
# ///
"""Turn the file from lesson 5 into model inputs, one page at a time.

    uv run prepare.py training.jsonl > inputs.jsonl

The first run downloads Qwen's tokenizer. No model weights or GPU are needed.
For the course preview run from the checkout root:

    uv run tools/prepare.py --example > data/pickup.json
"""
import argparse
import json
from pathlib import Path

from transformers import AutoTokenizer

MODEL = 'Qwen/Qwen3-0.6B'
REVISION = 'c1899de289a04d12100db370d81485cdf75e47ca'


def pages(path):
    with path.open(encoding='utf-8') as file:
        for index, line in enumerate(file, 1):
            row = json.loads(line)
            if not isinstance(row, dict) or not isinstance(row.get('text'), str) or not row['text'].strip():
                raise ValueError(f'Line {index} needs a nonempty text field.')
            yield row['text']


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', nargs='?', type=Path, default=Path('training.jsonl'))
    parser.add_argument('--example', action='store_true', help='Record the cleaned pickup notice.')
    args = parser.parse_args()
    tokenizer = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
    if args.example:
        data = Path(__file__).resolve().parents[1] / 'data' / 'crawl.json'
        notice = next(p for p in json.loads(data.read_text(encoding='utf-8'))['pages'] if p['id'] == 'pickup')
        text = '\n'.join(line for line in notice['text'].splitlines() if '|' not in line)
        ids = tokenizer.encode(text, add_special_tokens=False)
        pieces = [tokenizer.decode([i]) for i in ids]
        assert ''.join(pieces) == text
        print(json.dumps(dict(model=MODEL, revision=REVISION, text=text, pieces=pieces, input_ids=ids), indent=2))
        return
    for text in pages(args.file):
        # Only the field value goes in. No chat prompt, tags or page titles.
        ids = tokenizer.encode(text, add_special_tokens=False)
        print(json.dumps({'input_ids': ids}))


if __name__ == '__main__':
    main()
