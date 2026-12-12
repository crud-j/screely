"""Draft a Mermaid ERD from SQL CREATE TABLE statements (for example, a migrations folder).

Optional helper copied by Agent Docs Kit. The kit never runs it for you.
Requires: Python 3.9+. No packages are needed.

Usage:
    python helpers/erd_from_sql.py path/to/migrations > erd/Figure-2.10-ERD-Draft.mmd
    python helpers/erd_from_sql.py schema.sql --tables orders,order_items,products

The parser is deliberately simple: it reads CREATE TABLE blocks, column names
and types, PRIMARY KEY markers, and REFERENCES clauses. It does not apply later
ALTER TABLE statements. Treat the output as a first draft and check it against
the real schema before using it as a figure.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

CREATE = re.compile(r"create\s+table\s+(?:if\s+not\s+exists\s+)?([\w.\"]+)\s*\((.*?)\)\s*;", re.IGNORECASE | re.DOTALL)
REFERENCES = re.compile(r"references\s+([\w.\"]+)", re.IGNORECASE)
SKIP = ("constraint", "primary key", "foreign key", "unique", "check", "exclude")


def clean(name: str) -> str:
    return name.replace('"', "").split(".")[-1]


def split_columns(body: str) -> list[str]:
    parts, depth, current = [], 0, ""
    for char in body:
        if char == "(":
            depth += 1
        elif char == ")":
            depth -= 1
        if char == "," and depth == 0:
            parts.append(current.strip())
            current = ""
        else:
            current += char
    if current.strip():
        parts.append(current.strip())
    return parts


def read_sql(paths: list[Path]) -> str:
    files: list[Path] = []
    for path in paths:
        files.extend(sorted(path.rglob("*.sql")) if path.is_dir() else [path])
    return "\n".join(file.read_text(encoding="utf-8", errors="replace") for file in files)


def main() -> int:
    args = [arg for arg in sys.argv[1:] if not arg.startswith("--tables")]
    only = None
    for arg in sys.argv[1:]:
        if arg.startswith("--tables"):
            value = arg.split("=", 1)[1] if "=" in arg else sys.argv[sys.argv.index(arg) + 1]
            only = {name.strip() for name in value.split(",")}
            if value in args:
                args.remove(value)
    if not args:
        print(__doc__)
        return 1
    sql = re.sub(r"--[^\n]*", "", read_sql([Path(arg) for arg in args]))
    entities: dict[str, list[tuple[str, str, str]]] = {}
    relations: list[tuple[str, str, str]] = []
    for match in CREATE.finditer(sql):
        table = clean(match.group(1))
        if only and table not in only:
            continue
        columns = []
        for line in split_columns(match.group(2)):
            if not line or line.lower().startswith(SKIP):
                continue
            tokens = line.split()
            if len(tokens) < 2:
                continue
            name, kind = clean(tokens[0]), re.sub(r"\W", "_", tokens[1].split("(")[0].lower())
            marker = "PK" if "primary key" in line.lower() else ""
            reference = REFERENCES.search(line)
            if reference:
                marker = "FK"
                relations.append((clean(reference.group(1)), table, name))
            columns.append((kind, name, marker))
        entities[table] = columns
    print("erDiagram")
    for parent, child, column in relations:
        if only and parent not in only:
            continue
        print(f'  {parent.upper()} ||--o{{ {child.upper()} : "{column}"')
    for table, columns in entities.items():
        print(f"  {table.upper()} {{")
        for kind, name, marker in columns:
            print(f"    {kind} {name}{' ' + marker if marker else ''}")
        print("  }")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
