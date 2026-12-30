"""Runs and grades student code.

This one file is used in two places: the browser (inside Pyodide) and the
test suite (ordinary Python). Keep it free of browser-only code.
"""
import ast
import builtins
import copy
import io
import json
import keyword
import random
import re
import sys
import tokenize

NUMBER = re.compile(r"(?<![\w.])-?\d[\d,]*(?:\.\d+)?(?:e[+-]?\d+)?", re.I)
MAX_OUTPUT = 20000
MAX_STEPS = 200000


class OutputLimit(Exception):
    """The program printed far more than any challenge needs."""


class LoopLimit(Exception):
    """The program ran far more lines than any challenge needs."""


def _watch(past=None):
    """Count the cadet's lines as they run, and note how variables change early on."""
    steps = 0

    def line(frame, event, arg):
        nonlocal steps
        steps += 1
        if steps > MAX_STEPS:
            raise LoopLimit("Your program ran %d lines and still wasn't done. Check for a loop that never stops." % MAX_STEPS)
        if past is not None and steps < 600 and frame.f_code.co_name == "<module>":
            _note(past, frame.f_locals)
        return line

    return lambda frame, event, arg: line if frame.f_code.co_filename == "mission.py" else None


def _note(past, ns):
    for name, value in list(ns.items()):
        if type(value).__name__ in ("int", "float", "str", "bool", "list") and not name.startswith("__"):
            seen = past.setdefault(name, [])
            text = _show(value)
            if not seen or seen[-1] != text:
                seen.append(text)


class _Out(io.StringIO):
    def write(self, text):
        if self.tell() > MAX_OUTPUT:
            raise OutputLimit("Your program printed too much. Check for a loop that never stops.")
        return super().write(text)


class _File(io.StringIO):
    """A pretend text file. It behaves like a real one but never touches the computer."""

    def __init__(self, disk, name, mode):
        super().__init__(disk[name] if mode == "r" else "")
        self._disk, self._name, self._mode = disk, name, mode

    def _need(self, mode):
        if self.closed:
            raise ValueError("I/O operation on closed file.")
        if (self._mode == "r") != (mode == "r"):
            raise io.UnsupportedOperation("not readable" if mode == "r" else "not writable")

    def read(self, *size):
        self._need("r")
        return super().read(*size)

    def readline(self, *size):
        self._need("r")
        return super().readline(*size)

    def readlines(self, *hint):
        self._need("r")
        return super().readlines(*hint)

    def __iter__(self):
        self._need("r")
        return self

    def write(self, text):
        self._need("w")
        if not isinstance(text, str):
            raise TypeError("write() argument must be str, not %s" % type(text).__name__)
        if len(self._disk[self._name]) > MAX_OUTPUT:
            raise OutputLimit("Your program wrote too much. Check for a loop that never stops.")
        self._disk[self._name] += text
        return len(text)

    def writelines(self, lines):
        for text in lines:
            self.write(text)

    def __repr__(self):
        return "<_io.TextIOWrapper name=%r mode=%r encoding='utf-8'>" % (self._name, self._mode)


_File.__name__ = "_io.TextIOWrapper"          # so error messages match real Python


def _opener(disk, handles):
    """Build the open() a cadet's program sees."""
    def fake_open(file, mode="r", *_args, **_options):
        if not isinstance(file, str):
            raise TypeError("expected str, bytes or os.PathLike object, not %s" % type(file).__name__)
        kind = mode.replace("t", "") if isinstance(mode, str) else mode
        if kind not in ("r", "w", "a"):
            raise ValueError("invalid mode: %r" % (mode,))
        if kind == "r" and file not in disk:
            raise FileNotFoundError(2, "No such file or directory", file)
        if kind == "w":
            disk[file] = ""
        disk.setdefault(file, "")
        handles.append(_File(disk, file, kind))
        return handles[-1]
    return fake_open


def _show(value):
    text = repr(value)
    return text if len(text) <= 80 else text[:77] + "..."


