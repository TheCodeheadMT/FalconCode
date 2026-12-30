"""Every minigame round must be winnable, and wrong answers must not win."""
import json, math, pathlib, random, re
import pytest
from server.content.campaign import GAMES
from tests.test_content import H
from server.content.misconceptions import MISCONCEPTIONS

rounds = lambda kind: [pytest.param(r, id="%s-%d" % (i, k)) for i, (_, _, g) in GAMES.items() if g["kind"] == kind for k, r in enumerate(g["rounds"], 1)]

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

@pytest.mark.parametrize("r", rounds("sentry"))
def test_sentry(r):
    got = json.loads(H.play_json(r["solution"], json.dumps({"game": "sentry", "rows": r["rows"]})))
    assert got["values"] == r["want"] and len(set(r["want"])) == 2
    # Swapping one operator for its neighbor must change the result, so every round tests its limits.
    for a, b in ((">=", ">"), ("<=", "<"), (" > ", " >= "), (" < ", " <= "), (" and ", " or "), (" or ", " and ")):
        if a in r["solution"]:
            assert H.sift(r["solution"].replace(a, b), r["rows"])["values"] != r["want"], (a, b)

def test_sentry_names_mistakes():
    rows = [{"speed": 5, "code": "none"}]
    assert H.sift("speed = 5", rows)["tag"] == "assign_vs_equal"
    assert H.sift("speed", rows)["tag"] == "logic_shortcut"
    assert H.sift("sped > 1", rows)["tag"] == "undefined_name"
    assert H.sift("code > 1", rows)["tag"] == "type_conversion"

@pytest.mark.parametrize("r", rounds("relay"))
def test_relay(r):
    got = H.chain(r["solution"], r)
    assert got.get("value") == r["goal"] and got["tag"] is None, got
    assert len(got["steps"]) == r["solution"].count("(") and got["steps"][-1]["value"] == str(r["goal"])
    assert H.chain(str(r["goal"]), r)["error"]
    # Nothing shorter wins, so the call limit is fair but not generous.
    one = [f["name"] for f in r["functions"] if f["code"].split("(")[1].startswith("n)")]
    reach, seen = {str(r["start"])}, set()
    for _ in range(r["solution"].count("(") - 1):
        reach = {"%s(%s)" % (f, e) for f in one for e in reach} | reach
    if r["limit"] < 3:
        assert not any(H.chain(e, r).get("value") == r["goal"] for e in reach)

def test_relay_names_mistakes():
    r = next(p.values[0] for p in rounds("relay") if p.id == "air-13-game-3")
    assert H.chain("show(10)", r)["tag"] == "print_vs_return"
    assert H.chain("add_five(show(10))", r)["tag"] == "missing_return"
    assert H.chain("double(add_five(10))", r)["tag"] == "nested_calls"
    assert H.chain("double(10, 10)", r)["tag"] == "arguments"
    assert H.chain("double(double(double(10)))", r)["error"]["type"] == "Too many calls"
    assert H.chain("double", r)["error"]

@pytest.mark.parametrize("r", rounds("autopilot"))
def test_autopilot(r):
    assert [H.drive(r["solution"], b)["end"] for b in r["boards"]] == ["goal", "goal"]
    assert any(H.drive(r["start"], b)["end"] != "goal" for b in r["boards"])
    assert all(b["map"][y].count("S") <= 1 and len({len(x) for x in b["map"]}) == 1 for b in r["boards"] for y in range(len(b["map"])))
    # A fixed list of moves that wins one map must fail the other.
    log = "\n".join("forward()" for _ in range(20))
    assert any(H.drive(log, b)["end"] == "wall" for b in r["boards"])

def test_autopilot_ends():
    b = {"face": 0, "map": ["S..G"]}
    assert H.drive("while True:\n    left()", b)["end"] == "moves"
    assert H.drive("while True:\n    pass", b)["end"] == "stuck"
    assert H.drive("forward()", b)["end"] == "short"
    assert H.drive("while not at_goal()\n    forward()", b)["tag"] == "missing_colon"
    assert H.drive("frward()", b)["tag"] == "undefined_name"

def play(kind, answer, r):
    return json.loads(H.play_json(answer, json.dumps({"game": kind, "round": r})))

@pytest.mark.parametrize("r", rounds("trace"))
def test_trace(r):
    want = play("trace", "?", r)["printed"]
    assert want and play("trace", want, r)["right"] and len(play("trace", want, r)["steps"]) == r["code"].count("\n") + 1
    for wrong, tag in r["traps"].items():
        got = play("trace", wrong, r)
        assert not got["right"] and got["tag"] == tag and tag in MISCONCEPTIONS

def test_trace_forgives_quotes_and_decimals():
    r = {"code": 'x = ["a", "b"]\nprint(x)', "traps": {}}
    assert play("trace", "[a,b]", r)["right"] and not play("trace", "[b, a]", r)["right"]
    assert play("trace", "30", {"code": "x = [30]\nprint(sum(x) / 1)", "traps": {}})["right"]

@pytest.mark.parametrize("r", rounds("logbook"))
def test_logbook(r):
    assert r["code"].count("____") == 1 and play("logbook", r["solution"], r)["right"]
    for wrong in ('"r"', '"w"', '"x"', '","', '" "', "read()", "total", "str(total)", "a", ""):
        if wrong != r["solution"]:
            got = play("logbook", wrong, r)
            assert not got["right"] and got["tag"] in MISCONCEPTIONS, wrong

