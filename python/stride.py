# /// script
# requires-python = ">=3.11"
# dependencies = ["torch==2.16.0", "numpy==2.4.6"]
# ///
"""Compare rates on the cat and dog lines.
Try changing the number of steps from 2 to 20. Does the same rate still win?
"""
import torch

torch.set_num_threads(1)
steps = 2
# The shared clue has the same effect on both lines.
# The animal clue pushes in opposite directions.
lines = torch.tensor([[4.0, 1.0], [4.0, -1.0]], dtype=torch.float64)
purring = torch.tensor([1.0, 0.0], dtype=torch.float64)
for rate in (0.001, 0.1, 1.5):
    weights = torch.tensor([-0.5, 0.0], dtype=torch.float64, requires_grad=True)
    print(f"Rate {rate}")
    for step in range(steps + 1):
        scores = lines @ weights
        loss = torch.nn.functional.binary_cross_entropy_with_logits(scores, purring)
        cat, dog = torch.sigmoid(scores.detach()).tolist()
        print(f"Step {step}, loss {loss.item():.4f}, cat purrs {cat:.1%}, dog barks {1-dog:.1%}")
        if step < steps:
            loss.backward()
            with torch.no_grad():
                weights -= rate * weights.grad
                weights.grad.zero_()
