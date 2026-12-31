"""The GitHub Pages demo: its files, and proof that it follows the same rules as the server."""
import json
import pathlib
import random
import re
import shutil
import subprocess
from itertools import permutations

import pytest

from server.content import rewards as R
from server.content.campaign import BLOCKS, BUILT, CHALLENGES, ITEMS, MISSIONS, PHASE_GAMES, PHASES, PLANNING, PLANS, TRAINING, TUTORIAL
from server.content.phases import LIMIT, NAMES, PLACES, SITES, TARGETS, WORDS, intel_file, message_file, report_file, threat_file
from server.content.planning import DOMAINS, SCENARIOS, outcome
from server.pages import FLAG, build, demo_content
from tests.test_server import sign_in, world  # noqa: F401

HERE = pathlib.Path(__file__).parent


def test_site_works_from_a_subfolder(tmp_path):
    out = build(tmp_path / "site")
    page = (out / "index.html").read_text(encoding="utf-8")
    assert FLAG in page and not (out / "instructor.html").exists()
    for ref in re.findall(r'(?:src|href)="([^"]+)"', page):
        assert not ref.startswith("/") and (out / ref).exists(), ref
    for f in [*out.glob("js/*.js"), *out.glob("css/*.css")]:
        assert not re.search(r"""['"(]/(vendor|js|css)/""", f.read_text(encoding="utf-8")), f.name


def test_site_has_no_solutions():
    assert '"solution"' not in json.dumps(demo_content())


def test_build_keeps_other_folders(tmp_path):
    (tmp_path / "mine.txt").write_text("keep")
    with pytest.raises(SystemExit):
        build(tmp_path)
    assert (tmp_path / "mine.txt").exists()


def moves(rng):
    """Mostly sensible play, with some moves out of order."""
    path = [c["id"] for c in TUTORIAL]
    for n in BUILT:
        for k in rng.sample(list(MISSIONS), rng.choice([1, 2, 3])):
            path += BLOCKS[k, n]
        path += [i for t in TRAINING if t["lesson"] == n for i in (t["challenge"]["id"], t["game"]["id"])]
        if n >= PLANNING["lesson"]:
            path += ([c["id"] for c in PLANNING["challenges"]] if n == PLANNING["lesson"] else []) + rng.sample(list(PLANS), rng.choice([1, 2]))
        for p in PHASES:
            if n == p["lesson"]:
                path += [p["challenge"]["id"], *PHASE_GAMES, *PLANS, *PHASE_GAMES]
    look = {"helmet": "#e7ebef", "stripe": "#ffc72c", "skin": "#b98262", "visor": "visor-smoke", "suit": "suit-sage", "unit": "bolt", "mission": "",
            "aircraft": "fighter", "satellite": "recon", "primary": "", "secondary": "", "accent": "", "livery": "", "base": ""}
    for item in path:
        if rng.random() < 0.3:
            stray = rng.choice(list(ITEMS))
            yield ("attempt", {"item": stray, "kind": "launch", "passed": True, "code": "z"})
            if stray in PLANS:
                yield "plan", {"scenario": stray, "order": ["air", "space", "cyber"], "response": 0, "risks": [0, 0, 0], "stars": 2}
        if item in CHALLENGES:
            for _ in range(rng.choice([0, 0, 0, 1, 4])):
                yield "hint", {"item": item}
            for _ in range(rng.choice([0, 0, 1, 2, 6])):
                yield "attempt", {"item": item, "kind": rng.choice(["run", "launch"]), "passed": False, "error": rng.choice([None, "NameError: x"]), "code": "y"}
            yield "attempt", {"item": item, "kind": "launch", "passed": True, "code": "x"}
        elif item in PLANS:
            yield "game", {"item": item, "stars": 3}                      # plans are saved another way
            yield "plan", {"scenario": item, "order": rng.choice([["air", "space", "cyber"], ["cyber", "air", "space"], ["air", "air", "space"]]),
                           "response": rng.choice([0, 1]), "risks": [1, 2, 3], "stars": rng.choice([1, 2, 3])}
        else:
            for stars in rng.choice([[3], [1, 3], [0, 2, 1], [1]]):
                yield "game", {"item": item, "stars": stars, "hard": rng.random() < 0.4}
        for _ in range(rng.choice([0, 1, 3])):
            yield rng.choice(["buy", "buy", "equip"]), {"item": rng.choice(R.SHOP)["id"]}
        if rng.random() < 0.3:
            yield "plan/switch", {"item": rng.choice(list(PLANS))}
        if rng.random() < 0.2:
            yield "avatar", {**look, **rng.choice([{}, {"body": "female"}, {"body": "male"}, {"body": "other"}]), "visor": rng.choice(["visor-smoke", "visor-gold"]), "suit": rng.choice(["suit-sage", "suit-field", "suit-harbor"]), "livery": rng.choice(["", "signal", "relief"]), "base": rng.choice(["", "harbor", "signal"]), "mission": rng.choice(["", *MISSIONS])}


