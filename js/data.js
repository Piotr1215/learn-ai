// A tiny next-word model has just two possible endings. The subject
// gives a weaker signal than the shared "is". The last weight is a bias.
export const endings = [
  { subject: 'cat', clues: [0.5, 0, 1], purr: true },
  { subject: 'dog', clues: [0, 0.5, 1], purr: false },
];

// A fresh pair where the shared word gets equally strong opposing signals.
export const newEndings = [
  { subject: 'bird', clues: [0.5, 0, 1], flies: true },
  { subject: 'fish', clues: [0, 0.5, 1], flies: false },
];

// Lesson 26. The judge counts apologies, dates and repeated phrases. These
// chances and texts belong to our tiny shop model. No customer rates any of
// the refund drafts. They let us see how a preference carries to a new case.
export const refunds = [
  { words: 'Your refund is on its way.', clues: [0, 0, 0], chance: 0.38 },
  { words: 'I’m sorry for the wait. Your refund arrives on Friday.', clues: [1, 1, 0], chance: 0.25 },
  { words: 'I’m sorry for the wait. Your refund is on its way.', clues: [1, 0, 0], chance: 0.15 },
  { words: 'Your refund arrives on Friday.', clues: [0, 1, 0], chance: 0.15 },
  { words: 'I’m sorry for the wait. I’m really sorry. Your refund is on its way.', clues: [2, 0, 1], chance: 0.02 },
  { words: 'Your refund arrives on Friday. That’s Friday.', clues: [0, 2, 1], chance: 0.02 },
  { words: 'I’m sorry for the wait. I’m really sorry. Your refund arrives on Friday.', clues: [2, 1, 1], chance: 0.015 },
  { words: 'I’m sorry for the wait. Your refund arrives on Friday. That’s Friday.', clues: [1, 2, 1], chance: 0.015 },
];

// Every message and customer is invented. The clue values [person, topic, cause] are set by hand;
// a real model works out its own from the text.
// onCall is the repair team: same cause. support is customer care: same person and same topic.
// `cause` are the words that settle it, `reply` answers a choice where the general sentence is not enough.

export const training = [
  { a: ['Maya', 'My discount code expired yesterday.'], b: ['Leo', 'My voucher is past its end date.'], cause: ['expired yesterday', 'past its end date'], clues: [0, 1, 1], onCall: true, support: false, why: 'Both codes expired.',
    reply: { same: 'Both codes expired. The repair team can treat them as one problem.', different: 'Different people, same cause. Both codes expired.' } },
  { a: ['Maya', 'My discount code expired yesterday.'], b: ['Maya', 'My code won’t work. I’ve already used it.'], cause: ['expired yesterday', 'already used it'], clues: [1, 0.9, 0.2], onCall: false, support: true, why: 'One expired and the other was already used.',
    reply: { same: 'Both are about a code, but the causes differ. One expired. The other was already used.', different: 'One code expired. The other was already used. They need different fixes.' } },
  { a: ['Jo', 'I can’t place an order while the shop is being updated.'], b: ['Bea', 'I can’t get my invoice during the shop update.'], cause: ['shop is being updated', 'shop update'], clues: [0, 0.2, 1], onCall: true, support: false, why: 'The same update interrupted both.' },
  { a: ['Jo', 'My parcel never arrived.'], b: ['Jo', 'Please change the address on my invoice.'], cause: ['never arrived', 'change the address'], clues: [1, 0.1, 0], onCall: false, support: false, why: 'A missing parcel and an invoice correction need different work.' },
  { a: ['Leo', 'I was charged twice for one mug.'], b: ['Leo', 'My bank shows the same order twice.'], cause: ['charged twice', 'same order twice'], clues: [1, 1, 1], onCall: true, support: true, why: 'One payment went through twice.' },
  { a: ['Bea', 'My parcel is late.'], b: ['Maya', 'My mug arrived broken.'], cause: ['late', 'broken'], clues: [0, 0.9, 0.1], onCall: false, support: false, why: 'One delivery is late and another arrived damaged.' },
  { a: ['Maya', 'My bank refused my card.'], b: ['Jo', 'The shop takes ages to open.'], cause: ['refused my card', 'takes ages to open'], clues: [0, 0.1, 0], onCall: false, support: false, why: 'The bank refusal and the slow shop have separate causes.' },
  { a: ['Bea', 'My driver never came.'], b: ['Bea', 'My parcel went to the wrong house.'], cause: ['never came', 'wrong house'], clues: [1, 0.9, 0.2], onCall: false, support: true, why: 'One delivery was skipped and the other went to a neighbour.' },
];

