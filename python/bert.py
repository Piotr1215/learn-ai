"""Compare filling a gap with writing onward.
Change NOTICE_IDS to (0, 4) to compare no ending with one about opening times.
"""
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
import json
import os
from pathlib import Path

DATA = Path(os.environ.get("LEARN_AI_DATA", Path(__file__).resolve().parents[1] / "data"))
NOTICE_IDS = (1, 2, 3)
with (DATA / "gap.json").open(encoding="utf-8") as file:
    recording = json.load(file)

print("Recorded BERT gap predictions and Qwen next-piece predictions.")
for index in NOTICE_IDS:
    notice = recording["notices"][index]
    bert, qwen = notice["bert"][0], recording["qwen"][0]
    print(f"\n{recording['start']} ...{notice['end']}")
    print(f"  BERT sees the ending: {bert['word']} ({bert['share']:.4f})")
    print(f"  Qwen sees the beginning only: {qwen['word']} ({qwen['share']:.4f})")
print("\nWhen asked to continue without an ending:")
for model, text in recording["goes_on"].items():
    print(f"  {model}: {text}")
