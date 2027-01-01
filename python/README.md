# Full Python programs

Each file is the longer companion to the small Python cell in its lesson. Run it from a local checkout:

```sh
uv run python/next.py
```

Replace `next` with the lesson slug, such as `neuron`, `attention`, or `lora`. The first two lines of each program's docstring say what it does and what to change. Some programs also accept options; add `--help` to see them. Each file declares its dependencies in PEP 723 metadata. You need Python 3.10 or later and [uv](https://docs.astral.sh/uv/). uv can install declared packages if they are missing; `uv run --offline python/next.py` uses only a populated local cache. No program downloads a model or contacts a model service.

Most programs use only the standard library. The vector experiments `rows`, `attention` and `layers` use NumPy. The learning experiments `loss`, `descent`, `stride`, `backpropagation`, `exam`, `preference` and `lora` need Python 3.11 or later for PyTorch 2.16.0. They run on the CPU. The metadata in each file pins the package versions. The GitHub checks use Python 3.12 and the same locked CPU wheels as the recording job.

Run from the full repository checkout, with its `data/`, `tools/library.txt`, and `js/quiz.js` present. The relevant recordings include `data/second.json`, `data/mailtest.json`, and `data/window.json`. The `data/python-training.json` file comes from the actual shop examples; regenerate it after changing those examples with `node tools/python-training.mjs`. It requires `shift` in `js/data.js`.

The browser cell is a shorter, editable MicroPython experiment. Its debugger replays that cell line by line. It cannot access the repository's data files or install the full programs' third-party packages. The exported Jupyter notebook keeps those small cells and links to the full companion programs; run the latter from the local checkout.
