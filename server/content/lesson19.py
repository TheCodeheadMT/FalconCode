"""Lesson 19: writing for loops."""
from .kit import READS, T, make, trap, use

TITLE = "For loops"
OBJECTIVES = {
    "19.1": "Generate a sequence with range()",
    "19.2": "Loop over a list directly",
    "19.3": "Build a total, count, minimum or maximum in a for loop",
    "19.4": "Build rows and columns with nested loops",
}
_for = use("for", "Uses a for loop", "Repeat the work with a for loop.")
_range = use("range()", "Uses range()", "Generate the numbers with range().")
_nested = use("nested for", "Uses a loop inside a loop", "Put one for loop inside another.", "nested_ranges")

AIR = [
    make("air-19-1", "Distance markers", "19.1",
         story="Paint a marker every 500 feet along the runway, from the start all the way to the end.",
         teach="A for loop runs once for each value in a sequence. range(start, stop, step) makes that sequence. It begins at start, counts by step, and ends before it reaches stop. To include the last value, write stop + 1.",
         example="""
             for n in range(10, 31, 10):
                 print(n)     # 10, then 20, then 30
         """,
         task=["Read the runway length in feet, a multiple of 500.", "Print the distance of every marker: 0, 500, 1000 and so on, up to and including the full length."],
         guided="""
             length = int(input("Length: "))

             for marker in range(0, length, 500):
                 print(marker)
         """,
         light="""
             length = int(input("Length: "))

             # Print every marker, from 0 to the full length
         """,
         hints=["Run it with 2000. Which marker is missing?",
                "range() stops before it reaches the stop value.",
                "The stop value has to be a little past the last number you want.",
                "Use length + 1 as the stop value."],
         tests=[T([2000], seq=[0, 500, 1000, 1500, 2000], label="2000 feet"), T([1000], seq=[0, 500, 1000], label="1000 feet")],
         requires=[READS, _for, _range],
         solution="""
             length = int(input("Length: "))

             for marker in range(0, length + 1, 500):
                 print(marker)
         """),
    make("air-19-2", "Low tanks", "19.2",
         story="Five tanks are on the flight line. The fuel crew only needs to hear about the low ones.",
         teach="for item in my_list gives you each value in turn, with no index to manage. Put an if inside the loop to act on only some of the values.",
         example="""
             ages = [15, 21, 18]
             for age in ages:
                 if age >= 18:
                     print(age)     # 21, then 18
         """,
         task=["Make a list named tanks that holds 800, 2400, 650, 3100 and 990, in that order.", "Read a limit, a whole number.", "Print every tank value that is below the limit, and nothing else."],
         guided="""
             limit = int(input("Limit: "))
             tanks = [800, 2400, 650, 3100, 990]

             for tank in tanks:
                 print(tank)
         """,
         light="""
             limit = int(input("Limit: "))
             tanks = [800, 2400, 650, 3100, 990]

             # Print only the tanks below the limit
         """,
         hints=["Run it. Every tank prints. Which ones should?",
                "Each time around the loop, tank holds one value. Test it before you print it.",
                "You need an if inside the loop.",
                "Write if tank < limit: and indent the print under it."],
         tests=[T([1000], seq=[800, 650, 990], label="Limit 1000", tag="loop_filter"), T([800], seq=[650], label="Limit 800", tag="loop_filter")],
         requires=[READS, _for, use("if", "Uses if inside the loop", "Use if to pick the values that matter.", "loop_filter")],
         solution="""
             limit = int(input("Limit: "))
             tanks = [800, 2400, 650, 3100, 990]

             for tank in tanks:
                 if tank < limit:
                     print(tank)
         """),
    make("air-19-3", "Route total", "19.3",
         story="A mission has several legs. The planner wants the full distance, and the longest leg.",
         teach="Totals work the same way in a for loop as in a while loop. Set the total before the loop, update it inside, and print it after. When you only need to repeat a number of times, use range(count).",
         example="""
             total = 0
             for n in range(3):
                 total += 10
             print(total)     # 30
         """,
         task=["Read the number of legs.", "Use a for loop to read the miles of each leg, as whole numbers.", "After the loop, print the total miles.", "Print the longest leg."],
         guided="""
             legs = int(input("Legs: "))

             for n in range(legs):
                 total = 0
                 longest = 0
                 miles = int(input("Miles: "))
                 total += miles
                 if miles > longest:
                     longest = miles

             print("Total:", total)
             print("Longest:", longest)
         """,
         light="""
             legs = int(input("Legs: "))

             # Read each leg, then print the total and the longest
         """,
         hints=["Run it and look at Memory. How did total change?",
                "Every line inside the loop runs again for each leg, including the two that set 0.",
                "Something you want to do only once belongs before the loop.",
                "Move total = 0 and longest = 0 above the for line."],
         tests=[T([3, 100, 250, 80], [430, 250], label="3 legs", tag="accumulator_reset"), T([2, 60, 40], [100, 60], label="2 legs", tag="accumulator_reset")],
         requires=[READS, _for, _range],
         solution="""
             legs = int(input("Legs: "))
             total = 0
             longest = 0

             for n in range(legs):
                 miles = int(input("Miles: "))
                 total += miles
                 if miles > longest:
                     longest = miles

             print("Total:", total)
             print("Longest:", longest)
         """),
    make("air-19-4", "Parking plan", "19.4",
         story="Draw the parking ramp from above. Every spot is a letter P, in neat rows and columns.",
         teach="A loop inside a loop builds rows and columns. The outer loop picks the row. The inner loop runs all its columns for that row. print(x, end=\" \") stays on the same line, and an empty print() ends the line.",
         example="""
             for row in range(2):
                 for col in range(3):
                     print("*", end=" ")
                 print()
             # * * *
             # * * *
         """,
         task=["Read the number of rows, then the number of columns.", "Print a grid of the letter P with that many rows and columns.", "Leave a space between the letters."],
         guided="""
             rows = int(input("Rows: "))
             cols = int(input("Columns: "))

             for row in range(rows):
                 for col in range(cols):
                     print("P", end=" ")
         """,
         light="""
             rows = int(input("Rows: "))
             cols = int(input("Columns: "))

             # Print the grid with a loop inside a loop
         """,
         hints=["Run it. All the letters are there, but on one line.",
                "Something has to end the line each time a row is done.",
                "An empty print() ends the line. Should it run once per letter, or once per row?",
                "Add print() after the inner loop. Line it up with the inner for."],
         tests=[T([2, 4], lines=["P P P P", "P P P P"], label="2 rows, 4 columns"), T([3, 2], lines=["P P", "P P", "P P"], label="3 rows, 2 columns")],
         requires=[READS, _nested],
         solution="""
             rows = int(input("Rows: "))
             cols = int(input("Columns: "))

             for row in range(rows):
                 for col in range(cols):
                     print("P", end=" ")
                 print()
         """),
]