def run_once(source, inputs=(), seed=None, preset=None, files=None):
    """Execute source with queued input() answers and capture what happened."""
    queue = [str(i) for i in inputs]
    screen, printed = _Out(), _Out()

    class Tee:
        def write(self, text):
            screen.write(text)
            printed.write(text)
            return len(text)

        def flush(self):
            pass

    def fake_input(prompt=""):
        screen.write(str(prompt))
        if not queue:
            screen.write("\n")
            raise EOFError("Your program asked for more input than the mission provides.")
        answer = queue.pop(0)
        screen.write(answer + "\n")
        return answer

    disk, handles = dict(files or {}), []
    ns = {"__name__": "__main__", "input": fake_input, "open": _opener(disk, handles), **(preset or {})}
    error = None
    old, past = sys.stdout, {}
    random.seed(seed)
    try:
        code = compile(source, "mission.py", "exec")
        sys.stdout = Tee()
        sys.settrace(_watch(past))
        exec(code, ns)
    except SyntaxError as e:
        error = {"type": type(e).__name__, "msg": e.msg or "invalid syntax", "line": e.lineno}
    except BaseException as e:
        line, tb = None, e.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename == "mission.py":
                line = tb.tb_lineno
            tb = tb.tb_next
        error = {"type": type(e).__name__, "msg": str(e), "line": line}
    finally:
        sys.settrace(None)
        sys.stdout = old
    memory = [
        {"name": k, "type": type(v).__name__, "value": _show(v), "past": [p for p in past.get(k, [])[:13] if p != _show(v)][:4 if isinstance(v, list) else 12]}
        for k, v in ns.items()
        if not k.startswith("__") and k != "input" and type(v).__name__ in ("int", "float", "str", "bool", "list")
    ]
    return {"screen": screen.getvalue(), "printed": printed.getvalue(), "error": error,
            "memory": memory, "unused_inputs": len(queue), "ns": ns, "files": disk,
            "wrote": {k: v for k, v in disk.items() if v != (files or {}).get(k)}, "unclosed": sorted({f._name for f in handles if not f.closed})}


def call_fn(ns, name, args):
    """Call a cadet's function. Returns (value, text it printed, error)."""
    fn, out, old = ns.get(name), _Out(), sys.stdout
    try:
        sys.stdout = out
        sys.settrace(_watch())
        return fn(*args), out.getvalue(), None
    except BaseException as e:
        return None, out.getvalue(), {"type": type(e).__name__, "msg": str(e), "line": None}
    finally:
        sys.settrace(None)
        sys.stdout = old


def features(source):
    """Name the language features used, so a challenge can require some."""
    found = set()
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return found
    try:
        words = {t.string for t in tokenize.generate_tokens(io.StringIO(source).readline) if t.type == tokenize.NAME}
        found.update(words & set(keyword.kwlist))
    except (tokenize.TokenError, IndentationError):
        pass
    ops = {ast.FloorDiv: "//", ast.Mod: "%", ast.Pow: "**", ast.Div: "/"}
    for node in ast.walk(tree):
        if isinstance(node, ast.BinOp):
            found.add(ops.get(type(node.op), "arith"))
        elif isinstance(node, ast.AugAssign):
            found.add("compound")
            found.add(ops.get(type(node.op), "arith"))
        elif isinstance(node, ast.Call):
            f = node.func
            if isinstance(f, ast.Name):
                found.add(f.id + "()")
            elif isinstance(f, ast.Attribute):
                found.add(f.attr + "()")
        elif isinstance(node, (ast.Import, ast.ImportFrom)):
            names = [a.name for a in node.names] if isinstance(node, ast.Import) else [node.module]
            found.update("import " + n for n in names if n)
        elif isinstance(node, ast.FunctionDef):
            found.add("def " + node.name)
        elif isinstance(node, ast.Assign):
            found.add("assign")
        elif isinstance(node, ast.Subscript):
            found.add("[]")
            if isinstance(node.value, ast.Subscript):
                found.add("[][]")
        elif isinstance(node, ast.For):
            if any(isinstance(n, ast.For) for b in node.body for n in ast.walk(b)):
                found.add("nested for")
    return found


