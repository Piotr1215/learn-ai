"""Give Qwen3 the same six two-hop journeys, with and without a writing scaffold.

  uv run --with torch==2.16.0 --with transformers==5.27.1 python tools/tram.py > data/tram.json

One batch of eight samples per start and format. Keep each raw completion.
The browser scores the last station named on the first line or in the full reply. No training.
"""
import json

import torch
import transformers
from transformers import AutoModelForCausalLM, AutoTokenizer

transformers.logging.set_verbosity_error()
torch.set_num_threads(3)
MODEL = 'Qwen/Qwen3-0.6B'
REVISION = 'c1899de289a04d12100db370d81485cdf75e47ca'
stations = ['Park', 'Museum', 'Beach', 'Zoo', 'Castle', 'Lake']
track = ', '.join(f'{name} to {stations[(i + 1) % len(stations)]}' for i, name in enumerate(stations))
question = ('The tram travels in one direction on a loop. The links are: ' + track +
            '. You board at {start}. You ride for two stops. Where do you get off?')
styles = {
    'direct': ['Write only the final station name.', 'Final station:'],
    'trace': ['Write the station after each stop in order, separated by an arrow. Leave out the starting station.', 'The two stops:'],
}
tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
net = AutoModelForCausalLM.from_pretrained(MODEL, revision=REVISION, dtype=torch.bfloat16).cuda().eval()
out = dict(model=MODEL, revision=REVISION, stations=stations, question=question, styles=styles, runs=[])
for i, station in enumerate(stations):
    trial = {'start': station}
    for j, (style, (instruction, prefix)) in enumerate(styles.items()):
        text = question.format(start=station) + ' ' + instruction
        prompt = tok.apply_chat_template([{'role': 'user', 'content': text}], tokenize=False,
                                         add_generation_prompt=True, enable_thinking=False) + prefix
        batch = tok([prompt] * 8, return_tensors='pt', add_special_tokens=False).to('cuda')
        torch.manual_seed(500 + i * len(styles) + j)
        with torch.no_grad():
            answers = net.generate(**batch, max_new_tokens=18, do_sample=True, temperature=1.0,
                                   top_p=1.0, top_k=0, pad_token_id=tok.pad_token_id)
        trial[style] = [tok.decode(answer, skip_special_tokens=True) for answer in answers[:, batch.input_ids.shape[1]:]]
    out['runs'].append(trial)

print(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
