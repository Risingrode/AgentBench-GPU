"""Launch one explicitly authorized GPU run on a prepared image."""

import argparse
import os
import tempfile
import time
from pathlib import Path
from worker import MODELS, arguments, validate
from summarize import read


def launch(client, a):
    start = time.monotonic()
    box = client.v2.create_gpu(
        a.image,
        gpu_type=a.gpu,
        gpu_count=1,
        lifecycle_policy={"timeout_seconds": 1800, "on_timeout": "delete"},
        wait_seconds=180,
    )
    try:
        box.fs.upload_file(Path(__file__).with_name("worker.py"), "/tmp/ab_worker.py")
        result = box.exec(
            argv=[
                "python3",
                "/tmp/ab_worker.py",
                "--model",
                a.model,
                "--revision",
                a.revision,
                "--session",
                str(a.session),
                "--out",
                "/tmp/ab_result.json",
            ],
            execution_timeout=1500,
            timeout=1560,
        )
        if result.exit_code != 0:
            raise RuntimeError(
                "Worker failed. Check CUDA, model access and vLLM image. "
                + (result.stderr or "")[-500:]
            )
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "run.json"
            box.fs.download_file("/tmp/ab_result.json", path)
            data = read(path)
            m = data["meta"]
            if (m["model"], m["revision"], m["session"]) != (
                MODELS[a.model],
                a.revision,
                a.session,
            ):
                raise ValueError(
                    "Returned session does not match the requested checkpoint or session"
                )
            with a.out.open("x") as f:
                f.write(path.read_text())
            print("Observed GPU:", data["meta"]["gpu"])
    finally:
        box.delete()
    print("Client elapsed seconds including cleanup:", round(time.monotonic() - start, 1))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    arguments(p)
    p.add_argument("--image", required=True, help="Registered GPU image ID")
    p.add_argument("--gpu", required=True, help="Exact type from your Daytona catalog")
    p.add_argument("--confirm-one-billable-gpu", action="store_true")
    a = p.parse_args()
    validate(a)
    if not a.confirm_one_billable_gpu or not os.getenv("DAYTONA_API_KEY"):
        p.error(
            "Requires DAYTONA_API_KEY and --confirm-one-billable-gpu. Verify grant coverage first."
        )
    from daytona import Daytona

    client = Daytona()
    try:
        launch(client, a)
    finally:
        client.close()
