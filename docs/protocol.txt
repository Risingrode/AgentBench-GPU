# Batch-size study | Protocol 1

**Primary question** Within each model and GPU type, how much does batch size 8 change aggregate warm output tokens per second relative to batch size 1? Batch size 4 is an intermediate condition. Secondary endpoints are batch completion latency, post-batch device memory and estimated warm cost per million output tokens.

## Planned matrix

Two frozen checkpoints (Qwen2.5-Coder-1.5B-Instruct and DeepSeek-R1-Distill-Qwen-1.5B), up to three available NVIDIA GPU types (targets RTX 4090, RTX 5090 and H100), three independent sandbox sessions per combination. Start with one feasible card and replicate only on approved types. A complete three-card design has 18 sessions, 540 measured batches, 2,340 measured sequences and 299,520 output tokens. Three warm-up batches per session add 234 sequences across 18 sessions. Any separate calibration attempts are logged and excluded. Use sequential launches, one GPU per session. Match sessions by index across conditions. Rotate hardware order between rounds. Record unavailable hardware as missing.

## Controls

Use the same pinned image, vLLM version, FP16, eager execution, prefix caching disabled, tensor parallelism 1 and a 1,024-token context. Temperature 0, fixed 128 generated tokens, EOS ignored. Each round presents batch sizes 1, 4 and 8 in a seeded shuffled order. The batch of one is a subset of the batch of four and eight. Prompts rotate over eight original coding requests. No chat templates or model-specific prompting. Different input tokenizers and forced decoding limit cross-model comparisons. Output quality and time to first token are outside scope.

## Measures and exclusions

Wall time brackets the blocking generation call plus synchronization and includes tokenization, prefill, generation and decoding. Exclude loading, sampling and warm-up from throughput. Report load duration separately. Sum generated tokens divided by sum of elapsed seconds per session and batch size. Compute the batch-8 / batch-1 ratio within each session, then report individual ratios and their median by hardware and model. Show median and nearest-rank p95 of batch latency. With ten trials p95 equals the maximum. The memory metric is the maximum of ten post-batch nvidia-smi device-used readings, including allocator reservations and other processes. It cannot capture in-flight peaks.

Estimate warm GPU-only USD per million tokens as hourly rate × 1,000,000 / (3,600 × throughput). Report the provider invoice separately including provisioning, download, idle and failed attempts. Do not substitute list-price estimates for billed costs.

Retain failures in the session log. Exclude incomplete sessions, mismatched hardware and revision drift from paired summaries. If retrying, preserve the original reason and use a new filename. Do not pool hardware variants without disclosure. Publish sanitized JSON, CSV, protocol, analysis, versions and limitations, including null findings.
