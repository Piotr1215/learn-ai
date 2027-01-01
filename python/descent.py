# /// script
# requires-python = ">=3.11"
# dependencies = ["torch==2.16.0", "numpy==2.4.6"]
# ///
"""Choose which way to move one weight for “purring”.
Try changing the signal from 1.0 to -1.0. Which direction helps now?
"""
import torch

# The rest of the model has already turned “The cat is” into a signal.
# Only two endings compete in this small example.
signal = 1.0
weight = torch.tensor(0.0, dtype=torch.float64, requires_grad=True)
target = torch.tensor(1)  # index 1 is purring


def loss_for(w):
    scores = torch.stack([w.new_tensor(1.0), w * signal])  # barking, purring
    return torch.nn.functional.cross_entropy(scores, target)


for change in (-0.05, 0, 0.05):
    print(f"Try weight {weight.item() + change:+.2f}, loss {loss_for(weight + change).item():.5f}")
loss = loss_for(weight)
loss.backward()
print(f"Slope at the original weight: {weight.grad.item():+.4f}")
with torch.no_grad():
    weight -= 0.05 * weight.grad
    print(f"After one step: weight {weight.item():+.4f}, loss {loss_for(weight).item():.5f}")
