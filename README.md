# Learn AI

Is the whole answer ready when a chat starts typing? Change the first word of a real model’s reply. See what follows, then try the same change on a question where you know the answer. The [course map](course.md) takes you from that first prediction to training a model and checking its work. You only need experience using a chat app.

Small models learn in your browser. In [the human feedback lesson](https://learn-ai.cloudrumble.net/#preference-try) your choices teach a judge what to reward. Watch what happens when a second model learns to please that judge. Your choices stay on your device. The language model outputs were recorded in advance from [Qwen3 0.6B](https://huggingface.co/Qwen/Qwen3-0.6B), its base model, BERT and a small language model trained for this course. See [sources.md](sources.md) for the references.

The course was hugely inspired by Andrej Karpathy’s videos, above all the series [Neural Networks: Zero to Hero](https://www.youtube.com/playlist?list=PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ).

```bash
python3 -m http.server 8000   # then open http://localhost:8000
npm test
```

## Python experiments

Run and debug the short examples in your browser or [download the notebook](https://learn-ai.cloudrumble.net/#python). Each lesson also links to a [longer Python program](python/README.md) using the shop data, model recordings or a training library. From a checkout, try `uv run python/next.py`.

## Licence

The code is MIT. The texts and drawings are [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): share and adapt them with credit, and don't sell them. The fonts Charis SIL and Lato are under the SIL Open Font License. The details are in [LICENSE](LICENSE).
