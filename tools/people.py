"""Turn two Microsoft Rocketbox characters into the small files the game loads.

    python tools/people.py path/to/rocketbox

The folder holds the original .fbx and .tga files of Military_Female_02 and Military_Male_04,
and the clips [fm]_idle_breathe_01.max.fbx and [fm]_idle_look_around_01.max.fbx.
Needs numpy and Pillow. The game itself does not need this script or the originals.

For each person it writes to web/models:
  name.bin           shape, skeleton, patches and idle movement (layout: see pack below)
  name-cloth.webp    light and dark of the folds, without the camouflage
  name-parts.png     which part of the uniform each spot belongs to (see PARTS)
  name-bumps.webp    bump map of the uniform
  name-face.webp     face colors, and name-skin.png, where the skin is
  name-face-bumps.webp
"""
import json
import pathlib
import struct
import sys
import zlib
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageDraw

OUT = pathlib.Path(__file__).resolve().parent.parent / "web" / "models"
PEOPLE = {"female": ("Military_Female_02", "sf004", "f"), "male": ("Military_Male_04", "sm005", "m")}
TICKS = 46186158000         # FBX time units in a second
PARTS = {"suit": 40, "trim": 80, "vest": 120, "gloves": 160, "boots": 200, "gear": 240}


# ---------- reading FBX ----------
class Node:
    def __init__(self, name):
        self.name, self.p, self.c = name, [], []

    def get(self, name):
        return next((x for x in self.c if x.name == name), None)

    def all(self, name):
        return [x for x in self.c if x.name == name]


def read_fbx(path):
    b = path.read_bytes()
    head, size = ("<QQQB", 25) if struct.unpack_from("<I", b, 23)[0] >= 7500 else ("<IIIB", 13)
    one = {"Y": "<h", "C": "<?", "I": "<i", "F": "<f", "D": "<d", "L": "<q"}
    many = {"f": "<f4", "d": "<f8", "l": "<i8", "i": "<i4", "b": "u1"}

    def node(o):
        end, count, _, n = struct.unpack_from(head, b, o)
        o += size
        if not end:
            return None, o
        x = Node(b[o:o + n].decode())
        o += n
        for _ in range(count):
            t = chr(b[o])
            o += 1
            if t in one:
                x.p.append(struct.unpack_from(one[t], b, o)[0])
                o += struct.calcsize(one[t])
            elif t in many:
                length, packed, n = struct.unpack_from("<III", b, o)
                d = b[o + 12:o + 12 + n]
                o += 12 + n
                x.p.append(np.frombuffer(zlib.decompress(d) if packed else d, many[t], length))
            else:
                n = struct.unpack_from("<I", b, o)[0]
                d = b[o + 4:o + 4 + n]
                o += 4 + n
                x.p.append(d.decode("utf8", "replace") if t == "S" else d)
        while o < end:
            c, o = node(o)
            if c is None:
                break
            x.c.append(c)
        return x, end

    root, o = Node("root"), 27
    while o < len(b):
        c, o = node(o)
        if c is None:
            break
        root.c.append(c)
    return root


def turn(degrees):
    x, y, z = np.radians(np.asarray(degrees, float))
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return (np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
            @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]))


class Rig:
    """The skeleton in a file, and its movement if it has any. world() gives where a bone is at a time."""

    def __init__(self, path):
        root = read_fbx(path)
        self.objects = root.get("Objects")
        models = {m.p[0]: m for m in self.objects.all("Model")}
        self.names = {i: m.p[1].split("\0")[0] for i, m in models.items()}
        self.links = [c.p for c in root.get("Connections").c]
        self.parent = {self.names[c[1]]: self.names[c[2]] for c in self.links if c[0] == "OO" and c[1] in models and c[2] in models}
        self.props = {self.names[i]: {c.p[0]: c.p[4:] for c in m.get("Properties70").c} for i, m in models.items()}
        nodes = {n.p[0] for n in self.objects.all("AnimationCurveNode")}
        owner = {c[1]: (self.names[c[2]], c[3]) for c in self.links if c[0] == "OP" and c[1] in nodes and c[2] in models}
        curves = {n.p[0]: (n.get("KeyTime").p[0] / TICKS, n.get("KeyValueFloat").p[0]) for n in self.objects.all("AnimationCurve")}
        self.curves = {owner[c[2]] + (c[3][-1],): curves[c[1]] for c in self.links if c[0] == "OP" and c[1] in curves and c[2] in owner}
        self.end = max((c[0][-1] for c in self.curves.values()), default=0)

    def world(self, name, t=None):
        def value(key):
            v = list(self.props[name].get(key, (0, 0, 0)))
            for i, axis in enumerate("XYZ" if t is not None else ""):
                c = self.curves.get((name, key, axis))
                if c:
                    v[i] = c[1][np.argmin(abs(c[0] - t))]      # the clips have a key on every frame
            return v
        m = np.eye(4)
        m[:3, :3] = turn(self.props[name].get("PreRotation", (0, 0, 0))) @ turn(value("Lcl Rotation"))
        m[:3, 3] = value("Lcl Translation")
        return self.world(self.parent[name], t) @ m if name in self.parent else m


