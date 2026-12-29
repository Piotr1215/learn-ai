// Part 3. How a machine learns. The numbers written here come from js/math.js and are checked in the tests.
export const neuron = {
  slug: 'neuron',
  title: 'An artificial neuron',
  question: 'How can a program learn a habit?',
  where: [
    'Counting took us surprisingly far, but the table knows only the pairs it has seen. We need a program that learns something more general, and that means weights: numbers that can be changed a little at a time.',
    'A language model has too many of them to watch. So we leave the note on the counter for a while and take a much smaller job, with four numbers. You can see every one of them move, and nothing about the method changes when there are billions.',
  ],
  idea: ['The shop has a pile of messages. Two of them may be about the same problem, and then one repair is enough. The apprentice should learn to say “same” or “different”. He gets three clues for each pair: is it the same person, the same topic, the same cause? What he doesn’t know is how much each clue should count.'],
  task: 'First decide a few pairs yourself. Then turn the weights until the apprentice agrees with the repair team.',
  done: 'The apprentice sorts both pairs the way the team does.',
  happened: [
    'You built an artificial neuron. It is much simpler than the name sounds. It takes each clue, multiplies it with a weight, and adds everything up. A large weight says that this clue matters. A weight of zero says ignore it. A weight below zero says that this clue speaks against it.',
    'One more number is added at the end, whatever the clues are. We call it the starting lean. It says what the neuron thinks before it has seen anything. In books it is called the bias.',
    'The sum can be any number, and we want a score between 0 and 1. So the sum goes through a curve. Large sums end up close to 1, very negative ones close to 0, and a sum of zero becomes 0.5, which means that the neuron has no opinion. Notice how the dial moves a lot around the middle and hardly at all near the ends. A neuron that is already sure is hard to impress.',
    'Then you compared the score with the label, which is the answer the team wants. This is the important part. The neuron doesn’t know what a repair is. The labels tell it what is wanted, and the weights are what it can change to get there.',
    'You turned the weights by hand, with your eyes on the dial. That works with four numbers. With a thousand you would never finish. So we need two things: a number that says how wrong the neuron is, and a method that says which way to turn each weight. These are the next lessons.',
  ],
  real: [
    'Frank Rosenblatt showed a machine with such neurons in 1958 and called it the perceptron. The newspapers expected a machine that would soon walk and talk. It could learn to sort simple pictures into two groups.',
    'The word neuron is borrowed from the brain, where a nerve cell also collects signals and passes something on. The comparison ends there. This is a sum and a curve.',
  ],
  check: {
    ask: 'The clue “same person” is present, and its weight is 0. What happens to the score?',
    options: [
      { say: 'Nothing.', right: true, why: 'Yes. One times zero is zero, so this clue adds nothing to the sum.' },
      { say: 'It goes to 0.', why: 'The weight of zero removes only this clue. The other clues and the starting lean still count.' },
      { say: 'It goes to 0.5.', why: 'Only if everything else adds up to zero as well.' },
    ],
  },
  words: [
    ['Neuron', 'Clues times weights, all added up, and then a curve that turns the sum into a score.'],
    ['Bias', 'A number that is always added, whatever the clues say. Here it is called the starting lean.'],
    ['Label', 'The answer that somebody wants for an example.'],
  ],
};

