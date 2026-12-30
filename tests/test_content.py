"""Every challenge must be solvable, unsolved at the start, and coach well."""
import importlib.util, json, pathlib
from itertools import permutations
import pytest
from server.content.campaign import BLOCKS, BUILT, CHALLENGES, GAMES, LEVELS, MISSIONS, OBJECTIVES, TUTORIAL
from server.content.misconceptions import MISCONCEPTIONS
from server.content.planning import DOMAINS, KINDS, SCENARIOS, THREATS, outcome
from server.content.rewards import SHOP, level_for

spec = importlib.util.spec_from_file_location("harness", pathlib.Path(__file__).parents[1] / "web/js/harness.py")
H = importlib.util.module_from_spec(spec); spec.loader.exec_module(H)
ALL = [c for _, _, c in CHALLENGES.values()]
BY = {c["id"]: c for c in ALL}
ids = lambda c: c["id"]

@pytest.mark.parametrize("ch", ALL, ids=ids)
def test_solution_passes(ch):
    r = H.grade(ch["solution"], ch)
    assert r["passed"], r["checks"]

@pytest.mark.parametrize("ch", ALL, ids=ids)
def test_starters_do_not_pass_and_have_a_known_tag(ch):
    for code in list(ch["starter"].values()) + ["", "# My code\n"]:
        r = H.grade(code, ch)
        assert not r["passed"]
        assert r["tag"] in MISCONCEPTIONS

@pytest.mark.parametrize("ch", ALL, ids=ids)
def test_content_is_complete(ch):
    json.dumps(ch)
    assert ch["objective"] in OBJECTIVES and len(ch["hints"]) >= 2
    for t in ch["tests"]:
        for tr in t.get("traps", []):
            assert tr["tag"] in MISCONCEPTIONS

