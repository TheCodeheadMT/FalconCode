import json

import pytest
from fastapi.testclient import TestClient
from server import db
from server.app import app
from server.content.campaign import BLOCKS, BUILT, TUTORIAL

@pytest.fixture
def world(tmp_path, monkeypatch):
    monkeypatch.setenv("FALCON_DB", str(tmp_path / "t.db"))
    with TestClient(app) as c:
        con = db.connect()
        con.execute("INSERT INTO sections VALUES('M1A')")
        codes = {e: db.add_user(con, e, r) for e, r in (("a@x.test", "cadet"), ("b@x.test", "cadet"), ("i@x.test", "instructor"))}
        yield c, con, codes
        con.close()

def sign_in(world, email="a@x.test", call="Viper", opt=True):
    c, _, codes = world
    c.cookies.clear()
    assert c.post("/api/login", json={"email": email, "code": codes[email].lower()}).status_code == 200
    if call:
        r = c.post("/api/profile", json={"callsign": call, "section": "M1A", "opt_in": opt})
        assert r.status_code == 200, r.text
    return c

def launch(c, item, passed=True, **k):
    return c.post("/api/attempt", json={"item": item, "kind": "launch", "passed": passed, "code": "x", **k})

def tutorial(c):
    for t in TUTORIAL:
        assert launch(c, t["id"]).status_code == 200

def test_login_rules(world):
    c, con, codes = world
    assert c.get("/api/me").status_code == 401
    for _ in range(8):
        assert c.post("/api/login", json={"email": "a@x.test", "code": "nope"}).status_code == 401
    assert c.post("/api/login", json={"email": "a@x.test", "code": codes["a@x.test"]}).status_code == 429
    assert codes["a@x.test"] not in con.execute("SELECT code_hash FROM users").fetchone()[0]
    assert c.post("/api/login", json={"email": "a@x.test", "code": codes["b@x.test"]}, headers={"origin": "https://evil.test"}).status_code == 403

def test_must_register_and_callsign_unique(world):
    c = sign_in(world, call=None)
    assert launch(c, "tut-1").status_code == 403
    assert c.post("/api/profile", json={"callsign": "Viper", "section": "ZZ"}).status_code == 422
    sign_in(world)
    sign_in(world, "b@x.test", call=None)
    assert c.post("/api/profile", json={"callsign": "vIPER", "section": "M1A"}).status_code == 409
    assert c.post("/api/profile", json={"callsign": "<b>x</b>", "section": "M1A"}).status_code == 422

def test_order_rewards_once_and_tiers(world):
    c = sign_in(world)
    assert launch(c, "air-2-1").status_code == 409
    assert launch(c, "tut-1", True).json()["gained"] == {"xp": 50, "credits": 60}
    assert launch(c, "tut-1", True).json()["gained"] == {"xp": 0, "credits": 0}
    tutorial(c)
    assert launch(c, "air-2-2").status_code == 409
    for item in BLOCKS["air", 2][:-1]:
        assert launch(c, item).status_code == 200
    r = c.post("/api/game", json={"item": "air-2-game", "stars": 1}).json()
    assert {k: v["2"] for k, v in r["state"]["tiers"].items()} == {"air": 1, "space": 2, "cyber": 2}
    r = c.post("/api/game", json={"item": "air-2-game", "stars": 3}).json()
    assert r["gained"]["credits"] == 50 and "ace" in r["achievements"]
    assert launch(c, "space-2-1").json()["gained"]["xp"] == 62

def test_failed_game_does_not_finish_it(world):
    c = sign_in(world); tutorial(c)
    for item in BLOCKS["cyber", 2][:-1]: launch(c, item)
    s = c.post("/api/game", json={"item": "cyber-2-game", "stars": 0, "misses": [{"tag": "data_types", "text": "7 / 2"}]}).json()["state"]
    assert not s["progress"]["cyber-2-game"]["passed"]

