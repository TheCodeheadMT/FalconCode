"""Lesson 18: reading and writing files."""
from .kit import F, OPENS, READS, T, make, use

TITLE = "Files"
OBJECTIVES = {
    "18.1": "Explain why programs keep data in files",
    "18.2": "Trace code that opens, reads and closes a file",
    "18.3": "Trace code that writes to a file, and choose r, w or a",
    "18.4": "Split a line of text into its parts",
}
_split = use("split()", "Uses split()", "Break the line into parts with split().")

AIR = [
    make("air-18-1", "Open the log", "18.2",
         story="Yesterday's sorties are saved in a file. The debrief starts with how many there were, and which came first.",
         teach="open() connects your program to a file, and close() lets it go. In between, read() gives you the whole file as one string. readlines() gives you a list with one string for each line.",
         example="""
             notes = open("notes.txt", "r")
             lines = notes.readlines()
             notes.close()
             print(lines[0])      # the first line
         """,
         task=["Open sorties.txt and read its lines into a list.", "Close the file.", "Print the number of lines.", "Print the first line."],
         guided="""
             log = open("sorties.txt", "r")
             lines = log.read()
             log.close()

             print("Sorties:", len(lines))
             print("First:", lines[0])
         """,
         light="""
             log = open("sorties.txt", "r")

             # Read the lines, close the file, then print
         """,
         hints=["Run it. The file has 3 lines, but the count is much bigger. What is being counted?",
                "read() gives one long string, so len() counts characters.",
                "Another method gives you a list with one item for each line.",
                "Use readlines() in place of read()."],
         tests=[T(nums=[3], text=["Viper north"], files=F("sorties.txt", "Viper north", "Rook east", "Comet south"), label="3 sorties", tol=0.001, tag="read_vs_readlines"),
                T(nums=[2], text=["Nova west"], files=F("sorties.txt", "Nova west", "Jinx north"), label="2 sorties", tol=0.001, tag="read_vs_readlines")],
         requires=[OPENS],
         solution="""
             log = open("sorties.txt", "r")
             lines = log.readlines()
             log.close()

             print("Sorties:", len(lines))
             print("First:", lines[0])
         """),
    make("air-18-2", "Sign the logbook", "18.3",
         story="The logbook goes back years. A new flight belongs at the end of it, and every old entry has to stay.",
         teach="The second value you give open() is the mode. \"r\" reads. \"w\" writes a fresh file and erases what was there. \"a\" appends, which adds to the end.",
         example="""
             diary = open("diary.txt", "a")
             diary.write("Went for a run\\n")
             diary.close()
         """,
         task=["Read one new entry.", "Add it as a new line at the end of logbook.txt. Keep the old entries.", "Close the file."],
         guided="""
             entry = input("New entry: ")

             book = open("logbook.txt", "w")
             book.write(entry + "\\n")
             book.close()
         """,
         light="""
             entry = input("New entry: ")

             # Add the entry to logbook.txt
         """,
         hints=["Run it, then look at logbook.txt below the output. What happened to the old entries?",
                "Mode \"w\" starts the file over every time.",
                "You want the mode that adds to the end.",
                "Change \"w\" to \"a\"."],
         tests=[T(["Mar 3 Vesper 1.5 hours"], files=F("logbook.txt", "Mar 1 Rook 2.0 hours", "Mar 2 Nova 1.0 hours"), wrote={"logbook.txt": ["Mar 1 Rook 2.0 hours", "Mar 2 Nova 1.0 hours", "Mar 3 Vesper 1.5 hours"]}, label="A third entry"),
                T(["Mar 9 Jinx 3.0 hours"], files=F("logbook.txt", "Mar 8 Atlas 2.5 hours"), wrote={"logbook.txt": ["Mar 8 Atlas 2.5 hours", "Mar 9 Jinx 3.0 hours"]}, label="A second entry")],
         requires=[READS],
         solution="""
             entry = input("New entry: ")

             book = open("logbook.txt", "a")
             book.write(entry + "\\n")
             book.close()
         """),
    make("air-18-3", "Fuel slip", "18.3",
         story="The fuel truck needs a slip with two numbers on it: the gallons, and what they weigh.",
         teach="write() takes only text. Turn a number into text with str() first. write() also doesn't start a new line for you, so add \"\\n\" where a line should end.",
         example="""
             score = 95
             card = open("card.txt", "w")
             card.write(str(score) + "\\n")
             card.close()
         """,
         task=["Read the gallons, a whole number.", "Write the gallons on the first line of slip.txt.", "Write the pounds on the second line. Each gallon weighs 7 pounds here."],
         guided="""
             gallons = int(input("Gallons: "))
             pounds = gallons * 7

             slip = open("slip.txt", "w")
             slip.write(gallons)
             slip.write(pounds)
             slip.close()
         """,
         light="""
             gallons = int(input("Gallons: "))
             pounds = gallons * 7

             # Write both numbers to slip.txt, each on its own line
         """,
         hints=["Read the error. What type does write() want, and what did it get?",
                "Wrap each number in str() before you write it.",
                "Run it again and look at slip.txt. Both numbers are stuck together on one line.",
                "Add \"\\n\" to the end of each one."],
         tests=[T([300], wrote={"slip.txt": ["300", "2100"]}, label="300 gallons"), T([50], wrote={"slip.txt": ["50", "350"]}, label="50 gallons")],
         requires=[READS],
         solution="""
             gallons = int(input("Gallons: "))
             pounds = gallons * 7

             slip = open("slip.txt", "w")
             slip.write(str(gallons) + "\\n")
             slip.write(str(pounds) + "\\n")
             slip.close()
         """),
    make("air-18-4", "One jet, three facts", "18.4",
         story="Each jet's record is one line: its callsign, its base and its altitude, with commas in between.",
         teach="split() cuts a string into a list of parts. With nothing inside, it cuts at spaces. Put another separator in quotes to cut there. A file with the same fields in the same order on every line is called structured, and it is easy to split.",
         example="""
             line = "Ann;22;Texas"
             parts = line.split(";")
             print(parts)      # ['Ann', '22', 'Texas']
             print(parts[2])   # Texas
         """,
         task=["Read the line in jet.txt.", "Split it into its three parts.", "Print the callsign, which is the first part.", "Print the altitude, which is the third part."],
         guided="""
             record = open("jet.txt", "r")
             line = record.read()
             record.close()

             parts = line.split()
             print("Callsign:", parts[0])
             print("Altitude:", parts[2])
         """,
         light="""
             record = open("jet.txt", "r")
             line = record.read()
             record.close()

             # Split the line, then print the callsign and the altitude
         """,
         hints=["Run it and look at Memory. How many values does parts hold?",
                "split() with nothing inside cuts at spaces, and this line has none.",
                "Look at jet.txt. Which character sits between the facts?",
                "Put a comma, in quotes, inside split( )."],
         tests=[T(nums=[31000], text=["Viper"], files=F("jet.txt", "Viper,Falcon Field,31000"), label="Viper"), T(nums=[18500], text=["Rook"], files=F("jet.txt", "Rook,North Ramp,18500"), label="Rook", check="'Ramp' not in printed", why="Only the callsign and altitude should print.")],
         requires=[OPENS, _split],
         solution="""
             record = open("jet.txt", "r")
             line = record.read()
             record.close()

             parts = line.split(",")
             print("Callsign:", parts[0])
             print("Altitude:", parts[2])
         """),
]