SPACE = [
    make("space-19-1", "Step down", "19.1",
         story="The satellite lowers its orbit 20 kilometers at a time until it reaches 400. Print every altitude on the way.",
         teach="range() can count down. Give it a negative step, and a stop value just below the last number you want.",
         example="""
             for n in range(5, 0, -1):
                 print(n)     # 5, 4, 3, 2, 1
         """,
         task=["Read the starting altitude, a multiple of 20 above 400.", "Print every altitude from there down to 400, by 20s. Include 400."],
         guided="""
             start = int(input("Start: "))

             for altitude in range(start, 400, 20):
                 print(altitude)
         """,
         light="""
             start = int(input("Start: "))

             # Count down to 400 by 20s
         """,
         hints=["Run it with 460. Nothing prints, because a positive step can't get from 460 down to 400.",
                "To count down, the step has to be negative.",
                "Fix the step and run it again. Which altitude is missing now?",
                "range() stops before the stop value, so use 399 to include 400."],
         tests=[T([460], seq=[460, 440, 420, 400], label="From 460", tag="range_step"), T([420], seq=[420, 400], label="From 420", tag="range_step")],
         requires=[READS, _for, _range],
         solution="""
             start = int(input("Start: "))

             for altitude in range(start, 399, -20):
                 print(altitude)
         """),
    make("space-19-2", "Roll call", "19.2",
         story="Ground control calls every satellite by name, once a day. One has just joined the network.",
         teach="In for item in my_list, the name after for is a new variable. It holds one value from the list each time around. Use that variable inside the loop, not the whole list.",
         example="""
             pets = ["cat", "dog"]
             for pet in pets:
                 print("Hello", pet)     # Hello cat, then Hello dog
         """,
         task=["Make a list named names that holds \"Ember\", \"Slate\" and \"Tide\".", "Read one more name, and append it.", "For each name, print CALLING, a space, then that name.", "After the loop, print DONE once."],
         guided="""
             new = input("New satellite: ")
             names = ["Ember", "Slate", "Tide"]
             names.append(new)

             for name in names:
                 print("CALLING", names)
             print("DONE")
         """,
         light="""
             new = input("New satellite: ")

             # Build the list, call each name, then print DONE
         """,
         hints=["Run it. What prints on each line, and what should?",
                "names is the whole list. Which variable holds just one of them?",
                "The variable after for changes each time around.",
                "Print name, not names."],
         tests=[T(["Drift"], lines=["CALLING Ember", "CALLING Slate", "CALLING Tide", "CALLING Drift", "DONE"], label="Drift joins", tag="loop_item"),
                T(["Vale"], lines=["CALLING Ember", "CALLING Slate", "CALLING Tide", "CALLING Vale", "DONE"], label="Vale joins", tag="loop_item")],
         requires=[READS, _for],
         solution="""
             new = input("New satellite: ")
             names = ["Ember", "Slate", "Tide"]
             names.append(new)

             for name in names:
                 print("CALLING", name)
             print("DONE")
         """),
    make("space-19-3", "Coldest panel", "19.3",
         story="Each solar panel reports a temperature. Find the coldest one, and the average of them all.",
         teach="To find a minimum, start with the first value in the list and replace it whenever a lower one turns up. If you start at 0, no positive number can ever beat it.",
         example="""
             prices = [7, 4, 9]
             cheapest = prices[0]
             for price in prices:
                 if price < cheapest:
                     cheapest = price
             print(cheapest)     # 4
         """,
         task=["Make a list named temps that holds 31, 18, 25 and 22.", "Read one more temperature, a whole number, and append it.", "Use a for loop to find the lowest temperature and the total. Don't use min() or sum().", "Print the lowest, then the average."],
         guided="""
             latest = int(input("Temperature: "))
             temps = [31, 18, 25, 22]
             temps.append(latest)

             lowest = 0
             total = 0
             for temp in temps:
                 total += temp
                 if temp < lowest:
                     lowest = temp

             print("Lowest:", lowest)
             print("Average:", total / len(temps))
         """,
         light="""
             latest = int(input("Temperature: "))
             temps = [31, 18, 25, 22]
             temps.append(latest)

             # Find the lowest and the average with a for loop
         """,
         hints=["Run it. The lowest is 0, but no panel is that cold. Where did 0 come from?",
                "None of the temperatures is below 0, so the if never runs.",
                "Start with a real value from the list.",
                "Set lowest to temps[0] before the loop."],
         tests=[T([14], [14, 22], label="Latest is coldest", check="0 not in nums", why="The lowest should be a real temperature from the list.", tag="bad_start"), T([29], [18, 25], label="Coldest is second", tag="bad_start")],
         requires=[READS, _for],
         solution="""
             latest = int(input("Temperature: "))
             temps = [31, 18, 25, 22]
             temps.append(latest)

             lowest = temps[0]
             total = 0
             for temp in temps:
                 total += temp
                 if temp < lowest:
                     lowest = temp

             print("Lowest:", lowest)
             print("Average:", total / len(temps))
         """),
    make("space-19-4", "Solar wall", "19.4",
         story="The solar wall is a grid of panels. The repair drone needs a map with every panel's number on it.",
         teach="The inner loop runs completely for every trip of the outer loop. With 3 rows and 5 columns, the inside runs 15 times. The outer range counts rows, and the inner range counts columns.",
         example="""
             for row in range(2):
                 for col in range(3):
                     print(row + col, end=" ")
                 print()
             # 0 1 2
             # 1 2 3
         """,
         task=["Read the number of rows, then the number of columns.", "Print a grid with that many rows and columns.", "In each spot, print row * cols + col, with both counts starting at 0."],
         guided="""
             rows = int(input("Rows: "))
             cols = int(input("Columns: "))

             for row in range(cols):
                 for col in range(rows):
                     print(row * cols + col, end=" ")
                 print()
         """,
         light="""
             rows = int(input("Rows: "))
             cols = int(input("Columns: "))

             # Print the panel numbers in rows and columns
         """,
         hints=["Run it with 2 rows and 3 columns. How many rows do you get?",
                "The outer loop decides how many lines print.",
                "The outer loop counts rows and the inner loop counts columns. Are they the right way around?",
                "Swap rows and cols in the two range() calls."],
         tests=[T([2, 3], lines=["0 1 2", "3 4 5"], label="2 rows, 3 columns", tag="nested_ranges"), T([3, 4], lines=["0 1 2 3", "4 5 6 7", "8 9 10 11"], label="3 rows, 4 columns", tag="nested_ranges")],
         requires=[READS, _nested],
         solution="""
             rows = int(input("Rows: "))
             cols = int(input("Columns: "))

             for row in range(rows):
                 for col in range(cols):
                     print(row * cols + col, end=" ")
                 print()
         """),
]

