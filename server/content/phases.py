"""The campaign phases that follow the planning table. Each one is powered by a program the cadet writes.

A phase has one game for each domain. The cadet plays the one that leads the phase in
their current plan. The rules of the games are in web/js/phase1.js to phase4.js.
"""
from .kit import F, OPENS, READS, T, call, make, trap, use

INTEL = make(
    "phase-1-code", "Read the intel file", "18.4",
    story="Scouts wrote one line for each site your forces need. Before anyone moves, your team has to know which sites are clear and which are guarded.",
    teach='readlines() gives you a list with one string for each line, so an index picks one report. split(",") cuts that line at each comma. Site names can hold spaces, so cutting at spaces breaks them apart.',
    example='''
        roster = open("roster.txt", "r")
        people = roster.readlines()
        roster.close()

        person = people[1]              # Ann Lee;pilot;22
        facts = person.split(";")
        print(facts[0], "age", facts[2])''',
    task=["Read a report number. The first line of the file is report 0.",
          "Open intel.txt, read its lines into a list, and close the file.",
          "Split the chosen line into its parts. Each line holds a site, its status, and the hour it was seen.",
          "Print the site and its status. Leave out the hour."],
    guided='''
        report = int(input("Report: "))

        intel = open("intel.txt", "r")
        lines = intel.readlines()
        intel.close()

        parts = lines[report].split()
        print(parts[0], parts[1])
        ''',
    light='report = int(input("Report: "))\n\n# Read intel.txt, then print the site and status of that report\n',
    solution='''
        report = int(input("Report: "))

        intel = open("intel.txt", "r")
        lines = intel.readlines()
        intel.close()

        parts = lines[report].split(",")
        print(parts[0], parts[1])''',
    hints=["Run it and look at Memory. What does parts hold?",
           "split() with nothing inside cuts at spaces, so it cut the site name in half.",
           "Look at intel.txt. Which character sits between the site and its status?",
           'Put a comma, in quotes, inside split( ). Then parts[0] is the site and parts[1] is the status.'],
    requires=[READS, OPENS, use("split()", "Uses split()", "Break the line into parts with split().")],
    tests=[T([1], text=["Pine Hill", "guarded"], files=F("intel.txt", "Old Mill,clear,0600", "Pine Hill,guarded,0730", "South Gate,clear,0815"),
             absent=["Old Mill", "South Gate", "0730"], label="Report 1", tag="split_field"),
           T([0], text=["Rail Yard", "clear"], files=F("intel.txt", "Rail Yard,clear,1100", "Fish Market,guarded,1145"),
             absent=["Fish Market", "guarded", "1100"], label="Report 0 of another file", tag="split_field")])


