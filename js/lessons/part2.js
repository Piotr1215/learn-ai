// Part 2. Text becomes numbers. The counts come from data/growing.json, which tools/grow.py works out from tools/library.txt.
export const library = {
  slug: 'library',
  title: 'Collecting the library',
  question: 'What does it read?',
  where: ['The first stop on the way is reading. But reading what? Somebody has to decide which texts go into the library. This decision comes before everything else, and no later lesson can repair it completely.'],
  idea: ['A van stops in front of the shop, and somebody unloads the whole internet on the pavement. There are good books in the heap, and also advertising leaflets, the same newspaper forty times, somebody’s bank statement, and pages with nothing but menus on them. You stand at the door and decide what the apprentice gets to read.'],
  task: 'Keep or drop. Go through the eight pages, and then compare with what a real filter does.',
  done: 'The library is sorted.',
  happened: [
    'Real libraries start like this one, with copies of web pages. An organisation called Common Crawl has been collecting them since 2007, and everybody may use its collection. What arrives is not nice text but whole web pages, with menus, buttons and code for the browser. So the first step is to throw away everything that isn’t meant for reading.',
    'Then come the filters. Whole addresses are blocked because they are known for spam or worse. A small program guesses the language of each page, and somebody decides which languages stay. If you keep mostly English, the model will later be good at English and weak in the rest. That isn’t a technical accident. It is a choice made at the door.',
    'Copies go out too. A text that appears a thousand times would be read a thousand times, and the model would learn it by heart. And pages with addresses, account numbers and other private data should go. This works well, but not perfectly, because no filter catches everything.',
    'Nobody reads the pages one by one. There are billions of them. The decisions are made by rules and by small models, which are trained on examples of good and bad pages. Yes, programs that learned from examples decide what the next program learns from.',
    'In the end you have one very long text. No table, no questions and answers, only page after page. Everything the model will know about the world, it has to find in there. What isn’t in the library, or was written after the library was closed, it cannot know. That is why every model has a date on which its knowledge ends.',
  ],
  real: [
    'One of these libraries is public, and you can look into it. It is called FineWeb, and its first version holds about 15 trillion pieces of text in 44 terabytes. This would fit on two or three large hard disks. The internet is enormous, but the part that is text and worth reading is smaller than you would think.',
    'The most careful builders today mix in more than web pages: books, program code, scientific papers, and also texts that another model has written or tidied up. Published models of 2025 and 2026 have read between about 6 and 36 trillion pieces.',
  ],
  check: {
    ask: 'A model knows nothing about a film that came out last week. Why?',
    options: [
      { say: 'It is too small to remember films.', why: 'The size isn’t the reason. Even the largest model has only read what was in its library.' },
      { say: 'The library was closed before the film came out.', right: true, why: 'Yes. After that date nothing new gets in by itself. A chat can still talk about the film if it searches the web, because then the text is put in front of it. That is a different thing, and lesson 25 shows it.' },
      { say: 'The film page was dropped as spam.', why: 'That could happen to one page. But if the film is new, no page about it was there when the library was made.' },
    ],
  },
  words: [
    ['Training data', 'The texts a model learns from. In this course we call them the library.'],
    ['Knowledge cutoff', 'The date after which nothing was added to the library.'],
  ],
};

