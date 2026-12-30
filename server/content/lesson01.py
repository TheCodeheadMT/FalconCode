"""Lesson 1: the tutorial. Every cadet does it once, before choosing a mission.

Each challenge has starter code for three help levels. A cadet's first mission
uses "guided", the second uses "light", and the third starts from a blank file.

"task" is the list of things the cadet must do. "story", "teach" and "example" are
shown apart from it as background. Hints go from a nudge to the key lines, and must
make sense for all three help levels.
"""
from .kit import C, T

TITLE = "Getting started"

TUTORIAL = [
    {"id": "tut-1", "title": "Power up the base", "objective": "2.1",
     "story": "The base is dark. Every system here runs on Python, and the main console is waiting for its first command.",
     "teach": "print() shows text on the screen. Put the text inside quotation marks so Python knows it is text and not a command.",
     "example": 'print("Lights on")',
     "task": ["Print the words FALCON ONLINE.", "Select Launch to check your work."],
     "starter": {"guided": '# Print FALCON ONLINE\nprint("")\n'},
     "hints": ["Which command shows text on the screen? The example uses it.",
               "The words you want to show go inside the quotation marks.",
               "Match the capital letters exactly: FALCON ONLINE.",
               C('print("FALCON ONLINE")')],
     "tests": [T(text=["FALCON ONLINE"], label="Prints FALCON ONLINE")],
     "solution": 'print("FALCON ONLINE")'},
    {"id": "tut-2", "title": "Report for duty", "objective": "2.2",
     "story": "The console is awake and wants to know who is in charge.",
     "teach": "A variable is a name that holds a value. The = sign stores the value on the right in the name on the left. Use the name later without quotation marks.",
     "example": 'base = "Falcon"\nprint("Welcome to", base)',
     "task": ["Store your callsign in a variable named callsign.", "Print Reporting for duty: followed by the variable."],
     "starter": {"guided": 'callsign = ""\nprint("Reporting for duty:", )\n'},
     "hints": ["You need two things: a line that stores a value, and a line that prints it.",
               "Your callsign is text, so it needs quotation marks when you store it.",
               "In print(), put a comma after the message, then the variable name.",
               "Write the variable name without quotation marks. With them, Python prints the word callsign.",
               C('callsign = "Viper"\nprint("Reporting for duty:", callsign)')],
     "tests": [T(text=["reporting for duty"], vars={"callsign": "str"}, label="Prints your report",
                 check="len(ns['callsign'].strip()) > 0 and ns['callsign'] in printed",
                 why="Give callsign a value, and print the variable after the message.")],
     "solution": 'callsign = "Viper"\nprint("Reporting for duty:", callsign)'},
    {"id": "tut-3", "title": "Fix the broken console", "objective": "2.1",
     "story": "Someone left a broken startup script. It has two bugs. Reading errors is a skill you will use on every mission, so select Run and see what Python says.",
     "teach": "An error message tells you the line number and the kind of problem. Fix one problem, run again, and read the next message.",
     "example": "SyntaxError    Python can't read the line\nNameError      Python doesn't know that name",
     "task": ["Fix the bug in line 2, so it prints Crew ready: 4.", "Fix the bug in line 4, so it prints Seats left: 2."],
     "starter": {"guided": 'crew = 4\nprint("Crew ready:, crew)\n# When that line works, fix this one too:\nprint("Seats left:", 6 - crw)\n'},
     "hints": ["Select Run. The error message names the line to look at first.",
               "Count the quotation marks on line 2. They come in pairs.",
               "The text Crew ready: needs its closing quotation mark before the comma.",
               "Now run it again. On line 4, compare the variable name with the one on line 1.",
               C('crew = 4\nprint("Crew ready:", crew)\nprint("Seats left:", 6 - crew)')],
     "tests": [T(nums=[4, 2], text=["crew ready", "seats left"], label="Prints both lines")],
     "solution": 'crew = 4\nprint("Crew ready:", crew)\nprint("Seats left:", 6 - crew)'},
]
