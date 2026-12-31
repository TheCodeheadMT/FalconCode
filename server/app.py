"""FalconCode web server: enrollment, progress, rewards, leaderboards and analytics."""
import csv
import io
import json
import mimetypes
import os
import re
import statistics
import threading
import time
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import Cookie, Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import db
from .callsigns import allowed
from .content import rewards as R
from .content.campaign import BLOCKS, BUILT, CHALLENGES, FIRST, GAMES, ITEMS, LEVELS, MISSIONS, OBJECTIVES, OPTIONAL, PHASE_GAMES, PHASE_OF, PHASES, PLANNING, PLANS, TRAINING, TUTORIAL, before
from .content.misconceptions import MISCONCEPTIONS
from .content.crafts import CRAFTS
from .content.networks import HOME, NETWORKS

# Some systems, Windows included, serve these with a type browsers refuse to run.
for _ext, _type in {".mjs": "text/javascript", ".js": "text/javascript", ".wasm": "application/wasm", ".woff2": "font/woff2", ".webp": "image/webp"}.items():
    mimetypes.add_type(_type, _ext)

HTTPS = os.environ.get("FALCON_HTTPS") == "1"
DEMO = os.environ.get("FALCON_DEMO") == "1"
WEB = db.ROOT / "web"
WINDOW, EMAIL_LIMIT, IP_LIMIT = 900, 8, 300
EMAIL = re.compile(r"^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$")



@asynccontextmanager
async def lifespan(_app):
    db.init()
    yield


app = FastAPI(title="FalconCode", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)


@app.middleware("http")
async def headers(request: Request, call_next):
    # Browsers attach Origin to cross-site writes; refuse any that are not ours.
    origin = request.headers.get("origin")
    if request.method not in ("GET", "HEAD") and origin and origin.split("://")[-1] != request.headers.get("host"):
        return Response("Cross-site request refused", 403)
    res = await call_next(request)
    path = request.url.path
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["Referrer-Policy"] = "same-origin"
    # Pyodide needs eval and WebAssembly. Nothing may load from another site.
    res.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self' data: blob:; object-src 'none'; "
        "base-uri 'none'; frame-ancestors 'self'")
    if path.startswith("/api/"):
        res.headers["Cache-Control"] = "no-store"
    elif path.startswith("/vendor/"):
        res.headers["Cache-Control"] = "public, max-age=2592000"
    else:
        res.headers["Cache-Control"] = "no-cache"
    return res


def get_con():
    con = db.connect()
    try:
        yield con
    finally:
        con.close()


class Tx:
    """A write transaction that commits on success and rolls back on error.

    Writers wait in line on a lock, which is much fairer under load than letting
    them all retry against SQLite's own lock.
    """

    line = threading.Lock()

    def __init__(self, con):
        self.con = con

    def __enter__(self):
        self.line.acquire()
        try:
            self.con.execute("BEGIN IMMEDIATE")
        except BaseException:
            self.line.release()
            raise
        return self.con

    def __exit__(self, kind, *_):
        try:
            self.con.execute("ROLLBACK" if kind else "COMMIT")
        finally:
            self.line.release()


def session_user(con=Depends(get_con), falcon=Cookie(None)):
    row = falcon and con.execute(
        "SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires>?",
        (db.token_hash(falcon), time.time())).fetchone()
    if not row:
        raise HTTPException(401, "Please sign in.")
    return row


def registered(user):
    """A player with a callsign that isn't allowed picks a new one the next time they play. Their progress stays."""
    return bool(user["registered_at"]) and allowed(user["callsign"])


def cadet(user=Depends(session_user)):
    if not registered(user):
        raise HTTPException(403, "Finish registration first.")
    return user


def instructor(user=Depends(session_user)):
    if user["role"] != "instructor":
        raise HTTPException(403, "This page is for instructors.")
    return user


# ---------- sign in and registration ----------

class Login(BaseModel):
    email: str = Field(max_length=200)
    code: str = Field(max_length=40)


@app.post("/api/login")
def login(body: Login, request: Request, response: Response, con=Depends(get_con)):
    email, now = body.email.strip().lower(), time.time()
    ip = "ip:" + (request.client.host if request.client else "?")
    count = lambda who: con.execute("SELECT count(*) FROM login_failures WHERE who=? AND ts>?", (who, now - WINDOW)).fetchone()[0]
    if count(email) >= EMAIL_LIMIT or count(ip) >= IP_LIMIT:
        raise HTTPException(429, "Too many tries. Wait 15 minutes, then try again.")
    user = con.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
    stored = user["code_hash"] if user else "00" * 16 + "$" + "0" * 128
    if not db.check_code(body.code, stored) or not user:
        with Tx(con):
            con.execute("DELETE FROM login_failures WHERE ts<?", (now - WINDOW,))
            con.executemany("INSERT INTO login_failures VALUES(?,?)", [(email, now), (ip, now)])
        raise HTTPException(401, "That email and code don't match. Check both and try again.")
    with Tx(con):
        con.execute("DELETE FROM login_failures WHERE who=?", (email,))
        token = db.new_session(con, user["id"])
    response.set_cookie("falcon", token, max_age=db.SESSION_DAYS * 86400, httponly=True, samesite="strict", secure=HTTPS)
    return {"role": user["role"], "registered": registered(user)}


