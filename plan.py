"""Estimate a study's GPU-only budget without provisioning any resources."""

import argparse
import csv
import sys
from decimal import Decimal, InvalidOperation

from worker import MODELS, schedule


def positive(number):
    try:
        value = Decimal(number)
    except InvalidOperation:
        raise argparse.ArgumentTypeError("Expected a decimal value") from None
    if not value.is_finite() or not 0 < value <= 1000000:
        raise argparse.ArgumentTypeError("Supply a positive finite value up to 1,000,000")
    return value


def device(entry):
    name, _, rate = entry.partition("=")
    if not name.isascii() or not name.isalnum() or len(name) > 32:
        raise argparse.ArgumentTypeError("Use a short alphanumeric label, e.g. H100=3.48")
    return name.upper(), positive(rate)


def estimate(devices, minutes, models):
    """Produce one line per model, device and session in round-robin order."""
    for session in range(1, 4):
        batches = list(schedule(session))
        output = sum(b * 128 for _, b, _ in batches)
        shift = (session - 1) % len(devices)
        for label, rate in devices[shift:] + devices[:shift]:
            for model in models:
                yield {
                    "device": label,
                    "model": model,
                    "session": session,
                    "measured_batches": len(batches),
                    "planned_output_tokens": output,
                    "minutes_including_setup": minutes,
                    "usd_per_gpu_hour": rate,
                    "estimated_gpu_usd": minutes * rate / 60,
                }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--gpu",
        action="append",
        type=device,
        required=True,
        help="LABEL=HOURLY_USD, repeat for each device type",
    )
    parser.add_argument(
        "--minutes",
        type=positive,
        required=True,
        help="Expected total billed minutes per session including setup",
    )
    parser.add_argument("--model", choices=MODELS, help="Default is both models")
    parser.add_argument("--csv", action="store_true")
    args = parser.parse_args()
    if len(set(label for label, _ in args.gpu)) != len(args.gpu):
        parser.error("Use each GPU label once")
    rows = list(estimate(args.gpu, args.minutes, [args.model] if args.model else MODELS))
    if args.csv:
        writer = csv.DictWriter(sys.stdout, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
        return
    print("PROTOCOL 1   /   OFFLINE ESTIMATE")
    print(f'{len(rows)} sessions, {sum(r["measured_batches"] for r in rows)} timed batches')
    print(
        f'{sum(r["planned_output_tokens"] for r in rows):,} planned output tokens excluding warm-up'
    )
    for gpu, rate in args.gpu:
        cost = sum(r["estimated_gpu_usd"] for r in rows if r["device"] == gpu)
        print(f"{gpu:12} at ${rate}/h   ${cost:,.2f}")
    total = sum(r["estimated_gpu_usd"] for r in rows)
    print(f"{args.minutes * len(rows) / 60:.2f} GPU-hours   /   ${total:,.2f} GPU-only")
    print("Excludes CPU, storage, network charges, separate calibration and retries.")


if __name__ == "__main__":
    main()
