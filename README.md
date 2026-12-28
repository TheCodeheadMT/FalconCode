# FalconCode

A Python-learning game for CS110. Cadets write real Python to build a jet, a satellite network and an AI cyber toolkit. This sample covers the tutorial and Lesson 11 in all three missions.

## Try the demo on this computer

    .venv/Scripts/python -m server.demo

On Linux or macOS, use `.venv/bin/python` in place of `.venv/Scripts/python` throughout.

Open http://localhost:8110 for the game, or http://localhost:8110/instructor for the instructor page. Test accounts are listed at the top of `server/demo.py`. All demo cadets are made up. To start over, stop the demo and delete `data/demo.db`.

## Run it on a server

With Docker:

    docker compose up -d --build
    docker compose exec falconcode python -m server.manage add-section M1A M3C
    docker compose exec falconcode python -m server.manage add-instructor you@school.edu

Without Docker (Python 3.10 or newer):

    python -m venv .venv
    .venv/bin/pip install -r requirements.txt
    .venv/bin/python -m server.manage add-section M1A M3C
    .venv/bin/python -m server.manage add-instructor you@school.edu
    .venv/bin/uvicorn server.app:app --host 0.0.0.0 --port 8000

`add-instructor` prints that person's access code once. Instructors then enroll cadets from the Roster tab.

Before real cadets use it:

- Serve it over HTTPS through a reverse proxy, and set `FALCON_HTTPS=1`. The proxy must pass the original Host header.
- Use one server process. The database is a single SQLite file, `data/falcon.db`.
- Back up daily: `python -m server.manage backup data/backup-DATE.db`

## Where things are

| Path | What it holds |
|---|---|
| `server/content/lesson11.py` | Lesson text, challenges, tests, hints and starter code |
| `server/content/misconceptions.py` | Error names, coaching text and class activities |
| `server/content/rewards.py` | XP, credits, upgrades and achievements |
| `server/app.py`, `server/db.py` | Web server and database |
| `web/js/harness.py` | Runs and grades cadet code, in the browser and in tests |
| `web/js/stage.js` | 3D engine, camera, materials and automatic quality |
| `web/js/world-air.js`, `world-space.js`, `world-cyber.js` | 3D models for each mission |
| `web/js/aircraft.js`, `shapes.js` | The fighter, helicopter and bomber, and shared shape builders |
| `web/js/operators.js` | Operator reference shown in the minigames |
| `server/content/crafts.py` | Aircraft and satellites a cadet can choose |
| `web/js/patches.js` | Mission and unit patch art |
| `web/js/accessmap.js` | Adversary access map |
| `server/content/networks.py` | The made-up adversary networks and what opens them |
| `web/js/games.js` | The three minigames |

## Tests

    .venv/Scripts/python -m pip install -r requirements-dev.txt
    .venv/Scripts/python -m pytest

Cadet code runs in the cadet's own browser, never on the server. That keeps the server safe, but a determined cadet could fake a pass, so don't grade from these results.