def numbers(text):
    out = []
    for m in NUMBER.findall(text):
        try:
            out.append(float(m.replace(",", "")))
        except ValueError:
            pass
    return out


def _has(nums, want, tol):
    return any(abs(n - want) <= tol for n in nums)


def tag_error(error, source):
    """Map a Python error to the misunderstanding that usually causes it."""
    kind, msg = error["type"], error["msg"].lower()
    if kind in ("IndentationError", "TabError"):
        return "missing_block" if "expected an indented" in msg or "unindent" in msg else "indentation"
    if kind == "SyntaxError":
        if "unterminated" in msg or "eol while scanning" in msg:
            return "quotes"
        if "never closed" in msg or "unmatched" in msg or "does not match" in msg or "unexpected eof" in msg:
            return "brackets"
        if "missing parentheses" in msg:
            return "brackets"
        if "expected ':'" in msg:
            return "missing_colon"
        if "meant '=='" in msg:
            return "assign_vs_equal"
        return "syntax"
    if kind == "NameError":
        m = re.search(r"name '(\w+)'", error["msg"])
        name = m.group(1) if m else ""
        if name in ("math", "random"):
            return "missing_import"
        if hasattr(builtins, name.lower()):
            return "capitalization"
        return "undefined_name"
    if kind == "UnboundLocalError":
        return "local_scope"
    # Saving what append() or remove() gives back replaces the list with None.
    if "nonetype" in msg and re.search(r"=\s*\w+\.(append|remove|sort|insert)\(", source):
        return "append_result"
    if kind == "IndexError":
        if any(re.search(r"\b%s\s*\[\s*%s\s*\]" % (seq, item), source) for item, seq in re.findall(r"\bfor (\w+) in (\w+)\s*:", source)):
            return "item_vs_index"
        return "split_field" if ".split(" in source else "index_range"
    if kind == "FileNotFoundError":
        return "file_name"
    if kind == "UnsupportedOperation" or "invalid mode" in msg:
        return "file_mode"
    if "closed file" in msg:
        return "file_closed"
    if kind == "AttributeError" and re.search(r"'(list|str|int|_io\.textiowrapper)' object", msg):
        return "read_vs_readlines" if "'str'" in msg and ".read()" in source else "list_method"
    if kind == "TypeError":
        if "write() argument" in msg:
            return "write_str"
        if "indices must be integers" in msg:
            return "table_index" if "tuple" in msg else "type_conversion"
        if "interpreted as an integer" in msg and ".pop(" in source:
            return "list_method"
        if "not iterable" in msg or "object is not subscriptable" in msg or "has no len()" in msg:
            return "not_a_list"
        if "'list'" in msg and "str" not in msg:
            return "row_col"
        if "positional argument" in msg or "required keyword" in msg:
            return "arguments"
        if "nonetype" in msg:
            return "missing_return"
        if "str" in msg:
            return "type_conversion"
        return "type_other"
    if kind == "ValueError":
        if "list.remove" in msg:
            return "list_method"
        if "invalid literal for int" in msg or "could not convert string" in msg:
            if ".split(" in source and re.search(r"'[^'\d]+'", msg):
                return "header_row"
            return "int_of_decimal" if re.search(r"'-?\d+\.\d*'", msg) else "bad_conversion"
        return "value_other"
    if kind == "EOFError" and "while" in features(source):
        return "loop_condition"
    return {"ZeroDivisionError": "divide_by_zero", "EOFError": "too_many_inputs",
            "AttributeError": "wrong_function", "ModuleNotFoundError": "missing_import",
            "ImportError": "missing_import", "OutputLimit": "infinite_loop", "LoopLimit": "infinite_loop"}.get(kind, "other_error")


def _same(got, want):
    if isinstance(want, list):
        return isinstance(got, list) and len(got) == len(want) and all(_same(a, b) for a, b in zip(got, want))
    if isinstance(want, bool) or isinstance(want, str) or want is None:
        return got is want if want is None or isinstance(want, bool) else got == want
    return isinstance(got, (int, float)) and not isinstance(got, bool) and abs(got - want) <= 0.011


