// Part 5. Pretraining. The small run comes from data/growing.json, the answers from data/answers.json.
export const reading = {
  slug: 'reading',
  title: 'Reading the library',
  question: 'Where do the weights come from?',
  where: ['Now everything is on the table. A library cut into pieces. A network with embeddings, attention and layers. A loss, backpropagation and gradient descent. All the weights are still random. It is time to press the button.'],
  idea: ['The apprentice sits down in the library with a strip of paper that covers everything to the right. He reads up to the strip, guesses the next word, moves the strip by one word and sees whether he was right. Then again, on every line of every page. Nobody has to stand beside him and mark the exercises. The book itself has the answers.'],
  task: 'Do four of these exercises. Then watch a real small model at six moments of its training.',
  done: 'You have seen it learn, and you have seen it learn by heart.',
  happened: [
    'This is pretraining. Every position in a text is an exercise with the solution already printed. A page of 500 pieces has 499 of them. Nobody has to write labels, so any text will do, and that is why the library can be so large. It is often called self-supervised learning.',
    'For this lesson we trained a model ourselves, a transformer with 3.5 million weights, on the 8,826 notes of our library. At the start it writes “frect serh muchat anymore”. Its guesses are scattered. None of the 1,024 pieces gets even half a percent, and the loss is 7.0.',
    'After 50 steps it has noticed that some pieces are much more frequent than others. It mostly writes commas and “the”. After 200 steps it says “closed, but I’ll be back soon”. The loss on notes it has never seen is 2.58. Our counting sheet from lesson 7 had 2.80, so the network has beaten it, after about ten seconds of work.',
    'Then we let it go on reading the same notes. Of the six moments you saw, step 400 is the best, with 2.25. After that something happens that you know from lesson 14. On the notes in the library, the loss keeps falling, almost to zero. On new notes it rises again. The model has begun to learn the library by heart. In the end we gave it the beginnings of 83 notes from the library, and it recited 47 of them word for word. Of 75 notes that it had never read, it got 2.',
    'What helps is a larger library. A real model usually reads each text only once or a few times, and there is so much of it that learning everything by heart isn’t possible. It has to find what the texts have in common: spelling, grammar, facts that appear again and again, the way an argument is built. In that sense the weights are a very strong summary of the library, with losses.',
  ],
  real: [
    'With a large model the curve looks the same at the beginning. The loss falls fast, then more and more slowly, for weeks. The people who watch it see one number and a few sample texts, just as you did.',
    'Some texts are still learned by heart, mainly those that appear in thousands of copies, like famous poems, licence texts or the first lines of well-known books. This is one of the reasons for the legal disputes about training data.',
  ],
  check: {
    ask: 'Why does pretraining need no people who write labels?',
    options: [
      { say: 'Because the text itself contains the right answer.', right: true, why: 'Yes. The next piece is already there. You only have to cover it.' },
      { say: 'Because the model knows the answers at the start.', why: 'At the start it knows nothing at all. Its weights are random.' },
      { say: 'Because mistakes don’t matter at this stage.', why: 'They are the whole point. Every mistake moves the weights.' },
    ],
  },
  words: [
    ['Pretraining', 'The long first stage: guessing the next piece, again and again, through the whole library.'],
    ['Self-supervised learning', 'The text is exercise and solution at the same time. Nobody writes labels.'],
  ],
};

