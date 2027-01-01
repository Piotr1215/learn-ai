# Counts how many weights LoRA adds to Qwen3 0.6B (lesson 28). Run: uv run --with torch --with peft --with transformers python tools/lora.py
import torch
from peft import LoraConfig, get_peft_model
from transformers import AutoConfig, AutoModelForCausalLM

# This model and adapter setup govern future counts only; no checked-in recording was made by this script.
config = AutoConfig.from_pretrained("Qwen/Qwen3-0.6B")
with torch.device("meta"):  # counting needs no weights in memory
    model = AutoModelForCausalLM.from_config(config)

lora = LoraConfig(r=16, lora_alpha=32, target_modules="all-linear")
get_peft_model(model, lora).print_trainable_parameters()
