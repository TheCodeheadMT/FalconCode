"""Lesson 10: programs that combine data, files, lists and loops."""
from .kit import F, OPENS, READS, T, call, make, said, use

TITLE = "Data programs"
OBJECTIVES = {
    "10.1": "Build a 1D or 2D list from a file",
    "10.2": "Loop over a list to answer a question about the data",
    "10.3": "Write a function that takes a list and returns a result",
}
_for = use("for", "Uses a for loop", "Go through the data with a for loop.")
_append = use("append()", "Uses append()", "Build the list one value at a time with append().")
_HOURS = "callsign,aircraft,hours"

AIR = [
    make("air-10-1", "Load the altitudes", "10.1",
         story="Every later question about the flight needs the altitudes in memory. Load them once, and the rest is easy.",
         teach="To build a list from a file, start with an empty list before the loop. Inside the loop, convert each line and append it. After the loop, the list holds every value, ready to use.",
         example="""
             ages = []
             for line in ["20\\n", "31\\n"]:
                 ages.append(int(line))
             print(ages)     # [20, 31]
         """,
         task=["Read altitudes.txt, which has one whole number on each line.", "Build a list named altitudes that holds them all as whole numbers.", "Print how many there are.", "Print the highest."],
         guided="""
             file = open("altitudes.txt", "r")
             lines = file.readlines()
             file.close()

             for line in lines:
                 altitudes = []
                 altitudes.append(int(line))

             print("Count:", len(altitudes))
             print("Highest:", max(altitudes))
         """,
         light="""
             file = open("altitudes.txt", "r")
             lines = file.readlines()
             file.close()

             # Build the list, then print its length and its highest value
         """,
         hints=["Run it and look at Memory. How many values does altitudes hold?",
                "altitudes = [] makes a new, empty list. How many times does that line run?",
                "Something you want to do only once belongs before the loop.",
                "Move altitudes = [] above the for line."],
         tests=[T(nums=[4, 31000], files=F("altitudes.txt", "12000", "31000", "25000", "8000"), label="4 altitudes", tol=0.001, vars={"altitudes": "list"}, tag="accumulator_reset", coach="The list starts over on every line. Make the empty list once, before the loop."),
                T(nums=[2, 9500], files=F("altitudes.txt", "9500", "700"), label="2 altitudes", tol=0.001, vars={"altitudes": "list"})],
         requires=[OPENS, _for, _append],
         solution="""
             file = open("altitudes.txt", "r")
             lines = file.readlines()
             file.close()

             altitudes = []
             for line in lines:
                 altitudes.append(int(line))

             print("Count:", len(altitudes))
             print("Highest:", max(altitudes))
         """),
    make("air-10-2", "Squadron table", "10.1",
         story="The squadron file has three columns, but the schedule only needs two of them: who, and how many hours.",
         teach="When the fields on a line belong together, keep them together. Append a small list for each line, and you get a 2D list. Add only the fields you need, and convert each one as you add it.",
         example="""
             pets = []
             for line in ["Rex,dog,4", "Tom,cat,9"]:
                 parts = line.split(",")
                 pets.append([parts[0], int(parts[2])])
             print(pets)     # [['Rex', 4], ['Tom', 9]]
         """,
         task=["Read squadron.txt. The first line is a header. The columns are callsign, aircraft and hours.", "Build a 2D list named pilots. Each row holds a callsign and the hours as a whole number. Leave the aircraft out.", "Print pilots."],
         guided="""
             file = open("squadron.txt", "r")
             lines = file.readlines()
             file.close()

             pilots = []
             for i in range(1, len(lines)):
                 parts = lines[i].split(",")
                 pilots.append(parts)

             print(pilots)
         """,
         light="""
             file = open("squadron.txt", "r")
             lines = file.readlines()
             file.close()

             # Skip the header, build pilots, then print it
         """,
         hints=["Run it and look at a row in Memory. What is in it that shouldn't be?",
                "Each row has all three fields, and the hours are still text with \"\\n\" at the end.",
                "Build a new list with only two values in it, and append that.",
                "The first value is parts[0]. The second is int(parts[2])."],
         tests=[T(files=F("squadron.txt", _HOURS, "Viper,F1,310", "Rook,F4,125", "Nova,F2,840"), label="3 pilots", check='ns.get("pilots") == [["Viper", 310], ["Rook", 125], ["Nova", 840]]', why="pilots should be [['Viper', 310], ['Rook', 125], ['Nova', 840]].", tag="build_rows"),
                T(files=F("squadron.txt", _HOURS, "Jinx,F2,60"), label="1 pilot", check='ns.get("pilots") == [["Jinx", 60]]', why="pilots should be [['Jinx', 60]].", tag="build_rows")],
         requires=[OPENS, _for, _append],
         solution="""
             file = open("squadron.txt", "r")
             lines = file.readlines()
             file.close()

             pilots = []
             for i in range(1, len(lines)):
                 parts = lines[i].split(",")
                 pilots.append([parts[0], int(parts[2])])

             print(pilots)
         """),
    make("air-10-3", "Find the pilot", "10.2",
         story="The scheduler types a callsign. Show that pilot's hours, or say that nobody has that name.",
         teach="You can't say \"not found\" until you have checked every row. Remember what you found in a variable, and decide what to print after the loop.",
         example="""
             found = "no"
             for n in [3, 8, 5]:
                 if n == 8:
                     found = "yes"
             print(found)     # yes
         """,
         task=["Read a callsign.", "Read hours.txt, where each line is a callsign, a comma, then hours.", "If the callsign is in the file, print the hours.", "If it isn't, print NOT FOUND once."],
         guided="""
             name = input("Callsign: ")

             file = open("hours.txt", "r")
             lines = file.readlines()
             file.close()

             for line in lines:
                 parts = line.strip().split(",")
                 if parts[0] == name:
                     print("Hours:", parts[1])
                 else:
                     print("NOT FOUND")
         """,
         light="""
             name = input("Callsign: ")

             file = open("hours.txt", "r")
             lines = file.readlines()
             file.close()

             # Print the hours for that callsign, or NOT FOUND
         """,
         hints=["Run it. NOT FOUND prints for every pilot who isn't the right one.",
                "The else runs once per line. The answer isn't known until the last line has been checked.",
                "Before the loop, set hours = \"\". Inside the loop, save the hours when the name matches.",
                "After the loop, if hours is still \"\", print NOT FOUND. Otherwise print hours."],
         tests=[T(["Rook"], [125], files=F("hours.txt", "Viper,310", "Rook,125", "Nova,840"), label="Rook", check="'NOT FOUND' not in printed and len(nums) == 1", why="Only Rook's hours should print.", tag="search_else"),
                T(["Ghost"], text=["NOT FOUND"], files=F("hours.txt", "Viper,310", "Rook,125", "Nova,840"), label="Nobody named Ghost", check="printed.count('NOT FOUND') == 1", why="NOT FOUND should print once, after the loop.", tag="search_else")],
         requires=[READS, OPENS, _for],
         solution="""
             name = input("Callsign: ")

             file = open("hours.txt", "r")
             lines = file.readlines()
             file.close()

             hours = ""
             for line in lines:
                 parts = line.strip().split(",")
                 if parts[0] == name:
                     hours = parts[1]

             if hours == "":
                 print("NOT FOUND")
             else:
                 print("Hours:", hours)
         """),
    make("air-10-4", "Average, any time", "10.3",
         story="Fuel, hours, altitude: everyone wants an average of something. Write it once as a function, and reuse it.",
         teach="A list can be a parameter, just like a number can. The function loops over the list it receives and returns one result. return ends the function right away, so it belongs after the loop.",
         example="""
             def biggest(values):
                 best = values[0]
                 for value in values:
                     if value > best:
                         best = value
                 return best

             print(biggest([4, 9, 2]))     # 9
         """,
         task=["Write a function named average that takes a list named values.", "It should add the values up with a for loop, then return the average.", "Read fuel.txt, which has one whole number on each line, into a list.", "Print the average of that list by calling your function."],
         guided="""
             def average(values):
                 total = 0
                 for value in values:
                     total += value
                     return total / len(values)

             file = open("fuel.txt", "r")
             lines = file.readlines()
             file.close()

             fuel = []
             for line in lines:
                 fuel.append(int(line))

             print("Average:", average(fuel))
         """,
         light="""
             def average(values):
                 # Add up the values and return the average
                 return 0

             # Read fuel.txt into a list, then print its average
         """,
         hints=["Run it. The average is far too small. How many times does the loop go around?",
                "return ends the whole function, even in the middle of a loop.",
                "The loop has to finish adding before the function returns.",
                "Move the return line left, so it lines up with for."],
         tests=[T(nums=[4000], files=F("fuel.txt", "3000", "5000", "4000"), label="3 readings", calls=[call("average", [[3000, 5000, 4000]], 4000), call("average", [[2, 4]], 3), call("average", [[7]], 7)], tag="early_return"),
                T(nums=[25], files=F("fuel.txt", "10", "40"), label="2 readings", tag="early_return")],
         requires=[OPENS, _for],
         solution="""
             def average(values):
                 total = 0
                 for value in values:
                     total += value
                 return total / len(values)

             file = open("fuel.txt", "r")
             lines = file.readlines()
             file.close()

             fuel = []
             for line in lines:
                 fuel.append(int(line))

             print("Average:", average(fuel))
         """),
]

