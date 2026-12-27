"""Compatibility for the original functions package."""

from pathlib import Path

__path__ = [str(Path(__file__).resolve().parent.parent / "src" / "functions")]
