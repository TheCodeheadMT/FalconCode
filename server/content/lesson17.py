"""Lesson 17: lists and 2D lists."""
from .kit import READS, T, make, said, trap, use

TITLE = "Lists"
OBJECTIVES = {
    "17.1": "Explain what a list is and why it beats many separate variables",
    "17.2": "Read list and string indexes",
    "17.3": "Trace append, pop, remove, len, min, max and sum",
    "17.4": "Read a 2D list with a row and a column",
}
_index = use("[]", "Uses an index", "Pick the value out of the list with square brackets.")

AIR = [
    make("air-17-1", "Fuel pod check", "17.2",
         story="The crew chief calls the pods 1, 2, 3 and 4. Python starts counting at 0, so somebody has to translate.",
         teach="A list keeps many values, in order, under one name. Each value has an index, and the first index is 0. So the first value is my_list[0] and the second is my_list[1].",
         example="""
             colors = ["red", "green", "blue"]
             print(colors[0])   # red
             print(colors[2])   # blue
         """,
         task=["Make a list named pods that holds 4200, 3900, 5100 and 4700, in that order.", "Read a pod number from 1 to 4, the way the crew counts.", "Print the fuel in that pod."],
         guided="""
             number = int(input("Pod number: "))
             pods = [4200, 3900, 5100, 4700]

             print("Fuel:", pods[number])
         """,
         light="""
             number = int(input("Pod number: "))

             # Make the list, then print the fuel in that pod
         """,
         hints=["Run it with pod 1. The crew expects 4200. Which value do you get?",
                "The first value in a list has index 0, not 1.",
                "The index is always one less than the number the crew uses.",
                "Subtract 1 inside the square brackets."],
         tests=[T([1], [4200], label="Pod 1", traps=[trap(3900, "index_base", "That is the second pod. The first value has index 0, so subtract 1.")]), T([3], [5100], label="Pod 3")],
         requires=[READS, _index],
         solution="""
             number = int(input("Pod number: "))
             pods = [4200, 3900, 5100, 4700]

             print("Fuel:", pods[number - 1])
         """),
    make("air-17-2", "Load plan", "17.3",
         story="The load plan changes right before takeoff. One item goes on, and one comes off.",
         teach="append() adds a value to the end of a list. remove() takes out a value you name. Both change the list itself, and neither one gives you a new list back.",
         example="""
             snacks = ["chips", "fruit"]
             snacks.append("water")
             snacks.remove("chips")
             print(snacks)        # ['fruit', 'water']
             print(len(snacks))   # 2
         """,
         task=["Make a list named load that holds \"fuel\", \"flares\" and \"radios\".", "Read one more item, and append it.", "Remove \"flares\".", "Print the list, then print how many items it has."],
         guided="""
             item = input("Add: ")
             load = ["fuel", "flares", "radios"]

             load = load.append(item)
             load.remove("flares")

             print(load)
             print("Items:", len(load))
         """,
         light="""
             item = input("Add: ")

             # Make the list, change it, then print it and its length
         """,
         hints=["Run it and read the error. What does load hold when remove() runs?",
                "append() changes the list and gives back None.",
                "load = load.append(item) replaces your list with that None.",
                "Write load.append(item) on its own, with nothing to the left of it."],
         tests=[T(["water"], [3], ["fuel", "radios", "water"], label="Add water", tol=0.001, check="'flares' not in printed", why="flares should be gone from the list."),
                T(["maps"], [3], ["radios", "maps"], label="Add maps", tol=0.001)],
         requires=[READS, use("append()", "Uses append()", "Add the item with append()."), use("remove()", "Uses remove()", "Take out flares with remove().")],
         solution="""
             item = input("Add: ")
             load = ["fuel", "flares", "radios"]

             load.append(item)
             load.remove("flares")

             print(load)
             print("Items:", len(load))
         """),
    make("air-17-3", "Fuel report", "17.3",
         story="Four jets have reported their fuel. A fifth just landed, and the report should include it.",
         teach="len() counts the values in a list, sum() adds them up, and max() and min() find the largest and smallest. The average is sum(my_list) / len(my_list), and it stays right when the list grows.",
         example="""
             scores = [80, 90, 100]
             print(max(scores))                  # 100
             print(sum(scores) / len(scores))    # 90.0
         """,
         task=["Make a list named fuel that holds 3000, 5000, 4000 and 6000.", "Read one more fuel reading, a whole number, and append it.", "Print the average of all five.", "Print the highest."],
         guided="""
             latest = int(input("Fifth jet: "))
             fuel = [3000, 5000, 4000, 6000]
             fuel.append(latest)

             print("Average:", sum(fuel) / 4)
             print("Highest:", max(fuel))
         """,
         light="""
             latest = int(input("Fifth jet: "))

             # Build the list, then print its average and its highest value
         """,
         hints=["Work out the average for 2000 by hand. How many readings are there?",
                "The list grew to five values, but the code still divides by 4.",
                "Ask Python how long the list is, so you never have to count.",
                "Divide by len(fuel)."],
         tests=[T([2000], [4000, 6000], label="Fifth jet has 2000", traps=[trap(5000, "list_length", "You divided by 4, but the list holds 5 values now. Use len().")]), T([7000], [5000, 7000], label="Fifth jet has 7000")],
         requires=[READS, use("sum()", "Uses sum()", "Add the list up with sum()."), use("len()", "Uses len()", "Count the list with len().", "list_length")],
         solution="""
             latest = int(input("Fifth jet: "))
             fuel = [3000, 5000, 4000, 6000]
             fuel.append(latest)

             print("Average:", sum(fuel) / len(fuel))
             print("Highest:", max(fuel))
         """),
    make("air-17-4", "Fleet table", "17.4",
         story="The fleet status board is a table. Each row is a jet, and each column is one fact about it.",
         teach="A 2D list is a list of rows, and each row is a list too. table[row][column] picks one value. The row always comes first, and both start at 0.",
         example="""
             seats = [["Ann", "Bo"],
                      ["Cy", "Di"]]
             print(seats[1][0])   # Cy: row 1, column 0
         """,
         task=["Keep the table named fleet. Its columns are fuel, missiles and flight hours.", "Read a row number from 0 to 2.", "Print the fuel for that row.", "Print the flight hours for that row."],
         guided="""
             row = int(input("Row: "))
             fleet = [[4200, 2, 310],
                      [3900, 4, 125],
                      [5100, 6, 840]]

             print("Fuel:", fleet[0][row])
             print("Hours:", fleet[2][row])
         """,
         light="""
             row = int(input("Row: "))
             fleet = [[4200, 2, 310],
                      [3900, 4, 125],
                      [5100, 6, 840]]

             # Print the fuel and the flight hours for that row
         """,
         hints=["Run it with row 1. The answers should be 3900 and 125.",
                "The first brackets pick the row. The second brackets pick the column.",
                "The code has them the other way around.",
                "Fuel is column 0 and hours is column 2, so start with fleet[row]."],
         tests=[T([1], [3900, 125], label="Row 1", tag="row_col"), T([2], [5100, 840], label="Row 2", tag="row_col")],
         requires=[READS, use("[][]", "Uses a row and a column", "Pick the value with table[row][column].", "row_col")],
         solution="""
             row = int(input("Row: "))
             fleet = [[4200, 2, 310],
                      [3900, 4, 125],
                      [5100, 6, 840]]

             print("Fuel:", fleet[row][0])
             print("Hours:", fleet[row][2])
         """),
]