@app.post("/api/logout")
def logout(response: Response, con=Depends(get_con), falcon=Cookie(None)):
    if falcon:
        con.execute("DELETE FROM sessions WHERE token_hash=?", (db.token_hash(falcon),))
    response.delete_cookie("falcon")
    return {"ok": True}


class Profile(BaseModel):
    callsign: str = Field(min_length=2, max_length=16, pattern=r"^[A-Za-z0-9][A-Za-z0-9 _-]*[A-Za-z0-9]$")
    section: str = Field(max_length=40)
    opt_in: bool = False


@app.get("/api/sections")
def sections(_u=Depends(session_user), con=Depends(get_con)):
    return [r["name"] for r in con.execute("SELECT name FROM sections ORDER BY name")]


@app.post("/api/profile")
def profile(body: Profile, user=Depends(session_user), con=Depends(get_con)):
    if not con.execute("SELECT 1 FROM sections WHERE name=?", (body.section,)).fetchone():
        raise HTTPException(422, "Choose a section from the list.")
    if not allowed(body.callsign):
        raise HTTPException(409, "That callsign isn't allowed. Choose one you would use in front of your class.")
    with Tx(con):
        if con.execute("SELECT 1 FROM users WHERE lower(callsign)=lower(?) AND id<>?", (body.callsign, user["id"])).fetchone():
            raise HTTPException(409, "That callsign is taken. Try another.")
        con.execute("UPDATE users SET callsign=?, section=?, opt_in=?, registered_at=coalesce(registered_at, ?) WHERE id=?",
                    (body.callsign, body.section, body.opt_in, time.time(), user["id"]))
    return state(con, user["id"])


# ---------- game state ----------

def progress_of(con, uid):
    return {r["item"]: r for r in con.execute("SELECT * FROM progress WHERE user_id=?", (uid,))}


def hard_done(con, uid):
    """Training levels and campaign phases this cadet has finished in hard mode."""
    return [r["item"] for r in con.execute("SELECT DISTINCT item FROM events WHERE user_id=? AND kind='hard' AND passed=1 ORDER BY item", (uid,))]


def current_plan(con, uid):
    """The operation plan in use, or None. results holds the best stars for each phase played with it."""
    r = con.execute("SELECT plan FROM plans WHERE user_id=?", (uid,)).fetchone()
    return {"results": [], **json.loads(r["plan"])} if r else None


def other_plans(con, uid):
    return [{"results": [], **json.loads(r["plan"])} for r in con.execute("SELECT plan FROM other_plans WHERE user_id=? ORDER BY scenario", (uid,))]


def finished_scenarios(con, uid):
    """Scenarios whose saved plan has all four phases done."""
    plans = [current_plan(con, uid), *other_plans(con, uid)]
    return {p["scenario"] for p in plans if p and len(p["results"]) == len(PHASES) and all(p["results"])}


def skins_of(con, uid):
    """Skin sets this player can use. Instructors get them all."""
    if is_instructor(con, uid):
        return [k["id"] for k in R.SKINS]
    earned = {r["achievement"] for r in con.execute("SELECT achievement FROM earned WHERE user_id=?", (uid,))}
    done = finished_scenarios(con, uid)
    return [k["id"] for k in R.SKINS if k["achievement"] in earned or k["scenario"] in done]


def use_plan(con, uid, new):
    """Make this the plan in use. The one it replaces is set aside, so the cadet can come back to it. Each scenario keeps one plan."""
    old = current_plan(con, uid)
    if old:
        con.execute("INSERT OR REPLACE INTO other_plans VALUES(?,?,?)", (uid, old["scenario"], json.dumps(old)))
    con.execute("DELETE FROM other_plans WHERE user_id=? AND scenario=?", (uid, new["scenario"]))
    con.execute("INSERT OR REPLACE INTO plans VALUES(?,?,?)", (uid, time.time(), json.dumps(new)))


def block_done(prog, key, n):
    return all(i in prog and prog[i]["passed_at"] for i in BLOCKS[key, n])


def tier_for(prog, key, n):
    """1 for a cadet's first mission in this lesson, 2 for the second, 3 for the third."""
    for item in BLOCKS[key, n]:
        if item in prog:
            return prog[item]["tier"]
    return min(3, 1 + sum(block_done(prog, k, n) for k in MISSIONS if k != key))


def lesson_open(prog, n):
    """A lesson opens in every mission once the one before it is finished in any mission."""
    prev = before(n)
    return prev is None or any(block_done(prog, k, prev) for k in MISSIONS)


def is_instructor(con, uid):
    return con.execute("SELECT role FROM users WHERE id=?", (uid,)).fetchone()["role"] == "instructor"


