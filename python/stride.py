# /// script
# requires-python = ">=3.10"
# dependencies = ["torch==2.16.0", "numpy"]
# ///
"""Compare learning rates on the same repair examples.
Try changing the training steps from 3 to 100 and compare the same starting weights.
"""
from _training import DATA, fit, loss_for, tensors

pairs = DATA["training"]
x, y = tensors(pairs)
steps = 3
for rate in (0.05, 1.0, 10.0):
    weights = fit(pairs, steps=steps, rate=rate)
    print(f"Rate {rate:g}, after {steps} steps: average loss {loss_for(weights, x, y).item():.3f}")
print("Each run starts with four zero weights and sees the same eight pairs.")