def is_body(name):
    n = name.replace("Bip01", "").strip()
    return "Nub" not in n and (n in ("Pelvis", "Spine", "Spine1", "Spine2", "Neck", "Head") or n[:2] in ("L ", "R "))


def read_mesh(rig):
    g, mats = rig.objects.get("Geometry"), {m.p[0]: m.p[1].split("\0")[0] for m in rig.objects.all("Material")}
    w = rig.world(next(n for n in rig.names.values() if "hipoly" in n))[:3]
    corner = g.get("PolygonVertexIndex").p[0]
    corner = np.where(corner < 0, -corner - 1, corner)
    uv = g.get("LayerElementUV")
    bones = [n for n in rig.names.values() if is_body(n)]
    points = g.get("Vertices").p[0].reshape(-1, 3) @ w[:, :3].T + w[:, 3]
    pull = np.zeros((len(points), len(bones)))
    skins = {c.p[0]: c for c in rig.objects.all("Deformer") if c.p[2] == "Cluster"}
    for c in rig.links:
        if c[2] in skins and c[1] in rig.names and skins[c[2]].get("Indexes"):
            n = rig.names[c[1]]
            while n not in bones:
                n = rig.parent[n]                   # the face does not move, so its bones join the head
            pull[skins[c[2]].get("Indexes").p[0], bones.index(n)] += skins[c[2]].get("Weights").p[0]
    return {"points": points, "corner": corner.reshape(-1, 3), "bones": bones, "pull": pull,
            "normals": (g.get("LayerElementNormal").get("Normals").p[0].reshape(-1, 3) @ w[:, :3].T).reshape(-1, 3, 3),
            "uv": uv.get("UV").p[0].reshape(-1, 2)[uv.get("UVIndex").p[0]].reshape(-1, 3, 2),
            "mat": g.get("LayerElementMaterial").get("Materials").p[0],
            "mats": [mats[c[1]].split("_")[1] for c in rig.links if c[0] == "OO" and c[1] in mats]}


# ---------- patches ----------
def hit(tri, start, way):
    """The first place a line meets the uniform: which triangle, and where in it."""
    a, e1, e2 = tri[:, 0], tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    p = np.cross(way, e2)
    det = (e1 * p).sum(1)
    with np.errstate(all="ignore"):
        s = start - a
        u = (s * p).sum(1) / det
        q = np.cross(s, e1)
        v, t = (way * q).sum(1) / det, (e2 * q).sum(1) / det
    ok = (abs(det) > 1e-9) & (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 0)
    if not ok.any():
        return None
    i = np.where(ok)[0][np.argmin(t[ok])]
    return i, np.array([1 - u[i] - v[i], u[i], v[i]]), t[i]