export const scale = {
  slug: 'scale',
  title: 'What it costs',
  question: 'Why can only a few companies do this?',
  where: ['Our small model learned in ten seconds on a laptop, and it can write notes about mugs. To write about everything, it needs a larger library, and to make use of a larger library, it needs more weights. What does that cost?'],
  idea: ['You could give the apprentice ten times as many books. But then he also needs a larger head to keep it all, and much more time. If you only do one of them, something is wasted: a big head with few books learns them by heart, and a small head with many books forgets most of them.'],
  task: 'Move the three sliders, for weights, pieces of text and graphics cards. Then find the settings of three real models.',
  done: 'You have seen the bill of three real models.',
  happened: [
    'For every piece of text, the model calculates once forwards and once backwards, and all its weights take part. So the work grows with the number of pieces times the number of weights. Double both, and you have four times the work.',
    'Graphics cards are good at this, because the work consists of an enormous number of multiplications that don’t have to wait for each other. A normal processor has a few very fast workers. A graphics card has thousands of slower ones, and they all multiply at the same moment. A large run connects thousands of such cards for weeks.',
    'Something surprising came out in 2020. When you make the model, the library and the time larger together, the loss falls along a smooth curve that you can predict. These are called scaling laws. They say how low the loss will be before anybody has spent the money. They do not say what the model will then be able to do. In 2022 a second study found that many models had been too large for their libraries, and that weights and text should grow together.',
    'That is why companies dared to spend so much. It wasn’t a bet on an idea, it was a curve that they could continue. It still seems to hold: a team that published its results in November 2026 followed it over a range of ten thousand to one.',
    'But the bill is only one side. With better recipes and cleaner libraries, the same quality costs less each year. And more and more of the effort goes into the stages that come after pretraining, where the model practises.',
  ],
  real: [
    'Three published bills. DeepSeek-V3, December 2024: 671 billion weights, 14.8 trillion pieces of text, 2.8 million hours of graphics cards, which the team puts at 5.6 million dollars for this one run, without the experiments before it. Olmo 3, December 2025, where the library is public as well: 32 billion weights, about 56 days on 1,024 cards, around 2.75 million dollars. Beam, November 2026: 501 billion weights, 23.8 trillion pieces, almost four weeks on 6,144 cards for pretraining alone.',
    'The makers of ChatGPT, Claude and Gemini do not publish such numbers.',
  ],
  check: {
    ask: 'What can scaling laws predict?',
    options: [
      { say: 'How low the loss will get with more weights, text and time.', right: true, why: 'Yes. And only that. Which new abilities come with it, you see afterwards.' },
      { say: 'When a model will be as clever as a person.', why: 'They are about one number, the loss of guessing the next piece.' },
      { say: 'Which company will win.', why: 'They say nothing about that, although many investors have acted as if they did.' },
    ],
  },
  words: [
    ['GPU', 'Graphics card. It does thousands of multiplications at the same time.'],
    ['Scaling laws', 'The loss falls in a predictable way when weights, text and time grow together.'],
  ],
};

export const base = {
  slug: 'base',
  title: 'The base model',
  question: 'What can it do after all that reading?',
  where: ['The library is read, the graphics cards are quiet, and the file with the weights is saved. This is the moment when you would expect a chat. Let us ask it something.'],
  idea: ['The apprentice comes out of the library for the first time. He has read everything, and he has never spoken to anybody. A customer steps up to the counter and asks a question. The apprentice thinks: I know this kind of page. And he goes on with the page.'],
  task: 'Ask the base model three questions. Then get it to do something useful, without training it.',
  done: 'You made it useful with nothing but examples.',
  happened: [
    '“My order arrived broken. What should I do?” The base model goes on: “How can I tell if my order is broken? What should I do if I receive a broken order? Can I return a broken order?” Ask “Who are you?”, and it goes on with “What is your name? What is your age? What is your nationality?” It isn’t making fun of you. It has recognised a list of questions, and it continues the list.',
    'So a base model isn’t an assistant that is still a bit clumsy. It is something else: a program that dreams up documents of the kind it has read. Every question is for it the beginning of some web page.',
    'In lesson 21 we called the weights a very strong summary of the library. That explains a lot of what a base model does. It has read trillions of pieces of text, and its file has room for only a tiny part of them. What stood there in thousands of places is kept well, such as the capital of France. What stood there once is blurred or gone. So it remembers the library like you remember a book you read a year ago. If you need the exact words, put the page in front of it.',
    'But look what happens if you use that. You wrote three messages with a topic behind each, and then a fourth without one: “I was charged twice. Topic:” The base model goes on with “overcharge”. Without the examples it writes “Customer service” and then starts an apology. It has understood the pattern from three examples, and none of its weights has changed.',
    'This is called few-shot prompting, and it works because continuing a pattern is exactly what the model has practised billions of times. It is also useful with today’s chats. If you want an answer in a certain form, show two or three examples. This often helps more than a long explanation.',
    'You can even make an assistant like this. Write a long conversation between a helpful person and somebody with questions, put your own question at the end, and the base model will play the helpful person. It works a little, and it is tiring. In the next part the model learns to do it by itself.',
  ],
  real: ['The answers come from Qwen3 0.6B Base, a small one. Large base models know far more and behave in the same way. Companies rarely publish them, because most people would have no use for them.'],
  check: {
    ask: 'You ask a base model “What is the capital of France?”, and it writes “What is the capital of Germany?” What happened?',
    options: [
      { say: 'It doesn’t know the answer.', why: 'It very likely does. Write “The capital of France is”, and it goes on with “Paris”.' },
      { say: 'It thinks this is a list of quiz questions.', right: true, why: 'Yes. After a quiz question, another quiz question is a good guess.' },
      { say: 'The training went wrong.', why: 'It does exactly what it was trained for.' },
    ],
  },
  words: [
    ['Base model', 'The result of pretraining. It continues texts, and it is not yet an assistant.'],
    ['Prompt', 'The text that you give to a model.'],
    ['Few-shot prompting', 'Showing a few examples in the prompt so that the model continues the pattern.'],
  ],
};
