"""Packet sort's answers are written by hand, so check each one against Python."""
import math, pathlib, random, re

def test_packet_types_match_python():
    js = (pathlib.Path(__file__).parents[1] / "web/js/games.js").read_text(encoding="utf8")
    block = js[js.index("const PACKETS"):js.index("];", js.index("const PACKETS"))]
    rows = re.findall(r"\['([^']+)', '(int|float|str|bool|error)'", block)
    assert len(rows) == 24
    for expr, want in rows:
        try:
            got = type(eval(expr, {"math": math, "random": random, "input": lambda: "x"})).__name__
        except (TypeError, ValueError):
            got = "error"
        assert got == want, expr
