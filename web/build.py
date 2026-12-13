"""Bundle the benchmark viewer with the exact scheduling rules used by worker.py."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from worker import MODELS, schedule


def bundle():
    here = ROOT / "web"
    plan = {
        "models": list(MODELS.values()),
        "orders": {i: [b for _, b, _ in schedule(i)] for i in [1, 2, 3]},
    }
    html = (here / "template.html").read_text(encoding="utf8")
    return (
        html.replace("/*STYLE*/", (here / "style.css").read_text(encoding="utf8"))
        .replace("/*PLAN*/", json.dumps(plan))
        .replace("/*CORE*/", (here / "core.js").read_text(encoding="utf8"))
        .replace("/*APP*/", (here / "app.js").read_text(encoding="utf8"))
    )


if __name__ == "__main__":
    (ROOT / "docs/index.html").write_text(bundle(), encoding="utf8")
    (ROOT / "docs/protocol.txt").write_bytes((ROOT / "PROTOCOL.md").read_bytes())