@pytest.mark.parametrize("cid,code,tag", [
    ("air-2-1", 'a=input()\nb=input()\nprint(a*b)', "type_conversion"),
    ("air-2-1", 'print(7200)', "hard_coded"),
    ("air-2-1", 'a=int(input())\nb=int(input())\nPrint(a*b)', "capitalization"),
    ("air-2-1", 'a=int(input())\nb=int(input())\nprint("t, a*b)', "quotes"),
    ("air-2-1", 'a=int(input())\nb=int(input())\nc=int(input())', "too_many_inputs"),
    ("air-2-1", 'a=int(input())\nb=int(input())\nc=a*b', "no_output"),
    ("air-2-2", 'a=int(input())\nb=int(input())\nc=int(input())\nprint((a+b+c)/3)', "int_of_decimal"),
    ("air-2-2", BY["air-2-2"]["starter"]["guided"], "precedence"),
    ("air-2-3", 't=int(input())\nprint(t/60,t%60)', "floor_vs_true_division"),
    ("air-2-4", 'e=float(input())\nn=float(input())\nprint(math.sqrt(e**2+n**2))', "missing_import"),
    ("air-2-4", 'e=float(input())\nn=float(input())\nprint(e**2+n**2)', "missing_function"),
    ("space-2-2", 'd=float(input())\ns=float(input())\nprint(100-d+s)', "compound"),
    ("cyber-2-2", BY["cyber-2-2"]["starter"]["guided"], "floor_vs_true_division"),
    ("cyber-2-3", BY["cyber-2-3"]["starter"]["guided"], "modulo"),
    ("cyber-2-4", BY["cyber-2-4"]["starter"]["guided"], "hard_coded"),
    ("air-3-1", 'w=int(input())\nif w<=25\n    print("LAUNCH")', "missing_colon"),
    ("air-3-1", 'w=int(input())\nif w<=25:\nprint("LAUNCH")', "missing_block"),
    ("air-3-1", 'w=int(input())\nif w<25:\n    print("LAUNCH")\nelse:\n    print("HOLD")', "boundary"),
    ("air-3-2", BY["air-3-2"]["starter"]["guided"], "separate_ifs"),
    ("air-3-3", BY["air-3-3"]["starter"]["guided"], "logical_operator"),
    ("air-3-4", BY["air-3-4"]["starter"]["guided"], "branch_order"),
    ("space-3-4", BY["space-3-4"]["starter"]["guided"], "assign_vs_equal"),
    ("cyber-3-2", BY["cyber-3-2"]["starter"]["guided"], "branch_order"),
    ("cyber-3-3", BY["cyber-3-3"]["starter"]["guided"], "logic_shortcut"),
    ("cyber-3-4", BY["cyber-3-4"]["starter"]["guided"], "branch_order"),
    ("air-4-1", 'def preflight():\n    print("Flaps set")\n    print("Canopy locked")', "not_called"),
    ("air-4-2", BY["air-4-2"]["starter"]["guided"], "print_vs_return"),
    ("air-4-3", BY["air-4-3"]["starter"]["guided"], "arguments"),
    ("space-4-1", BY["space-4-1"]["starter"]["guided"], "missing_block"),
    ("space-4-2", BY["space-4-2"]["starter"]["guided"], "missing_return"),
    ("space-4-3", BY["space-4-3"]["starter"]["guided"], "local_scope"),
    ("cyber-4-1", BY["cyber-4-1"]["starter"]["guided"], "arguments"),
    ("air-5-1", BY["air-5-1"]["starter"]["guided"], "infinite_loop"),
    ("air-5-1", 'n=int(input())\nwhile n>=0:\n    print(n)\n    n-=1\nprint("LIFTOFF")', "off_by_one"),
    ("air-5-2", BY["air-5-2"]["starter"]["guided"], "accumulator_reset"),
    ("air-5-3", BY["air-5-3"]["starter"]["guided"], "sentinel_counted"),
    ("air-5-4", BY["air-5-4"]["starter"]["guided"], "loop_filter"),
    ("space-5-1", BY["space-5-1"]["starter"]["guided"], "off_by_one"),
    ("space-5-4", BY["space-5-4"]["starter"]["guided"], "sentinel_counted"),
    ("cyber-5-1", BY["cyber-5-1"]["starter"]["guided"], "off_by_one"),
    ("cyber-5-2", BY["cyber-5-2"]["starter"]["guided"], "off_by_one"),
    ("cyber-5-3", BY["cyber-5-3"]["starter"]["guided"], "loop_filter"),
    ("train-1-code", BY["train-1-code"]["starter"]["guided"], "logical_operator"),
    ("train-1-code", BY["train-1-code"]["solution"].replace("<=", "<"), "boundary"),
    ("train-2-code", BY["train-2-code"]["starter"]["guided"], "print_vs_return"),
    ("train-3-code", BY["train-3-code"]["starter"]["guided"], "infinite_loop"),
    ("plan-1-code", BY["plan-1-code"]["starter"]["guided"], "append_result"),
    ("plan-2-code", BY["plan-2-code"]["starter"]["guided"], "list_method"),
    ("plan-2-code", BY["plan-2-code"]["solution"].replace("return total", "print(total").replace("- worst", "- worst)"), "print_vs_return"),
    ("train-3-code", BY["train-3-code"]["solution"].replace("< 100", "<= 100"), "off_by_one"),
] + [(k, BY[k]["starter"]["guided"], v) for k, v in {
    "air-6-1": "index_base", "air-6-2": "append_result", "air-6-3": "list_length", "air-6-4": "row_col",
    "space-6-1": "index_base", "space-6-2": "list_method", "space-6-3": "list_method", "space-6-4": "table_index",
    "cyber-6-1": "not_a_list", "cyber-6-2": "list_method", "cyber-6-3": "type_conversion", "cyber-6-4": "row_col",
    "air-7-1": "read_vs_readlines", "air-7-2": "file_mode", "air-7-3": "write_str", "air-7-4": "split_field",
    "space-7-1": "read_vs_readlines", "space-7-2": "file_mode", "space-7-3": "newline", "space-7-4": "split_field",
    "cyber-7-1": "too_many_inputs", "cyber-7-2": "file_closed", "cyber-7-3": "file_mode", "cyber-7-4": "type_conversion",
    "air-8-1": "off_by_one", "air-8-2": "loop_filter", "air-8-3": "accumulator_reset", "air-8-4": "nested_break",
    "space-8-1": "range_step", "space-8-2": "loop_item", "space-8-3": "bad_start", "space-8-4": "nested_ranges",
    "cyber-8-1": "range_args", "cyber-8-2": "item_vs_index", "cyber-8-3": "compound", "cyber-8-4": "nested_count",
    "air-9-1": "line_break", "air-9-2": "type_conversion", "air-9-3": "open_in_loop", "air-9-4": "loop_characters",
    "space-9-1": "header_row", "space-9-2": "newline", "space-9-3": "split_field", "space-9-4": "file_mode",
    "cyber-9-1": "split_field", "cyber-9-2": "type_conversion", "cyber-9-3": "line_break", "cyber-9-4": "related_field",
    "air-10-1": "accumulator_reset", "air-10-2": "build_rows", "air-10-3": "search_else", "air-10-4": "early_return",
    "space-10-1": "type_conversion", "space-10-2": "build_rows", "space-10-3": "collect", "space-10-4": "uses_global",
    "cyber-10-1": "header_row", "cyber-10-2": "row_col", "cyber-10-3": "print_vs_return", "cyber-10-4": "early_return",
}.items()] + [
    ("air-7-2", 'e = input()\nb = open("logbook.txt", "a")\nb.write(e + "\\n")', "not_closed"),
    ("air-7-1", 'f = open("sortie.txt")', "file_name"),
    ("air-7-2", "e = input()", "not_written"),
    ("cyber-6-3", 'n = int(input())\na = ["login", "upload", "scan", "reset"]\nprint(a[n], a[4])', "index_range"),
])
def test_common_mistakes_are_named(cid, code, tag):
    assert H.grade(code, BY[cid])["tag"] == tag