def unlocked(shown):
    """Instructor mode: anything not finished counts as finished, and its program is the built-in answer."""
    for item in ITEMS:
        if not (item in shown and shown[item]["passed"]):
            code = CHALLENGES[item][2]["solution"] if item in CHALLENGES else None
            shown[item] = {"passed": True, "stars": 0, "hints": 0, "code": code, "skipped": True}
    return shown


def state(con, uid):
    u = con.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
    prog, free = progress_of(con, uid), u["role"] == "instructor"
    shown = {k: {"passed": bool(p["passed_at"]), "stars": p["stars"], "hints": p["hints"], "code": p["code"]} for k, p in prog.items()}
    return {
        "email": u["email"], "role": u["role"], "registered": registered(u), "callsign": u["callsign"],
        "section": u["section"], "opt_in": bool(u["opt_in"]), "xp": u["xp"], "credits": 9999 if free else u["credits"],
        "rank": R.level_for(u["xp"]), "avatar": json.loads(u["avatar"]), "demo": DEMO,
        "progress": unlocked(shown) if free else shown,
        "tiers": {k: {n: tier_for(prog, k, n) for n in BUILT} for k in MISSIONS},
        "hard": hard_done(con, uid),
        "plan": current_plan(con, uid),
        "other_plans": other_plans(con, uid),
        "skins": skins_of(con, uid),
        "open": [n for n in BUILT if free or lesson_open(prog, n)],
        "owned": {r["item"]: bool(r["equipped"]) for r in con.execute("SELECT * FROM owned WHERE user_id=?", (uid,))},
        "earned": [r["achievement"] for r in con.execute("SELECT achievement FROM earned WHERE user_id=? ORDER BY ts", (uid,))],
    }


@app.get("/api/me")
def me(user=Depends(session_user), con=Depends(get_con)):
    with Tx(con):
        con.execute("UPDATE users SET last_seen=? WHERE id=?", (time.time(), user["id"]))
    return state(con, user["id"])


def public_content(answers=False):
    """Everything the game shows. The solutions are left out unless answers is true."""
    def hide(c):
        shown = {k: v for k, v in c.items() if answers or k != "solution"}
        if "rounds" in c:
            shown["rounds"] = [hide(r) for r in c["rounds"]]
        return shown

    return {
        "first": {**FIRST, "challenges": [hide(c) for c in TUTORIAL]},
        "tutorial": [hide(c) for c in TUTORIAL],
        "missions": {k: {**m, "blocks": [{**b, "challenges": [hide(c) for c in b["challenges"]], "game": hide(b["game"])} for b in m["blocks"]]} for k, m in MISSIONS.items()},
        "training": [{**t, "challenge": hide(t["challenge"])} for t in TRAINING],
        "planning": {**PLANNING, "challenges": [hide(c) for c in PLANNING["challenges"]]},
        "phases": [{**p, "challenge": hide(p["challenge"])} for p in PHASES],
        "objectives": OBJECTIVES,
        "coach": {k: {"title": v["title"], "coach": v["coach"]} for k, v in MISCONCEPTIONS.items()},
        "shop": R.SHOP, "skins": R.SKINS, "networks": NETWORKS, "crafts": CRAFTS, "home": HOME, "achievements": {k: {"name": n, "text": t} for k, (n, t) in R.ACHIEVEMENTS.items()},
    }


@app.get("/api/content")
def content(user=Depends(session_user)):
    return public_content(answers=user["role"] == "instructor")


def ensure_row(con, uid, item):
    prog = progress_of(con, uid)
    if item not in prog:
        key, n, _ = ITEMS[item]
        tier = tier_for(prog, key, n) if n else 1
        con.execute("INSERT INTO progress(user_id,item,tier) VALUES(?,?,?)", (uid, item, tier))
    return con.execute("SELECT * FROM progress WHERE user_id=? AND item=?", (uid, item)).fetchone()


def require_open(con, uid, item):
    """Items open in order: the tutorial first, then each lesson's challenges. Optional items also wait for their lesson.
    Nothing is locked for instructors."""
    if is_instructor(con, uid):
        return
    prog = progress_of(con, uid)
    done = lambda i: i in prog and prog[i]["passed_at"]
    tut = [c["id"] for c in TUTORIAL]
    if item in tut:
        need, ready = tut[:tut.index(item)], True
    elif item in OPTIONAL:
        n, first = OPTIONAL[item]
        need, ready = tut + first, any(block_done(prog, k, n) for k in MISSIONS)
    else:
        key, n, _ = ITEMS[item]
        items = BLOCKS[key, n]
        need, ready = tut + items[:items.index(item)], lesson_open(prog, n)
    if not ready or not all(done(i) for i in need):
        raise HTTPException(409, "Finish the earlier step first.")


def pay(con, uid, xp, credits):
    con.execute("UPDATE users SET xp=xp+?, credits=credits+? WHERE id=?", (xp, credits, uid))


