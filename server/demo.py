"""Run a local demo with made-up cadets: python -m server.demo

The demo uses its own database (data/demo.db) and only accepts connections from
this computer. Its fixed access codes never touch the real database.
"""
import os
import random
import time

os.environ["FALCON_DEMO"] = "1"
from . import db  # noqa: E402

os.environ["FALCON_DB"] = str(db.ROOT / "data" / ("demo%s.db" % os.environ.get("FALCON_DEMO_NAME", "")))

# Test accounts that exist only in the demo database.
ACCOUNTS = {
    "new.cadet@example.test": ("cadet", "DEMO-CADET"),
    "ace.cadet@example.test": ("cadet", "DEMO-ACE"),
    "instructor@example.test": ("instructor", "DEMO-TEACH"),
}
SECTIONS = ["M1A", "M3C", "T2B", "T5A"]
CALLSIGNS = ("Maverick Rook Comet Havoc Jinx Atlas Nova Bolt Cobra Echo Frost Ghost Hawk Indigo Joker Karma Lynx Mako Nomad Orbit "
             "Pixel Quake Raven Saber Talon Umbra Vapor Wraith Zephyr Blaze Cipher Drift Ember Flint Glitch Halo Icarus Jester "
             "Kite Lucky Mirage Nitro Onyx Patch Rogue Static Turbo Vector Whisper Yankee Zulu Badger Cricket Dash").split()
MISTAKES = {
    "11.3": ["type_conversion"] * 6 + ["int_of_decimal", "brackets", "undefined_name"],
    "11.4": ["precedence"] * 4 + ["floor_vs_true_division"] * 3 + ["modulo", "type_conversion", "undefined_name", "quotes"],
    "11.5": ["missing_import"] * 5 + ["wrong_function"] * 2 + ["missing_function", "precedence", "brackets"],
}
EXAMPLES = {
    "type_conversion": ('pods = input("Pods: ")\npounds = input("Pounds: ")\nprint(pods * pounds)', "TypeError: can't multiply sequence by non-int of type 'str'"),
    "int_of_decimal": ('speed = int(input("Speed: "))\nprint(speed)', "ValueError: invalid literal for int() with base 10: '300.5'"),
    "precedence": ("average = a + b + c / 3\nprint(average)", None),
    "floor_vs_true_division": ("hours = total / 60\nprint(hours)", None),
    "modulo": ("new_position = position + key\nprint(new_position)", None),
    "missing_import": ("distance = math.sqrt(east ** 2 + north ** 2)", "NameError: name 'math' is not defined"),
    "wrong_function": ("import math\ndistance = math.squareroot(2500)", "AttributeError: module 'math' has no attribute 'squareroot'"),
    "missing_function": ("import math\ndistance = east ** 2 + north ** 2", None),
    "undefined_name": ("totl = pods * pounds\nprint(total)", "NameError: name 'total' is not defined"),
    "brackets": ('pods = int(input("Pods: ")', "SyntaxError: '(' was never closed"),
    "quotes": ('print("Total:, total)', "SyntaxError: unterminated string literal"),
}


def seed(con):
    from .app import MISSION_ITEMS, award
    from .content import rewards as R
    from .content.lesson11 import MISSIONS, TUTORIAL
    rng, now = random.Random(110), time.time()
    con.execute("BEGIN")
    con.executemany("INSERT INTO sections VALUES(?)", [(s,) for s in SECTIONS])
    for email, (role, code) in ACCOUNTS.items():
        con.execute("INSERT INTO users(email,code_hash,role) VALUES(?,?,?)", (email, db.hash_code(code), role))
    unusable = db.hash_code(db.new_code())
    people = [(None, c, SECTIONS[i % 4], rng.uniform(0.25, 0.95)) for i, c in enumerate(CALLSIGNS)]
    people.append(("ace.cadet@example.test", "Vesper", "M1A", 0.97))
    for email, call, section, skill in people:
        if email:
            uid = con.execute("SELECT id FROM users WHERE email=?", (email,)).fetchone()[0]
            con.execute("UPDATE users SET callsign=?,section=?,opt_in=1,registered_at=? WHERE id=?", (call, section, now - 9e5, uid))
        else:
            uid = con.execute("INSERT INTO users(email,code_hash,callsign,section,opt_in,registered_at,last_seen) VALUES(?,?,?,?,?,?,?)",
                              (call.lower() + "@example.test", unusable, call, section, rng.random() < 0.75, now - 9e5, now - rng.random() * 3e5)).lastrowid
        t, xp, credits = now - rng.uniform(3, 12) * 86400, 0, 0
        order = rng.sample(list(MISSIONS), 3)
        reach = 3 if email else rng.choices([1, 2, 3], [5, 3, 2])[0]
        plan = [("tutorial", 1, c["id"], c["objective"]) for c in TUTORIAL]
        for tier, key in enumerate(order[:reach], 1):
            plan += [(key, tier, c["id"], c["objective"]) for c in MISSIONS[key]["challenges"]] + [(key, tier, MISSION_ITEMS[key][-1], None)]
        for key, tier, item, objective in plan:
            t += rng.uniform(60, 900)
            if objective is None:
                stars = 3 if email else 1 + sum(rng.random() < skill for _ in range(2))
                con.execute("INSERT INTO progress(user_id,item,passed_at,launches,stars,tier) VALUES(?,?,?,1,?,?)", (uid, item, t, stars, tier))
                con.execute("INSERT INTO events(user_id,ts,item,kind,passed) VALUES(?,?,?,'game',1)", (uid, t, item))
                xp, credits = xp + round(25 * stars * R.TIER_XP[tier]), credits + 25 * stars
                continue
            fails = 0
            while rng.random() > skill * (1 if key != "tutorial" else 1.3) and fails < 8:
                fails += 1
            quit_here = fails >= 5 and not email
            errors = 0
            for _ in range(fails):
                tag = rng.choice(MISTAKES.get(objective, ["quotes", "brackets", "undefined_name"]))
                code, err = EXAMPLES[tag]
                errors += bool(err)
                t += rng.uniform(20, 200)
                con.execute("INSERT INTO events(user_id,ts,item,kind,tag,error,line,code) VALUES(?,?,?,'launch',?,?,1,?)", (uid, t, item, tag, err, code))
            hints = min(2, fails // 2)
            con.execute("INSERT INTO progress(user_id,item,passed_at,launches,fails,errors,hints,tier) VALUES(?,?,?,?,?,?,?,?)",
                        (uid, item, None if quit_here else t, fails + (not quit_here), fails, errors, hints, tier))
            if quit_here:
                break
            con.execute("INSERT INTO events(user_id,ts,item,kind,passed) VALUES(?,?,?,'launch',1)", (uid, t, item))
            award(con, uid, item)
            xp, credits = xp + round(50 * R.TIER_XP[tier]), credits + 40 + 10 * (fails == 0) + 10 * (hints == 0)
        con.execute("UPDATE users SET xp=?, credits=? WHERE id=?", (xp, credits, uid))
        if email:
            con.executemany("INSERT INTO owned(user_id,item) VALUES(?,?)", [(uid, i["id"]) for i in R.SHOP if i["group"] != "avatar" and i["id"] != "cyber-swarm"])
        award(con, uid)
    con.execute("COMMIT")


def main():
    import uvicorn
    from .app import app
    db.init()
    con = db.connect()
    if not con.execute("SELECT 1 FROM users").fetchone():
        seed(con)
    con.close()
    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("PORT", 8110)), log_level="warning")


if __name__ == "__main__":
    main()