CYBER = [
    make("cyber-19-1", "Every fifth port", "19.1",
         story="Checking every port is slow. A sample is quicker, so check the first port, then skip ahead by a fixed gap.",
         teach="range(stop) counts from 0. range(start, stop) begins where you say. range(start, stop, step) also skips ahead by step. The stop value itself is never included.",
         example="""
             for n in range(4, 13, 4):
                 print(n)     # 4, 8, 12
         """,
         task=["Read the first port, the last port and the gap, all whole numbers.", "Print the first port, then keep adding the gap, up to and including the last port."],
         guided="""
             first = int(input("First: "))
             last = int(input("Last: "))
             gap = int(input("Gap: "))

             for port in range(last):
                 print(port)
         """,
         light="""
             first = int(input("First: "))
             last = int(input("Last: "))
             gap = int(input("Gap: "))

             # Print the ports to check
         """,
         hints=["Run it. The count starts at 0 and goes up by 1. What should it do?",
                "range() can take three values: start, stop and step.",
                "The last port has to be included, so the stop value must be past it.",
                "Use range(first, last + 1, gap)."],
         tests=[T([20, 35, 5], seq=[20, 25, 30, 35], label="20 to 35 by 5", tag="range_args"), T([80, 82, 1], seq=[80, 81, 82], label="80 to 82 by 1", tag="range_args")],
         requires=[READS, _for, _range],
         solution="""
             first = int(input("First: "))
             last = int(input("Last: "))
             gap = int(input("Gap: "))

             for port in range(first, last + 1, gap):
                 print(port)
         """),
    make("cyber-19-2", "Skip one", "19.2",
         story="Four ports are open on the practice server. One is approved, so the scan should leave it alone.",
         teach="In for item in my_list, item is already the value. You don't need my_list[item]. An index is only useful when you loop over range(len(my_list)).",
         example="""
             sizes = [40, 75]
             for size in sizes:
                 print(size)     # 40, then 75
         """,
         task=["Make a list named ports that holds 22, 80, 443 and 8080, in that order.", "Read the approved port, a whole number.", "Print every port except the approved one."],
         guided="""
             approved = int(input("Approved port: "))
             ports = [22, 80, 443, 8080]

             for port in ports:
                 if ports[port] != approved:
                     print(ports[port])
         """,
         light="""
             approved = int(input("Approved port: "))
             ports = [22, 80, 443, 8080]

             # Print every port except the approved one
         """,
         hints=["Read the error. What is port the first time around the loop?",
                "port is 22, so ports[port] asks for the value at index 22.",
                "The loop already hands you the value. No index is needed.",
                "Replace ports[port] with port in both places."],
         tests=[T([80], seq=[22, 443, 8080], label="80 is approved"), T([8080], seq=[22, 80, 443], label="8080 is approved")],
         requires=[READS, _for, use("if", "Uses if inside the loop", "Use if to skip the approved port.", "loop_filter")],
         solution="""
             approved = int(input("Approved port: "))
             ports = [22, 80, 443, 8080]

             for port in ports:
                 if port != approved:
                     print(port)
         """),
    make("cyber-19-3", "Count the failures", "19.3",
         story="The login log is a list of results. Work out how many failed, and what share of the total that is.",
         teach="To count matches, start a counter at 0 before the loop. Inside the loop, add 1 to it with += when a value matches.",
         example="""
             votes = ["yes", "no", "yes"]
             count = 0
             for vote in votes:
                 if vote == "yes":
                     count += 1
             print(count)     # 2
         """,
         task=["Make a list named results that holds \"fail\", \"ok\", \"fail\" and \"ok\".", "Read one more result, and append it.", "Use a for loop to count how many are \"fail\". Print the count.", "Print the percent that failed, which is count / len(results) * 100."],
         guided="""
             latest = input("Latest result: ")
             results = ["fail", "ok", "fail", "ok"]
             results.append(latest)

             count = 0
             for result in results:
                 if result == "fail":
                     count = 1

             print("Failed:", count)
             print("Percent:", count / len(results) * 100)
         """,
         light="""
             latest = input("Latest result: ")
             results = ["fail", "ok", "fail", "ok"]
             results.append(latest)

             # Count the failures, then print the count and the percent
         """,
         hints=["Run it and look at Memory. How far does count get?",
                "count = 1 sets it to 1 every time. It never goes higher.",
                "You want to add 1 to whatever is already there.",
                "Use count += 1."],
         tests=[T(["fail"], [3, 60], label="One more failure", traps=[trap(20, "compound", "count = 1 sets it to 1 again each time. Use += to add 1.")]), T(["ok"], [2, 40], label="One more success", traps=[trap(20, "compound", "count = 1 sets it to 1 again each time. Use += to add 1.")])],
         requires=[READS, _for, use("if", "Uses if inside the loop", "Use if to pick out the failures.", "loop_filter")],
         solution="""
             latest = input("Latest result: ")
             results = ["fail", "ok", "fail", "ok"]
             results.append(latest)

             count = 0
             for result in results:
                 if result == "fail":
                     count += 1

             print("Failed:", count)
             print("Percent:", count / len(results) * 100)
         """),
    make("cyber-19-4", "How many tries?", "19.4",
         story="A lock has two dials. Work out how long it would take to try every setting, and you'll see why longer passwords are safer.",
         teach="A line in the inner loop runs once for every pair of row and column. A line in the outer loop runs only once per row. Where you put a line decides how often it runs.",
         example="""
             steps = 0
             for a in range(2):
                 for b in range(5):
                     steps += 1
             print(steps)     # 10, from 2 * 5
         """,
         task=["Read how many settings the first dial has, then how many the second has.", "Print every pair, such as 0 0, then 0 1, with one pair on each line. Both dials start at 0.", "After the loops, print the number of tries on its own line."],
         guided="""
             first = int(input("First dial: "))
             second = int(input("Second dial: "))

             tries = 0
             for a in range(first):
                 tries += 1
                 for b in range(second):
                     print(a, b)

             print(tries)
         """,
         light="""
             first = int(input("First dial: "))
             second = int(input("Second dial: "))

             # Print every pair, then the number of tries
         """,
         hints=["Run it with 2 and 3. Count the pairs, then compare with the number at the end.",
                "tries goes up once per setting of the first dial. It should go up once per pair.",
                "Which loop runs once for every pair?",
                "Move tries += 1 into the inner loop, next to the print."],
         tests=[T([2, 3], lines=["0 0", "0 1", "0 2", "1 0", "1 1", "1 2", "6"], label="2 by 3", tag="nested_count"), T([3, 1], lines=["0 0", "1 0", "2 0", "3"], label="3 by 1", tag="nested_count")],
         requires=[READS, _nested],
         solution="""
             first = int(input("First dial: "))
             second = int(input("Second dial: "))

             tries = 0
             for a in range(first):
                 for b in range(second):
                     print(a, b)
                     tries += 1

             print(tries)
         """),
]