export const pieces = {
  slug: 'pieces',
  title: 'Cutting text into pieces',
  question: 'Does it read letters or words?',
  where: ['We have one very long text. A computer can only calculate with numbers, so the text has to become numbers. The simplest way would be a number for each letter. Another would be a number for each word. Both turn out to be a bad idea.'],
  idea: ['The apprentice wants to write down the whole library in shorthand. With one sign per letter there are few signs, but the lines get endless. With one sign per word the lines are short, but there are hundreds of thousands of signs, and for a new word like “teapotty” there is none. So the apprentice does something clever. Whenever two signs keep standing next to each other, they get a common new sign.'],
  task: 'Join the pair that appears most often. Do it six times and watch the text get shorter.',
  done: 'You have made six new pieces.',
  happened: [
    'You started with single letters, counted which two stand next to each other most often, and made them one piece. Then you counted again, now with the new piece as well. After a few rounds there are pieces like “the” and “you”. Nobody told you that these are words. They came out because they are frequent.',
    'These pieces are called tokens. Frequent words get a token of their own, including the space in front of them. Rare words are put together from several. So nothing is ever unknown. In the worst case a word is spelled out in small pieces.',
    'We did the same with the notes of our shop, 8,826 of them. The first pair to be joined was the space and the “t”, 14,999 times. In round eight “ y” and “ou” became “ you”, and in round ten “ the” was complete. After about a thousand rounds the list was finished.',
    'Every token gets a number, simply its place in the list. In the list of Qwen3, “ is” with a space in front has the number 374, and “is” without a space has 285. The number means nothing by itself. It is like the number on a coat check ticket: it only says where to look. Another model has another list, and there 374 is something else.',
    'Now look at the word “strawberry”. At the beginning of a line the model gets three pieces: “str”, “aw” and “berry”. In the middle of a sentence it gets a single one. It doesn’t see a letter r in there, only a number. That is why chats were known for miscounting the letters in this word. To count the r’s, they have to know how these pieces are spelled, the way you may know how many windows your school had without standing in front of it.',
    'From now on we say “piece” or “token” and mean the same.',
  ],
  real: [
    'The method is called byte pair encoding. Philip Gage thought of it in 1994 to make files smaller, and in 2015 Rico Sennrich and his colleagues used it for language. GPT-4 has about 100,000 different tokens, Qwen3 about 151,000, and newer models up to 262,000.',
    'Tokens are also what you pay for. If a company charges for its model by the token, a hundred English words cost about 130 of them. Other languages often need more, because the list was made from a library that is mostly English.',
  ],
  check: {
    ask: 'Why does a chat sometimes get the number of letters in a word wrong?',
    options: [
      { say: 'It cannot count to ten.', why: 'It can count things it sees one by one. The letters aren’t among them.' },
      { say: 'It gets the word as one or a few pieces, not as letters.', right: true, why: 'Yes. If you ask it to spell the word first, letter by letter, each letter becomes a piece of its own, and then it can count them.' },
      { say: 'The word was missing in the library.', why: 'It has read the word many times. It just never saw it as separate letters.' },
    ],
  },
  words: [
    ['Token', 'A piece of text with a number. Often a word with the space in front, sometimes only a part of one.'],
    ['Tokenizer', 'The program that cuts a text into tokens and puts tokens back together.'],
  ],
};

export const counting = {
  slug: 'counting',
  title: 'Learning by counting',
  question: 'What is the simplest way to guess the next word?',
  where: ['We have a library, and it is cut into pieces. Now something should learn from it to guess what comes next. Before we build anything complicated, let us try the simplest thing that could work.'],
  idea: ['The apprentice takes a large sheet of paper and reads the notes of the shop. After “order” came “is”, one stroke. After “is” came “ready”, one stroke. When all the notes are read, the sheet knows what usually follows each word. Then somebody covers the notes, and the apprentice writes a new one with the sheet alone.'],
  task: 'Count the pairs in the five notes. Then write a note of your own by rolling the dice, using only the sheet.',
  done: 'You have written a note that nobody wrote before.',
  happened: [
    'This is a real language model. It gives every possible next word a chance, and it learned the chances from text. It is called a bigram model, which only means that it looks at pairs.',
    'We counted all 8,826 notes of our library as well. After “your” the most frequent word is “order”, 140 times. After “is” there is “still”, then “missing”, “ready” and “broken”. You can already see what kind of shop this is.',
    'Read what comes out, though. Each pair of neighbours looks right, and the sentence as a whole goes nowhere. The sheet has forgotten the beginning of the sentence when it reaches the end. In “Your order is ready. The shop is” it sees only “is”. So for this model it makes no difference whether we talk about a shop or a parcel.',
    'Then why not look at more words? With two words before the gap it gets better, with three better still. But the sheet grows enormously. With a list of 1,000 pieces there are a million possible pairs, a billion groups of three, and a thousand billion groups of four. Most of them never appear in the library, not even once, and the sheet has nothing to say about them.',
    'And there is a deeper problem. The sheet may have seen “the mug is broken” a hundred times, and it still has no row for “cup”. Give it “the cup is”, and it can use the row of “is” again, but that row has forgotten which word stood before. For counting, “mug” and “cup” are two different signs and nothing more. We need something that can see that two things are alike, and that has learned something about sentences it has never seen. For that we have to leave the counting behind and learn how learning works.',
  ],
  real: [
    'Models that count pairs, triples and longer groups were not a toy. For decades they suggested the next word on phones and helped programs to understand speech.',
    'You can measure how good the sheet is. Pure guessing among our 1,024 pieces has a loss of 6.9. The sheet reaches 2.80. What a loss is, you will see in lesson 9. Keep the 2.80 in mind, because in lesson 21 a small network will try to beat it.',
  ],
  check: {
    ask: 'The sheet has often seen “the mug is broken”. What does it know about “the teacup is broken” if it has never seen the word “teacup”?',
    options: [
      { say: 'Nothing about what follows “teacup”.', right: true, why: 'Yes. There is no row for this word, so it has no idea. A person would think of a mug at once.' },
      { say: 'It treats it like a mug.', why: 'For this it would have to know that the two are alike. A sheet of counts has no way to express that.' },
      { say: 'It asks what a teacup is.', why: 'It only has counts. It doesn’t notice that something is missing.' },
    ],
  },
  words: [['Bigram model', 'A language model that only looks at one piece to guess the next. It learns by counting pairs.']],
};