SPACE = [
    make("space-10-1", "Signal list", "10.1",
         story="The receiver saves one signal reading on each line, under a header. Turn the file into a list of numbers.",
         teach="Decide what each value should be as you add it to the list. If you append text, every later step has to deal with text. Convert it once, on the way in.",
         example="""
             prices = []
             for line in ["2.5\\n", "4.0\\n"]:
                 prices.append(float(line))
             print(sum(prices))     # 6.5
         """,
         task=["Read signal.txt. The first line is a header. Each other line is one decimal number.", "Build a list named signal that holds the readings as numbers.", "Print how many readings there are.", "Print their average."],
         guided="""
             file = open("signal.txt", "r")
             lines = file.readlines()
             file.close()

             signal = []
             for i in range(1, len(lines)):
                 signal.append(lines[i].strip())

             print("Readings:", len(signal))
             print("Average:", sum(signal) / len(signal))
         """,
         light="""
             file = open("signal.txt", "r")
             lines = file.readlines()
             file.close()

             # Build the list, then print its length and its average
         """,
         hints=["Read the error, then look at signal in Memory. What type are the values?",
                "sum() can only add numbers, and these are still text.",
                "Convert each line as you append it.",
                "Use float(lines[i])."],
         tests=[T(nums=[3, 55], files=F("signal.txt", "strength", "40.5", "60.5", "64"), label="3 readings", tol=0.001), T(nums=[2, 15.25], files=F("signal.txt", "strength", "10.5", "20"), label="2 readings", tol=0.001)],
         requires=[OPENS, _for, _append],
         solution="""
             file = open("signal.txt", "r")
             lines = file.readlines()
             file.close()

             signal = []
             for i in range(1, len(lines)):
                 signal.append(float(lines[i]))

             print("Readings:", len(signal))
             print("Average:", sum(signal) / len(signal))
         """),
    make("space-10-2", "Pass table", "10.1",
         story="Each pass has a station and a signal strength. They belong together, so keep each pair on a row of its own.",
         teach="Two append() calls add two separate values, and the list comes out flat. To keep fields together, append one list that holds both.",
         example="""
             seats = []
             for line in ["Ann,4", "Bo,7"]:
                 parts = line.split(",")
                 seats.append([parts[0], int(parts[1])])
             print(seats[1][0])     # Bo
         """,
         task=["Read passes.txt. The columns are station, start time and signal. There is no header.", "Build a 2D list named passes. Each row holds a station and its signal as a whole number.", "Print passes."],
         guided="""
             file = open("passes.txt", "r")
             lines = file.readlines()
             file.close()

             passes = []
             for line in lines:
                 parts = line.split(",")
                 passes.append(parts[0])
                 passes.append(int(parts[2]))

             print(passes)
         """,
         light="""
             file = open("passes.txt", "r")
             lines = file.readlines()
             file.close()

             # Build a 2D list named passes, then print it
         """,
         hints=["Run it and look at passes in Memory. Is there a list inside the list?",
                "Each append() adds one value, so you get names and numbers in one long row.",
                "Append one thing for each line: a list with two values in it.",
                "Use a single append() with [parts[0], int(parts[2])] inside."],
         tests=[T(files=F("passes.txt", "Alaska,0810,60", "Guam,0945,42", "Norway,1130,75"), label="3 passes", check='ns.get("passes") == [["Alaska", 60], ["Guam", 42], ["Norway", 75]]', why="passes should be [['Alaska', 60], ['Guam', 42], ['Norway', 75]].", tag="build_rows"),
                T(files=F("passes.txt", "Hawaii,0100,88"), label="1 pass", check='ns.get("passes") == [["Hawaii", 88]]', why="passes should be [['Hawaii', 88]].", tag="build_rows")],
         requires=[OPENS, _for, _append],
         solution="""
             file = open("passes.txt", "r")
             lines = file.readlines()
             file.close()

             passes = []
             for line in lines:
                 parts = line.split(",")
                 passes.append([parts[0], int(parts[2])])

             print(passes)
         """),
    make("space-10-3", "Strong stations", "10.2",
         story="Big downloads should go only to stations with a strong signal. Collect every station that qualifies.",
         teach="To collect all the matches, start with an empty list and append each one that passes the test. A plain variable can hold only the last match.",
         example="""
             big = []
             for n in [4, 12, 30]:
                 if n > 10:
                     big.append(n)
             print(big)     # [12, 30]
         """,
         task=["Read a minimum signal, a whole number.", "Read stations.txt, where each line is a station, a comma, then a signal.", "Build a list named strong with the name of every station at or above the minimum.", "Print strong, then print how many there are."],
         guided="""
             minimum = int(input("Minimum: "))

             file = open("stations.txt", "r")
             lines = file.readlines()
             file.close()

             strong = []
             for line in lines:
                 parts = line.split(",")
                 if int(parts[1]) >= minimum:
                     strong = [parts[0]]

             print(strong)
             print("Count:", len(strong))
         """,
         light="""
             minimum = int(input("Minimum: "))

             file = open("stations.txt", "r")
             lines = file.readlines()
             file.close()

             # Collect the strong stations, then print them and the count
         """,
         hints=["Run it and look at Memory. strong only ever holds one name.",
                "strong = [parts[0]] replaces the whole list with a new one.",
                "You want to add the name to what is already there.",
                "Use strong.append(parts[0])."],
         tests=[T(["60"], [3], ["Alaska", "Norway", "Hawaii"], files=F("stations.txt", "Alaska,60", "Guam,42", "Norway,75", "Hawaii,88"), label="Minimum 60", tol=0.001, check="'Guam' not in printed", why="Guam is too weak to be listed.", tag="collect", coach="Each match replaces the one before it. Use append() to keep them all."),
                T(["80"], [1], ["Hawaii"], files=F("stations.txt", "Alaska,60", "Guam,42", "Norway,75", "Hawaii,88"), label="Minimum 80", tol=0.001)],
         requires=[READS, OPENS, _for, _append],
         solution="""
             minimum = int(input("Minimum: "))

             file = open("stations.txt", "r")
             lines = file.readlines()
             file.close()

             strong = []
             for line in lines:
                 parts = line.split(",")
                 if int(parts[1]) >= minimum:
                     strong.append(parts[0])

             print(strong)
             print("Count:", len(strong))
         """),
    make("space-10-4", "Count above a limit", "10.3",
         story="Mission control checks temperatures, voltages and signals against a limit. One function can do all three.",
         teach="Inside a function, use the parameter and not a variable from outside. That way the function works on any list you pass in, not just the one your program happens to have.",
         example="""
             def count_long(words, size):
                 count = 0
                 for word in words:
                     if len(word) > size:
                         count += 1
                 return count

             print(count_long(["hi", "there"], 3))     # 1
         """,
         task=["Write a function named count_above that takes a list named values and a number named limit.", "It should return how many values are above the limit.", "Read temps.txt, which has one whole number on each line, into a list.", "Print how many are above 30 by calling your function."],
         guided="""
             file = open("temps.txt", "r")
             lines = file.readlines()
             file.close()

             temps = []
             for line in lines:
                 temps.append(int(line))

             def count_above(values, limit):
                 count = 0
                 for value in temps:
                     if value > limit:
                         count += 1
                 return count

             print("Hot:", count_above(temps, 30))
         """,
         light="""
             def count_above(values, limit):
                 # Return how many values are above the limit
                 return 0

             # Read temps.txt into a list, then print how many are above 30
         """,
         hints=["The printed answer is right, but the function fails with other lists. Why would that be?",
                "Look at the for line inside the function. Which list does it use?",
                "temps comes from outside. The list that was passed in has another name.",
                "Loop over values, not temps."],
         tests=[T(nums=[2], files=F("temps.txt", "31", "12", "45", "30"), label="Two are hot", tol=0.001, calls=[call("count_above", [[5, 10, 15], 7], 2), call("count_above", [[1, 2], 9], 0)], tag="uses_global"),
                T(nums=[1], files=F("temps.txt", "29", "50"), label="One is hot", tol=0.001)],
         requires=[OPENS, _for],
         solution="""
             file = open("temps.txt", "r")
             lines = file.readlines()
             file.close()

             temps = []
             for line in lines:
                 temps.append(int(line))

             def count_above(values, limit):
                 count = 0
                 for value in values:
                     if value > limit:
                         count += 1
                 return count

             print("Hot:", count_above(temps, 30))
         """),
]

