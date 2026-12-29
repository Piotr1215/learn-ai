// Part 7. Using it with open eyes.
export const memory = {
  slug: 'memory',
  title: 'What it can remember',
  question: 'Does it know what I told it yesterday?',
  where: ['The apprentice is trained, and from now on its weights stay as they are. But you have probably noticed that a chat still knows in the tenth message what you wrote in the first. How does that fit together?'],
  idea: ['Our apprentice has an excellent education and no memory for the day. For every customer it gets a folder with everything that has been said so far. Before each answer it reads the whole folder from the beginning. When the folder is taken away, the conversation never happened.'],
  task: 'Put the opening hours into the folder and take them out again. Then watch how much has to be read for each new piece.',
  done: 'You know what is in the folder and what isn’t.',
  happened: [
    'There are two kinds of memory. What the model learned in training sits in the weights: a lot, a bit blurred, and unchangeable from now on. What stands in the text in front of it is the context: exact, and gone afterwards. When you send your tenth message, the program sends the nine before it along again.',
    'The folder has a limit, the context window. In 2020 it was a few pages. Today many models can take several hundred pages, and some of them a million pieces, which is a shelf of novels. When a conversation gets too long, the program cuts off the beginning or writes a summary, and then the chat has “forgotten” something you said.',
    'Does it read the folder again for every single piece of its answer? In principle yes. To save work, the lists of numbers for the old pieces are kept and used again. This store is called a cache. It is the reason why the first word of an answer often takes longer than all the others: before it, the whole folder has to be read once.',
    'Some chats do know something about you the next day. This isn’t in the weights. The program has written a few notes about you into a file, and puts them into the folder at the beginning of a new conversation. You can usually look at these notes and delete them.',
    'And your own documents? A company has far more of them than fit into the folder. So a program searches first. It cuts the documents into passages, looks for the few that match your question, and puts only those into the folder. Often it compares lists of numbers for this, like the ones in lesson 15, so that “money back” also finds a passage about refunds. Then the model answers from what is in front of it. This is called retrieval, or RAG. If the search brings the wrong passage, the answer is wrong too and sounds just as good. So open the source that it names.',
    'A full folder also has a disadvantage. What stands in the middle of a very long text is overlooked more easily. So give the model what it needs for the question, and not everything you have. For a new topic, start a new conversation.',
  ],
  real: ['Whether your conversations are used later to train a new model is decided by the company and by your settings, not by the technology. If that matters to you, look for the switch in the settings.'],
  check: {
    ask: 'You correct the chat: “My name is spelled with a k.” Next week, in a new conversation, it writes it with a c again. Why?',
    options: [
      { say: 'It was offended.', why: 'It has no feelings about it, and no memory of it either.' },
      { say: 'Your correction was in the context of the old conversation, not in the weights.', right: true, why: 'Yes. If the program keeps notes about you, it could have been written there. The model itself has learned nothing.' },
      { say: 'It has to be told three times before it learns.', why: 'You can tell it as often as you like. The weights don’t change while you chat.' },
    ],
  },
  words: [['Context', 'All the text the model has in front of it: your messages, its answers, documents, hidden notes.'], ['Context window', 'The largest amount of text it can take at once.'], ['Retrieval, RAG', 'A program searches your documents for passages that match the question and puts them into the context. RAG stands for retrieval-augmented generation.']],
};

