"""Lesson 14: writing while loops."""
from .kit import C, READS, T, trap, use

TITLE = "While loops"
OBJECTIVES = {
    "14.1": "Write counting loops with the ITEM pattern",
    "14.2": "Write loops that stop on a condition or sentinel value",
    "14.3": "Use totals, counts and if statements inside loops",
}
_while = use("while", "Uses while", "Repeat the work with a while loop.")
_NEED = [READS, _while]

AIR = [
    {"id": "air-14-1", "title": "Countdown", "objective": "14.1",
     "story": "The launch crew wants a countdown that can start from any number.",
     "teach": "A counting loop has four parts, called ITEM: Initialize a variable, Test it, Execute the work, and Modify the variable. Without the last part, the loop never stops.",
     "example": 'step = 1              # Initialize\nwhile step <= 3:      # Test\n    print("Step", step)   # Execute\n    step += 1         # Modify',
     "task": ["Read the starting number, a whole number.", "Print each number from there down to 1.", "After the loop, print LIFTOFF."],
     "starter": {"guided": 'count = int(input("Start from: "))\n\nwhile count >= 1:\n    print(count)\n    # Change count here, or the loop never stops\n\nprint("LIFTOFF")\n',
                 "light": 'count = int(input("Start from: "))\n\n# Count down to 1, then print LIFTOFF\n'},
     "hints": ["Name the four parts: where does count start, when does the loop stop, what does it do, and what changes?",
               "One part is missing. If count never changes, the condition is always True.",
               "The numbers go down, so count has to get smaller each time.",
               "Add count -= 1 inside the loop, after the print. Keep LIFTOFF outside the loop.",
               C('while count >= 1:\n    print(count)\n    count -= 1\n\nprint("LIFTOFF")')],
     "tests": [T([3], text=["LIFTOFF"], seq=[3, 2, 1], label="From 3"), T([5], text=["LIFTOFF"], seq=[5, 4, 3, 2, 1], label="From 5", check="printed.upper().count('LIFTOFF') == 1", why="LIFTOFF should print once, after the loop.")],
     "requires": _NEED,
     "solution": 'n = int(input())\nwhile n > 0:\n    print(n)\n    n -= 1\nprint("LIFTOFF")'},
    {"id": "air-14-2", "title": "Fuel every pod", "objective": "14.3",
     "story": "Each aircraft carries a different number of fuel pods, and no two are filled the same. Add them all up.",
     "teach": "To build a total, start it at 0 before the loop. Inside the loop, read a value and add it to the total.",
     "example": 'total = 0\ncount = 1\nwhile count <= 3:\n    total += count\n    count += 1\nprint(total)   # 6',
     "task": ["Read the number of pods.", "Use a loop to read the pounds of fuel in each pod.", "After the loop, print the total."],
     "starter": {"guided": 'pods = int(input("Pods: "))\n\ncount = 0\nwhile count < pods:\n    total = 0\n    pounds = int(input("Pounds: "))\n    total += pounds\n    count += 1\n\nprint("Total:", total)\n',
                 "light": 'pods = int(input("Pods: "))\n\n# Read the pounds for each pod, then print the total\n'},
     "hints": ["Run it and look at Memory. The total ends up holding only the last pod. Why?",
               "Every line inside the loop runs again for each pod, including the one that sets total to 0.",
               "Something you want to do only once belongs before the loop.",
               "Move total = 0 above the while line. Leave total += pounds inside.",
               C('count = 0\ntotal = 0\nwhile count < pods:\n    pounds = int(input("Pounds: "))\n    total += pounds\n    count += 1\n\nprint("Total:", total)')],
     "tests": [T([3, 100, 200, 150], [450], label="3 pods", traps=[trap(150, "accumulator_reset", "Only the last pod was counted. Set total to 0 once, before the loop.")]), T([1, 900], [900], label="1 pod"), T([4, 10, 20, 30, 40], [100], label="4 pods")],
     "requires": _NEED,
     "solution": 'n = int(input())\nc = 0\ntotal = 0\nwhile c < n:\n    total += int(input())\n    c += 1\nprint("Total:", total)'},
    {"id": "air-14-3", "title": "Flight log", "objective": "14.2",
     "story": "Pilots log each flight in minutes and type -1 when they are done. Nobody knows in advance how many flights there will be.",
     "teach": "A sentinel is a special value that means stop. Read the first value before the loop, and read the next one as the last line inside the loop. That way the sentinel is never processed.",
     "example": 'price = int(input("Price, or 0 to stop: "))\ntotal = 0\nwhile price != 0:\n    total += price\n    price = int(input("Price, or 0 to stop: "))\nprint(total)',
     "task": ["Read flight times in minutes until the value is -1.", "Print the total minutes.", "Print the number of flights. Don't count the -1."],
     "starter": {"guided": 'minutes = int(input("Minutes, or -1 to stop: "))\ntotal = 0\nflights = 0\n\nwhile minutes != -1:\n    minutes = int(input("Minutes, or -1 to stop: "))\n    total += minutes\n    flights += 1\n\nprint("Total:", total, "Flights:", flights)\n',
                 "light": '# Read minutes until -1\n\n\n# Print the total and the number of flights\n'},
     "hints": ["Trace it by hand with 45, then 60, then -1. Which value gets added first?",
               "The first value is read before the loop, but the loop replaces it before it is ever used.",
               "The order inside the loop should be: use the value, then read the next one.",
               "Make the input line the last line inside the loop.",
               C('total = 0\nflights = 0\nwhile minutes != -1:\n    total += minutes\n    flights += 1\n    minutes = int(input("Minutes, or -1 to stop: "))\n\nprint("Total:", total, "Flights:", flights)')],
     "tests": [T([45, 60, 30, -1], [135, 3], label="3 flights", tol=0.001, traps=[trap(89, "sentinel_counted", "The first flight was skipped and the -1 was added. Read the next value at the end of the loop."), trap(134, "sentinel_counted", "The -1 was added to the total. Read the next value at the end of the loop.")]),
               T([200, -1], [200, 1], label="1 flight", tol=0.001), T([-1], [0], label="No flights", tol=0.001)],
     "requires": _NEED,
     "solution": 'm = int(input())\ntotal = 0\nn = 0\nwhile m != -1:\n    total += m\n    n += 1\n    m = int(input())\nprint("Total:", total, "Flights:", n)'},
    {"id": "air-14-4", "title": "Peak altitude", "objective": "14.3",
     "story": "The flight recorder holds altitudes from the whole sortie. The debrief needs the highest one, and how often the crew flew high.",
     "teach": "To find a maximum, remember the best value so far. Inside the loop, use an if to replace it whenever a bigger value arrives.",
     "example": 'best = 0\nscore = int(input("Score, or 0 to stop: "))\nwhile score != 0:\n    if score > best:\n        best = score\n    score = int(input("Score, or 0 to stop: "))\nprint(best)',
     "task": ["Read altitudes until the value is 0.", "Print the highest altitude.", "Print how many altitudes were above 20000."],
     "starter": {"guided": 'altitude = int(input("Altitude, or 0 to stop: "))\nhighest = 0\nhigh_count = 0\n\nwhile altitude != 0:\n    highest = altitude\n    high_count += 1\n    altitude = int(input("Altitude, or 0 to stop: "))\n\nprint("Highest:", highest, "Above 20000:", high_count)\n',
                 "light": '# Read altitudes until 0\n\n\n# Print the highest, and how many were above 20000\n'},
     "hints": ["Run it and look at Memory. highest changes every time, even when the new altitude is lower.",
               "Only replace highest when the new altitude is bigger. That needs an if.",
               "The count has a rule too. It should go up only when the altitude is above 20000.",
               "Use two separate if statements inside the loop. One value can match both.",
               C('highest = 0\nhigh_count = 0\nwhile altitude != 0:\n    if altitude > highest:\n        highest = altitude\n    if altitude > 20000:\n        high_count += 1\n    altitude = int(input("Altitude, or 0 to stop: "))\n\nprint("Highest:", highest, "Above:", high_count)')],
     "tests": [T([12000, 31000, 25000, 0], [31000, 2], label="Peak in the middle", tol=0.001, traps=[trap(25000, "loop_filter", "That is the last altitude, not the highest. Use an if before you replace highest."), trap(3, "loop_filter", "Every altitude was counted. Count only those above 20000.")]),
               T([9000, 20000, 0], [20000, 0], label="None above 20000", tol=0.001), T([40000, 22000, 21000, 5000, 0], [40000, 3], label="Peak at the start", tol=0.001)],
     "requires": _NEED + [use("if", "Uses if inside the loop", "Use if to decide which values matter.", "loop_filter")],
     "solution": 'a = int(input())\nbest = 0\nn = 0\nwhile a != 0:\n    if a > best:\n        best = a\n    if a > 20000:\n        n += 1\n    a = int(input())\nprint("Highest:", best, "Count:", n)'},
]