SPACE = [
    make("space-17-1", "Satellite codes", "17.2",
         story="Every satellite code hides two facts. The first character is the orbit type, and the third is the sensor.",
         teach="Strings use indexes just like lists do, because both are values in order. The first character of a string is at index 0.",
         example="""
             word = "ROCKET"
             print(word[0])   # R
             print(word[1])   # O
         """,
         task=["Read a satellite code.", "Print its first character.", "Print its third character."],
         guided="""
             code = input("Code: ")

             print(code[1])
             print(code[3])
         """,
         light="""
             code = input("Code: ")

             # Print the first and the third characters
         """,
         hints=["Try the code LXR42. The answers should be L and R.",
                "Number the characters under the code, starting from 0.",
                "The first character has index 0. Which index does the third one have?",
                "Use code[0] and code[2]."],
         tests=[T(["LXR42"], text=["L", "R"], label="LXR42", check="'L' in words and 'R' in words", why="Expected L and R.", tag="index_base"),
                T(["GQT77"], text=["G", "T"], label="GQT77", check="'G' in words and 'T' in words and 'Q' not in words", why="Expected G and T.", tag="index_base")],
         requires=[READS, _index],
         solution="""
             code = input("Code: ")

             print(code[0])
             print(code[2])
         """),
    make("space-17-2", "Command queue", "17.3",
         story="Commands wait in line, and the satellite always runs the oldest one first.",
         teach="pop() takes a value out of a list and hands it to you. pop() with nothing inside takes the last value. pop(0) takes the first.",
         example="""
             line = ["Ann", "Bo", "Cy"]
             person = line.pop(0)
             print(person)   # Ann
             print(line)     # ['Bo', 'Cy']
         """,
         task=["Make a list named queue that holds \"deploy\", \"spin\" and \"scan\".", "Read a new command, and append it.", "Take the first command out of the list with pop().", "Print that command, then print how many are still waiting."],
         guided="""
             new = input("New command: ")
             queue = ["deploy", "spin", "scan"]
             queue.append(new)

             command = queue.pop()
             print("Running:", command)
             print("Waiting:", len(queue))
         """,
         light="""
             new = input("New command: ")

             # Build the queue, then run the first command in it
         """,
         hints=["Run it. Which command comes out, and which one has waited the longest?",
                "pop() with nothing inside takes the last value.",
                "The oldest command is the first one in the list.",
                "Put the index of the first value inside pop( )."],
         tests=[T(["dock"], [3], ["deploy"], label="Add dock", tol=0.001, traps=[said("dock", "list_method", "That is the newest command. pop() takes the last value, and pop(0) takes the first.")]), T(["point"], [3], ["deploy"], label="Add point", tol=0.001)],
         requires=[READS, use("append()", "Uses append()", "Add the command with append()."), use("pop()", "Uses pop()", "Take the command out with pop().")],
         solution="""
             new = input("New command: ")
             queue = ["deploy", "spin", "scan"]
             queue.append(new)

             command = queue.pop(0)
             print("Running:", command)
             print("Waiting:", len(queue))
         """),
    make("space-17-3", "Battery health", "17.3",
         story="Mission control wants the weakest battery and the average charge, with the newest reading included.",
         teach="len(), min(), max() and sum() are functions, so the list goes inside the parentheses. append() is different. It belongs to the list, so it comes after a dot.",
         example="""
             temps = [12, 8, 10]
             temps.append(14)
             print(min(temps))                 # 8
             print(sum(temps) / len(temps))    # 11.0
         """,
         task=["Make a list named charge that holds 90, 70, 80 and 60.", "Read one more reading, a whole number, and append it.", "Print the lowest charge.", "Print the average charge."],
         guided="""
             latest = int(input("New reading: "))
             charge = [90, 70, 80, 60]
             charge.append(latest)

             print("Lowest:", min(charge))
             print("Average:", charge.sum() / charge.len())
         """,
         light="""
             latest = int(input("New reading: "))

             # Build the list, then print its lowest value and its average
         """,
         hints=["Read the error. Which word does it say a list doesn't have?",
                "min(charge) works. Compare how that line is written with the next one.",
                "sum and len are functions. The list goes inside their parentheses.",
                "Write sum(charge) / len(charge)."],
         tests=[T([50], [50, 70], label="New reading 50"), T([100], [60, 80], label="New reading 100")],
         requires=[READS, use("min()", "Uses min()", "Find the lowest with min()."), use("len()", "Uses len()", "Count the list with len().", "list_length")],
         solution="""
             latest = int(input("New reading: "))
             charge = [90, 70, 80, 60]
             charge.append(latest)

             print("Lowest:", min(charge))
             print("Average:", sum(charge) / len(charge))
         """),
    make("space-17-4", "Star map", "17.4",
         story="The star camera sends its picture as a grid of brightness values. Find one spot, then add up its whole row.",
         teach="grid[row] gives you a whole row, which is a list. grid[row][column] gives you one value. Each index has its own pair of brackets.",
         example="""
             grid = [[1, 2, 3],
                     [4, 5, 6]]
             print(grid[1][2])     # 6
             print(sum(grid[0]))   # 6, from 1 + 2 + 3
         """,
         task=["Keep the grid named sky.", "Read a row number, then a column number. Both start at 0.", "Print the value in that spot.", "Print the total of that whole row."],
         guided="""
             row = int(input("Row: "))
             col = int(input("Column: "))
             sky = [[12, 40, 7],
                    [90, 15, 33],
                    [5, 61, 28]]

             print("Spot:", sky[row, col])
             print("Row total:", sum(sky[row]))
         """,
         light="""
             row = int(input("Row: "))
             col = int(input("Column: "))
             sky = [[12, 40, 7],
                    [90, 15, 33],
                    [5, 61, 28]]

             # Print the value in that spot, then the total of that row
         """,
         hints=["Read the error. It says the index is a tuple, which is what a comma makes.",
                "The last line works. sky[row] is a list with three values.",
                "To pick one value from that row, add a second pair of brackets.",
                "Write sky[row][col]."],
         tests=[T([1, 0], [90, 138], label="Row 1, column 0"), T([2, 1], [61, 94], label="Row 2, column 1", traps=[trap(33, "row_col", "The row comes first, then the column.")])],
         requires=[READS, use("[][]", "Uses a row and a column", "Pick the value with grid[row][column].", "table_index")],
         solution="""
             row = int(input("Row: "))
             col = int(input("Column: "))
             sky = [[12, 40, 7],
                    [90, 15, 33],
                    [5, 61, 28]]

             print("Spot:", sky[row][col])
             print("Row total:", sum(sky[row]))
         """),
]

