"""Group matched runs and report within-session throughput ratios."""

import argparse
import csv
import sys
from statistics import median
from pathlib import Path
from summarize import read, safe_cell


def compare(data):
    groups = {}
    versions = {}
    for d in data:
        m = d["meta"]
        key = (m["gpu"], m["model"])
        version = tuple(
            m[k]
            for k in (
                "worker_sha256",
                "vllm",
                "torch",
                "cuda",
                "dtype",
                "revision",
                "driver",
                "total_mib",
            )
        )
        if versions.setdefault(key, version) != version:
            raise ValueError("Revision, stack or hardware drift within a comparison")
        sessions = groups.setdefault(key, {})
        if m["session"] in sessions:
            raise ValueError("Duplicate session")

        def speed(batch):
            rows = [r for r in d["rows"] if r["batch"] == batch]
            return sum(r["output_tokens"] for r in rows) / sum(r["seconds"] for r in rows)

        sessions[m["session"]] = speed(8) / speed(1)
    for key, values in groups.items():
        yield [
            *key,
            *[round(values[i], 5) if i in values else "" for i in range(1, 4)],
            round(median(values.values()), 5) if len(values) == 3 else "incomplete",
        ]


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("files", nargs="+", type=Path)
    results = list(compare(read(f) for f in p.parse_args().files))
    writer = csv.writer(sys.stdout)
    writer.writerow(["gpu", "model", "ratio_1", "ratio_2", "ratio_3", "median_8_over_1"])
    writer.writerows([safe_cell(v) for v in row] for row in results)