SPACE = [
    make("space-18-1", "Second message", "18.2",
         story="Three messages came down on the last pass. The flight director wants to hear the second one.",
         teach="read() gives you one string, so an index picks a single character. readlines() gives you a list of lines, so an index picks a whole line.",
         example="""
             menu = open("menu.txt", "r")
             lines = menu.readlines()
             menu.close()
             print(lines[2])      # the third line
         """,
         task=["Open messages.txt and read its lines into a list.", "Close the file.", "Print the second line."],
         guided="""
             link = open("messages.txt", "r")
             messages = link.read()
             link.close()

             print(messages[1])
         """,
         light="""
             link = open("messages.txt", "r")

             # Read the lines, close the file, then print the second one
         """,
         hints=["Run it. You get one letter. What type is messages?",
                "read() gives one long string, and index 1 is its second character.",
                "You need a list of lines, so an index picks a whole line.",
                "Use readlines() in place of read()."],
         tests=[T(text=["Arrays open"], files=F("messages.txt", "Signal good", "Arrays open", "Camera warm"), label="First file", check="'Signal' not in printed and 'Camera' not in printed", why="Only the second line should print.", tag="read_vs_readlines"),
                T(text=["Fuel at 80"], files=F("messages.txt", "Hello", "Fuel at 80", "Goodbye"), label="Second file", tag="read_vs_readlines")],
         requires=[OPENS],
         solution="""
             link = open("messages.txt", "r")
             messages = link.readlines()
             link.close()

             print(messages[1])
         """),
    make("space-18-2", "Today's status", "18.3",
         story="The status board shows one file, and it should hold only today's status. Yesterday's line has to go.",
         teach="Mode \"w\" starts a file over, and mode \"a\" adds to the end. Data in a file is still there after your program stops. A variable is gone as soon as the program ends.",
         example="""
             sign = open("sign.txt", "w")
             sign.write("Closed today\\n")
             sign.close()
         """,
         task=["Read today's status.", "Make it the only line in status.txt.", "Close the file."],
         guided="""
             today = input("Status: ")

             board = open("status.txt", "a")
             board.write(today + "\\n")
             board.close()
         """,
         light="""
             today = input("Status: ")

             # Replace what status.txt holds
         """,
         hints=["Run it, then look at status.txt below the output. How many lines are there?",
                "Mode \"a\" keeps the old lines and adds yours after them.",
                "You want the mode that starts the file over.",
                "Change \"a\" to \"w\"."],
         tests=[T(["All systems good"], files=F("status.txt", "Low power"), wrote={"status.txt": ["All systems good"]}, label="Replace one line"), T(["Safe mode"], files=F("status.txt", "Old line", "Older line"), wrote={"status.txt": ["Safe mode"]}, label="Replace two lines")],
         requires=[READS],
         solution="""
             today = input("Status: ")

             board = open("status.txt", "w")
             board.write(today + "\\n")
             board.close()
         """),
    make("space-18-3", "Save the settings", "18.3",
         story="The satellite reads its settings from a file, one on each line. Two settings on the same line would confuse it.",
         teach="print() moves to a new line by itself. write() doesn't. Put \"\\n\" at the end of the text wherever a line should end.",
         example="""
             todo = open("todo.txt", "w")
             todo.write("laundry\\n")
             todo.write("homework\\n")
             todo.close()
         """,
         task=["Read a mode, then a target.", "Write the mode on the first line of settings.txt.", "Write the target on the second line."],
         guided="""
             mode = input("Mode: ")
             target = input("Target: ")

             settings = open("settings.txt", "w")
             settings.write(mode)
             settings.write(target)
             settings.close()
         """,
         light="""
             mode = input("Mode: ")
             target = input("Target: ")

             # Write both to settings.txt, each on its own line
         """,
         hints=["Run it, then look at settings.txt below the output.",
                "Both words ended up on one line. write() doesn't move to a new line.",
                "\"\\n\" is the character that ends a line.",
                "Add + \"\\n\" to the text in each write()."],
         tests=[T(["scan", "Pacific"], wrote={"settings.txt": ["scan", "Pacific"]}, label="Scan"), T(["sleep", "none"], wrote={"settings.txt": ["sleep", "none"]}, label="Sleep")],
         requires=[READS],
         solution="""
             mode = input("Mode: ")
             target = input("Target: ")

             settings = open("settings.txt", "w")
             settings.write(mode + "\\n")
             settings.write(target + "\\n")
             settings.close()
         """),
    make("space-18-4", "Free-form note", "18.4",
         story="An operator typed a note in plain sentences. There are no fields in it, only words.",
         teach="A file of plain sentences is unstructured. There is no fixed order to rely on, but split() with nothing inside still cuts it into words at every space and line break.",
         example="""
             text = "the sky is clear"
             words = text.split()
             print(len(words))   # 4
             print(words[3])     # clear
         """,
         task=["Read all of note.txt as one string.", "Split it into words.", "Print how many words there are.", "Print the last word."],
         guided="""
             note = open("note.txt", "r")
             text = note.read()
             note.close()

             words = text.split(",")
             print("Words:", len(words))
             print("Last:", words[len(words) - 1])
         """,
         light="""
             note = open("note.txt", "r")
             text = note.read()
             note.close()

             # Split the text into words, then print the count and the last word
         """,
         hints=["Run it and look at Memory. How many values does words hold?",
                "The code cuts at commas, but this note has none.",
                "Words are separated by spaces.",
                "Leave the parentheses of split() empty."],
         tests=[T(nums=[7], text=["clear"], files=F("note.txt", "Panel two is slow", "Sky is clear"), label="7 words", tol=0.001, tag="split_field", coach="The text was cut in the wrong places. Check what sits between the words."),
                T(nums=[4], text=["tomorrow"], files=F("note.txt", "Check the antenna tomorrow"), label="4 words", tol=0.001, tag="split_field")],
         requires=[OPENS, _split],
         solution="""
             note = open("note.txt", "r")
             text = note.read()
             note.close()

             words = text.split()
             print("Words:", len(words))
             print("Last:", words[len(words) - 1])
         """),
]