CYBER = [
    make("cyber-17-1", "One name, four counts", "17.1",
         story="The monitor counts requests four times a day. Four separate variables were fine at first, but nobody wants to write four hundred.",
         teach="A data structure keeps related values together under one name. A list is a data structure that keeps them in order. One list can hold any number of values, and len(), sum() and max() work on all of them at once.",
         example="""
             first = 5
             second = 9
             scores = [first, second]
             print(sum(scores))   # 14
         """,
         task=["Read four request counts, all whole numbers.", "Put them in one list named requests.", "Use the list to print the total, then the highest count."],
         guided="""
             r1 = int(input("Count 1: "))
             r2 = int(input("Count 2: "))
             r3 = int(input("Count 3: "))
             r4 = int(input("Count 4: "))

             requests = r1 + r2 + r3 + r4

             print("Total:", sum(requests))
             print("Highest:", max(requests))
         """,
         light="""
             r1 = int(input("Count 1: "))
             r2 = int(input("Count 2: "))
             r3 = int(input("Count 3: "))
             r4 = int(input("Count 4: "))

             # Make one list, then print its total and its highest value
         """,
         hints=["Run it and look at Memory. What type is requests?",
                "Adding the four counts gives one number. sum() needs a list.",
                "A list is written with square brackets, with commas between the values.",
                "Put r1, r2, r3 and r4 inside [ ]."],
         tests=[T([40, 75, 20, 65], [200, 75], label="Highest is second", vars={"requests": "list"}), T([5, 6, 7, 8], [26, 8], label="Highest is last", vars={"requests": "list"})],
         requires=[READS, use("sum()", "Uses sum()", "Add the list up with sum()."), use("max()", "Uses max()", "Find the highest with max().")],
         solution="""
             r1 = int(input("Count 1: "))
             r2 = int(input("Count 2: "))
             r3 = int(input("Count 3: "))
             r4 = int(input("Count 4: "))

             requests = [r1, r2, r3, r4]

             print("Total:", sum(requests))
             print("Highest:", max(requests))
         """),
    make("cyber-17-2", "Block list", "17.3",
         story="One machine is cleared to come back online. Another has started acting strangely, so it goes on the block list.",
         teach="remove() takes out a value you name. pop() takes out whatever is at an index you give. Pick the one that matches what you know.",
         example="""
             pets = ["cat", "dog", "fish"]
             pets.remove("dog")
             print(pets)        # ['cat', 'fish']
             pets.pop(0)
             print(pets)        # ['fish']
         """,
         task=["Make a list named blocked that holds \"kiosk\", \"printer\" and \"camera\".", "Read the name of a machine to clear, and take it out of the list.", "Read the name of a machine to block, and append it.", "Print the list, then print how many machines are blocked."],
         guided="""
             clear = input("Clear: ")
             block = input("Block: ")
             blocked = ["kiosk", "printer", "camera"]

             blocked.pop(clear)
             blocked.append(block)

             print(blocked)
             print("Blocked:", len(blocked))
         """,
         light="""
             clear = input("Clear: ")
             block = input("Block: ")

             # Make the list, change it, then print it and its length
         """,
         hints=["Read the error. What does pop() want inside its parentheses?",
                "pop() needs an index, but clear holds a name.",
                "Another list method takes out a value by name.",
                "Change pop to remove."],
         tests=[T(["printer", "laptop"], [3], ["kiosk", "camera", "laptop"], label="Clear printer", tol=0.001, check="'printer' not in printed", why="printer should be gone from the list."),
                T(["kiosk", "router"], [3], ["printer", "camera", "router"], label="Clear kiosk", tol=0.001, check="'kiosk' not in printed", why="kiosk should be gone from the list.")],
         requires=[READS, use("append()", "Uses append()", "Add the machine with append().")],
         solution="""
             clear = input("Clear: ")
             block = input("Block: ")
             blocked = ["kiosk", "printer", "camera"]

             blocked.remove(clear)
             blocked.append(block)

             print(blocked)
             print("Blocked:", len(blocked))
         """),
    make("cyber-17-3", "Pick an alert", "17.2",
         story="The AI analyst keeps a list of alerts. Show the one the operator asks for, and always show the newest one too.",
         teach="An index has to be a whole number. The last value in a list is at index len(my_list) - 1, because counting starts at 0.",
         example="""
             days = ["Mon", "Tue", "Wed"]
             print(days[1])               # Tue
             print(days[len(days) - 1])   # Wed
         """,
         task=["Make a list named alerts that holds \"login\", \"upload\", \"scan\" and \"reset\".", "Read an index from 0 to 3, and print that alert.", "Print the last alert in the list."],
         guided="""
             number = input("Index: ")
             alerts = ["login", "upload", "scan", "reset"]

             print("Alert:", alerts[number])
             print("Newest:", alerts[len(alerts)])
         """,
         light="""
             number = input("Index: ")

             # Make the list, then print two alerts from it
         """,
         hints=["Two things need fixing. Read the first error: what type does an index have to be?",
                "input() gives you text. Turn it into a whole number with int().",
                "Now run it again. The list has 4 values, but the last index isn't 4.",
                "The last index is one less than the length."],
         tests=[T([1], text=["upload", "reset"], label="Index 1"), T([0], text=["login", "reset"], label="Index 0", check="'upload' not in printed", why="Only two alerts should print.")],
         requires=[READS, _index],
         solution="""
             number = int(input("Index: "))
             alerts = ["login", "upload", "scan", "reset"]

             print("Alert:", alerts[number])
             print("Newest:", alerts[len(alerts) - 1])
         """),
    make("cyber-17-4", "Account table", "17.4",
         story="Each row in the account table is one person. The report should show two facts and leave the access level out.",
         teach="table[row] gives you a whole row. Add a second index to pick one value from it: table[row][column]. The row comes first, and both start at 0.",
         example="""
             pets = [["Rex", "dog", 4],
                     ["Tom", "cat", 9]]
             print(pets[1][0])   # Tom
             print(pets[1][2])   # 9
         """,
         task=["Keep the table named accounts. Its columns are name, access level and logins.", "Read a row number from 0 to 2.", "Print the name in that row.", "Print the logins in that row. Leave the access level out."],
         guided="""
             row = int(input("Row: "))
             accounts = [["ana", 3, 14],
                         ["ben", 1, 52],
                         ["cam", 2, 27]]

             print(accounts[row])
         """,
         light="""
             row = int(input("Row: "))
             accounts = [["ana", 3, 14],
                         ["ben", 1, 52],
                         ["cam", 2, 27]]

             # Print the name and the logins from that row
         """,
         hints=["Run it. You get the whole row, brackets and all.",
                "accounts[row] is a list, so you can index it too.",
                "The name is column 0. Which column holds the logins?",
                "Print accounts[row][0], then accounts[row][2]."],
         tests=[T([0], [14], ["ana"], label="Row 0", check="3 not in nums", why="The access level should not print.", tag="row_col", coach="That prints the whole row. Add a second index to pick one column.", tol=0.001),
                T([1], [52], ["ben"], label="Row 1", check="1 not in nums", why="The access level should not print.", tag="row_col", tol=0.001)],
         requires=[READS, use("[][]", "Uses a row and a column", "Pick each value with table[row][column].", "row_col")],
         solution="""
             row = int(input("Row: "))
             accounts = [["ana", 3, 14],
                         ["ben", 1, 52],
                         ["cam", 2, 27]]

             print(accounts[row][0])
             print(accounts[row][2])
         """),
]


