// Part 4. Inside a language model. The numbers come from data/inside.json and data/answers.json (Qwen3 0.6B and BERT).
export const rows = {
  slug: 'rows',
  title: 'A place for every word',
  question: 'How can a number say what a word means?',
  where: ['We know how a network learns. Now we give it language. The text is cut into pieces, and every piece has a number, but that number is only a place in a list. Number 374 isn’t “more” than number 285. And the counting sheet had shown us what is missing: a way to say that a mug and a cup are alike.'],
  idea: ['The apprentice hangs a map on the wall of the shop. Every word gets a pin. Words that turn up in the same kind of sentences move closer together, a little with every page. After a few thousand pages, “mug” hangs beside “cup”, and “invoice” hangs far away, near “payment”. Nobody told the apprentice where the pins belong.'],
  task: 'Open the row of “shop”. Then guess which of three words is closest to it, and measure.',
  done: 'You have measured how alike two words are.',
  happened: [
    'A place on a flat map takes two numbers, one for across and one for up. A model uses many more. In Qwen3 0.6B every piece has a row of 1,024 numbers. Nobody can draw that, but it works in the same way: two rows that are alike belong to words that are used in a similar way. Such a row is called an embedding.',
    'All rows together form a large table with a line for each piece in the list. The number of the token says which line to read. That is all the token number is for.',
    'Where do the 1,024 numbers come from? They are weights like all the others. At the beginning they are random. Then the guesses are wrong, the blame comes back through the network, and in the end it reaches the table. If the model would have guessed better with “mug” a bit closer to “cup”, then both move a bit.',
    'You compared rows with a simple calculation: multiply the first number of one row with the first of the other, the second with the second, and so on, and add everything up. The more alike the rows, the larger the result. For “shop” and “store” it is 0.378, for “shop” and “banana” 0.065. Remember this calculation. The model uses it in several places.',
    'A single number in the row has no name. There is no column for “has to do with money”. People have found directions in this space that mean something, but the meaning is spread over many numbers.',
    'One thing the table cannot do. “Is” appears twice in our note, and both times it gets the same row. A word like “bank” has one row, whether we talk about money or a river. The row says what a word is like in general. What it means here depends on its neighbours.',
  ],
  real: ['The idea became popular in 2013 with word2vec, a program from Google. Yoshua Bengio and his colleagues had trained such a table inside a small network as early as 2003. Today the same trick is used far beyond chats: whole sentences, pictures and songs get their row of numbers. When you search and find something that doesn’t contain your words, there is often a comparison of rows behind it.'],
  check: {
    ask: 'Why are the rows of “mug” and “cup” alike?',
    options: [
      { say: 'Because somebody entered that they mean nearly the same.', why: 'Nobody enters meanings. The rows are found by training.' },
      { say: 'Because the two words appear in similar sentences.', right: true, why: 'Yes. To guess well, the model can treat them in a similar way, and training moves their rows together.' },
      { say: 'Because both have three letters.', why: 'The model doesn’t see letters. It gets a number for each piece.' },
    ],
  },
  words: [['Embedding', 'The row of numbers that stands for a piece of text. Similar use gives similar rows.'], ['Vector', 'Another word for such a list of numbers.']],
};