SPACE = [
    {"id": "space-14-1", "title": "Orbit log", "objective": "14.1",
     "story": "Mission control wants a line in the log for every lap the satellite completes.",
     "teach": "A counting loop has four parts, called ITEM: Initialize a variable, Test it, Execute the work, and Modify the variable.",
     "example": 'day = 1               # Initialize\nwhile day <= 3:       # Test\n    print("Day", day)     # Execute\n    day += 1          # Modify',
     "task": ["Read the number of laps, a whole number.", "Print every lap number, from 1 up to and including that number."],
     "starter": {"guided": 'laps = int(input("Laps: "))\n\nlap = 0\nwhile lap < laps:\n    print("Lap", lap)\n    lap += 1\n',
                 "light": 'laps = int(input("Laps: "))\n\n# Print every lap number\n'},
     "hints": ["Run it with 3. Which number is first, and which is last? What should they be?",
               "The log starts at lap 1, so change where the variable starts.",
               "Now check the last lap. With <, the loop stops before it gets there.",
               "Start lap at 1 and test with <=.",
               C('lap = 1\nwhile lap <= laps:\n    print("Lap", lap)\n    lap += 1')],
     "tests": [T([3], seq=[1, 2, 3], label="3 laps"), T([6], seq=[1, 2, 3, 4, 5, 6], label="6 laps")],
     "requires": _NEED,
     "solution": 'n = int(input())\ni = 1\nwhile i <= n:\n    print("Lap", i)\n    i += 1'},
    {"id": "space-14-2", "title": "Climb to orbit", "objective": "14.2",
     "story": "Each engine burn lifts the satellite 25 kilometers. How many burns will it take to reach the target?",
     "teach": "A while loop can run until a goal is met. Write the condition for keeping going, which is the opposite of the goal.",
     "example": 'savings = 0\nweeks = 0\nwhile savings < 100:\n    savings += 30\n    weeks += 1\nprint(weeks)   # 4',
     "task": ["Read the target altitude in kilometers, a whole number.", "Start at 400. Add 25 for each burn until the altitude is at or above the target.", "Print the number of burns.", "Print the final altitude."],
     "starter": {"guided": 'target = int(input("Target: "))\naltitude = 400\nburns = 0\n\nwhile altitude != target:\n    altitude += 25\n\nprint("Burns:", burns, "Altitude:", altitude)\n',
                 "light": 'target = int(input("Target: "))\naltitude = 400\n\n# Burn until you reach the target. Print the burns and the altitude.\n'},
     "hints": ["Try a target of 510 by hand: 400, 425, 450 and so on. Does the altitude ever equal 510?",
               "!= keeps going forever if the altitude jumps past the target.",
               "Keep burning while the altitude is less than the target.",
               "Count each burn too. Both updates go inside the loop.",
               C('altitude = 400\nburns = 0\nwhile altitude < target:\n    altitude += 25\n    burns += 1\n\nprint("Burns:", burns, "Altitude:", altitude)')],
     "tests": [T([500], [4, 500], label="Target 500", tol=0.001, traps=[trap(5, "off_by_one", "That is one burn too many. Stop as soon as the altitude reaches the target.")]), T([510], [5, 525], label="Target 510", tol=0.001), T([400], [0, 400], label="Already there", tol=0.001)],
     "requires": _NEED,
     "solution": 't = int(input())\na = 400\nb = 0\nwhile a < t:\n    a += 25\n    b += 1\nprint("Burns:", b, "Altitude:", a)'},
    {"id": "space-14-3", "title": "Average signal", "objective": "14.3",
     "story": "A ground station takes several signal readings on each pass. Mission planning only wants the average.",
     "teach": "To build a total, start it at 0 before the loop and add to it inside. Work out the average once, after the loop has finished.",
     "example": 'total = 0\ncount = 0\nwhile count < 4:\n    total += 10\n    count += 1\nprint(total / count)   # 10.0',
     "task": ["Read the number of readings.", "Use a loop to read each reading with float().", "After the loop, print the average."],
     "starter": {"guided": 'readings = int(input("Readings: "))\n\ncount = 0\nwhile count < readings:\n    total = 0\n    total += float(input("Signal: "))\n    count += 1\n\nprint("Average:", total / readings)\n',
                 "light": 'readings = int(input("Readings: "))\n\n# Read each signal, then print the average\n'},
     "hints": ["Run it and look at Memory. The total holds only the last reading. Why?",
               "Every line inside the loop runs again each time, including the one that sets total to 0.",
               "Something you want to do only once belongs before the loop.",
               "Move total = 0 above the while line. Divide after the loop.",
               C('count = 0\ntotal = 0\nwhile count < readings:\n    total += float(input("Signal: "))\n    count += 1\n\nprint("Average:", total / readings)')],
     "tests": [T([3, 40, 50, 75], [55], label="3 readings", traps=[trap(25, "accumulator_reset", "Only the last reading was counted. Set total to 0 once, before the loop."), trap(165, "wrong_output", "That is the total. Divide it by the number of readings.")]), T([2, 10.5, 20], [15.25], label="2 readings")],
     "requires": _NEED,
     "solution": 'n = int(input())\ni = 0\ntotal = 0\nwhile i < n:\n    total += float(input())\n    i += 1\nprint("Average:", total / n)'},
    {"id": "space-14-4", "title": "Cold spots", "objective": "14.3",
     "story": "The satellite sends temperatures from every panel. The value -999 means the message is over, and it isn't a real temperature.",
     "teach": "To find a minimum, remember the lowest value so far. Inside the loop, use an if to replace it whenever a lower value arrives.",
     "example": 'time = int(input("Time, or 0 to stop: "))\nbest = time\nwhile time != 0:\n    if time < best:\n        best = time\n    time = int(input("Time, or 0 to stop: "))\nprint(best)',
     "task": ["Read temperatures until the value is -999.", "Print the lowest temperature.", "Print how many temperatures were below 0. Don't count the -999."],
     "starter": {"guided": 'temp = int(input("Temperature, or -999 to stop: "))\nlowest = temp\nbelow = 0\n\nwhile temp != -999:\n    temp = int(input("Temperature, or -999 to stop: "))\n    if temp < lowest:\n        lowest = temp\n    if temp < 0:\n        below += 1\n\nprint("Lowest:", lowest, "Below zero:", below)\n',
                 "light": '# Read temperatures until -999\n\n\n# Print the lowest, and how many were below 0\n'},
     "hints": ["Run it. The lowest temperature is -999. Where did that come from?",
               "The loop reads a new value and uses it before the while line can check it.",
               "The order inside the loop should be: use the value, then read the next one.",
               "Make the input line the last line inside the loop.",
               C('lowest = temp\nbelow = 0\nwhile temp != -999:\n    if temp < lowest:\n        lowest = temp\n    if temp < 0:\n        below += 1\n    temp = int(input("Temperature, or -999 to stop: "))\n\nprint("Lowest:", lowest, "Below zero:", below)')],
     "tests": [T([12, -40, -5, -999], [-40, 2], label="Two below zero", tol=0.001, traps=[trap(-999, "sentinel_counted", "The -999 was treated as a temperature. Read the next value at the end of the loop."), trap(12, "loop_filter", "That isn't the lowest. Replace it whenever a lower value arrives.")]),
               T([30, 18, -999], [18, 0], label="None below zero", tol=0.001), T([-7, 5, -999], [-7, 1], label="Coldest first", tol=0.001)],
     "requires": _NEED + [use("if", "Uses if inside the loop", "Use if to decide which values matter.", "loop_filter")],
     "solution": 't = int(input())\nlow = t\nn = 0\nwhile t != -999:\n    if t < low:\n        low = t\n    if t < 0:\n        n += 1\n    t = int(input())\nprint("Lowest:", low, "Below zero:", n)'},
]

