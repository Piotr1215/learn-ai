"""Search with recorded cosine scores.
Change THRESHOLDS to (0.15, 0.25) and see what else a search for a mug shows.
"""
# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy==2.2.6; python_version < '3.11'", "numpy==2.4.6; python_version >= '3.11'"]
# ///
import json
import os
from pathlib import Path

import numpy as np

DATA = Path(os.environ.get("LEARN_AI_DATA", Path(__file__).resolve().parents[1] / "data"))
THRESHOLDS = (0.25, 0.35)

with (DATA / "words.json").open(encoding="utf-8") as file:
    recording = json.load(file)
words = recording["words"]
# These cosine scores were recorded from the full model rows, not calculated
# from the twelve displayed values in "first".
scores = np.asarray(recording["alike"])


def search(query, candidates, threshold):
    row = scores[words.index(query)]
    ranked = sorted(((name, row[words.index(name)]) for name in candidates),
                    key=lambda item: item[1], reverse=True)
    print(f"\nSearch {query!r}, lowest score {threshold:.3f}")
    for name, score in ranked:
        print(f"  {name:10} {score:.3f}  {'shown' if score >= threshold else 'hidden'}")


print("Recorded Qwen cosine similarities. Similar use does not mean interchangeable.")
for threshold in THRESHOLDS:
    search("mug", ["cup", "coffee", "tea"], threshold)
    search("happy", ["sad", "tea", "cup"], threshold)
    search("Monday", ["Tuesday", "Sunday"], threshold)  # Fresh opening-times question.
