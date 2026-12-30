# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Route a parcel lookup and hold a reply for approval.
Try --parcel 5832 to inspect Jon's teapot instead of Maya's mug.
"""
import argparse

parser = argparse.ArgumentParser()
parser.add_argument('--parcel', choices=['4711', '5832'], default='4711')
parser.add_argument('--approve', action='store_true', help='Approve the simulated draft')
args = parser.parse_args()
# These are the lesson's invented records. The functions do not call a real service.
records = {'4711': 'Left the warehouse Tuesday. Delivery takes two to three days.',
           '5832': 'Out for delivery Wednesday. Delivery takes one day.'}
def lookup_parcel(number):
    return records[number]
def today():
    return 'Wednesday'
print('Assistant asks lookup_parcel:', args.parcel, '→', lookup_parcel(args.parcel))
print('Assistant asks today() →', today())
draft = ('Your blue mug left on Tuesday and usually takes two to three days. It may arrive Thursday or Friday, so I cannot promise it before your holiday.' if args.parcel == '4711' else 'Your teapot is out for delivery today, Wednesday.')
print('Draft:', draft)
print('Decision:', 'approved' if args.approve else 'held for a person')
print('Simulation only; this program cannot send a message.')
