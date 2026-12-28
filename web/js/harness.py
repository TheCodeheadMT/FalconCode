"""Runs and grades student code.

This one file is used in two places: the browser (inside Pyodide) and the
test suite (ordinary Python). Keep it free of browser-only code.
"""
import ast
import builtins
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
        if type(value).__name__ in ("int", "float", "str", "bool") and not name.startswith("__"):
            seen = past.setdefault(name, [])
            text = _show(value)
            if not seen or seen[-1] != text:
                seen.append(text)


class _Out(io.StringIO):
    def write(self, text):
        if self.tell() > MAX_OUTPUT:
            raise OutputLimit("Your program printed too much. Check for a loop that never stops.")
        return super().write(text)


def _show(value):
    text = repr(value)
    return text if len(text) <= 80 else text[:77] + "..."


def run_once(source, inputs=(), seed=None, preset=None):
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

    ns = {"__name__": "__main__", "input": fake_input, **(preset or {})}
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
        {"name": k, "type": type(v).__name__, "value": _show(v), "past": [p for p in past.get(k, [])[:13] if p != _show(v)][:12]}
        for k, v in ns.items()
        if not k.startswith("__") and k != "input" and type(v).__name__ in ("int", "float", "str", "bool", "list")
    ]
    return {"screen": screen.getvalue(), "printed": printed.getvalue(), "error": error,
            "memory": memory, "unused_inputs": len(queue), "ns": ns}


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
    if kind == "TypeError":
        if "positional argument" in msg or "required keyword" in msg:
            return "arguments"
        if "nonetype" in msg:
            return "missing_return"
        if "str" in msg:
            return "type_conversion"
        return "type_other"
    if kind == "ValueError":
        if "invalid literal for int" in msg or "could not convert string" in msg:
            return "int_of_decimal" if re.search(r"'-?\d+\.\d*'", msg) else "bad_conversion"
        return "value_other"
    if kind == "EOFError" and "while" in features(source):
        return "loop_condition"
    return {"ZeroDivisionError": "divide_by_zero", "EOFError": "too_many_inputs",
            "AttributeError": "wrong_function", "ModuleNotFoundError": "missing_import",
            "ImportError": "missing_import", "OutputLimit": "infinite_loop", "LoopLimit": "infinite_loop"}.get(kind, "other_error")


def _same(got, want):
    if isinstance(want, bool) or isinstance(want, str) or want is None:
        return got is want if want is None or isinstance(want, bool) else got == want
    return isinstance(got, (int, float)) and not isinstance(got, bool) and abs(got - want) <= 0.011


def _check_call(ns, c, source):
    """Returns (why, tag), both None when the function gives the right value."""
    name = c["fn"]
    shown = "%s(%s)" % (name, ", ".join(repr(a) for a in c["args"]))
    if not callable(ns.get(name)):
        return "Define a function named %s()." % name, "no_function"
    got, printed, error = call_fn(ns, name, c["args"])
    if error:
        return "%s stopped with %s: %s" % (shown, error["type"], error["msg"]), tag_error(error, source)
    if _same(got, c["want"]):
        return None, None
    if got is None:
        return "%s should return %r, but it returned nothing." % (shown, c["want"]), "print_vs_return" if printed.strip() else "missing_return"
    return "%s should return %r, but it returned %s." % (shown, c["want"], _show(got)), None


def _join(values):
    text = ", ".join("%g" % v for v in values[:12])
    return text + ", ..." if len(values) > 12 else text or "no numbers"


def grade(source, ch):
    """Check source against every test. Returns a JSON-friendly report."""
    checks, tag, coach, error = [], None, None, None
    used = features(source)
    results = []
    for i, t in enumerate(ch["tests"]):
        r = run_once(source, t.get("inputs", ()), t.get("seed"))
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
        if not why and t.get("check"):
            env = {"ns": r["ns"], "nums": nums, "printed": r["printed"]}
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
            tag = tag or found
        checks.append({"ok": why is None, "label": label, "why": why, "inputs": t.get("inputs", []),
                       "got": r["printed"].strip()[:200]})

    all_tests = all(c["ok"] for c in checks)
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
        tag = ("not_called" if no_output and idle else "no_output" if no_output
               else "hard_coded" if some_pass and reads and "input()" not in used else "wrong_output")
    first = results[0]
    return {"passed": passed, "checks": checks, "tag": None if passed else tag, "coach": coach,
            "error": error, "screen": first["screen"], "memory": first["memory"]}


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


def play_json(source, args_json):
    args = json.loads(args_json)
    if args["game"] == "sentry":
        return json.dumps(sift(source, args["rows"]))
    if args["game"] == "relay":
        return json.dumps(chain(source, args["round"]))
    return json.dumps([drive(source, b) for b in args["boards"]])


def run_json(source, args_json):
    args = json.loads(args_json)
    r = run_once(source, args.get("inputs", ()), preset=args.get("preset"))
    r.pop("ns")
    r["tag"] = tag_error(r["error"], source) if r["error"] else None
    return json.dumps(r)


def grade_json(source, challenge_json):
    return json.dumps(grade(source, json.loads(challenge_json)))