def award(con, uid, item=None):
    """Grant any newly earned achievements and return their ids."""
    prog = progress_of(con, uid)
    row = prog.get(item)
    done = lambda i: i in prog and prog[i]["passed_at"]
    owned = {r["item"] for r in con.execute("SELECT item FROM owned WHERE user_id=?", (uid,))}
    hard = [g for g in hard_done(con, uid) if g in LEVELS]
    challenge = item in CHALLENGES and CHALLENGES[item][1] and row and row["passed_at"]
    finished = finished_scenarios(con, uid)
    rules = {
        "first-light": all(done(c["id"]) for c in TUTORIAL),
        "clean-launch": challenge and row["fails"] == 0,
        "debugger": item in CHALLENGES and row and row["passed_at"] and row["errors"] > 0,
        "persistent": challenge and row["fails"] >= 5,
        "own-wings": any(block_done(prog, *b) and all(prog[i]["hints"] == 0 for i in v) for b, v in BLOCKS.items()),
        "outfitter": bool(owned),
        "ace": any(prog[g]["stars"] == 3 for g in GAMES if g in prog),
        "joint-force": all(any(done(i) for (m, _), v in BLOCKS.items() if m == k for i in v) for k in MISSIONS),
        "triad": any(all(block_done(prog, k, n) for k in MISSIONS) for n in BUILT),
        "decider": any(block_done(prog, k, 3) for k in MISSIONS),
        "toolsmith": any(block_done(prog, k, 4) for k in MISSIONS),
        "loop-master": any(block_done(prog, k, 5) for k in MISSIONS),
        "indexer": any(block_done(prog, k, 6) for k in MISSIONS),
        "archivist": any(block_done(prog, k, 7) for k in MISSIONS),
        "range-officer": any(block_done(prog, k, 8) for k in MISSIONS),
        "codebreaker": any(block_done(prog, k, 9) for k in MISSIONS),
        "data-analyst": any(block_done(prog, k, 10) for k in MISSIONS),
        "deployment-ready": all(done(g) for g in LEVELS),
        "untouchable": bool(hard),
        "zero-defects": len(hard) == len(LEVELS),
        "expert": all(g in prog and prog[g]["stars"] == 3 for g in LEVELS),
        "planner": any(done(p) for p in PLANS),
        "strategist": any(p in prog and prog[p]["stars"] == 3 for p in PLANS),
        "war-council": all(done(p) for p in PLANS),
        "theater-set": any(done(g) for g, (n, _) in PHASE_OF.items() if n == 1),
        "joint-theater": all(done(g) for g, (n, _) in PHASE_OF.items() if n == 1),
        "first-move": any(done(g) for g, (n, _) in PHASE_OF.items() if n == 2),
        "joint-initiative": all(done(g) for g, (n, _) in PHASE_OF.items() if n == 2),
        "decisive": any(done(g) for g, (n, _) in PHASE_OF.items() if n == 3),
        "joint-decision": all(done(g) for g, (n, _) in PHASE_OF.items() if n == 3),
        "handover": any(done(g) for g, (n, _) in PHASE_OF.items() if n == 4),
        "joint-handover": all(done(g) for g, (n, _) in PHASE_OF.items() if n == 4),
        "operation-complete": bool(p := current_plan(con, uid)) and len(p["results"]) == len(PHASES) and all(p["results"]),
        **{k["achievement"]: k["scenario"] in finished for k in R.SKINS},
        "constellation": sum(prog[g]["stars"] for g in GAMES if g in prog) >= 15,
        "fully-equipped": any(owned >= {i["id"] for i in R.SHOP if i["group"] == k} for k in MISSIONS),
        "campaign": any(all(block_done(prog, k, n) for n in BUILT) for k in MISSIONS),
    }
    fresh = []
    for key, ok in rules.items():
        if ok and con.execute("INSERT OR IGNORE INTO earned VALUES(?,?,?)", (uid, key, time.time())).rowcount:
            fresh.append(key)
    return fresh


class Attempt(BaseModel):
    item: str
    kind: str = Field(pattern="^(run|launch)$")
    passed: bool = False
    tag: str | None = Field(None, max_length=40)
    error: str | None = Field(None, max_length=300)
    line: int | None = None
    code: str = Field("", max_length=8000)


