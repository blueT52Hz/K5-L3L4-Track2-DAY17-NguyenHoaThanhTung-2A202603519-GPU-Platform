"""Run Lab 17 from the repository root: python run.py --help."""

from src.cli import main
from src.console import BAD, BOLD, DIM, OK, bar

# Frozen checkers import these names from run.py.
__all__ = ["BAD", "BOLD", "DIM", "OK", "bar", "main"]


if __name__ == "__main__":
    main()
