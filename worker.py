"""Single GPU offline inference. No model output is executed or published."""

import argparse
import hashlib
import json
import random
import re
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

MODELS = {
    "qwen": "Qwen/Qwen2.5-Coder-1.5B-Instruct",
    "deepseek": "deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B",
}
PROMPTS = [
    "Implement stable deduplication of a list of integers.",
    "Return the median of a nonempty odd-length list.",
    "Find the first missing nonnegative integer.",
    "Count words in a paragraph ignoring punctuation.",
    "Group a list of words by anagram class.",
    "Merge sorted intervals without mutating the input.",
    "Convert a nonnegative integer to base seven.",
    "Find the length of the longest run of equal values.",
]


def arguments(parser):
    parser.add_argument("--model", choices=MODELS, required=True)
    parser.add_argument("--revision", required=True, help="Full model commit SHA")
    parser.add_argument("--session", type=int, choices=(1, 2, 3), required=True)
    parser.add_argument("--out", type=Path, required=True)


def validate(a):
    if not a.out.parent.is_dir():
        raise ValueError("Create the output directory before starting a run")
    if not re.fullmatch("[0-9a-f]{40}", a.revision):
        raise ValueError("Supply the 40-character model commit from Hugging Face")
    if a.out.exists():
        raise FileExistsError(a.out)


def gpu_info():
    text = (
        subprocess.check_output(
            [
                "nvidia-smi",
                "--query-gpu=name,driver_version,memory.total,memory.used",
                "--format=csv,noheader,nounits",
            ],
            text=True,
        )
        .strip()
        .splitlines()
    )
    if len(text) != 1:
        raise RuntimeError("Expose exactly one NVIDIA GPU")
    name, driver, total, used = text[0].split(", ")
    return dict(gpu=name, driver=driver, total_mib=int(total), used_mib=int(used))


def schedule(session):
    rng = random.Random(700 + session)
    for repeat in range(10):
        order = [1, 4, 8]
        rng.shuffle(order)
        for batch in order:
            yield repeat, batch, [(repeat + i) % 8 for i in range(batch)]


def measure(generate, sync, memory, session):
    for size in (1, 4, 8):
        generate(list(range(size)))
    sync()
    for repeat, batch, ids in schedule(session):
        sync()
        start = time.perf_counter()
        outputs = generate(ids)
        sync()
        seconds = time.perf_counter() - start
        if len(outputs) != batch or any(
            len(o.outputs) != 1
            or len(o.outputs[0].token_ids) != 128
            or o.prompt_token_ids is None
            for o in outputs
        ):
            raise RuntimeError("Incomplete batch or token count mismatch")
        yield dict(
            repeat=repeat,
            batch=batch,
            prompts=ids,
            input_tokens=sum(len(o.prompt_token_ids) for o in outputs),
            output_tokens=128 * batch,
            seconds=seconds,
            used_mib=memory(),
        )


def run(a):
    validate(a)
    import torch
    import vllm
    from vllm import LLM, SamplingParams

    if not torch.cuda.is_available() or torch.cuda.device_count() != 1:
        raise RuntimeError("Requires one CUDA GPU")
    info = gpu_info()
    model = MODELS[a.model]
    meta = dict(
        started=datetime.now(timezone.utc).isoformat(),
        model=model,
        revision=a.revision,
        session=a.session,
        torch=str(torch.__version__),
        cuda=torch.version.cuda,
        vllm=vllm.__version__,
        dtype="float16",
        worker_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        **info
    )
    start = time.perf_counter()
    llm = LLM(
        model=model,
        revision=a.revision,
        tokenizer_revision=a.revision,
        trust_remote_code=False,
        dtype="float16",
        max_model_len=1024,
        tensor_parallel_size=1,
        gpu_memory_utilization=0.75,
        seed=42,
        enable_prefix_caching=False,
        enforce_eager=True,
    )
    meta["load_seconds"] = time.perf_counter() - start
    params = SamplingParams(temperature=0, max_tokens=128, ignore_eos=True)
    prompts = ["Write Python code only. " + s for s in PROMPTS]

    def generate(ids):
        return llm.generate([prompts[i] for i in ids], params, use_tqdm=False)

    rows = list(
        measure(generate, torch.cuda.synchronize, lambda: gpu_info()["used_mib"], a.session)
    )
    with a.out.open("x") as f:
        json.dump(dict(meta=meta, rows=rows), f, indent=2)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    arguments(p)
    run(p.parse_args())
