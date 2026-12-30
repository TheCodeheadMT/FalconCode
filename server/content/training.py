"""Pre-deployment training: three side-scrolling levels, each powered by a program the cadet writes.

Training is optional. Each level opens after its lesson is finished in any mission. The
program runs inside the level: see web/js/platformer.js.
"""
from .kit import READS, T, call, make, use

RANGE = 45          # meters. The same number is in web/js/platformer.js
ROUND_SPEED = 90    # meters per second

_word = lambda team, armed, meters, word, **k: T(
    [team, armed, meters], text=[word], absent=[w for w in ("HOLD", "ENGAGE", "TRACK") if w != word], **k)

FRIEND_OR_FOE = make(
    "train-1-code", "Friend or foe", "12.2",
    story="Your visor can label every person on the range, but it needs a rule. Instructors wear blue, role players are unarmed, and the opposing force (OPFOR) wears red.",
    teach="or is True when at least one side is True. Python checks if, then each elif, then else, and runs only the first branch that fits.",
    example='''
        day = input("Day: ")
        hour = int(input("Hour: "))
        if day == "sat" or day == "sun":
            print("CLOSED")
        elif hour <= 17:
            print("OPEN")
        else:
            print("LATE")''',
    task=["Read the team, armed and distance, in that order. The distance is a whole number.",
          'If the team is "blue" or armed is "no", print HOLD.',
          "Otherwise, if the distance is 45 or less, print ENGAGE.", "Otherwise, print TRACK."],
    guided='''
        team = input("Team: ")
        armed = input("Armed: ")
        distance = int(input("Distance: "))
        if team == "blue" and armed == "no":
            print("HOLD")
        elif distance < 45:
            print("ENGAGE")
        # Add the last case here
        ''',
    light='# Read team, armed and distance\n\n\n# Print HOLD, ENGAGE or TRACK\n',
    solution='''
        team = input("Team: ")
        armed = input("Armed: ")
        distance = int(input("Distance: "))
        if team == "blue" or armed == "no":
            print("HOLD")
        elif distance <= 45:
            print("ENGAGE")
        else:
            print("TRACK")''',
    hints=["There are three answers, so you need three branches. Only one of them may print.",
           "An armed instructor in blue must get HOLD. With and, both parts have to be True. Which word needs only one?",
           "Exactly 45 meters is still in range. Check your comparison sign.",
           "The last branch is else, with no condition. It prints TRACK."],
    requires=[READS],
    tests=[_word("red", "yes", 30, "ENGAGE", label="OPFOR in range"),
           _word("blue", "yes", 20, "HOLD", label="Armed instructor", tag="logical_operator"),
           _word("none", "no", 20, "HOLD", label="Unarmed role player", tag="logical_operator"),
           _word("red", "yes", 80, "TRACK", label="OPFOR out of range"),
           _word("red", "yes", 45, "ENGAGE", label="Exactly 45 meters", tag="boundary")])

LEAD = make(
    "train-2-code", "Lead the target", "13.4",
    story="Drones patrol the village. By the time a training round arrives, the drone has moved. Your sight needs to know how far ahead to aim.",
    teach="A function can read a global constant like ROUND_SPEED. Use return to hand the answer back, so the sight can use it.",
    example='''
        PACE = 2

        def walk_time(meters, stops):
            time = meters / PACE
            return time + stops

        print(walk_time(10, 3))   # 8.0''',
    task=["Keep ROUND_SPEED = 90 at the top.", "Define lead with two parameters, distance and speed.",
          "Work out the time: distance divided by ROUND_SPEED.", "Return speed times that time.", "Print lead(45, 14)."],
    guided='''
        ROUND_SPEED = 90

        def lead(distance, speed):
            time = distance / ROUND_SPEED
            print(speed * time)

        print("Aim ahead:", lead(45, 14))
        ''',
    light='ROUND_SPEED = 90\n\n# Define lead(distance, speed), then print it for 45 and 14\n',
    solution='''
        ROUND_SPEED = 90

        def lead(distance, speed):
            time = distance / ROUND_SPEED
            return speed * time

        print("Aim ahead:", lead(45, 14))''',
    hints=["Run it and look at the last line. Why does it end with None?",
           "The sight calls your function and needs the number back. Printing only shows it.",
           "The round flies for distance / ROUND_SPEED seconds. The drone moves speed meters in each of them.",
           "Replace the print inside the function with return."],
    requires=[use("def", "Defines a function", "Put the work inside a function, using def.", "no_function")],
    tests=[T(calls=[call("lead", [90, 10], 10), call("lead", [45, 14], 7), call("lead", [30, 12], 4)], label="lead() returns the meters to aim ahead"),
           T(nums=[7], label="Prints the lead for 45 and 14"),
           T(check="ns.get('ROUND_SPEED') == 90", why="Keep ROUND_SPEED = 90 outside the function.", label="ROUND_SPEED stays global")])

