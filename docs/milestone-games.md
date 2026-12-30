# Milestone games: the agreed plan

The milestone games are optional. They unlock as cadets finish lessons, and nothing in a mission depends on them.

Status: **pre-deployment training, the planning table, Phases 1 to 4 and the scenario skins are built.**

## How planning maps to the game

| Joint planning step | What the cadet does |
|---|---|
| 1. Planning initiation | Picks a scenario and receives the warning order |
| 2. Mission analysis | Reads an intel file for facts, limits and the enemy's center of gravity |
| 3. Course of action (COA) development | Builds two plans by choosing which domain leads each phase |
| 4. COA analysis and wargaming | Tests each plan against the enemy's most likely and most dangerous responses |
| 5. COA comparison | Scores the plans with a short program |
| 6. COA approval | Picks one, accepts its risk and locks it in |
| 7. Plan or order development | Gets a tasking order, which sets the game order |

After each phase, a short assessment shows what changed and what the next phase inherits.

## Scenarios (all fictional)

1. **Defend an ally:** open conflict against an invading force.
2. **Gray zone:** jamming, sabotage and network intrusions that stay below open conflict.
3. **Crisis response:** evacuate civilians and deliver aid while armed groups interfere.

## Phases and games

| Phase | Air | Space | Cyber |
|---|---|---|---|
| 0. Pre-deployment training | Side-scroller, three levels, OPFOR boss | Same | Same |
| 1. Set the theater | Airlift: land and drop cargo on target | Place satellites for coverage | Map the enemy network unseen |
| 2. Seize the initiative | Fighter: clear the skies | Protect satellites from jamming | Shut down air defense links |
| 3. Decisive operation | Bomber strike | Guide the strike through short satellite passes | Break into the command network |
| 4. Stabilize and hand over | Aid drops and evacuation | Restore communications and navigation | Defend a hospital and power grid |

Air, Space and Cyber each lead one of phases 1 to 3. That gives 6 orders. Each run also draws one of 2 enemy responses, so there are 12 paths per scenario and 36 in total. Phase 4 is led by the domain the scenario needs most. Earlier choices change later games: cyber first weakens enemy radars, space first shows threats sooner, and air first removes jammers.

A failed phase does not end the campaign. It continues at a disadvantage, and the cadet can replay the phase.

## How a plan gets its numbers

- Each domain has an effect and a starting risk for each phase, and these differ by scenario. No phase order is best in all three.
- The enemy response is drawn when planning starts. One report in the intel file points to it.
- In the wargame, a stopped move adds no risk, bad timing adds 1 and a missed move adds 2. The worse of the two responses counts.
- Leading phase 1 helps later: air adds 1 effect in phase 3, space widens the decision window, and cyber removes 1 risk in phase 2.
- Training is not required for the planning table. Only Lesson 17 and the two programs are.

## Active scenario and saved plans

- Each scenario keeps one finished plan, with its own phase results. One plan is active, and the phases follow it.
- The Campaign page names the active scenario at the top and marks it in the list. Every other finished plan has a button to switch to it.
- Approving a plan makes it active. The plan it replaces is saved if it belongs to another scenario.
- Approving a new plan for the same scenario replaces the old one and starts its phases over. The planning table says so first.

## How Phase 1 works

The cadet's program reads `intel.txt` and prints each site's name and status. Those answers label the eight sites in the game. If the saved program prints anything unclear, the game uses the real status, so nobody plays with wrong labels.

| Game | Goal | Guarded sites | Ends when |
|---|---|---|---|
| Airlift | Parachute supplies to at least 3 of 5 clear sites, then land | Guns fire nearby, and the enemy keeps crates dropped there | The aircraft lands, or lives run out |
| Coverage | Cover at least 6 of 8 sites with satellites | Need two satellites, and fire missiles | All sites are covered, satellites or time run out, or lives run out |
| Quiet map | Map at least 6 of 8 network nodes and return to the gateway | A turning sensor watches the node | The probe returns, time runs out, or lives run out |

- The cadet plays the game of the domain that leads Phase 1 in the approved plan. To play another, they approve a new plan or switch to one they finished for another scenario.
- The scenario, the enemy response and the risk accepted in the plan set the layout and how active the enemy is.
- One star for finishing, two for missing no more than one site and losing no more than one life, and three for a perfect run.
- The best result is kept with each plan.
- `tests/phase-bot.mjs` plays 54 versions: every scenario and enemy response, at risks 0, 3 and 5.

## How Phase 2 works

The cadet's program reads a limit and `threats.txt`, prints the name of each threat at or above the limit, and counts them. Those three strong threats are marked in the game. As in Phase 1, the game uses the real answer if the saved program prints anything unclear.

| Game | Goal | Strong threats | Ends when |
|---|---|---|---|
| Clear skies | Shoot down at least 6 of 8 enemy pilots | Take twice as many hits and fire three shots at a time | All pilots are down or gone, or lives run out |
| Clear signal | Push jamming back to silence at least 6 of 8 jammers, and let friendly messages through | Need two hits | All jammers are silenced, the pass ends, or lives run out |
| Cut the links | Cross the guard lanes to cut at least 6 of 8 radar links | Have a lock that opens and closes | All links are cut, time runs out, or lives run out |

Phase 1 carries over:

- If Phase 1 isn't done, Phase 2 plays at 1 more risk, up to 5. Going back to finish Phase 1 removes it.
- If Space led Phase 1 and finished it, every warning lasts longer.
- If Cyber led Phase 1, the plan already counts 1 less risk here.
- If Air led Phase 1, the help comes in Phase 3.