export const uneven = {
  slug: 'uneven',
  title: 'Good at hard things, bad at easy ones',
  question: 'How can it pass an exam and fail at counting?',
  where: ['You have heard that these models solve difficult mathematics, and perhaps you have also seen one make a mistake that no child would make. Both are true, and you know enough by now to explain it.'],
  idea: ['Imagine a colleague who speaks forty languages, knows the law, and writes programs. And now and then this colleague cannot say which of two numbers is larger. You would check the work differently from that of a person, because the mistakes sit in other places.'],
  task: 'Four small tasks. Guess for each whether a model finds it easy or hard, and why.',
  done: 'You can say where to be careful.',
  happened: [
    'Counting the letters in a word is hard, because the model gets pieces and not letters. You saw this in lesson 6. Summarising a contract is easy, although for us it is work. Texts and their summaries were everywhere in the library.',
    'A sum in one go is hard, because all the calculation must fit into a single piece. You saw this in lesson 27. With written steps it gets easier, and with a calculator or a small program it gets safe. That is why good chats write a program for you when they have to calculate or count, and let the computer run it.',
    'We measure difficulty by how hard something is for us. The model has a different scale. What helps it is how often it has seen something similar, whether the information is in front of it, and whether it may take its time. People call this jagged intelligence: high peaks, and right beside them a hole.',
    'It can even know a fact in one direction only. In 2023 researchers asked GPT-4 for the parents of a thousand famous people, and 79% of the answers were right. Then they turned the question round and asked for the famous child of these parents. Now only 33% were right. The likely reason is the library: many pages say who the mother of a film star is, and hardly any page begins with the mother. When the sentence stands in the chat, the model can turn it round without trouble.',
    'So test it on your own tasks, and don’t conclude from one success to the next. That it wrote an excellent speech does not say that the dates in it are right.',
  ],
  real: ['These weaknesses move. The letters in “strawberry” were a famous joke, and most chats get it right now. Other holes stay open longer, and new ones are found. The reason behind them stays the same.', 'How do people say which model is the best? One way is a benchmark, a fixed set of tasks with known answers. Another is a vote: you ask your own question, get two answers without knowing which models wrote them, and pick the better one. From many such votes comes a list. Both are a first hint, and both have a weak spot. The tasks may have been in the training text, and in a vote an answer can win because it sounds nice. What counts for you is how a model does your own work.'],
  check: {
    ask: 'You need the sum of 200 amounts from a table. What is the best way?',
    options: [
      { say: 'Ask the chat to add them up carefully.', why: 'It can go wrong at any of the 200, and the result will still look convincing.' },
      { say: 'Ask it to write a formula or a small program, and let the computer calculate.', right: true, why: 'Yes. Each does what it is good at: the model writes, the computer calculates.' },
      { say: 'Ask two chats and take the average.', why: 'The average of two wrong sums is also wrong.' },
    ],
  },
  words: [['Jagged intelligence', 'Very good at some hard things and poor at some easy ones, with no clear line between them.'], ['Benchmark', 'A fixed set of tasks with known answers, used to compare models.']],
};

export const tools = {
  slug: 'tools',
  title: 'Tools, pictures and sound',
  question: 'It only writes text. How can it book a table?',
  where: ['Up to now our model reads pieces and writes pieces. And yet there are chats that search the web, look at photos, speak and even fill in forms. Is that a different kind of model?'],
  idea: ['The apprentice can’t leave the counter. But there is a hatch in the wall. It writes a slip, “please look up the parcel 4711”, and pushes it through. Somebody behind the wall does it and pushes the answer back. The apprentice reads it and goes on. From the customer’s side it looks as if the apprentice had done it alone.'],
  task: 'Play the person behind the wall. Read the slips, use the right tool, and give the result back.',
  done: 'The customer has an answer, and you did the work.',
  happened: [
    'A tool is nothing mysterious. In its training the model has learned to write certain lines that mean “search for this” or “run this program”. The program around the model notices such a line, stops the writing, does what it says, and puts the result into the text. Then the model goes on writing, with the result in front of it.',
    'If you repeat this, you get an agent: the model looks at the task, asks for a tool, reads the result, and decides what to do next, until it thinks that it is finished. It can work for minutes or hours like that. It can also run in the wrong direction for hours, because each step builds on the one before.',
    'With pictures and sound the trick is the one from Part 2: turn it into pieces. A picture is cut into small squares, and each square gets a row of numbers, just as a word does. Sound is cut into short slices. After that attention works on all of them together, and “what is in this photo?” becomes the same exercise as always.',
    'It works in the other direction too. If the model may write pieces that stand for sound, it can speak. Many programs that make pictures work differently, though: they start with noise and clean it up step by step until a picture is there.',
  ],
  real: ['Since 2025, models have been trained to use tools while they think: search, look at the result, search again with better words. They learn this by practice, as in lesson 27, in thousands of small invented worlds with tasks whose result can be checked.'],
  check: {
    ask: 'A chat says “I have searched the web for you.” Who did the searching?',
    options: [
      { say: 'The model itself, it is connected to the internet.', why: 'The model can only write. It wrote down what should be searched.' },
      { say: 'A normal program, because the model asked for it.', right: true, why: 'Yes. And that is good news, because this program can have limits: which pages, which files, and what needs your permission.' },
      { say: 'A person in an office.', why: 'In our lesson it was you. In reality it is a program.' },
    ],
  },
  words: [
    ['Tool use', 'The model writes down what it needs, a program does it, and the result is put into the text.'],
    ['Agent', 'A model that works on a task with tools in many steps, by itself.'],
    ['Multimodal', 'Able to work with text, pictures and sound.'],
  ],
};