THREATS = make(
    "phase-2-code", "Rank the threats", "19.3",
    story="Your sensors wrote one line for each enemy system, with a threat level from 1 to 9. Your team can only act first if it knows which ones are strong.",
    teach="A file's lines come back as a list, so a for loop can visit each one. Set a counter to 0 once, before the loop. A counter that is set inside the loop starts over on every trip.",
    example='''
        lines = ["Ann,91", "Raj,78", "Mia,95"]
        high = 0
        for line in lines:
            parts = line.split(",")
            if int(parts[1]) >= 90:
                print(parts[0])
                high += 1
        print("High scores:", high)     # 2''',
    task=["Read a limit. A threat is strong when its level is the limit or higher.",
          "Open threats.txt, read its lines into a list, and close the file.",
          "Loop over the lines. Each one holds a name and a level.",
          "Print the name of every strong threat, one on each line.",
          "After the loop, print how many are strong."],
    guided='''
        limit = int(input("Limit: "))

        source = open("threats.txt", "r")
        lines = source.readlines()
        source.close()

        for line in lines:
            strong = 0
            parts = line.split(",")
            if int(parts[1]) >= limit:
                print(parts[0])
                strong += 1

        print("Strong:", strong)
        ''',
    light='limit = int(input("Limit: "))\n\n# Read threats.txt, print each strong threat, then print how many there are\n',
    solution='''
        limit = int(input("Limit: "))

        source = open("threats.txt", "r")
        lines = source.readlines()
        source.close()

        strong = 0
        for line in lines:
            parts = line.split(",")
            if int(parts[1]) >= limit:
                print(parts[0])
                strong += 1

        print("Strong:", strong)''',
    hints=["Run it. The names are right. Is the count?",
           "Look at strong in Memory after the program finishes. How high does it get?",
           "Every line inside the loop runs once for each threat. Which line should run only once?",
           "Move strong = 0 above the for loop, and line it up with the word for."],
    requires=[READS, OPENS, use("for", "Uses a for loop", "Visit every line with a for loop."),
              use("if", "Uses if inside the loop", "Use if to pick out the strong threats.", "loop_filter")],
    tests=[T([7], [2], ["Gate Radar", "Hill Launcher"], files=F("threats.txt", "Gate Radar,7", "Old Truck,3", "Hill Launcher,9", "Pond Mast,2"),
             absent=["Old Truck", "Pond Mast"], label="Limit 7", tag="loop_filter", traps=[trap(0, "accumulator_reset", "strong went back to 0 on every trip. Set it once, before the loop.")]),
           T([5], [3], ["Red Boat", "Tower", "Night Van"], files=F("threats.txt", "Red Boat,5", "Tower,8", "Blue Kite,4", "Night Van,6"),
             absent=["Blue Kite"], label="Limit 5 with another file", tag="loop_filter", traps=[trap(1, "accumulator_reset", "strong went back to 0 on every trip. Set it once, before the loop.")])])


MESSAGES = make(
    "phase-3-code", "Decode the messages", "20.2",
    story="You intercepted eight enemy messages. Each one names a target and ends with a code word. One of those words means the crew there is on alert and waiting for you.",
    teach='Every line you read from a file still ends with an invisible line break, "\\n". split(",") leaves it on the last part, so that part is "amber\\n" and not "amber". strip() takes it off.',
    example='''
        line = "Ann,pilot\\n"
        parts = line.split(",")
        print(parts[1] == "pilot")            # False
        print(parts[1].strip() == "pilot")    # True''',
    task=["Read the code word that means a crew is on alert.",
          "Open messages.txt, read its lines into a list, and close the file.",
          "Loop over the lines. Each one holds a target and a code word.",
          "Print the name of every target that is on alert, one on each line.",
          "After the loop, print how many are on alert."],
    guided='''
        word = input("Code word: ")

        source = open("messages.txt", "r")
        lines = source.readlines()
        source.close()

        alert = 0
        for line in lines:
            parts = line.split(",")
            if parts[1] == word:
                print(parts[0])
                alert += 1

        print("Alert:", alert)
        ''',
    light='word = input("Code word: ")\n\n# Read messages.txt, print each target that is on alert, then print how many there are\n',
    solution='''
        word = input("Code word: ")

        source = open("messages.txt", "r")
        lines = source.readlines()
        source.close()

        alert = 0
        for line in lines:
            parts = line.split(",")
            if parts[1].strip() == word:
                print(parts[0])
                alert += 1

        print("Alert:", alert)''',
    hints=["Run it. The count is 0, even though the code word is in the file.",
           "Look at lines in Memory. What is at the end of each one?",
           "After split(), that line break is still on the end of parts[1]. So parts[1] is not equal to the word you typed.",
           "Compare parts[1].strip() with word."],
    requires=[READS, OPENS, use("for", "Uses a for loop", "Go through the messages one line at a time with a for loop."), use("split()", "Uses split()", "Break each line into parts with split().")],
    tests=[T(["amber"], [2], ["Fuel Dock", "Radio Room"], files=F("messages.txt", "Fuel Dock,amber", "Gate House,cedar", "Radio Room,amber", "Repair Shop,delta"),
             absent=["Gate House", "Repair Shop"], label="Code word amber", tag="line_break"),
           T(["raven"], [1], ["Tool Store"], files=F("messages.txt", "Motor Pool,cedar", "Tool Store,raven", "Guard Post,delta"),
             absent=["Motor Pool", "Guard Post"], label="Code word raven in another file", tag="line_break")])


