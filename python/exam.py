# /// script
# requires-python = ">=3.10"
# dependencies = ["torch==2.16.0", "numpy"]
# ///
"""Choose a repair sorter on validation examples, then try fresh work.
Try changing the training steps from 100 to 5 and compare both validation counts.
"""
import re
from _training import DATA, fit, predict, show

training = DATA["training"]
validation = DATA["unseen"]
fresh = DATA["shift"][0]
steps = 100
weights = fit(training, steps=steps)


def words(pair):
    text = " ".join((pair["a"][1], pair["b"][1], pair["a"][0], pair["b"][0])).lower()
    return set(re.findall(r"[a-z’]+", text))


def remembered(pair):
    """Repeat the label of the practised pair with the most words in common."""
    asked = words(pair)
    def similarity(example):
        known = words(example)
        return len(asked & known) / len(asked | known)
    return max(training, key=similarity)["onCall"]


def neuron(pair):
    return predict(weights, pair) >= 0.5


models = [("trained neuron", neuron), ("word-matching memory", remembered)]
scores = []
for name, model in models:
    practice = sum(model(pair) == pair["onCall"] for pair in training)
    correct = sum(model(pair) == pair["onCall"] for pair in validation)
    print(f"{name}: practice {practice}/{len(training)}, validation {correct}/{len(validation)}")
    scores.append(correct)
# A tie keeps the first model. Neither validation nor fresh labels trained either model.
chosen = max(range(len(models)), key=lambda i: scores[i])
name, model = models[chosen]
print(f"Chosen on validation: {name}")
print("Fresh first shift, held back until now:")
if chosen == 0:
    show(fresh, predict(weights, fresh))
else:
    print(f"{fresh['a'][0]} and {fresh['b'][0]}: model {'one' if model(fresh) else 'two'} repairs; team {'one' if fresh['onCall'] else 'two'}. {fresh['why']}")