def test_shop(world):
    c = sign_in(world)
    assert c.post("/api/buy", json={"item": "air-tanks"}).status_code == 409
    tutorial(c); launch(c, "air-2-1")
    before = c.get("/api/me").json()["credits"]
    r = c.post("/api/buy", json={"item": "air-tanks"}).json()
    assert r["state"]["credits"] == before - 60 and r["achievements"] == ["outfitter"]
    assert c.post("/api/buy", json={"item": "air-tanks"}).status_code == 409
    assert c.post("/api/equip", json={"item": "air-tanks"}).json()["state"]["owned"] == {"air-tanks": False}
    look = {"helmet": "#ffffff", "stripe": "#ff0000", "skin": "#aa7755", "visor": "visor-gold", "suit": "suit-sage"}
    assert c.post("/api/avatar", json=look).status_code == 409
    c.post("/api/buy", json={"item": "visor-gold"})
    assert c.post("/api/avatar", json=look).status_code == 200

def test_avatar_body(world):
    c = sign_in(world)
    look = {"helmet": "#ffffff", "stripe": "#ff0000", "skin": "#aa7755", "visor": "visor-smoke", "suit": "suit-sage"}
    assert c.post("/api/avatar", json=look).json()["state"]["avatar"]["body"] == "male"      # looks saved before there was a choice
    assert c.post("/api/avatar", json={**look, "body": "female"}).json()["state"]["avatar"]["body"] == "female"
    assert c.get("/api/me").json()["avatar"]["body"] == "female"
    assert c.post("/api/avatar", json={**look, "body": "../x"}).status_code == 422
    for body in ("male", "female"):
        for file in (".bin", "-cloth.webp", "-parts.png", "-bumps.webp", "-face.webp", "-skin.png", "-face-bumps.webp"):
            assert c.get("/models/" + body + file).status_code == 200

def test_aircraft_models(world):
    c = sign_in(world)
    credits = c.get("/models/LICENSE.txt").text
    for craft, maker in (("fighter", "Yi Tsung Lee"), ("helicopter", "Yi Tsung Lee"), ("airlifter", "Oyan3D")):
        line = next(x for x in credits.splitlines() if x.startswith(craft + ".*"))
        assert maker in line                                                     # the license asks for this
        for file in ("-art.webp", "-paint.png"):
            assert c.get("/models/" + craft + file).status_code == 200
        data = c.get("/models/" + craft + ".bin").content
        size = int.from_bytes(data[:4], "little")
        head, body = json.loads(data[4:4 + size]), len(data) - 4 - size
        assert all(start + count * int(kind[1]) <= body for start, count, kind in head["arrays"].values())
        labels = {g[0] for g in head["groups"]}
        assert labels >= {"fighter": {"body", "gear", "stores", "glass"}, "helicopter": {"body", "rotor", "fan"}, "airlifter": {"body", "gear", "prop0", "prop3"}}[craft]

def test_mission_patch_must_be_earned(world):
    c = sign_in(world); tutorial(c)
    look = {"helmet": "#ffffff", "stripe": "#ff0000", "skin": "#aa7755", "visor": "visor-smoke", "suit": "suit-sage", "unit": "talon", "mission": "air"}
    assert c.post("/api/avatar", json=look).status_code == 409
    launch(c, "air-2-1")
    assert c.post("/api/avatar", json=look).json()["state"]["avatar"]["mission"] == "air"
    assert c.post("/api/avatar", json={**look, "unit": "nope"}).status_code == 422

def test_leaderboard_respects_opt_in(world):
    c = sign_in(world, opt=False); tutorial(c)
    sign_in(world, "b@x.test", "Rook")
    board = c.get("/api/leaderboard").json()
    assert [p["callsign"] for p in board["all"]] == ["Rook"]
    assert "@" not in str(board)

def test_analytics_and_access(world):
    c = sign_in(world); tutorial(c)
    assert c.get("/api/instructor/overview").status_code == 403
    assert c.post("/api/instructor/roster", json={"emails": "z@x.test"}).status_code == 403
    for _ in range(4):
        launch(c, "air-2-1", False, tag="type_conversion", error="TypeError: x")
    launch(c, "air-2-1", False, tag="made-up")
    sign_in(world, "i@x.test", call=None)
    o = c.get("/api/instructor/overview?section=M1A&mission=air").json()
    assert o["focus"][0]["tag"] == "type_conversion" and o["focus"][0]["count"] == 4 and len(o["focus"]) == 1
    assert o["stuck"][0]["callsign"] == "Viper" and o["stuck"][0]["fails"] == 5
    assert "type_conversion" in c.get("/api/instructor/export.csv").text