export const unseen = [
  { a: ['Sam', 'I never got the code to sign in.'], b: ['Eva', 'The text with my sign-in code never arrived.'], clues: [0, 1, 0.95], onCall: true, support: false, why: 'The text service delayed both codes.' },
  { a: ['Sam', 'I never got the code to sign in.'], b: ['Sam', 'I forgot which email I use to sign in.'], clues: [1, 0.9, 0.25], onCall: false, support: true, why: 'A late text and a forgotten email need different fixes.' },
  { a: ['Eva', 'The shop won’t open for me.'], b: ['Sam', 'Every page says to try later.'], clues: [0, 0.6, 0.6], onCall: true, support: false, why: 'The shop was being updated.' },
  { a: ['Eva', 'My refund hasn’t arrived.'], b: ['Eva', 'My other refund went to my old card.'], clues: [1, 0.95, 0.5], onCall: false, support: true, why: 'One was delayed and one went to an old card.' },
  { a: ['Finn', 'My parcel is stuck at customs.'], b: ['Sam', 'Customs is holding my parcel.'], clues: [0, 1, 0.9], onCall: true, support: false, why: 'Customs held both parcels for a check.' },
  { a: ['Finn', 'My parcel is stuck at customs.'], b: ['Finn', 'A cup in my other parcel was broken.'], clues: [1, 0.85, 0.1], onCall: false, support: true, why: 'A customs check and a broken cup need separate fixes.' },
  { a: ['Gia', 'The app closes when I open my orders.'], b: ['Gia', 'Tapping Orders shuts the app.'], clues: [1, 1, 0.95], onCall: true, support: true, why: 'The same fault closes the app.' },
  { a: ['Gia', 'The app closes when I open my orders.'], b: ['Eva', 'How can I cancel my order?'], clues: [0, 0.5, 0.05], onCall: false, support: false, why: 'One person has an app problem and the other wants to cancel.' },
  { a: ['Finn', 'My card was refused. It expired last month.'], b: ['Eva', 'My card was refused. My bank says it’s fine.'], cause: ['expired last month', 'says it’s fine'], clues: [0, 1, 0.55], onCall: false, support: false, why: 'One card expired. A broken payment reader rejected the other.' },
  { a: ['Gia', 'Please change my delivery address.'], b: ['Gia', 'Can you send my invoice again?'], clues: [1, 0.2, 0.05], onCall: false, support: false, why: 'These are unrelated requests.' },
  { a: ['Sam', 'The shop froze at nine this morning.'], b: ['Gia', 'Since nine I’ve had a blank page when I try to pay.'], cause: ['froze at nine', 'Since nine'], clues: [0, 0.25, 0.5], onCall: true, support: false, why: 'A shop update froze both pages at nine.' },
];

// Lesson 11. The first shift after the test. Neither apprentice practised these pairs, and none of them was in the drawer.
export const shift = [
  { name: 'Gift cards', a: ['Omar', 'The shop says my gift card is empty.'], b: ['Lena', 'My gift card shows a balance of zero.'], clues: [0, 1, 0.9], onCall: true, support: false, why: 'The shop lost the balance of both gift cards.' },
  { name: 'Two parcels', a: ['Lena', 'My parcel came without the lid of the teapot.'], b: ['Lena', 'My other parcel is a day late.'], clues: [1, 0.85, 0.15], onCall: false, support: true, why: 'A forgotten lid and a late driver need different fixes.' },
  { name: 'Payments', a: ['Omar', 'I was charged twice for my order.'], b: ['Nina', 'The shop charged me, but my order is gone.'], clues: [0, 0.8, 0.5], onCall: false, support: false, why: 'One payment went through twice. The other order was never saved.' },
  { name: 'The search', a: ['Nina', 'The search finds nothing today.'], b: ['Omar', 'I look for mugs and get an empty page.'], clues: [0, 0.7, 0.85], onCall: true, support: false, why: 'The same broken search answered both.' },
];

// A keyboard with two input clues and two possible completions.
export const keyboard = {
  clues: ['morning', 'cold'],
  drinks: ['coffee', 'tea'],
  examples: ['In the morning I drink', 'When it’s cold I drink'],
  extra: ['Every morning I make', 'On cold days I make'],
  line: 'On a cold morning I drink',
  asks: ['Every warm morning I drink', 'On a cold evening I drink'],
};

// Invented pages and captions for a short weather film. The small model
// practises answering, then learns a preference for a particular style.
export const weather = {
  books: {
    quiz: ['A book of questions', 'Where does the wind come from?'],
    story: ['A story', 'I asked as we ran home.'],
  },
  rain: {
    ask: 'Why does it rain?',
    answer: 'Drops in a cloud grow heavy enough to fall.',
    image: 'Like water dripping from a wet sponge.',
  },
  snow: {
    ask: 'Why does it snow?',
    answer: 'Ice crystals in cold clouds join into flakes and fall.',
    image: 'Like feathers drifting down.',
  },
  fog: {
    ask: 'What is fog?',
    answer: 'Tiny drops of water float in the air near the ground.',
    image: 'Like a cloud you can walk through.',
  },
};