@app.post("/api/attempt")
def attempt(body: Attempt, user=Depends(cadet), con=Depends(get_con)):
    if body.item not in CHALLENGES:
        raise HTTPException(404, "Unknown challenge.")
    uid, tag = user["id"], body.tag if body.tag in MISCONCEPTIONS else None
    gained = {"xp": 0, "credits": 0}
    with Tx(con):
        require_open(con, uid, body.item)
        row = ensure_row(con, uid, body.item)
        launch = body.kind == "launch"
        win = launch and body.passed
        con.execute("INSERT INTO events(user_id,ts,item,kind,passed,tag,error,line,code) VALUES(?,?,?,?,?,?,?,?,?)",
                    (uid, time.time(), body.item, body.kind, win, None if win else tag, body.error, body.line, body.code))
        # Counts stop once a challenge is passed, so replays do not skew the analytics.
        if not row["passed_at"]:
            con.execute("UPDATE progress SET launches=launches+?, fails=fails+?, errors=errors+?, passed_at=?, code=? WHERE user_id=? AND item=?",
                        (launch, launch and not win, bool(body.error), time.time() if win else None, body.code, uid, body.item))
            if win:
                gained["xp"] = round(R.XP_CHALLENGE * R.TIER_XP[row["tier"]])
                gained["credits"] = (R.CREDITS_CHALLENGE + (R.CREDITS_FIRST_TRY if row["fails"] == 0 else 0)
                                     + (R.CREDITS_NO_HINTS if row["hints"] == 0 else 0))
                pay(con, uid, **gained)
        fresh = award(con, uid, body.item) if win else []
    return {"gained": gained, "achievements": fresh, "state": state(con, uid)}


class Item(BaseModel):
    item: str


@app.post("/api/hint")
def hint(body: Item, user=Depends(cadet), con=Depends(get_con)):
    if body.item not in CHALLENGES:
        raise HTTPException(404, "Unknown challenge.")
    with Tx(con):
        require_open(con, user["id"], body.item)
        row = ensure_row(con, user["id"], body.item)
        if not row["passed_at"] and row["hints"] < len(CHALLENGES[body.item][2]["hints"]):
            con.execute("UPDATE progress SET hints=hints+1 WHERE user_id=? AND item=?", (user["id"], body.item))
            con.execute("INSERT INTO events(user_id,ts,item,kind) VALUES(?,?,?,'hint')", (user["id"], time.time(), body.item))
    return state(con, user["id"])


class Miss(BaseModel):
    tag: str = Field(max_length=40)
    text: str = Field(max_length=200)


class GameResult(BaseModel):
    item: str
    stars: int = Field(ge=0, le=3)
    hard: bool = False                       # one-life mode, training levels and campaign phases only
    misses: list[Miss] = Field(default_factory=list, max_length=60)


def score_stars(con, uid, item, stars):
    """Save a result, and pay for any stars above the best so far."""
    row = ensure_row(con, uid, item)
    better = max(0, stars - row["stars"])
    gained = {"xp": round(R.XP_GAME_STAR * better * R.TIER_XP[row["tier"]]), "credits": R.CREDITS_GAME_STAR * better}
    con.execute("UPDATE progress SET launches=launches+1, stars=max(stars,?), passed_at=coalesce(passed_at,?) WHERE user_id=? AND item=?",
                (stars, time.time() if stars else None, uid, item))
    pay(con, uid, **gained)
    return gained


def save_phase(con, uid, n, domain, stars):
    """Record a phase result in the current plan. Even a failed phase counts, and the next one can start."""
    p = current_plan(con, uid)
    if not p or [*p["order"], PLANS[p["scenario"]][2]["phase4"]][n - 1] != domain or len(p["results"]) < n - 1:
        if is_instructor(con, uid):
            return                          # instructors can play any phase game without a plan
        raise HTTPException(409, "Another part of your plan comes first.")
    p["results"][n - 1:n] = [max([stars, *p["results"][n - 1:n]])]
    con.execute("UPDATE plans SET plan=? WHERE user_id=?", (json.dumps(p), uid))


@app.post("/api/game")
def game(body: GameResult, user=Depends(cadet), con=Depends(get_con)):
    if body.item not in GAMES and body.item not in LEVELS and body.item not in PHASE_GAMES:
        raise HTTPException(404, "Unknown minigame.")
    uid = user["id"]
    with Tx(con):
        require_open(con, uid, body.item)
        if body.item in PHASE_OF:
            save_phase(con, uid, *PHASE_OF[body.item], body.stars)
        gained = score_stars(con, uid, body.item, body.stars)
        con.execute("INSERT INTO events(user_id,ts,item,kind,passed) VALUES(?,?,?,?,?)",
                    (uid, time.time(), body.item, "hard" if body.hard and (body.item in LEVELS or body.item in PHASE_GAMES) else "game", body.stars > 0))
        con.executemany("INSERT INTO events(user_id,ts,item,kind,tag,code) VALUES(?,?,?,'miss',?,?)",
                        [(uid, time.time(), body.item, m.tag, m.text) for m in body.misses if m.tag in MISCONCEPTIONS])
        fresh = award(con, uid, body.item)
    return {"gained": gained, "achievements": fresh, "state": state(con, uid)}


class Plan(BaseModel):
    scenario: str
    order: list[Literal["air", "space", "cyber"]] = Field(min_length=3, max_length=3)   # who leads phases 1 to 3
    response: int = Field(ge=0, le=1)                                                    # how the enemy will react in this run
    risks: list[int] = Field(min_length=3, max_length=3)
    stars: int = Field(ge=1, le=3)