def _check_call(ns, c, source):
    """Returns (why, tag), both None when the function gives the right value."""
    name = c["fn"]
    shown = "%s(%s)" % (name, ", ".join(repr(a) for a in c["args"]))
    if not callable(ns.get(name)):
        return "Define a function named %s()." % name, "no_function"
    got, printed, error = call_fn(ns, name, copy.deepcopy(c["args"]))
    if error:
        return "%s stopped with %s: %s" % (shown, error["type"], error["msg"]), tag_error(error, source)
    if _same(got, c["want"]):
        return None, None
    if got is None:
        return "%s should return %r, but it returned nothing." % (shown, c["want"]), "print_vs_return" if printed.strip() else "missing_return"
    return "%s should return %r, but it returned %s." % (shown, c["want"], _show(got)), None


def _rows(text):
    """Lines of text without the spaces at the end or the blank lines after the last one."""
    rows = [x.rstrip() for x in text.split("\n")]
    while rows and not rows[-1]:
        rows.pop()
    return rows


def _check_file(name, got, want, before):
    """Compare a file with the lines it should hold. Returns (why, tag)."""
    if got is None:
        return "Your program should write a file named %s." % name, "not_written"
    rows, old = _rows(got), _rows(before or "")
    if rows == want:
        return None, None
    why = "%s should hold: %s. It holds: %s." % (name, " / ".join(want), " / ".join(rows) or "nothing")
    if not rows or got == before:
        return why, "not_written"
    if [x for x in rows if x] == want:
        return "%s has blank lines between the real ones." % name, "line_break"
    if len(rows) < len(want) and "".join(rows) == "".join(want):
        return why, "newline"
    if old and (want[:len(old)] == old) != (rows[:len(old)] == old):
        return why, "file_mode"
    return why, None


def _check_lines(got, want):
    """Compare printed rows, ignoring extra spaces. Returns (why, tag)."""
    rows = [" ".join(x.split()) for x in got.split("\n") if x.strip()]
    if rows == want:
        return None, None
    if " ".join(rows) == " ".join(want):
        return "The right values printed, but the line breaks are in the wrong places.", "nested_break"
    for i, x in enumerate(want):
        if i >= len(rows) or rows[i] != x:
            return 'Line %d should be "%s", but it was "%s".' % (i + 1, x, rows[i][:60] if i < len(rows) else ""), None
    return "Your program printed %d lines, but it should print %d." % (len(rows), len(want)), None


def _join(values):
    text = ", ".join("%g" % v for v in values[:12])
    return text + ", ..." if len(values) > 12 else text or "no numbers"


