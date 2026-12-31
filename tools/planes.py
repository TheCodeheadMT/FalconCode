"""Turn three downloaded aircraft into the small files the game loads. The bomber is drawn in web/js/aircraft.js.

    python tools/planes.py path/to/folder

The folder holds the three .glb files named in CRAFT. web/models/LICENSE.txt says who made them and where they are.
Needs numpy and Pillow. The game itself does not need this script or the originals.

For each aircraft it writes to web/models:
  name.bin          the shape, in the game's own size and position (layout: see pack)
  name-art.webp     the colors of windows, tires, engines and other parts that are never painted
  name-paint.png    red: painted (255), or bare, glass or metal (see KIND). green: light and dark, where 128 is even.
                    blue: primary, secondary or accent color (0, 128 or 255)
The game paints the aircraft from these, so every color, camouflage and scenario design works on every shape.
"""
import io
import json
import pathlib
import struct
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageFilter

OUT = pathlib.Path(__file__).resolve().parent.parent / "web" / "models"
CRAFT = {"fighter": "low_poly_11_usaf_f35a.glb", "helicopter": "us_army_uh-60m_black_hawk_low_poly_model.glb",
         "airlifter": "c-130j.glb"}
KIND = {"bare": 0, "glass": 60, "metal": 120, "paint": 255}
FIRST, SECOND, ACCENT = 0, 128, 255
FLOOR = -1.62               # the wheels stand here
FLOW = 5.0                  # meters of aircraft that one tile of paint covers


# ---------- reading ----------
def read_glb(path):
    d = path.read_bytes()
    n = struct.unpack_from("<I", d, 12)[0]
    g, b = json.loads(d[20:20 + n]), d[28 + n:]

    def numbers(i):
        a = g["accessors"][i]
        v = g["bufferViews"][a["bufferView"]]
        t = np.dtype({5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]])
        k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
        return np.ndarray((a["count"], k), t, b, v.get("byteOffset", 0) + a.get("byteOffset", 0),
                          (v.get("byteStride") or t.itemsize * k, t.itemsize)).astype(float)

    def image(i):
        v = g["bufferViews"][g["images"][i]["bufferView"]]
        o = v.get("byteOffset", 0)
        return Image.open(io.BytesIO(b[o:o + v["byteLength"]])).convert("RGB")

    parts = []

    def walk(i, up):
        x, m = g["nodes"][i], np.eye(4)
        if "matrix" in x:
            m = np.array(x["matrix"]).reshape(4, 4).T
        else:
            assert "rotation" not in x and "scale" not in x
            m[:3, 3] = x.get("translation", (0, 0, 0))
        m = up @ m
        for p in g["meshes"][x["mesh"]]["primitives"] if "mesh" in x else ():
            a = p["attributes"]
            normals = numbers(a["NORMAL"]) @ np.linalg.inv(m[:3, :3])
            parts.append({"p": numbers(a["POSITION"]) @ m[:3, :3].T + m[:3, 3], "n": unit(normals), "t": numbers(a["TEXCOORD_0"]),
                          "i": numbers(p["indices"]).astype(int).reshape(-1, 3), "mat": p["material"]})
        for c in x.get("children", ()):
            walk(c, m)

    for r in g["scenes"][0]["nodes"]:
        walk(r, np.eye(4))
    return parts, image


def unit(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)


def pieces(m):
    """A number for each triangle. Triangles that touch have the same number."""
    _, same = np.unique(m["p"].round(4), axis=0, return_inverse=True)
    tris, up = same.ravel()[m["i"]], np.arange(same.max() + 1)

    def top(a):
        while up[a] != a:
            up[a] = up[up[a]]
            a = up[a]
        return a
    for t in tris:
        a, b, c = map(top, t)
        up[b] = up[c] = min(a, b, c)
        up[a] = min(a, b, c)
    return np.array([top(t[0]) for t in tris])