REPORTS = make(
    "phase-4-code", "Find who needs help first", "21.3",
    story="The fighting is over. Reports from eight places show how many people are waiting for help and how many have been helped. Some places are far behind, and they can't wait.",
    teach="return ends a function right away, even in the middle of a loop. To look at every row, collect the answers in a list and return it once, after the loop.",
    example='''
        def passing(scores):
            names = []
            for row in scores:
                if row[1] >= 70:
                    names.append(row[0])
            return names

        print(passing([["Ann", 91], ["Raj", 64], ["Mia", 85]]))   # ['Ann', 'Mia']''',
    task=["Read a limit, then build a 2D list from reports.txt. Each line holds a place, the people waiting and the people helped.",
          "Define urgent with two parameters, rows and limit. A place is urgent when waiting minus helped is the limit or higher.",
          "Return a list of the names of every urgent place.",
          "Print each urgent name on its own line, then print how many there are."],
    guided='''
        def urgent(rows, limit):
            names = []
            for row in rows:
                if row[1] - row[2] >= limit:
                    names.append(row[0])
                return names

        limit = int(input("Limit: "))

        source = open("reports.txt", "r")
        lines = source.readlines()
        source.close()

        rows = []
        for line in lines:
            parts = line.split(",")
            rows.append([parts[0], int(parts[1]), int(parts[2])])

        found = urgent(rows, limit)
        for name in found:
            print(name)
        print("Urgent:", len(found))
        ''',
    light='''
        # Define urgent(rows, limit) here

        limit = int(input("Limit: "))

        # Build rows from reports.txt, then print each urgent place and how many there are
        ''',
    solution='''
        def urgent(rows, limit):
            names = []
            for row in rows:
                if row[1] - row[2] >= limit:
                    names.append(row[0])
            return names

        limit = int(input("Limit: "))

        source = open("reports.txt", "r")
        lines = source.readlines()
        source.close()

        rows = []
        for line in lines:
            parts = line.split(",")
            rows.append([parts[0], int(parts[1]), int(parts[2])])

        found = urgent(rows, limit)
        for name in found:
            print(name)
        print("Urgent:", len(found))''',
    hints=["Run it. rows holds every report. How many of them did urgent() look at?",
           "Find the return line. Which block is it in?",
           "return runs at the end of the first trip, so the loop never reaches the second row.",
           "Line up return names with the word for, so it runs after the loop."],
    requires=[READS, OPENS, use("def", "Defines a function", "Put the search inside a function, using def.", "no_function"), use("for", "Uses a for loop", "Look at every row with a for loop.")],
    tests=[T([50], [2], ["West Camp", "Hill School"], files=F("reports.txt", "Old Market,70,45", "West Camp,90,12", "Hill School,64,8", "Bus Station,82,60"),
             calls=[call("urgent", [[["A", 30, 5], ["B", 9, 9], ["C", 40, 1]], 20], ["A", "C"])], absent=["Old Market", "Bus Station"], label="Limit 50", tag="early_return"),
           T([20], [2], ["Port Clinic", "Farm Road"], files=F("reports.txt", "Port Clinic,35,10", "Library,28,20", "Farm Road,41,21"),
             absent=["Library"], label="Limit 20 with another file", tag="early_return")])


def _game(n, domain, title, does, blurb, goals, guard, won):
    """guard: what a guarded site, a strong threat, a target on alert or an urgent place means in this game. won: what a finished phase gives the campaign."""
    return {"id": "phase-%d-%s" % (n, domain), "kind": "phase", "title": title, "does": does, "blurb": blurb, "goals": goals, "guard": guard, "won": won}


