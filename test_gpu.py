import inspect
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace as Obj
from unittest.mock import Mock
import cloud
import worker
import summarize


def fake(ids):
    return [Obj(outputs=[Obj(token_ids=[3] * 128)], prompt_token_ids=[4, 8]) for _ in ids]


def fixture():
    rows = list(worker.measure(fake, lambda: None, lambda: 1000, 1))
    for r in rows:
        r["seconds"] = 1
    return dict(
        meta=dict(
            model=worker.MODELS["qwen"],
            revision="a" * 40,
            session=1,
            gpu="TEST_ONLY",
            total_mib=2000,
            driver="test",
            torch="test",
            cuda="test",
            dtype="float16",
            worker_sha256="b" * 64,
            vllm="test",
        ),
        rows=rows,
    )


class Tests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "x.json"
        self.args = Obj(
            model="qwen", revision="a" * 40, session=1, image="mock", gpu="h100", out=self.path
        )

    def test_plan(self):
        for session in (1, 2, 3):
            rows = list(worker.schedule(session))
            self.assertEqual(len(rows), 30)
            self.assertEqual(sum(x[1] for x in rows), 130)
            self.assertTrue(all(len(set(ids)) == n for _, n, ids in rows))

    def test_cost(self):
        rows = list(summarize.summarize(fixture(), 3.6))
        self.assertEqual(rows[0]["usd_per_million_warm"], 7.8125)
        self.assertEqual(rows[2]["output_tokens_s"], 1024)
        self.assertIsNone(next(summarize.summarize(fixture()))["usd_per_million_warm"])

    def test_bad_output(self):
        with self.assertRaises(RuntimeError):
            list(worker.measure(lambda ids: [], lambda: None, lambda: 1, 1))

    def test_partial(self):
        for bad in ("seconds", "output_tokens", "used_mib", "batch"):
            data = fixture()
            data["rows"][0][bad] = 0
            self.path.write_text(json.dumps(data))
            with self.assertRaises(ValueError):
                summarize.read(self.path)

    def test_identity_mismatch(self):
        client = Mock()
        box = client.v2.create_gpu.return_value
        box.exec.return_value.exit_code = 0
        box.fs.download_file.side_effect = lambda _, target: target.write_text(
            json.dumps(fixture())
        )
        self.args.session = 2
        with self.assertRaisesRegex(ValueError, "Returned session"):
            cloud.launch(client, self.args)
        self.assertFalse(self.path.exists())
        box.delete.assert_called_once()

    def test_metadata(self):
        for key in ("gpu", "worker_sha256", "revision", "driver"):
            data = fixture()
            del data["meta"][key]
            self.path.write_text(json.dumps(data))
            with self.assertRaises(ValueError):
                summarize.read(self.path)
        self.assertEqual(summarize.safe_cell(" =A1"), "' =A1")

    def test_protect(self):
        self.args.revision = "main"
        with self.assertRaises(ValueError):
            worker.validate(self.args)
        self.args.revision = "a" * 40
        self.path.touch()
        with self.assertRaises(FileExistsError):
            worker.validate(self.args)

    def test_no_charge(self):
        r = subprocess.run(
            [
                sys.executable,
                "cloud.py",
                "--model",
                "qwen",
                "--revision",
                "a" * 40,
                "--session",
                "1",
                "--image",
                "mock",
                "--gpu",
                "h100",
                "--out",
                str(self.path),
            ],
            env={},
            capture_output=True,
        )
        self.assertIn(b"confirm-one-billable-gpu", r.stderr)
        self.assertFalse(self.path.exists())

    def test_cleanup(self):
        client = Mock()
        box = client.v2.create_gpu.return_value
        box.exec.side_effect = TimeoutError
        with self.assertRaises(TimeoutError):
            cloud.launch(client, self.args)
        box.delete.assert_called_once()
        self.assertFalse(self.path.exists())

    def test_contract(self):
        from daytona.v2 import Sandbox
        from daytona.v2._sync.daytona import Daytona
        from daytona.v2._sync.filesystem import FileSystemService

        client = Mock()
        box = client.v2.create_gpu.return_value
        box.exec.return_value.exit_code = 0
        box.fs.download_file.side_effect = lambda _, target: target.write_text(
            json.dumps(fixture())
        )
        cloud.launch(client, self.args)
        for method, mock in [
            (Daytona.create_gpu, client.v2.create_gpu),
            (Sandbox.exec, box.exec),
            (FileSystemService.upload_file, box.fs.upload_file),
            (FileSystemService.download_file, box.fs.download_file),
            (Sandbox.delete, box.delete),
        ]:
            inspect.signature(method).bind(None, *mock.call_args.args, **mock.call_args.kwargs)
        self.assertEqual(summarize.read(self.path)["meta"]["gpu"], "TEST_ONLY")


class RatioTests(unittest.TestCase):
    def test_compare(self):
        from paired import compare

        group = []
        for i in range(1, 4):
            d = fixture()
            d["meta"].update(
                session=i,
                driver="test",
                worker_sha256="fake",
                vllm="test",
                torch="test",
                cuda="test",
                dtype="test",
            )
            group.append(d)
        self.assertEqual(list(compare(group))[0][-1], 8)
        self.assertEqual(list(compare(group[:2]))[0][-1], "incomplete")
        with self.assertRaises(ValueError):
            list(compare(group + group))
