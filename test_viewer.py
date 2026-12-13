"""Verify browser calculations against the same Python records used by the CLI."""

import json
import shutil
import subprocess
import unittest
from pathlib import Path

import worker
from summarize import summarize
from web.build import bundle


def example(session):
    meta = dict(
        model=worker.MODELS["qwen"],
        gpu="TEST_ONLY",
        session=session,
        revision="a" * 40,
        worker_sha256="b" * 64,
        total_mib=16000,
        driver="test",
        vllm="test",
        torch="test",
        cuda="test",
        dtype="float16",
    )
    rows = [
        dict(
            repeat=i,
            batch=b,
            prompts=p,
            seconds=(0.2 + i / 3 + b * session / 8),
            input_tokens=50 * b,
            output_tokens=128 * b,
            used_mib=1024 + i + b,
        )
        for i, b, p in worker.schedule(session)
    ]
    return dict(meta=meta, rows=rows)


class ViewerTests(unittest.TestCase):
    def test_standalone_page_is_current(self):
        self.assertEqual(Path("docs/index.html").read_text(encoding="utf8"), bundle())
        self.assertEqual(Path("docs/protocol.txt").read_bytes(), Path("PROTOCOL.md").read_bytes())

    @unittest.skipUnless(shutil.which("node"), "Node.js required for cross-runtime checks")
    def test_browser_matches_python(self):
        runs = [example(i) for i in (1, 2, 3)]
        plan = json.loads(bundle().split("const plan = ", 1)[1].splitlines()[0])
        payload = dict(runs=runs, plan=plan, expected=[list(summarize(r, 2)) for r in runs])
        subprocess.run(["node", "web/check.js"], input=json.dumps(payload), text=True, check=True)
