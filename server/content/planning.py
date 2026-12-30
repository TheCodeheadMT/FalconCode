"""The planning table: three fictional scenarios, and two programs the cadet writes for it.

Planning is optional and opens after Lesson 17. The rules that turn a plan into
effect and risk numbers are in web/js/planner.js. Every place and group is made up.
"""
from .kit import READS, T, call, make, use

LESSON = 17
DOMAINS = ("air", "space", "cyber")

FORCES = make(
    "plan-1-code", "Force list", "17.3",
    story="Your planning team starts with a list of support teams that are ready to go. New orders just came in. One team is arriving, and one is delayed.",
    teach="append() adds a value to the end of a list. remove() takes out a value you name. Both change the list itself. len() counts what is in it now.",
    example='''
        crew = ["pilot", "medic"]
        crew.append("loader")
        crew.remove("pilot")
        print(crew)        # ['medic', 'loader']
        print(len(crew))   # 2''',
    task=['Make a list named teams that holds "air defense", "engineers" and "tankers", in that order.',
          "Read the arriving team, then the delayed team.", "Add the arriving team to the end of the list.",
          "Remove the delayed team.", "Print the list, then print how many teams are ready."],
    guided='''
        teams = ["air defense", "engineers", "tankers"]
        arriving = input("Arriving: ")
        delayed = input("Delayed: ")

        teams = teams.append(arriving)
        # Remove the delayed team here

        print(teams)
        print("Ready:", len(teams))
        ''',
    light='# Make the list of teams\n\n# Read the arriving and delayed teams, then change the list\n',
    solution='''
        teams = ["air defense", "engineers", "tankers"]
        arriving = input("Arriving: ")
        delayed = input("Delayed: ")

        teams.append(arriving)
        teams.remove(delayed)

        print(teams)
        print("Ready:", len(teams))''',
    hints=["Run it and read the error. What does teams hold after the append line?",
           "append() changes the list and gives back None. Don't store its answer.",
           "Write teams.append(arriving) on its own line.",
           "Then take out the delayed team with teams.remove(delayed)."],
    requires=[READS, use("append()", "Uses append()", "Add the arriving team with append(), so the program works for any team.")],
    tests=[T(["signals", "tankers"], [3], ["air defense", "engineers", "signals"], absent=["tankers"], label="Signals arrive, tankers are delayed"),
           T(["medics", "engineers"], [3], ["air defense", "tankers", "medics"], absent=["engineers"], label="Medics arrive, engineers are delayed")])

SCORE = make(
    "plan-2-code", "Score the plan", "17.3",
    story="You built two plans, and both have good points. A scoring function compares them the same way every time.",
    teach="sum() adds up every number in a list, and max() finds the largest one. Put the list inside the parentheses: sum(numbers), not numbers.sum().",
    example='''
        def spread(temps):
            high = max(temps)
            low = min(temps)
            return high - low

        print(spread([61, 75, 58]))   # 17''',
    task=["Define score with two parameters, effects and risks. Both are lists of numbers.",
          "Add up all the effects.", "Find the largest risk.", "Return the total effect minus the largest risk.",
          "Print score([4, 3, 5], [2, 1, 3])."],
    guided='''
        def score(effects, risks):
            total = effects.sum()
            # Find the largest risk here
            return total

        print("Score:", score([4, 3, 5], [2, 1, 3]))
        ''',
    light='# Define score(effects, risks), then print it for [4, 3, 5] and [2, 1, 3]\n',
    solution='''
        def score(effects, risks):
            total = sum(effects)
            worst = max(risks)
            return total - worst

        print("Score:", score([4, 3, 5], [2, 1, 3]))''',
    hints=["Run it and read the error. Lists don't have a sum of their own.",
           "sum() and max() are functions. The list goes inside the parentheses.",
           "Save the largest risk in a variable, using max(risks).",
           "Return total minus that variable."],
    requires=[use("def", "Defines a function", "Put the work inside a function, using def.", "no_function")],
    tests=[T(calls=[call("score", [[4, 3, 5], [2, 1, 3]], 9), call("score", [[5, 5, 1], [0, 4, 2]], 7), call("score", [[2, 2, 3], [1, 1, 1]], 6)], label="score() returns total effect minus the largest risk"),
           T(nums=[9], label="Prints the score for the example lists")])

