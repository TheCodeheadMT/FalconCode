"""Shop items, achievements and reward amounts."""

XP_CHALLENGE, CREDITS_CHALLENGE = 50, 40
CREDITS_FIRST_TRY, CREDITS_NO_HINTS = 10, 10
XP_GAME_STAR, CREDITS_GAME_STAR = 25, 25
TIER_XP = {1: 1.0, 2: 1.25, 3: 1.5}

TITLES = ["Trainee", "Operator", "Specialist", "Section Lead", "Mission Lead", "Commander"]

def level_for(xp):
    """Each level needs 50 more XP than the one before it, starting at 100."""
    level, need, floor = 1, 100, 0
    while xp >= floor + need:
        floor += need
        need += 50
        level += 1
    return {"level": level, "title": TITLES[min((level - 1) // 2, len(TITLES) - 1)], "into": xp - floor, "need": need}

def _i(id, group, name, price, needs, text, perk=None, game=None):
    """needs: the item that unlocks it. perk: what it does in the minigame whose kind is game."""
    return {"id": id, "group": group, "name": name, "price": price, "needs": needs, "text": text, "perk": perk, "game": game}

SHOP = [
    _i("air-tanks", "air", "Drop tanks", 60, "air-11-1", "Two external tanks under the wings."),
    _i("air-avionics", "air", "Avionics suite", 80, "air-11-2", "A lit cockpit, a sensor dome and a nose probe."),
    _i("air-engines", "air", "High-output engines", 110, "air-11-3", "Larger engines with a visible exhaust glow."),
    _i("air-targeting", "air", "Targeting computer", 130, "air-11-4", "Missiles under the wings and a sensor ball.", "One extra shield in Scramble.", "scramble"),
    _i("air-paint", "air", "Aggressor paint", 90, "air-11-game", "Splinter camouflage in your primary and secondary colors."),
    _i("air-radar", "air", "Ground radar", 90, "air-12-2", "A radar with a turning dish beside the pad.", "Forgives one miss in Sentry.", "sentry"),
    _i("air-turrets", "air", "Point defense", 120, "air-12-game", "Two turrets that keep watch behind the aircraft."),
    _i("air-table", "air", "Mission hologram", 100, "air-13-2", "A table with a live 3D map of the range.", "Forgives one miss in Assembly line.", "relay"),
    _i("air-robots", "air", "Loader robots", 130, "air-13-game", "Two robots that circle the aircraft."),
    _i("air-wingmen", "air", "Drone wingmen", 110, "air-14-2", "Two small drones that hover above your wings.", "Forgives one miss in Autopilot.", "autopilot"),
    _i("air-dome", "air", "Energy dome", 150, "air-14-game", "A shield of light over the whole pad."),
    _i("air-carousel", "air", "Parts carousel", 110, "air-17-2", "A turning rack that holds every spare part in order.", "Forgives one miss in Cargo bay.", "trace"),
    _i("air-crane", "air", "Overhead crane", 140, "air-17-game", "A crane that slides back and forth above the tail."),
    _i("air-recorder", "air", "Flight recorder", 110, "air-18-2", "A console that writes down everything the aircraft does.", "Forgives one miss in Flight logbook.", "logbook"),
    _i("air-wall", "air", "Status wall", 140, "air-18-game", "A wall of light with live charts from the whole squadron."),
    _i("air-lights", "air", "Chaser lights", 120, "air-19-2", "Two rows of lights that chase each other away from the aircraft.", "Forgives one miss in Runway lights.", "lights"),
    _i("air-patrol", "air", "Patrol flight", 150, "air-19-game", "Four jets that fly past in formation."),
    _i("air-mast", "air", "Data mast", 120, "air-20-2", "A tall antenna mast with rings of data.", "Forgives one miss in Log decoder.", "decoder"),
    _i("air-beams", "air", "Searchlights", 150, "air-20-game", "Two beams that sweep the sky."),
    _i("air-manager", "air", "AI battle manager", 130, "air-21-2", "A glowing core that thinks ahead for the pilot.", "Forgives one miss in Debrief.", "analyst"),
    _i("air-gate", "air", "Launch gate", 170, "air-21-game", "A tall frame of light behind the aircraft."),
    _i("space-panels", "space", "Wide solar arrays", 60, "space-11-1", "Doubles the length of both arrays."),
    _i("space-dish", "space", "High-gain dish", 80, "space-11-2", "A large dish with a live downlink beam."),
    _i("space-plane", "space", "Second orbital plane", 110, "space-11-3", "Six more satellites on a crossing orbit."),
    _i("space-thruster", "space", "Fine-control thrusters", 130, "space-11-4", "Ion thrusters with a blue plume.", "Shows a predicted path in Burn window.", "burn"),
    _i("space-links", "space", "Laser crosslinks", 90, "space-11-game", "Satellites pass data to each other by laser."),
    _i("space-tracker", "space", "Debris tracker", 90, "space-12-2", "A scanning ring that circles the satellite.", "Forgives one miss in Debris watch.", "sentry"),
    _i("space-shield", "space", "Radiation shield", 120, "space-12-game", "A thin bubble that turns away solar storms."),
    _i("space-ground", "space", "Ground stations", 100, "space-13-2", "Five stations on Earth that send beams to space.", "Forgives one miss in Signal relay.", "relay"),
    _i("space-drones", "space", "Repair drones", 130, "space-13-game", "Three small drones that care for the satellite."),
    _i("space-polar", "space", "Polar ring", 110, "space-14-2", "Eight satellites on an orbit over the poles.", "Forgives one miss in Docking run.", "autopilot"),
    _i("space-station", "space", "Fuel depot", 150, "space-14-game", "A station with a turning ring, parked nearby."),
    _i("space-train", "space", "Cargo train", 110, "space-17-2", "A line of cargo pods that circles the satellite.", "Forgives one miss in Payload rack.", "trace"),
    _i("space-mirror", "space", "Mirror array", 140, "space-17-game", "A honeycomb of gold mirrors that turns together."),
    _i("space-recorder", "space", "Message reels", 110, "space-18-2", "Two spinning reels that save every message.", "Forgives one miss in Data recorder.", "logbook"),
    _i("space-buoys", "space", "Relay buoys", 140, "space-18-game", "Four buoys that pass a pulse of light around."),
    _i("space-rings", "space", "Pulse rings", 120, "space-19-2", "Rings of light that spread out below the satellite.", "Forgives one miss in Solar array.", "lights"),
    _i("space-swarm", "space", "Microsat grid", 150, "space-19-game", "Rows and columns of tiny satellites."),
    _i("space-prism", "space", "Signal prism", 120, "space-20-2", "A crystal that splits one beam into three.", "Forgives one miss in Telemetry decoder.", "decoder"),
    _i("space-lab", "space", "Science lab", 150, "space-20-game", "A glass dome with a garden inside."),
    _i("space-mind", "space", "Onboard AI", 130, "space-21-2", "A thinking core with panels in orbit around it.", "Forgives one miss in Signal analysis.", "analyst"),
    _i("space-halo", "space", "Orbital ring", 170, "space-21-game", "A ring of light that goes all the way around the Earth."),
    _i("cyber-scanner", "cyber", "Sweep scanner", 60, "cyber-11-1", "A scan ring that sweeps the globe and locates every network."),
    _i("cyber-firewall", "cyber", "Firewall shell", 80, "cyber-11-2", "A hardened shell around the globe."),
    _i("cyber-cipher", "cyber", "Cipher rings", 110, "cyber-11-3", "Three rotating key rings."),
    _i("cyber-analyst", "cyber", "AI analyst", 130, "cyber-11-4", "Autonomous agents that patrol the globe.", "Forgives one mistake in Packet sort.", "sort"),
    _i("cyber-swarm", "cyber", "Agent swarm", 90, "cyber-11-game", "Twice the agents, all linked together."),
    _i("cyber-decoys", "cyber", "Decoy servers", 90, "cyber-12-2", "Fake targets that lure attackers in.", "Forgives one miss in Gatekeeper.", "sentry"),
    _i("cyber-towers", "cyber", "Watchtowers", 120, "cyber-12-game", "Six towers of light around the table."),
    _i("cyber-vault", "cyber", "Data vault", 100, "cyber-13-2", "Locked data cubes that circle below the globe.", "Forgives one miss in Tool chain.", "relay"),
    _i("cyber-racks", "cyber", "Server racks", 130, "cyber-13-game", "Computing power for your AI agents."),
    _i("cyber-pulse", "cyber", "Pulse monitor", 110, "cyber-14-2", "Waves that sweep outward and map quiet networks.", "Forgives one miss in Packet runner.", "autopilot"),
    _i("cyber-crown", "cyber", "Command crown", 150, "cyber-14-game", "A ring of command nodes above the globe."),
    _i("cyber-index", "cyber", "Index wheel", 110, "cyber-17-2", "A numbered dial that turns around the globe.", "Forgives one miss in Memory probe.", "trace"),
    _i("cyber-lattice", "cyber", "Data lattice", 140, "cyber-17-game", "Two cubes made of rows, columns and layers."),
    _i("cyber-archive", "cyber", "Evidence archive", 110, "cyber-18-2", "Pages of evidence that circle the table.", "Forgives one miss in Evidence file.", "logbook"),
    _i("cyber-rain", "cyber", "Log rain", 140, "cyber-18-game", "Curtains of log data that fall behind the globe."),
    _i("cyber-helix", "cyber", "Loop tracer", 120, "cyber-19-2", "Beads of light that loop around the globe from pole to pole.", "Forgives one miss in Port board.", "lights"),
    _i("cyber-matrix", "cyber", "Floor matrix", 150, "cyber-19-game", "Tiles that rise and fall in waves across the floor."),
    _i("cyber-splitter", "cyber", "Packet splitter", 120, "cyber-20-2", "A machine that sorts one stream of packets into three.", "Forgives one miss in Packet parser.", "decoder"),
    _i("cyber-dishes", "cyber", "Listening posts", 150, "cyber-20-game", "Three dishes that search for faint signals."),
    _i("cyber-neural", "cyber", "Neural core", 130, "cyber-21-2", "A net of artificial neurons that fire in turn.", "Forgives one miss in Threat hunt.", "analyst"),
    _i("cyber-eye", "cyber", "Sentinel eye", 170, "cyber-21-game", "A giant iris that watches over the whole globe."),
    _i("visor-gold", "avatar", "Gold visor", 40, None, "A mirrored gold visor."),
    _i("visor-aurora", "avatar", "Aurora visor", 70, None, "Shifts from green to violet."),
    _i("suit-midnight", "avatar", "Midnight suit", 50, None, "A deep blue flight suit."),
    _i("suit-aggressor", "avatar", "Aggressor suit", 80, None, "Black with red trim."),
    # Price 0 means it is earned by finishing what it needs. It is never bought.
    _i("suit-field", "avatar", "Field suit", 0, "train-3-game", "Camouflage for graduates of pre-deployment training."),
]
SHOP_BY_ID = {i["id"]: i for i in SHOP}

# Finishing all four phases of a scenario earns its set for good: an aircraft design, a hangar and airfield look, and a flight suit.
# The achievement is the lasting record, because a new plan for the same scenario starts its phases over.
SKINS = [
    {"id": "harbor", "scenario": "plan-defend", "achievement": "steady-harbor", "name": "Harbor", "suit": "suit-harbor",
     "aircraft": "Sea-gray waves over deep blue, with orange markings.", "base": "A working port outside, with a crane and stacked containers."},
    {"id": "signal", "scenario": "plan-gray", "achievement": "clear-signal", "name": "Signal", "suit": "suit-signal",
     "aircraft": "Sharp black and pale gray shapes that hide its outline.", "base": "A listening post in the far north, under the northern lights."},
    {"id": "relief", "scenario": "plan-crisis", "achievement": "open-hand", "name": "Relief", "suit": "suit-relief",
     "aircraft": "White with wide red bands, easy to see from the ground.", "base": "A relief camp at sunrise, with tents and aid ready to load."},
]

ACHIEVEMENTS = {
    "first-light": ("First light", "Finish the tutorial."),
    "clean-launch": ("Clean launch", "Pass a mission challenge on your first launch."),
    "debugger": ("Debugger", "Hit an error, then fix it and pass."),
    "persistent": ("Won't quit", "Pass a challenge after five or more failed launches."),
    "own-wings": ("Own wings", "Finish a lesson without using a hint."),
    "outfitter": ("Outfitter", "Install your first upgrade."),
    "ace": ("Ace", "Earn three stars in a minigame."),
    "joint-force": ("Joint force", "Pass a challenge in Air, Space and Cyber."),
    "triad": ("Triad", "Finish the same lesson in all three missions."),
    "decider": ("Decision maker", "Finish Lesson 12, conditional programs."),
    "toolsmith": ("Toolsmith", "Finish Lesson 13, writing functions."),
    "loop-master": ("Loop master", "Finish Lesson 14, while loops."),
    "indexer": ("Indexer", "Finish Lesson 17, lists."),
    "archivist": ("Archivist", "Finish Lesson 18, files."),
    "range-officer": ("Range officer", "Finish Lesson 19, for loops."),
    "codebreaker": ("Codebreaker", "Finish Lesson 20, file programs."),
    "data-analyst": ("Data analyst", "Finish Lesson 21, data programs."),
    "deployment-ready": ("Deployment ready", "Finish pre-deployment training."),
    "untouchable": ("Untouchable", "Finish a training level in hard mode."),
    "zero-defects": ("Zero defects", "Finish every training level in hard mode."),
    "planner": ("Planner", "Finish a plan at the planning table."),
    "strategist": ("Strategist", "Earn three stars for a plan."),
    "war-council": ("War council", "Finish a plan for all three scenarios."),
    "theater-set": ("Theater set", "Finish Phase 1 of a campaign."),
    "joint-theater": ("Joint theater", "Finish Phase 1 with Air, Space and Cyber in the lead."),
    "first-move": ("First move", "Finish Phase 2 of a campaign."),
    "joint-initiative": ("Joint initiative", "Finish Phase 2 with Air, Space and Cyber in the lead."),
    "decisive": ("Decisive", "Finish Phase 3 of a campaign."),
    "joint-decision": ("Joint decision", "Finish Phase 3 with Air, Space and Cyber in the lead."),
    "handover": ("Handover", "Finish Phase 4 of a campaign."),
    "operation-complete": ("Operation complete", "Finish all four phases with one plan."),
    "steady-harbor": ("Steady Harbor", "Finish all four phases of Defend an ally. Unlocks the Harbor skins."),
    "clear-signal": ("Clear Signal", "Finish all four phases of Gray zone. Unlocks the Signal skins."),
    "open-hand": ("Open Hand", "Finish all four phases of Crisis response. Unlocks the Relief skins."),
    "joint-handover": ("Joint handover", "Finish Phase 4 in all three scenarios."),
    "expert": ("Expert qualification", "Earn three stars in every training level."),
    "constellation": ("Constellation", "Earn 15 minigame stars."),
    "fully-equipped": ("Fully equipped", "Own every upgrade in one mission."),
    "campaign": ("Campaign complete", "Finish every lesson in one mission."),
}