def test_prompt_text_is_not_graded_and_output_is_capped():
    r = H.run_once('x=input("Enter 7200: ")\nprint("hi")', ["1"])
    assert "7200" in r["screen"] and "7200" not in r["printed"]
    assert H.run_once('while True: print("x"*100)')["error"]["type"] == "OutputLimit"

def test_every_cyber_upgrade_opens_one_network():
    from server.content.networks import NETWORKS
    assert sorted(n["needs"] for n in NETWORKS) == sorted(i["id"] for i in SHOP if i["group"] == "cyber")
    assert all(-90 <= a <= 90 and -180 <= b <= 180 for n in NETWORKS for a, b in n["nodes"])

def test_shop_gates_exist_and_levels_rise():
    known = set(BY) | set(GAMES) | set(LEVELS)
    assert all(i["needs"] is None or i["needs"] in known for i in SHOP)
    assert level_for(0)["level"] == 1 and level_for(100)["level"] == 2 and level_for(249)["level"] == 2 and level_for(250)["level"] == 3

@pytest.mark.parametrize("ch", ALL, ids=ids)
def test_hints_lead_to_a_working_answer(ch):
    """The last hint shows code. Put its lines into the starter and the challenge must pass."""
    *nudges, last = ch["hints"]
    assert len(nudges) >= 3 and all(isinstance(x, str) for x in nudges) and isinstance(ch["task"], list)
    code = last["code"]
    n = CHALLENGES[ch["id"]][1]
    if n and n > 5:                     # these lessons show the whole program
        assert code + "\n" == ch["solution"]
    elif n and n > 2:                     # later lessons: the block goes under the lines that read input
        top = []
        for x in ch["starter"]["guided"].splitlines():
            if x.strip() and "input(" not in x: break
            top.append(x)
        code = "\n".join(top + [code])
    elif n:
        lines = ch["starter"]["guided"].splitlines()
        for new in code.splitlines():
            name = new.split(" = ")[0] + " = "
            old = [i for i, x in enumerate(lines) if " = " in new and x.startswith(name)]
            if new.startswith("import"): lines.insert(0, new)
            elif old: lines[old[0]] = new
            else: lines.insert(max(i for i, x in enumerate(lines) if x.startswith("print")), new)
        code = "\n".join(lines)
    r = H.grade(code, ch)
    assert r["passed"], (code, r["checks"])

