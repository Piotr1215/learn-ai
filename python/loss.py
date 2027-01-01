# /// script
# requires-python = ">=3.11"
# dependencies = ["torch==2.16.0", "numpy==2.4.6"]
# ///
"""Compare two predictions for the missing word in “The cat is purring”.
Change 0.01 to 0.45. Which copy gets the smaller loss? Does either get the word right?
"""
import torch
import torch.nn.functional as F

# Two possible endings make it easy to check the arithmetic by hand.
# These are teaching examples. The browser exercise uses a full word list.
purring = torch.tensor([0.01, 0.40], dtype=torch.float64)
words = ["purring", "barking"]
probabilities = torch.stack((purring, 1 - purring), dim=1)
correct = torch.zeros(len(purring), dtype=torch.long)
losses = F.nll_loss(probabilities.log(), correct, reduction="none")
for name, row, loss in zip(("A", "B"), probabilities, losses):
    first = words[row.argmax().item()]
    print(f"Copy {name} chose {first}. Chance of purring {row[0].item():.1%}. Loss {loss.item():.4f}")
if losses[0] == losses[1]:
    print("Both copies have the same loss.")
else:
    best = ("A", "B")[losses.argmin().item()]
    print(f"Copy {best} gave the word in the training line more chance.")
