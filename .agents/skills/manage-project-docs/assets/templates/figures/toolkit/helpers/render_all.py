"""Render every Mermaid figure source (.mmd) under a figures folder to SVG and PNG.

Optional helper copied by Agent Docs Kit. The kit never runs it for you.
Requires: Python 3.9+, Node.js, and network access the first time npx downloads
@mermaid-js/mermaid-cli. No Python packages are needed.

Usage (from the figures folder):
    python helpers/render_all.py            # render everything
    python helpers/render_all.py flowcharts # render one subfolder
Each source renders into an out/ folder beside it, keeping the same file name.
"""
from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "render-config" / "mermaid-config.json"
STYLE = ROOT / "render-config" / "figure-style.css"
NPX = "npx.cmd" if os.name == "nt" else "npx"


def render(source: Path) -> None:
    out_dir = source.parent / "out"
    out_dir.mkdir(exist_ok=True)
    for extension in ("svg", "png"):
        target = out_dir / f"{source.stem}.{extension}"
        command = [NPX, "--yes", "@mermaid-js/mermaid-cli", "-i", str(source), "-o", str(target)]
        if CONFIG.exists():
            command += ["-c", str(CONFIG)]
        if STYLE.exists():
            command += ["-C", str(STYLE)]
        if extension == "png":
            command += ["-s", "2", "-b", "white"]
        subprocess.run(command, check=True)
        print(f"rendered {target.relative_to(ROOT)}")


def main() -> int:
    base = ROOT / sys.argv[1] if len(sys.argv) > 1 else ROOT
    sources = sorted(path for path in base.rglob("*.mmd") if "out" not in path.parts)
    if not sources:
        print(f"No .mmd files found under {base}")
        return 1
    for source in sources:
        render(source)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