export const attention = {
  slug: 'attention',
  title: 'Attention: looking back at the other words',
  question: 'How does it use the words around it?',
  where: ['Every piece now has its row, and “is” has the same row both times. But the first “is” belongs to the order and the second to the shop. So each piece has to find out what stands around it. In our counting sheet that was impossible. Here comes the part that made today’s models possible.'],
  idea: ['Imagine every word of the note sitting at a table, each with a small card. A word can ask a question to all those who came before it. “Is” asks: who are we talking about? Each of the others holds up a sign that says what it has to offer. “Shop” has a sign that fits the question very well, the full stop has one that doesn’t. Then “is” takes a lot from the card of “shop”, a little from the others, and writes everything on its own card.'],
  task: 'First mix all cards equally. Then let “is” decide itself who counts.',
  done: 'The second “is” knows that it belongs to the shop.',
  happened: [
    'Begin with the simplest idea. A piece could take the average of all rows up to itself. Then it knows something about its surroundings, but everything is mixed together, and the full stop counts as much as “shop”. You saw how little that tells you.',
    'So the average gets weights, and each piece decides for itself how much to take from whom. For this every piece makes three new lists out of its row. The first says what it is looking for, and is called the query. The second says what it has to offer, the key. The third is what it hands over, the value.',
    'Then comes the calculation from the last lesson. The query of “is” is compared with the key of every piece before it: multiply, add up. A good match gives a high number. The numbers are turned into shares that make 100% together, and with these shares the values are mixed. In the example you opened, “is” takes 45.7% from “shop”.',
    'The three lists are made with three tables of weights, and these are learned like all others. Nobody wrote down that a verb should look for its subject. The model found out that it guesses better if it does something like that.',
    'A piece may only look back, never ahead. The first “is” can’t see “shop”, because at that point the shop has not been mentioned. This is on purpose. The model learns to guess the next piece, and if it could see it, there would be nothing to learn.',
    'There is one more thing. Mixing doesn’t care about the order: “the customer pays the shop” and “the shop pays the customer” would give the same mix. So every piece also carries a sign of its position, and it enters the comparison. The model can tell what was near and what was far away.',
  ],
  real: [
    'All these comparisons can happen at the same time, because no piece has to wait for another. That is the great strength of the transformer from 2017, and the reason why it likes graphics cards so much.',
    'It has a price. Every piece compares itself with all pieces before it. Twice as much text means four times as many comparisons. That is why long texts are expensive, and why the newest models use tricks in which most pieces look only at a selection.',
  ],
  more: ['Query, key and value with numbers', 'For the second “is” in layer 1, head 3, the match with “shop” is 209.42. It is divided by the square root of 128, the length of these lists, which gives 18.51. All matches together are turned into shares, and “shop” gets 45.69%. The first number of its value is −0.0287, so it contributes 0.4569 times −0.0287, which is −0.0131.'],
  check: {
    ask: '“The trophy doesn’t fit into the suitcase because it is too big.” What can attention do here?',
    options: [
      { say: 'Let “it” take a lot from “trophy”.', right: true, why: 'Yes. This is exactly what it is for: the row of “it” takes in what it stands for in this sentence.' },
      { say: 'Look up “trophy” in a dictionary.', why: 'There is no dictionary inside. There are only the pieces of the text and the weights.' },
      { say: 'Move “it” next to “trophy”.', why: 'The order of the text stays. What changes is the list of numbers of “it”.' },
    ],
  },
  words: [
    ['Attention', 'Each piece takes information from the pieces before it, more from those that fit what it is looking for.'],
    ['Query, key, value', 'What a piece is looking for, what it offers, and what it hands over.'],
  ],
};

export const heads = {
  slug: 'heads',
  title: 'Many looks at once',
  question: 'Can one look be enough?',
  where: ['With attention, “is” can find its shop. But a word usually has more than one question. Who is it about? What was the word directly before me? Was there a question mark somewhere?'],
  idea: ['One pair of eyes can only look at one thing at a time. So sixteen people sit at the table for every word, each with a different question. At the end they put their notes together on one card.'],
  task: 'Switch through the heads of one layer, and find one that looks mostly at the piece directly before.',
  done: 'You have found two heads that look at different things.',
  happened: [
    'Each of these looks is called a head. Every head has its own tables for query, key and value, and so it learns its own question. Qwen3 0.6B has 16 heads in every layer, and 28 layers, which makes 448 different looks at the same text.',
    'With some heads you can see what they do. One looks almost only at the neighbour. Another connects pieces that are the same. Researchers have found heads that do this: “earlier in the text, B came after A, now I see A again, so it could be B”. This is a large part of how a model can pick up a pattern from your prompt.',
    'With most heads you can’t say it in a few words. They do several things, depending on the text. Nobody has assigned them.',
    'You looked at layer 3. In most of the layers after it, nearly all heads take a lot from the very first piece. That doesn’t mean that “Your” is so important. The shares have to add up to 100%, and a head that finds nothing useful puts its attention there, like a coat on an empty chair. So be careful with pictures of attention. They show where a head takes something from, and they don’t show why the model gave its answer.',
  ],
  real: ['Large models have more heads and more layers, and they often save memory by letting several heads share the same keys and values. In our model, two heads always share.'],
  check: {
    ask: 'A head takes 62% from the first word. What does this prove?',
    options: [
      { say: 'The first word decided the answer.', why: 'It shows where the head took something from. The first piece often serves as a parking space.' },
      { say: 'Very little by itself.', right: true, why: 'Yes. To find out what was important, you would have to change the word and see whether the answer changes.' },
      { say: 'The model has a fault.', why: 'Nearly all models of this kind do this.' },
    ],
  },
  words: [['Head', 'One of several attention steps that run side by side, each with its own question.']],
};