export const loss = {
  slug: 'loss',
  title: 'Loss: how wrong was the guess?',
  question: 'How does it notice that it is wrong?',
  where: ['You looked at the dial and saw that it pointed in the wrong direction. A program has no eyes for that. It needs a number that is large when the guess was bad and small when it was good.'],
  idea: ['The apprentice gets no lecture after a mistake, only a bill. A wrong guess made carefully costs a little. A wrong guess made with great confidence costs a lot. After a while he learns to be confident only when there is a reason for it.'],
  task: 'Pick the guess that costs more. Then use the four sliders to bring the average below 0.10.',
  done: 'The average loss of the eight pairs is below 0.10.',
  happened: [
    'The number on the bill is called loss. To find it, look at only one thing: how much chance did the neuron give to the answer that was right? All of it, and the loss is 0. Half, and the loss is 0.69. A tenth, and it is already 2.3. The closer the right answer gets to no chance at all, the faster the loss grows.',
    'You could also count mistakes, one point for each. That would be easier to understand, and useless for learning. Turn a weight a little, and in most cases the number of mistakes stays the same, so you wouldn’t know whether you are on the right way. The loss moves with every small turn. It tells you “a little better” long before the answer flips.',
    'One pair is not enough either. Weights that are perfect for one pair can be terrible for the next. That is why the page shows the average of all eight pairs. Whatever you do, the average should go down.',
    'Look at what happened to the job. “Learn to sort messages” was a wish. “Make this one number smaller by changing four other numbers” is something a program can do. Every model in this course, up to the largest, is trained by making a loss smaller.',
  ],
  real: [
    'This way of measuring is called cross-entropy. When a language model trains, the right answer is the piece of text that really comes next, and the loss asks how much chance the model gave to it. Everything else on the bill stays the same.',
  ],
  more: ['Loss when the right answer got the chance p', 'The loss is minus the natural logarithm of p. For p = 0.95 it is 0.05, for p = 0.35 it is 1.05, and for p = 0.5 it is 0.69. Chances multiply when several things have to happen together, and the logarithm turns this into adding, so the losses of many examples can simply be added up.'],
  check: {
    ask: 'Two models give the wrong answer. The first gave the right one a chance of 40%, the second 1%. Which has the larger loss?',
    options: [
      { say: 'They are the same, both are wrong.', why: 'The loss looks at the chance of the right answer, so it sees a difference between nearly right and completely wrong.' },
      { say: 'The second.', right: true, why: 'Yes. It was very sure of something wrong. Its loss is 4.6, the loss of the first is 0.92.' },
      { say: 'The first.', why: 'The first gave the right answer much more chance, so it pays less.' },
    ],
  },
  words: [['Loss', 'One number for how wrong the guesses are. Zero would be perfect.'], ['Cross-entropy', 'The usual way to measure that loss: how little chance did the right answer get?']],
};

export const descent = {
  slug: 'descent',
  title: 'Gradient descent: a walk down in the fog',
  question: 'Which way should a weight turn?',
  where: ['Now a single number says how wrong we are. You made it smaller by trying: a little to the right, better, a little more, worse again. With four sliders that takes a minute. With billions, trying is hopeless. Can we know the right direction before we move?'],
  idea: ['Imagine you stand on a hill in thick fog, and you want to get down into the valley. You cannot see the valley. But you can feel with your feet how the ground tilts, right where you stand. So you take a step in the direction that goes down, stop, and feel again. You need no map. The ground under your feet is enough.'],
  task: 'Feel the slope, take a step down, and repeat until the ground is almost flat.',
  done: 'You are at the bottom. The slope is almost zero.',
  happened: [
    'The hill is a picture of the loss. From left to right you see all possible values of one weight, and the height shows how large the loss would be with that value. Training means finding a low place on it.',
    'The computer doesn’t see this picture. To draw it, somebody would have to work out the loss for every possible weight. What the computer can work out cheaply is the slope at the place where it stands: if I make this weight a tiny bit larger, does the loss rise or fall, and how fast? This slope is called the gradient.',
    'The rule has two parts. Go against the slope, so when the ground rises to the right, step to the left. And let the slope decide the length: where it is steep, take a longer step, where it is almost flat, a short one. That is why your steps became smaller near the bottom, without anybody telling you to be careful.',
    'With two weights the hill becomes a landscape, and at each place there are two slopes, one for each direction. With four weights nobody can draw it any more, and nothing changes. Each weight has its own slope, and all of them take their step at the same moment. This is what happens when you press “Take one step” in the second part: eight pairs go in, one loss comes out, and four weights move.',
    'Going down step by step is called gradient descent. One look at the examples and one move of all the weights is a training step. For our eight pairs the average loss falls from 0.69 to 0.07 in a hundred steps. In the last lesson you got there by hand, because you could look at the whole thing and think about it. The computer didn’t need to understand anything. It only followed the slopes.',
    'Can it get stuck in a small hollow that isn’t the deepest? In our picture, yes. For very large models it turned out to be a smaller problem than people feared. With so many directions there is nearly always one that still leads down.',
  ],
  real: [
    'A large model doesn’t look at all its examples before it moves. That would be the whole library for one step. It takes a small random handful, a batch, works out the slope for these, and steps. The direction is a little wrong each time, and over many steps that evens out.',
    'The idea is much older than computers. The mathematician Augustin-Louis Cauchy described it in 1847.',
  ],
  check: {
    ask: 'For one weight the slope is exactly zero. What does gradient descent do with it?',
    options: [
      { say: 'It leaves it where it is.', right: true, why: 'Yes. The step is as long as the slope tells it to be, so no slope means no step. In this direction the ground is flat.' },
      { say: 'It sets it to zero.', why: 'The slope is zero, not the weight. The weight keeps its value, whatever that is.' },
      { say: 'It takes the largest possible step.', why: 'It is the other way round. Steep ground gives long steps.' },
    ],
  },
  words: [
    ['Gradient', 'The slope of the loss for each weight. It says which way is up and how steep it is.'],
    ['Gradient descent', 'Move every weight a little against its slope, and repeat.'],
    ['Training step', 'One look at some examples, and one small change of all weights.'],
    ['Batch', 'The handful of examples that one step looks at.'],
  ],
};

