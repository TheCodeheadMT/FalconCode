# FalconCode

A Python-learning game. Cadets write real Python to build a jet, a satellite network and an AI cyber toolkit. It has 10 lessons. Lesson 1 is the tutorial. Lessons 2 to 10 cover the basics, conditionals, functions, while loops, lists, files, for loops, file programs and data programs, and each one can be played in all three missions. A lesson opens once a cadet finishes the one before it in any mission.

Optional milestone games unlock along the way. Pre-deployment training is the first: a three-level side-scroller, powered by the cadet's own programs. After Lesson 6, the planning table lets cadets plan a joint operation in one of three fictional scenarios and test it in a wargame. After Lesson 7, they play Phase 1 of that plan as an airlift, satellite or network game. After Lesson 8, Phase 2 has them clear the skies, protect a satellite or cut radar links, and the Phase 1 result carries over. After Lesson 9, Phase 3 is a bomber strike, a satellite-guided strike or a network break-in. After Lesson 10, Phase 4 is a rescue airlift, a satellite repair run or the defense of a city's services, and a final debrief sums up the campaign. Finishing all four phases of a scenario unlocks its skins for the aircraft, the hangar and airfield, and the avatar. Cadets can finish a plan for each scenario and switch between them. The full plan is in [docs/milestone-games.md](docs/milestone-games.md).

## Try the demo on this computer

    python -m venv .venv
    .venv/Scripts/python -m pip install -r requirements.txt
    .venv/Scripts/python -m server.demo

On Linux or macOS, use `.venv/bin/python` in place of `.venv/Scripts/python` throughout.

Open http://localhost:8110 for the game, or http://localhost:8110/instructor for the instructor page. Test accounts are listed at the top of `server/demo.py`. All demo cadets are made up. To start over, stop the demo and delete `data/demo.db`.

## Run it for a class

[docs/deployment.md](docs/deployment.md) covers every way to run FalconCode: mimir, Docker Compose, Python only and the public GitHub Pages demo. It also covers first setup, settings, HTTPS, backups and undoing an update.

**A push to `main` is a deployment.** If the tests pass, it updates mimir and the public demo.

## Instructor mode

Sign in at `/instructor` and choose **Play the game**. Every lesson, program, game and upgrade is open. No upgrade is installed at the start, and each one is free. Any program an instructor skips uses the built-in answer. Each coding page also has a **Show answer** button. Instructor play stays out of class results and the leaderboard. To see the game as a cadet does, sign in with a cadet account. In the public demo, **Explore with everything unlocked** opens the same mode without the answers.

## Keep the public demo in step

`web/js/local-api.js` takes the server's place. If you change the scoring or achievement rules in `server/app.py`, change them there too. `tests/test_pages.py` fails if the two differ.

## Where things are

| Path | What it holds |
|---|---|
| `server/content/lesson01.py` to `lesson10.py` | Lesson text, challenges, tests, hints, starter code and minigame rounds |
| `server/content/campaign.py` | Puts the lessons together into missions. Add new lessons here |
| `server/content/kit.py` | Short helpers for writing challenge tests |
| `server/content/misconceptions.py` | Error names, coaching text and class activities |
| `server/content/rewards.py` | XP, credits, upgrades and achievements |
| `server/app.py`, `server/db.py` | Web server and database |
| `web/js/harness.py` | Runs and grades cadet code, in the browser and in tests |
| `web/js/stage.js` | 3D engine, camera, materials and automatic quality |
| `web/js/world-air.js`, `world-space.js`, `world-cyber.js` | 3D models for each mission |
| `web/js/aircraft.js`, `shapes.js` | The bomber, simple versions of the other three aircraft for Simpler graphics, and shared shape builders |
| `web/js/planes.js`, `web/models/` | The detailed fighter, special operations helicopter and airlifter: loading, paint and upgrades |
| `web/js/surface.js` | Worn paint, cloth, nylon, leather and helmet surfaces, computed when the page loads |
| `web/js/people.js`, `web/models/` | The male and female avatars: loading, idle movement, and painting the uniform and skin tone |
| `tools/people.py` | Makes the files in `web/models/` from the original Microsoft Rocketbox characters. Only needed to change them |
| `tools/planes.py` | Makes the aircraft files in `web/models/` from the downloaded originals. `web/models/LICENSE.txt` credits the makers and links to them |
| `web/js/airfield.js` | The airfield where the airlifter parks, and the day and dusk skies |
| `web/js/theme.js`, `web/css/base.css` | Light and dark mode, and the USAFA colors |
| `web/js/operators.js` | Operator reference shown in the minigames |
| `server/content/crafts.py` | Aircraft and satellites a cadet can choose |
| `web/js/patches.js` | Mission and unit patch art |
| `web/js/accessmap.js` | Adversary access map |
| `server/content/networks.py` | The made-up adversary networks and what opens them |
| `web/js/upgrades.js` | 3D models for the Lesson 3 to 5 upgrades |
| `web/js/upgrades-data.js` | 3D models for the Lesson 6 to 10 upgrades |
| `web/js/games.js` | The Lesson 2 minigames: Scramble, Burn window and Packet sort |
| `web/js/rounds.js` | The Lesson 3 to 5 minigames, played in rounds |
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
| `web/js/phase3.js`, `phase3-view.js` | Phase 3 rules and drawing for Precision strike, Guide the strike and Break in |
| `web/js/phase4.js`, `phase4-view.js` | Phase 4 rules and drawing for Airlift to safety, Bring the signal back and Hold the line |
| `web/js/renumber.js` | Moves work saved in the browser under the old lesson numbers (11 to 21) to the new ones |
| `web/js/skins.js` | Scenario skins: aircraft designs, hangar and airfield looks, and flight suit cloth |
| `server/callsigns.py` | Blocks vulgar and offensive callsigns, and explains how to add a word |
| `web/js/data-games.js` | The Lesson 6 to 10 minigames: Trace, Logbook, Lights, Decoder and Analyst |

## Tests

    .venv/Scripts/python -m pip install -r requirements-dev.txt
    .venv/Scripts/python -m pytest

Cadet code runs in the cadet's own browser, never on the server. That keeps the server safe, but a determined cadet could fake a pass, so don't grade from these results.