def test_roster_and_reset(world):
    c = sign_in(world, "i@x.test", call=None)
    r = c.post("/api/instructor/roster", json={"emails": "new@x.test, a@x.test\nbad"}).json()
    assert [a["email"] for a in r["added"]] == ["new@x.test"] and r["existing"] == ["a@x.test"] and r["invalid"] == ["bad"]
    new = c.post("/api/instructor/reset-code", json={"email": "new@x.test"}).json()["code"]
    c.cookies.clear()
    assert c.post("/api/login", json={"email": "new@x.test", "code": r["added"][0]["code"]}).status_code == 401
    assert c.post("/api/login", json={"email": "new@x.test", "code": new}).status_code == 200

def test_solutions_are_not_sent(world):
    assert "solution" not in sign_in(world).get("/api/content").text

def test_demo_seed(world):
    from server import demo
    _, con, _ = world
    con.execute("DELETE FROM users"); con.execute("DELETE FROM sections")
    demo.seed(con)
    assert con.execute("SELECT count(*) FROM users").fetchone()[0] > 50

def test_browser_can_load_python_files(world):
    c = world[0]
    assert c.get("/vendor/pyodide/pyodide.mjs").headers["content-type"].startswith("text/javascript")
    assert c.get("/vendor/pyodide/pyodide.asm.wasm").headers["content-type"] == "application/wasm"

def test_every_craft_can_be_chosen_and_others_are_refused(world):
    from server.content.crafts import CRAFTS
    c = sign_in(world)
    look = {"helmet": "#ffffff", "stripe": "#ff0000", "skin": "#aa7755", "visor": "visor-smoke", "suit": "suit-sage"}
    assert c.get("/api/content").json()["crafts"] == CRAFTS
    for group in CRAFTS.values():
        for o in group["options"]:
            assert c.post("/api/avatar", json={**look, group["part"]: o["id"]}).json()["state"]["avatar"][group["part"]] == o["id"]
        assert c.post("/api/avatar", json={**look, group["part"]: "nope"}).status_code == 422

def finish(c, key, n):
    *steps, last = BLOCKS[key, n]
    for item in steps:
        assert launch(c, item).status_code == 200, item
    return c.post("/api/game", json={"item": last, "stars": 3}).json()

def test_next_lesson_opens_in_every_mission(world):
    c = sign_in(world); tutorial(c)
    assert launch(c, "space-3-1").status_code == 409
    s = finish(c, "air", 2)["state"]
    assert s["open"] == [2, 3] and s["tiers"]["space"] == {"2": 2} | {str(n): 1 for n in BUILT if n > 2}
    assert launch(c, "space-3-2").status_code == 409
    assert launch(c, "space-3-1").json()["gained"]["xp"] == 50
    assert launch(c, "air-4-1").status_code == 409

def test_a_whole_mission_can_be_finished(world):
    c = sign_in(world); tutorial(c)
    got = [a for n in BUILT for a in finish(c, "cyber", n)["achievements"]]
    assert {"decider", "toolsmith", "loop-master", "indexer", "archivist", "range-officer", "codebreaker", "data-analyst", "campaign"} <= set(got) and "triad" not in got

def test_overview_filters_by_lesson(world):
    c = sign_in(world); tutorial(c); finish(c, "air", 2)
    launch(c, "air-3-1", False, tag="boundary")
    sign_in(world, "i@x.test", call=None)
    o = c.get("/api/instructor/overview?lesson=3").json()
    assert [f["tag"] for f in o["focus"]] == ["boundary"] and {t["lesson"] for t in o["table"]} == {3}
    assert c.get("/api/instructor/overview?lesson=2").json()["focus"] == []

def test_lessons_run_from_1_to_10(world):
    from server.content.campaign import FIRST
    assert [FIRST["n"], *BUILT] == list(range(1, 11))
    c = sign_in(world); launch(c, TUTORIAL[0]["id"], False, tag="quotes")
    sign_in(world, "i@x.test", call=None)
    o = c.get("/api/instructor/overview?lesson=1").json()
    assert [n["n"] for n in o["lessons"]] == list(range(1, 11))
    assert {t["mission"] for t in o["table"]} == {"tutorial"} and [f["tag"] for f in o["focus"]] == ["quotes"]