CYBER = [
    make("cyber-18-1", "Stop typing", "18.1",
         story="An operator types in the failed logins by hand every morning. The server already saves them in a file.",
         teach="A file beats input() when there is a lot of data or you run the program often. Nobody has to retype it, so nobody makes a typing mistake, and the program runs the same way every time.",
         example="""
             guests = open("guests.txt", "r")
             names = guests.readlines()
             guests.close()
             print(len(names))
         """,
         task=["Open failed.txt and read its lines into a list. Each line is one failed login.", "Close the file.", "Print how many failed logins there are."],
         guided="""
             first = input("Failed login: ")
             second = input("Failed login: ")
             third = input("Failed login: ")

             failed = [first, second, third]
             print("Failed logins:", len(failed))
         """,
         light="""
             # Read failed.txt, then print how many lines it has
         """,
         hints=["Nobody is there to type. Where are the logins already saved?",
                "Replace the three input() lines with code that opens the file.",
                "readlines() gives you a list with one item for each line.",
                "Open the file with open(\"failed.txt\", \"r\"), call readlines(), then close it."],
         tests=[T(nums=[5], files=F("failed.txt", "ana", "ben", "ana", "cam", "ana"), label="5 failed logins", tol=0.001), T(nums=[2], files=F("failed.txt", "dee", "eli"), label="2 failed logins", tol=0.001)],
         requires=[OPENS],
         solution="""
             log = open("failed.txt", "r")
             failed = log.readlines()
             log.close()

             print("Failed logins:", len(failed))
         """),
    make("cyber-18-2", "Too early", "18.2",
         story="The report is empty because the program lets go of the file before it reads anything.",
         teach="Files follow three steps, always in this order: open, use, close. After close(), the file can't be read or written. Closing matters because it saves your changes and frees the file for other programs.",
         example="""
             letter = open("letter.txt", "r")   # open
             text = letter.read()               # use
             letter.close()                     # close
             print(text)
         """,
         task=["Read all of alert.txt as one string.", "Close the file after you read it.", "Print the text.", "Print how many characters it has."],
         guided="""
             alert = open("alert.txt", "r")
             alert.close()
             text = alert.read()

             print(text)
             print("Characters:", len(text))
         """,
         light="""
             alert = open("alert.txt", "r")

             # Read the text, close the file, then print
         """,
         hints=["Read the error. What was the file's state when read() ran?",
                "The steps are open, use, close. Which two are the wrong way around?",
                "You can still use text after the file is closed. You can't use alert.",
                "Move alert.close() below the line that reads."],
         tests=[T(nums=[13], text=["Port 443 open"], files={"alert.txt": "Port 443 open"}, label="Port alert", tol=0.001), T(nums=[8], text=["All good"], files={"alert.txt": "All good"}, label="No alert", tol=0.001)],
         requires=[OPENS],
         solution="""
             alert = open("alert.txt", "r")
             text = alert.read()
             alert.close()

             print(text)
             print("Characters:", len(text))
         """),
    make("cyber-18-3", "Alert history", "18.3",
         story="Every alert goes into one long history file. The numbers in it matter later, so nothing can be erased.",
         teach="Each mode allows one kind of work. \"r\" only reads. \"w\" writes and erases the old file first. \"a\" writes at the end and keeps what was there. write() takes text, so use str() on numbers.",
         example="""
             visits = 12
             tally = open("tally.txt", "a")
             tally.write("Visits " + str(visits) + "\\n")
             tally.close()
         """,
         task=["Read the number of attempts, a whole number.", "Add a line to history.txt that says attempts, a space, then the number.", "Keep the lines that are already there."],
         guided="""
             attempts = int(input("Attempts: "))

             history = open("history.txt", "r")
             history.write("attempts " + str(attempts) + "\\n")
             history.close()
         """,
         light="""
             attempts = int(input("Attempts: "))

             # Add a line such as: attempts 12
         """,
         hints=["Read the error. What isn't the file, according to Python?",
                "Mode \"r\" is only for reading.",
                "Two modes can write. Only one of them keeps the old lines.",
                "Open the file with \"a\"."],
         tests=[T([12], files=F("history.txt", "attempts 7", "attempts 3"), wrote={"history.txt": ["attempts 7", "attempts 3", "attempts 12"]}, label="12 attempts"), T([90], files=F("history.txt", "attempts 1"), wrote={"history.txt": ["attempts 1", "attempts 90"]}, label="90 attempts")],
         requires=[READS],
         solution="""
             attempts = int(input("Attempts: "))

             history = open("history.txt", "a")
             history.write("attempts " + str(attempts) + "\\n")
             history.close()
         """),
    make("cyber-18-4", "Login record", "18.4",
         story="Login records use colons between the fields. This account just signed in again, so its count goes up by one.",
         teach="split() always gives you a list of strings, even when a part looks like a number. Turn that part into a number with int() before you do math.",
         example="""
             line = "apples:6"
             parts = line.split(":")
             print(int(parts[1]) + 1)   # 7
         """,
         task=["Read the line in account.txt. Its fields are name, role and logins, with colons in between.", "Print the name.", "Print the number of logins, plus 1."],
         guided="""
             record = open("account.txt", "r")
             line = record.read()
             record.close()

             parts = line.split(":")
             print("Name:", parts[0])
             print("Logins:", parts[2] + 1)
         """,
         light="""
             record = open("account.txt", "r")
             line = record.read()
             record.close()

             # Print the name, then the logins plus 1
         """,
         hints=["Read the error. Which two types is Python trying to add?",
                "parts[2] looks like a number, but split() only makes strings.",
                "You have turned text into a whole number before.",
                "Wrap parts[2] in int(), then add 1."],
         tests=[T(nums=[15], text=["ana"], files=F("account.txt", "ana:admin:14"), label="ana", tol=0.001), T(nums=[100], text=["ben"], files=F("account.txt", "ben:guest:99"), label="ben", tol=0.001)],
         requires=[OPENS, _split],
         solution="""
             record = open("account.txt", "r")
             line = record.read()
             record.close()

             parts = line.split(":")
             print("Name:", parts[0])
             print("Logins:", int(parts[2]) + 1)
         """),
]