CYBER = [
    make("cyber-10-1", "Event table", "10.1",
         story="The AI analyst thinks in tables. Give it the event file as a 2D list, without the header.",
         teach="Three choices turn a file into a table: which lines to skip, which fields to keep, and what type each one should be. Make them all in the loop that builds the list.",
         example="""
             rows = []
             lines = ["name,age", "Ann,20", "Bo,31"]
             for i in range(1, len(lines)):
                 parts = lines[i].split(",")
                 rows.append([parts[0], int(parts[1])])
             print(rows)     # [['Ann', 20], ['Bo', 31]]
         """,
         task=["Read events.txt. The first line is a header. The columns are user, action and count.", "Build a 2D list named events. Each row holds a user and the count as a whole number.", "Print events."],
         guided="""
             file = open("events.txt", "r")
             lines = file.readlines()
             file.close()

             events = []
             for line in lines:
                 parts = line.split(",")
                 events.append([parts[0], int(parts[2])])

             print(events)
         """,
         light="""
             file = open("events.txt", "r")
             lines = file.readlines()
             file.close()

             # Skip the header, build events, then print it
         """,
         hints=["Read the error. Which word is int() trying to convert?",
                "That word is in the header line, and the loop starts there.",
                "Loop over line numbers so you can start at the second line.",
                "Use for i in range(1, len(lines)): and split lines[i]."],
         tests=[T(files=F("events.txt", "user,action,count", "ana,login,14", "ben,upload,52"), label="2 events", check='ns.get("events") == [["ana", 14], ["ben", 52]]', why="events should be [['ana', 14], ['ben', 52]].", tag="build_rows"),
                T(files=F("events.txt", "user,action,count", "cam,login,3"), label="1 event", check='ns.get("events") == [["cam", 3]]', why="events should be [['cam', 3]].", tag="build_rows")],
         requires=[OPENS, _for, _append],
         solution="""
             file = open("events.txt", "r")
             lines = file.readlines()
             file.close()

             events = []
             for i in range(1, len(lines)):
                 parts = lines[i].split(",")
                 events.append([parts[0], int(parts[2])])

             print(events)
         """),
    make("cyber-10-2", "Top talker", "10.2",
         story="One machine is sending far more than the rest. Find out which, and how much.",
         teach="Each time around a loop over a 2D list, the variable holds one whole row. Pick the field you want to compare with an index, such as row[1].",
         example="""
             scores = [["Ann", 12], ["Bo", 30]]
             for row in scores:
                 print(row[0], row[1] * 2)     # Ann 24, then Bo 60
         """,
         task=["Read traffic.txt, where each line is a machine, a comma, then megabytes.", "Build a 2D list from it.", "Print the machine that sent the most.", "Print how many megabytes it sent."],
         guided="""
             file = open("traffic.txt", "r")
             lines = file.readlines()
             file.close()

             traffic = []
             for line in lines:
                 parts = line.split(",")
                 traffic.append([parts[0], int(parts[1])])

             most = 0
             talker = ""
             for row in traffic:
                 if row > most:
                     most = row
                     talker = row

             print("Machine:", talker)
             print("Megabytes:", most)
         """,
         light="""
             file = open("traffic.txt", "r")
             lines = file.readlines()
             file.close()

             # Build a table, then find the machine that sent the most
         """,
         hints=["Read the error. Which two types is Python trying to compare?",
                "row is a whole list: a name and a number.",
                "Compare only the number. Which index is it?",
                "Use row[1] for the megabytes and row[0] for the name, in all three lines."],
         tests=[T(nums=[900], text=["laptop"], files=F("traffic.txt", "kiosk,120", "laptop,900", "camera,450"), label="laptop sent the most", check="'camera' not in printed and '[' not in printed", why="Print only one name and one number."),
                T(nums=[70], text=["web"], files=F("traffic.txt", "web,70", "mail,65"), label="web sent the most", traps=[said("mail", "related_field", "That is the last machine in the file. Save the name only when you find a new highest value.")])],
         requires=[OPENS, _for],
         solution="""
             file = open("traffic.txt", "r")
             lines = file.readlines()
             file.close()

             traffic = []
             for line in lines:
                 parts = line.split(",")
                 traffic.append([parts[0], int(parts[1])])

             most = 0
             talker = ""
             for row in traffic:
                 if row[1] > most:
                     most = row[1]
                     talker = row[0]

             print("Machine:", talker)
             print("Megabytes:", most)
         """),
    make("cyber-10-3", "One user's total", "10.3",
         story="The same user shows up in the log again and again. Write a function that adds up everything one of them did.",
         teach="A function can take a 2D list and a value to look for. It loops over the rows, tests one field and adds up another. return hands the total back, so the rest of the program can use it.",
         example="""
             def count_color(cars, color):
                 count = 0
                 for car in cars:
                     if car[1] == color:
                         count += 1
                 return count

             print(count_color([["Ann", "red"], ["Bo", "blue"]], "red"))     # 1
         """,
         task=["Write a function named total_for that takes a 2D list named rows and a name.", "Each row holds a user and a count. The function should return the total count for that user.", "Read a user name.", "Print that user's total by calling your function with the table named events."],
         guided="""
             def total_for(rows, name):
                 total = 0
                 for row in rows:
                     if row[0] == name:
                         total += row[1]
                 print(total)

             events = [["ana", 14], ["ben", 52], ["ana", 6], ["cam", 27]]
             user = input("User: ")

             print("Total:", total_for(events, user))
         """,
         light="""
             def total_for(rows, name):
                 # Return the total count for that user
                 return 0

             events = [["ana", 14], ["ben", 52], ["ana", 6], ["cam", 27]]
             user = input("User: ")

             # Print the user's total
         """,
         hints=["Run it. The right number shows up, but then you see Total: None.",
                "None means the function gave nothing back.",
                "print() only shows a value. The program needs to receive it.",
                "Change print(total) to return total."],
         tests=[T(["ana"], [20], label="ana", calls=[call("total_for", [[["x", 5], ["y", 9], ["x", 1]], "x"], 6), call("total_for", [[["x", 5]], "z"], 0)], check="'None' not in printed", why="The function should return the total."), T(["cam"], [27], label="cam")],
         requires=[READS, _for],
         solution="""
             def total_for(rows, name):
                 total = 0
                 for row in rows:
                     if row[0] == name:
                         total += row[1]
                 return total

             events = [["ana", 14], ["ben", 52], ["ana", 6], ["cam", 27]]
             user = input("User: ")

             print("Total:", total_for(events, user))
         """),
    make("cyber-10-4", "Threat report", "10.3",
         story="This is the whole job in one program: read the data, find the suspects with a function, and save the report.",
         teach="Bigger programs are small steps in a row. Load the file into a list, pass the list to a function, then write what comes back. Get each step working before you start the next one.",
         example="""
             def adults(people):
                 names = []
                 for person in people:
                     if person[1] >= 18:
                         names.append(person[0])
                 return names

             print(adults([["Ann", 22], ["Bo", 9], ["Cy", 40]]))     # ['Ann', 'Cy']
         """,
         task=["Write a function named suspects that takes a 2D list named rows and a limit. Each row holds a name and a count.", "It should return a list of every name whose count is above the limit.", "Read logins.txt, where each line is a name, a comma, then a count, into a 2D list.", "Call your function with a limit of 5. Write each name to report.txt, one on each line."],
         guided="""
             def suspects(rows, limit):
                 names = []
                 for row in rows:
                     if row[1] > limit:
                         names.append(row[0])
                         return names

             file = open("logins.txt", "r")
             lines = file.readlines()
             file.close()

             table = []
             for line in lines:
                 parts = line.split(",")
                 table.append([parts[0], int(parts[1])])

             report = open("report.txt", "w")
             for name in suspects(table, 5):
                 report.write(name + "\\n")
             report.close()
         """,
         light="""
             def suspects(rows, limit):
                 # Return a list of the names above the limit
                 return []

             # Read logins.txt into a table

             # Write the suspects to report.txt
         """,
         hints=["Run it, then look at report.txt below the output. Only one name made it.",
                "return ends the function as soon as it runs.",
                "The function should look at every row before it returns.",
                "Move return names left, so it lines up with for."],
         tests=[T(files=F("logins.txt", "ana,2", "ben,9", "cam,5", "dee,14"), wrote={"report.txt": ["ben", "dee"]}, label="Two suspects", calls=[call("suspects", [[["x", 1], ["y", 8], ["z", 9]], 3], ["y", "z"]), call("suspects", [[["x", 1]], 3], [])], tag="early_return"),
                T(files=F("logins.txt", "eli,6", "fay,1", "gus,7"), wrote={"report.txt": ["eli", "gus"]}, label="Two more suspects", tag="early_return")],
         requires=[OPENS, _for, _append],
         solution="""
             def suspects(rows, limit):
                 names = []
                 for row in rows:
                     if row[1] > limit:
                         names.append(row[0])
                 return names

             file = open("logins.txt", "r")
             lines = file.readlines()
             file.close()

             table = []
             for line in lines:
                 parts = line.split(",")
                 table.append([parts[0], int(parts[1])])

             report = open("report.txt", "w")
             for name in suspects(table, 5):
                 report.write(name + "\\n")
             report.close()
         """),
]


