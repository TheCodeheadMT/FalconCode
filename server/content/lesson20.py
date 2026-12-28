"""Lesson 20: writing programs that read, parse and write files."""
from .kit import F, OPENS, READS, T, make, trap, use

TITLE = "File programs"
OBJECTIVES = {
    "20.1": "Read a file and write results with the right mode",
    "20.2": "Parse each line of a file to pull out what you need",
}
_for = use("for", "Uses a for loop", "Go through the file one line at a time with a for loop.")
_split = use("split()", "Uses split()", "Break each line into parts with split().")

AIR = [
    make("air-20-1", "Name search", "20.1",
         story="A pilot asks how many times they flew this week. The answer is in the roster, one callsign on each line.",
         teach="Each line you read still ends with an invisible line break, \"\\n\". So \"Rook\\n\" is not equal to \"Rook\". strip() gives you the line without the spaces and line break at its ends.",
         example="""
             word = "hello\\n"
             print(word == "hello")            # False
             print(word.strip() == "hello")    # True
         """,
         task=["Read a callsign.", "Go through roster.txt line by line. Count the lines that match it.", "Print the count."],
         guided="""
             callsign = input("Callsign: ")

             roster = open("roster.txt", "r")
             lines = roster.readlines()
             roster.close()

             flights = 0
             for line in lines:
                 if line == callsign:
                     flights += 1

             print("Flights:", flights)
         """,
         light="""
             callsign = input("Callsign: ")

             # Read roster.txt, then count the lines that match
         """,
         hints=["Run it. The count is 0, even though the callsign is in the file.",
                "Look at lines in Memory. What is at the end of each one?",
                "\"Rook\\n\" and \"Rook\" are different strings. Take the line break off first.",
                "Compare line.strip() with callsign."],
         tests=[T(["Rook"], [3], files=F("roster.txt", "Rook", "Nova", "Rook", "Atlas", "Rook"), label="Rook", tag="line_break"), T(["Atlas"], [1], files=F("roster.txt", "Rook", "Nova", "Rook", "Atlas", "Rook"), label="Atlas", tag="line_break")],
         requires=[READS, OPENS, _for],
         solution="""
             callsign = input("Callsign: ")

             roster = open("roster.txt", "r")
             lines = roster.readlines()
             roster.close()

             flights = 0
             for line in lines:
                 if line.strip() == callsign:
                     flights += 1

             print("Flights:", flights)
         """),
    make("air-20-2", "Squadron hours", "20.2",
         story="Each line holds a callsign and that pilot's flight hours. Add up the hours for the whole squadron.",
         teach="Reading a structured file has a pattern. Loop over the lines, split each one, pick the field you need by its index, and convert it to the right type.",
         example="""
             lines = ["milk,3", "eggs,12"]
             total = 0
             for line in lines:
                 parts = line.split(",")
                 total += int(parts[1])
             print(total)     # 15
         """,
         task=["Read hours.txt. Each line is a callsign, a comma, then a whole number of hours.", "Print the total hours.", "Print the average hours for each pilot."],
         guided="""
             file = open("hours.txt", "r")
             lines = file.readlines()
             file.close()

             total = 0
             for line in lines:
                 parts = line.split(",")
                 total += parts[1]

             print("Total:", total)
             print("Average:", total / len(lines))
         """,
         light="""
             file = open("hours.txt", "r")
             lines = file.readlines()
             file.close()

             # Add up the hours, then print the total and the average
         """,
         hints=["Read the error. Which two types is Python trying to add?",
                "split() only makes strings, even when they look like numbers.",
                "Convert the hours before you add them.",
                "Use int(parts[1])."],
         tests=[T(nums=[90, 30], files=F("hours.txt", "Viper,20", "Rook,45", "Nova,25"), label="3 pilots"), T(nums=[30, 15], files=F("hours.txt", "Jinx,10", "Atlas,20"), label="2 pilots")],
         requires=[OPENS, _for, _split],
         solution="""
             file = open("hours.txt", "r")
             lines = file.readlines()
             file.close()

             total = 0
             for line in lines:
                 parts = line.split(",")
                 total += int(parts[1])

             print("Total:", total)
             print("Average:", total / len(lines))
         """),
    make("air-20-3", "High flyers", "20.1",
         story="The altitude log is long. Make a second file that keeps only the high ones.",
         teach="You can have two files open at once, one to read and one to write. Open the output file once, before the loop. If you open it with \"w\" inside the loop, each trip erases what the last one wrote.",
         example="""
             out = open("even.txt", "w")
             for n in [4, 7, 10]:
                 if n % 2 == 0:
                     out.write(str(n) + "\\n")
             out.close()
         """,
         task=["Read altitudes.txt, which has one whole number on each line.", "Write every altitude above 30000 to high.txt, one on each line, in the same order."],
         guided="""
             source = open("altitudes.txt", "r")
             lines = source.readlines()
             source.close()

             for line in lines:
                 out = open("high.txt", "w")
                 if int(line) > 30000:
                     out.write(line.strip() + "\\n")
                 out.close()
         """,
         light="""
             source = open("altitudes.txt", "r")
             lines = source.readlines()
             source.close()

             # Write the altitudes above 30000 to high.txt
         """,
         hints=["Run it, then look at high.txt below the output. Where did the other altitudes go?",
                "Mode \"w\" erases the file, and this code opens it again for every line.",
                "Open the output file only once. Close it only once, too.",
                "Move the open() line above the for line, and out.close() below the loop."],
         tests=[T(files=F("altitudes.txt", "31000", "12000", "30000", "35000"), wrote={"high.txt": ["31000", "35000"]}, label="Two are high", tag="open_in_loop"), T(files=F("altitudes.txt", "40000", "41000", "9000"), wrote={"high.txt": ["40000", "41000"]}, label="First two are high", tag="open_in_loop")],
         requires=[OPENS, _for, use("if", "Uses if inside the loop", "Use if to pick the high ones.", "loop_filter")],
         solution="""
             source = open("altitudes.txt", "r")
             lines = source.readlines()
             source.close()

             out = open("high.txt", "w")
             for line in lines:
                 if int(line) > 30000:
                     out.write(line.strip() + "\\n")
             out.close()
         """),
    make("air-20-4", "Radio search", "20.2",
         story="The radio log is plain conversation. Find out how often one word came up.",
         teach="An unstructured file has no fields to index. Read it as one string, split it into words, then loop over the words. If you loop over the string itself, you get one letter at a time.",
         example="""
             text = "go fast or go home"
             count = 0
             for word in text.split():
                 if word == "go":
                     count += 1
             print(count)     # 2
         """,
         task=["Read a word to look for.", "Read all of radio.txt as one string.", "Print how many times the word appears."],
         guided="""
             target = input("Word: ")

             file = open("radio.txt", "r")
             text = file.read()
             file.close()

             count = 0
             for word in text:
                 if word == target:
                     count += 1

             print("Found:", count)
         """,
         light="""
             target = input("Word: ")

             file = open("radio.txt", "r")
             text = file.read()
             file.close()

             # Count how many times the word appears
         """,
         hints=["Run it and look at Memory. What does word hold at the end?",
                "Looping over a string gives you one character at a time.",
                "You need a list of words to loop over.",
                "Loop over text.split()."],
         tests=[T(["fuel"], [3], files=F("radio.txt", "tower we need fuel", "copy fuel truck is on the way", "thanks for the fuel"), label="fuel", tag="loop_characters"), T(["copy"], [1], files=F("radio.txt", "tower we need fuel", "copy fuel truck is on the way", "thanks for the fuel"), label="copy", tag="loop_characters")],
         requires=[READS, OPENS, _for, _split],
         solution="""
             target = input("Word: ")

             file = open("radio.txt", "r")
             text = file.read()
             file.close()

             count = 0
             for word in text.split():
                 if word == target:
                     count += 1

             print("Found:", count)
         """),
]

