# AgentBench-GPU

**How much useful AI can a small team run on one GPU?**

[![Offline checks](https://github.com/Risingrode/AgentBench-GPU/actions/workflows/check.yml/badge.svg)](https://github.com/Risingrode/AgentBench-GPU/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-146556)](LICENSE)

[Study protocol](PROTOCOL.md) · [中文操作说明](GUIDE-ZH.md) · [Results viewer source](docs/index.html) · [Contribute](CONTRIBUTING.md)

AgentBench-GPU is an open experiment in the economics of AI inference. It measures what happens when a single GPU handles one, four or eight coding requests at a time. The benchmark reports output tokens per second, batch latency, sampled device memory and estimated GPU cost per million output tokens.

> **Research status** — The offline test suite uses synthetic responses. GPU measurements and cross-hardware comparisons are pending. No performance gains or savings are claimed.

## Why this matters

Imagine a public university running a coding assistant in a shared computer lab. When eight students ask for help at once, should the lab batch their requests on one GPU or pay for another machine? A faster batch might lower the cost per answer while keeping students waiting longer. Both numbers matter.

Our long-term goal is to make the evidence behind these decisions available to anyone. A school with one GPU, an independent developer and a research lab should be able to run the same experiment, inspect the raw data and challenge each other’s conclusions. Publishing slow runs, failed configurations and missing data is part of that commitment.

## The first experiment

| Design choice | Protocol |
| --- | --- |
| Models | Qwen2.5-Coder-1.5B-Instruct and DeepSeek-R1-Distill-Qwen-1.5B |
| Hardware | One NVIDIA GPU per session, with RTX 4090, RTX 5090 and H100 as targets subject to access |
| Workload | Eight original coding prompts, 128 generated tokens per sequence |
| Controls | Frozen model revisions, FP16, vLLM, randomized batch order, three warm-up batches |
| Replication | Three sessions per model and device, ten rounds per session |
| Primary comparison | Batch-8 throughput divided by batch-1 throughput within the same session |

### Read the trade-off

- **Throughput** tells you how much work the GPU completes per second. Compare the paired ratios before combining sessions.
- **Batch latency** tells you how long the whole batch takes. Queueing and time to first token need separate measurements.
- **Memory** captures device use after each batch. Short-lived peaks may be higher.
- **Cost** uses a rate you supply. Divide the hourly price by 3,600 and by measured tokens per second, then multiply by one million. Compare this warm estimate with the full invoice, including startup and idle time.

The benchmark measures inference efficiency only. It does not execute generated code or evaluate the quality of an answer. For a deployment decision, pair the results with quality and user-facing latency tests on your own workload.

## Run it

The controller and GPU worker are separate. Start with the offline checks below. If you have access to a compatible GPU, run the worker locally or use the optional Daytona controller.

## Offline verification

Use Python 3.12 on a Linux controller. These tests use synthetic responses in temporary directories. No CUDA card, key, model weights or cloud account is needed.

~~~bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-cloud.txt
python -m unittest -v
mkdir -p runs
~~~

## Configure one run

Select the exact 40-character revision from the commit history for [Qwen](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct/commits/main) or [DeepSeek](https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B/commits/main). Review model terms. Use one frozen revision per model. Change MODEL and SESSION for each run. Keep the same session integer on matching cards.

~~~bash
MODEL=qwen
SESSION=1
read -rp "Model commit SHA: " REV
~~~

### Local NVIDIA machine

Use one visible GPU, matching CUDA drivers and vLLM 0.10.2. The optional Dockerfile is a starting image for a compatible host with NVIDIA Container Toolkit. On newer hardware, verify driver, architecture and wheel compatibility first. Rebuild and freeze one compatible image across all compared cards if needed. The worker needs python3, nvidia-smi, model cache space and access to the selected model, or a preloaded cache.

~~~bash
docker build -t agentbench-gpu .
docker run --rm --gpus device=0 --shm-size=4g -v "$PWD:/study:ro" -v "$PWD/runs:/out" -v ab-models:/root/.cache/huggingface agentbench-gpu python3 /study/worker.py --model "$MODEL" --revision "$REV" --session "$SESSION" --out "/out/local-$MODEL-$SESSION.json"
~~~

### Optional Daytona run • billable

Confirm GPU entitlement, eligible balance and rate with Daytona first. Use a registered GPU-compatible image, with vLLM installed and a working NVIDIA runtime. A Docker tag is not a Daytona image ID. Select an actual GPU type from your organization's catalog and verify that the returned GPU matches. Run on a private Bash terminal. The controller uploads only worker.py.

~~~bash
read -rp "Registered GPU image ID: " IMAGE
read -rp "GPU catalog type: " GPU
read -rsp "Daytona key: " DAYTONA_API_KEY
export DAYTONA_API_KEY
echo
python cloud.py --gpu "$GPU" --image "$IMAGE" --model "$MODEL" --revision "$REV" --session "$SESSION" --out "runs/$GPU-$MODEL-$SESSION.json" --confirm-one-billable-gpu
unset DAYTONA_API_KEY
~~~

One invocation requests one GPU sandbox. Worker timeout 25 minutes. The controller requests deletion after 30 minutes and calls delete on exit. These are cleanup measures, not a guaranteed spending cap. Check the dashboard for charges and orphaned resources after every attempt. No automatic retry. Only Python SDK call signatures and simulated behavior have been checked.

## Analyze and publish

~~~bash
python summarize.py runs/*.json > runs/summary.csv
python paired.py runs/*.json > runs/paired.csv
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
~~~

For estimates add --hourly-usd with a verified rate and supply files for only one GPU type. Open http://127.0.0.1:8080/ and choose original JSON files. Never place private credentials or unreviewed billing data in docs. Publish curated data in a new results directory after inspection. Report the observed hardware, failed sessions and actual charges separately. Source released under MIT. External models, CUDA, container images and dependencies retain their own licenses.