def _ask(title, text, fields, sets, want, start, solution):
    return {"title": title, "text": text, "fields": fields, "sets": sets, "want": want,
            "start": "def answer(rows):\n" + start, "solution": "def answer(rows):\n" + solution}


def _analyst(fields, one, two, things, value, limit):
    """Three questions about the same two tables. Each row is a name, a group and a number."""
    group = one[0][1]
    count = lambda rows: sum(r[2] > limit for r in rows)
    total = lambda rows: sum(r[2] for r in rows if r[1] == group)
    top = lambda rows: max(rows, key=lambda r: r[2])[0]
    sets = [one, two]
    return [
        _ask("How many?", f"Return how many {things} have {value} above {limit}.", fields, sets, [count(r) for r in sets],
             "    count = 0\n    for row in rows:\n        count += 1\n    return count\n",
             f"    count = 0\n    for row in rows:\n        if row[2] > {limit}:\n            count += 1\n    return count"),
        _ask("How much?", f"Return the total {value} for rows where the {fields[1]} is \"{group}\".", fields, sets, [total(r) for r in sets],
             "    total = 0\n    for row in rows:\n        # Add the right values\n        pass\n    return total\n",
             f"    total = 0\n    for row in rows:\n        if row[1] == \"{group}\":\n            total += row[2]\n    return total"),
        _ask("Which one?", f"Return the {fields[0]} with the highest {value}.", fields, sets, [top(r) for r in sets],
             "    best = rows[0]\n    for row in rows:\n        # Keep the row with the higher number\n        pass\n    return best\n",
             "    best = rows[0]\n    for row in rows:\n        if row[2] > best[2]:\n            best = row\n    return best[0]"),
    ]


