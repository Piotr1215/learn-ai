# AI by hand

An interactive page about how a language model writes its answers and how it learns. You pick the next word of a chat reply, open the model along the same sentence, and train a tiny model yourself.

No model runs in the page. The words, chances and lists of numbers were recorded once from [Qwen3 0.6B](https://huggingface.co/Qwen/Qwen3-0.6B) with `tools/record.py`. The small model of the training chapter has four weights and is calculated in the browser.

```bash
python3 -m http.server 8000   # then open http://localhost:8000
npm test
```

The fonts Charis SIL and Lato are under the SIL Open Font License, see `fonts/`.
