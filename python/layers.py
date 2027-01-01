"""Test a shortcut through recorded model layers.
Change EXIT from 26 to 20 and count how many guesses still change.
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
EXIT = 26
with Path(os.environ.get("LEARN_AI_SECOND", DATA / "second.json")).open(encoding="utf-8") as file:
    groups = json.load(file)["exits"]

print("Recorded Qwen guesses. A changed guess is not necessarily a worse guess.")
for name in ("first", "later"):
    notes = groups[name]
    last = len(notes[0]["layers"]) - 1
    if not 0 <= EXIT <= last:
        raise ValueError(f"EXIT must be between 0 and {last}")
    changes = []
    print(f"\n{name.title()} notes, stop after {EXIT} of {last} layers")
    for note in notes:
        early, finished = note["layers"][EXIT], note["layers"][last]
        changes.append(early["text"] != finished["text"])
        print(f"  {note['text']} ... {early['text'].strip()!r} / finished {finished['text'].strip()!r}")
    print(f"  changed: {np.count_nonzero(changes)} of {len(notes)}")
