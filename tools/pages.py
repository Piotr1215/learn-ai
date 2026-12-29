"""Make the same reading order as grow.py without copying the notes.

    python3 tools/pages.py > data/pages.json
"""
import json
import random
from pathlib import Path

notes = (Path(__file__).parent / 'library.txt').read_text().splitlines()
order = [i for i, line in enumerate(notes) if line]
random.Random(7).shuffle(order)
print(json.dumps(order[len(order) // 20:], separators=(',', ':')))
