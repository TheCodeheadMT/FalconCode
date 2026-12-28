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

def _i(id, group, name, price, needs, text, perk=None):
    return {"id": id, "group": group, "name": name, "price": price, "needs": needs, "text": text, "perk": perk}

SHOP = [
    _i("air-tanks", "air", "Drop tanks", 60, "air-11-1", "Two external tanks under the wings."),
    _i("air-avionics", "air", "Avionics suite", 80, "air-11-2", "A lit cockpit, a sensor dome and a nose probe."),
    _i("air-engines", "air", "High-output engines", 110, "air-11-3", "Larger engines with a visible exhaust glow."),
    _i("air-targeting", "air", "Targeting computer", 130, "air-11-4", "Missiles under the wings and a sensor ball.", "One extra shield in Scramble."),
    _i("air-paint", "air", "Aggressor paint", 90, "air-11-game", "A splinter camouflage pattern."),
    _i("space-panels", "space", "Wide solar arrays", 60, "space-11-1", "Doubles the length of both arrays."),
    _i("space-dish", "space", "High-gain dish", 80, "space-11-2", "A large dish with a live downlink beam."),
    _i("space-plane", "space", "Second orbital plane", 110, "space-11-3", "Six more satellites on a crossing orbit."),
    _i("space-thruster", "space", "Fine-control thrusters", 130, "space-11-4", "Ion thrusters with a blue plume.", "Shows a predicted path in Burn window."),
    _i("space-links", "space", "Laser crosslinks", 90, "space-11-game", "Satellites pass data to each other by laser."),
    _i("cyber-scanner", "cyber", "Sweep scanner", 60, "cyber-11-1", "A scan ring that sweeps the globe and locates every network."),
    _i("cyber-firewall", "cyber", "Firewall shell", 80, "cyber-11-2", "A hardened shell around the globe."),
    _i("cyber-cipher", "cyber", "Cipher rings", 110, "cyber-11-3", "Three rotating key rings."),
    _i("cyber-analyst", "cyber", "AI analyst", 130, "cyber-11-4", "Autonomous agents that patrol the globe.", "Forgives one mistake in Packet sort."),
    _i("cyber-swarm", "cyber", "Agent swarm", 90, "cyber-11-game", "Twice the agents, all linked together."),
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
    "own-wings": ("Own wings", "Finish a mission's Lesson 11 without using a hint."),
    "outfitter": ("Outfitter", "Install your first upgrade."),
    "ace": ("Ace", "Earn three stars in a minigame."),
    "joint-force": ("Joint force", "Pass a challenge in Air, Space and Cyber."),
    "triad": ("Triad", "Finish Lesson 11 in all three missions."),
}