@app.post("/api/plan")
def plan(body: Plan, user=Depends(cadet), con=Depends(get_con)):
    """Approve an operation plan. It replaces the last one and sets the order of the phases to come."""
    if body.scenario not in PLANS:
        raise HTTPException(404, "Unknown scenario.")
    if len(set(body.order)) < 3 or not all(0 <= r <= 5 for r in body.risks):
        raise HTTPException(422, "Each domain leads one phase.")
    uid = user["id"]
    with Tx(con):
        require_open(con, uid, body.scenario)
        gained = score_stars(con, uid, body.scenario, body.stars)
        con.execute("INSERT INTO events(user_id,ts,item,kind,passed) VALUES(?,?,?,'game',1)", (uid, time.time(), body.scenario))
        fresh = award(con, uid)                 # first, because the plan being replaced may have earned something
        use_plan(con, uid, {**body.model_dump(exclude={"stars"}), "results": []})
        fresh += award(con, uid, body.scenario)
    return {"gained": gained, "achievements": fresh, "state": state(con, uid)}


@app.post("/api/plan/switch")
def switch_plan(body: Item, user=Depends(cadet), con=Depends(get_con)):
    """Go back to a finished plan for another scenario, with the phases already played."""
    uid = user["id"]
    with Tx(con):
        r = con.execute("SELECT plan FROM other_plans WHERE user_id=? AND scenario=?", (uid, body.item)).fetchone()
        if not r:
            raise HTTPException(409, "Finish a plan for that scenario first.")
        use_plan(con, uid, json.loads(r["plan"]))
    return {"state": state(con, uid)}


@app.post("/api/buy")
def buy(body: Item, user=Depends(cadet), con=Depends(get_con)):
    item, uid = R.SHOP_BY_ID.get(body.item), user["id"]
    if not item:
        raise HTTPException(404, "Unknown item.")
    if not item["price"]:
        raise HTTPException(409, "You earn this one by playing.")
    with Tx(con):
        prog, free = progress_of(con, uid), user["role"] == "instructor"
        if con.execute("SELECT 1 FROM owned WHERE user_id=? AND item=?", (uid, item["id"])).fetchone():
            raise HTTPException(409, "You already own this.")
        if not free and item["needs"] and not (item["needs"] in prog and prog[item["needs"]]["passed_at"]):
            raise HTTPException(409, "Finish the matching challenge to unlock this.")
        if not free and not con.execute("UPDATE users SET credits=credits-? WHERE id=? AND credits>=?", (item["price"], uid, item["price"])).rowcount:
            raise HTTPException(409, "You need more credits for this.")
        con.execute("INSERT INTO owned(user_id,item) VALUES(?,?)", (uid, item["id"]))
        fresh = award(con, uid)
    return {"achievements": fresh, "state": state(con, uid)}


@app.post("/api/equip")
def equip(body: Item, user=Depends(cadet), con=Depends(get_con)):
    con.execute("UPDATE owned SET equipped=1-equipped WHERE user_id=? AND item=?", (user["id"], body.item))
    return {"state": state(con, user["id"])}


HEX = r"^#[0-9a-fA-F]{6}$"
PAINT = r"^(#[0-9a-fA-F]{6})?$"


class Avatar(BaseModel):
    body: str = Field("male", pattern="^(male|female)$")
    helmet: str = Field(pattern=HEX)
    stripe: str = Field(pattern=HEX)
    skin: str = Field(pattern=HEX)
    visor: str = Field(max_length=20)
    suit: str = Field(max_length=20)
    unit: str = Field("bolt", pattern="^(bolt|talon|star|wings|compass|flame)$")
    mission: str = Field("", pattern="^(|air|space|cyber)$")
    aircraft: str = CRAFTS["air"]["options"][0]["id"]
    satellite: str = CRAFTS["space"]["options"][0]["id"]
    # Aircraft paint. Empty means the factory color.
    primary: str = Field("", pattern=PAINT)
    secondary: str = Field("", pattern=PAINT)
    accent: str = Field("", pattern=PAINT)
    # Campaign skins. Empty means the standard look.
    livery: str = Field("", max_length=20)
    base: str = Field("", max_length=20)


@app.post("/api/avatar")
def avatar(body: Avatar, user=Depends(cadet), con=Depends(get_con)):
    prog, teacher = progress_of(con, user["id"]), user["role"] == "instructor"
    earned = {i["id"] for i in R.SHOP if not i["price"] and (teacher or i["needs"] in prog and prog[i["needs"]]["passed_at"])}
    sets = skins_of(con, user["id"])
    earned |= {k["suit"] for k in R.SKINS if k["id"] in sets}
    if not {body.livery, body.base} <= {"", *sets}:
        raise HTTPException(409, "Finish that scenario to unlock its skins.")
    for part, free in (("visor", "visor-smoke"), ("suit", "suit-sage")):
        value = getattr(body, part)
        if value != free and value not in earned and not (value.startswith(part + "-") and con.execute(
                "SELECT 1 FROM owned WHERE user_id=? AND item=?", (user["id"], value)).fetchone()):
            raise HTTPException(409, "Unlock that item first.")
    for c in CRAFTS.values():
        if getattr(body, c["part"]) not in [o["id"] for o in c["options"]]:
            raise HTTPException(422, "Choose one from the list.")
    if body.mission and not teacher:
        first = prog.get(BLOCKS[body.mission, min(BUILT)][0])
        if not first or not first["passed_at"]:
            raise HTTPException(409, "Pass that mission's first challenge to earn its patch.")
    con.execute("UPDATE users SET avatar=? WHERE id=?", (body.model_dump_json(), user["id"]))
    return {"state": state(con, user["id"])}