export const stride = {
  slug: 'stride',
  title: 'How big should a step be?',
  question: 'Why not take bigger steps and be done sooner?',
  where: ['The slope tells you the direction. It also says that steep ground needs a longer step than flat ground. But how long is long? Somebody has to choose the size of the boots.'],
  idea: ['Back to the hill in the fog. With tiny steps you will arrive, but it may take all night. With giant steps you jump across the valley and land on the opposite side, perhaps higher than before.'],
  task: 'Take five steps with each of the three sizes, and watch the loss.',
  done: 'You have seen all three walks.',
  happened: [
    'The size of the boots is called the learning rate. Every slope is multiplied with it before the weight moves. It isn’t learned. A person sets it, and it is one of the first things that people get wrong.',
    'With the small one, everything goes down nicely, and after a hundred steps the loss is still 0.50. With the regular one it is 0.07 by then. With the large one something odd happens. After three steps the loss is 1.19, much higher than at the start. The walk jumped over the valley. In this small example it found its way back. In a large model such a jump can ruin days of work.',
    'So people start carefully, get faster, and slow down again towards the end. The long steps cover the distance, and the short ones find the bottom.',
  ],
  real: ['When a large model is trained, somebody watches the curve of the loss all the time, a bit like a pulse. If it suddenly jumps up, they go back to a saved copy of the weights and continue from there with other settings.'],
  check: {
    ask: 'The loss jumps up and down from step to step and doesn’t get lower. What would you try first?',
    options: [
      { say: 'A smaller learning rate.', right: true, why: 'Yes. This is what it looks like when the steps jump back and forth across the valley.' },
      { say: 'A larger learning rate.', why: 'Then the jumps get even bigger.' },
      { say: 'More steps of the same size.', why: 'It would keep jumping across the same valley.' },
    ],
  },
  words: [['Learning rate', 'How far the weights move for a given slope. A person chooses it.']],
};