Stars, lives and plan rules match Phase 1. `tests/phase2-bot.mjs` plays the same 54 versions.

## How Phase 3 works

The cadet's program reads a code word and `messages.txt`, prints the name of each target whose message ends with that word, and counts them. The bug to find is the line break that stays on the last word. Those three targets are on alert in the game. If the saved program prints anything unclear, the game uses the real answer.

| Game | Goal | Targets on alert | Ends when |
|---|---|---|---|
| Precision strike | Bomb at least 6 of 8 targets in two passes, and wait for buses to clear | Fire missiles | All targets are hit, both passes are over, bombs run out, or lives run out |
| Guide the strike | Steer weapons to at least 6 of 8 targets, only while a satellite gives them signal | Have guns on the side that faces the cadet | All targets are hit, time runs out, or lives run out |
| Break in | Bounce a packet through a firewall and take at least 6 of 8 servers | Need two hits and send traces at the relay | All servers are taken, time runs out, or lives run out |

Earlier phases carry over:

- If Phase 2 isn't done, Phase 3 plays at 1 more risk, up to 5.
- If Air led Phase 1 and finished it, one target is already done.
- If Space led Phase 1 and finished it, every warning lasts longer.
- Hitting a bus, a town or the hospital server rules out the third star.

`tests/phase3-bot.mjs` plays the same 54 versions.

## How Phase 4 works

The scenario decides who leads Phase 4, not the cadet's order: Space for major combat, Cyber for gray-zone competition and Air for crisis response.

The cadet's program reads a limit and `reports.txt`, and a function returns the names of the places below the limit. The bug to find is a `return` inside the loop, which stops after the first name. Those three urgent places are marked in the game. If the saved program prints anything unclear, the game uses the real answer.

| Game | Goal | Urgent places | Ends when |
|---|---|---|---|
| Airlift to safety | Fly at least 6 of 8 groups to base, three at a time | Leave when their clock runs out. Dropped aid adds 40 seconds. | Every group is settled, 6 is out of reach, time runs out, or lives run out |
| Bring the signal back | Carry parts to at least 6 of 8 satellites, and slow down to repair them | Have a battery that runs out | Every satellite is settled, 6 is out of reach, time runs out, or lives run out |
| Hold the line | Keep at least 6 of 8 services running for 90 seconds, and let repair messages through | Go down after one hit instead of two | The shift ends, 6 is out of reach, or lives run out |

Earlier phases carry over:

- Phase 4 starts at a risk of 2. Each of the first three phases that isn't done adds 1.
- If all three are done with at least 7 stars in total, the risk is 1.
- If Space led Phase 1 and finished it, the cadet gets more time to react.

The Phase 4 report ends with the final debrief: who led each phase, its stars, the total out of 12 and how the operation ended. The better ending needs all four phases and at least 8 stars.

`tests/phase4-bot.mjs` plays 54 versions: every scenario and enemy response, at risks 1, 3 and 5.

## Unlocks

| Finish lesson | Unlocks | Code the cadet writes |
|---|---|---|
| 12 | Training level 1 | Friend-or-foe rule |
| 13 | Training level 2 | Function that leads a moving target |
| 14 | Training level 3 and boss | Loop that times the boss's shield |
| 17 | Planning table | List of available forces, and a function that scores a plan |
| 18 | Phase 1 | Read the intel file |
| 19 | Phase 2 | Loop through threats |
| 20 | Phase 3 | Decode intercepted messages |
| 21 | Phase 4 and final debrief | Analyze mission results |

## Rules of play

- Three difficulty choices: relaxed, standard and hard. In hard mode one hit or one fall ends the level.
- Otherwise, three lives per level, with checkpoints. Running out restarts the level, not the campaign.
- Each level needs working code and good play. The code powers a system but doesn't win the level.
- Hitting civilians or friendly forces costs score and can fail the objective.
- The cadet's own aircraft and avatar become the sprites.
- Keyboard, mouse or both, with remappable keys and a slower-speed option.
- Each scenario unlocks a matching aircraft, hangar or airfield, and avatar skin.

## Scenario skins

Finishing all four phases of a scenario earns its set. Any star count will do, and the set is kept for good, even after a new plan starts the phases over. Campaigns finished before the skins existed count too. Instructor mode has every set.

| Scenario | Set | Aircraft | Hangar and airfield | Flight suit |
|---|---|---|---|---|
| Defend an ally | Harbor | Sea-gray waves over deep blue | A working port with a crane | Blue print, orange bands |
| Gray zone | Signal | Sharp black and pale gray shapes | A listening post in the snow, with northern lights in dark mode | Gray print, cyan bands |
| Crisis response | Relief | White with red bands | A relief camp with tents and aid | White and red, pale bands |

- The aircraft design and the hangar look are on the Upgrades page under Air. The suit is on the Avatar page. Each part can be worn on its own.
- A design fits all four aircraft and shows in the games. Choosing one resets the paint to its colors, and the cadet can then repaint it. It replaces the Aggressor paint pattern while it is on.
- The rules are in `server/content/rewards.py` (`SKINS`) and the artwork is in `web/js/skins.js`.

## Doctrine to check with PME staff

The step names came from an older Army course reading, because the official sites refused automated access. JP 5-0 appears to have a July 2025 edition that nobody has compared with this page. The phases are simplified from the older six-phase model, which joint doctrine later called only one alternative.