# Eight sites for each scenario, and the three that are guarded under each enemy response.
SITES = {
    "plan-defend": {"names": ["North Dock", "Mill Farm", "Ferrow Hill", "River Camp", "Old Airfield", "Lake Road", "Stone Bridge", "East Ridge"], "guarded": [[2, 5, 7], [1, 3, 6]]},
    "plan-gray": {"names": ["Cape Light", "Pier Nine", "Relay Mast", "Ilmar Buoy", "Cable Hut", "West Shoal", "Fuel Jetty", "Fog Point"], "guarded": [[1, 4, 7], [0, 3, 6]]},
    "plan-crisis": {"names": ["Mill Road", "City Stadium", "City Clinic", "Water Tower", "Grain Store", "School Hill", "Bus Depot", "River Gate"], "guarded": [[2, 4, 7], [1, 5, 6]]},
}

# The eight threats in each Phase 2 game. The ones that are strong are the guarded numbers in SITES.
LIMIT = 7
NAMES = {
    "air": ["Adder", "Buzzard", "Cobra", "Dagger", "Fang", "Jackal", "Mako", "Talon"],
    "space": ["Tall Mast", "Red Dish", "Hill Van", "Dock Array", "Quarry Dish", "Roof Mast", "Field Van", "Harbor Dish"],
    "cyber": ["North Radar", "Ridge Radar", "Coast Radar", "Valley Radar", "River Radar", "Harbor Radar", "Summit Radar", "East Radar"],
}

# The eight targets in each Phase 3 game. The ones on alert are the guarded numbers in SITES. The first two code words mean alert, one for each enemy response.
WORDS = ["amber", "raven", "cedar", "delta", "ember"]
TARGETS = {
    "air": ["Fuel Depot", "Radar Hall", "Rail Yard", "Radio Mast", "Tank Shed", "Rocket Store", "Repair Shop", "Command Post"],
    "space": ["Launch Pad", "Boat Shed", "Missile Truck", "Drone Hangar", "Signal Tower", "Ammo Bunker", "Power Station", "Control Room"],
    "cyber": ["Mail Server", "Map Server", "Radio Server", "Login Server", "Orders Server", "Drone Server", "Backup Server", "Main Server"],
}

# The eight places in each Phase 4 game. The urgent ones are the guarded numbers in SITES.
BEHIND = 50
PLACES = {
    "air": ["Mill Village", "Red Barn", "Lake Camp", "Old School", "Pine Farm", "River Dock", "Chapel Hill", "Stone Bridge"],
    "space": ["Phone Link", "Map Beacon", "Radio Link", "Weather Eye", "Rescue Link", "Ship Beacon", "Data Link", "Time Beacon"],
    "cyber": ["Hospital", "Power Grid", "Water Plant", "Phone Net", "Fire Station", "Food Store", "Traffic Net", "City Bank"],
}

