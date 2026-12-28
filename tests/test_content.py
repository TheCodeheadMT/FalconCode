"""Every challenge must be solvable, unsolved at the start, and coach well."""
import importlib.util, json, pathlib
import pytest
from server.content.lesson11 import TUTORIAL, MISSIONS, OBJECTIVES
from server.content.misconceptions import MISCONCEPTIONS
from server.content.rewards import SHOP, level_for

spec = importlib.util.spec_from_file_location("harness", pathlib.Path(__file__).parents[1] / "web/js/harness.py")
H = importlib.util.module_from_spec(spec); spec.loader.exec_module(H)
ALL = TUTORIAL + [c for m in MISSIONS.values() for c in m["challenges"]]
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
    ("air-11-1", 'a=input()\nb=input()\nprint(a*b)', "type_conversion"),
    ("air-11-1", 'print(7200)', "hard_coded"),
    ("air-11-1", 'a=int(input())\nb=int(input())\nPrint(a*b)', "capitalization"),
    ("air-11-1", 'a=int(input())\nb=int(input())\nprint("t, a*b)', "quotes"),
    ("air-11-1", 'a=int(input())\nb=int(input())\nc=int(input())', "too_many_inputs"),
    ("air-11-1", 'a=int(input())\nb=int(input())\nc=a*b', "no_output"),
    ("air-11-2", 'a=int(input())\nb=int(input())\nc=int(input())\nprint((a+b+c)/3)', "int_of_decimal"),
    ("air-11-2", BY["air-11-2"]["starter"]["guided"], "precedence"),
    ("air-11-3", 't=int(input())\nprint(t/60,t%60)', "floor_vs_true_division"),
    ("air-11-4", 'e=float(input())\nn=float(input())\nprint(math.sqrt(e**2+n**2))', "missing_import"),
    ("air-11-4", 'e=float(input())\nn=float(input())\nprint(e**2+n**2)', "missing_function"),
    ("space-11-2", 'd=float(input())\ns=float(input())\nprint(100-d+s)', "compound"),
    ("cyber-11-2", BY["cyber-11-2"]["starter"]["guided"], "floor_vs_true_division"),
    ("cyber-11-3", BY["cyber-11-3"]["starter"]["guided"], "modulo"),
    ("cyber-11-4", BY["cyber-11-4"]["starter"]["guided"], "hard_coded"),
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
    known = set(BY) | {m["game"]["id"] for m in MISSIONS.values()}
    assert all(i["needs"] is None or i["needs"] in known for i in SHOP)
    assert level_for(0)["level"] == 1 and level_for(100)["level"] == 2 and level_for(249)["level"] == 2 and level_for(250)["level"] == 3

@pytest.mark.parametrize("ch", ALL, ids=ids)
def test_hints_lead_to_a_working_answer(ch):
    """The last hint shows code. Put its lines into the starter and the challenge must pass."""
    *nudges, last = ch["hints"]
    assert len(nudges) >= 3 and all(isinstance(x, str) for x in nudges) and isinstance(ch["task"], list)
    code = last["code"]
    if not ch["id"].startswith("tut"):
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