SPACE = [
    make("space-20-1", "Skip the header", "20.2",
         story="The ground stations send a tidy file. Its first line names the columns, so it isn't data.",
         teach="Many files start with a header row. To skip it, loop over the line numbers with range(1, len(lines)). That starts at the second line, which has index 1.",
         example="""
             rows = ["name,age", "Ann,20", "Bo,31"]
             for i in range(1, len(rows)):
                 print(rows[i])     # Ann,20 then Bo,31
         """,
         task=["Read passes.txt. The first line is a header. The rest are a station, a comma, then a signal strength.", "Print the total signal strength.", "Print the number of passes. Don't count the header."],
         guided="""
             file = open("passes.txt", "r")
             lines = file.readlines()
             file.close()

             total = 0
             passes = 0
             for i in range(len(lines)):
                 parts = lines[i].split(",")
                 total += int(parts[1])
                 passes += 1

             print("Total:", total)
             print("Passes:", passes)
         """,
         light="""
             file = open("passes.txt", "r")
             lines = file.readlines()
             file.close()

             # Skip the header, then add up the signal and count the passes
         """,
         hints=["Read the error. Which word is int() trying to convert?",
                "That word comes from the header line, which has index 0.",
                "The loop should start one line later.",
                "Use range(1, len(lines))."],
         tests=[T(nums=[175, 3], files=F("passes.txt", "station,signal", "Alaska,60", "Guam,40", "Norway,75"), label="3 passes", tol=0.001), T(nums=[90, 1], files=F("passes.txt", "station,signal", "Guam,90"), label="1 pass", tol=0.001)],
         requires=[OPENS, _for, _split],
         solution="""
             file = open("passes.txt", "r")
             lines = file.readlines()
             file.close()

             total = 0
             passes = 0
             for i in range(1, len(lines)):
                 parts = lines[i].split(",")
                 total += int(parts[1])
                 passes += 1

             print("Total:", total)
             print("Passes:", passes)
         """),
    make("space-20-2", "Convert the log", "20.1",
         story="The heat team wants the panel temperatures in Fahrenheit, saved in a new file.",
         teach="To change every line of a file, read the lines, close the file, then write a new file as you loop. write() needs text, and it needs \"\\n\" wherever a line should end.",
         example="""
             out = open("double.txt", "w")
             for n in [5, 8]:
                 out.write(str(n * 2) + "\\n")
             out.close()
         """,
         task=["Read celsius.txt, which has one whole number on each line. Every one is a multiple of 5.", "Write each temperature in Fahrenheit to fahrenheit.txt, one on each line, as a whole number."],
         formula="fahrenheit = celsius * 9 // 5 + 32",
         guided="""
             source = open("celsius.txt", "r")
             lines = source.readlines()
             source.close()

             out = open("fahrenheit.txt", "w")
             for line in lines:
                 celsius = int(line)
                 out.write(str(celsius * 9 // 5 + 32))
             out.close()
         """,
         light="""
             source = open("celsius.txt", "r")
             lines = source.readlines()
             source.close()

             # Write each one in Fahrenheit to fahrenheit.txt
         """,
         hints=["Run it, then look at fahrenheit.txt below the output.",
                "The math is right, but every number is on the same line.",
                "write() doesn't start a new line for you.",
                "Add + \"\\n\" after str( )."],
         tests=[T(files=F("celsius.txt", "20", "-40", "100"), wrote={"fahrenheit.txt": ["68", "-40", "212"]}, label="3 temperatures"), T(files=F("celsius.txt", "0", "35"), wrote={"fahrenheit.txt": ["32", "95"]}, label="2 temperatures")],
         requires=[OPENS, _for],
         solution="""
             source = open("celsius.txt", "r")
             lines = source.readlines()
             source.close()

             out = open("fahrenheit.txt", "w")
             for line in lines:
                 celsius = int(line)
                 out.write(str(celsius * 9 // 5 + 32) + "\\n")
             out.close()
         """),
    make("space-20-3", "Look it up", "20.2",
         story="The catalog lists every satellite in the network. Type a name, and the program should answer with its altitude.",
         teach="The separator depends on the file, so look at it before you write split(). Once a line is split, you can test one field and report another field from the same line.",
         example="""
             for line in ["red|5", "blue|8"]:
                 parts = line.split("|")
                 if parts[0] == "blue":
                     print(parts[1])     # 8
         """,
         task=["Read a satellite name.", "Search catalog.txt. Each line is a name, a type and an altitude.", "Print the altitude of the satellite with that name."],
         guided="""
             name = input("Satellite: ")

             file = open("catalog.txt", "r")
             lines = file.readlines()
             file.close()

             for line in lines:
                 parts = line.split(",")
                 if parts[0] == name:
                     print("Altitude:", parts[2])
         """,
         light="""
             name = input("Satellite: ")

             file = open("catalog.txt", "r")
             lines = file.readlines()
             file.close()

             # Find the line with that name, then print its altitude
         """,
         hints=["Run it. Nothing prints, so the if is never True.",
                "Look at parts in Memory. The line was never cut.",
                "Look at catalog.txt. Which character separates the fields?",
                "Split on \";\"."],
         tests=[T(["Slate"], [780], files=F("catalog.txt", "Ember;recon;512", "Slate;comms;780", "Tide;nav;20200"), label="Slate", check="len(nums) == 1", why="Only one altitude should print.", tag="split_field"), T(["Tide"], [20200], files=F("catalog.txt", "Ember;recon;512", "Slate;comms;780", "Tide;nav;20200"), label="Tide")],
         requires=[READS, OPENS, _for, _split],
         solution="""
             name = input("Satellite: ")

             file = open("catalog.txt", "r")
             lines = file.readlines()
             file.close()

             for line in lines:
                 parts = line.split(";")
                 if parts[0] == name:
                     print("Altitude:", parts[2])
         """),
    make("space-20-4", "Add the total", "20.1",
         story="The data report has one number for each pass. Mission control wants the total on the last line of the same file.",
         teach="To add to a file you have already read, close it, then open it again in the mode that fits. \"a\" keeps everything and writes at the end. \"w\" would erase the numbers you just read.",
         example="""
             file = open("scores.txt", "a")
             file.write("total 30\\n")
             file.close()
         """,
         task=["Read report.txt, which has one whole number on each line.", "Add one line at the end of the same file: the word total, a space, then the sum.", "Keep the numbers that are already there."],
         guided="""
             report = open("report.txt", "r")
             lines = report.readlines()
             report.close()

             total = 0
             for line in lines:
                 total += int(line)

             report = open("report.txt", "w")
             report.write("total " + str(total) + "\\n")
             report.close()
         """,
         light="""
             report = open("report.txt", "r")
             lines = report.readlines()
             report.close()

             # Add up the lines, then add the total to the end of the file
         """,
         hints=["Run it, then look at report.txt below the output. Where did the numbers go?",
                "The sum is right. The problem is how the file is opened the second time.",
                "\"w\" erases the file before it writes.",
                "Open it with \"a\" the second time."],
         tests=[T(files=F("report.txt", "120", "80", "45"), wrote={"report.txt": ["120", "80", "45", "total 245"]}, label="3 passes"), T(files=F("report.txt", "10", "5"), wrote={"report.txt": ["10", "5", "total 15"]}, label="2 passes")],
         requires=[OPENS, _for],
         solution="""
             report = open("report.txt", "r")
             lines = report.readlines()
             report.close()

             total = 0
             for line in lines:
                 total += int(line)

             report = open("report.txt", "a")
             report.write("total " + str(total) + "\\n")
             report.close()
         """),
]