@app.get("/api/leaderboard")
def leaderboard(user=Depends(cadet), con=Depends(get_con)):
    rows = con.execute(
        "SELECT id, callsign, section, xp, (SELECT count(*) FROM earned e WHERE e.user_id=u.id) badges "
        "FROM users u WHERE opt_in=1 AND registered_at IS NOT NULL AND role='cadet' ORDER BY xp DESC, callsign").fetchall()
    people = [{"callsign": r["callsign"], "section": r["section"], "xp": r["xp"], "badges": r["badges"],
               "rank": R.level_for(r["xp"]), "me": r["id"] == user["id"]} for r in rows if allowed(r["callsign"])]
    standings = [dict(r) for r in con.execute(
        "SELECT section, round(avg(xp)) avg_xp, count(*) cadets FROM users WHERE registered_at IS NOT NULL AND role='cadet' "
        "GROUP BY section HAVING count(*)>=3 ORDER BY avg_xp DESC")]
    mine = [p for p in people if p["section"] == user["section"]]
    top = people[:50] + [p for p in people[50:] if p["me"]]
    return {"section": mine, "all": top, "all_place": next((i + 1 for i, p in enumerate(people) if p["me"]), None), "standings": standings}


# ---------- instructor tools ----------

@app.get("/api/instructor/overview")
def overview(section: str = "", mission: str = "", lesson: int = 0, days: int = 0, _i=Depends(instructor), con=Depends(get_con)):
    where, args = "u.role='cadet' AND u.registered_at IS NOT NULL", []
    if section:
        where, args = where + " AND u.section=?", [section]
    cadets = con.execute("SELECT id, email, callsign, section, xp, last_seen FROM users u WHERE " + where, args).fetchall()
    by_id = {c["id"]: c for c in cadets}
    number = lambda item: FIRST["n"] if ITEMS[item][0] == "tutorial" else ITEMS[item][1]
    keep = lambda item: item in ITEMS and (not mission or ITEMS[item][0] == mission) and (not lesson or number(item) == lesson)
    since = time.time() - days * 86400 if days else 0
    events = [e for e in con.execute(
        "SELECT e.user_id, e.item, e.kind, e.tag, e.error, e.code, e.ts FROM events e JOIN users u ON u.id=e.user_id WHERE e.ts>=? AND " + where
        + " ORDER BY e.id DESC", [since] + args) if keep(e["item"])]
    prog = [p for p in con.execute("SELECT p.* FROM progress p JOIN users u ON u.id=p.user_id WHERE " + where, args)
            if keep(p["item"]) and (not since or (p["passed_at"] or time.time()) >= since)]

    active = {e["user_id"] for e in events}
    tags = {}
    for e in events:
        if not e["tag"] or e["tag"] not in MISCONCEPTIONS:
            continue
        t = tags.setdefault(e["tag"], {"users": set(), "count": 0, "items": {}, "example": None})
        t["users"].add(e["user_id"])
        t["count"] += 1
        t["items"][e["item"]] = t["items"].get(e["item"], 0) + 1
        if not t["example"] and e["code"]:
            t["example"] = {"item": e["item"], "code": e["code"][:600], "error": e["error"], "game": e["kind"] == "miss"}
    title = lambda i: ITEMS[i][2]["title"]
    focus = [{"tag": k, "title": MISCONCEPTIONS[k]["title"], "teach": MISCONCEPTIONS[k]["teach"],
              "objective": MISCONCEPTIONS[k]["objective"], "objective_text": OBJECTIVES[MISCONCEPTIONS[k]["objective"]],
              "cadets": len(t["users"]), "count": t["count"], "example": t["example"],
              "where": [title(i) for i, _ in sorted(t["items"].items(), key=lambda x: -x[1])[:3]]} for k, t in tags.items()]
    focus.sort(key=lambda f: (-f["cadets"], -f["count"]))

    table = []
    for item, (key, n, ch) in CHALLENGES.items():
        if not keep(item):
            continue
        rows = [p for p in prog if p["item"] == item]
        won = [p for p in rows if p["passed_at"]]
        table.append({"id": item, "title": ch["title"], "mission": key, "lesson": number(item), "objective": ch["objective"], "started": len(rows),
                      "passed": len(won), "first_try": sum(p["fails"] == 0 for p in won),
                      "median": statistics.median(p["launches"] for p in won) if won else None,
                      "hints": sum(p["hints"] > 0 for p in rows)})
    objectives = []
    for key, text in OBJECTIVES.items():
        rows = [t for t in table if t["objective"] == key and t["mission"] != "tutorial"]
        won, first = sum(t["passed"] for t in rows), sum(t["first_try"] for t in rows)
        started = sum(t["started"] for t in rows)
        if started:
            objectives.append({"id": key, "text": text, "started": started, "passed": won, "first_try": first})
    stuck = [{"callsign": by_id[p["user_id"]]["callsign"], "email": by_id[p["user_id"]]["email"], "section": by_id[p["user_id"]]["section"],
              "challenge": title(p["item"]), "fails": p["fails"], "hints": p["hints"],
              "tag": next((MISCONCEPTIONS[e["tag"]]["title"] for e in events if e["user_id"] == p["user_id"] and e["item"] == p["item"] and e["tag"] in MISCONCEPTIONS), None)}
             for p in prog if not p["passed_at"] and p["fails"] >= 4]
    stuck.sort(key=lambda s: -s["fails"])
    return {"demo": DEMO, "cadets": len(cadets), "active": len(active), "focus": focus, "table": table, "objectives": objectives,
            "stuck": stuck, "lessons": [FIRST] + [{"n": n, "title": m.TITLE} for n, m in BUILT.items()], "sections": [r["name"] for r in con.execute("SELECT name FROM sections ORDER BY name")],
            "enrolled": con.execute("SELECT count(*) FROM users WHERE role='cadet'").fetchone()[0], "generated": time.time()}


