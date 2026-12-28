"""Runs and grades student code.

This one file is used in two places: the browser (inside Pyodide) and the
test suite (ordinary Python). Keep it free of browser-only code.
"""
import ast
import builtins
import io
import json
import random
import re
import sys

NUMBER = re.compile(r"(?<![\w.])-?\d[\d,]*(?:\.\d+)?(?:e[+-]?\d+)?", re.I)
MAX_OUTPUT = 20000


class OutputLimit(Exception):
    """The program printed far more than any challenge needs."""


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
    old = sys.stdout
    random.seed(seed)
    try:
        code = compile(source, "mission.py", "exec")
        sys.stdout = Tee()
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
        sys.stdout = old
    memory = [
        {"name": k, "type": type(v).__name__, "value": _show(v)}
        for k, v in ns.items()
        if not k.startswith("__") and k != "input" and type(v).__name__ in ("int", "float", "str", "bool", "list")
    ]
    return {"screen": screen.getvalue(), "printed": printed.getvalue(), "error": error,
            "memory": memory, "unused_inputs": len(queue), "ns": ns}


def features(source):
    """Name the language features used, so a challenge can require some."""
    found = set()
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return found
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
        return "indentation"
    if kind == "SyntaxError":
        if "unterminated" in msg or "eol while scanning" in msg:
            return "quotes"
        if "never closed" in msg or "unmatched" in msg or "does not match" in msg or "unexpected eof" in msg:
            return "brackets"
        if "missing parentheses" in msg:
            return "brackets"
        return "syntax"
    if kind == "NameError":
        m = re.search(r"name '(\w+)'", error["msg"])
        name = m.group(1) if m else ""
        if name in ("math", "random"):
            return "missing_import"
        if hasattr(builtins, name.lower()):
            return "capitalization"
        return "undefined_name"
    if kind == "TypeError":
        if "str" in msg:
            return "type_conversion"
        return "type_other"
    if kind == "ValueError":
        if "invalid literal for int" in msg or "could not convert string" in msg:
            return "int_of_decimal" if re.search(r"'-?\d+\.\d*'", msg) else "bad_conversion"
        return "value_other"
    return {"ZeroDivisionError": "divide_by_zero", "EOFError": "too_many_inputs",
            "AttributeError": "wrong_function", "ModuleNotFoundError": "missing_import",
            "ImportError": "missing_import", "OutputLimit": "infinite_loop"}.get(kind, "other_error")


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
        why = None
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
                if tag is None and _has(nums, trap["num"], tol):
                    tag, coach = trap["tag"], trap["msg"]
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
        tag = "no_output" if no_output else "hard_coded" if some_pass and "input()" not in used else "wrong_output"
    first = results[0]
    return {"passed": passed, "checks": checks, "tag": None if passed else tag, "coach": coach,
            "error": error, "screen": first["screen"], "memory": first["memory"]}


def run_json(source, args_json):
    args = json.loads(args_json)
    r = run_once(source, args.get("inputs", ()), preset=args.get("preset"))
    r.pop("ns")
    r["tag"] = tag_error(r["error"], source) if r["error"] else None
    return json.dumps(r)


def grade_json(source, challenge_json):
    return json.dumps(grade(source, json.loads(challenge_json)))