CYBER = [
    {"id": "cyber-14-1", "title": "Port sweep", "objective": "14.1",
     "story": "Your scanner can check one simulated port. Teach it to check a whole range on the training network.",
     "teach": "A counting loop has four parts, called ITEM: Initialize a variable, Test it, Execute the work, and Modify the variable.",
     "example": 'page = 4              # Initialize\nwhile page <= 6:      # Test\n    print("Page", page)   # Execute\n    page += 1         # Modify',
     "task": ["Read the first port, then the last port.", "Print every port number from the first to the last, including both."],
     "starter": {"guided": 'first = int(input("First port: "))\nlast = int(input("Last port: "))\n\nport = first\nwhile port < last:\n    print("Checking", port)\n    port += 1\n',
                 "light": '# Read the first and last port\n\n\n# Print every port in the range\n'},
     "hints": ["Run it with 20 and 23. Which port is missing?",
               "The loop stops as soon as the condition is False. What is port at that moment?",
               "< leaves out the last port. Another operator includes it.",
               "Test with port <= last.",
               C('port = first\nwhile port <= last:\n    print("Checking", port)\n    port += 1')],
     "tests": [T([20, 23], seq=[20, 21, 22, 23], label="Ports 20 to 23"), T([80, 80], seq=[80], label="A single port")],
     "requires": _NEED,
     "solution": 'a = int(input())\nb = int(input())\nwhile a <= b:\n    print("Checking", a)\n    a += 1'},
    {"id": "cyber-14-2", "title": "Console unlock", "objective": "14.2",
     "story": "The practice console stays locked until someone types the right word. It should also remember how many tries that took.",
     "teach": "A while loop can run until a goal is met. Write the condition for keeping going, and read a new value inside the loop so the condition can change.",
     "example": 'answer = input("Ready? ")\nwhile answer != "yes":\n    answer = input("Ready? ")\nprint("Go")',
     "task": ["Read guesses until the guess is falcon.", "Print UNLOCKED.", "Print the number of tries, including the right one."],
     "starter": {"guided": 'guess = input("Password: ")\ntries = 0\n\nwhile guess != "falcon":\n    guess = input("Password: ")\n    tries += 1\n\nprint("UNLOCKED after", tries, "tries")\n',
                 "light": '# Read guesses until the guess is falcon\n\n\n# Print UNLOCKED and the number of tries\n'},
     "hints": ["Suppose the very first guess is right. How many tries is that, and what does the starter print?",
               "One guess has already been read before the loop starts.",
               "The loop counts only the guesses made inside it, so the first one is missing.",
               "Start tries at 1.",
               C('tries = 1\nwhile guess != "falcon":\n    guess = input("Password: ")\n    tries += 1\n\nprint("UNLOCKED after", tries, "tries")')],
     "tests": [T(["1234", "letmein", "falcon"], [3], ["UNLOCKED"], label="Third try", tol=0.001, traps=[trap(2, "off_by_one", "The first guess wasn't counted. It was read before the loop.")]), T(["falcon"], [1], ["UNLOCKED"], label="First try", tol=0.001)],
     "requires": _NEED,
     "solution": 'g = input()\nn = 1\nwhile g != "falcon":\n    g = input()\n    n += 1\nprint("UNLOCKED", n)'},
    {"id": "cyber-14-3", "title": "Big uploads", "objective": "14.3",
     "story": "The AI analyst has a list of uploads to check. Only the big ones are worth a closer look.",
     "teach": "Put an if inside a loop to act on only some of the values. The rest pass through without being counted.",
     "example": 'count = 1\neven = 0\nwhile count <= 6:\n    if count % 2 == 0:\n        even += 1\n    count += 1\nprint(even)   # 3',
     "task": ["Read the number of uploads.", "Use a loop to read the size of each one in megabytes, as a whole number.", "Print how many are over 500.", "Print the total size of those big uploads."],
     "starter": {"guided": 'uploads = int(input("Uploads: "))\n\ncount = 0\nbig = 0\ntotal = 0\nwhile count < uploads:\n    size = int(input("Megabytes: "))\n    big += 1\n    total += size\n    count += 1\n\nprint("Big:", big, "Total:", total)\n',
                 "light": 'uploads = int(input("Uploads: "))\n\n# Read each size. Print how many are over 500, and their total.\n'},
     "hints": ["Run it. Every upload is counted, even the small ones.",
               "Two lines should run only for big uploads. Which two?",
               "Put an if inside the loop, right after you read the size.",
               "Indent big += 1 and total += size under the if. Leave count += 1 outside it.",
               C('count = 0\nbig = 0\ntotal = 0\nwhile count < uploads:\n    size = int(input("Megabytes: "))\n    if size > 500:\n        big += 1\n        total += size\n    count += 1\n\nprint("Big:", big, "Total:", total)')],
     "tests": [T([4, 120, 900, 500, 650], [2, 1550], label="4 uploads", tol=0.001, traps=[trap(2170, "loop_filter", "Every upload was added. Put the updates inside an if."), trap(2050, "boundary", "500 is not over 500. Use >.")]), T([2, 10, 20], [0], label="None are big", tol=0.001)],
     "requires": _NEED + [use("if", "Uses if inside the loop", "Use if to decide which values matter.", "loop_filter")],
     "solution": 'n = int(input())\ni = 0\nbig = 0\ntotal = 0\nwhile i < n:\n    s = int(input())\n    if s > 500:\n        big += 1\n        total += s\n    i += 1\nprint("Big:", big, "Total:", total)'},
    {"id": "cyber-14-4", "title": "Traffic report", "objective": "14.3",
     "story": "The network monitor sends requests per second until the shift ends, then sends -1. Turn the stream into a two-number report.",
     "teach": "A sentinel is a special value that means stop. Read the first value before the loop, and read the next one as the last line inside the loop.",
     "example": 'n = int(input("Number, or 0 to stop: "))\ntotal = 0\nwhile n != 0:\n    total += n\n    n = int(input("Number, or 0 to stop: "))\nprint(total)',
     "task": ["Read values until the value is -1. There will be at least one real value.", "Print the average. Don't include the -1.", "Print the highest value."],
     "starter": {"guided": 'requests = int(input("Requests, or -1 to stop: "))\ntotal = 0\ncount = 0\npeak = 0\n\nwhile requests != -1:\n    total += requests\n    count += 1\n    peak = requests\n    requests = int(input("Requests, or -1 to stop: "))\n\nprint("Average:", total, "Peak:", peak)\n',
                 "light": '# Read requests until -1\n\n\n# Print the average and the peak\n'},
     "hints": ["Two things need fixing: the average and the peak. Take them one at a time.",
               "An average is the total divided by how many values there were. You already count them.",
               "peak changes every time, even when the new value is lower.",
               "Use an if so that peak changes only when requests is bigger. Print total / count.",
               C('total = 0\ncount = 0\npeak = 0\nwhile requests != -1:\n    total += requests\n    count += 1\n    if requests > peak:\n        peak = requests\n    requests = int(input("Requests, or -1 to stop: "))\n\nprint("Average:", total / count, "Peak:", peak)')],
     "tests": [T([10, 50, 45, -1], [35, 50], label="3 values", traps=[trap(105, "wrong_output", "That is the total. Divide it by the count."), trap(26, "sentinel_counted", "The -1 was included. Read the next value at the end of the loop."), trap(45, "loop_filter", "That is the last value, not the highest. Use an if.")]), T([80, 20, -1], [50, 80], label="Peak at the start"), T([12, -1], [12], label="1 value")],
     "requires": _NEED + [use("if", "Uses if inside the loop", "Use if to decide which values matter.", "loop_filter")],
     "solution": 'r = int(input())\ntotal = 0\nn = 0\npeak = 0\nwhile r != -1:\n    total += r\n    n += 1\n    if r > peak:\n        peak = r\n    r = int(input())\nprint("Average:", total / n, "Peak:", peak)'},
]


