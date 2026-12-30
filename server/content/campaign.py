"""Puts the lessons together into three missions.

To add a lesson, write a module like lesson03.py and add it to BUILT.
"""
from . import lesson01, lesson02, lesson03, lesson04, lesson05, lesson06, lesson07, lesson08, lesson09, lesson10
from .lesson01 import TUTORIAL
from .phases import PHASES
from .planning import PLANNING, SCENARIOS
from .training import TRAINING

# Lesson 1 is the tutorial. It belongs to no mission. The rest open one after another in all three.
FIRST = {"n": 1, "title": lesson01.TITLE}
BUILT = {2: lesson02, 3: lesson03, 4: lesson04, 5: lesson05, 6: lesson06, 7: lesson07, 8: lesson08, 9: lesson09, 10: lesson10}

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
# The planning table works the same way: two programs, then a plan for each scenario.
CHALLENGES.update({c["id"]: ("planning", None, c) for c in PLANNING["challenges"]})
PLANS = {s["id"]: ("planning", None, s) for s in SCENARIOS}
# Campaign phases: one program each, then the game of the domain that leads the phase in the cadet's plan.
CHALLENGES.update({p["challenge"]["id"]: ("campaign", None, p["challenge"]) for p in PHASES})
PHASE_GAMES = {g["id"]: ("campaign", None, g) for p in PHASES for g in p["games"].values()}
PHASE_OF = {g["id"]: (p["n"], d) for p in PHASES for d, g in p["games"].items()}      # id -> phase number, domain
ITEMS = {**CHALLENGES, **GAMES, **LEVELS, **PLANS, **PHASE_GAMES}

# Optional items: id -> the lesson that opens it, and the items to finish first.
OPTIONAL = {}
_path = [(t["lesson"], i) for t in TRAINING for i in (t["challenge"]["id"], t["game"]["id"])]
for _at, (_n, _i) in enumerate(_path):
    OPTIONAL[_i] = (_n, [i for _, i in _path[:_at]])
_codes = [c["id"] for c in PLANNING["challenges"]]
for _i in _codes + list(PLANS):
    OPTIONAL[_i] = (PLANNING["lesson"], _codes[:_codes.index(_i)] if _i in _codes else _codes)
for _p in PHASES:
    OPTIONAL[_p["challenge"]["id"]] = (_p["lesson"], _codes)
    for _g in _p["games"].values():
        OPTIONAL[_g["id"]] = (_p["lesson"], _codes + [_p["challenge"]["id"]])


def before(n):
    """The lesson that must be finished, in any mission, before lesson n opens."""
    return max((b for b in BUILT if b < n), default=None)