PHASES = [{
    "n": 1, "lesson": 18, "challenge": INTEL, "sites": SITES,
    "does": "Your program reads the intel file and tells you which sites are clear and which are guarded.",
    "games": {
        "air": _game(1, "air", "Airlift", "Fly supplies to the clear sites, then land.",
                     "Fly a loaded airlifter over eight sites. Parachute supplies to the clear ones, stay out of the gunfire, and land on the runway at the end.",
                     ["Drop supplies on at least 3 of the 5 clear sites.", "Don't drop on guarded sites. The enemy keeps those supplies.", "Stay below the radar line, above the hills, and out of the red circles.", "Touch down gently on the runway."],
                     "Guns fire at you near these sites.", "Supplies are in place, and your route in is open."),
        "space": _game(1, "space", "Coverage", "Place satellites so every site is covered.",
                       "Fly a launch vehicle around the planet and release satellites. Each one climbs to the high ring and watches the sites below it.",
                       ["Cover at least 6 of the 8 sites before the launch window closes.", "Each satellite keeps moving as it climbs, so release it early.", "Time each release so the satellite slips between the debris.", "Dodge debris and the missiles that guarded sites fire."],
                       "Jammers here mean the site needs two satellites, and it fires missiles.", "Your forces can see and talk across the whole area."),
        "cyber": _game(1, "cyber", "Quiet map", "Map the enemy network without being seen.",
                       "Slip a probe through the enemy network. Hold still beside each node to map it, stay out of sight, and get back to the gateway.",
                       ["Map at least 6 of the 8 nodes, then return to the gateway.", "Stay out of the sensors' light. The alarm fills while they can see you.", "Use walls to break their line of sight.", "Finish before the time runs out."],
                       "A turning sensor watches each of these nodes.", "You know how the enemy network fits together, and they don't know you were there."),
    },
}, {
    "n": 2, "lesson": 19, "challenge": THREATS, "sites": SITES, "names": NAMES, "limit": LIMIT,
    "does": "Your program reads the threat file and names the strong threats. Those names are marked in the game.",
    "games": {
        "air": _game(2, "air", "Clear skies", "Win control of the air.",
                     "Eight enemy pilots are on their way in. Shoot them down before they slip past you.",
                     ["Shoot down at least 6 of the 8.", "Hold fire to let the gun cool. It jams when it overheats.", "A nose flash means that pilot is about to shoot.", "Each pilot makes a dive at you before leaving. Get out of the way, or stop them first."],
                     "These pilots take twice as many hits and fire three shots at a time.", "You control the air. The enemy has to react to you now."),
        "space": _game(2, "space", "Clear signal", "Protect a satellite from jamming.",
                       "Eight jammers surround your satellite's link. Turn the shield to block each pulse, and push just before it hits to send it back.",
                       ["Silence at least 6 of the 8 jammers before the pass ends.", "A blocked pulse does nothing. A pushed pulse flies back and hits its jammer.", "Let the green messages through. They are from your own forces.", "The satellite can't take many hits."],
                       "These jammers need two hits, and their pulses fly faster.", "Your satellites are safe, and every message gets through."),
        "cyber": _game(2, "cyber", "Cut the links", "Unplug the enemy's air defense radars.",
                       "Eight radars send what they see to one command post. Slip your probe past the guard traffic and unplug them one at a time.",
                       ["Cut at least 6 of the 8 links before the time runs out.", "Every guard packet you touch costs a life.", "The gap between two columns of traffic is safe. Stop there and look.", "Any order works, so start with the lane that looks open."],
                       "These links have a lock that opens and shuts. Wait for it beside the last column.", "The radars can't share what they see, so the enemy fights blind."),
    },
}, {
    "n": 3, "lesson": 20, "challenge": MESSAGES, "sites": SITES, "names": TARGETS, "words": WORDS,
    "does": "Your program decodes the messages and names the targets that are on alert. Those names are marked in the game.",
    "games": {
        "air": _game(3, "air", "Precision strike", "Fly a bomber over eight targets.",
                     "Fly your bomber along the enemy's supply line and hit eight military targets. Bombs land ahead of you, where the cross is.",
                     ["Hit at least 6 of the 8. You get two passes and 14 bombs.", "Put the cross on the target, then release.", "Buses drive across some targets. Wait until the road is clear.", "Shells fly straight, so change direction. Missiles turn, but slowly."],
                     "These targets fire missiles at you until you hit them.", "The supply line is cut, and civilians are safe."),
        "space": _game(3, "space", "Guide the strike", "Steer weapons through short satellite passes.",
                       "Launch one weapon at a time and steer it to its target. It hears you only while a satellite is overhead. Without a signal, it flies straight.",
                       ["Hit at least 6 of the 8 targets before the time runs out.", "Steer inside the moving circles. They show where a satellite has signal.", "Stay out of the red defense zones. Each one costs a life.", "Never fly over a town. The weapon shuts itself down there."],
                       "A wall of guns covers the side that faces you. Curve around it and hit from behind.", "Every strike landed where you aimed it."),
        "cyber": _game(3, "cyber", "Break in", "Break through the firewall to the command network.",
                       "Bounce your packet through the firewall and into eight enemy servers. Keep it in play with your relay at the bottom.",
                       ["Take at least 6 of the 8 servers before the time runs out.", "Where the packet lands on your relay sets its new direction.", "Press boost just as it lands. A boosted packet cuts through firewall blocks.", "Don't hit the green hospital server."],
                       "These servers need two hits, and they send traces down at your relay. Move out of the way.", "You are inside the command network. The enemy can't send orders."),
    },
}, {
    "n": 4, "lesson": 21, "challenge": REPORTS, "sites": SITES, "names": PLACES, "limit": BEHIND,
    "does": "Your program reads the reports and names the places that need help first. Those names are marked in the game.",
    "games": {
        "air": _game(4, "air", "Airlift to safety", "Bring people home by helicopter.",
                     "Fly a rescue helicopter to eight places, land gently, and bring people back to base. Armed groups still shoot along the way.",
                     ["Bring back people from at least 6 of the 8 places.", "Land beside them and wait while they board. You can carry 3 groups at a time.", "Land at base to let them off and pick up more aid.", "Come down slowly, and only on flat ground."],
                     "These people leave when their clock runs out. Drop aid on them to add 40 seconds.", "Everyone you could reach is safe, and aid is flowing."),
        "space": _game(4, "space", "Bring the signal back", "Repair the satellites people depend on.",
                       "Fly your satellite between eight broken ones and repair them. Nothing slows you down in space, so brake early.",
                       ["Repair at least 6 of the 8 before the time runs out.", "Pick up parts at the depot in the middle. You can carry 2 at a time.", "Slow down beside a satellite and stay close until the ring fills.", "Keep clear of debris, and don't ram the satellites."],
                       "Their batteries are running out. Repair them before their clock reaches zero.", "Phones, maps and rescue radios work again."),
        "cyber": _game(4, "cyber", "Hold the line", "Defend a hospital and the power grid.",
                       "Attacks are falling toward eight city services. Aim a defense pulse where they will be, and stop them before they land.",
                       ["Keep at least 6 of the 8 services running until the time ends.", "A pulse takes a moment to open, so aim ahead of the attack.", "You have 4 charges, and they refill one at a time.", "Let the green repair messages through. Each one fixes a damaged service."],
                       "These services are still recovering, so one hit takes them down. The others take two.", "The lights are on, and local teams have taken over the network."),
    },
}]