export const layer = {
  slug: 'layer',
  title: 'Why one neuron is not enough',
  question: 'What can a single neuron never learn?',
  where: ['A neuron can learn its weights, and you know how. So why not take one neuron with a great many clues and be done? Because there are simple rules that it cannot learn, whatever its weights are. You will find one now.'],
  idea: ['The shop has a rule at the till. A customer with a voucher gets a discount. A customer with a loyalty card gets a discount too. But the two cannot be combined, so somebody who shows both gets none. Every apprentice understands this in ten seconds.'],
  task: 'Try to find weights for one neuron that get all four customers right. When you have had enough, add a second layer.',
  done: 'All four customers are right, with two layers.',
  happened: [
    'You could get three customers right, never four. This isn’t because you did not try long enough. The voucher alone has to lift the sum above the line, and so does the card alone. If a customer has both, the neuron can only add, so the sum is even higher. It has no way to say “each of them, but not together”.',
    'Then you added two neurons in between. The first answers “does the customer have at least one of the two?” The second answers “does the customer have both?” Neither of them knows the rule. The last neuron takes their answers as its clues: yes for the first, minus a lot for the second. Now the rule is easy.',
    'The neurons in between are a layer. They turn the clues we have into better clues for the next one. That is the whole reason for depth. A first layer finds simple things, the next one combines them, and so on. A network is simply many neurons in layers, each layer reading the answers of the one before.',
    'One detail matters more than it seems. Between the layers there has to be a curve, such as the one that makes the dial. Without it, two layers of adding and multiplying would melt together into one, and we would be back at the single neuron.',
    'In our example you could name what the two neurons do. In a trained network nobody assigns these jobs. Training finds them, and often it is hard to say in words what a neuron has become.',
    'But now there is a new problem. The labels tell us only what the last neuron should have said. Nobody can tell the ones in the middle what their answer should have been. How should they learn?',
  ],
  real: ['In 1969 Marvin Minsky and Seymour Papert published a book that showed exactly what such single-layer machines cannot do. Our rule is the best-known example, and programmers call it XOR. People already knew that more layers would help. What was missing was a practical way to train them.'],
  check: {
    ask: 'Why do two layers solve the rule at the till?',
    options: [
      { say: 'Because two layers have more numbers.', why: 'More weights on a single neuron would not help. What matters is that the last neuron gets new clues, made by the ones before.' },
      { say: 'Because the first layer makes new clues, such as “has both”, that the last neuron can use.', right: true, why: 'Yes. With the clue “has both”, the rule is only a sum again.' },
      { say: 'Because the rule was typed into the network.', why: 'You set the weights by hand here so that you could see it. In real training they are found by gradient descent.' },
    ],
  },
  words: [
    ['Layer', 'A row of neurons that read the same input. Their answers are the input of the next layer.'],
    ['Neural network', 'Neurons in layers, one layer after the other.'],
  ],
};

export const blame = {
  slug: 'backpropagation',
  title: 'Backpropagation: who was to blame?',
  question: 'How do the layers in the middle learn?',
  where: [
    'Gradient descent needs a slope for every weight. For the last neuron that is easy, because its answer can be compared with the label. But a weight in the middle never touches the answer directly. How much of the mistake belongs to it?',
    'To see the method we take the plainest network there is: one clue, two weights, one after the other, and no curve in between. It is simpler than the rule at the till, so that you can follow every number.',
  ],
  idea: ['The parcel arrived late, and the boss wants to know why. She doesn’t question the whole company. She starts at the end. The driver says: I was late because I left late. So she goes to the warehouse, and they say: we packed late because the list came late. At each desk she asks one question: how much of the delay came through you? Then she goes on to the desk before.'],
  task: 'First calculate forwards. Then start at the loss and walk back, one connection at a time.',
  done: 'Every weight has its share. Now take the step.',
  happened: [
    'Forwards first. The clue was 2. Times the first weight, 3, makes 6. Times the second weight, 0.5, makes the guess, 3. The right answer was 5. The loss is the distance times itself, so 2 times 2, which is 4.',
    'Then you went backwards, and at each place you asked the same question as on the hill: if this number were a tiny bit larger, what would the loss do? For the guess the answer was −4. The minus says that a larger guess would lower the loss.',
    'The second weight is multiplied by the 6 that came in. So a small change of this weight changes the guess six times as much, and its share is −4 times 6, which is −24. The number in the middle is multiplied by 0.5 on its way to the guess, so only half of the change arrives. Its share is −2. And the first weight is multiplied by the clue 2, so its share is −2 times 2, which is −4.',
    'Look at what you needed at each stop. Only the share that came from the right, and the number that had passed through on the way there. You never needed the whole network at once. Every stop does one small multiplication and passes the result on to the left. If a number was used in several places, the shares that come back from them are added up.',
    'That is backpropagation. The mistake propagates back, which means it travels backwards through the network. The shares are the gradient from the last two lessons, and now every weight has one, no matter how deep it sits. They are not slices of a cake, so they don’t add up to 4. Each one says how strongly the loss reacts to that number.',
    'Why not simply try out each weight, one after the other? You could. Change one a little, run the network, look at the loss. For two weights this is fine. For 596 million you would need 596 million runs for a single step. Backpropagation gets all the slopes from one walk forwards and one walk back.',
    'Then came the step. Each weight moved against its share, by a hundredth of it: 0.5 became 0.74, and 3 became 3.04. The guess is now 4.50, and the loss fell from 4 to 0.25. The second weight moved more, because the loss reacts to it more strongly.',
    'Backpropagation and gradient descent are often mixed up. Backpropagation finds the slopes. Gradient descent uses them to take the step. A training step uses both: forwards, loss, backwards, step.',
  ],
  real: [
    'David Rumelhart, Geoffrey Hinton and Ronald Williams made the method famous in 1986. Others had found the mathematics before them. Every large language model is trained with it today.',
    'Nobody writes the way back by hand any more. The programs that people use for this remember every calculation on the way forwards and produce the way back by themselves.',
  ],
  more: ['The name in a mathematics book', 'This is the chain rule. If the loss depends on the guess, and the guess depends on a weight, you multiply the two slopes. With a curve between the layers there is one more stop on the way, and its slope is multiplied in the same way.', 'The step, written out: move against each slope, by a hundredth of it. −4 gives a rise of 0.04, so 3 becomes 3.04. −24 gives a rise of 0.24, so 0.5 becomes 0.74. Both slopes were worked out with the old weights.'],
  check: {
    ask: 'Imagine the clue had been 0 instead of 2. Which share would the first weight get?',
    options: [
      { say: 'The same, −4.', why: 'The share is multiplied by what passed through. Here nothing did.' },
      { say: 'Zero.', right: true, why: 'Yes. Its share is multiplied by the clue, and the clue is zero. It took no part in this guess, so this example teaches it nothing.' },
      { say: 'A larger one, because it did nothing.', why: 'Only what contributed to the guess gets a share of the mistake.' },
    ],
  },
  words: [
    ['Backpropagation', 'Starting at the loss, work out the share of every weight by going backwards through the network once.'],
    ['Forward pass, backward pass', 'The way from the input to the loss, and the way back that finds the slopes.'],
  ],
};