def grade(source, ch):
    """Check source against every test. Returns a JSON-friendly report."""
    checks, tag, coach, error = [], None, None, None
    used = features(source)
    results = []
    for i, t in enumerate(ch["tests"]):
        r = run_once(source, t.get("inputs", ()), t.get("seed"), files=t.get("files"))
        results.append(r)
        label = t.get("label") or "Test %d" % (i + 1)
        if r["error"]:
            error = error or r["error"]
            checks.append({"ok": False, "label": label, "why": "%s: %s" % (r["error"]["type"], r["error"]["msg"])})
            continue
        nums = numbers(r["printed"])
        tol = t.get("tol", 0.011)
        why = found = None
        for want in t.get("nums", ()):
            if not _has(nums, want, tol):
                why = "Expected to see %g in the output." % want
                break
        if not why:
            low = r["printed"].lower()
            for word in t.get("text", ()):
                if word.lower() not in low:
                    why = 'Expected to see "%s" in the output.' % word
                    break
        if not why:
            for word in t.get("absent", ()):
                if re.search(r"\b%s\b" % re.escape(word), r["printed"], re.I):
                    why, found = 'Only one result should print, but "%s" printed too.' % word, "separate_ifs"
                    break
        if not why and "seq" in t and nums != [float(n) for n in t["seq"]]:
            why = "Expected these numbers in order: %s. Your program printed: %s." % (_join(t["seq"]), _join(nums))
            a, b = nums, [float(n) for n in t["seq"]]
            if a and (a == b[1:] or a == b[:-1] or a[1:] == b or a[:-1] == b or [n + 1 for n in a] == b):
                found = "off_by_one"
        if not why:
            for c in t.get("calls", ()):
                why, found = _check_call(r["ns"], c, source)
                if why:
                    break
        if not why:
            for name, want in t.get("vars", {}).items():
                got = r["ns"].get(name)
                if type(got).__name__ != want:
                    why = "The variable %s should hold a %s value." % (name, want)
                    break
        if not why and "lines" in t:
            why, found = _check_lines(r["printed"], t["lines"])
        if not why:
            for name, want in t.get("wrote", {}).items():
                why, found = _check_file(name, r["files"].get(name), want, t.get("files", {}).get(name))
                if why:
                    break
        if not why and t.get("check"):
            env = {"ns": r["ns"], "nums": nums, "printed": r["printed"], "words": re.findall(r"[\w-]+", r["printed"])}
            try:
                ok = bool(eval(t["check"], env))
            except Exception:
                ok = False
            if not ok:
                why = t["why"]
        if why:
            for trap in t.get("traps", ()):
                hit = _has(nums, trap["num"], tol) if "num" in trap else trap["text"].lower() in r["printed"].lower()
                if tag is None and hit:
                    tag, coach = trap["tag"], trap["msg"]
            # The mistake this test was written to catch, once there is some code to judge.
            if tag is None and not found and t.get("tag") and (r["printed"].strip() or r["wrote"] or used & {"range()", "split()"}):
                found, coach = t["tag"], t.get("coach")
            tag = tag or found
        checks.append({"ok": why is None, "label": label, "why": why, "inputs": t.get("inputs", []),
                       "got": r["printed"].strip()[:200]})

    all_tests = all(c["ok"] for c in checks)
    left = next((r["unclosed"] for r in results if r["unclosed"]), None)
    if left and not error:
        checks.append({"ok": False, "label": "Closes every file", "why": "%s was never closed. Call close() when you are done with it." % left[0]})
        tag = tag or "not_closed"
    if ch.get("vary") and not error:
        values = {repr(r["ns"].get(ch["vary"])) for r in results}
        if len(values) < 2:
            checks.append({"ok": False, "label": "Changes every run", "why": "The result was the same every time."})
            tag = tag or "hard_coded"
    for need in ch.get("requires", ()):
        if need["use"] not in used and not error:
            checks.append({"ok": False, "label": need["label"], "why": need["why"]})
            tag = tag or need.get("tag", "requirement_missed")
    if error:
        tag = tag_error(error, source)
    passed = all(c["ok"] for c in checks)
    if not passed and tag is None:
        some_pass = any(c["ok"] for c in checks[:len(results)]) and not all_tests
        no_output = not any(r["printed"].strip() for r in results)
        idle = [u for u in used if u.startswith("def ") and u[4:] + "()" not in used]
        reads = any(t.get("inputs") for t in ch["tests"])
        first_files = ch["tests"][0].get("files")
        tag = ("not_called" if no_output and idle else "no_output" if no_output
               else "hard_coded" if some_pass and (reads and "input()" not in used or first_files and "open()" not in used) else "wrong_output")
    first = results[0]
    return {"passed": passed, "checks": checks, "tag": None if passed else tag, "coach": coach,
            "error": error, "screen": first["screen"], "memory": first["memory"], "wrote": first["wrote"]}


# ---------- minigames ----------

def sift(rule, rows):
    """Sentry: test one Boolean expression against every contact."""
    try:
        code = compile(rule.strip(), "mission.py", "eval")
    except SyntaxError as e:
        error = {"type": type(e).__name__, "msg": e.msg or "invalid syntax", "line": None}
        single = re.search(r"(?<![=!<>])=(?!=)", rule)
        return {"error": error, "tag": "assign_vs_equal" if single else tag_error(error, rule)}
    out = []
    for row in rows:
        try:
            value = eval(code, {}, dict(row))
        except Exception as e:
            error = {"type": type(e).__name__, "msg": str(e), "line": None}
            return {"error": error, "tag": tag_error(error, rule)}
        if not isinstance(value, bool):
            return {"error": {"type": "Not a rule yet", "msg": "Your rule gave %s. Each side of and / or needs its own comparison, so the result is True or False." % _show(value), "line": None}, "tag": "logic_shortcut"}
        out.append(value)
    return {"error": None, "tag": None, "values": out}