def _books(name, old, new, record, sep, fields):
    """Four programs with one blank each. solution is one answer that works."""
    file, last = name + ".txt", record.split(sep)[-1]
    return [
        {"title": "Keep the old lines", "text": f"Fill in the mode so {file} keeps its old lines and gains a new one.", "files": F(file, *old), "goal": {file: [*old, new]},
         "code": f'log = open("{file}", ____)\nlog.write("{new}\\n")\nlog.close()', "solution": '"a"'},
        {"title": "One item per line", "text": "Fill in the method so the program counts the lines in the file.", "files": F(file, *old, new), "screen": [str(len(old) + 1)], "tag": "read_vs_readlines",
         "code": f'log = open("{file}", "r")\nlines = log.____\nlog.close()\nprint(len(lines))', "solution": "readlines()"},
        {"title": "Cut the line", "text": f"Fill in the separator so the program prints the {fields}.", "files": F("record.txt", record), "screen": [last], "tag": "split_field",
         "code": 'record = open("record.txt", "r")\nline = record.read()\nrecord.close()\nparts = line.split(____)\nprint(parts[2])', "solution": f'"{sep}"'},
        {"title": "Save a number", "text": "Fill in what goes inside the first write(), so total.txt holds the total on a line of its own.", "files": F("total.txt", "0"), "goal": {"total.txt": ["45", "done"]},
         "code": 'total = 20 + 25\nfile = open("total.txt", "w")\nfile.write(____)\nfile.write("done\\n")\nfile.close()', "solution": 'str(total) + "\\n"'},
    ]


_BLURB = "Each program has one blank. Fill it in so the file, or the screen, ends up exactly as shown."
GAMES = {
    "air": {"id": "air-18-game", "kind": "logbook", "title": "Flight logbook", "theme": "air", "blurb": _BLURB,
            "rounds": _books("flights", ["Rook 2.0", "Nova 1.5"], "Vesper 3.0", "Viper,North Ramp,31000", ",", "altitude")},
    "space": {"id": "space-18-game", "kind": "logbook", "title": "Data recorder", "theme": "space", "blurb": _BLURB,
              "rounds": _books("passes", ["Alaska good", "Guam weak"], "Norway good", "Lantern 4;recon;512", ";", "altitude")},
    "cyber": {"id": "cyber-18-game", "kind": "logbook", "title": "Evidence file", "theme": "cyber", "blurb": _BLURB,
              "rounds": _books("events", ["ana login", "ben logout"], "cam login", "ana:admin:14", ":", "number of logins")},
}
