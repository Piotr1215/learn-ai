"""Compare one removed head across parcel orders.
Change SETTINGS to ("none", "3.3", "3.13") to switch off two heads in an earlier layer.
"""
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
import json
import os
from pathlib import Path

DATA = Path(os.environ.get("LEARN_AI_DATA", Path(__file__).resolve().parents[1] / "data"))
SETTINGS = ("none", "14.5", "14.7")
with Path(os.environ.get("LEARN_AI_SECOND", DATA / "second.json")).open(encoding="utf-8") as file:
    recording = json.load(file)

print("Recorded Qwen outputs; each removal starts from the same all-heads model.")
for order in recording["heads"][1:4]:
    print(f"\n{order['text']} ...")
    for setting in SETTINGS:
        if setting not in order["runs"]:
            raise SystemExit(f"No recording for {setting}. Choose from {sorted(order['runs'])}.")
        top = order["runs"][setting][0]
        label = "all heads on" if setting == "none" else f"head {setting} off"
        print(f"  {label:18} " + ", ".join(f"{x['text'].strip()}: {x['share']:.4f}" for x in top[:2]))
