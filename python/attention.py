"""Compare two recorded attention rows.
Change SPOTS to (3, 6) to look back from “ready” and from “shop”.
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
SPOTS = (2, 7)  # The first and second "is" in the same recorded note.
with (DATA / "looks.json").open(encoding="utf-8") as file:
    recorded = json.load(file)
tokens = recorded["tokens"]
print(f"Qwen layer {recorded['layer']}, head {recorded['head']}; recorded shares (rounded).")
for position in SPOTS:
    shares = np.asarray(recorded["shares"][position])
    uniform = np.full(len(shares), 1 / len(shares))
    print(f"\n{''.join(t['text'] for t in tokens[:position + 1])}")
    print("source             recorded  equal share")
    for token, actual, equal in zip(tokens, shares, uniform):
        print(f"{token['text'].strip() or '[space]':18} {actual:8.3f}  {equal:11.3f}")
    print(f"largest recorded share: {tokens[int(np.argmax(shares))]['text'].strip()}")