def _round(title, code, **traps):
    """traps: a likely wrong answer for each error tag."""
    return {"title": title, "code": code, "traps": {str(v): k for k, v in traps.items()}}


def _trace(name, words, numbers, table):
    a, b, c, new = words
    p, q, r, s, extra = numbers
    return [
        _round("Find the value", f'{name} = ["{a}", "{b}", "{c}"]\nprint({name}[1])', index_base=a),
        _round("In and out", f'{name} = ["{a}", "{b}", "{c}"]\n{name}.append("{new}")\nout = {name}.pop(0)\n{name}.remove("{b}")\nprint({name}[0])', index_base=new, list_method=a),
        _round("Count and add", f'{name} = [{p}, {q}, {r}, {s}]\n{name}.pop()\n{name}.append({extra})\nprint(sum({name}) / len({name}))', list_method=f"{(q + r + s + extra) / 4:g}", list_length=(p + q + r + s + extra) / 5),
        _round("Row, then column", f'{name} = {table}\n{name}[1].append({extra})\nprint({name}[1][2] + {name}[0][1])', row_col=table[2][1] + table[1][0], index_base=table[1][1] + table[0][0]),
    ]


_BLURB = "Read a short program and work out what it prints. Then run it one line at a time and watch the list change."
GAMES = {
    "air": {"id": "air-17-game", "kind": "trace", "title": "Cargo bay", "theme": "air", "blurb": _BLURB,
            "rounds": _trace("bay", ("crates", "tools", "tents", "water"), (10, 20, 30, 40, 60), [[4, 7], [2, 9], [5, 3]])},
    "space": {"id": "space-17-game", "kind": "trace", "title": "Payload rack", "theme": "space", "blurb": _BLURB,
              "rounds": _trace("rack", ("camera", "radio", "battery", "mirror"), (12, 8, 20, 36, 20), [[6, 3], [8, 1], [2, 7]])},
    "cyber": {"id": "cyber-17-game", "kind": "trace", "title": "Memory probe", "theme": "cyber", "blurb": _BLURB,
              "rounds": _trace("hosts", ("web", "mail", "files", "guest"), (5, 15, 25, 35, 55), [[9, 2], [3, 6], [1, 8]])},
}
