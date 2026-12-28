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
    "12.1": ["boundary"] * 6 + ["logic_shortcut"] * 3 + ["assign_vs_equal"] * 2 + ["logical_operator", "missing_colon"],
    "12.2": ["separate_ifs"] * 4 + ["branch_order"] * 2 + ["boundary", "missing_colon", "missing_block"],
    "12.3": ["branch_order"] * 4 + ["boundary"] * 2 + ["logical_operator", "missing_block"],
    "13.1": ["not_called"] * 4 + ["missing_block", "missing_colon", "arguments"],
    "13.2": ["arguments"] * 4 + ["not_called", "missing_return"],
    "13.3": ["local_scope"] * 5 + ["missing_return", "arguments"],
    "13.4": ["print_vs_return"] * 6 + ["missing_return"] * 3 + ["missing_colon"],
    "14.1": ["infinite_loop"] * 5 + ["off_by_one"] * 5 + ["missing_colon"],
    "14.2": ["sentinel_counted"] * 5 + ["loop_condition"] * 2 + ["infinite_loop", "off_by_one"],
    "14.3": ["accumulator_reset"] * 5 + ["loop_filter"] * 3 + ["sentinel_counted", "infinite_loop"],
    "17.1": ["not_a_list"] * 4 + ["brackets", "undefined_name"],
    "17.2": ["index_base"] * 6 + ["index_range"] * 3 + ["type_conversion"],
    "17.3": ["append_result"] * 4 + ["list_method"] * 4 + ["list_length"] * 3,
    "17.4": ["row_col"] * 5 + ["table_index"] * 2 + ["index_range"],
    "18.1": ["read_vs_readlines"] * 2 + ["file_name"] * 2 + ["quotes"],
    "18.2": ["read_vs_readlines"] * 5 + ["file_closed"] * 2 + ["not_closed"] * 2,
    "18.3": ["file_mode"] * 6 + ["newline"] * 3 + ["write_str"] * 3,
    "18.4": ["split_field"] * 5 + ["type_conversion"] * 2,
    "19.1": ["off_by_one"] * 5 + ["range_step"] * 3 + ["range_args"] * 2,
    "19.2": ["item_vs_index"] * 4 + ["loop_item"] * 3 + ["loop_filter"],
    "19.3": ["accumulator_reset"] * 4 + ["bad_start"] * 3 + ["loop_filter"],
    "19.4": ["nested_break"] * 5 + ["nested_ranges"] * 3 + ["nested_count"] * 2,
    "20.1": ["open_in_loop"] * 3 + ["file_mode"] * 3 + ["newline"] * 2 + ["line_break"] * 3,
    "20.2": ["type_conversion"] * 4 + ["header_row"] * 3 + ["split_field"] * 3 + ["related_field"],
    "21.1": ["build_rows"] * 5 + ["header_row"] * 3 + ["accumulator_reset"] * 2,
    "21.2": ["search_else"] * 4 + ["row_col"] * 2 + ["collect"] * 2,
    "21.3": ["early_return"] * 6 + ["uses_global"] * 2 + ["print_vs_return"] * 2,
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
    "boundary": ('if wind < 25:\n    print("LAUNCH")\nelse:\n    print("HOLD")', None),
    "logical_operator": ("if altitude >= 5000 or speed < 600:\n    print(\"CLEARED\")", None),
    "logic_shortcut": ('if role == "admin" or "owner":\n    print("GRANTED")', None),
    "assign_vs_equal": ('if cloudy = "yes":\n    print("RADIO")', "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?"),
    "branch_order": ('if score >= 50:\n    print("WARNING")\nelif score >= 80:\n    print("CRITICAL")', None),
    "separate_ifs": ('if altitude < 10000:\n    print("LOW")\nif altitude < 25000:\n    print("MEDIUM")', None),
    "missing_colon": ("if failed >= 5\n    print(\"LOCKED\")", "SyntaxError: expected ':'"),
    "missing_block": ('def beacon():\nprint("Lantern online")', "IndentationError: expected an indented block after function definition on line 1"),
    "not_called": ('def preflight():\n    print("Flaps set")\n    print("Canopy locked")', None),
    "arguments": ("def total_fuel(burn):\n    return burn * hours\n\nprint(total_fuel(3000, 2))", "TypeError: total_fuel() takes 1 positional argument but 2 were given"),
    "local_scope": ("links = 0\n\ndef add_links(new):\n    links = links + new\n\nadd_links(4)", "UnboundLocalError: local variable 'links' referenced before assignment"),
    "missing_return": ("def to_kelvin(celsius):\n    kelvin = celsius + 273.15\n\nprint(to_kelvin(-40))", None),
    "print_vs_return": ("def fuel_weight(gallons):\n    print(gallons * 6.7)\n\nweight = fuel_weight(300)", None),
    "infinite_loop": ("while count >= 1:\n    print(count)", "LoopLimit: Your program ran 200000 lines and still wasn't done. Check for a loop that never stops."),
    "off_by_one": ("port = first\nwhile port < last:\n    print(port)\n    port += 1", None),
    "loop_condition": ("while altitude != target:\n    altitude += 25", None),
    "sentinel_counted": ('while minutes != -1:\n    minutes = int(input("Minutes: "))\n    total += minutes', None),
    "accumulator_reset": ('while count < pods:\n    total = 0\n    total += int(input("Pounds: "))\n    count += 1', None),
    "loop_filter": ("while altitude != 0:\n    highest = altitude\n    altitude = int(input())", None),
    "index_base": ("pods = [4200, 3900, 5100, 4700]\nprint(pods[number])", None),
    "index_range": ("print(alerts[len(alerts)])", "IndexError: list index out of range"),
    "list_method": ("average = charge.sum() / charge.len()", "AttributeError: 'list' object has no attribute 'sum'"),
    "append_result": ('load = load.append(item)\nload.remove("flares")', "AttributeError: 'NoneType' object has no attribute 'remove'"),
    "list_length": ('print("Average:", sum(fuel) / 4)', None),
    "not_a_list": ("requests = r1 + r2 + r3 + r4\nprint(sum(requests))", "TypeError: 'int' object is not iterable"),
    "row_col": ('print("Fuel:", fleet[0][row])', None),
    "table_index": ("print(sky[row, col])", "TypeError: list indices must be integers or slices, not tuple"),
    "read_vs_readlines": ('lines = log.read()\nprint("Sorties:", len(lines))', None),
    "file_closed": ("alert.close()\ntext = alert.read()", "ValueError: I/O operation on closed file."),
    "not_closed": ('book = open("logbook.txt", "a")\nbook.write(entry + "\\n")', None),
    "file_name": ('log = open("sortie.txt", "r")', "FileNotFoundError: [Errno 2] No such file or directory: 'sortie.txt'"),
    "file_mode": ('book = open("logbook.txt", "w")\nbook.write(entry + "\\n")', None),
    "newline": ("settings.write(mode)\nsettings.write(target)", None),
    "write_str": ("slip.write(gallons)", "TypeError: write() argument must be str, not int"),
    "split_field": ("parts = line.split()\nprint(parts[2])", "IndexError: list index out of range"),
    "range_args": ("for port in range(last):\n    print(port)", None),
    "range_step": ("for altitude in range(start, 400, 20):\n    print(altitude)", None),
    "loop_item": ('for name in names:\n    print("CALLING", names)', None),
    "item_vs_index": ("for port in ports:\n    print(ports[port])", "IndexError: list index out of range"),
    "bad_start": ("lowest = 0\nfor temp in temps:\n    if temp < lowest:\n        lowest = temp", None),
    "nested_break": ('for row in range(rows):\n    for col in range(cols):\n        print("P", end=" ")', None),
    "nested_ranges": ("for row in range(cols):\n    for col in range(rows):", None),
    "nested_count": ("for a in range(first):\n    tries += 1\n    for b in range(second):", None),
    "line_break": ("for line in lines:\n    if line == callsign:\n        flights += 1", None),
    "header_row": ("for line in lines:\n    total += int(line.split(\",\")[1])", "ValueError: invalid literal for int() with base 10: 'signal\\n'"),
    "open_in_loop": ('for line in lines:\n    out = open("high.txt", "w")', None),
    "related_field": ("    if requests > most:\n        most = requests\n    busiest = parts[0]", None),
    "build_rows": ("passes.append(parts[0])\npasses.append(int(parts[2]))", None),
    "collect": ("if int(parts[1]) >= minimum:\n    strong = [parts[0]]", None),
    "search_else": ('    if parts[0] == name:\n        print(parts[1])\n    else:\n        print("NOT FOUND")', None),
    "early_return": ("for value in values:\n    total += value\n    return total / len(values)", None),
    "uses_global": ("def count_above(values, limit):\n    for value in temps:", None),
    "undefined_name": ("totl = pods * pounds\nprint(total)", "NameError: name 'total' is not defined"),
    "brackets": ('pods = int(input("Pods: ")', "SyntaxError: '(' was never closed"),
    "quotes": ('print("Total:, total)', "SyntaxError: unterminated string literal"),
}


def seed(con):
    from .app import award
    from .content import rewards as R
    from .content.campaign import BLOCKS, BUILT, CHALLENGES, MISSIONS, TUTORIAL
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
        t, xp, credits = now - rng.uniform(3, 9) * 86400, 0, 0
        plan = [("tutorial", 1, c["id"], c["objective"]) for c in TUTORIAL]
        last = max(BUILT) if email else rng.choices(list(BUILT), [2, 3, 3, 4, 4, 4, 3, 3, 3])[0]
        for n in [n for n in BUILT if n <= last]:
            reach = 3 if email else rng.choices([1, 2, 3], [6, 3, 1])[0]
            for tier, key in enumerate(rng.sample(list(MISSIONS), 3)[:reach], 1):
                plan += [(key, tier, i, CHALLENGES[i][2]["objective"] if i in CHALLENGES else None) for i in BLOCKS[key, n]]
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
            con.executemany("INSERT INTO owned(user_id,item) VALUES(?,?)", [(uid, i["id"]) for i in R.SHOP if i["group"] != "avatar" and i["id"] != "cyber-crown"])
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
