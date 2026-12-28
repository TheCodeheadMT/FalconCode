"""The aircraft and satellites a cadet can choose. All are free and can be changed at any time.

The first one in each list is the default. Every upgrade in the shop fits every choice.
"""
CRAFTS = {
    "air": {"part": "aircraft", "title": "Your aircraft", "options": [
        {"id": "fighter", "short": "Fighter", "name": "Jet fighter", "text": "Fast and agile. It protects friendly airspace."},
        {"id": "helicopter", "short": "Special ops", "name": "Special operations helicopter", "text": "Flies low at night to drop off and pick up small teams. It can refuel in the air."},
        {"id": "bomber", "short": "Bomber", "name": "Strategic bomber", "text": "A long-range flying wing that carries heavy loads."},
        {"id": "airlifter", "short": "Airlift", "name": "Tactical airlifter", "text": "A four-engine cargo aircraft that can land on short, rough runways. It parks on the airfield."},
    ]},
    "space": {"part": "satellite", "title": "Your satellite", "options": [
        {"id": "recon", "short": "Recon", "name": "Reconnaissance satellite", "text": "Takes detailed pictures of the ground with a large telescope."},
        {"id": "elint", "short": "ELINT", "name": "Electronic intelligence satellite", "text": "ELINT means electronic intelligence. It listens for radar and other signals with a wide mesh antenna."},
        {"id": "comms", "short": "Comms", "name": "Communications satellite", "text": "Relays voice and data between places that can't reach each other directly."},
        {"id": "nav", "short": "Nav", "name": "Navigation satellite", "text": "Broadcasts precise time signals so receivers can work out where they are."},
    ]},
}
