![AgentBench-GPU — How far can one GPU go?](assets/cover.svg)

# AgentBench-GPU

[![Offline checks](https://github.com/Risingrode/AgentBench-GPU/actions/workflows/check.yml/badge.svg)](https://github.com/Risingrode/AgentBench-GPU/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-146556)](LICENSE)
[![Protocol 1](https://img.shields.io/badge/protocol-01-173b47)](PROTOCOL.md)

**[Open the interactive lab](https://risingrode.github.io/AgentBench-GPU/)** · [Protocol](PROTOCOL.md) · [Run guide](RUNBOOK.md) · [中文指南](GUIDE-ZH.md) · [Contribute](CONTRIBUTING.md)

When eight students ask a shared coding assistant for help, how much work can one GPU finish per second? How long will each batch take? AgentBench-GPU puts both numbers beside the estimated cost of a million output tokens.

Our goal is to help schools, independent developers and small labs decide whether to change their batching policy before renting more hardware. The experiment is open so that another lab can inspect every timing, repeat the same prompt schedule and publish a different conclusion.

> **Study status** · The interactive example uses synthetic data. Hardware measurements are pending. The automated checks cover the analysis and orchestration code, with no live GPU allocation.

## Explore the trade-off

[![Interactive lab preview with synthetic example data. Open the live viewer.](assets/preview.png)](https://risingrode.github.io/AgentBench-GPU/)

1. [Open the viewer](https://risingrode.github.io/AgentBench-GPU/) or save [the single HTML file](https://github.com/Risingrode/AgentBench-GPU/raw/refs/heads/main/docs/index.html) and open it in a browser. It runs offline.
2. Hover, tap or use the arrow keys to compare individual rounds. Switch between speed, latency and memory. Enter a GPU hourly rate to see the warm inference cost.
3. Choose **Load JSON** to inspect one or more worker sessions locally. The viewer checks the experimental schedule, flags duplicate sessions and rejects incompatible runs within a comparison. **Export CSV** saves the selected session.

## Estimate your own study

Python 3.12 is enough to plan a run. The rates below are illustrative inputs. Replace them with your provider's prices.

~~~bash
git clone https://github.com/Risingrode/AgentBench-GPU.git
cd AgentBench-GPU
python3 plan.py --gpu A100=2.00 --gpu H100=3.50 --minutes 30
~~~

For two models on two cards, three sessions each, that example schedules **12 sessions · 360 timed batches · 6 GPU-hours · $16.50**. The duration includes setup and warm-up. CPU, storage, network, retries and separate calibration are extra. Add `--csv > plan.csv` to export one row per planned session. This command never contacts a cloud provider.

## What gets measured

| Experiment | Design |
| --- | --- |
| Workload | Eight coding prompts · 128 generated tokens per sequence |
| Models | Qwen2.5-Coder-1.5B-Instruct and DeepSeek-R1-Distill-Qwen-1.5B |
| Batch sizes | 1, 4 and 8 in seeded order across ten rounds |
| Replication | Three sessions per GPU and model, with three warm-ups per session |
| Controls | Fixed model revisions, FP16, eager execution, prefix caching disabled |
| Primary comparison | Median of three within-session batch-8 / batch-1 throughput ratios |

**Why pair sessions?** A busy host can distort a comparison across runs. Each session tests all three batch sizes in the same environment. Report all three ratios and their median, including slow or inconclusive outcomes.

| Metric | Interpretation |
| --- | --- |
| Output tokens/s | Aggregate generated tokens divided by elapsed generation time |
| p50 and p95 latency | Time to complete a batch. With ten trials, p95 is the slowest trial |
| Max sampled MiB | Post-batch memory including device reservations. Transient peaks can be higher |
| USD per million | Warm GPU-only estimate using the hourly rate you enter |

The study holds output length fixed. It cannot establish answer quality, time to first token or queueing delay. For a live service, measure those separately before making a purchasing decision.

## Reproduce or extend

- [Run on a local GPU or Daytona](RUNBOOK.md) with a pinned checkpoint.
- [Review the protocol](PROTOCOL.md) before comparing different machines.
- [Submit a replication](CONTRIBUTING.md) with sanitized JSON and an account of any failures.

[MIT license](LICENSE) · The models, images and dependencies retain their respective licenses.