def patch(mesh, center, out, up, w, h, lift=0.35, n=10):
    """A piece of cloth laid on the uniform. It follows the surface and moves with it."""
    keep = np.where(mesh["mat"] == mesh["mats"].index("body"))[0]
    tri = mesh["points"][mesh["corner"][keep]]
    out = out / np.linalg.norm(out)
    up = up - out * (up @ out)
    up /= np.linalg.norm(up)
    side = np.cross(up, out)
    deep, pull = np.zeros((n + 1, n + 1)), np.zeros((n + 1, n + 1, mesh["pull"].shape[1]))
    for r in range(n + 1):
        for c in range(n + 1):
            at = hit(tri, center + side * (c / n - 0.5) * w + up * (0.5 - r / n) * h + out * 12, -out)
            deep[r, c] = 12 - at[2] if at else np.nan
            if at:
                pull[r, c] = at[1] @ mesh["pull"][mesh["corner"][keep[at[0]]]]
    pull[np.isnan(deep)] = pull[~np.isnan(deep)].mean(0)
    deep = np.where(np.isnan(deep), np.nanmin(deep), deep)
    # Stiff cloth bridges small dips: take the highest nearby point, then smooth
    pad = np.pad(deep, 1, "edge")
    deep = np.max([pad[1 + i:n + 2 + i, 1 + j:n + 2 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)], 0)
    for _ in range(3):
        pad = np.pad(deep, 1, "edge")
        deep = np.maximum(deep, np.mean([pad[1 + i:n + 2 + i, 1 + j:n + 2 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)], 0))
    k = np.arange(n + 1) / n
    grid = center + side * ((k - 0.5) * w)[None, :, None] + up * ((0.5 - k) * h)[:, None, None] + out * (deep + lift)[..., None]
    normal = np.cross(np.gradient(grid, axis=1), -np.gradient(grid, axis=0))
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    uv = np.stack(np.broadcast_arrays(k[None, :], 1 - k[:, None]), 2)
    q = np.arange(n * n)
    a = q + q // n
    tris = np.concatenate([np.stack([a, a + n + 1, a + 1], 1), np.stack([a + 1, a + n + 1, a + n + 2], 1)])
    return grid.reshape(-1, 3), normal.reshape(-1, 3), uv.reshape(-1, 2), pull.reshape(-1, pull.shape[2]), tris


def on_uniform(mesh, x, y):
    """Where a spot of the texture (0 to 1400, from the top left) is on the person, and which way it faces."""
    want = np.array([x / 1400, 1 - y / 1400])
    for t in np.where(mesh["mat"] == mesh["mats"].index("body"))[0]:
        a, b, c = mesh["uv"][t]
        m = np.array([b - a, c - a]).T
        if abs(np.linalg.det(m)) > 1e-9:
            u, v = np.linalg.solve(m, want - a)
            if u >= 0 and v >= 0 and u + v <= 1:
                k = np.array([1 - u - v, u, v])
                return k @ mesh["points"][mesh["corner"][t]], k @ mesh["normals"][t]
    raise SystemExit("Nothing at %s, %s" % (x, y))


