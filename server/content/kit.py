"""Small helpers for writing lessons."""


def T(inputs=(), nums=(), text=(), **more):
    """One test: the typed inputs, then the numbers and words the output must contain.

    Extra keys: seq (every number printed, in order), absent (words that must not
    appear), calls (see call), vars, check + why, traps, tol, seed, label.
    """
    return {"inputs": [str(i) for i in inputs], "nums": list(nums), "text": list(text), **more}


def C(code):
    """A hint that shows code. Make it the last hint."""
    return {"code": code}


def trap(num, tag, msg):
    """A wrong number that points to one misunderstanding."""
    return {"num": num, "tag": tag, "msg": msg}


def said(word, tag, msg):
    """A wrong word that points to one misunderstanding."""
    return {"text": word, "tag": tag, "msg": msg}


def call(fn, args, want):
    """Call a function the cadet wrote and compare what it returns."""
    return {"fn": fn, "args": list(args), "want": want}


def use(feature, label, why, tag="requirement_missed"):
    """Require a language feature, such as "while", "elif" or "input()"."""
    return {"use": feature, "label": label, "why": why, "tag": tag}


READS = use("input()", "Reads input", "Read the values with input() so the program works for any mission.", "hard_coded")
