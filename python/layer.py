# /// script
# requires-python = ">=3.10"
# dependencies = ["torch==2.16.0", "numpy"]
# ///
"""Use two layers to check a gift wrapping request.
Try changing the single neuron's bias from -0.5 to -1.5 and see which orders the neuron skips.
"""
import torch
from _training import DATA

customers = DATA["customers"]
x = torch.tensor([[c["paper"], c["bag"]] for c in customers], dtype=torch.float64)
# The single neuron says yes when its sum is above zero.
single_bias = -0.5
single = (x @ torch.tensor([1.0, 1.0], dtype=torch.float64) + single_bias) > 0
# Hidden helpers answer "at least one?" and "both?"; the final neuron combines them.
hidden = (x @ torch.tensor([[1.0, 1.0], [1.0, 1.0]], dtype=torch.float64)
          + torch.tensor([-0.5, -1.5], dtype=torch.float64)) > 0
layered = (hidden.to(torch.float64) @ torch.tensor([1.0, -2.0], dtype=torch.float64) - 0.5) > 0
for customer, first, second in zip(customers, single, layered):
    print(f"Paper {customer['paper']}, bag {customer['bag']}: should start {customer['wrap']}, single {first.item()}, two layers {second.item()}")