def test_progress_from_the_old_lesson_numbers_is_kept(world):
    from server import db
    c, con, _ = world
    sign_in(world); tutorial(c); finish(c, "air", 2); launch(c, "air-3-1", False, tag="boundary")
    before = c.get("/api/me").json()
    kinds = lambda: [tuple(r) for r in con.execute("SELECT item, kind, passed, tag FROM events ORDER BY id")]
    events = kinds()
    for table in ("progress", "events"):
        for new, old in ((2, 11), (3, 12)):
            con.execute("UPDATE %s SET item='air-%d-' || substr(item, 7) WHERE item LIKE 'air-%d-%%'" % (table, old, new))
    assert "air-11-1" in c.get("/api/me").json()["progress"]
    for _ in range(2):                                      # it runs at every start
        db.init()
        assert c.get("/api/me").json() == before and kinds() == events


def test_aircraft_colors_are_saved_and_checked(world):
    c = sign_in(world)
    base = dict(helmet="#e7ebef", stripe="#ff8a3d", skin="#b98262", visor="visor-smoke", suit="suit-sage")
    mine = dict(primary="#112233", secondary="#ABCDEF", accent="#ff0000")
    got = c.post("/api/avatar", json={**base, **mine}).json()["state"]["avatar"]
    assert {k: got[k] for k in mine} == mine
    assert c.get("/api/me").json()["avatar"]["accent"] == "#ff0000"
    assert c.post("/api/avatar", json=base).json()["state"]["avatar"]["primary"] == ""      # back to factory colors
    for bad in ("red", "#12345", "url(x)", "#1122334"):
        assert c.post("/api/avatar", json={**base, "primary": bad}).status_code == 422

def test_training_opens_with_its_lesson_and_rewards_graduates(world):
    from server.content.campaign import MISSIONS, TRAINING
    c = sign_in(world); tutorial(c)
    play = lambda item, stars=3: c.post("/api/game", json={"item": item, "stars": stars})
    look = {"helmet": "#e7ebef", "stripe": "#ffc72c", "skin": "#b98262", "visor": "visor-smoke", "suit": "suit-field"}
    for n in (2, 3, 4, 5):
        assert all(launch(c, t["challenge"]["id"]).status_code == 409 for t in TRAINING if t["lesson"] >= n)
        for item in BLOCKS["space", n][:-1]: launch(c, item)
        play(BLOCKS["space", n][-1])
        for t in TRAINING:
            if t["lesson"] == n:
                assert play(t["game"]["id"]).status_code == 409           # the code comes first
                assert launch(c, t["challenge"]["id"]).json()["gained"]["xp"] == 50
                assert c.post("/api/avatar", json=look).status_code == 409
                r = play(t["game"]["id"]).json()
                assert r["gained"] == {"xp": 75, "credits": 75}
    assert {"deployment-ready", "expert"} <= set(r["achievements"])
    assert c.post("/api/buy", json={"item": "suit-field"}).status_code == 409
    assert c.post("/api/avatar", json=look).json()["state"]["avatar"]["suit"] == "suit-field"
    assert "suit-field" not in r["state"]["owned"]
    hard = lambda item, stars: c.post("/api/game", json={"item": item, "stars": stars, "hard": True}).json()
    levels = [t["game"]["id"] for t in TRAINING]
    assert hard(levels[0], 0)["state"]["hard"] == [] and hard("space-2-game", 3)["state"]["hard"] == []
    assert hard(levels[0], 1)["achievements"] == ["untouchable"]
    assert hard(levels[1], 2)["achievements"] == []
    r = hard(levels[2], 3)
    assert r["achievements"] == ["zero-defects"] and r["state"]["hard"] == levels and r["gained"]["xp"] == 0


