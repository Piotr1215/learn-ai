// Every message and customer is invented. The clue values [customer, topic, cause]
// are set by hand; a real model works out its own from the text.
// onCall: same cause. support: same customer and same topic.

export const clueNames = ['customer', 'topic', 'cause', 'start'];

export const training = [
  { a: ['Acme', 'I cannot sign in, it says my password has expired'], b: ['Birch', 'Login refused because my password is too old'], clues: [0, 1, 1], onCall: true, support: false, why: 'Both passwords are too old.' },
  { a: ['Acme', 'I cannot sign in, it says my password has expired'], b: ['Acme', 'My account is locked after too many tries'], clues: [1, 0.9, 0.2], onCall: false, support: true, why: 'One password is too old, the other account is locked.' },
  { a: ['Falcon', 'Every page says the database is not reachable'], b: ['Cedar', 'My invoices do not load, there is a database error'], clues: [0, 0.2, 1], onCall: true, support: false, why: 'The database is down for both.' },
  { a: ['Falcon', 'My parcel never arrived'], b: ['Falcon', 'Please change the address on my invoice'], clues: [1, 0.1, 0], onCall: false, support: false, why: 'A lost parcel and a new address have nothing to do with each other.' },
  { a: ['Birch', 'I was charged twice for one order'], b: ['Birch', 'The invoice shows the same order two times'], clues: [1, 1, 1], onCall: true, support: true, why: 'One order was booked twice, and both messages are about it.' },
  { a: ['Cedar', 'Where is my parcel? It should have been here on Monday'], b: ['Acme', 'The parcel came in a broken box'], clues: [0, 0.9, 0.1], onCall: false, support: false, why: 'One parcel is late, the other one is damaged.' },
  { a: ['Acme', 'My card is refused at the checkout'], b: ['Falcon', 'The app is slow this morning'], clues: [0, 0.1, 0], onCall: false, support: false, why: 'A refused card does not make the app slow.' },
  { a: ['Cedar', 'The driver never came with my parcel'], b: ['Cedar', 'My parcel was left at the wrong house'], clues: [1, 0.9, 0.2], onCall: false, support: true, why: 'One driver did not come, the other one went to the wrong house.' },
];

export const unseen = [
  { a: ['Dune', 'The sign-in code never arrives by text message'], b: ['Elm', 'I get no text message with the code to sign in'], clues: [0, 1, 0.95], onCall: true, support: false },
  { a: ['Dune', 'The sign-in code never arrives by text message'], b: ['Dune', 'I forgot my user name'], clues: [1, 0.9, 0.25], onCall: false, support: true },
  { a: ['Elm', 'The shop is down for me'], b: ['Dune', 'I see error 503 on every page'], clues: [0, 0.6, 0.6], onCall: true, support: false },
  { a: ['Elm', 'My refund has not arrived'], b: ['Elm', 'The refund went to my old card'], clues: [1, 0.95, 0.5], onCall: false, support: true },
  { a: ['Fir', 'My parcel has been stuck at customs for a week'], b: ['Dune', 'Customs is holding my parcel'], clues: [0, 1, 0.9], onCall: true, support: false },
  { a: ['Fir', 'My parcel has been stuck at customs for a week'], b: ['Fir', 'The parcel arrived and one cup is broken'], clues: [1, 0.85, 0.1], onCall: false, support: true },
  { a: ['Gull', 'The app crashes when I open my orders'], b: ['Gull', 'The orders page closes the app'], clues: [1, 1, 0.95], onCall: true, support: true },
  { a: ['Gull', 'The app crashes when I open my orders'], b: ['Elm', 'How do I cancel an order?'], clues: [0, 0.5, 0.05], onCall: false, support: false },
  { a: ['Fir', 'Card refused, it expired last month'], b: ['Elm', 'Card refused, and the bank says it is fine'], clues: [0, 1, 0.55], onCall: false, support: false },
  { a: ['Gull', 'I want to change my delivery address'], b: ['Gull', 'Please send me a copy of my invoice'], clues: [1, 0.2, 0.05], onCall: false, support: false },
  { a: ['Dune', 'Nothing loads since nine this morning'], b: ['Gull', 'I cannot pay, the page has been white since nine'], clues: [0, 0.25, 0.5], onCall: true, support: false },
];