@pytest.mark.parametrize("r", rounds("lights"))
def test_lights(r):
    got = play("lights", r["solution"], r)
    assert got["right"] and not play("lights", r["start"], r).get("right")
    assert play("lights", "\n".join("light(%s)" % ", ".join(map(str, x)) for x in r["want"]), r)["error"]["type"] == "No for loop yet"
    assert all(0 <= v < m for x in r["want"] for v, m in zip(x, r["shape"]))

@pytest.mark.parametrize("r", rounds("decoder"))
def test_decoder(r):
    assert all(v["ok"] for v in play("decoder", r["solution"], r)["values"]) and len(r["lines"]) == len(r["want"])
    assert play("decoder", "line", r)["tag"] in MISCONCEPTIONS
    if r["solution"].startswith(("int(line", "float(line")) and " - " not in r["solution"] and " + " not in r["solution"]:
        assert play("decoder", r["solution"].split("(", 1)[1][:-1], r)["tag"] == "type_conversion"

@pytest.mark.parametrize("r", rounds("analyst"))
def test_analyst(r):
    assert all(v["ok"] for v in play("analyst", r["solution"], r)["values"])
    assert not all(v["ok"] for v in play("analyst", r["start"], r)["values"])
    # One fixed answer can't win, because the two tables have different answers.
    assert r["want"][0] != r["want"][1]
    assert play("analyst", "def answer(rows):\n    print(1)", r)["tag"] == "print_vs_return"
    assert play("analyst", "def answer(rows):\n    for row in rows:\n        return row[2]", r)["tag"] == "early_return"
    assert play("analyst", "x = 1", r)["tag"] == "no_function"


def test_training_programs_answer_for_the_game():
    from server.content.training import TRAINING
    ask = lambda n, q: json.loads(H.play_json(TRAINING[n]["challenge"]["solution"], json.dumps({"game": "probe", "round": q})))
    assert ask(0, {"inputs": [["red", "yes", 45], ["red", "yes", 46], ["blue", "yes", 5], ["none", "no", 5]]}) == ["ENGAGE", "TRACK", "HOLD", "HOLD"]
    assert ask(1, {"fn": "lead", "args": [[45, 14], [30, 12]]}) == [7, 4]
    assert ask(2, {"inputs": [[40, 12], [10, 15]]}) == ["Shield down in 5", "Shield down in 6"]
    assert H.probe("def lead(a, b):\n    return 'x'", {"fn": "lead", "args": [[1, 2]]}) == [None]


def test_planning_programs_answer_for_the_game():
    from server.content.planning import FORCES, SCENARIOS, SCORE
    ask = lambda c, q: json.loads(H.play_json(c["solution"], json.dumps({"game": "probe", "round": q})))
    for text, s in zip(ask(FORCES, {"inputs": [[s["arriving"], s["delayed"]] for s in SCENARIOS]}), SCENARIOS):
        assert s["arriving"] in text and s["delayed"] not in text and text.endswith("3")
    assert ask(SCORE, {"fn": "score", "args": [[[4, 3, 5], [2, 1, 3]], [[3, 3, 3], [1, 1, 5]]]}) == [9, 4]


def test_the_intel_program_answers_for_the_game():
    from server.content.phases import INTEL, SITES, intel_file
    for scenario, s in SITES.items():
        assert len(s["names"]) == 8 == len(set(s["names"])) and all(" " in n and len(n) <= 14 for n in s["names"])
        for response in (0, 1):
            assert len(set(s["guarded"][response])) == 3
            rows = intel_file(scenario, response)
            got = H.probe(INTEL["solution"], {"inputs": [[str(i)] for i in range(8)], "files": {"intel.txt": "".join(r + "\n" for r in rows)}})
            assert got == [" ".join(r.split(",")[:2]) for r in rows]


def test_the_threat_program_answers_for_the_game():
    from server.content.phases import LIMIT, NAMES, SITES, THREATS, threat_file
    for domain, names in NAMES.items():
        assert len(set(names)) == 8
        for scenario, s in SITES.items():
            for response in (0, 1):
                rows = threat_file(domain, scenario, response)
                got = H.probe(THREATS["solution"], {"inputs": [[str(LIMIT)]], "files": {"threats.txt": "".join(r + "\n" for r in rows)}})
                assert got[0].split("\n") == [names[i] for i in s["guarded"][response]] + ["Strong: 3"]


def test_the_message_program_answers_for_the_game():
    from server.content.phases import MESSAGES, SITES, TARGETS, WORDS, message_file
    for domain, names in TARGETS.items():
        assert len(set(names)) == 8
        for scenario, s in SITES.items():
            for response in (0, 1):
                rows = message_file(domain, scenario, response)
                got = H.probe(MESSAGES["solution"], {"inputs": [[WORDS[response]]], "files": {"messages.txt": "".join(r + "\n" for r in rows)}})
                assert got[0].split("\n") == [names[i] for i in s["guarded"][response]] + ["Alert: 3"]


def test_the_report_program_answers_for_the_game():
    from server.content.phases import BEHIND, PLACES, REPORTS, SITES, report_file
    for domain, names in PLACES.items():
        assert len(set(names)) == 8
        for scenario, s in SITES.items():
            for response in (0, 1):
                rows = report_file(domain, scenario, response)
                got = H.probe(REPORTS["solution"], {"inputs": [[str(BEHIND)]], "files": {"reports.txt": "".join(r + "\n" for r in rows)}})
                assert got[0].split("\n") == [names[i] for i in s["guarded"][response]] + ["Urgent: 3"]
