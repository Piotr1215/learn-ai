# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Check a replacement rule on customer mail.
Try --phrase handle to see who gets an unnecessary offer.
"""
import argparse
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--phrase", default="snapped off")
args = parser.parse_args()
mail = [
    ("My mug is broken.", True),
    ("The handle snapped off.", True),
    ("My mug’s handle snapped off in the parcel.", True),
    ("How do I get the sticker off the handle?", False),
    ("The handle cracked.", True),
    ("The mug is unbroken.", False),
]


def words(text):
    return re.findall(r"[^\W_]+", text.lower())


def contains(text, phrase):
    parts, target = words(text), words(phrase)
    return bool(target) and any(parts[i:i + len(target)] == target for i in range(len(parts)))


for message, needed in mail:
    offer = contains(message, "broken") or contains(message, args.phrase)
    result = "Offer a mug" if offer else "No offer"
    check = "OK" if offer == needed else "Unneeded replacement" if offer else "Missed complaint"
    print(f"{message} → {result} ({check})")