def _board(face, *rows):
    """A map: S start, G goal, # blocked. face is 0 right, 1 down, 2 left, 3 up."""
    return {"face": face, "map": list(rows)}


# The same program must work on every board in a round, so counting squares by hand can't win.
_LINE = [_board(0, "S......G"), _board(0, "S...G")]
_HOOK = [_board(0, "S.....#", "#####.#", "#####.#", "#####G#"), _board(0, "S...##", "###.##", "###.##", "###.##", "###.##", "###G##")]
_SPIRAL = [_board(0, "S......", "######.", "...G##.", ".#####.", "......."), _board(0, "S....", "####.", ".G##.", ".###.", ".....")]
_STAIR = [_board(0, "S.##", "#..#", "##..", "###G"), _board(0, "S.####", "#..###", "##..##", "###..#", "####..", "#####G")]


def _flip(boards):
    """The same maps upside down, so every right turn becomes a left turn."""
    return [_board(b["face"], *reversed(b["map"])) for b in boards]


def _straight():
    return {"title": "Straight ahead", "text": "Keep moving until you reach the goal. The two maps have different lengths.", "boards": _LINE,
            "start": "# Move until at_goal() is True\nforward()\n", "solution": "while not at_goal():\n    forward()"}


def _hook(side):
    return {"title": "One turn", "text": "Move while the way ahead is clear. Then turn %s, and carry on to the goal." % side, "boards": _HOOK if side == "right" else _flip(_HOOK),
            "start": "while clear():\n    forward()\n# Turn, then keep going\n", "solution": "while clear():\n    forward()\n%s()\nwhile not at_goal():\n    forward()" % side}