export const layers = {
  slug: 'layers',
  title: 'Layer after layer',
  question: 'When does the guess change?',
  where: ['Every piece has collected something from its neighbours. Now it has to do something with it. And one round isn’t enough for a sentence with a twist.'],
  idea: ['The note goes through 28 rooms. In each room the same two things happen. First all words sit together and exchange what they know. Then each goes to its own desk and thinks alone about what it has heard. Nobody erases the card. Every room only adds something to it.'],
  task: 'Follow the second “is” through the layers, and find the place where the guess turns to “open”.',
  done: 'You have found the layer where the guess changes.',
  happened: [
    'A layer has two steps. The first is attention, where the pieces exchange information. The second is called feed-forward: a small network, like the one from Part 3, works on each piece alone. It has one and a half times as many weights as the attention, and much of what the model knows about the world seems to sit there.',
    'Neither step replaces the list. The result is added to what was there before. So the row from the table travels through the whole model like a card that gets more and more notes. This has a second advantage. When the blame travels back in training, it can take the direct way through all the additions and arrives even in the first layers.',
    'We looked into the list after each layer and asked: if the model had to answer now, what would it say? After layer 24 the best guess was “ready”, with 86.5%, probably because it had just read this word. Only after layer 27 “open” took the lead, and at the end it had 13.9%. So the answer isn’t found in one place. It takes shape on the way.',
    'One thing is easy to mix up. The list of numbers changes in each layer. The weights don’t. They were fixed when the training ended. The list is what the model is thinking about right now, the weights are what it has learned.',
    'All the layers do the same kind of work, but each has its own weights. People have found that early layers care more about the form of words, and later ones more about what the sentence is about. It is a tendency and not a rule.',
  ],
  real: [
    'The largest open models of 2026 have more than a thousand billion weights, and for each piece they use only a small part of them. In the second step of each layer they have not one network but hundreds, called experts, and a small switch decides which few of them get to work. This is called mixture of experts. The model Kimi K3 has 896 of them in a layer and uses 16.',
  ],
  check: {
    ask: 'What changes in the model while it reads your message?',
    options: [
      { say: 'Its weights.', why: 'They stay as they are. Otherwise it would be a different model after every message.' },
      { say: 'The lists of numbers for the pieces of your message.', right: true, why: 'Yes. They are made new for every text, and afterwards they are thrown away.' },
      { say: 'The list of tokens.', why: 'This list was fixed before the training began.' },
    ],
  },
  words: [
    ['Feed-forward', 'The second step in a layer. A small network works on each piece alone.'],
    ['Mixture of experts', 'Many such networks in a layer, of which only a few are used for each piece.'],
  ],
};

