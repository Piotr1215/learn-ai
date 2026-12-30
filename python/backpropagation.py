# /// script
# requires-python = ">=3.10"
# dependencies = ["torch==2.16.0", "numpy"]
# ///
"""Send the loss backwards through two weights.
Try changing the target from 5 to 4 and compare the slopes and the updated guess.
"""
import torch

torch.set_num_threads(1)
x = torch.tensor(2.0, dtype=torch.float64)
target = torch.tensor(5.0, dtype=torch.float64)
first = torch.tensor(3.0, dtype=torch.float64, requires_grad=True)
second = torch.tensor(0.5, dtype=torch.float64, requires_grad=True)

middle = x * first
guess = middle * second
loss = (guess - target) ** 2
loss.backward()
print(f"Before: middle {middle.item():.2f}, guess {guess.item():.2f}, squared loss {loss.item():.2f}")
print(f"Slopes: first {first.grad.item():.2f}, second {second.grad.item():.2f}")
with torch.no_grad():
    first -= 0.01 * first.grad
    second -= 0.01 * second.grad
    new_guess = x * first * second
    new_loss = (new_guess - target) ** 2
print(f"After one step: weights {first.item():.2f}, {second.item():.2f}; guess {new_guess.item():.3f}, loss {new_loss.item():.3f}")
# The lesson's new clue was not used for the step; its answer is 2.5 times the clue.
fresh_clue = torch.tensor(3.0, dtype=torch.float64)
fresh_target = 2.5 * fresh_clue
fresh_guess = fresh_clue * first * second
print(f"Fresh clue {fresh_clue.item():.0f}: guess {fresh_guess.item():.3f}, answer {fresh_target.item():.1f}, squared loss {((fresh_guess - fresh_target) ** 2).item():.3f}")
