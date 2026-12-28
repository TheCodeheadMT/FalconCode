"""Made-up adversary networks for the cyber map.

These are training-range groups, not real ones. Each group's nodes are spread
over several continents on purpose, so no group stands for a real country.
"needs" is the cyber upgrade that opens access. Nodes are (latitude, longitude).
"""

def _n(id, name, needs, text, *nodes):
    return {"id": id, "name": name, "needs": needs, "text": text, "nodes": [list(n) for n in nodes]}

HOME = [39.0, -104.9]
NETWORKS = [
    _n("jackal", "Glass Jackal", "cyber-scanner", "Phishing crew behind fake login pages.", (64.1, -21.9), (-33.9, 18.4), (13.7, 100.5)),
    _n("moth", "Copper Moth", "cyber-firewall", "Floods training sites with junk traffic.", (-23.5, -46.6), (52.4, 4.9), (-36.8, 174.8)),
    _n("heron", "Static Heron", "cyber-cipher", "Hides its messages behind weak ciphers.", (61.2, -149.9), (-1.3, 36.8), (45.8, 16.0)),
    _n("orchid", "Night Orchid", "cyber-analyst", "Slips quietly through poorly watched logs.", (-12.0, -77.0), (59.3, 18.1), (-31.9, 115.9)),
    _n("wren", "Iron Wren", "cyber-swarm", "A botnet with nodes on every continent.", (19.4, -99.1), (38.7, -9.1), (1.35, 103.8), (-77.8, 166.7)),
    _n("lynx", "Paper Lynx", "cyber-decoys", "Takes the bait on servers that hold nothing.", (47.0, 28.9), (6.5, 3.4), (-45.0, 168.7)),
    _n("marlin", "Hollow Marlin", "cyber-towers", "Probes the same doors again and again.", (21.3, -157.9), (-34.6, -58.4), (56.9, 24.1)),
    _n("badger", "Quiet Badger", "cyber-vault", "Steals old files that nobody checks.", (49.9, -97.1), (14.7, -17.4), (27.7, 85.3)),
    _n("viper", "Velvet Viper", "cyber-racks", "Rents stolen computers to other groups.", (-16.5, -68.1), (41.3, 19.8), (-8.7, 115.2)),
    _n("raven", "Slow Raven", "cyber-pulse", "Waits for months between small moves.", (70.7, -52.1), (-18.9, 47.5), (43.1, 141.3)),
    _n("mantis", "Crown Mantis", "cyber-crown", "Directs several of the smaller groups.", (4.7, -74.1), (47.4, 8.5), (-21.1, 149.2), (69.6, 18.9)),
]