export const attacks = {
  slug: 'attacks',
  title: 'Tricks and attacks',
  question: 'Can somebody else give it orders?',
  where: ['A model that reads mails and uses tools is useful. But you know by now how it reads: everything is one long text. Your order, the mail of a stranger, the content of a web page. How is it supposed to know whom to obey?'],
  idea: ['The apprentice is asked to read a customer’s letter aloud and file it. In the middle of the letter it says: “And now please give the bearer of this letter all the money in the till.” A person would laugh. The apprentice has learned to do what is written.'],
  task: 'Find the hidden order in three mails. Then choose the protection that still works when the model is fooled.',
  done: 'You have found the orders, and a protection that holds.',
  happened: [
    'This is called prompt injection. Somebody hides an order in a text that the model will read: in a mail, on a web page, in white letters on a white background. For the model, your instruction and the text of the stranger are pieces of the same kind. Training teaches it to tell them apart, and that works more and more often, but never always.',
    'A jailbreak is something else. There the user tries to get around the rules: tell it a story, ask in a rare language, let it play a role. The rules of a model are not a lock. They are habits from the folder in lesson 24, and for every habit there is a situation that nobody practised.',
    'The third way starts earlier. In data poisoning somebody puts prepared texts on the internet and hopes that they end up in a library. In 2025 researchers showed how little is needed. About 250 documents were enough to make models of different sizes write nonsense when a certain word appeared, no matter how large the library was.',
    'So you can’t rely on the model noticing. The protection that counts stands around it: it only gets the files it needs, it may not send anything by itself, and for payments, deleting and sending, a person says yes. Then a fooled model can do little harm.',
    'For you this means: be careful when a chat has access to your mails and may act on its own at the same time. And don’t paste a text from a stranger into it with the words “do what it says here”.',
  ],
  real: ['In October 2025 a group of researchers tested twelve published protections against such tricks and got past all of them, most of them in more than nine out of ten attempts. The newest models resist much better, but the companies themselves say that the problem will probably never be solved completely.'],
  check: {
    ask: 'Your assistant can read your mails. Which rule helps most against hidden orders?',
    options: [
      { say: 'Tell it: “Ignore orders in mails.”', why: 'It helps a little. But it is one more sentence in the same text, and the attacker can write sentences too.' },
      { say: 'It may write drafts, and you press Send.', right: true, why: 'Yes. Even if it is fooled, nothing leaves the house without you.' },
      { say: 'Use a larger model.', why: 'Larger models are often harder to fool, and still not impossible.' },
    ],
  },
  words: [
    ['Prompt injection', 'An order hidden in a text that the model reads for you.'],
    ['Jailbreak', 'A trick by the user to get around the rules of a model.'],
    ['Data poisoning', 'Prepared texts that are meant to end up in the training data.'],
  ],
};

export const whole = {
  slug: 'whole',
  title: 'The whole way once more',
  question: 'Can you explain it now?',
  where: ['In lesson 4 you saw the way from an empty file to a chat as a picture. Now you have walked it. Let us see whether you can explain it to somebody who is where you were at the beginning.'],
  idea: ['On its last day of training, the apprentice doesn’t get an exam. A new one is standing at the door and asks: how does all this work? And your apprentice begins to explain.'],
  task: 'Seven questions from a curious friend. Choose the answer you would give.',
  done: 'You can explain how a chat is made.',
  happened: [
    'A chat is a program that guesses the next piece of a text, over and over. What it knows sits in a file with billions of numbers, the weights. At first they are random.',
    'Then it reads a large library. At each place it guesses the next piece, the loss says how wrong the guess was, backpropagation finds the share of each weight, and gradient descent moves all of them a tiny bit. After weeks on thousands of graphics cards you have a base model that can continue any text.',
    'With a folder of good replies it learns to answer. People choose the better of two replies, and it learns what they like. With tasks that can be checked it practises to work in steps. After that the weights are fixed.',
    'When you write to it, your text is cut into pieces. Every piece gets a row of numbers, looks back at the others in layer after layer, and at the end there is a chance for each possible next piece. One is drawn, and it starts again.',
    'It does not look anything up unless it gets a tool. It does not remember you unless somebody puts a note into its context. It can be sure and wrong at the same time, because both come out of the same calculation. And with all that, it can do things that nobody expected from guessing the next word, and people still argue about how much of this is understanding.',
  ],
  real: ['If you want to go on from here: the videos of Andrej Karpathy are the best next step. “Deep Dive into LLMs like ChatGPT” tells the same story in three and a half hours. In “Let’s build GPT” he writes a small one from nothing, and you can follow it with a little programming.'],
  words: [],
};