def _spiral(side):
    return {"title": "Around the block", "text": "Every corner turns %s. Each time around the loop, decide: is the way clear, or is it time to turn?" % side, "boards": _SPIRAL if side == "right" else _flip(_SPIRAL),
            "start": "while not at_goal():\n    # Use an if and an else here\n    forward()\n", "solution": "while not at_goal():\n    if clear():\n        forward()\n    else:\n        %s()" % side}


_STAIRS = {"title": "Down the stairs", "text": "The path repeats: one square ahead, one square down. Put one full step inside the loop, and end it facing the way you started.", "boards": _STAIR,
           "start": "while not at_goal():\n    forward()\n    # Turn, move, and turn back\n", "solution": "while not at_goal():\n    forward()\n    right()\n    forward()\n    left()"}

_BLURB = "Write a program that steers to the goal. The same program has to work on both maps, so use a while loop in place of counting squares."
GAMES = {
    "air": {"id": "air-14-game", "kind": "autopilot", "title": "Autopilot", "theme": "air", "blurb": _BLURB, "rounds": [_straight(), _hook("right"), _spiral("right")]},
    "space": {"id": "space-14-game", "kind": "autopilot", "title": "Docking run", "theme": "space", "blurb": _BLURB, "rounds": [_straight(), _hook("left"), _spiral("left")]},
    "cyber": {"id": "cyber-14-game", "kind": "autopilot", "title": "Packet runner", "theme": "cyber", "blurb": _BLURB, "rounds": [_straight(), _hook("right"), _STAIRS]},
}