def _wrap(names, noted):
    """Swap each function in the cadet's program for one that also records its calls."""
    ns = sys._getframe(2).f_globals
    for name in names:
        ns[name] = noted(ns[name], name)


def chain(expr, game):
    """Relay: run nested function calls and check the value that comes out."""
    names, fail = {f["name"] for f in game["functions"]}, lambda kind, msg, tag: {"error": {"type": kind, "msg": msg, "line": None}, "tag": tag}
    try:
        nodes = list(ast.walk(ast.parse(expr.strip(), mode="eval")))
    except SyntaxError as e:
        return fail("SyntaxError", e.msg or "invalid syntax", tag_error({"type": type(e).__name__, "msg": e.msg or ""}, expr))
    calls = [n for n in nodes if isinstance(n, ast.Call)]
    for n in nodes:
        if isinstance(n, ast.Name) and n.id not in names:
            return fail("No such function", "There is no function named %s here." % n.id, "undefined_name")
        if isinstance(n, ast.Constant) and n.value != game["start"] or not isinstance(n, (ast.Expression, ast.Call, ast.Name, ast.Constant, ast.Load)):
            return fail("Not allowed", "Use only the functions and the starting value, %s." % game["start"], None)
    if len(calls) > game["limit"]:
        return fail("Too many calls", "Use at most %d. You used %d." % (game["limit"], len(calls)), None)
    steps = []

    def noted(fn, name):
        def run(*args):
            value = fn(*args)
            steps.append({"name": name, "args": ", ".join(map(str, args)), "value": str(value)})
            return value
        return run

    r = run_once("\n".join(f["code"] for f in game["functions"]) + "\n__note__()\nresult = " + expr.strip(),
                 preset={"__note__": lambda: _wrap(names, noted)})
    if r["error"]:
        return {"error": {**r["error"], "line": None}, "tag": tag_error(r["error"], expr), "steps": steps}
    value = r["ns"]["result"]
    if value is None:
        return {**fail("The result is None", "The outside function prints but has no return, so it gives back None.", "print_vs_return"), "steps": steps}
    if not isinstance(value, (int, float)):
        return fail("Not a number", "Call a function by adding ( ) with a value inside.", "not_called")
    return {"error": None, "tag": None if value == game["goal"] else "nested_calls", "value": value, "steps": steps}


class _End(Exception):
    """The vehicle hit something, or the program used too many moves."""


def drive(source, board):
    """Autopilot: run a program that steers a vehicle on a grid. Returns every step it took."""
    x, y = next((r.index("S"), i) for i, r in enumerate(board["map"]) if "S" in r)
    here = {"x": x, "y": y, "d": board["face"]}
    path, moves = [[x, y, here["d"]]], ((1, 0), (0, 1), (-1, 0), (0, -1))

    def ahead():
        dx, dy = moves[here["d"]]
        nx, ny = here["x"] + dx, here["y"] + dy
        ok = 0 <= ny < len(board["map"]) and 0 <= nx < len(board["map"][ny]) and board["map"][ny][nx] != "#"
        return nx, ny, ok

    def step():
        path.append([here["x"], here["y"], here["d"]])
        if len(path) > 400:
            raise _End("moves")

    def forward():
        nx, ny, ok = ahead()
        if not ok:
            raise _End("wall")
        here["x"], here["y"] = nx, ny
        step()

    def turn(by):
        here["d"] = (here["d"] + by) % 4
        step()

    def at_goal():
        return board["map"][here["y"]][here["x"]] == "G"

    r = run_once(source, preset={"forward": forward, "left": lambda: turn(-1), "right": lambda: turn(1),
                                 "clear": lambda: ahead()[2], "at_goal": at_goal})
    error = r["error"]
    if error and error["type"] == "_End":
        end, error = error["msg"], None
    elif error and error["type"] == "LoopLimit":
        end, error = "stuck", None
    else:
        end = "error" if error else "goal" if at_goal() else "short"
    tag = tag_error(error, source) if error else {"goal": None, "short": "loop_condition", "wall": "loop_condition"}.get(end, "infinite_loop")
    return {"path": path, "end": end, "error": error, "tag": tag, "line": r["error"] and r["error"]["line"]}