@app.get("/api/instructor/export.csv")
def export(_i=Depends(instructor), con=Depends(get_con)):
    out = io.StringIO()
    w = csv.writer(out)
    w.writerow(["time_utc", "email", "section", "item", "kind", "passed", "misconception", "error", "line", "code"])
    # A leading =, +, - or @ would run as a formula in a spreadsheet.
    safe = lambda v: "'" + v if isinstance(v, str) and v[:1] in "=+-@\t\r" and v else v
    for r in con.execute("SELECT datetime(e.ts,'unixepoch') t, u.email, u.section, e.item, e.kind, e.passed, e.tag, e.error, e.line, e.code "
                         "FROM events e JOIN users u ON u.id=e.user_id WHERE u.role='cadet' ORDER BY e.id"):
        w.writerow([safe(v) for v in r])
    return Response("\ufeff" + out.getvalue(), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=falconcode-events.csv"})


class Roster(BaseModel):
    emails: str = Field(max_length=60000)


@app.post("/api/instructor/roster")
def roster(body: Roster, _i=Depends(instructor), con=Depends(get_con)):
    """Add cadets and return their codes once. Codes are stored only as hashes."""
    wanted = list(dict.fromkeys(e.strip().lower() for e in re.split(r"[\s,;]+", body.emails) if e.strip()))
    if len(wanted) > 600:
        raise HTTPException(422, "Add at most 600 emails at a time.")
    have = {r["email"] for r in con.execute("SELECT email FROM users")}
    bad = [e for e in wanted if not EMAIL.match(e)]
    fresh = [(e, db.new_code()) for e in wanted if EMAIL.match(e) and e not in have]
    hashed = [(e, db.hash_code(c)) for e, c in fresh]
    with Tx(con):
        con.executemany("INSERT INTO users(email, code_hash) VALUES(?,?)", hashed)
    return {"added": [{"email": e, "code": c} for e, c in fresh], "existing": [e for e in wanted if e in have], "invalid": bad}


class Email(BaseModel):
    email: str = Field(max_length=200)


@app.post("/api/instructor/reset-code")
def reset_code(body: Email, _i=Depends(instructor), con=Depends(get_con)):
    code, email = db.new_code(), body.email.strip().lower()
    with Tx(con):
        row = con.execute("SELECT id FROM users WHERE email=? AND role='cadet'", (email,)).fetchone()
        if not row:
            raise HTTPException(404, "No cadet has that email.")
        con.execute("UPDATE users SET code_hash=? WHERE id=?", (db.hash_code(code), row["id"]))
        con.execute("DELETE FROM sessions WHERE user_id=?", (row["id"],))
    return {"email": email, "code": code}


class Section(BaseModel):
    name: str = Field(min_length=1, max_length=20, pattern=r"^[A-Za-z0-9][A-Za-z0-9 _-]*$")


@app.post("/api/instructor/section")
def add_section(body: Section, _i=Depends(instructor), con=Depends(get_con)):
    con.execute("INSERT OR IGNORE INTO sections VALUES(?)", (body.name.strip(),))
    return [r["name"] for r in con.execute("SELECT name FROM sections ORDER BY name")]


@app.get("/api/health")
def health(con=Depends(get_con)):
    con.execute("SELECT 1 FROM users LIMIT 1")
    return {"ok": True}


@app.get("/instructor")
def instructor_page():
    return FileResponse(WEB / "instructor.html")


app.mount("/", StaticFiles(directory=WEB, html=True), name="web")
