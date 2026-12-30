"""Compare temperatures using the same recorded tickets.
Change TEMPERATURES to (0.25, 1.25) to compare a cool draw with a hot one.
"""
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
import json
import os
from pathlib import Path

DATA = Path(os.environ.get("LEARN_AI_DATA", Path(__file__).resolve().parents[1] / "data"))
TEMPERATURES = (0.0, 0.5, 1.0)
with (DATA / "draws.json").open(encoding="utf-8") as file:
    recording = json.load(file)
print("Same prompt and tickets; recorded Qwen outputs, not a new model run.")
print(recording["text"])
recorded = {item["temperature"]: item for item in recording["draws"]}
for temperature in TEMPERATURES:
    if temperature not in recorded:
        raise SystemExit(f"No recording at temperature {temperature}. Choose from {sorted(recorded)}.")
    row = recorded[temperature]
    print(f"\nTemperature {temperature}; shown first-piece shares:")
    for item in row["strip"]:
        print(f"  {item['text'].strip():12} {item['share']:.4f}")
    print("  Other pieces may have remaining probability; shares are rounded.")
    for ticket, answer in zip(recording["tickets"], row["asks"]):
        cumulative = 0.0
        shown_pick = None
        for item in row["strip"]:
            cumulative += item["share"]
            if ticket < cumulative:
                shown_pick = item["text"].strip()
                break
        calculated = shown_pick if shown_pick is not None else "outside shown pieces"
        print(f"  ticket {ticket:.4f} -> {calculated!r} from shown shares; "
              f"recorded: {answer['word'].strip()!r}; {answer['text'].strip()}")