def test_planning_opens_after_lesson_17_and_keeps_the_last_plan(world):
    from server.content.campaign import PLANNING, PLANS
    c = sign_in(world); tutorial(c)
    go = lambda s="plan-gray", order=("cyber", "space", "air"), stars=2, risks=(1, 2, 3), response=1: c.post(
        "/api/plan", json={"scenario": s, "order": list(order), "response": response, "risks": list(risks), "stars": stars})
    codes = [x["id"] for x in PLANNING["challenges"]]
    for n in [n for n in BUILT if n <= 6]:
        assert launch(c, codes[0]).status_code == 409 and go().status_code == 409
        for item in BLOCKS["cyber", n][:-1]: launch(c, item)
        c.post("/api/game", json={"item": BLOCKS["cyber", n][-1], "stars": 1})
    # No training is needed, but both programs are.
    assert launch(c, codes[1]).status_code == 409
    assert launch(c, codes[0]).status_code == 200 and go().status_code == 409
    assert launch(c, codes[1]).json()["state"]["plan"] is None
    r = go().json()
    assert r["gained"] == {"xp": 50, "credits": 50} and r["achievements"] == ["planner"]
    assert r["state"]["plan"] == {"scenario": "plan-gray", "order": ["cyber", "space", "air"], "response": 1, "risks": [1, 2, 3], "results": []}
    assert go(stars=3).json()["achievements"] == ["strategist"]
    for bad in (dict(order=("air", "air", "space")), dict(order=("air", "space")), dict(risks=(1, 2, 9)), dict(stars=0), dict(stars=4), dict(response=2)):
        assert go(**bad).status_code == 422, bad
    assert go(s="train-1-game").status_code == 404
    assert c.post("/api/game", json={"item": "plan-gray", "stars": 3}).status_code == 404
    for s in PLANS: r = go(s=s).json()
    assert "war-council" in r["achievements"] and r["state"]["plan"]["scenario"] == list(PLANS)[-1]


def test_a_phase_follows_the_plan_and_keeps_the_best_result(world):
    from server.content.campaign import PLANNING
    c = sign_in(world); tutorial(c)
    code = "phase-1-code"
    play = lambda d, stars=2, hard=False: c.post("/api/game", json={"item": "phase-1-" + d, "stars": stars, "hard": hard})
    go = lambda *order: c.post("/api/plan", json={"scenario": "plan-gray", "order": order, "response": 0, "risks": [1, 2, 3], "stars": 1}).json()
    for n in [n for n in BUILT if n <= 7]:
        assert launch(c, code).status_code == 409
        for item in BLOCKS["air", n][:-1]: launch(c, item)
        c.post("/api/game", json={"item": BLOCKS["air", n][-1], "stars": 1})
    assert launch(c, code).status_code == 409                             # the planning programs come first
    for x in PLANNING["challenges"]: launch(c, x["id"])
    assert play("air").status_code == 409
    assert launch(c, code).status_code == 200 and play("air").status_code == 409          # no plan yet
    go("air", "space", "cyber")
    assert play("space").status_code == 409
    r = play("air", 0).json()
    assert r["state"]["plan"]["results"] == [0] and r["gained"]["xp"] == 0 and not r["achievements"]     # a failed phase still counts
    r = play("air", 3, True).json()
    assert r["state"]["plan"]["results"] == [3] and r["achievements"] == ["theater-set"] and r["state"]["hard"] == ["phase-1-air"]
    assert play("air", 1).json()["state"]["plan"]["results"] == [3]
    assert go("space", "air", "cyber")["state"]["plan"]["results"] == []                    # a new plan starts over
    play("space"); go("cyber", "air", "space")
    assert play("cyber").json()["achievements"] == ["joint-theater"]


def test_phase_2_follows_phase_1(world):
    from server.content.campaign import PLANNING
    c = sign_in(world); tutorial(c)
    play = lambda n, d, stars=2: c.post("/api/game", json={"item": "phase-%d-%s" % (n, d), "stars": stars})
    for n in [n for n in BUILT if n <= 8]:
        for item in BLOCKS["air", n][:-1]: launch(c, item)
        c.post("/api/game", json={"item": BLOCKS["air", n][-1], "stars": 1})
        if n == 7: assert launch(c, "phase-2-code").status_code == 409
    for x in PLANNING["challenges"]: launch(c, x["id"])
    launch(c, "phase-1-code")
    c.post("/api/plan", json={"scenario": "plan-gray", "order": ["air", "space", "cyber"], "response": 0, "risks": [1, 2, 3], "stars": 1})
    assert play(1, "air", 0).status_code == 200 and play(2, "space").status_code == 409     # the program comes first
    assert launch(c, "phase-2-code").status_code == 200 and play(2, "air").status_code == 409
    r = play(2, "space").json()                                                             # a failed phase 1 does not block phase 2
    assert r["state"]["plan"]["results"] == [0, 2] and r["achievements"] == ["first-move"]
    assert play(1, "air", 3).json()["state"]["plan"]["results"] == [3, 2]