def _fault(kind, msg, tag=None):
    return {"error": {"type": kind, "msg": msg, "line": None}, "tag": tag}


def _plain(text):
    """Forgive quotes, spaces and capital letters in a typed answer."""
    return re.sub(r"[\s'\"]", "", text).lower()


def trace(answer, game):
    """Cargo bay: run a short program one line at a time and check what the cadet predicted."""
    ns, steps, out, old = {}, [], io.StringIO(), sys.stdout
    try:
        sys.stdout = out
        for line in game["code"].split("\n"):
            exec(line, ns)
            steps.append({"line": line, "lists": {k: copy.deepcopy(v) for k, v in ns.items() if isinstance(v, list)}})
    finally:
        sys.stdout = old
    want = out.getvalue().strip()
    got = _plain(answer)
    right = got == _plain(want)
    if not right and re.fullmatch(r"-?\d+(\.\d+)?", got) and re.fullmatch(r"-?\d+(\.\d+)?", want):
        right = float(got) == float(want)
    tag = None if right else next((t for a, t in game["traps"].items() if _plain(a) == got), "list_trace")
    return {"error": None, "tag": tag, "right": right, "printed": want, "steps": steps}


def fill(answer, game):
    """Logbook: put the cadet's answer into the blank, run the program and compare the result."""
    if "\n" in answer or len(answer) > 40:
        return _fault("Too long", "Type only what goes in the blank.")
    r = run_once(game["code"].replace("____", answer), files=game["files"])
    error, base = r["error"], {"files": r["files"], "printed": r["printed"]}
    if error:
        slip = error["type"] in ("SyntaxError", "NameError")
        return {**base, "error": {**error, "line": None}, "tag": tag_error(error, game["code"].replace("____", answer)), "slip": slip, "right": False}
    why = tag = None
    if "screen" in game:
        if _rows(r["printed"]) != game["screen"]:
            why, tag = "The screen shows something else.", game.get("tag", "wrong_output")
    else:
        for name, want in game["goal"].items():
            why, tag = _check_file(name, r["files"].get(name), want, game["files"].get(name))
            if why:
                tag = tag or game.get("tag", "wrong_output")
                break
    return {**base, "error": None, "tag": tag, "why": why, "right": not why}


def glow(source, game):
    """Runway lights: run a program that calls light(), and note each light in order."""
    lit, shape = [], game["shape"]

    def light(*at):
        if len(at) != len(shape):
            raise TypeError("light() takes %d argument%s here, but it got %d" % (len(shape), "" if len(shape) == 1 else "s", len(at)))
        if not all(isinstance(a, int) for a in at):
            raise TypeError("light() needs whole numbers")
        lit.append(list(at))
        if len(lit) > 200:
            raise OutputLimit("Your program turned on more than 200 lights.")

    r = run_once(source, preset={"light": light})
    used = features(source)
    if r["error"]:
        return {"error": r["error"], "tag": tag_error(r["error"], source), "lit": lit}
    if "for" not in used:
        return {**_fault("No for loop yet", "Use a for loop, so the program does the repeating."), "lit": []}
    want = game["want"]
    tag = None
    if lit != want:
        a, b = [x[0] for x in lit], [x[0] for x in want]
        tag = ("nested_ranges" if len(shape) == 2 else "off_by_one" if lit and (lit == want[:-1] or lit[:-1] == want or lit == want[1:] or lit[1:] == want)
               else "range_step" if not lit or a == b[::-1] or game.get("step") else "range_args")
    return {"error": None, "tag": tag, "lit": lit, "right": lit == want}


