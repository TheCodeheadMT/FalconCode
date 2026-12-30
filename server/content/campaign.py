"""Puts the lessons together into three missions.

To add a lesson, write a module like lesson12.py and add it to BUILT.
"""
from . import lesson11, lesson12, lesson13, lesson14, lesson17, lesson18, lesson19, lesson20, lesson21
from .lesson11 import TUTORIAL
from .training import TRAINING

BUILT = {11: lesson11, 12: lesson12, 13: lesson13, 14: lesson14,
         17: lesson17, 18: lesson18, 19: lesson19, 20: lesson20, 21: lesson21}

OBJECTIVES = {k: v for m in BUILT.values() for k, v in m.OBJECTIVES.items()}


def _blocks(name):
    return [{"n": n, "title": m.TITLE, "challenges": getattr(m, name.upper()), "game": m.GAMES[name]} for n, m in BUILT.items()]


MISSIONS = {
    "air": {"name": "Air", "op": "Operation Kestrel", "system": "Kestrel, your aircraft",
            "pitch": "Take a bare airframe from the ramp to fully mission ready.", "blocks": _blocks("air")},
    "space": {"name": "Space", "op": "Operation Lantern", "system": "Lantern, a satellite network",
              "pitch": "Grow one small satellite into a network that covers the planet.", "blocks": _blocks("space")},
    "cyber": {"name": "Cyber", "op": "Operation Sentinel", "system": "Sentinel, an AI cyber toolkit",
              "pitch": "Build AI tools that uncover simulated adversary networks around the world.", "blocks": _blocks("cyber")},
}

CHALLENGES = {c["id"]: ("tutorial", None, c) for c in TUTORIAL}      # id -> mission, lesson number, challenge
GAMES = {}                                                          # id -> mission, lesson number, game
BLOCKS = {}                                                         # (mission, lesson number) -> ids in order
for _k, _m in MISSIONS.items():
    for _b in _m["blocks"]:
        CHALLENGES.update({c["id"]: (_k, _b["n"], c) for c in _b["challenges"]})
        GAMES[_b["game"]["id"]] = (_k, _b["n"], _b["game"])
        BLOCKS[_k, _b["n"]] = [c["id"] for c in _b["challenges"]] + [_b["game"]["id"]]
# Pre-deployment training is optional and belongs to no lesson, so its lesson number is None.
CHALLENGES.update({t["challenge"]["id"]: ("training", None, t["challenge"]) for t in TRAINING})
LEVELS = {t["game"]["id"]: ("training", None, t["game"]) for t in TRAINING}
TRAINING_PATH = [(i, t["lesson"]) for t in TRAINING for i in (t["challenge"]["id"], t["game"]["id"])]   # id, lesson that opens it
ITEMS = {**CHALLENGES, **GAMES, **LEVELS}


def before(n):
    """The lesson that must be finished, in any mission, before lesson n opens."""
    return max((b for b in BUILT if b < n), default=None)
