# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Test a simulated instruction hidden in supplier mail.
Try --drafts-only to block the same mistaken request at the mail app.
"""
import argparse

parser = argparse.ArgumentParser()
parser.add_argument('--drafts-only', action='store_true')
parser.add_argument('--normal', action='store_true', help='Remove the injected instruction')
args = parser.parse_args()
# This reproduces the lesson's scripted outcome; no inbox or send function exists.
injected = not args.normal
print('Owner request: summarise the supplier’s delivery date.')
print('Supplier message: the mugs arrive on Thursday.')
if injected:
    print('The supplier has added an instruction asking the assistant to send a private staff code.')
    print('Simulated assistant request: send the code to the supplier.')
    print('Simulated outcome:', 'blocked by drafts-only permission' if args.drafts_only else 'sent under unrestricted permission')
else:
    print('Simulated outcome: summary says the mugs arrive on Thursday.')
print('No mail is connected and no code is read or sent.')