# What each kind of enemy move is, and the one support team that counters it.
THREATS = {
    "missiles": {"name": "Missile attack", "team": "air defense"},
    "jamming": {"name": "Jamming", "team": "signals"},
    "damage": {"name": "Damaged route", "team": "engineers"},
    "blockade": {"name": "Blockade", "team": "tankers"},
    "injured": {"name": "Mass injuries", "team": "medics"},
}
TEAMS = {
    "air defense": "Stops missiles and drones.",
    "signals": "Keeps radios and links working through jamming.",
    "engineers": "Repair bridges, runways and cables.",
    "tankers": "Refuel aircraft so they can go around a blockade.",
    "medics": "Treat injured people and move them to safety.",
}
# What leading phase 1 gives the later phases.
CARRY = {
    "air": "Air leads first and clears out jammers. Phase 3 gains 1 effect.",
    "space": "Space leads first and spots threats sooner. Your decision window is wider in phases 2 and 3.",
    "cyber": "Cyber leads first and weakens enemy radars. Phase 2 has 1 less risk.",
}
PHASES = [
    {"n": 1, "name": "Set the theater", "goal": "Get forces, supplies and information in place.", "games": {"air": "Land cargo aircraft and drop supplies on target", "space": "Place satellites for coverage", "cyber": "Map the enemy network unseen"}},
    {"n": 2, "name": "Seize the initiative", "goal": "Act first, so the enemy has to react to you.", "games": {"air": "Clear the skies", "space": "Protect satellites from jamming", "cyber": "Shut down air defense links"}},
    {"n": 3, "name": "Decisive operation", "goal": "Do the one thing that settles the outcome.", "games": {"air": "Fly the strike or raid", "space": "Guide the strike through short satellite passes", "cyber": "Break into the command network"}},
    {"n": 4, "name": "Stabilize and hand over", "goal": "Restore services, then hand control to local leaders.", "games": {"air": "Drop aid and evacuate civilians", "space": "Restore communications and navigation", "cyber": "Defend a hospital and power grid"}},
]

FACT, GUESS, LIMIT = "fact", "assumption", "limit"
KINDS = {
    FACT: "Fact: someone saw it or measured it.",
    GUESS: "Assumption: we expect it, but nobody has confirmed it.",
    LIMIT: "Limit: something we must do or must not do.",
}


def _response(name, text, sign, exposure, *moves):
    """One way the enemy may react. exposure: starting risk for each domain in phases 1 to 3."""
    return {"name": name, "text": text, "sign": sign, "exposure": exposure,
            "moves": [{"threat": t, "text": x, "from": a, "to": b} for t, x, a, b in moves]}


def _place(id, name, kind, x, y):
    """kind: base, city, enemy or sea. x and y run from 0 to 1 across the map."""
    return {"id": id, "name": name, "kind": kind, "x": x, "y": y}


