"""The campaign phases that follow the planning table. Each one is powered by a program the cadet writes.

A phase has one game for each domain. The cadet plays the one that leads the phase in
their current plan. The rules of the games are in web/js/phase1.js, phase2.js and phase3.js.
"""
from .kit import F, OPENS, READS, T, make, trap, use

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


def _game(n, domain, title, does, blurb, goals, guard, won):
    """guard: what a guarded site, a strong threat or a target on alert means in this game. won: what a finished phase gives the campaign."""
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
