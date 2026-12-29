// Part 1. The words of each lesson. The activity it wraps lives in js/views.
// Each text may use only words that this or an earlier lesson explains.
export const next = {
  slug: 'next',
  title: 'Guess the next word',
  question: 'What happens when I press Send?',
  where: ['You have probably asked ChatGPT, Claude or Gemini something and watched the answer appear, a few letters at a time. It looks as if somebody were typing. This lesson shows what happens in that moment. You need nothing for it except your feeling for language.'],
  idea: ['Our shop has a new apprentice. On the first morning there is a note on the counter that somebody left unfinished. The apprentice has never seen this shop and has no idea whether it is open. But the apprentice has read a great many notes, and so has a feeling for what usually comes next.'],
  task: 'Finish the note. Pick the next word three times, and look at how likely a real model found your word.',
  done: 'Your note is finished.',
  happened: [
    'You have just done the whole job of a chat. Read the text so far, judge what could come next, add a small piece, and start again with the longer text. A program that does this is called a language model. LLM stands for large language model.',
    'The model does not simply name a word. It gives a chance to every piece of text in its list, and this one has a list of about 151,000. For our note, “open” came first with 13.9%. “Closed” was fifth with 4.3%. First place with 13.9% also means that something else is more likely than “open”: “now”, “ready”, “in” and thousands of others share the rest.',
    'Then a second, much simpler step picks one piece. It can take the best one every time, or it can draw, so that a piece with 14% wins about 14 times in 100. Most chats draw. This is one reason why the same question can give you two different answers.',
    'Now look at what your pick did. After “open” the model expected something like “from”. After “closed” it expected a full stop or a comma. Your word became part of the text, and the next guess was made for that text. The model cannot go back and cross a word out. If it started badly, it has to go on from there, just like somebody who has already said the first half of a sentence aloud.',
    'And nobody checked the door. The model did not know whether the shop was open. It only knew which words often follow such a sentence. Likely and true are often the same, because most of what people write is meant to be true. But they are two different things, and lesson 25 comes back to that.',
    'It sounds too simple. How can guessing the next word answer a question about tax, or write a poem? Think of what you need for a good guess. To continue “The capital of Poland is”, you need to know a fact. To continue “17 + 26 =”, you need to calculate. To continue the last page of a crime story after “the thief was”, you need to have followed the story. A program that is trained to guess better and better has to pick up a lot of what lies behind the words.',
  ],
  real: [
    'The chances in this lesson come from Qwen3 0.6B, a small model that anybody can download. We recorded them once, so nothing is calculated by an AI while you play. The large models behind the well-known chats are many times bigger, and they produce their answers with the same loop.',
    'The idea is older than the computer on your desk. In 1948 the mathematician Claude Shannon described how to write text that looks like English by always choosing the next word according to how often it follows the one before.',
  ],
  check: {
    ask: 'A chat tells you “Your parcel arrives on Tuesday”. Nobody gave it any delivery information. What do you know now?',
    options: [
      { say: 'The parcel arrives on Tuesday.', why: 'The sentence is only likely. Many messages about parcels name a weekday, so a weekday is a good guess for the next word. It says nothing about your parcel.' },
      { say: 'It picked “Tuesday”. I still don’t know when the parcel comes.', right: true, why: 'Yes. Without the delivery information, the model can only write what such messages usually say. From the reply alone you can’t even see how likely that word was.' },
      { say: 'It looked in the system of the delivery company.', why: 'A language model by itself has no connection to anything. Some chats can look things up with a tool, and then you can usually see that they did. That is lesson 31.' },
    ],
  },
  words: [
    ['Language model', 'A program that gives every possible next piece of a text a chance.'],
    ['LLM', 'Large language model. The kind of program behind chats like ChatGPT, Claude and Gemini.'],
    ['Chance', 'How likely the model finds a piece, in percent. All pieces together make 100%.'],
  ],
};