def outcomes():
    """Plan numbers from the server's rule, to compare with the browser's."""
    slips = [((0, 0, 0), (0, 0, 0)), ((2, 1, 0), (0, 2, 2)), ((2, 2, 2), (2, 2, 2))]
    return [[s["id"], o, x, *outcome(s, o, x)] for s in SCENARIOS for o in permutations(DOMAINS) for x in slips]


def intel():
    """The intel files the server's rule writes, to compare with the browser's."""
    return [[s, n, intel_file(s, n)] for s in SITES for n in (0, 1)]


def threats():
    return [[NAMES[d], SITES[s]["guarded"][n], LIMIT, n, threat_file(d, s, n)] for d in NAMES for s in SITES for n in (0, 1)]


def messages():
    return [[TARGETS[d], SITES[s]["guarded"][n], WORDS, n, message_file(d, s, n)] for d in TARGETS for s in SITES for n in (0, 1)]


def reports():
    return [[PLACES[d], SITES[s]["guarded"][n], n, report_file(d, s, n)] for d in PLACES for s in SITES for n in (0, 1)]


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node.js")
def test_demo_follows_the_server_rules(world, tmp_path):  # noqa: F811
    runs = []
    for seed, email in enumerate(("a@x.test", "b@x.test", "i@x.test")):
        c = sign_in(world, email, call="Viper%d" % seed)
        calls = []
        for path, body in moves(random.Random(seed)):
            r = c.post("/api/" + path, json=body)
            calls.append({"path": path, "body": body, "status": r.status_code, "want": r.json()})
        runs.append({"start": {"callsign": "Viper%d" % seed, "section": "M1A", "opt_in": True}, "teacher": email[0] == "i", "calls": calls})
    content = demo_content()
    content["rules"]["section"] = "M1A"
    data = tmp_path / "runs.json"
    data.write_text(json.dumps({"content": content, "runs": runs, "outcomes": outcomes(), "intel": intel(), "threats": threats(), "messages": messages(), "reports": reports()}))
    r = subprocess.run(["node", str(HERE / "parity.mjs"), str(data)], capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stderr[-3000:]


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node.js")
@pytest.mark.parametrize("bot, only", [("phase-bot.mjs", ""), ("phase2-bot.mjs", ""), ("phase3-bot.mjs", "air"), ("phase3-bot.mjs", "cyber"),
                                       *(("phase3-bot.mjs", "space-%d" % i) for i in range(len(SCENARIOS))), *(("phase4-bot.mjs", d) for d in DOMAINS)])
def test_a_bot_can_win_every_version_of_a_phase(bot, only):
    guarded = [SITES[s["id"]]["guarded"] for s in SCENARIOS]
    r = subprocess.run(["node", str(HERE / bot), json.dumps(guarded), only], capture_output=True, text=True, timeout=240)
    assert r.returncode == 0, r.stdout[-3000:] + r.stderr[-3000:]


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node.js")
def test_a_bot_can_finish_every_training_level():
    r = subprocess.run(["node", str(HERE / "bot.mjs")], capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stdout[-3000:] + r.stderr[-3000:]


def test_the_levels_use_the_numbers_the_lessons_teach():
    from server.content.training import RANGE, ROUND_SPEED
    js = (HERE.parent / "web/js/platformer.js").read_text(encoding="utf-8")
    assert "METER = 10," in js and "REACH = %d, ROUND = %d;" % (RANGE * 10, ROUND_SPEED * 10) in js
