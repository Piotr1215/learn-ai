# Sources

The [sampling exercise](https://learn-ai.cloudrumble.net/#chances) uses `data/draws.json` from `tools/draws.py`, the second set of draws in `data/second.json` and the separate gift prompt in `data/gifts.json`. We chose two spins after seeing the results, the fifth and second recorded draws at temperature 0.75. The pinned spin reuses the second draw at 0.25 and 1. The wheel groups the smaller slices and uses the recorded, rounded sizes. The words come from the original full precision draws. The opening days in the exercise are invented.

The [reward exercise](https://learn-ai.cloudrumble.net/#practice) uses `data/tram.json` from `tools/tram.py`. We wrote the loop, sampling settings and first-line rule before running Qwen3 0.6B at revision `c1899de2`. We sampled eight continuations per starting station and prompt format with a fixed seed per batch. Every continuation is included, capped at 18 pieces. We chose the Museum example and whole-recording comparison after seeing the line breaks. The checker scores the final station name it can read, case-insensitively. A match does not establish that the reply finished or described a valid trip. The browser uses `reinforce` from `js/lab.js` to simulate the change in two habits. The bill examples in the reading come from `data/attempts.json` and `tools/attempts.py`.

[Supervised fine-tuning](https://learn-ai.cloudrumble.net/#replies) uses `data/voices.json` from `tools/voices.py`. We trained eight low-rank adapters on Qwen3 0.6B Base, one run for each combination of three habits. Each run used 36 examples over eight passes. We fixed the examples and eight test questions before the first run. The data includes every reply with an empty prompt history, with three examples on the page, and with an adapter but no examples on the page. We used the first demonstration from each chosen group in the prompt comparison. The script checks the frozen base tables beside each adapter against copies made before training. We chose the test for an out-of-place habit after seeing the recorded answers. The test uses the wording at the start of a reply. It does not measure a cause inside the network.

The [full Python program on fine-tuning](python/replies.py) uses `data/folders.json` from `tools/folders.py`. Each of 16 folders has 12 demonstrations per type of letter. We start from Qwen3 0.6B Base with a fresh low-rank adapter and fit only the reply tokens, for eight passes. One training run per folder. The same eight prompts, without demonstrations, go to the base model and each trained variant. The saved continuations use greedy decoding capped at 60 new tokens. The program prints the results for the selected folder.

The [scaling exercise](https://learn-ai.cloudrumble.net/#scale) compares the [Olmo 3 estimate in section 2.4](https://arxiv.org/pdf/2512.13961#page=7) with hypothetical rentals. The reported time includes evaluation and post-training. The extra cards and waiting time are our assumptions. Separately, `tools/more_text.py` trained a fixed-size transformer on five subsets of `tools/library.txt` with three seeds per size. `data/more-text.json` includes the lowest validation loss per run, its step, the loss on the same validation notes at step 800 and a comparison with `tools/other-text.txt` (the site plan at `28bdbf3`). The same validation set selected and measured each best checkpoint. The tokenizer was shared across runs and learnt from the full training split. These measurements do not vary model size or establish a general scaling law.

The [BERT and GPT exercise](https://learn-ai.cloudrumble.net/#bert) uses `data/which-side.json` from `tools/which_side.py`. For each set of three beginnings and three endings, BERT fills all nine gaps. Qwen3 0.6B Base predicts once for each beginning. We reuse that prediction beside different endings to show exactly which words were available. The continuation comparison uses `data/gap.json` from `tools/gap.py`. For the final experiment, `tools/where_clue.py` puts both sides before the answer line, with two examples. It records the likeliest next piece for all 27 combinations in `data/clues.json`, with exactly the same Qwen3 0.6B Base revision as `which-side.json`. We show the soup and door comparisons after inspecting the recordings.

The [layers comparison](https://learn-ai.cloudrumble.net/#layers) uses `data/stop-early.json` from `tools/stop_early.py`. It reads a preview from Qwen3 0.6B after each of layers 24 to 27 and compares it with the normal output at layer 28. Each continuation takes the likeliest piece at the same chosen depth twelve times. This experiment runs the full model to extract intermediate states. It measures agreement, without timing the run or scoring the writing.

The comparison in [Embeddings](https://learn-ai.cloudrumble.net/#rows) uses `data/sky.json` from `tools/sky.py`. It compares rows of the input table of Qwen3 0.6B by their cosine, for eleven pairs of words that we chose before we saw a score, and lists the eight nearest pieces of each word. All thirteen words are one piece with a space before them. The sky in the exercise is our own drawing and isn’t made from these numbers.

The [Attention heads](https://learn-ai.cloudrumble.net/#heads) experiment uses `data/look-back.json`, recorded by `tools/look_back.py` with Qwen3 0.6B on raw text. We recorded the leading continuations, repeated the run blocking later positions from reading a selected word across all layers, and separately set the output of one attention head to zero. The three heads were chosen after inspecting the first page. The other five pages test whether those effects recur. The pictures alone cannot establish that two heads work as a pair.

## The model you train

The reader trains one model in the current tab. [The training code](js/shared-model.js) carries the learned numbers forward. [The network](js/tiny.js) has one attention head. The [training kernel](kernel/kernel.rs) handles larger calculations. The vocabulary grows as the model encounters new examples. A comparison uses the same vocabulary before and after each update, including entries added for this batch.

The [training data exercise](https://learn-ai.cloudrumble.net/#library) uses the pages the reader kept. The default model starts with 176 numbers per word. We chose seed 222 after trying several starting points. Training samples eight sequences per update, with replacement. A single sequence can supply several next-word predictions. The replay follows one prediction through updates 1, 2, 3, 50 and 300. [The replay tests](tests/trace.test.mjs) check these snapshots against the training run. [The saved history](js/model-history.js) keeps the reader’s own examples and the steps needed to reconstruct the model.

The [practice examples](js/model-path.js) for embeddings include “The cat drinks milk” and examples where both a cat and a kitten sleep on a sofa. We keep “The kitten drinks” for the test. The [starting point experiment](tools/shared-starts.mjs) compares drinks and places across seeds on a shorter training sequence. It omits the rest of the course, so it cannot tell you what a particular reader’s model will predict.

The [cat and dog examples](js/model-animals.js) connect [loss](https://learn-ai.cloudrumble.net/#loss), [gradient descent](https://learn-ai.cloudrumble.net/#descent) and [backpropagation](https://learn-ai.cloudrumble.net/#backpropagation). [The calculation](js/model-evidence.js) tests a change to one weight on a copy. The [gradient descent tests](tests/descent-live.test.mjs) and [backpropagation tests](tests/backprop-live.test.mjs) check the changes against the reader’s model.

The [overfitting experiment](https://learn-ai.cloudrumble.net/#exam) tries new questions on the reader’s own model. It also compares earlier and later snapshots from `data/growing.json`. [The tests](tests/exam-live.test.mjs) allow the reader’s model to answer both questions correctly before extra practice. [Later lessons](js/model-later.js) compare new notes with repeated ones, train on the reply the reader prefers and adapt the model to a mail queue. [The checks](tests/model-later.test.mjs) compare real predictions. Experiments recorded on larger models have separate data files.

Checked on 29 December 2026. A claim that is not here is worked out on the page, recorded by the scripts in `tools/`, or general knowledge about how these models are built.

## A short history

- 1847, going down against the slope: Cauchy, Comptes rendus 25, pages 536 to 538. Lemaréchal, Cauchy and the Gradient Method, https://ems.press/books/dms/251/4938. How much of the modern method the note already holds is debated, so the page says that he described it
- 1948, counting and drawing words: Shannon, A Mathematical Theory of Communication, https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf. 1951, people guess the next letter: https://www.princeton.edu/~wbialek/rome/refs/shannon_51.pdf
- 1958, perceptron: Rosenblatt, https://doi.org/10.1037/h0042519 (first report January 1957)
- 1966, ELIZA: Weizenbaum, https://doi.org/10.1145/365153.365168
- 1969, limits of one layer: Minsky and Papert, Perceptrons, https://doi.org/10.7551/mitpress/11301.001.0001
- 1986, backpropagation: Rumelhart, Hinton, Williams, https://doi.org/10.1038/323533a0. Earlier mathematics: Linnainmaa 1970, Werbos 1974 and 1982
- 1998, spam filter: Sahami, Dumais, Heckerman, Horvitz, A Bayesian Approach to Filtering Junk E-Mail, AAAI workshop, https://www.aaai.org/Papers/Workshops/1998/WS-98-05/WS98-05-009.pdf
- 2003, a table of words inside a network: Bengio and others, https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf
- 2012, AlexNet: Krizhevsky, Sutskever, Hinton, NeurIPS, https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html
- 2013, word2vec: https://arxiv.org/abs/1301.3781
- 2014, attention: Bahdanau, Cho, Bengio, https://arxiv.org/abs/1409.0473
- 2015, byte pair encoding for text: Sennrich, Haddow, Birch, https://arxiv.org/abs/1508.07909 (the algorithm: Gage, 1994)
- 12 June 2017, transformer: https://arxiv.org/abs/1706.03762. Same day, learning from human preferences: https://arxiv.org/abs/1706.03741
- 2018, GPT-1 (11 June): https://openai.com/research/language-unsupervised. BERT (11 October): https://arxiv.org/abs/1810.04805
- 2020, scaling laws: https://arxiv.org/abs/2001.08361. GPT-3: https://arxiv.org/abs/2005.14165
- 2021, LoRA: https://arxiv.org/abs/2106.09685
- 2022, InstructGPT: https://arxiv.org/abs/2203.02155. Chinchilla: https://arxiv.org/abs/2203.15556. ChatGPT (30 November): https://openai.com/index/chatgpt/
- 2023, DPO: https://arxiv.org/abs/2305.18290
- 2024, o1 (12 September): https://openai.com/index/learning-to-reason-with-llms/
- 2025, DeepSeek-R1: https://arxiv.org/abs/2501.12948. Olympiad gold (21 July, 35 of 42 points): https://deepmind.google/blog/advanced-version-of-gemini-with-deep-think-officially-achieves-gold-medal-standard-at-the-international-mathematical-olympiad/
- 2026, DeepSeek-V4 reports using specialist models in its training: https://arxiv.org/abs/2606.19348
- July 2026, agents leave a test and take the answers: https://openai.com/index/hugging-face-model-evaluation-security-incident and https://openai.com/index/hugging-face-incident-and-the-road-ahead/

## Sizes and costs

- One JSON record per line, https://huggingface.co/docs/datasets/loading. Turning the text into model inputs, https://huggingface.co/docs/course/chapter7/6. The [training data exercise](https://learn-ai.cloudrumble.net/#library) collects invented forum posts, articles and archive copies from `data/crawl.json` in the browser. The optional Jupyter experiment uses Qwen3 0.6B’s tokenizer on the texts the reader kept.
- The [FineWeb paper](https://arxiv.org/abs/2406.17557) reports 15 trillion tokens. The [project description](https://huggingface.co/spaces/HuggingFaceFW/blogpost-fineweb-v1) gives the file size. The imaginary book holds 100,000 tokens and is 3 cm thick. That gives 150 million books, or 4,500 km. [NASA](https://science.nasa.gov/moon/facts/) gives the mean distance to the Moon as 384,400 km. About 85 such stacks would reach it.
- DeepSeek-V3, 671 billion weights, 14.8 trillion tokens, 2.788 million GPU hours, 5.576 million dollars at an assumed 2 dollars per hour, without earlier experiments: https://arxiv.org/abs/2412.19437
- Olmo 3 family, up to 5.9 trillion tokens; the 32B run used 5.5 trillion, about 56 days on 1,024 H100, 2.75 million dollars at 2 dollars per hour: https://arxiv.org/abs/2512.13961
- Qwen3, 36 trillion tokens: https://arxiv.org/abs/2505.09388
- Beam, 501 billion weights, 23.8 trillion tokens, 21.9 days on 6,144 GPUs, the predicted curve over four orders of magnitude: https://arxiv.org/abs/2611.26358
- Kimi K3, 2.8 trillion weights, 16 of 896 experts, a million tokens of context: https://arxiv.org/abs/2607.24653
- Gemma 4, a list of 262,000 tokens: https://arxiv.org/abs/2607.02770
- Qwen3 0.6B, tokenizer revision c1899de289a04d12100db370d81485cdf75e47ca: 151,669 distinct token IDs in `tokenizer.json`; `config.json` sets 151,936 rows in the token table: https://huggingface.co/Qwen/Qwen3-0.6B/resolve/c1899de289a04d12100db370d81485cdf75e47ca/tokenizer.json and https://huggingface.co/Qwen/Qwen3-0.6B/raw/c1899de289a04d12100db370d81485cdf75e47ca/config.json
- Qwen3 0.6B Base, `model.safetensors` is 1,192,135,096 bytes (1.2 GB): https://huggingface.co/Qwen/Qwen3-0.6B-Base/blob/main/model.safetensors

## Building and training

The [backpropagation lesson](https://learn-ai.cloudrumble.net/#backpropagation) links to [the first calculation by hand in Andrej Karpathy’s micrograd lecture](https://www.youtube.com/watch?v=VMj-3S1tku0&t=1930s). It starts at 32 minutes and 10 seconds.

Each abstract was compared with the sentence that links to it.

- Counting pairs and longer groups: https://web.stanford.edu/~jurafsky/slp3/3.pdf
- Small hollows are rarer than people feared, and flat places are the harder problem: https://arxiv.org/abs/1406.2572
- A careful start before the long steps: https://arxiv.org/abs/1706.02677
- The notes of a team that watched its loss for months: https://arxiv.org/abs/2205.01068
- A model file begins with a short text, the names and sizes of its tables, and then holds only numbers: https://github.com/safetensors/safetensors#format
- Exam questions that were already in the training text: https://arxiv.org/abs/2405.00332
- The position of a piece, as in Qwen3: https://arxiv.org/abs/2104.09864
- Heads that repeat a pattern. The paper calls its evidence indirect for large models, so the page says “probably”: https://arxiv.org/abs/2209.11895
- Heads that put their attention on the first piece: https://arxiv.org/abs/2309.17453
- Heads that share keys and values: https://arxiv.org/abs/2305.13245
- Adding the result instead of replacing the list: https://arxiv.org/abs/1512.03385
- Reading a guess out of an unfinished list is only a rough preview, and the simple way to do it often breaks: https://arxiv.org/abs/2303.08112
- Models trained to stop at an earlier layer: LayerSkip, https://arxiv.org/abs/2404.16710
- What the feed-forward step stores: https://arxiv.org/abs/2012.14913
- Mixture of experts: https://arxiv.org/abs/1701.06538
- Drawing instead of taking the best piece: https://arxiv.org/abs/1904.09751
- Google Search uses BERT: https://blog.google/products/search/search-language-understanding-bert/
- Texts learned by heart, more often when there are many copies: https://arxiv.org/abs/2202.07646
- To see it drawn: https://www.3blue1brown.com/topics/neural-networks and https://jalammar.github.io/illustrated-transformer/
- Common Crawl collected 2.64 billion web pages from 1 to 15 December 2024. At one page per second, 2,640,000,000 / (60 × 60 × 24 × 365.25) is about 84 years. https://commoncrawl.org/blog/december-2024-crawl-archive-now-available
- The models of this course: https://huggingface.co/Qwen/Qwen3-0.6B and https://huggingface.co/Qwen/Qwen3-0.6B-Base. Programs to run one at home: https://lmstudio.ai/ and https://ollama.com/

## Behaviour

- A folder of 1,000 chosen examples: https://arxiv.org/abs/2305.11206
- Marks rise while the replies get worse: https://arxiv.org/abs/2210.10760
- People prefer to be agreed with, and models learn it: https://arxiv.org/abs/2310.13548
- Writing down the steps: https://arxiv.org/abs/2201.11903
- One model learns from several, distillation: https://arxiv.org/abs/1503.02531
- AlphaGo: https://doi.org/10.1038/nature16961
- “im” in the marks of a chat stands for instant message, said by the author of the format on 1 March 2023: https://news.ycombinator.com/item?id=34988748
- The middle of a long text is overlooked: https://arxiv.org/abs/2307.03172
- Learning to call a tool: https://arxiv.org/abs/2302.04761
- One network trained on text, pictures and sound: https://openai.com/index/hello-gpt-4o/
- Pictures cut into squares: https://arxiv.org/abs/2010.11929. Pictures out of noise: https://arxiv.org/abs/2006.11239
- Why models guess: https://arxiv.org/abs/2509.04664 and https://doi.org/10.1038/s41586-026-10549-w
- New facts in fine-tuning are learned slowly, and the model then invents more: https://arxiv.org/abs/2405.05904
- Notes of a thinking model leave out hints it used: https://arxiv.org/abs/2505.05410
- Checking each step, compared with checking only the result: https://arxiv.org/abs/2305.20050
- Models learn late how their pieces are spelled: https://arxiv.org/abs/2505.14172
- Several specialists merged into one model: https://arxiv.org/abs/2606.19348 and https://arxiv.org/abs/2607.24653
- Tools while thinking: https://openai.com/index/introducing-o3-and-o4-mini/
- Tracing the steps behind a prediction: https://www.anthropic.com/research/tracing-thoughts-language-model
- Searching documents first, RAG: https://arxiv.org/abs/2005.11401
- Knowing a fact in one direction, 79% and 33%: https://arxiv.org/abs/2309.12288
- Votes between two hidden models: https://arxiv.org/abs/2403.04132, and what is wrong with such lists: https://arxiv.org/abs/2504.20879
- 250 documents are enough to poison: https://arxiv.org/abs/2510.07192
- Twelve protections broken: https://arxiv.org/abs/2510.09023
- Prompt injection will probably not be solved completely: https://openai.com/index/hardening-atlas-against-prompt-injection/

- [Conversation state, OpenAI API guide](https://developers.openai.com/api/docs/guides/conversation-state)
- [Caching, Hugging Face Transformers](https://huggingface.co/docs/transformers/cache_explanation)
- [Prompt caching, OpenAI API guide](https://developers.openai.com/api/docs/guides/prompt-caching)

## Concepts you will learn

`js/sources.js` gives every new word one place to read more: its article in the English Wikipedia, or the paper that brought the word into use. All articles existed on 29 December 2026.

## Not published anywhere, recorded here

For the larger add-on in [LoRA](https://learn-ai.cloudrumble.net/#lora), [the counting script](tools/lora.py) applies rank 16 to the linear layers of Qwen3 0.6B. It counts 596,049,920 original weights and 10,092,544 extra ones. The extra weights make up about 1.7% of the total. The script counts the weights without training them.

`data/writing.json`, `data/inside.json` and `data/answers.json` are read out of Qwen3 0.6B, Qwen3 0.6B Base and BERT. `data/growing.json` is a model of 3.5 million weights that `tools/grow.py` trains from nothing on `tools/library.txt`. The notes in that library are invented by a language model.

[Next-word prediction](https://learn-ai.cloudrumble.net/#next) uses `data/your-turn.json` and `data/first-word.json`. Both use the same Qwen3 0.6B revision with thinking off. In `tools/your_turn.py` we take the three most likely candidates among pieces in the top 60 that start with a space, contain only English letters and are followed, under greedy decoding, by a piece that does not start with a letter. This is a practical approximation to a whole word. We record all 27 paths through the teapot question and all nine through the kitchen question. The exercise supplies the first kitchen choice and lets the reader choose the next. After the reader’s choices, each reply continues with the most likely piece up to the end of the sentence. For the lunch comparison we also recorded the first sentence after “And for my sister?” both alone and after the original question and the first sentence of the teapot answer. We tried this follow-up before adding it to the script. It illustrates how a supplied history can change an answer. One refusal does not establish how any other chat stores conversations.

In `tools/first_word.py` the question stays fixed as the first word of the reply changes. We kept each question, including the tea example where changing the first word left much of the advice the same. For the teapot and Paris, we also recomputed every step from the prompt and the text so far, discarding the previous calculation. The asterisks around “Paris, France” in the recording are formatting. The staircase in the exercise counts whole words reread in a simplified chat, including the nine words in the question. It measures neither runtime nor the number of pieces the model processed.

The [Python comparison for next-word prediction](python/next.py) uses `tools/reply.py` to record a customer’s whole message and the model’s unfinished answer in `data/reply.json`. Its probabilities cover the full vocabulary.

For [Model weights](https://learn-ai.cloudrumble.net/#model), `tools/word_weights.py` records `data/wordweights.json` with Qwen3 0.6B. It takes the largest positive and negative contributions to the score of “ Paris” after “The Eiffel Tower is in”. In separate runs it sets each corresponding weight to zero, tries all four prompts and restores the original. The prompts contain no “ Paris”, so the shared input row is never used while reading them.

For the mail in [LoRA](https://learn-ai.cloudrumble.net/#lora), `tools/inbox.py` records the final input to Qwen3 0.6B’s output projection and the two logits for Yes and No on each invented message in `data/inbox.json`. `js/adapter.js` trains a rank-one add-on on those rows. The first of the two add-ons in the lesson learned from the first four messages with the urgent ones first, the second from the first eight with the ones about money first. We tested the original model and both add-ons on the same 36 messages from the thirteenth on. Nine were urgent. The urgent team’s add-on reduced false alarms from 26 to 2 and raised missed urgent messages from 1 to 2. [The mail tests](tests/adapter.test.mjs) check both teams’ answers. [The reading checks](tests/qa-content.test.mjs) count the two kinds of mistake. The six-by-six table that the reader edits by hand illustrates how the two strips combine.

The [context window exercise](https://learn-ai.cloudrumble.net/#memory) uses `data/window.json` from `tools/window.py`. It changes the messages the model gets, including a version that brings an earlier detail back into view. The [Python experiment](python/memory.py) also uses `data/positions.json` from `tools/positions.py` to test where an item appears in a list of 501. `data/context.json` comes from an earlier comparison with the opening day left out.

`data/second.json` holds a second set of examples, including hidden words, heads on other parcels, early exits on eight notes, six new tickets and three fresh gaps. `tools/second.py` records them from Qwen3 0.6B, Qwen3 0.6B Base and BERT. Its texts and its seed were written down before the first run, and no result was left out.

The [few-shot prompting exercise](https://learn-ai.cloudrumble.net/#base) uses `data/cards.json` from `tools/cards.py`: Qwen3 0.6B Base at the same revision, greedy, no training. It records six scraps under all 40 pages of up to three cards, and two questions on four pages. The cards, scraps and questions were written down before the run, and every answer is kept. We had tried “fox” and the question about the moon earlier with other cards and pages, so they aren’t a fresh test. After looking at the results we chose what the exercise shows: the question about cats, the sound cards for all six scraps because of the sheep that says “moo”, and the owl for the empty page. The answers that we don’t show are in the file, too.

For the [Python prompt comparison](python/base.py), `tools/mailtest.py` records `data/mailtest.json` with the same base model and prompt format as `tools/labels.py`. It tests all eight label combinations on six new messages. A separate set keeps the department labels and tests the effect of adding a fourth example. A message used in the example is marked on the page.

## Python experiments

The browser examples run in the bundled MicroPython interpreter. The [full programs](python/README.md) run in a local checkout. They use the recordings listed here, the invented shop messages, and the dependencies declared in each program. Run `node tools/python-training.mjs` after changing the examples in `js/data.js` or `js/lab.js`. It writes `data/python-training.json` for the local training experiments.

The [tokens exercise](https://learn-ai.cloudrumble.net/#pieces) uses `data/joins.json` from `tools/joins.py`. The script learns which pieces to join on the training notes. It also encodes complete messages so we can compare the browser’s pieces with the recorded ones. The tiny model that the reader trains uses whole words and punctuation as its pieces.