export const file = {
  slug: 'model',
  title: 'What a model is',
  question: 'Where does the guess come from?',
  where: ['You saw a model give “open” a chance of 13.9%. It must have got that from somewhere. If you could open the computer and look, what would you find? A list of rules? A copy of the internet?'],
  idea: ['Imagine that the apprentice has no notes, no phone and no books at the counter. Everything it can do is in its head, as thousands of small habits. Nobody wrote those habits down for it. They grew while it was reading. You cannot open the head and find the sentence “after ‘the shop is’, say ‘open’ ”. You only see what it does.'],
  task: 'Open the model file. Look at its parts, then search it for a sentence.',
  done: 'You have seen what is in the file, and what is not.',
  happened: [
    'A model on a disk is two things. The first is a very large file full of numbers. The second is a small program that knows how to use them: which numbers to multiply with which, and what to add up. That program fits on a few pages. Everything the model learned is in the file.',
    'The numbers are called weights, and sometimes parameters, which means the same. This file has 596,049,920 of them. That is the 0.6 in the name Qwen3 0.6B, where B stands for billion. If you read one number per second, day and night, you would need almost nineteen years.',
    'You searched for a sentence and found none. The file holds no text to look things up in, only numbers between texts and guesses. A model that has read about Paris has slightly different numbers from one that has not, and those numbers together make “Paris” likely after “The capital of France is”. Sentences that appeared again and again can come out word for word, a little like a song you know by heart. But there is no page to turn to.',
    'This also explains why a model is hard to correct. If a price in a list is wrong, you change the price. Here no single number means “the shop opens at nine”. A fact is spread over very many numbers, and each number takes part in very many facts.',
    'Can the people who build a model read these numbers? No. They know every calculation, because they wrote the small program. Why exactly these numbers lead to this answer is something they have to investigate, a little like doctors who look into a brain. They have found some pieces of it, and most of it is still unknown. That is why a new model is tested on what it does before people get to use it.',
    'Nobody typed these numbers in. At the start they were random, and the model wrote nonsense. Then they were changed a tiny bit, and again, a very large number of times, until the guesses became good. How that works is the heart of this course, and you will do it by hand in Part 3.',
  ],
  real: [
    'The file of this model is 1.2 gigabytes, about as much as a film. Each number takes two bytes. If the maker of a model lets everybody download this file, people speak of an open-weight model. The files of ChatGPT, Claude and Gemini are not public. You send your text to the company’s computers, and the answer comes back.',
    'With an open-weight model you can keep everything at home. If your computer has enough memory for the file, a program such as LM Studio or Ollama runs it for you, even without the internet. A model like the one in this lesson fits on nearly every laptop. It is also much weaker than the ones behind the well-known chats.',
  ],
  check: {
    ask: 'A friend says: “The model has the whole internet stored inside and looks up the answer.” What would you say?',
    options: [
      { say: 'That is right.', why: 'The file is far too small for that, and there is no text in it. It holds numbers that were shaped by reading.' },
      { say: 'It holds numbers that were shaped by reading, and it calculates a guess from them.', right: true, why: 'Yes. That is why it can write a sentence that nobody ever wrote before, and also why it can be wrong about something it has read.' },
      { say: 'It holds rules that programmers wrote.', why: 'The small program around it was written by people. What the model learned was not. Nobody can point at a number and say what it is for.' },
    ],
  },
  words: [
    ['Weights', 'The numbers in the file. Together they decide every guess. Also called parameters.'],
    ['Interpretability', 'Research into what the numbers inside a model do together.'],
    ['0.6B, 70B', 'How many weights a model has. B stands for billion.'],
    ['Open-weight model', 'A model whose file of numbers anybody can download and run.'],
  ],
};

export const route = {
  slug: 'route',
  title: 'How an apprentice is trained',
  question: 'How does an empty file become a chat?',
  where: ['You know what a model does, and that everything it learned sits in a file of numbers. You have also seen that it took decades until this worked. What remains is the way from random numbers to a chat that answers you politely. This lesson shows the whole way once. The rest of the course walks along it slowly.'],
  idea: ['You will train an apprentice for the shop. It starts with nothing, it cannot even read. First it reads a whole library, and nobody explains anything. Then an experienced colleague shows it good replies to customers. Then the boss reads two of its replies at a time and says which is better. And at the end it practises tasks with a known answer, on its own, until it gets them right.'],
  task: 'Put the stations in order. After each one, ask the apprentice the same question and see how the answer changes.',
  done: 'That is the whole way, and it is also the map of this course.',
  happened: [
    'The first long stretch is called pretraining. The model reads an enormous amount of text and guesses every next piece. The answer is always on the page already, so nobody has to mark anything. This costs by far the most reading, and nearly everything the model knows about the world comes from here.',
    'What comes out is a base model. Look at what it did with our question. A customer writes “My order arrived broken. What should I do?”, and the base model goes on with more questions. That is not a fault. On many web pages one question is followed by the next, so for a program that continues texts this is a good guess. It has read everything, and it has never been told that it should help somebody.',
    'So the training goes on with conversations. People write down questions and good replies, and the model practises on those. This is fine-tuning: the same exercise as before, guess the next piece, on a much smaller and much more careful pile of text. After it, the model answers.',
    'Now it answers, but not every answer is equally good, and for many of them it is hard to write down what the perfect one would be. Choosing between two is much easier. So people compare replies, and the model is pushed towards the kind that people prefer. The long name is reinforcement learning from human feedback, and everybody says RLHF.',
    'The last station is for tasks where a program can check the result, such as a sum or a piece of code. The model tries many times, and the attempts that reached the right answer are made more likely. This is where models learned to write down a long train of thought before they answer.',
    'One thing stays the same through all of this. At every station it is the same file of numbers. Reading, good replies, choices and practice only change the numbers a little further. And when you chat with the finished model, they do not change at all. Your conversation does not teach it anything, at least not in that moment.',
  ],
  real: [
    'The answers of the base model and the chat model in this lesson are recorded from two real files that belong together, Qwen3 0.6B Base and Qwen3 0.6B. The second one is the first one after more training.',
  ],
  check: {
    ask: 'After which station would you first call it an assistant?',
    options: [
      { say: 'After reading the library.', why: 'By then it knows a lot, but it only continues texts. Ask it something, and it may answer with another question.' },
      { say: 'After learning from good replies.', right: true, why: 'Yes. Only there does it see that a question is followed by a helpful answer. The later stations make those answers better.' },
      { say: 'Only after practising tasks.', why: 'Chats existed before this station became common. It mostly helps with tasks that need several steps.' },
    ],
  },
  words: [
    ['Pretraining', 'The long first stage. The model guesses the next piece of a very large amount of text.'],
    ['Base model', 'What comes out of pretraining. It continues texts, and it is not yet an assistant.'],
    ['Fine-tuning', 'More training with a smaller, chosen set of examples.'],
    ['RLHF', 'Reinforcement learning from human feedback. People choose the better of two replies, and the model learns from the choices.'],
  ],
};
