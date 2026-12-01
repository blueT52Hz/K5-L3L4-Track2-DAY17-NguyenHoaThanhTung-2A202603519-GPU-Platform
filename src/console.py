"""Console formatting shared by the CLI and frozen graders."""

from __future__ import annotations

import os
import sys

USE_COLOR = sys.stdout.isatty() and os.environ.get("NO_COLOR") is None
if os.name == "nt":
    os.system("")   # enable ANSI on Windows 10+ terminals


def c(code: str, s: str) -> str:
    return f"\033[{code}m{s}\033[0m" if USE_COLOR else s


def OK(s: str) -> str:
    return c("32", s)


def BAD(s: str) -> str:
    return c("31", s)


def DIM(s: str) -> str:
    return c("2", s)


def BOLD(s: str) -> str:
    return c("1", s)


def bar(v: float, vmax: float, width: int = 28) -> str:
    n = 0 if vmax <= 0 else max(0, min(width, round(width * v / vmax)))
    return "█" * n + DIM("·" * (width - n))


def table(rows: list[list], head: list[str]) -> None:
    w = [max(len(str(x)) for x in col) for col in zip(head, *rows)]
    print("  " + "  ".join(BOLD(str(h).ljust(w[i])) for i, h in enumerate(head)))
    for r in rows:
        print("  " + "  ".join(str(x).ljust(w[i]) for i, x in enumerate(r)))
