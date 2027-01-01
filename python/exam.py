# /// script
# requires-python = ">=3.11"
# dependencies = ["torch==2.16.0", "numpy==2.4.6"]
# ///
"""Train a small classifier and test it on the two questions.
Change add_questions to True. What can the model now do with the questions it never practised?
"""
import torch
from torch import nn

torch.set_num_threads(1)
add_questions = False
practice = [("the cat is", "purring"), ("the dog is", "barking")]
if add_questions:
    practice += [("is my cat", "purring"), ("is my dog", "barking")]
test = [("is the cat", "purring"), ("is the dog", "barking")]
assert not {line for line, _ in test} & {line for line, _ in practice}

# A small classifier gives each word its own weight at each position.
# The same word in a new position has a separate weight.
vocabulary = "the cat dog is my".split()
endings = ["purring", "barking"]


def inputs(rows):
    x = torch.zeros(len(rows), 3, len(vocabulary))
    for row, (line, _) in enumerate(rows):
        for slot, word in enumerate(line.split()):
            x[row, slot, vocabulary.index(word)] = 1
    return x.flatten(1)


model = nn.Linear(3 * len(vocabulary), 2, bias=False)
nn.init.zeros_(model.weight)
optimiser = torch.optim.SGD(model.parameters(), lr=0.3)
labels = torch.tensor([endings.index(word) for _, word in practice])
for _ in range(20):
    optimiser.zero_grad()
    loss = nn.functional.cross_entropy(model(inputs(practice)), labels)
    loss.backward()
    optimiser.step()

for name, lines in [("Practice", practice), ("Held out", test)]:
    print(name)
    for (line, target), scores in zip(lines, model(inputs(lines)).detach()):
        guess = "tie" if scores[0] == scores[1] else endings[int(scores.argmax())]
        print(f"  {line} ...   guessed {guess}, wanted {target}")
