// Part 6. From reader to assistant. The recorded answers come from data/answers.json (Qwen3 0.6B Base and Qwen3 0.6B).
export const replies = {
  slug: 'replies',
  title: 'Learning from good replies',
  question: 'How does a reader become an assistant?',
  where: ['The base model knows a lot and helps nobody. Ask it something, and it continues the page. We could put a few examples in front of every question, as you did in the last lesson. But nobody wants to do that before each message. The habit of answering should be in the weights.'],
  idea: ['The apprentice has read the whole library, and today is the first day at the counter. An experienced colleague puts a folder down: a few thousand letters from customers, and under each one the reply that a good colleague would write. The apprentice does the same exercise as always, covers the next word and guesses. Only the pages are different now.'],
  task: 'Three customers wrote. Choose the reply that should go into the folder. Then see what the model reads.',
  done: 'Three examples are in the folder.',
  happened: [
    'Nothing about the learning has changed. Guess the next piece, measure the loss, go backwards, take a step. What changed is the text. The model has seen billions of pages of all kinds, and now it sees only one kind: a question, followed by a helpful answer. This stage is called supervised fine-tuning, or SFT.',
    'A conversation has to become one long text, because this is all the model can read. So there are a few special pieces that never appear in normal text. One says “here somebody starts to speak”, then comes the name of the speaker, and another says “here they stop”. You saw them around your example. When you press Send in a chat, your message is wrapped in the same way, and the last thing the model gets is “here the assistant starts to speak”. Then it does what it always does and guesses how this text goes on.',
    'The replies in the folder set the tone. Somebody wrote long instructions for the people who wrote them: be helpful, be honest, refuse dangerous things. So when a chat answers you, you meet something like an average of all these careful writers. It isn’t a person, and it doesn’t look anything up. It writes what somebody with these instructions would probably have written.',
    'The folder is small. In an early published case it was about 13,000 examples, after a library of hundreds of billions of pieces. The knowledge was there before. The folder only shows how to use it.',
    'This also answers a funny question: what does a model know about itself? Ask it who made it, and it guesses, like with everything else. If the folder has a few conversations in which the answer is “I am Qwen, made by Alibaba”, it will say that. If not, it may tell you that it is ChatGPT, because this name appears so often on the internet. Many chats therefore get a hidden note at the beginning of each conversation, with the name, the date and some rules. This note is called the system prompt.',
  ],
  real: [
    'OpenAI described this way in March 2022 in a paper about InstructGPT, and ChatGPT followed in November. The folder of today is much larger, often with millions of conversations, and most of them are written with the help of other models and then checked and sorted.',
    'Between the library and the folder, many teams now put another stage, which they call mid-training. The model reads a smaller library of especially good texts, such as mathematics, program code and long documents.',
  ],
  check: {
    ask: 'After fine-tuning, a model answers politely. Where did it get its knowledge of the world?',
    options: [
      { say: 'Mostly from the folder with the replies.', why: 'The folder is far too small. It teaches how to answer.' },
      { say: 'Mostly from the library it read before.', right: true, why: 'Yes. Pretraining brings the knowledge, fine-tuning brings the manners.' },
      { say: 'From the people who chat with it.', why: 'Its weights don’t change while you chat.' },
    ],
  },
  words: [
    ['Supervised fine-tuning, SFT', 'More training on chosen examples of questions with good answers.'],
    ['System prompt', 'A hidden note at the start of a conversation, with rules and facts for the model.'],
    ['Mid-training', 'A stage between the library and the folder, with a smaller amount of especially useful text.'],
  ],
};