def test_phase_3_and_switching_plans(world):
    from server.content.campaign import PLANNING
    c = sign_in(world); tutorial(c)
    play = lambda n, d, stars=2: c.post("/api/game", json={"item": "phase-%d-%s" % (n, d), "stars": stars})
    approve = lambda s, *order: c.post("/api/plan", json={"scenario": s, "order": order, "response": 0, "risks": [1, 2, 3], "stars": 1}).json()["state"]
    switch = lambda s: c.post("/api/plan/switch", json={"item": s})
    for n in [n for n in BUILT if n <= 9]:
        if n == 9:
            for x in [*PLANNING["challenges"], {"id": "phase-1-code"}, {"id": "phase-2-code"}]: launch(c, x["id"])
            assert launch(c, "phase-3-code").status_code == 409
        for item in BLOCKS["air", n][:-1]: launch(c, item)
        c.post("/api/game", json={"item": BLOCKS["air", n][-1], "stars": 1})
    assert switch("plan-gray").status_code == 409                                          # nothing is planned yet
    assert approve("plan-gray", "air", "space", "cyber")["other_plans"] == [] and launch(c, "phase-3-code").status_code == 200
    play(1, "air"); play(2, "space", 0)
    r = play(3, "cyber").json()
    assert r["state"]["plan"]["results"] == [2, 0, 2] and r["achievements"] == ["decisive"]
    s = approve("plan-crisis", "cyber", "air", "space")                                     # a second scenario sets the first aside
    assert s["plan"]["results"] == [] and [p["scenario"] for p in s["other_plans"]] == ["plan-gray"]
    play(1, "cyber", 3)
    s = switch("plan-gray").json()["state"]
    assert s["plan"]["results"] == [2, 0, 2] and s["other_plans"][0]["results"] == [3]      # results stay with their own plan
    assert play(1, "cyber").status_code == 409 and switch("plan-gray").status_code == 409   # already active
    s = approve("plan-gray", "space", "air", "cyber")                                       # a new plan for the same scenario starts over
    assert s["plan"]["results"] == [] and [p["scenario"] for p in s["other_plans"]] == ["plan-crisis"]
    assert c.get("/api/me").json()["other_plans"] == s["other_plans"]


def test_phase_4_follows_the_scenario(world):
    from server.content.campaign import PLANNING, PHASES
    c = sign_in(world); tutorial(c)
    play = lambda n, d, stars=2: c.post("/api/game", json={"item": "phase-%d-%s" % (n, d), "stars": stars})
    for n in BUILT:
        for item in BLOCKS["air", n][:-1]: launch(c, item)
        c.post("/api/game", json={"item": BLOCKS["air", n][-1], "stars": 1})
    for x in PLANNING["challenges"] + [p["challenge"] for p in PHASES]: assert launch(c, x["id"]).status_code == 200
    c.post("/api/plan", json={"scenario": "plan-gray", "order": ["air", "space", "cyber"], "response": 0, "risks": [1, 2, 3], "stars": 1})
    play(1, "air"); play(2, "space")
    assert play(4, "cyber").status_code == 409                                              # phase 3 comes first
    play(3, "cyber", 0)
    assert play(4, "air").status_code == 409 == play(4, "space").status_code                # the scenario needs cyber last
    r = play(4, "cyber", 3).json()
    assert r["state"]["plan"]["results"] == [2, 2, 0, 3] and r["achievements"] == ["handover"]
    assert set(play(3, "cyber").json()["achievements"]) == {"decisive", "operation-complete", "clear-signal"}


