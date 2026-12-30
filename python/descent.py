# /// script
# requires-python = ">=3.10"
# dependencies = ["torch==2.16.0", "numpy"]
# ///
"""Use slopes to train the repair sorter.
Try changing the training steps from 1 to 100 and check the fresh repairs.
"""
import torch
from _training import DATA, fit, loss_for, predict, show, tensors

pairs = DATA["training"]
x, y = tensors(pairs)
weights = torch.zeros(4, dtype=torch.float64, requires_grad=True)
loss = loss_for(weights, x, y)
loss.backward()
print(f"Starting average loss: {loss.item():.3f}")
for name, slope in zip(("same person", "same topic", "same cause", "starting lean"), weights.grad):
    print(f"Slope for {name}: {slope.item():+.4f}; first update: {-slope.item():+.4f}")
steps = 1
trained = fit(pairs, steps=steps)
print(f"Steps taken: {steps}. Loss {loss_for(trained, x, y).item():.3f}; weights {[round(w, 3) for w in trained.tolist()]}")
for pair in (DATA["unseen"][6], DATA["unseen"][3]):
    show(pair, predict(trained, pair))