# ---------- writing ----------
def pack(name, src):
    """Header length (4 bytes), a JSON header, then the arrays it lists. Meters, y up, x mirrored for the game's left-handed space."""
    file, _, sex = PEOPLE[name]
    rig = Rig(src / (file + ".fbx"))
    mesh = read_mesh(rig)
    bones = mesh["bones"]
    groups, P, N, U, W, I = [], [], [], [], [], []

    def add(label, points, normals, uv, pull, tris):
        groups.append([label, 3 * sum(map(len, I)), 3 * len(tris)])
        I.append(tris + sum(map(len, P)))
        for box, part in ((P, points), (N, normals), (U, uv), (W, pull)):
            box.append(part)

    for part in ("body", "head"):
        t = mesh["mat"] == mesh["mats"].index(part)
        ix, nor, uv = mesh["corner"][t].ravel(), mesh["normals"][t].reshape(-1, 3), mesh["uv"][t].reshape(-1, 2)
        key = np.concatenate([ix[:, None], (nor * 50).round(), (uv * 8192).round()], 1).astype(int)
        _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
        add(part, mesh["points"][ix[first]], nor[first], uv[first], mesh["pull"][ix[first]], back.reshape(-1, 3))
    for label, x in (("arm-right", 238), ("arm-left", 1164)):
        side = label[4].upper()
        at, out = on_uniform(mesh, x, 812)
        arm = rig.world("Bip01 %s UpperArm" % side)[:3, 3] - rig.world("Bip01 %s Forearm" % side)[:3, 3]
        add(label, *patch(mesh, at, out, arm, 8.6, 9.3))
    chest = rig.world("Bip01 Spine2")[1, 3]
    for label, x, y, w, h in (("name", -8.6, 3.2, 10.5, 3.5), ("mission", 8.6, 1.6, 8.6, 8.6)):
        add(label, *patch(mesh, np.array([x, chest + y, 14]), np.array([0, 0.05, 1.0]), np.array([0, 1.0, 0]), w, h))

    points, normals, uv, pull, tris = map(np.concatenate, (P, N, U, W, I))
    top = np.argsort(-pull, 1)[:, :4]
    w = np.take_along_axis(pull, top, 1)
    w = (w / w.sum(1, keepdims=True) * 255).round()
    w[:, 0] += 255 - w.sum(1)

    flip = np.diag([-1.0, 1, 1, 1])

    def place(r, n, t=None):
        m = r.world(n, t)
        m[:3, 3] /= 100
        return flip @ m @ flip

    def own(r, n, t=None):
        up = rig.parent[n]
        return np.linalg.inv(place(r, up, t)) @ place(r, n, t) if up in bones else place(r, n, t)

    # Breathe twice, then look around once. Every clip starts and ends in the same pose.
    frames = []
    for clip in ("breathe", "breathe", "look_around"):
        r = Rig(src / ("%s_idle_%s_01.max.fbx" % (sex, clip)))
        frames += [[own(r, n, t) for n in bones] for t in np.arange(0, r.end - 0.01, 1 / 15)]
    frames = np.array(frames)
    spin = quats(frames[..., :3, :3])
    for f in range(1, len(spin)):
        spin[f] *= np.where((spin[f] * spin[f - 1]).sum(1, keepdims=True) < 0, -1, 1)

    arrays = {"points": (points / 100 * [-1, 1, 1] * 16000).round().astype("<i2"), "normals": (normals * [-1, 1, 1] * 127).round().astype("i1"),
              "uv": (uv.clip(0, 1) * 65535).round().astype("<u2"), "bones": top.astype("u1"), "weights": w.astype("u1"),
              "index": tris.astype("<u2"), "spin": (spin * 32767).round().astype("<i2"), "hips": frames[:, 0, :3, 3].astype("<f4")}
    head, blob = {"groups": groups, "fps": 15, "frames": len(frames), "arrays": {}, "bones": [
        [n.replace("Bip01 ", ""), bones.index(rig.parent[n]) if rig.parent[n] in bones else -1, own(rig, n).T.ravel().round(6).tolist()] for n in bones]}, b""
    for k, a in arrays.items():
        blob += b"\0" * (-len(blob) % 4)
        head["arrays"][k] = [len(blob), a.size, a.dtype.str[1:]]
        blob += a.tobytes()
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    (OUT / (name + ".bin")).write_bytes(struct.pack("<I", len(text)) + text + blob)
    print(name, len(points), "points", len(tris), "triangles", len(bones), "bones", len(frames), "frames")
    return mesh


def quats(m):
    """Rotation matrices to quaternions (x, y, z, w)."""
    out = np.empty(m.shape[:-2] + (4,))
    for i in np.ndindex(m.shape[:-2]):
        r = m[i]
        k = np.array([[r[0, 0] - r[1, 1] - r[2, 2], 0, 0, 0], [r[1, 0] + r[0, 1], r[1, 1] - r[0, 0] - r[2, 2], 0, 0],
                      [r[2, 0] + r[0, 2], r[2, 1] + r[1, 2], r[2, 2] - r[0, 0] - r[1, 1], 0],
                      [r[2, 1] - r[1, 2], r[0, 2] - r[2, 0], r[1, 0] - r[0, 1], r[0, 0] + r[1, 1] + r[2, 2]]])
        out[i] = np.linalg.eigh(k)[1][:, -1]
    return out


# ---------- pictures ----------
def picture(path):
    return np.asarray(Image.open(path).convert("RGB"), float) / 255


def waves(shape):
    return np.fft.fftfreq(shape[0])[:, None], np.fft.rfftfreq(shape[1])[None]


def blur(a, size):
    fy, fx = waves(a.shape)
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * size) ** 2 * (fx * fx + fy * fy)), a.shape)


def heights(bumps):
    """Turn a bump map back into the heights it was made from."""
    n = bumps * 2 - 1
    z = n[..., 2].clip(0.2, 1)
    fy, fx = (2j * np.pi * f for f in waves(z.shape))
    d = fx * fx + fy * fy
    d[0, 0] = 1
    f = (fx * np.fft.rfft2(-n[..., 0] / z) + fy * np.fft.rfft2(n[..., 1] / z)) / d
    f[0, 0] = 0
    return np.fft.irfft2(f, z.shape)