def cut(m, keep):
    return {**m, "i": m["i"][keep]}



# ---------- the picture that says what each spot is ----------
class Sheet:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.art = np.zeros((h, w, 3))
        self.kind = np.zeros((h, w))
        self.shade = np.full((h, w), 1.0)
        self.color = np.zeros((h, w))
        self.next = 0

    def swatch(self, y, art, kind="bare", color=FIRST, shade=1.0):
        """A small square of one color, for parts that have no picture. Gives its middle."""
        x, self.next = self.next, self.next + 32
        box = np.s_[y:y + 32, x:x + 32]
        self.art[box], self.kind[box], self.color[box], self.shade[box] = art, KIND[kind], color, shade
        return (x + 16) / self.w, (y + 16) / self.h

    def paint(self, box, base, near=16, thick=5):
        """Find the painted spots: close to the base color, or a thin line on it."""
        rgb = self.art[box]
        off = abs(rgb - base).max(-1) > near
        big = Image.fromarray((off * 255).astype("u1")).filter(ImageFilter.MinFilter(thick)).filter(ImageFilter.MaxFilter(thick + 2))
        painted = ~(np.array(big) > 0)
        light = rgb.mean(-1) / np.mean(base)
        self.kind[box] = np.where(painted, KIND["paint"], KIND["bare"])
        self.shade[box] = np.where(painted, np.clip(light, 0.4, 1.3), 1)

    def save(self, name):
        Image.fromarray(self.art.clip(0, 255).astype("u1")).save(OUT / f"{name}-art.webp", quality=86, method=6)
        mask = np.stack([self.kind, (self.shade * 128).clip(0, 255), self.color], -1)
        Image.fromarray(mask.round().astype("u1")).save(OUT / f"{name}-paint.png", optimize=True)