export const chances = {
  slug: 'chances',
  title: 'From a list of numbers to a word',
  question: 'Why do I get a different answer when I ask again?',
  where: ['After the last layer, there is a list of 1,024 numbers on the card of the last word. But we wanted a word. How do you get from the one to the other?'],
  idea: ['The apprentice holds the finished card next to the map on the wall and asks for every word: how well do you fit? Every word gets a mark. Then the marks become tickets for a raffle. A word with a good mark gets many tickets, one with a bad mark hardly any. And then somebody draws.'],
  task: 'Draw ten times. Then change the temperature and draw again.',
  done: 'You have drawn with a low and with a high temperature.',
  happened: [
    'The first step you know already. The list is compared with the row of every piece in the table, multiply and add up. This gives a score for each of the 151,936 rows. For “open” it was 15.90, for “closed” 14.73.',
    'Then the scores become chances. A small difference in the score makes a large difference in the chance: 1.17 points more, and “open” is more than three times as likely as “closed”. The calculation behind it is called softmax. It makes sure that no chance is below zero and that they add up to 100%.',
    'Then one piece is drawn, and there is a control for how daring the draw is. It is called temperature. Set it low, and the best piece gets almost everything. At 0.5, “open” has 51%. Set it high, and the chances get closer to each other. At 2, “open” has less than 1%, and nearly anything can happen. The scores are the same each time. Only the raffle changes.',
    'So the model itself always says the same about the same text. What makes the answers different is the draw. After a different word the text is different too, and so the whole answer can go another way. With programs that need the same result each time, people simply take the best piece at every step.',
    'With this you have the whole way: text, pieces, rows, 28 times attention and feed-forward, scores, chances, one piece. The piece goes to the end of the text, and it starts again. For an answer of 500 pieces the model does this 500 times.',
  ],
  real: ['Most chats don’t let you set the temperature. If you use a model in a program of your own, you can. A usual choice is a low one for facts and tables and a higher one for ideas and names. Even at zero, large services sometimes answer differently, because of tiny rounding differences on their machines.'],
  more: ['Softmax', 'Take the highest score off every score, and raise the number e, about 2.718, to the power of each result. The best one becomes 1, the others become smaller. Then divide each by the sum of all. With the temperature, the scores are divided by it first.'],
  check: {
    ask: 'You ask for ten names for a café and get the same boring ones each time. What would help?',
    options: [
      { say: 'A higher temperature.', right: true, why: 'Yes. Less likely pieces get a better chance, so the names become more unusual, and some become nonsense.' },
      { say: 'A lower temperature.', why: 'Then the most likely names come even more often.' },
      { say: 'Waiting until the model has learned more.', why: 'It doesn’t learn between your questions.' },
    ],
  },
  words: [
    ['Softmax', 'The calculation that turns scores into chances that add up to 100%.'],
    ['Temperature', 'How daring the draw is. Low means the likeliest piece nearly always wins.'],
    ['Inference', 'Using a trained model, in contrast to training it.'],
  ],
};

export const bert = {
  slug: 'bert',
  title: 'BERT and GPT',
  question: 'Why do all chats guess the next word, and not a word in the middle?',
  where: ['You know all the parts of a transformer now. In 2018 two teams took these parts and gave them two different exercises. One of them made search engines better, and the other led to the chat.'],
  idea: ['Two apprentices, two ways to learn. The first gets notes with a word covered up in the middle and may read everything around it. The second only ever sees the beginning and has to say how it goes on. The first becomes a very good reader. The second learns to write.'],
  task: 'Guess the hidden word twice. The left side is the same both times.',
  done: 'You have seen what the right side can do.',
  happened: [
    '“The shop is … for the holidays.” BERT says “closed” with 73%. “The shop is … to the public.” Now it says “open” with 84%. Left of the gap both notes are the same. Only the right side decides, and BERT can see it.',
    'BERT stands for Bidirectional Encoder Representations from Transformers. Bidirectional means in both directions: every piece may look at the pieces before it and after it. An encoder is a program that turns a text into numbers that say what it is about. And representation is just another word for these rows of numbers.',
    'So BERT is made for reading. Put a small neuron like the one from Part 3 on top, show it a few thousand labelled examples, and it sorts mails, finds names in a contract or compares two sentences. In 2019 Google began to use it to understand what people type into the search.',
    'But it wasn’t made for writing a letter. When you write, there is no right side yet. GPT, Generative Pre-trained Transformer, only looks back, so it guesses worse in the middle of a sentence, and it can always go on. Add a piece, guess again, and there is no end.',
    'There was one more surprise. If a model can continue any text, then every task can be written as a text. “Translate into French: cheese =”, and it goes on with “fromage”. BERT needs a new top for each task. For GPT it is enough to ask. That is why everything went in this direction.',
  ],
  real: ['Models like BERT have not disappeared. They are small and fast, and they do quiet work everywhere: search, spam filters, finding private data in a text. GPT-1 appeared in June 2018 and BERT in October of the same year.'],
  check: {
    ask: 'You want a program that marks every name in ten thousand contracts. Which kind fits well?',
    options: [
      { say: 'A reader like BERT.', right: true, why: 'Yes. The whole text is there, so it may look at both sides, and nothing has to be written.' },
      { say: 'Only a chat can do that.', why: 'A chat can do it too. For ten thousand contracts it is slower and more expensive.' },
      { say: 'Neither, because names are not words.', why: 'Names are cut into pieces like everything else.' },
    ],
  },
  words: [
    ['BERT', 'Bidirectional Encoder Representations from Transformers. A model from 2018 that reads in both directions.'],
    ['GPT', 'Generative Pre-trained Transformer. It looks back and guesses what comes next.'],
  ],
};