def test_each_lesson_covers_all_its_objectives_in_every_mission():
    for (k, n), ids_ in BLOCKS.items():
        have = {BY[i]["objective"] for i in ids_[:-1]}
        assert have <= set(BUILT[n].OBJECTIVES) and len(ids_) == 5
        assert k == "air" or n == 2 or len(have) >= 2
    for n, m in BUILT.items():
        assert {BY[i]["objective"] for (_, q), v in BLOCKS.items() if q == n for i in v[:-1]} | {c["objective"] for c in TUTORIAL} >= set(m.OBJECTIVES)

def test_a_silent_endless_loop_stops_and_shows_its_line():
    r = H.run_once("n = 1\nwhile n > 0:\n    n = 1")
    assert r["error"]["type"] == "LoopLimit" and r["error"]["line"] in (2, 3)
    assert H.tag_error(r["error"], "") == "infinite_loop"

def test_memory_shows_how_a_variable_changed():
    r = H.run_once("n = 0\nwhile n < 3:\n    n += 1")
    assert r["memory"] == [{"name": "n", "type": "int", "value": "3", "past": ["0", "1", "2"]}]

def test_pretend_files_behave_like_real_ones(tmp_path, monkeypatch):
    """Run the same programs on real files and on the harness's pretend ones."""
    programs = ['f=open("a.txt")\nprint(f.read())\nf.close()', 'f=open("a.txt")\nprint(f.readlines())\nf.close()', 'f=open("a.txt")\nprint(repr(f.readline()), repr(f.readline()))\nf.close()',
                'with open("a.txt") as f:\n    for x in f:\n        print(repr(x))', 'f=open("a.txt","a")\nprint(f.write("three"))\nf.close()\nprint(open("a.txt").read())',
                'f=open("a.txt","w")\nf.write("x\\n")\nf.close()', 'f=open("b.txt","w")\nprint("hi", 5, file=f)\nf.close()', 'open("nope.txt")', 'f=open("a.txt")\nf.write("x")',
                'f=open("a.txt","w")\nf.read()', 'f=open("a.txt","w")\nf.write(5)', 'f=open("a.txt")\nf.close()\nf.read()', 'f=open("a.txt")\nf.append(1)', 'open(5.5)']
    monkeypatch.chdir(tmp_path)
    for code in programs:
        (tmp_path / "a.txt").write_text("one\ntwo\n"); (tmp_path / "b.txt").unlink(missing_ok=True)
        fake = H.run_once(code, files={"a.txt": "one\ntwo\n"})
        import contextlib, io
        out, err = io.StringIO(), None
        with contextlib.redirect_stdout(out):
            try: exec(code, {})
            except Exception as e: err = (type(e).__name__, str(e))
        got = fake["error"] and (fake["error"]["type"], fake["error"]["msg"])
        import gc; gc.collect()
        if "5.5" in code: assert got[0] == err[0]
        else: assert got == err, code
        assert fake["printed"] == out.getvalue(), code
        real = {p.name: p.read_text() for p in tmp_path.glob("*.txt")}
        assert fake["files"] == real, code

def test_cadet_code_never_touches_real_files(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    H.run_once('f = open("x.txt", "w")\nf.write("hi")\nf.close()')
    assert not list(tmp_path.iterdir())


@pytest.mark.parametrize("s", SCENARIOS, ids=ids)
def test_scenario_is_playable(s):
    ready = [t for t in ("air defense", "engineers", "tankers") if t != s["delayed"]] + [s["arriving"]]
    places = {p["id"] for p in s["places"]}
    assert len(ready) == 3 and {k for k, _ in s["intel"]} == set(KINDS) and len(s["gravity"]["wrong"]) == 2
    assert all(p in places for link in s["links"] for p in link)
    for r in s["responses"]:
        assert sorted(THREATS[m["threat"]]["team"] for m in r["moves"]) == sorted(ready)      # each team is needed once
        assert all(m["from"] in places and m["to"] in places for m in r["moves"])


def test_no_plan_wins_every_scenario():
    best = {}
    for s in SCENARIOS:
        scores = {}
        for order in permutations(DOMAINS):
            effects, risks = outcome(s, order)
            scores[order] = sum(effects) - max(risks)
        best[s["id"]] = max(scores, key=scores.get)
        assert max(scores.values()) - min(scores.values()) <= 4, scores       # every order stays worth trying
    assert len(set(best.values())) == 3, best
