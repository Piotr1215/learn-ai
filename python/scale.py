# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Share a training budget among graphics cards.
Try --cards 512 to see the time change while the total rental stays fixed.
"""
import argparse

parser = argparse.ArgumentParser()
parser.add_argument('--cards', type=int, default=1024)
args = parser.parse_args()
if args.cards < 1:
    parser.error('Choose at least one card.')
# The lesson's Olmo 3 reservation: 1,024 cards for about 56 days, including checks.
card_days = 1024 * 56
hourly_price = 2  # illustration, dollars per card
hours = 24 * card_days / args.cards
print(f'{args.cards:,} cards × {hours / 24:,.1f} days × 24 hours × ${hourly_price}/hour = ${args.cards * hours * hourly_price:,.0f}')
print('Illustration: perfect division of work and constant rental price, not a hardware speed prediction.')