CYBER = [
    make("cyber-20-1", "Failed logins", "20.2",
         story="The server log has one login on each line. Count the ones that failed.",
         teach="split() with nothing inside cuts at spaces and drops the line break too. After that, each field has its own index, starting at 0.",
         example="""
             line = "Tuesday sunny 75\\n"
             parts = line.split()
             print(parts[1])     # sunny
         """,
         task=["Read auth.txt. Each line is a time, a name and a result, with spaces in between.", "Count the lines where the result is fail.", "Print the count."],
         guided="""
             file = open("auth.txt", "r")
             lines = file.readlines()
             file.close()

             failed = 0
             for line in lines:
                 parts = line.split()
                 if parts[1] == "fail":
                     failed += 1

             print("Failed:", failed)
         """,
         light="""
             file = open("auth.txt", "r")
             lines = file.readlines()
             file.close()

             # Count the lines where the result is fail
         """,
         hints=["Run it and look at Memory. Which value in parts is the result?",
                "parts[1] is the name, so it never equals fail.",
                "Count from 0: the time, the name, then the result.",
                "Test parts[2]."],
         tests=[T(nums=[3], files=F("auth.txt", "0801 ana ok", "0802 ben fail", "0802 ben fail", "0805 cam ok", "0809 ben fail"), label="3 failures", tag="split_field", coach="The code tests the wrong part of the line. Count the fields from 0."), T(nums=[1], files=F("auth.txt", "1200 dee fail", "1201 dee ok"), label="1 failure", tag="split_field")],
         requires=[OPENS, _for, _split],
         solution="""
             file = open("auth.txt", "r")
             lines = file.readlines()
             file.close()

             failed = 0
             for line in lines:
                 parts = line.split()
                 if parts[2] == "fail":
                     failed += 1

             print("Failed:", failed)
         """),
    make("cyber-20-2", "Build the block list", "20.2",
         story="Anyone with more than 5 failed logins gets blocked. The firewall reads their names from a file.",
         teach="A program can read one file and write another. Test one field on each line, and write a different field to the output.",
         example="""
             out = open("adults.txt", "w")
             for line in ["Ann,22", "Bo,9"]:
                 parts = line.split(",")
                 if int(parts[1]) >= 18:
                     out.write(parts[0] + "\\n")
             out.close()
         """,
         task=["Read attempts.txt. Each line is a name, a comma, then the number of failed logins.", "Write the name of everyone with more than 5 to blocked.txt, one on each line."],
         guided="""
             file = open("attempts.txt", "r")
             lines = file.readlines()
             file.close()

             out = open("blocked.txt", "w")
             for line in lines:
                 parts = line.split(",")
                 if parts[1] > 5:
                     out.write(parts[0] + "\\n")
             out.close()
         """,
         light="""
             file = open("attempts.txt", "r")
             lines = file.readlines()
             file.close()

             # Write the names with more than 5 to blocked.txt
         """,
         hints=["Read the error. Which two types is Python trying to compare?",
                "parts[1] looks like a number, but split() only makes strings.",
                "Convert it before you compare it.",
                "Use int(parts[1]) > 5."],
         tests=[T(files=F("attempts.txt", "ana,2", "ben,9", "cam,5", "dee,14"), wrote={"blocked.txt": ["ben", "dee"]}, label="Two to block"), T(files=F("attempts.txt", "eli,6", "fay,1"), wrote={"blocked.txt": ["eli"]}, label="One to block")],
         requires=[OPENS, _for, _split],
         solution="""
             file = open("attempts.txt", "r")
             lines = file.readlines()
             file.close()

             out = open("blocked.txt", "w")
             for line in lines:
                 parts = line.split(",")
                 if int(parts[1]) > 5:
                     out.write(parts[0] + "\\n")
             out.close()
         """),
    make("cyber-20-3", "Clean the log", "20.1",
         story="Most of this log is noise. Make a clean copy without the DEBUG lines.",
         teach="A line from readlines() already ends with \"\\n\". If you write the line back and add another \"\\n\", you get blank lines. Either write the line as it is, or strip it and add your own.",
         example="""
             line = "keep me\\n"
             copy = open("copy.txt", "w")
             copy.write(line)
             copy.close()
         """,
         task=["Read events.txt. The first word on each line is DEBUG, INFO or ALERT.", "Write every line that doesn't start with DEBUG to clean.txt, in the same order.", "Leave no blank lines in between."],
         guided="""
             file = open("events.txt", "r")
             lines = file.readlines()
             file.close()

             clean = open("clean.txt", "w")
             for line in lines:
                 parts = line.split()
                 if parts[0] != "DEBUG":
                     clean.write(line + "\\n")
             clean.close()
         """,
         light="""
             file = open("events.txt", "r")
             lines = file.readlines()
             file.close()

             # Write every line except the DEBUG ones to clean.txt
         """,
         hints=["Run it, then look at clean.txt below the output. What is between the lines?",
                "Look at lines in Memory. Each one already ends with a line break.",
                "The code adds a second line break to each line.",
                "Write line by itself, without the extra \"\\n\"."],
         tests=[T(files=F("events.txt", "INFO started", "DEBUG x is 4", "ALERT new login", "DEBUG x is 5", "INFO stopped"), wrote={"clean.txt": ["INFO started", "ALERT new login", "INFO stopped"]}, label="Mixed log"), T(files=F("events.txt", "DEBUG a", "ALERT port open", "INFO done"), wrote={"clean.txt": ["ALERT port open", "INFO done"]}, label="DEBUG first")],
         requires=[OPENS, _for, use("if", "Uses if inside the loop", "Use if to leave out the DEBUG lines.", "loop_filter")],
         solution="""
             file = open("events.txt", "r")
             lines = file.readlines()
             file.close()

             clean = open("clean.txt", "w")
             for line in lines:
                 parts = line.split()
                 if parts[0] != "DEBUG":
                     clean.write(line)
             clean.close()
         """),
    make("cyber-20-4", "Busiest hour", "20.2",
         story="When does the network work hardest? The report needs the hour and the number of requests.",
         teach="When you find a new highest value, save everything you want to report about it. If you update the number but not its label, the two won't match at the end.",
         example="""
             best = 0
             winner = ""
             for line in ["Ann,12", "Bo,30", "Cy,8"]:
                 parts = line.split(",")
                 if int(parts[1]) > best:
                     best = int(parts[1])
                     winner = parts[0]
             print(winner, best)     # Bo 30
         """,
         task=["Read traffic.txt. Each line is an hour, a comma, then the number of requests.", "Print the hour that had the most requests.", "Print how many requests it had."],
         guided="""
             file = open("traffic.txt", "r")
             lines = file.readlines()
             file.close()

             most = 0
             busiest = ""
             for line in lines:
                 parts = line.split(",")
                 requests = int(parts[1])
                 if requests > most:
                     most = requests
                 busiest = parts[0]

             print("Hour:", busiest)
             print("Requests:", most)
         """,
         light="""
             file = open("traffic.txt", "r")
             lines = file.readlines()
             file.close()

             # Find the hour with the most requests, and print both
         """,
         hints=["Run it. The number is right, but which hour does it name?",
                "busiest changes on every line, so it always ends up as the last hour.",
                "It should change only when a new highest value turns up.",
                "Indent busiest = parts[0] so it sits under the if."],
         tests=[T(nums=[14, 900], files=F("traffic.txt", "9,310", "14,900", "20,450"), label="Busiest at 14", tol=0.001, traps=[trap(20, "related_field", "That is the last hour in the file. Save the hour only when you find a new highest value.")]), T(nums=[6, 700], files=F("traffic.txt", "6,700", "12,650"), label="Busiest at 6", tol=0.001)],
         requires=[OPENS, _for, _split],
         solution="""
             file = open("traffic.txt", "r")
             lines = file.readlines()
             file.close()

             most = 0
             busiest = ""
             for line in lines:
                 parts = line.split(",")
                 requests = int(parts[1])
                 if requests > most:
                     most = requests
                     busiest = parts[0]

             print("Hour:", busiest)
             print("Requests:", most)
         """),
]


