# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Compare a list of words with a look back.
Try --broken handle to see what changes in the list and in the look back.
"""
import argparse
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--broken", default="lid", help="what is broken in the second message")
args = parser.parse_args()
messages = [
    "The mug is broken and the lid is whole.",
    f"The {args.broken} is broken and the mug is whole.",
]
things = {"mug", "lid", args.broken}


def words(text):
    return re.findall(r"[^\W_]+", text.lower())


def look_back(text):
    """Go back from "broken" to the nearest thing. A transformer learns this; here it is a rule."""
    row = words(text)
    if "broken" not in row:
        return None
    before = [word for word in row[: row.index("broken")] if word in things]
    return before[-1] if before else None


lists = [sorted(words(text)) for text in messages]
for text, row in zip(messages, lists):
    print(text)
    print("  as a list of words:", " ".join(row))
    print("  looking back from broken:", look_back(text) or "nothing found")
if len(lists) > 1:
    print("The lists are the same." if all(row == lists[0] for row in lists) else "The lists differ.")