def test_finishing_a_scenario_earns_its_skins_for_good(world):
    from server.content.campaign import PLANNING, PHASES
    from server.content.rewards import ACHIEVEMENTS, SKINS
    assert {k["scenario"] for k in SKINS} == {s["id"] for s in PLANNING["scenarios"]} and all(k["achievement"] in ACHIEVEMENTS for k in SKINS)
    c = sign_in(world); tutorial(c)
    look = {"helmet": "#ffffff", "stripe": "#ff0000", "skin": "#aa7755", "visor": "visor-smoke", "suit": "suit-sage"}
    wear = lambda **x: c.post("/api/avatar", json={**look, **x})
    for n in BUILT:
        for item in BLOCKS["air", n][:-1]: launch(c, item)
        c.post("/api/game", json={"item": BLOCKS["air", n][-1], "stars": 1})
    for x in PLANNING["challenges"] + [p["challenge"] for p in PHASES]: launch(c, x["id"])
    plan = {"scenario": "plan-gray", "order": ["air", "space", "cyber"], "response": 0, "risks": [1, 2, 3], "stars": 1}
    c.post("/api/plan", json=plan)
    for n, d in enumerate(["air", "space", "cyber", "cyber"], 1):
        assert wear(livery="signal").status_code == wear(base="signal").status_code == wear(suit="suit-signal").status_code == 409
        r = c.post("/api/game", json={"item": "phase-%d-%s" % (n, d), "stars": 1}).json()
    assert "clear-signal" in r["achievements"] and r["state"]["skins"] == ["signal"]
    assert c.post("/api/plan", json=plan).json()["state"]["skins"] == ["signal"]              # a new plan does not take them away
    assert wear(livery="signal", base="signal", suit="suit-signal").json()["state"]["avatar"]["base"] == "signal"
    assert wear(livery="relief").status_code == wear(suit="suit-relief").status_code == wear(base="nope").status_code == 409
    c = sign_in(world, "i@x.test", "Teach")
    assert c.get("/api/me").json()["owned"] == {}         # instructors start with no upgrades
    assert wear(livery="relief", base="harbor", suit="suit-signal").status_code == 200


def test_callsigns_must_be_fit_for_class(world):
    import codecs
    from server import db
    from server.callsigns import allowed
    rude = [codecs.decode(w, "rot13") for w in ("fuvg", "nff", "ovgpu")]
    for w in rude:
        assert not any(map(allowed, (w, w.upper(), " ".join(w), "Big-" + w, w.title() + "77", w[0] + "_" + w[1:], w + w[-1] * 3, w.replace("i", "1").replace("s", "5"))))
    assert not any(map(allowed, ("Viper 69", "Hawk420", "X1488")))
    fine = ("Maverick", "Cockpit", "Peacock", "Assassin", "Night Watch", "Hellcat", "Grasshopper", "Bass", "Titan", "Dickson", "Raccoon", "Thorny", "Viper 1", "Rook-77", "Ship It", "Class 28")
    assert [n for n in fine if not allowed(n)] == []
    c = sign_in(world)
    form = {"section": c.get("/api/me").json()["section"], "opt_in": True}
    r = c.post("/api/profile", json={"callsign": rude[0].title(), **form})
    assert r.status_code == 409 and "isn't allowed" in r.json()["detail"] and rude[0] not in r.text.lower()
    assert c.post("/api/profile", json={"callsign": "Falcon 9", **form}).status_code == 200


def test_instructor_mode_opens_everything(world):
    from server.content import rewards as R
    from server.content.campaign import CHALLENGES, ITEMS
    c = sign_in(world, "i@x.test", "Teach"); me = c.get("/api/me").json()
    assert set(me["progress"]) == set(ITEMS) and all(p["passed"] and p["skipped"] for p in me["progress"].values()) and me["open"] == list(BUILT)
    assert me["progress"]["phase-2-code"]["code"] == CHALLENGES["phase-2-code"][2]["solution"]
    assert '"solution"' in c.get("/api/content").text
    r = c.post("/api/game", json={"item": "phase-2-space", "stars": 2})                     # no plan, and no program written
    assert r.status_code == 200 and r.json()["state"]["plan"] is None
    p = r.json()["state"]["progress"]
    assert p["phase-2-space"]["stars"] == 2 and "skipped" not in p["phase-2-space"] and p["phase-1-air"]["skipped"]
    assert launch(c, "cyber-10-1").status_code == 200
    assert all(c.post("/api/buy", json={"item": i["id"]}).status_code == 200 for i in R.SHOP if i["price"])
    assert c.get("/api/leaderboard").json()["all"] == [] and c.get("/api/instructor/overview").json()["cadets"] == 0
    c = sign_in(world)                                                                       # a cadet still has to earn it
    assert launch(c, "cyber-10-1").status_code == 409 and c.get("/api/me").json()["open"] == [min(BUILT)]
    assert c.post("/api/game", json={"item": "phase-2-space", "stars": 2}).status_code == 409