def _pull(title, text, lines, want, solution):
    return {"title": title, "text": text, "lines": lines, "want": want, "solution": solution}


_BLURB = "Lines from a file are coming in. Write one expression that pulls the right value out of every line."
GAMES = {
    "air": {"id": "air-20-game", "kind": "decoder", "title": "Log decoder", "theme": "air", "blurb": _BLURB, "rounds": [
        _pull("Callsigns", "Pull out the callsign from each line.", ["Viper,F1,31000", "Rook,F4,18500", "Nova,F2,27000", "Atlas,F9,40250"], ["Viper", "Rook", "Nova", "Atlas"], 'line.split(",")[0]'),
        _pull("Altitudes", "Pull out the altitude from each line, as a whole number.", ["Viper,F1,31000", "Rook,F4,18500", "Nova,F2,27000", "Atlas,F9,40250"], [31000, 18500, 27000, 40250], 'int(line.split(",")[2])'),
        _pull("Fuel used", "Each line has the fuel before and after a flight. Work out how much each jet used.", ["Viper 9000 4200", "Rook 8000 3500", "Nova 7500 7000", "Atlas 9900 1100"], [4800, 4500, 500, 8800], "int(line.split()[1]) - int(line.split()[2])"),
    ]},
    "space": {"id": "space-20-game", "kind": "decoder", "title": "Telemetry decoder", "theme": "space", "blurb": _BLURB, "rounds": [
        _pull("Satellite types", "Pull out the type of each satellite.", ["Ember;recon;512", "Slate;comms;780", "Tide;nav;20200", "Drift;elint;610"], ["recon", "comms", "nav", "elint"], 'line.split(";")[1]'),
        _pull("Voltages", "Pull out the voltage from each line, as a decimal number.", ["panel 1 28.4", "panel 2 27.9", "panel 3 30.1", "panel 4 12.6"], [28.4, 27.9, 30.1, 12.6], "float(line.split()[2])"),
        _pull("Pass length", "Each line has a start and an end minute. Work out how long each pass lasted.", ["Alaska,10,22", "Guam,31,39", "Norway,45,60", "Hawaii,70,71"], [12, 8, 15, 1], 'int(line.split(",")[2]) - int(line.split(",")[1])'),
    ]},
    "cyber": {"id": "cyber-20-game", "kind": "decoder", "title": "Packet parser", "theme": "cyber", "blurb": _BLURB, "rounds": [
        _pull("Who was it?", "Pull out the name from each line.", ["0801 ana ok", "0802 ben fail", "0805 cam ok", "0809 dee fail"], ["ana", "ben", "cam", "dee"], "line.split()[1]"),
        _pull("Ports", "Pull out the port, which is the last field, as a whole number.", ["web:open:443", "mail:open:25", "files:shut:21", "guest:open:8080"], [443, 25, 21, 8080], 'int(line.split(":")[2])'),
        _pull("Total traffic", "Each line has megabytes sent, then received. Add the two for each machine.", ["kiosk,120,30", "laptop,45,900", "camera,800,5", "router,60,60"], [150, 945, 805, 120], 'int(line.split(",")[1]) + int(line.split(",")[2])'),
    ]},
}
