# /// script
# requires-python = ">=3.11"
# dependencies = ["torch==2.16.0", "numpy==2.4.6"]
# ///
"""Work back from “purring” to three weights.
Try changing the target from 1 to 0. Follow the three slopes before the optimiser takes a step.
"""
import torch

target = 1  # 0 barking, 1 purring
clue = torch.tensor(2.0, requires_grad=True)
endings = torch.tensor([0.5, 0.1], requires_grad=True)
optimiser = torch.optim.SGD([clue, endings], lr=0.05)


def forward():
    scores = clue * endings
    return torch.nn.functional.cross_entropy(scores, torch.tensor(target))


def show(label):
    print(label, "weights for cat, barking, purring", clue.item(), *endings.tolist())


loss = forward()
print("Loss before training", loss.item())
show("Before the backward pass")
loss.backward()
print("Slopes", clue.grad.item(), *endings.grad.tolist())
show("After the backward pass")
# The earlier weight received a contribution from each ending.
parts = endings.grad * endings.detach() / clue.detach()
print("Contributions to the slope for cat", *parts.tolist())
torch.testing.assert_close(clue.grad, parts.sum())
optimiser.step()
show("After the optimiser step")
print("Loss after training", forward().item())