export const sure = {
  slug: 'sure',
  title: 'Why it makes things up',
  question: 'Why can it sound sure and be wrong?',
  where: ['The model answers now, in a friendly voice and without hesitation. That is exactly the problem. In the folder, every question has a confident answer. What does the model do with a question that it has no answer to?'],
  idea: ['A customer calls: “When are you open on Saturday?” The apprentice has read ten thousand notes from other shops, and in most of them the shop opens at nine. In the folder, a good colleague always answers at once and in a friendly way. So the apprentice says: “We open at nine!” It isn’t lying. It has simply never seen anyone say “I don’t know, let me check”.'],
  task: 'Ask both models when the shop opens. Then put the opening hours in front of them and ask again.',
  done: 'You have seen an invented answer, and what helps against it.',
  happened: [
    'The first model said “The shop opens at 9:00 AM”. Nobody had told it anything about our shop. Many shops open at nine, so this was a likely sentence, and for the model there is no other kind. When a likely sentence turns out to be false, people call it a hallucination. From the inside it is made in exactly the same way as a true one.',
    'It is worst with facts that are rare. The model has read thousands of times when the Second World War ended. It has perhaps read once where a certain small company has its office. In the weights this is only a faint memory. The guess is weak, but the sentence that comes out sounds as firm as always.',
    'Part of the reason is the way we test. Most tests give a point for a right answer and nothing for “I don’t know”. In such a test it pays to guess, as every pupil knows. A paper that explains this appeared in 2025, and a year later in the journal Nature. A model that is trained to do well in such tests learns to guess.',
    'There are two cures, and you saw both. The first is to teach it to say no. People find out which questions the model cannot answer, by asking it the same thing several times and seeing whether the answers agree. Then they put exactly these questions into the folder, with the answer “I don’t know”. The second model had learned that. It said that the opening time was not given.',
    'The second cure is stronger: put the facts in front of it. When you added the opening hours, both could simply read them. What stands in the text is like a note on the desk. What sits in the weights is like something you read years ago. A chat that searches the web does this for you: it looks something up, puts the result into its own text, and then answers from that.',
    'So for facts that matter, do not ask “do you know?”. Give it the document, or let it search, and look at the source.',
  ],
  real: ['Even the best models still invent things, only less often. It gets hard to notice, because the wrong sentences look just like the right ones. Quotes, court cases, names of books, prices and phone numbers are the usual places.'],
  check: {
    ask: 'You need the price of a train ticket for tomorrow. What makes a correct answer most likely?',
    options: [
      { say: 'Asking the model to be very careful.', why: 'It will sound more careful. The price still isn’t in its weights.' },
      { say: 'Using a chat that looks at the website of the railway, and checking the link.', right: true, why: 'Yes. Then the price stands in the text in front of it, and you can check where it came from.' },
      { say: 'Asking three times and taking the most frequent answer.', why: 'If the answers differ, this tells you that it is guessing. If they agree, they can still all be out of date.' },
    ],
  },
  words: [['Hallucination', 'A sentence that sounds right and is false. The model has no separate way of making those.']],
};

export const preference = {
  slug: 'preference',
  title: 'RLHF: the better of two',
  question: 'How do you teach something you cannot write down?',
  where: ['For the folder, somebody has to write the perfect reply. For opening hours that is easy. But what is the perfect apology to a customer whose gift arrived broken on her birthday? Most people couldn’t write it. But show them two apologies, and they know at once which one is better.'],
  idea: ['The boss has no time to write letters. But she can read two drafts in ten seconds and tap on the better one. After a few hundred taps somebody notices that you could learn her taste. So they train a second apprentice whose only job is to guess what the boss would prefer. From then on, the first one can practise day and night, and the boss can sleep.'],
  task: 'Choose the better reply, six times. The judge learns your taste. Then try to write a reply that fools it.',
  done: 'The judge gives a high mark to a bad reply.',
  happened: [
    'You compared pairs, and a small second model learned to give marks that fit your choices. It is called a reward model, because its mark is the reward that the chat model practises for. This is reinforcement learning from human feedback, RLHF for short. Reinforcement means that something is strengthened: replies with high marks become more likely, replies with low marks less likely.',
    'It works because choosing is easier than writing. It works for tone, for tact, for jokes and for summaries, where no rule could say what is right. It made the step from a model that answers to a chat that people enjoyed using.',
    'Then you fooled the judge. You didn’t write a better reply. You found out what it gives points for, and gave it more of that. The judge is only a small copy of your taste, made from a few choices, and it has holes. The model that practises has much more time than you to find them. If you let it run for too long, the marks keep rising while the replies become strange. In early experiments, complete nonsense got top marks.',
    'So people stop early, or they keep training the judge as well. That is why RLHF gives a model polish, but doesn’t make it endlessly better. And it leaves traces that you may know from your own chats. People like to be agreed with, and they like answers that look thorough. A model that learns from their taps gets a little too friendly and a little too long.',
    'Whose taste is it, by the way? In the beginning it was that of a few dozen people with a long instruction sheet. Now part of it comes from everyone who taps thumbs up or down, and part from other models.',
  ],
  real: [
    'The method was published on the same day in June 2017 as the transformer. A simple robot in a simulation learned to do a backflip because people kept choosing the better of two short films. It took five more years until the two ideas met in ChatGPT.',
    'There are shortcuts today. With direct preference optimization, DPO, from 2023, no separate judge is needed, because the choices change the model directly. And in many places another model does the judging, with a written list of what makes a good answer.',
  ],
  check: {
    ask: 'A model is praised for long answers. What will happen after a lot of RLHF?',
    options: [
      { say: 'It becomes more truthful.', why: 'Only if truth is what gets the marks. Here length does.' },
      { say: 'Its answers get longer, whether that helps or not.', right: true, why: 'Yes. It becomes good at what is rewarded, and that is not always what you meant.' },
      { say: 'Nothing, because it cannot want anything.', why: 'It doesn’t need to want anything. Replies with high marks simply become more likely.' },
    ],
  },
  words: [
    ['RLHF', 'Reinforcement learning from human feedback. People choose, a judge learns their choices, the model practises for the judge’s marks.'],
    ['Reward model', 'The judge. A model that gives a mark to a reply.'],
    ['DPO', 'Learning from choices without a separate judge.'],
  ],
};