def spread(sheet, m, box=None):
    """For each spot on the picture: where it is on the aircraft, which way it faces, and which triangle it is on."""
    at, facing, tri = np.full((sheet.h, sheet.w, 3), np.nan), np.zeros((sheet.h, sheet.w, 3)), np.full((sheet.h, sheet.w), -1)
    uv = m["t"] * (sheet.w, sheet.h) - 0.5
    for k, t in enumerate(m["i"]):
        x, y = uv[t].T
        x0, x1, y0, y1 = max(0, int(x.min()) - 1), min(sheet.w - 1, int(x.max()) + 2), max(0, int(y.min()) - 1), min(sheet.h - 1, int(y.max()) + 2)
        d = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        if abs(d) < 1e-9 or x1 <= x0 or y1 <= y0:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        b = ((gx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (gy - y[0])) / d
        c = ((x[1] - x[0]) * (gy - y[0]) - (gx - x[0]) * (y[1] - y[0])) / d
        a = 1 - b - c
        edge = min(0.5, 1.2 / max(1, min(np.ptp(x), np.ptp(y))))              # reach a little past each edge
        on = (a >= -edge) & (b >= -edge) & (c >= -edge)
        inside = (a >= 0) & (b >= 0) & (c >= 0)
        on &= inside | (tri[y0:y1 + 1, x0:x1 + 1] < 0)
        w = np.stack([a, b, c], -1)[on]
        at[y0:y1 + 1, x0:x1 + 1][on] = w @ m["p"][t]
        facing[y0:y1 + 1, x0:x1 + 1][on] = w @ m["n"][t]
        tri[y0:y1 + 1, x0:x1 + 1][on] = k
    return at, facing, tri


# ---------- writing ----------
def around(p, middle, r):
    """Paint positions: along the aircraft, and around it from the top to the bottom. They never jump, so camouflage has no cuts."""
    x, y = abs(p[:, 0] - middle[0]), p[:, 1] - middle[1]
    out = np.hypot(x, y)
    return np.stack([(np.arctan2(x, y) * r + np.maximum(0, out - r)) / FLOW, p[:, 2] / FLOW + 0.5], -1)


def pack(name, groups, extra):
    """groups: label -> list of parts. The file is a 4-byte length, a JSON header, then the arrays it describes."""
    arrays, table, base = {k: [] for k in ("points", "normals", "art", "flow", "index")}, [], 0
    start = 0
    for label, parts in groups.items():
        count = 0
        for m in parts:
            p, i = m["p"], m["i"]
            a, b, c = p[i[:, 0]], p[i[:, 1]], p[i[:, 2]]
            away = (np.cross(a - b, c - b) * m["n"][i].sum(1)).sum(1) < 0        # the order the game expects
            i = np.where(away[:, None], i[:, ::-1], i)
            i = i[np.linalg.norm(np.cross(a - b, c - b), axis=1) > 1e-7]
            if not len(i):
                continue
            row = np.hstack([p * 1000, m["n"] * 127, m["t"].clip(0, 1) * 65535, m["f"] * 4096])
            used, inv = np.unique(row[i.ravel()].round().astype(int), axis=0, return_inverse=True)
            for key, cols, kind in (("points", slice(0, 3), "<i2"), ("normals", slice(3, 6), "i1"), ("art", slice(6, 8), "<u2"), ("flow", slice(8, 10), "<i2")):
                v = used[:, cols]
                info = np.iinfo(np.dtype(kind))
                assert v.min() >= info.min and v.max() <= info.max, (name, label, key, v.min(), v.max())
                arrays[key].append(v.astype(kind))
            arrays["index"].append((inv.ravel() + base).astype("<u4"))
            base += len(used)
            count += i.size
        table.append([label, start, count])
        start += count
    body, head = b"", {}
    kinds = {"points": "i2", "normals": "i1", "art": "u2", "flow": "i2", "index": "u2" if base < 65536 else "u4"}
    for key, list_ in arrays.items():
        v = np.concatenate(list_).astype("<" + kinds[key] if kinds[key] != "i1" else "i1")
        body += b"\0" * (-len(body) % 4)
        head[key] = [len(body), v.size, kinds[key]]
        body += v.tobytes()
    text = json.dumps({"arrays": head, "groups": table, **extra}, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    (OUT / f"{name}.bin").write_bytes(struct.pack("<I", len(text)) + text + body)
    return start // 3


def place(parts, size, middle, turned):
    """Into the game's space: x to the right, y up, nose along +z, wheels on the floor."""
    mirror = np.array([1, 1, -1]) if turned else np.array([-1, 1, 1])
    for m in parts:
        m["p"] = (m["p"] - middle) * mirror * size + (0, FLOOR, 0)
        m["n"] = m["n"] * mirror


# ---------- the three aircraft ----------
def fighter(folder):
    parts, image = read_glb(folder / CRAFT["fighter"])
    place(parts, 0.85, (0, -0.02, 0.2), False)
    bay, body, glass = parts
    s = Sheet(1536, 1024)
    s.art[:, :1024] = np.array(image(1))
    s.art[:512, 1024:] = np.array(image(0))
    paint = np.s_[0:1024, 0:1024]
    base, gray = np.array([45, 48, 42.0]), 63
    art = s.art[paint]
    # Take off the unit's badge, tail code and numbers, and two pale marks beside the cockpit
    art[424:448, 226:237] = art[424:448, 300:312] = base
    for x0, y0, x1, y1 in ((120, 91, 166, 126), (700, 695, 868, 845), (706, 858, 848, 985)):
        spot = art[y0:y1, x0:x1]
        spot[spot.mean(-1) > (50 if x0 > 600 else 0)] = base * (0.72 if x0 > 600 else 1)
    s.paint(paint, base, 12)
    light = art.mean(-1)
    gray_ = (np.ptp(art, -1) < 9) & (light > 28) & (light < 78)             # also where the two paints blend into each other
    gray_[800:1015, 770:] = gray_[270:460, 90:215] = gray_[125:225, 530:830] = False
    vents = np.zeros((1024, 1024), bool)
    vents[552:675, 240:296] = vents[700:785, 250:285] = True
    vents &= light > 30
    s.kind[paint][gray_ | vents] = KIND["paint"]
    s.shade[paint][gray_ | vents] = 1
    edge = ((abs(light - gray) < 9) & (np.ptp(art, -1) < 6)) | vents                  # the gray coating on edges, seams and the nose
    fin = np.zeros((1024, 1024), bool)
    fin[690:1015, 660:915] = True
    s.kind[paint][edge | (fin & (light < 90))] = KIND["paint"]
    s.shade[paint][edge] = 1
    s.shade[paint][fin & ~edge] = 1
    s.color[paint][edge] = SECOND
    at, facing, _ = spread(s, {**body, "t": body["t"] * (1024 / 1536, 1)})
    at, facing = at[paint], facing[paint]
    with np.errstate(invalid="ignore"):
        belly = (facing[..., 1] < -0.3) & (at[..., 1] < 0.45)
        tips = (at[..., 1] > 1.98) | ((abs(at[..., 0]) > 4.35) & (at[..., 1] > 0))
    s.shade[paint][belly & edge] = 0.8
    s.color[paint][belly] = SECOND
    s.color[paint][tips] = ACCENT
    hot = np.zeros((1024, 1024), bool)
    hot[290:410, 755:1024] = True
    s.kind[paint][hot & (np.ptp(art, -1) > 12)] = KIND["metal"]
    s.kind[:512, 1024:] = KIND["bare"]
    number = pieces(body)
    low = np.array([body["p"][body["i"][number == k]][..., 1].min() for k in number])
    big = np.bincount(number)[number]
    wide = np.array([abs(body["p"][body["i"][number == k]][..., 0]).min() for k in number])
    down = (big < 1000) & ((low < FLOOR + 1.07 * 0.85) | ((big == 20) & (wide > 1.7) & (low < 0)))
    corner = body["p"][body["i"]]
    middle = corner.mean(1)
    down |= (middle[:, 2] > 2.5) & (middle[:, 2] < 4.72) & (abs(middle[:, 0]) > 0.29) & (corner[..., 1].min(1) < -0.53)    # nose wheel doors
    n = pieces(bay)
    # The open bay goes with the wheels, because in flight both are closed
    fixed = np.isin(np.bincount(n)[n], (184, 140, 40)) & np.array([np.ptp(bay["p"][bay["i"][n == k]][..., 2]) > 2.2 for k in n])
    body["t"] = body["t"] * (1024 / 1536, 1)
    bay["t"] = bay["t"] * (512 / 1536, 0.5) + (1024 / 1536, 0)
    for m in parts:
        m["f"] = around(m["p"], (0, 0.1), 1.1)
    groups = {"body": [cut(body, ~down)], "gear": [cut(body, down), cut(bay, fixed)], "stores": [cut(bay, ~fixed)], "glass": [glass]}
    return s, groups, {}


def helicopter(folder):
    parts, image = read_glb(folder / CRAFT["helicopter"])
    size = 0.8
    place(parts, size, (0, -0.04, 0.4), False)
    fan, cabin, body, rotor = parts
    s = Sheet(1024, 1024)
    s.art[:] = np.array(image(0))
    base = np.array([38, 36, 32.0])
    for x0, y0, x1, y1 in ((408, 78, 648, 114), (408, 144, 648, 182), (874, 172, 936, 196)):       # the lettering and the number
        s.art[y0:y1, x0:x1] = base
    s.paint(np.s_[:], base, 7)
    number = pieces(body)
    count = np.bincount(number)[number]
    at, facing, tri = spread(s, cut(body, count > 1000))
    hull = tri >= 0
    dark = np.array(Image.fromarray(((s.art.max(-1) < 9) * 255).astype("u1")).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(7))) > 0
    s.kind[hull & dark] = KIND["glass"]
    gray = (np.ptp(s.art, -1) < 7) & (abs(s.art.mean(-1) - 24) < 7) & hull                         # walkways and covers
    s.kind[gray] = KIND["paint"]
    s.shade[gray] = 0.8
    s.color[gray] = SECOND
    with np.errstate(invalid="ignore"):
        s.color[hull & (at[..., 1] < -0.95)] = SECOND
        s.color[hull & (at[..., 2] < -6.0) & (at[..., 1] > 0.3)] = SECOND
        tail, _, on = spread(s, cut(body, np.isin(count, (128,))))
        s.color[(on >= 0) & (abs(tail[..., 0]) > 1.92 * size)] = ACCENT
        blade, _, on = spread(s, rotor)
        far = np.hypot(blade[..., 0], blade[..., 2] - (2.29 - 0.4) * size)
        s.kind[(on >= 0) & (far > 7.36 * size)], s.color[(on >= 0) & (far > 7.36 * size)] = KIND["paint"], ACCENT
        s.shade[(on >= 0) & (far > 7.36 * size)] = 1
    s.kind[(s.kind == KIND["bare"]) & (s.art.max(-1) > 90) & (np.ptp(s.art, -1) < 12)] = KIND["metal"]
    hub, tail_hub = rotor["p"][np.abs(rotor["p"][:, 0]) < 0.6].mean(0), (fan["p"].max(0) + fan["p"].min(0)) / 2
    hub[[0, 2]] = 0, (2.3 - 0.4) * size
    rod = pieces(rotor)
    turns = np.array([rotor["p"][rotor["i"][rod == k]][..., 1].max() for k in rod]) > hub[1] - 0.4
    for m, c in ((rotor, hub), (fan, tail_hub)):
        m["p"] = m["p"] - c
    for m in parts:
        m["f"] = around(m["p"], (0, 0.05), 0.85)
    still = cut({**rotor, "p": rotor["p"] + hub}, ~turns)
    return s, {"body": [body, cabin, still], "rotor": [cut(rotor, turns)], "fan": [fan]}, {"rotor": hub.round(3).tolist(), "fan": tail_hub.round(3).tolist()}


def airlifter(folder):
    parts, image = read_glb(folder / CRAFT["airlifter"])
    place(parts, 1.66, (0.045, 0, 21.15), True)
    s = Sheet(2048, 1056)
    small = lambda i: np.array(image(i).resize((1024, 1024), Image.LANCZOS)).astype(float)
    hull, white, gray, gold = small(0), np.array([255.0] * 3), np.array([128.0] * 3), np.array([255, 200, 0.0])
    # Take off the first owner's name, numbers and badges
    fill = lambda x0, y0, x1, y1, c: hull.__setitem__(np.s_[y0:y1, x0:x1], c)
    for box in ((120, 130, 252, 161), (206, 460, 376, 492)):
        fill(*box, white)
    for box in ((90, 162, 112, 181), (156, 440, 183, 463), (176, 412, 208, 442), (880, 826, 941, 846), (682, 842, 740, 862), (488, 420, 514, 448)):
        fill(*box, gray)
    for box in ((898, 795, 932, 818), (702, 869, 735, 890)):
        fill(*box, gold)
    fill(638, 155, 679, 176, white), fill(638, 176, 679, 199, gray), fill(744, 443, 775, 457, white), fill(744, 426, 775, 443, gray)
    s.art[:1024, :1024] = hull
    s.art[:1024, 1024:] = gray
    light, colored = hull.mean(-1), np.ptp(hull, -1) > 60
    seam = np.where(light < 110, np.clip(light / 128, 0.35, 1), 1)
    s.kind[:1024] = KIND["paint"]
    s.shade[:1024, :1024] = np.where(colored, 1, seam)
    s.color[:1024, :1024] = np.where(light > 190, FIRST, SECOND)
    s.color[:1024, :1024][colored] = FIRST
    fin = np.s_[700:1000, 540:1000]
    s.color[fin] = np.where(np.ptp(hull[700:1000, 540:1000], -1) > 60, FIRST, SECOND)
    s.color[765:825, 880:945] = s.color[862:916, 684:742] = ACCENT       # the band at the top of the tail
    wing = parts[31]
    wing["t"] = wing["t"] * (0.5, 1024 / 1056) + (0.5, 0)
    for j in (1, 32):
        parts[j]["t"] = parts[j]["t"] * (0.5, 1024 / 1056)
    at, _, _ = spread(s, wing)
    with np.errstate(invalid="ignore"):
        s.color[(abs(at[..., 0]) > 8.25)] = ACCENT
        s.color[(at[..., 2] < -0.52) & (abs(at[..., 0]) < 8.0)] = SECOND           # flaps
    y = 1024
    own = {0: s.swatch(y, 0, "paint", SECOND), 2: s.swatch(y, (10, 12, 15), "glass"), 3: s.swatch(y, (176, 182, 188), "metal"), 4: s.swatch(y, (18, 20, 22)), 5: s.swatch(y, 0, "paint", SECOND),
           6: s.swatch(y, (92, 84, 80), "metal"), 7: s.swatch(y, (26, 28, 31)), 8: s.swatch(y, 0, "paint", FIRST), 10: s.swatch(y, (17, 18, 20))}
    tip = s.swatch(y, 0, "paint", ACCENT)
    for m in parts:
        m["f"] = around(m["p"], (0, 0.0), 1.05)
        if m["mat"] in own:
            m["t"] = np.tile(own[m["mat"]], (len(m["p"]), 1))
    groups, extra = {"body": []}, {}
    down = {0, 5, *range(35, 44)}          # the covers beside the main wheels stay, or there would be a gap
    groups["gear"] = [parts[j] for j in sorted(down)]
    props = [(11, 10), (17, 16), (23, 22), (29, 28)]
    for n, (blades, cone) in enumerate(props):
        hub = (parts[cone]["p"].max(0) + parts[cone]["p"].min(0)) / 2
        hub[2] = parts[blades]["p"][:, 2].mean()
        for j in (blades, cone):
            m = parts[j]
            m["p"] = m["p"] - hub
        b = parts[blades]
        far = np.hypot(b["p"][:, 0], b["p"][:, 1])
        b["t"][far > 0.88 * far.max()] = tip                # the swatches are flat, so a few mixed triangles would show other colors
        mixed = np.ptp((far > 0.88 * far.max())[b["i"]].astype(int), axis=1) > 0
        whole = {**b, "t": np.tile(own[7], (len(b["p"]), 1))}
        groups[f"prop{n}"] = [cut(b, ~mixed), cut(whole, mixed), {**parts[cone], "t": np.tile(tip, (len(parts[cone]["p"]), 1))}]
        extra[f"prop{n}"] = hub.round(3).tolist()
    used = down | {j for pair in props for j in pair}
    for j, m in enumerate(parts):
        if j not in used:
            if m["mat"] == 5:
                m["f"] = around(m["p"], ((m["p"][:, 0].max() + m["p"][:, 0].min()) / 2, m["p"][:, 1].mean()), 0.4)
            groups["body"].append(m)
    return s, groups, extra


def make(job):
    name, folder = job
    s, groups, extra = globals()[name](pathlib.Path(folder))
    s.save(name)
    tris = pack(name, groups, extra)
    size = sum(f.stat().st_size for f in OUT.glob(name + "[.-]*"))
    return f"{name}: {tris} triangles, {size / 1000:.0f} KB, {extra}"


if __name__ == "__main__":
    with ProcessPoolExecutor(3) as pool:
        print(*pool.map(make, [(n, sys.argv[1]) for n in CRAFT]), sep="\n")
