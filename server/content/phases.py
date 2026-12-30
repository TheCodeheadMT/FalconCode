"""The campaign phases that follow the planning table. Each one is powered by a program the cadet writes.

A phase has one game for each domain. The cadet plays the one that leads the phase in
their current plan. The rules of the games are in web/js/phase1.js.
"""
from .kit import F, OPENS, READS, T, make, use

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


def _game(domain, title, does, blurb, goals, guard, won):
    """guard: what a guarded site means in this game. won: what a finished phase gives the campaign."""
    return {"id": "phase-1-" + domain, "kind": "phase", "title": title, "does": does, "blurb": blurb, "goals": goals, "guard": guard, "won": won}


# Eight sites for each scenario, and the three that are guarded under each enemy response.
SITES = {
    "plan-defend": {"names": ["North Dock", "Mill Farm", "Ferrow Hill", "River Camp", "Old Airfield", "Lake Road", "Stone Bridge", "East Ridge"], "guarded": [[2, 5, 7], [1, 3, 6]]},
    "plan-gray": {"names": ["Cape Light", "Pier Nine", "Relay Mast", "Ilmar Buoy", "Cable Hut", "West Shoal", "Fuel Jetty", "Fog Point"], "guarded": [[1, 4, 7], [0, 3, 6]]},
    "plan-crisis": {"names": ["Mill Road", "City Stadium", "City Clinic", "Water Tower", "Grain Store", "School Hill", "Bus Depot", "River Gate"], "guarded": [[2, 4, 7], [1, 5, 6]]},
}

PHASES = [{
    "n": 1, "lesson": 18, "challenge": INTEL, "sites": SITES,
    "does": "Your program reads the intel file and tells you which sites are clear and which are guarded.",
    "games": {
        "air": _game("air", "Airlift", "Fly supplies to the clear sites, then land.",
                     "Fly a loaded airlifter over eight sites. Parachute supplies to the clear ones, stay out of the gunfire, and land on the runway at the end.",
                     ["Drop supplies on at least 3 of the 5 clear sites.", "Don't drop on guarded sites. The enemy keeps those supplies.", "Stay below the radar line, above the hills, and out of the red circles.", "Touch down gently on the runway."],
                     "Guns fire at you near these sites.", "Supplies are in place, and your route in is open."),
        "space": _game("space", "Coverage", "Place satellites so every site is covered.",
                       "Fly a launch vehicle around the planet and release satellites. Each one climbs to the high ring and watches the sites below it.",
                       ["Cover at least 6 of the 8 sites before the launch window closes.", "Each satellite keeps moving as it climbs, so release it early.", "Time each release so the satellite slips between the debris.", "Dodge debris and the missiles that guarded sites fire."],
                       "Jammers here mean the site needs two satellites, and it fires missiles.", "Your forces can see and talk across the whole area."),
        "cyber": _game("cyber", "Quiet map", "Map the enemy network without being seen.",
                       "Slip a probe through the enemy network. Hold still beside each node to map it, stay out of sight, and get back to the gateway.",
                       ["Map at least 6 of the 8 nodes, then return to the gateway.", "Stay out of the sensors' light. The alarm fills while they can see you.", "Use walls to break their line of sight.", "Finish before the time runs out."],
                       "A turning sensor watches each of these nodes.", "You know how the enemy network fits together, and they don't know you were there."),
    },
}]


def intel_file(scenario, response):
    """The lines of intel.txt for one run. The same rule is in web/js/phase1.js."""
    s = SITES[scenario]
    return ["%s,%s,%02d%02d" % (n, "guarded" if i in s["guarded"][response] else "clear", 5 + i, (i * 17) % 60) for i, n in enumerate(s["names"])]