def _strip(title, text, size, picks, solution, start):
    return {"title": title, "text": text, "shape": [size], "want": [[n] for n in picks], "start": start, "solution": solution}


def _grid(title, text, shape, rows, cols, solution, start):
    return {"title": title, "text": text, "shape": shape, "want": [[r, c] for r in rows for c in cols], "start": start, "solution": solution}


_ONE = "for n in range(1):\n    light(n)\n"
_TWO = "for row in range(1):\n    for col in range(1):\n        light(row, col)\n"


def _lights(what, first, step, down, grid):
    """Four rounds: from 0, with a step, counting down, then a grid."""
    a, b, s = step
    x, y, d = down
    top, left, rows, cols = grid
    return [
        _strip("Straight count", f"Turn on {what} 0 to {first - 1}, in order.", 12, range(first), f"for n in range({first}):\n    light(n)", _ONE),
        _strip("Skip ahead", f"Turn on {what} {', '.join(map(str, range(a, b + 1, s)))}, in order.", 12, range(a, b + 1, s), f"for n in range({a}, {b + 1}, {s}):\n    light(n)", _ONE),
        {**_strip("Count down", f"Turn on {what} {', '.join(map(str, range(x, y - 1, -d)))}, in that order.", 12, range(x, y - 1, -d), f"for n in range({x}, {y - 1}, -{d}):\n    light(n)", _ONE), "step": True},
        _grid("Rows and columns", f"Turn on every marked spot. Go row by row, from left to right. Rows {top} to {top + rows - 1}, columns {left} to {left + cols - 1}.", [5, 7], range(top, top + rows), range(left, left + cols),
              f"for row in range({top}, {top + rows}):\n    for col in range({left}, {left + cols}):\n        light(row, col)", _TWO),
    ]


_BLURB = "Write a for loop that turns on the marked lights in the right order. Each round needs a different range()."
GAMES = {
    "air": {"id": "air-19-game", "kind": "lights", "title": "Runway lights", "theme": "air", "blurb": _BLURB, "rounds": _lights("lights", 8, (2, 11, 3), (9, 1, 2), (1, 2, 3, 4))},
    "space": {"id": "space-19-game", "kind": "lights", "title": "Solar array", "theme": "space", "blurb": _BLURB, "rounds": _lights("panels", 10, (1, 9, 2), (11, 2, 3), (0, 1, 4, 3))},
    "cyber": {"id": "cyber-19-game", "kind": "lights", "title": "Port board", "theme": "cyber", "blurb": _BLURB, "rounds": _lights("ports", 7, (3, 11, 4), (10, 0, 2), (2, 0, 2, 6))},
}
