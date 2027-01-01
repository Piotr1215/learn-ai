# Count the weights LoRA adds to Qwen3 0.6B (lesson 21).
# uv run --with torch==2.16.0 --with peft==0.22.0 --with transformers==5.27.1 python tools/lora.py
import torch
from peft import LoraConfig, get_peft_model
from transformers import AutoConfig, AutoModelForCausalLM

# This model and adapter setup govern future counts only; no checked-in recording was made by this script.
REVISION = "c1899de289a04d12100db370d81485cdf75e47ca"
config = AutoConfig.from_pretrained("Qwen/Qwen3-0.6B", revision=REVISION)
with torch.device("meta"):  # counting needs no weights in memory
    model = AutoModelForCausalLM.from_config(config)

lora = LoraConfig(r=16, lora_alpha=32, target_modules="all-linear")
get_peft_model(model, lora).print_trainable_parameters()
