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
    _i("air-turrets", "air", "Point defense", 120, "air-12-game", "Two turrets that watch the hangar door."),
    _i("air-table", "air", "Mission hologram", 100, "air-13-2", "A table with a live 3D map of the range.", "Forgives one miss in Assembly line.", "relay"),
    _i("air-robots", "air", "Loader robots", 130, "air-13-game", "Two robots that circle the aircraft."),
    _i("air-wingmen", "air", "Drone wingmen", 110, "air-14-2", "Two small drones that hover above your wings.", "Forgives one miss in Autopilot.", "autopilot"),
    _i("air-dome", "air", "Energy dome", 150, "air-14-game", "A shield of light over the whole pad."),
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
    _i("visor-gold", "avatar", "Gold visor", 40, None, "A mirrored gold visor."),
    _i("visor-aurora", "avatar", "Aurora visor", 70, None, "Shifts from green to violet."),
    _i("suit-midnight", "avatar", "Midnight suit", 50, None, "A deep blue flight suit."),
    _i("suit-aggressor", "avatar", "Aggressor suit", 80, None, "Black with red trim."),
]
SHOP_BY_ID = {i["id"]: i for i in SHOP}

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
    "constellation": ("Constellation", "Earn 15 minigame stars."),
    "fully-equipped": ("Fully equipped", "Own every upgrade in one mission."),
    "campaign": ("Campaign complete", "Finish every lesson in one mission."),
}