def pull(expr, game):
    """Decoder: test one expression against every line of a file."""
    try:
        code = compile(expr.strip(), "mission.py", "eval")
    except SyntaxError as e:
        return _fault(type(e).__name__, e.msg or "invalid syntax", tag_error({"type": type(e).__name__, "msg": e.msg or ""}, expr))
    if any(isinstance(n, ast.Name) and n.id not in ("line", "int", "float", "str", "len") for n in ast.walk(ast.parse(expr.strip(), mode="eval"))):
        return _fault("NameError", "The only variable here is line.", "undefined_name")
    out = []
    for line, want in zip(game["lines"], game["want"]):
        try:
            got = eval(code, {"line": line})
        except Exception as e:
            error = {"type": type(e).__name__, "msg": str(e), "line": None}
            out.append({"show": error["type"], "ok": False, "why": "%s: %s" % (error["type"], error["msg"]), "tag": tag_error(error, expr)})
            continue
        same = type(got) is type(want) and got == want
        near = not same and str(got).strip() == str(want)
        tag = None if same else "type_conversion" if near and type(got) is not type(want) else "line_break" if near else "split_field"
        why = None if same else "It gave %s, but the goal is %r." % (_show(got), want)
        out.append({"show": _show(got), "ok": same, "why": why, "tag": tag})
    return {"error": None, "tag": next((x["tag"] for x in out if not x["ok"]), None), "values": out}


def inspect(source, game):
    """Analyst: call the cadet's answer() function on two sets of rows."""
    r = run_once(source)
    if r["error"]:
        return {"error": r["error"], "tag": tag_error(r["error"], source)}
    if not callable(r["ns"].get("answer")):
        return _fault("No function yet", "Keep the line def answer(rows): at the top.", "no_function")
    out = []
    for rows, want in zip(game["sets"], game["want"]):
        got, printed, error = call_fn(r["ns"], "answer", [copy.deepcopy(rows)])
        if error:
            out.append({"show": error["type"], "ok": False, "why": "%s: %s" % (error["type"], error["msg"]), "tag": tag_error(error, source)})
            continue
        ok = _same(got, want)
        why = tag = None
        if got is None:
            why, tag = "The function returned nothing.", "print_vs_return" if printed.strip() else "missing_return"
        elif not ok:
            why = "It returned %s, but the answer is %r." % (_show(got), want)
            tag = "early_return" if _returns_in_loop(source) else "loop_filter"
        out.append({"show": _show(got), "ok": ok, "why": why, "tag": tag})
    return {"error": None, "tag": next((x["tag"] for x in out if not x["ok"]), None), "values": out}


def _returns_in_loop(source):
    """True if some for loop always returns during its first trip."""
    return any(isinstance(n, ast.For) and isinstance(n.body[-1], ast.Return) for n in ast.walk(ast.parse(source)))


def probe(source, ask):
    """Run a cadet's finished program for a milestone game: once for each set of inputs, with any files it reads, or by calling one function."""
    if "fn" in ask:
        ns = run_once(source)["ns"]
        got = [call_fn(ns, ask["fn"], a)[0] for a in ask["args"]]
        return [v if isinstance(v, (int, float)) and not isinstance(v, bool) and abs(v) < 1e6 else None for v in got]
    return [run_once(source, i, files=ask.get("files"))["printed"].strip()[:80] for i in ask["inputs"]]


ROUND_GAMES = {"relay": chain, "trace": trace, "logbook": fill, "lights": glow, "decoder": pull, "analyst": inspect, "probe": probe}


def play_json(source, args_json):
    args = json.loads(args_json)
    if args["game"] == "sentry":
        return json.dumps(sift(source, args["rows"]))
    if args["game"] == "autopilot":
        return json.dumps([drive(source, b) for b in args["boards"]])
    return json.dumps(ROUND_GAMES[args["game"]](source, args["round"]))


def run_json(source, args_json):
    args = json.loads(args_json)
    r = run_once(source, args.get("inputs", ()), preset=args.get("preset"), files=args.get("files"))
    r.pop("ns")
    r["tag"] = tag_error(r["error"], source) if r["error"] else None
    return json.dumps(r)


def grade_json(source, challenge_json):
    return json.dumps(grade(source, json.loads(challenge_json)))