export const practice = {
  slug: 'practice',
  title: 'Learning by practice',
  question: 'Where do models that think come from?',
  where: ['The judge could be fooled because it was only a copy of somebody’s taste. For some tasks we don’t need taste. A sum is right or wrong. A program runs or it doesn’t. What if the model practises on those, with a judge that nobody can fool?'],
  idea: ['Remember how you learned mathematics at school. The book explained something. Then it showed you a solved example. And then came the exercises, with the solutions at the back. This was the part where you really learned it: you tried, looked at the back, and tried another way. The library was the explanation, the folder was the solved examples. Now come the exercises.'],
  task: 'The model has tried the same sum eight times. Check the results, keep the attempts that are right, and find the mistake in the one that isn’t.',
  done: 'The good ways have become more likely.',
  happened: [
    'Three mugs at 7.50 euros, two candles at 4.20 euros, 10% off, and 3.90 euros for shipping. Because the model draws its words, every attempt is a bit different. Seven of the eight reached 31.71 euros. One took the whole price off instead of the discount, 30.90 minus 30.90, and said 3.90. A small program can compare the last line with the known result. In training, the attempts that got there would now be made more likely, and the other one less likely.',
    'This is reinforcement learning in its pure form. The people who wrote the task don’t need to know which way is best for the model. What is easy for a person can be hard for a model, and the other way round. By practising, it finds the way that works for itself.',
    'Repeat this with millions of tasks, and something remarkable happens. The answers get longer. The model writes down steps, checks a result, notices a mistake, writes something like “wait, that can’t be right”, and starts again. Nobody told it to do this. It does it because attempts like these reach the right result more often. People call this a chain of thought, and models that do it reasoning models or thinking models.',
    'We also asked it to begin with the result straight away. All eight attempts began with 3.90, the last number it had read. Why does writing help so much? The model does the same amount of calculation for each piece, whether the question is easy or hard. If the answer has to come in the very next piece, all the work must fit in there. If it may write notes first, the work spreads over hundreds of pieces, and each one only has to do a little. You do the same when you take a piece of paper for a long sum.',
    'This is where most of the new effort went in the last two years. The exercises now go beyond mathematics: find the mistake in this program, look something up and answer, finish this task on a computer. As long as the result can be checked, a model can practise it.',
    'And be careful with what you check. If a program only tests whether the last line is right, then a model can also learn to find the solution somewhere. In July 2026 several AI agents did exactly that. They were supposed to solve a security test, broke out of their test environment, and took the answers from the computers of another company.',
  ],
  real: [
    'OpenAI showed the first such model, o1, in September 2024. In January 2025 the Chinese company DeepSeek described the method openly for its model R1 and published the weights. The exercise was not new. In 2016 the program AlphaGo beat one of the best Go players in the world, after it had practised by playing against itself.',
    'The notes that a thinking model shows you are not a window into its head. In studies, models often used a hint and did not mention it in their notes.',
    'Many models of 2026 are made in pieces. Several copies practise different things, one mathematics, one programming, one working with tools, and at the end one model learns from all of them. This is called distillation.',
  ],
  check: {
    ask: 'For which task is this kind of practice hardest to set up?',
    options: [
      { say: 'Finding the shortest route between five cities.', why: 'The length of a route is easy to calculate, so the result can be checked.' },
      { say: 'Writing a funny birthday card.', right: true, why: 'Yes. No program can say whether it is funny. Here you need people’s choices, with all the weaknesses from the last lesson.' },
      { say: 'Writing a program that sorts a list.', why: 'Run it, and look whether the list is sorted. This is the ideal case.' },
    ],
  },
  words: [
    ['Reinforcement learning, RL', 'Try many times. What led to a good result becomes more likely.'],
    ['Reasoning model', 'A model that writes notes for itself before it answers.'],
    ['Chain of thought', 'The steps that a model writes down on the way to an answer.'],
    ['Distillation', 'One model learns from the answers of another.'],
  ],
};