export const exam = {
  slug: 'exam',
  title: 'Did it learn or memorise?',
  question: 'What does it do with messages it has never seen?',
  where: ['The loss on our eight pairs is close to zero. That sounds like success. But there is a boring way to reach it: learn the eight answers by heart. How can you tell the difference?'],
  idea: ['You wouldn’t test an apprentice with the same exercises he has just practised. You would keep a few back, in a drawer, and take them out at the end.'],
  task: 'Test the trained neuron on eleven new pairs. Then move the line between “same” and “different”, and see which mistakes you trade for which.',
  done: 'You have seen both kinds of mistake.',
  happened: [
    'The examples in the drawer are called held-out data. The model never trains on them. If it does well there too, it has learned something general. If it does well only on the examples it practised, it has memorised them. This is called overfitting.',
    'Overfitting gets more likely when a model has many weights and few examples. In lesson 8 there were four weights and eight pairs, so there was not much room for learning by heart. A network with a million weights could store our eight pairs easily and be useless on the ninth. The best cure is more and more varied examples.',
    'Then you moved the line. The score itself didn’t change, only what you make of it. With a low line, more pairs are joined, and some of them wrongly. With a high line, you are careful and miss some that belong together. There is no perfect place for it. It depends on which mistake is worse for you, and only you can know that.',
    'And be careful with the drawer. If you look into it after each change and pick the setting that does best there, you are slowly teaching to the test. That is why people keep two sets: one to choose the settings, and one that is opened only once, at the very end.',
  ],
  real: ['The same question comes up with the big models. They have read so much that a public exam may have been part of the library, together with the answers. A high score in such a test can be learned by heart. That is why new tests keep appearing, and why some of them are kept secret.'],
  check: {
    ask: 'A model has almost no loss on the examples it trained on, and a high loss on held-out ones. What happened?',
    options: [
      { say: 'It needs to train longer on the same examples.', why: 'This would make it even better at repeating them.' },
      { say: 'It memorised the examples.', right: true, why: 'Yes, this is overfitting. More varied examples would help, or stopping earlier.' },
      { say: 'The held-out examples are wrong.', why: 'This can happen, but the usual reason is that the model learned the examples and not what they have in common.' },
    ],
  },
  words: [
    ['Held-out data', 'Examples that are never used for training, only for testing.'],
    ['Overfitting', 'Good on the practised examples, bad on new ones.'],
  ],
};