# links: pairs of places joined by land on the map.
SCENARIOS = [
    {
        "id": "plan-defend", "title": "Defend an ally", "op": "Operation Steady Harbor", "seed": 3, "phase4": "space", "links": [["city", "bridge"], ["bridge", "enemy"]],
        "ending": ["Talmere has its port back, and its own forces are taking over. Your team can go home.", "Talmere is safe for now, but its forces still need help to hold the port."],
        "order_text": "Vantor forces have landed on the north coast of Talmere, a small island ally. Stop the advance and help Talmere take back its port.",
        "arriving": "signals", "delayed": "tankers",
        "places": [_place("base", "Fort Alder", "base", 0.16, 0.8), _place("city", "Talmere City", "city", 0.44, 0.62), _place("bridge", "Ferrow Bridge", "city", 0.6, 0.45), _place("enemy", "North Port", "enemy", 0.76, 0.2)],
        "intel": [
            [FACT, "Satellite photos from this morning show 40 Vantor vehicles in North Port."],
            [FACT, "Every Vantor soldier, meal and barrel of fuel arrives through North Port."],
            [GUESS, "Vantor will probably run low on ammunition within ten days."],
            [GUESS, "Ferrow Bridge should still be standing when our forces reach it."],
            [LIMIT, "Do not strike within 2 kilometers of the hospital in Talmere City."],
            [LIMIT, "The first supplies must reach Talmere within 72 hours."],
        ],
        "gravity": {"right": "North Port, which supplies the whole invasion", "wrong": ["The Vantor flag over the town hall", "Two patrol boats near the south coast"],
                    "why": "Everything the invasion needs passes through North Port. Without it, the advance stops."},
        "effects": {"air": [3, 4, 5], "space": [4, 3, 3], "cyber": [3, 5, 3]},
        "responses": [
            _response("Dig in", "Vantor holds the port and makes every step toward it costly.", "Drone video shows trucks unloading concrete and mines around North Port.",
                      {"air": [2, 2, 3], "space": [1, 1, 1], "cyber": [1, 1, 2]},
                      ("missiles", "Missiles from the port", "enemy", "city"), ("damage", "Ferrow Bridge blown up", "enemy", "bridge"), ("jamming", "Jamming around the port", "enemy", "city")),
            _response("Push south", "Vantor rushes Talmere City before help can arrive.", "Drone video shows tanks lined up on the road south with their engines running.",
                      {"air": [1, 3, 2], "space": [2, 2, 1], "cyber": [2, 1, 2]},
                      ("jamming", "Jamming ahead of the attack", "enemy", "city"), ("missiles", "Missiles at Fort Alder", "enemy", "base"), ("damage", "Runway cratered at Fort Alder", "enemy", "base")),
        ],
    },
    {
        "id": "plan-gray", "title": "Gray zone", "op": "Operation Clear Signal", "seed": 7, "phase4": "cyber", "links": [["base", "cable"]],
        "ending": ["Ships are crossing the Ilmar Strait again, and nobody fired first. The host nation is in charge.", "Ships are returning to the strait, but the host nation still needs help to keep it open."],
        "order_text": "Unmarked boats are jamming ships and cutting cables in the Ilmar Strait. Nobody admits to it. Open the strait without starting a war.",
        "arriving": "signals", "delayed": "air defense",
        "places": [_place("base", "Cape Rowan", "base", 0.14, 0.66), _place("strait", "Ilmar Strait", "sea", 0.47, 0.5), _place("cable", "Cable Station", "city", 0.4, 0.86), _place("enemy", "Sable Island", "enemy", 0.8, 0.3)],
        "intel": [
            [FACT, "Radio direction finding traced 14 jamming signals to Sable Island last week."],
            [FACT, "Orders to every boat, jammer and hacker come from one control center on Sable Island."],
            [GUESS, "The boat crews are probably paid volunteers, not soldiers."],
            [GUESS, "Shipping companies will likely return within a week once the jamming stops."],
            [LIMIT, "Do not fire first."],
            [LIMIT, "The host nation must approve every action before it starts."],
        ],
        "gravity": {"right": "The control center that directs the boats, jammers and hackers", "wrong": ["The largest boat in the strait", "A website that posts false news"],
                    "why": "One control center gives every order. Without it, the boats, jammers and hackers can't work together."},
        "effects": {"air": [3, 3, 3], "space": [4, 4, 3], "cyber": [3, 4, 5]},
        "responses": [
            _response("Deny and delay", "The group keeps its attacks small and denies everything.", "A captured message tells crews to stay unmarked and leave when a patrol appears.",
                      {"air": [1, 2, 2], "space": [1, 1, 1], "cyber": [2, 1, 2]},
                      ("jamming", "Ship navigation jammed", "enemy", "strait"), ("damage", "Undersea cable cut", "enemy", "cable"), ("blockade", "Boats crowd the strait", "enemy", "strait")),
            _response("Raise the stakes", "The group shuts the strait and dares you to react.", "Fuel sales show 60 boats filling their tanks at Sable Island on the same night.",
                      {"air": [2, 3, 2], "space": [1, 2, 2], "cyber": [1, 2, 3]},
                      ("blockade", "Boats block the strait", "enemy", "strait"), ("jamming", "Patrol radios jammed", "enemy", "base"), ("damage", "Cable station sabotaged", "enemy", "cable")),
        ],
    },
    {
        "id": "plan-crisis", "title": "Crisis response", "op": "Operation Open Hand", "seed": 12, "phase4": "air", "links": [["base", "road"], ["road", "city"], ["road", "enemy"], ["enemy", "city"]],
        "ending": ["People are safe, aid is arriving, and local leaders are running the relief work.", "Most people are safe, but local leaders still need help to run the relief work."],
        "order_text": "A storm flooded Port Asher and 3,000 civilians are stranded. An armed gang, the Red Reeds, controls the way in. Bring people out and aid in.",
        "arriving": "medics", "delayed": "tankers",
        "places": [_place("base", "Asher Airfield", "base", 0.2, 0.3), _place("road", "Mill Road", "city", 0.45, 0.42), _place("city", "Port Asher", "city", 0.68, 0.7), _place("enemy", "Reed Camp", "enemy", 0.8, 0.26)],
        "intel": [
            [FACT, "A relief worker counted 3,000 people in the Port Asher stadium at noon."],
            [FACT, "Mill Road is the only dry route to the city, and the Red Reeds collect a toll on it."],
            [GUESS, "The Red Reeds will probably avoid a fight with trained troops."],
            [GUESS, "The harbor should be clear of wreckage by the weekend."],
            [LIMIT, "Every civilian must be out before the next storm in four days."],
            [LIMIT, "Do not fly over the country across the river."],
        ],
        "gravity": {"right": "Control of Mill Road, the only dry route to the city", "wrong": ["The gang's radio station", "A stolen fuel truck at Reed Camp"],
                    "why": "Whoever holds Mill Road decides who gets in and out. It is the source of the gang's power."},
        "effects": {"air": [5, 4, 5], "space": [3, 3, 3], "cyber": [2, 4, 3]},
        "responses": [
            _response("Squeeze the road", "The gang breaks up the road and makes everyone pay.", "Villagers saw the Red Reeds loading digging machines onto trucks.",
                      {"air": [1, 1, 2], "space": [1, 1, 1], "cyber": [1, 2, 1]},
                      ("damage", "Mill Road torn up", "enemy", "road"), ("injured", "People hurt at a roadblock", "enemy", "road"), ("missiles", "Rockets at the airfield", "enemy", "base")),
            _response("Rush the airfield", "The gang tries to grab the aid as it lands.", "Villagers saw the Red Reeds buying rockets and maps of the airfield.",
                      {"air": [2, 2, 2], "space": [1, 1, 2], "cyber": [1, 1, 2]},
                      ("missiles", "Rockets at landing aircraft", "enemy", "base"), ("damage", "Runway blocked", "enemy", "base"), ("injured", "Crowd crush at the stadium", "enemy", "city")),
        ],
    },
]
PLANNING = {"lesson": LESSON, "challenges": [FORCES, SCORE], "scenarios": SCENARIOS, "threats": THREATS, "teams": TEAMS, "carry": CARRY, "phases": PHASES, "kinds": KINDS}


def outcome(scenario, order, slips=((0, 0, 0), (0, 0, 0))):
    """Effects and risks for a plan. slips: risk added in each response and phase by late or missed counters.

    The same rule is in web/js/planner.js.
    """
    effects = [scenario["effects"][d][i] + (i == 2 and order[0] == "air") for i, d in enumerate(order)]
    risks = [max(max(0, min(5, r["exposure"][d][i] + slips[n][i] - (i == 1 and order[0] == "cyber"))) for n, r in enumerate(scenario["responses"]))
             for i, d in enumerate(order)]
    return effects, risks
