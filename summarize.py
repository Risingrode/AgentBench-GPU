"""One row per session and batch size. Optional user-provided rate excludes overhead."""

import argparse
import csv
import json
import math
import re
import sys
from pathlib import Path
from statistics import median
from worker import schedule, MODELS


def safe_cell(value):
    """Prevent untrusted device labels from turning into spreadsheet formulas."""
    if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@")):
        return "'" + value
    return value


def valid_label(value):
    return isinstance(value, str) and bool(value.strip()) and len(value) <= 160


def read(path):
    d = json.loads(path.read_text())
    m = d["meta"]
    if (
        type(m["session"]) is not int
        or m["session"] not in (1, 2, 3)
        or m["model"] not in MODELS.values()
    ):
        raise ValueError("Unknown session or model")
    labels = ("gpu", "driver", "vllm", "torch", "cuda", "dtype")
    if (
        not all(valid_label(m.get(k)) for k in labels)
        or not re.fullmatch("[0-9a-f]{40}", str(m.get("revision")))
        or not re.fullmatch("[0-9a-f]{64}", str(m.get("worker_sha256")))
        or type(m.get("total_mib")) is not int
        or m["total_mib"] <= 0
    ):
        raise ValueError("Missing or invalid hardware, revision or runtime metadata")
    rows = d["rows"]
    if [(r["repeat"], r["batch"], r["prompts"]) for r in rows] != list(schedule(m["session"])):
        raise ValueError("Incomplete, duplicated or reordered measurements")
    for r in rows:
        if (
            any(
                type(r[k]) is not int
                for k in ("batch", "repeat", "used_mib", "input_tokens", "output_tokens")
            )
            or any(type(i) is not int for i in r["prompts"])
            or type(r["seconds"]) not in (int, float)
            or not math.isfinite(r["seconds"])
            or r["seconds"] <= 0
            or r["output_tokens"] != 128 * r["batch"]
            or r["input_tokens"] <= 0
            or not 0 < r["used_mib"] <= m["total_mib"]
        ):
            raise ValueError("Invalid measurement")
    return d


def summarize(d, rate=None):
    if rate is not None and (not math.isfinite(rate) or rate <= 0):
        raise ValueError("Invalid hourly rate")
    m = d["meta"]
    for b in (1, 4, 8):
        sample = [r for r in d["rows"] if r["batch"] == b]
        times = sorted(r["seconds"] for r in sample)
        speed = sum(r["output_tokens"] for r in sample) / sum(times)
        yield dict(
            gpu=m["gpu"],
            model=m["model"],
            revision=m["revision"],
            session=m["session"],
            batch=b,
            n=len(times),
            median_ms=round(median(times) * 1000, 3),
            p95_ms=round(times[math.ceil(len(times) * 0.95) - 1] * 1000, 3),
            input_tokens=sum(r["input_tokens"] for r in sample),
            output_tokens_s=round(speed, 3),
            max_sampled_mib=max(r["used_mib"] for r in sample),
            hourly_usd=rate,
            usd_per_million_warm=round(rate * 1e6 / (3600 * speed), 5) if rate else None,
        )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("files", nargs="+", type=Path)
    p.add_argument(
        "--hourly-usd", type=float, help="Single GPU hourly rate for a single GPU type"
    )
    a = p.parse_args()
    seen = set()
    output = []
    for path in a.files:
        try:
            d = read(path)
            m = d["meta"]
            key = (m["gpu"], m["model"], m["session"])
            if key in seen or (a.hourly_usd and any(k[0] != key[0] for k in seen)):
                p.error("Duplicate session or mixed GPU types for one rate")
            seen.add(key)
            output.extend(summarize(d, a.hourly_usd))
        except (ValueError, TypeError, KeyError, OSError, OverflowError) as error:
            p.error(f"{path}: {error}")
    writer = csv.DictWriter(sys.stdout, fieldnames=list(output[0]))
    writer.writeheader()
    for row in output:
        writer.writerow({k: safe_cell(v) for k, v in row.items()})
