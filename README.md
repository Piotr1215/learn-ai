# Learn AI

[Prepare a training file](https://learn-ai.cloudrumble.net/#library) and teach a tiny language model to suggest a word. When the morning example says coffee and the cold-day example says tea, what should it suggest on a cold morning? Teach it one more line and [look inside your model](https://learn-ai.cloudrumble.net/#tlm) to find out what changed.

The [29 lessons](course.md) follow five stages. Prepare the data, build the model, pretrain it, fine-tune it and use it. Each lesson has an exercise with choices to make, an explanation, facts about real models and their sources. One small model stays in your browser through the course, and you can train it on examples from the exercises. You can compare answers across rounds, inspect the weights and try a prediction without an earlier clue. The examples and weights stay in this tab across reloads. Some questions need a larger model. Those lessons label the recordings from [Qwen3 0.6B](https://huggingface.co/Qwen/Qwen3-0.6B), its base model, BERT and other experiments. See [sources.md](sources.md) for how we chose the examples and checked them.

Try [one weight at a time](https://learn-ai.cloudrumble.net/#descent), then [trace the same error backwards](https://learn-ai.cloudrumble.net/#backpropagation). Each lesson includes a hint and a question you can edit and copy to your own chat. Review the [facts and sources](https://learn-ai.cloudrumble.net/#facts) or take the [final quiz](https://learn-ai.cloudrumble.net/#whole-quiz).

The course was hugely inspired by Andrej Karpathy’s videos, above all the series [Neural Networks: Zero to Hero](https://www.youtube.com/playlist?list=PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ).

```bash
python3 -m http.server 8000   # then open http://localhost:8000
npm test
```

## Python experiments

Open “Run Python in your browser” under any exercise. Change a line, run it again and use Debug to see what happened at each step. The [Python experiments](https://learn-ai.cloudrumble.net/#python) run without installing anything.

To repeat a correction with your model’s exact weights, train in [Backpropagation](https://learn-ai.cloudrumble.net/#backpropagation-try). In that lesson’s Python section, open “Optional · Try the code in Jupyter”. The notebook includes the words and weights from just before your correction.

The [longer Python programs](python/README.md) run from a local checkout. For example, try `uv run python/next.py`.

## Licence

The code is MIT. The texts and drawings are [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): share and adapt them with credit, and don't sell them. The fonts Charis SIL and Lato are under the SIL Open Font License. The details are in [LICENSE](LICENSE).