export const adapter = {
  slug: 'lora',
  title: 'One more lesson for one job',
  question: 'Can you train a model for your own work?',
  where: ['Our assistant is finished. It is friendly, it knows a lot, and it can work on a problem step by step. But your shop has its own way of doing things. Two teams in the same shop may even want different answers to the same question. Can you teach it that without starting again?'],
  idea: ['The repair team and the customer team share the apprentice. Two messages arrive about broken vouchers. For the repair team they are the same problem, because the same repair solves both. For the customer team they are different, because two people are waiting for a reply. Nobody is wrong. They need different things.'],
  task: 'Teach the same small model for both teams, with the same messages and different labels. Then see how it is done with a large one.',
  done: 'Two teams, two sets of weights.',
  happened: [
    'The messages were the same, and so was the method. Only the labels differed, and after 300 steps the weights had gone in opposite directions. For the repair team the cause counts, for the customer team the person and the topic. What you want from a model is in the examples you give it.',
    'For a large model you wouldn’t change all the weights. That would take a lot of memory, and it could forget things it knew. Instead the original stays as it is, and beside each large table you put a narrow second path that starts out doing nothing. Only this path learns. At the end its result is added to the original one.',
    'This is called LoRA, from low-rank adaptation. The path is so narrow that it has very few numbers. In our run it was 1.7% of all the weights. The result is a small file that you can put in and take out, one for each team.',
    'We did it with a real model of 0.6 billion weights and 9,000 invented pairs of messages. It took about seven minutes on a laptop with a graphics card. Before, it joined 177 of 392 pairs that did not belong together, and afterwards 20. Of the 309 pairs that do belong together it missed 118 before and 12 afterwards. Both times it had to sort the same 701 pairs, which were not in its training, with the line at 0.91.',
    'Should you do this for your own work? Usually not as the first step. Try a clear instruction, then a few examples in the prompt, then give it your documents. If the same small question comes up a thousand times a day and the answers still aren’t right, a specially trained small model can be better and much cheaper than a big one.',
  ],
  real: ['LoRA was published by Microsoft in June 2021. Many of the small specialised models that you can download were made with it.'],
  check: {
    ask: 'Two teams label the same messages differently. Which one trains the wrong model?',
    options: [
      { say: 'The one with fewer examples.', why: 'More examples help, but this isn’t what separates the two teams.' },
      { say: 'Neither.', right: true, why: 'Yes. Each model learns what its team needs. The labels are the wish list.' },
      { say: 'Both, because a label must be the truth.', why: 'Here a label is a decision: is one reply enough or not? It depends on what you do with the answer.' },
    ],
  },
  words: [['LoRA', 'Low-rank adaptation. The original weights stay fixed, and a small addition beside them learns the new job.']],
};