SHIELD = make(
    "train-3-code", "Shield timer", "14.2",
    story="The OPFOR commander's vehicle hides behind an energy shield. Your team's jammer knocks the shield out when it reaches 100% charge. You want to know when.",
    teach="A while loop repeats as long as its condition is True. Something inside the loop has to change, or it never stops.",
    example='''
        height = 10
        climbs = 0
        while height < 50:
            height = height + 15
            climbs = climbs + 1
        print(climbs)   # 3''',
    task=["Read the charge and the gain, in that order, as whole numbers.", "Start seconds at 0.",
          "While the charge is less than 100, add the gain to the charge and add 1 to seconds.", "Print the seconds."],
    guided='''
        charge = int(input("Charge: "))
        gain = int(input("Gain each second: "))
        seconds = 0
        while charge < 100:
            seconds = seconds + 1
        print("Shield down in", seconds)
        ''',
    light='# Read charge and gain\n\n\n# Count the seconds until the charge reaches 100\n',
    solution='''
        charge = int(input("Charge: "))
        gain = int(input("Gain each second: "))
        seconds = 0
        while charge < 100:
            charge = charge + gain
            seconds = seconds + 1
        print("Shield down in", seconds)''',
    hints=["Follow the charge through the loop. Does it ever change?",
           "Two things happen each second: the jammer charges, and the clock moves.",
           "Update charge inside the loop, indented the same as the seconds line.",
           "The new line adds gain to charge."],
    requires=[READS, use("while", "Uses a while loop", "Repeat the work with a while loop.")],
    tests=[T([40, 20], [3], label="Starts at 40, gains 20"), T([0, 30], [4], label="Starts at 0, gains 30"),
           T([10, 45], [2], label="Reaches exactly 100", tag="off_by_one"), T([100, 10], [0], label="Already charged", tag="loop_condition")])


def _level(n, title, blurb, goals):
    return {"id": "train-%d-game" % n, "kind": "platformer", "title": title, "blurb": blurb, "goals": goals}


TRAINING = [
    {"n": 1, "lesson": 12, "title": "Confidence course", "challenge": FRIEND_OR_FOE, "does": "Your rule labels everyone on the range: HOLD, ENGAGE or TRACK.",
     "game": _level(1, "Confidence course", "Learn to move, take cover and tag OPFOR on the morning range.",
                    ["Reach the flag at the far end.", "Tag OPFOR only when your visor says ENGAGE.", "Never tag instructors or role players."])},
    {"n": 2, "lesson": 13, "title": "Village lane", "challenge": LEAD, "does": "Your function moves the aim marker ahead of each drone.",
     "game": _level(2, "Village lane", "Cross the rooftops at dusk while drones and grenadiers try to stop you.",
                    ["Reach the flag at the far end.", "Aim at the marker ahead of a drone, not at the drone.", "Move away from grenade markers."])},
    {"n": 3, "lesson": 14, "title": "Night assault", "challenge": SHIELD, "does": "Your loop counts down to the moment the boss's shield drops.",
     "game": _level(3, "Night assault", "Fight across the airbase and take down the OPFOR commander's vehicle.",
                    ["Fight through to the OPFOR vehicle.", "Dodge until your timer hits zero and its shield drops.", "Hit the glowing dish on top. Do it three times."])},
]
