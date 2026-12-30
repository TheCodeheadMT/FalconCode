# FalconCode

A Python-learning game for CS110. Cadets write real Python to build a jet, a satellite network and an AI cyber toolkit. It covers the tutorial and Lessons 11 to 14 (intro, conditionals, functions and while loops) and 17 to 21 (lists, files, for loops and working with data) in all three missions. A lesson opens once a cadet finishes the one before it in any mission.

Optional milestone games unlock along the way. Pre-deployment training is the first: a three-level side-scroller, powered by the cadet's own programs. After Lesson 17, the planning table lets cadets plan a joint operation in one of three fictional scenarios and test it in a wargame. After Lesson 18, they play Phase 1 of that plan as an airlift, satellite or network game. After Lesson 19, Phase 2 has them clear the skies, protect a satellite or cut radar links, and the Phase 1 result carries over. The full plan is in [docs/milestone-games.md](docs/milestone-games.md).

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

Instructor accounts play in instructor mode. Choose **Play the game** on the instructor page. Every lesson, program, game and upgrade is open, and any program they skip uses the course answer. Each coding page also has a **Show answer** button. Their play stays out of class results and the leaderboard. To see the game as a cadet does, sign in with a cadet account.

Before real cadets use it:

- Serve it over HTTPS through a reverse proxy, and set `FALCON_HTTPS=1`. The proxy must pass the original Host header.
- Use one server process. The database is a single SQLite file, `data/falcon.db`.
- Back up daily: `python -m server.manage backup data/backup-DATE.db`

## Public demo on GitHub Pages

    .venv/Scripts/python -m server.pages site

This builds a version of the game that needs no server. It has no accounts, instructor page or shared leaderboard, and progress stays in the visitor's browser. `.github/workflows/pages.yml` publishes it after each push to `main`. To turn it on, choose **GitHub Actions** as the source under Settings > Pages.

`web/js/local-api.js` takes the server's place. If you change the scoring or achievement rules in `server/app.py`, change them there too. `tests/test_pages.py` fails if the two differ.

## Where things are

| Path | What it holds |
|---|---|
| `server/content/lesson11.py` to `lesson21.py` | Lesson text, challenges, tests, hints, starter code and minigame rounds |
| `server/content/campaign.py` | Puts the lessons together into missions. Add new lessons here |
| `server/content/kit.py` | Short helpers for writing challenge tests |
| `server/content/misconceptions.py` | Error names, coaching text and class activities |
| `server/content/rewards.py` | XP, credits, upgrades and achievements |
| `server/app.py`, `server/db.py` | Web server and database |
| `web/js/harness.py` | Runs and grades cadet code, in the browser and in tests |
| `web/js/stage.js` | 3D engine, camera, materials and automatic quality |
| `web/js/world-air.js`, `world-space.js`, `world-cyber.js` | 3D models for each mission |
| `web/js/aircraft.js`, `shapes.js` | The fighter, special operations helicopter, bomber and airlifter, and shared shape builders |
| `web/js/airfield.js` | The airfield where the airlifter parks, and the day and dusk skies |
| `web/js/theme.js`, `web/css/base.css` | Light and dark mode, and the USAFA colors |
| `web/js/operators.js` | Operator reference shown in the minigames |
| `server/content/crafts.py` | Aircraft and satellites a cadet can choose |
| `web/js/patches.js` | Mission and unit patch art |
| `web/js/accessmap.js` | Adversary access map |
| `server/content/networks.py` | The made-up adversary networks and what opens them |
| `web/js/upgrades.js` | 3D models for the Lesson 12 to 14 upgrades |
| `web/js/upgrades-data.js` | 3D models for the Lesson 17 to 21 upgrades |
| `web/js/games.js` | The Lesson 11 minigames: Scramble, Burn window and Packet sort |
| `web/js/rounds.js` | The Lesson 12 to 14 minigames, played in rounds |
| `server/content/training.py` | Pre-deployment training: the three code tasks and level descriptions |
| `web/js/training.js` | Training pages, and the link between a cadet's programs and the levels |
| `web/js/platformer.js`, `training-levels.js` | Side-scroller rules and level maps |
| `web/js/platformer-view.js`, `scenery.js`, `controls.js` | Side-scroller drawing, backgrounds and key settings |
| `web/js/sprites.js` | Turns the 3D avatar and aircraft into sprites |
| `server/content/planning.py` | Planning table: two code tasks, three scenarios and their numbers |
| `web/js/planning.js`, `planner.js`, `plan-map.js` | Planning table screens, rules and map |
| `server/content/phases.py` | Campaign phases: code task, sites and game descriptions |
| `web/js/phase.js` | Phase start and report pages, and the link to the cadet's program |
| `web/js/phase-shell.js` | Screen, controls and drawing tools shared by every phase game |
| `web/js/phase1.js`, `phase1-view.js` | Phase 1 rules and drawing for Airlift, Coverage and Quiet map |
| `web/js/phase2.js`, `phase2-view.js` | Phase 2 rules and drawing for Clear skies, Clear signal and Cut the links |
| `web/js/data-games.js` | The Lesson 17 to 21 minigames: Trace, Logbook, Lights, Decoder and Analyst |

## Tests

    .venv/Scripts/python -m pip install -r requirements-dev.txt
    .venv/Scripts/python -m pytest

Cadet code runs in the cadet's own browser, never on the server. That keeps the server safe, but a determined cadet could fake a pass, so don't grade from these results.