def intel_file(scenario, response):
    """The lines of intel.txt for one run. The same rule is in web/js/phase1.js."""
    s = SITES[scenario]
    return ["%s,%s,%02d%02d" % (n, "guarded" if i in s["guarded"][response] else "clear", 5 + i, (i * 17) % 60) for i, n in enumerate(s["names"])]


def threat_file(domain, scenario, response):
    """The lines of threats.txt for one run. The same rule is in web/js/phase2.js."""
    strong = SITES[scenario]["guarded"][response]
    return ["%s,%d" % (n, LIMIT + i % 3 if i in strong else 2 + (i * 3 + response) % 5) for i, n in enumerate(NAMES[domain])]


def message_file(domain, scenario, response):
    """The lines of messages.txt for one run. The same rule is in web/js/phase3.js."""
    alert = SITES[scenario]["guarded"][response]
    return ["%s,%s" % (n, WORDS[response] if i in alert else WORDS[2 + (i + response) % 3]) for i, n in enumerate(TARGETS[domain])]


def report_file(domain, scenario, response):
    """The lines of reports.txt for one run. The same rule is in web/js/phase4.js."""
    urgent, rows = SITES[scenario]["guarded"][response], []
    for i, n in enumerate(PLACES[domain]):
        waiting = 60 + i * 5 if i in urgent else 40 + i * 6
        rows.append("%s,%d,%d" % (n, waiting, (i * 3 + response) % 10 if i in urgent else waiting - 5 - (i * 7 + response * 3) % 30))
    return rows