def parts_of(mesh):
    """Color each texture area by the part of the uniform it belongs to. Boxes are in 1400ths, from the top left."""
    size = 1024
    im = Image.new("L", (size, size), PARTS["vest"])
    d = ImageDraw.Draw(im)
    boxes = {"suit": [(0, 40, 400, 610), (1012, 40, 1400, 610), (480, 0, 920, 157), (0, 670, 405, 1207), (995, 670, 1400, 1207), (478, 1008, 922, 1163)],
             "trim": [(500, 1158, 890, 1268), (590, 1250, 825, 1400)],
             "gloves": [(10, 1206, 318, 1400), (1082, 1206, 1390, 1400)],
             "boots": [(84, 612, 308, 672), (1092, 612, 1316, 672), (296, 1204, 498, 1400), (498, 1270, 570, 1400), (892, 1204, 1112, 1400), (850, 1270, 892, 1400), (340, 1026, 420, 1202), (980, 1026, 1060, 1202)],
             "gear": [(0, 0, 54, 145), (1346, 0, 1400, 145), (0, 612, 84, 725), (982, 45, 1015, 522), (320, 670, 445, 822), (955, 670, 1090, 822)]}
    order = [(b, k) for k, v in boxes.items() for b in v]
    for t in np.where(mesh["mat"] == mesh["mats"].index("body"))[0]:
        uv = mesh["uv"][t]
        x, y = uv[:, 0].mean() * 1400, (1 - uv[:, 1].mean()) * 1400
        part = next((k for (a, b, c, e), k in reversed(order) if a <= x <= c and b <= y <= e), "vest")
        d.polygon([(u * size, (1 - v) * size) for u, v in uv], fill=PARTS[part], outline=PARTS[part], width=3)
    return im


def pictures(name, mesh, src):
    code = PEOPLE[name][1]
    bumps = picture(src / (code + "_body_normal.tga"))
    h = heights(bumps)
    folds = sum((h - blur(h, s)) / s for s in (3, 8, 24))
    folds /= folds.std()
    parts = parts_of(mesh)
    part = np.asarray(parts.resize((2048, 2048), Image.NEAREST))
    light = picture(src / (code + "_body_color_acu.tga")) @ [0.3, 0.59, 0.11]
    shade = 0.66 + 0.085 * folds.clip(-3.5, 1.1)
    # Only the camouflage has to go. The vest, boots and gear keep their own painted detail.
    for p, mix in (("vest", 0.35), ("boots", 0.8), ("gear", 0.9), ("gloves", 0.35)):
        k = part == PARTS[p]
        shade[k] = shade[k] * (1 - mix) + (light[k] / light[k].mean() * 0.62 + 0.05 * folds[k].clip(-4, 3)) * mix
    x0, y0, x1, y1 = (int(v * 2048 / 1400) for v in (640, 478, 762, 534))
    shade[y0:y1, x0:x1] = 0.62                      # the name on the back of the vest
    bumps[y0:y1, x0:x1] = [0.5, 0.5, 1]
    save(shade, name + "-cloth.webp", 1024, 84)
    parts.save(OUT / (name + "-parts.png"), optimize=True)
    save(bumps, name + "-bumps.webp", 1024, 88)

    face = picture(src / (code + "_head_color.tga"))
    r, g, b = face[..., 0], face[..., 1], face[..., 2]
    lum = face @ [0.3, 0.59, 0.11]
    skin = ((lum - 0.2) / 0.16).clip(0, 1) * ((r - b - 0.08) / 0.08).clip(0, 1) * (1 - 0.35 * ((r - g - 0.27) / 0.08).clip(0, 1))
    if name == "male":                              # his hair is only stubble, so it takes the skin tone too
        skin = ((lum - 0.12) / 0.1).clip(0, 1) * (1 - 0.35 * ((r - g - 0.27) / 0.08).clip(0, 1))
    skin[int(2048 * 0.6):, :int(2048 * 0.36)] = 0       # eyes and teeth
    skin = blur(skin, 3)
    save(face, name + "-face.webp", 1024, 88)
    save(skin, name + "-skin.png", 512, 0)
    save(picture(src / (code + "_head_normal.tga")), name + "-face-bumps.webp", 1024, 84)


def save(a, file, size, quality):
    im = Image.fromarray((a.clip(0, 1) * 255).round().astype("u1")).resize((size, size), Image.LANCZOS)
    im.save(OUT / file, **({"quality": quality, "method": 6} if quality else {"optimize": True}))


def convert(name, src):
    pictures(name, pack(name, src), src)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    OUT.mkdir(exist_ok=True)
    source = pathlib.Path(sys.argv[1])
    with ProcessPoolExecutor(2) as pool:
        list(pool.map(convert, PEOPLE, [source] * 2))
