# Learn AI

An interactive course about how large language models (LLMs) work, for people who use AI and wonder what happens behind it. You take on an apprentice in a small shop and train him, from an empty head to a colleague who answers customers. In each of the 33 lessons you do a small piece of the real work by hand, and then read what you just did and how a real model does the same.

The way goes from the first guessed word through neurons, loss, gradient descent, backpropagation, attention and BERT to pretraining, fine-tuning, RLHF, tools and attacks. You need no programming and no more maths than plus and times.

No model runs in the page and nothing is sent anywhere. The words, chances and lists of numbers were recorded from [Qwen3 0.6B](https://huggingface.co/Qwen/Qwen3-0.6B), its base model, BERT and a small model that was trained for this course. Where a claim comes from is in [sources.md](sources.md).

The course was hugely inspired by Andrej Karpathy and his series [Neural Networks: Zero to Hero](https://www.youtube.com/playlist?list=PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ).

```bash
python3 -m http.server 8000   # then open http://localhost:8000
npm test
```

## Licence

The code is MIT. The texts and drawings are [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): share and adapt them with credit, and don't sell them. The fonts Charis SIL and Lato are under the SIL Open Font License. The details are in [LICENSE](LICENSE).