_BLURB = "Two tables of data and one question. Write a function that answers it correctly for both."
GAMES = {
    "air": {"id": "air-10-game", "kind": "analyst", "title": "Debrief", "theme": "air", "blurb": _BLURB, "rounds": _analyst(
        ["callsign", "base", "hours"], [["Viper", "north", 310], ["Rook", "east", 125], ["Nova", "north", 840], ["Atlas", "east", 500]],
        [["Jinx", "east", 95], ["Comet", "north", 620], ["Havoc", "north", 410], ["Echo", "east", 770], ["Frost", "north", 60]], "pilots", "hours", 400)},
    "space": {"id": "space-10-game", "kind": "analyst", "title": "Signal analysis", "theme": "space", "blurb": _BLURB, "rounds": _analyst(
        ["station", "band", "signal"], [["Alaska", "X", 60], ["Guam", "S", 42], ["Norway", "X", 75], ["Hawaii", "S", 88]],
        [["Chile", "S", 91], ["Kenya", "X", 55], ["Japan", "S", 73], ["Spain", "X", 38], ["Peru", "X", 64]], "stations", "signal", 60)},
    "cyber": {"id": "cyber-10-game", "kind": "analyst", "title": "Threat hunt", "theme": "cyber", "blurb": _BLURB, "rounds": _analyst(
        ["user", "action", "count"], [["ana", "login", 14], ["ben", "upload", 52], ["cam", "login", 27], ["dee", "upload", 9]],
        [["eli", "upload", 31], ["fay", "login", 44], ["gus", "login", 8], ["hal", "upload", 63], ["ivy", "login", 20]], "rows", "count", 25)},
}
