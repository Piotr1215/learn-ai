# /// script
# requires-python = ">=3.10"
# dependencies = ["torch==2.16.0", "numpy"]
# ///
"""Teach a repair sorter with a neuron.
Try changing clue from 2 (same cause) to 0 (same person), then compare the fresh requests.
"""
from _training import DATA, fit, predict, show

# The first two messages are labelled by the repair team, not by the model.
examples = DATA["training"][:2]
clue = 2
weights = fit(examples, steps=60, clue=clue)
print("Weights after 60 steps:", [round(w, 3) for w in weights.tolist()])
for pair in examples:
    print("Training label:", "one repair" if pair["onCall"] else "two repairs", "-", pair["why"])
print("Fresh requests, never used in training:")
for pair in (DATA["unseen"][6], DATA["unseen"][3]):
    show(pair, predict(weights, pair, clue))
