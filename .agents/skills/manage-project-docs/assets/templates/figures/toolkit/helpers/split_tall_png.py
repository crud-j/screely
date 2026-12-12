"""Split a rendered figure that is too tall for one page into -A, -B, ... parts.

Optional helper copied by Agent Docs Kit. The kit never runs it for you.
Requires: Python 3.9+ and Pillow (python -m pip install Pillow).

Usage:
    python helpers/split_tall_png.py dfd/out/Figure-2.6-DFD-Level1-Customer.png 2
Writes Figure-2.6-DFD-Level1-Customer-A.png, -B.png, ... beside the input,
with a small overlap so no line is cut exactly at a page edge.
Prefer splitting the diagram source into -A and -B .mmd files when the
diagram has a natural break; use this helper when it does not.
"""
from __future__ import annotations

import string
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:  # pragma: no cover - guidance for missing dependency
    raise SystemExit("Pillow is required: python -m pip install Pillow")

OVERLAP = 40  # pixels repeated at the top of each following part


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 1
    source = Path(sys.argv[1])
    parts = int(sys.argv[2])
    if parts < 2 or parts > len(string.ascii_uppercase):
        raise SystemExit("Choose between 2 and 26 parts.")
    image = Image.open(source)
    width, height = image.size
    step = height // parts
    for index in range(parts):
        top = max(0, index * step - (OVERLAP if index else 0))
        bottom = height if index == parts - 1 else (index + 1) * step
        part = image.crop((0, top, width, bottom))
        target = source.with_name(f"{source.stem}-{string.ascii_uppercase[index]}{source.suffix}")
        part.save(target)
        print(f"wrote {target}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
