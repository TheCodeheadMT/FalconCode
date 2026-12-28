// 3D parts for the Lesson 17 to 21 upgrades. Like the others, they stand near the craft, so they fit every model.
import { B, V, TAU, around, glow, node, rodOf } from './shapes.js';
import { halo } from './world-space.js';
const HALF = Math.PI / 2;
const gem = (s, size, type = 1) => B.MeshBuilder.CreatePolyhedron('gem', { type, size }, s.scene);
const plane = (s, width, height) => B.MeshBuilder.CreatePlane('p', { width, height, sideOrientation: B.Mesh.DOUBLESIDE }, s.scene);
const lines = (s, parent, list, hex, alpha) => { const l = B.MeshBuilder.CreateLineSystem('l', { lines: list }, s.scene); l.color = B.Color3.FromHexString(hex); l.alpha = alpha; l.parent = parent; return l; };

export const AIR = {
  'air-carousel'(s, root, m) {
    const base = node(s, root, [11.6, 0, -4.6]), turn = node(s, base); s.put(s.cyl(0.3, 3.2, 3.5, 8), base, m.dark, [0, 0.15, 0]); s.put(s.ring(3.1, 0.06), base, m.orange, [0, 0.32, 0]);
    s.put(s.cyl(3.5, 0.3), turn, m.steel, [0, 2, 0]);
    for (const [y, n] of [[0.5, 8], [1.6, 8], [2.7, 8]]) {
      s.put(s.cyl(0.07, 2.7, 2.7, 8), turn, m.gray, [0, y, 0]);
      around(n, (a, i) => { const p = [1.0 * Math.cos(a), y + 0.33, 1.0 * Math.sin(a)], k = (i + Math.round(y)) % 4;
        if (k === 0) s.put(s.box(0.42, 0.42, 0.42), turn, m.orange, p, [0, -a, 0]); else if (k === 1) s.put(s.cyl(0.5, 0.36), turn, m.white, p); else if (k === 2) { s.put(s.ring(0.42, 0.13, 28), turn, m.dark, p, [HALF, 0, -a]); } else s.put(s.box(0.3, 0.5, 0.5), turn, m.steel, p, [0, -a, 0]); });
    }
    s.put(s.cyl(0.1, 2.9, 2.9, 8), turn, m.gray, [0, 3.72, 0]); s.put(s.ring(2.8, 0.05), turn, m.led, [0, 3.8, 0]); s.fuse(turn); return (t, dt, q) => { turn.rotation.y += dt * 0.35 * q; };
  },
  'air-crane'(s, root, m) {
    for (const x of [12.2, -12.2]) s.put(s.box(0.3, 0.35, 34), root, m.gray, [x, 9.9, -2]);
    if (s.look.aircraft === 'airlifter') for (const x of [12.2, -12.2]) for (const z of [-17, -2, 13]) s.put(s.box(0.35, 9.8, 0.35), root, m.dark, [x, 4.9, z]);   // no hangar roof to hang from
    const beam = node(s, root, [0, 9.6, -10]), car = node(s, beam), hook = node(s, car); for (const z of [0.45, -0.45]) s.put(s.box(24.6, 0.55, 0.2), beam, s.mat('#b98a12', 0.2, 0.6), [0, 0, z]); for (const x of [12.2, -12.2]) s.put(s.box(0.7, 0.5, 1.7), beam, m.dark, [x, 0, 0]);
    s.put(s.box(1.3, 0.5, 1.3), car, m.dark, [0, -0.1, 0]); s.put(s.box(0.9, 0.3, 0.9), car, m.white, [0, -0.45, 0]); s.put(s.ball(0.16), car, m.led, [0.5, -0.5, 0.5]);
    for (const x of [0.12, -0.12]) s.put(s.cyl(2.6, 0.03), hook, m.steel, [x, -1.7, 0]); s.put(s.box(0.55, 0.5, 0.3), hook, m.orange, [0, -3.1, 0]); s.put(B.MeshBuilder.CreateTorus('h', { diameter: 0.42, thickness: 0.09, tessellation: 28 }, s.scene), hook, m.steel, [0, -3.55, 0], [HALF, 0, 0]);
    s.fuse(hook); return (t) => { beam.position.z = -10.5 + 4 * Math.sin(t * 0.13); car.position.x = 7 * Math.sin(t * 0.19 + 1); hook.rotation.z = 0.04 * Math.sin(t * 0.9); };
  },
  'air-recorder'(s, root, m) {
    const n = node(s, root, [-12.4, 0, -9.6], [0, 0.85, 0]); s.put(s.box(2.5, 2.9, 1.0), n, m.dark, [0, 1.45, 0]); s.put(s.box(2.6, 0.12, 1.1), n, m.orange, [0, 2.95, 0]); s.put(s.box(2.2, 0.12, 0.8), n, m.gray, [0, 0.95, 0.75], [0.25, 0, 0]);
    const reels = [0.58, -0.58].map((x) => { const r = node(s, n, [x, 2.15, 0.55]); s.put(s.cyl(0.08, 1.0, 1.0, 36), r, m.steel, [0, 0, 0], [HALF, 0, 0]); around(3, (a) => s.put(s.box(0.26, 0.26, 0.03), r, m.dark, [0.28 * Math.cos(a), 0.28 * Math.sin(a), 0.05], [0, 0, a])); s.put(s.cyl(0.12, 0.2), r, m.orange, [0, 0, 0.04], [HALF, 0, 0]); s.fuse(r); return r; });
    const bars = Array.from({ length: 11 }, (_, i) => s.put(s.box(0.11, 0.36, 0.03), n, i % 4 ? m.led : m.green, [-0.9 + i * 0.18, 1.35, 0.52]));
    return (t, dt, q) => { reels.forEach((r) => { r.rotation.z -= dt * 1.4 * q; }); bars.forEach((b, i) => { b.scaling.y = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + i * 0.9)); }); };
  },
  'air-wall'(s, root, m) {
    const n = node(s, root, [-14.9, 5.1, -7], [0, HALF - 0.12, 0]); s.casting = false;
    s.put(plane(s, 9, 4.4), n, glow(s, '#ffc72c', 0.1)); for (const [w, h, x, y] of [[9, 0.05, 0, 2.2], [9, 0.05, 0, -2.2], [0.05, 4.4, 4.5, 0], [0.05, 4.4, -4.5, 0]]) s.put(s.box(w, h, 0.05), n, m.orange, [x, y, 0]);
    const amber = glow(s, '#ffe09a', 0.75), white = glow(s, '#ffffff', 0.8), bars = Array.from({ length: 9 }, (_, i) => { const b = s.box(0.26, 1, 0.03); b.setPivotPoint(V(0, -0.5, 0)); return s.put(b, n, amber, [-3.9 + i * 0.4, -1.3, 0.05]); });
    const dial = node(s, n, [2.6, 0.5, 0.05]); for (const d of [2.2, 1.6]) s.put(s.ring(d, 0.035), n, amber, [2.6, 0.5, 0.05], [HALF, 0, 0]); s.put(s.box(0.05, 1.05, 0.03), dial, white, [0, 0.52, 0]);
    lines(s, n, [Array.from({ length: 30 }, (_, i) => V(-4.1 + i * 0.13, 1.2 + 0.3 * Math.sin(i * 0.7) + 0.2 * Math.sin(i * 1.9), 0.05))], '#ffffff', 0.9); for (let i = 0; i < 4; i++) s.put(s.box(3 - i * 0.5, 0.09, 0.02), n, i ? amber : white, [2.6 - i * 0.25, -1.0 - i * 0.28, 0.05]);
    s.casting = true; return (t, dt, q) => { bars.forEach((b, i) => { b.scaling.y = 0.5 + 0.9 * Math.abs(Math.sin(t * 0.6 + i * 1.1)); }); dial.rotation.z -= dt * 0.8 * q; };
  },
  'air-lights'(s, root, m) {
    s.casting = false; const lamps = []; for (let i = 0; i < 8; i++) for (const x of [6.6, -6.6]) { const z = -11 - i * 1.4; s.put(s.cyl(0.1, 0.4, 0.5, 12), root, m.dark, [x, 0.05, z]); lamps.push([s.put(s.ball(0.3, 12), root, m.led, [x, 0.14, z]), i]); }
    s.casting = true; return (t) => lamps.forEach(([l, i]) => { l.scaling.setAll(0.55 + 0.9 * Math.max(0, Math.sin(t * 3.2 - i * 0.8)) ** 4 + s.boost * 0.3); });
  },
  'air-patrol'(s, root, m) {
    s.casting = false; const v = node(s, root), dark = glow(s, '#141d2c'), fire = glow(s, '#ffd2a0');
    for (const [x, y, z] of [[0, 0, 0], [-1.7, -0.35, 0.5], [-1.7, 0.45, -0.5], [-3.4, 0.05, 0.9]]) { const j = node(s, v, [x, y, z]); s.put(s.faces([[1.1, 0, 0], [0.1, 0, 0.16], [-0.7, 0, 0.9], [-0.8, 0, 0.1], [-0.8, 0, -0.1], [-0.7, 0, -0.9], [0.1, 0, -0.16], [-0.1, 0.17, 0], [-0.9, 0.42, 0]], [[0, 1, 7], [1, 2, 3], [3, 4, 7], [1, 3, 7], [4, 5, 6], [4, 6, 7], [6, 0, 7], [7, 8, 3], [0, 6, 1], [1, 6, 4], [1, 4, 3]]), j, dark); s.put(s.ball(0.13, 8), j, fire, [-0.86, 0.02, 0]); }
    s.fuse(v); s.casting = true; return (t) => { const f = ((t * 0.055) % 1) * 2 - 1; v.position.set(f * 26, 7.2 + 1.4 * f * f, -32); v.rotation.set(0.35, 0, 0.05 - f * 0.1); };
  },
  'air-mast'(s, root, m) {
    const n = node(s, root, [11.6, 0, -11.6]); s.put(s.cyl(0.4, 1.6, 1.9, 6), n, m.dark, [0, 0.2, 0]); s.put(s.cyl(7.6, 0.1, 0.24), n, m.steel, [0, 4, 0]);
    around(3, (a) => { const f = (r, y) => [r * Math.cos(a), y, r * Math.sin(a)], g = (r, y) => [r * Math.cos(a + TAU / 3), y, r * Math.sin(a + TAU / 3)]; s.put(rodOf(s, f(0.6, 0.4), f(0.12, 7.4), 0.045), n, m.gray); for (let i = 0; i < 6; i++) { const r = 0.56 - i * 0.075; s.put(rodOf(s, f(r, 0.9 + i * 1.05), g(r - 0.075, 1.95 + i * 1.05), 0.022), n, m.steel); } });
    for (const [y, a] of [[4.6, 0.6], [5.8, 2.6], [6.6, 4.4]]) s.put(s.cyl(0.18, 0.75, 0.55, 28), n, m.white, [0.4 * Math.cos(a), y, 0.4 * Math.sin(a)], [HALF, HALF - a, 0]); s.put(s.ball(0.22), n, m.red, [0, 7.9, 0]); s.fuse(n);
    s.casting = false; const rings = [0, 1, 2].map(() => s.put(s.ring(2, 0.03, 48), n, glow(s, '#ffd45c', 0.7))); s.casting = true;
    return (t) => rings.forEach((r, i) => { const f = (t * 0.22 + i / 3) % 1; r.position.y = 1.4 + f * 6; r.scaling.setAll(1 - 0.55 * f); r.material.alpha = 0.7 * Math.sin(Math.PI * f); });
  },
  'air-beams'(s, root, m) {
    const list = [1, -1].map((k) => { const b = node(s, root, [k * 4.4, 0, -19.6]); s.put(s.cyl(0.35, 1.0, 1.2, 8), b, m.dark, [0, 0.18, 0]); const h = node(s, b, [0, 0.75, 0]); s.put(s.cyl(0.6, 0.95, 0.75, 28), h, m.gray, [0, 0.1, 0]); s.put(s.cyl(0.04, 0.84), h, m.led, [0, 0.42, 0]);
      s.casting = false; for (const [w, al] of [[2.6, 0.07], [1.5, 0.1]]) s.put(s.cyl(17, w, 0.6, 28), h, glow(s, '#fff0d8', al), [0, 8.9, 0]); s.casting = true; return h; });
    return (t) => list.forEach((h, i) => { const k = i ? -1 : 1; h.rotation.set(-0.72 + 0.1 * Math.sin(t * 0.31 + i), 0, k * 0.24 + 0.24 * Math.sin(t * 0.37 + i * 2)); });
  },
  'air-manager'(s, root, m) {
    const n = node(s, root, [11.4, 0, -0.4]); s.put(s.cyl(0.8, 1.0, 1.7, 8), n, m.dark, [0, 0.4, 0]); s.put(s.cyl(0.1, 1.3, 1.2, 8), n, m.gray, [0, 0.85, 0]); s.put(s.ring(1.25, 0.05, 48), n, m.orange, [0, 0.92, 0]);
    s.casting = false; const c = node(s, n, [0, 2.5, 0]), core = s.put(gem(s, 0.36, 2), c, m.jet), cage = s.put(B.MeshBuilder.CreateIcoSphere('cage', { radius: 0.85, subdivisions: 2 }, s.scene), c, s.wire('#ffe4a8', 0.5)), glowBall = halo(s, 1.05, '#ffd45c', 2.4, 0.8); glowBall.parent = c;
    const rings = [0, 1].map((i) => s.put(s.ring(2.3 + i * 0.35, 0.025, 72), c, m.orange, [0, 0, 0], [0.5 + i, 0, 0.4])); s.put(s.cyl(1.4, 1.4, 0.7, 28), n, glow(s, '#ffc72c', 0.1), [0, 1.65, 0]); s.casting = true;
    return (t, dt, q) => { core.rotation.y += dt * 0.8 * q; cage.rotation.y -= dt * 0.3 * q; cage.rotation.x += dt * 0.17 * q; rings.forEach((r, i) => r.rotate(B.Axis.Z, dt * (i ? -0.6 : 0.5) * q, B.Space.LOCAL)); c.position.y = 2.5 + 0.08 * Math.sin(t); core.scaling.setAll(1 + 0.12 * Math.sin(t * 2.3) + s.boost * 0.4); };
  },
  'air-gate'(s, root, m) {
    s.casting = false; const n = node(s, root, [0, 0, -20.4]); for (const x of [10.9, -10.9]) { s.put(s.box(0.5, 11, 0.4), n, m.dark, [x, 5.5, 0]); s.put(s.box(0.12, 10.8, 0.1), n, m.orange, [x, 5.5, 0.24]); } s.put(s.box(22, 0.5, 0.4), n, m.dark, [0, 11, 0]); s.put(s.box(21.7, 0.12, 0.1), n, m.orange, [0, 11, 0.24]);
    const len = 32.8, at = (d) => (d < 11 ? [-10.9, d] : d < 21.8 + 11 ? [d - 21.9, 11] : [10.9, 43.8 - d]), run = Array.from({ length: 18 }, () => s.put(s.ball(0.34, 10), n, m.led)); s.casting = true;
    return (t) => run.forEach((r, i) => { const [x, y] = at(((i / 18) * (len + 11) + t * 2.4) % (len + 11)); r.position.set(x, y, 0.3); r.scaling.setAll(0.7 + 0.3 * Math.sin(t * 3 + i) + s.boost * 0.5); });
  },
};

export const SPACE = {
  'space-train'(s, root, m) {
    const tilt = node(s, root, [0, -2.3, 0], [0.12, 0, 0.1]); s.put(s.ring(9.6, 0.02, 128), tilt, m.steel);
    const cars = Array.from({ length: 7 }, (_, i) => { const c = node(s, tilt); if (!i) { s.put(s.box(0.36, 0.36, 0.5), c, m.white); s.put(s.ball(0.3, 16), c, m.blue, [0, 0.04, 0.24]); } else { s.put(s.cyl(0.52, 0.36, 0.36, 8), c, i % 2 ? m.foil : m.white, [0, 0, 0], [HALF, 0, 0]); for (const z of [0.2, -0.2]) s.put(s.ring(0.38, 0.035, 24), c, m.dark, [0, 0, z], [HALF, 0, 0]); } s.put(s.box(0.05, 0.05, 0.2), c, m.steel, [0, 0, -0.34]); s.fuse(c); return c; });
    let a = 0; return (t, dt, q) => { a += dt * 0.2 * q * (1 + s.boost * 3); cars.forEach((c, i) => { const g = a - i * 0.145; c.position.set(4.8 * Math.cos(g), 0.14, 4.8 * Math.sin(g)); c.rotation.y = -g; }); };
  },
  'space-mirror'(s, root, m) {
    const n = node(s, root, [10.5, 3.8, -11], [0, 0, 0]); n.lookAt(V(0, 0, 0)); const face = node(s, n), gold = s.mat('#ffc64d', 1, 0.12); s.casting = false;
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2 && (q || r)) { const x = 1.02 * (q + r / 2), y = 0.883 * r; s.put(s.cyl(0.08, 1.12, 1.12, 6), face, gold, [x, y, 0.1 * (x * x + y * y) / 3], [HALF, 0, 0]); }
    s.put(s.cyl(0.2, 0.7, 0.8, 6), face, m.dark, [0, 0, 0], [HALF, 0, 0]); around(3, (a) => s.put(rodOf(s, [2 * Math.cos(a), 2 * Math.sin(a), 0.2], [0, 0, 2.6], 0.035), face, m.steel)); s.put(s.cyl(0.1, 0.5, 0.5, 6), face, gold, [0, 0, 2.6], [HALF, 0, 0]); s.put(s.box(1.3, 1.3, 0.7), face, m.foil, [0, 0, -0.6]);
    for (const y of [-2.3, -2.5, -2.7]) s.put(s.box(5.2, 0.03, 2.6), face, m.panel, [0, y, -0.3]); s.fuse(face); return (t) => { face.rotation.set(0.12 * Math.sin(t * 0.21), 0.2 * Math.sin(t * 0.16), 0); };
  },
  'space-recorder'(s, root, m) {
    const n = node(s, root, [-2.6, 2.7, -2.4], [0, 0.5, 0]); n.scaling.setAll(0.75); s.put(s.box(1.5, 0.8, 0.4), n, m.white); s.put(s.box(1.56, 0.1, 0.46), n, m.foil, [0, -0.4, 0]); s.put(s.box(1.56, 0.1, 0.46), n, m.foil, [0, 0.4, 0]); for (const x of [1, -1]) s.put(s.box(0.7, 0.02, 0.4), n, m.panel, [x * 1.15, 0, 0]);
    const reels = [1, -1].flatMap((f) => [0.36, -0.36].map((x) => { const r = node(s, n, [x, 0, f * 0.23]); s.put(s.cyl(0.05, 0.6, 0.6, 32), r, m.steel, [0, 0, 0], [HALF, 0, 0]); around(3, (a) => s.put(s.box(0.15, 0.15, 0.06), r, m.dark, [0.16 * Math.cos(a), 0.16 * Math.sin(a), 0], [0, 0, a])); s.put(s.cyl(0.08, 0.1), r, m.blue, [0, 0, 0], [HALF, 0, 0]); s.fuse(r); return r; }));
    return (t, dt, q) => { reels.forEach((r) => { r.rotation.z -= dt * 1.3 * q; }); n.position.y = 2.7 + 0.08 * Math.sin(t * 0.8); };
  },
  'space-buoys'(s, root, m) {
    const g = node(s, root, [0, 1.4, 0], [0.1, 0, -0.08]), spots = [], R = 7.2; around(4, (a) => { const p = [R * Math.cos(a), 0, R * Math.sin(a)], b = node(s, g, p); b.scaling.setAll(0.6); spots.push(V(...p)); s.put(gem(s, 0.24), b, m.white); s.put(s.ring(0.8, 0.03, 40), b, m.foil); s.put(s.cyl(0.7, 0.03), b, m.steel, [0, 0.5, 0]); s.put(s.ball(0.11, 10), b, m.blue, [0, 0.88, 0]); }); s.fuse(g);
    lines(s, g, [[...spots, spots[0]]], '#8fb0ff', 0.25); const pulse = [0, 1].map(() => s.put(s.ball(0.17, 12), g, m.blue)); return (t) => pulse.forEach((p, k) => { const f = (t * 0.6 + k * 2) % 4, i = Math.floor(f); B.Vector3.LerpToRef(spots[i], spots[(i + 1) % 4], f - i, p.position); });
  },
  'space-rings'(s, root) {
    const down = node(s, root); down.rotationQuaternion = B.Quaternion.FromUnitVectorsToRef(B.Axis.Y, V(-7, -19.5, -9).normalize(), new B.Quaternion()); const list = [0, 1, 2, 3].map(() => s.put(s.ring(2, 0.03, 72), down, glow(s, '#9cc0ff', 0.6)));
    return (t) => list.forEach((r, i) => { const f = (t * 0.16 + i / 4) % 1; r.position.y = 2.2 + f * 5; r.scaling.setAll(0.4 + f * 2.2); r.material.alpha = 0.75 * Math.sin(Math.PI * Math.min(1, f + 0.12)) + s.boost * 0.2; });
  },
  'space-swarm'(s, root, m) {
    const g = node(s, root, [9.5, -0.6, 11.5]); g.lookAt(V(0, 0, 0)); const units = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const u = node(s, g, [(c - 2) * 1.15, (r - 1.5) * 1.05, 0]); s.put(s.box(0.24, 0.24, 0.24), u, m.foil); for (const x of [1, -1]) s.put(s.box(0.26, 0.16, 0.015), u, m.panel, [x * 0.27, 0, 0]); s.fuse(u); units.push([u, s.put(s.ball(0.1, 8), u, m.blue, [0, 0, 0.15]), r, c]); }
    return (t) => units.forEach(([u, l, r, c]) => { u.position.z = 0.22 * Math.sin(t * 0.9 + c * 0.7 + r * 0.5); l.scaling.setAll(Math.floor(t * 3) % 20 === r * 5 + c ? 2.4 : 0.7); });
  },
  'space-prism'(s, root, m) {
    const n = node(s, root, [3.0, 2.9, -2.2], [0, 0.6, 0]), glass = new B.PBRMaterial('prism', s.scene); glass.albedoColor = B.Color3.FromHexString('#cfe0ff').toLinearSpace(); glass.metallic = 0.1; glass.roughness = 0.03; glass.alpha = 0.45; glass.backFaceCulling = false; n.scaling.setAll(0.65);
    const p = s.put(s.cyl(0.9, 1.0, 1.0, 3), n, glass, [0, 0, 0], [HALF, 0, 0]); for (const z of [0.47, -0.47]) s.put(s.ring(1.05, 0.03, 3), n, m.foil, [0, 0, z], [HALF, 0, 0]); s.put(rodOf(s, [-2.6, 0.2, 0], [-0.2, 0, 0], 0.03), n, glow(s, '#ffffff', 0.85)); s.put(s.box(0.3, 0.26, 0.26), n, m.white, [-2.7, 0.2, 0]);
    const beams = [['#ffd45c', 0.45], ['#7dffb8', 0.05], ['#7aa2ff', -0.35]].map(([hex, y]) => s.put(rodOf(s, [0.2, 0, 0], [2.7, y * 2.2, 0], 0.032), n, glow(s, hex, 0.8))); return (t) => { p.rotation.y = 0.1 * Math.sin(t); n.position.y = 2.9 + 0.07 * Math.sin(t * 0.7); beams.forEach((b, i) => { b.material.alpha = 0.5 + 0.4 * Math.max(0, Math.sin(t * 2 - i * 1.3)); }); };
  },
  'space-lab'(s, root, m) {
    const n = node(s, root, [-9.5, 4.2, 10], [0.25, 0, -0.2]), leaf = s.mat('#3f8f4d', 0, 0.8), glass = new B.PBRMaterial('dome', s.scene); glass.albedoColor = B.Color3.FromHexString('#bcd4ff').toLinearSpace(); glass.metallic = 0; glass.roughness = 0.05; glass.alpha = 0.18; glass.backFaceCulling = false;
    s.put(s.cyl(0.6, 4.2, 3.4, 12), n, m.white, [0, -0.3, 0]); s.put(s.cyl(1.0, 2.6, 1.4, 12), n, m.dark, [0, -1.1, 0]); s.put(s.cyl(0.08, 3.9, 3.9, 40), n, s.mat('#5a4430', 0, 0.95), [0, 0.04, 0]); s.put(s.ring(4.1, 0.1, 64), n, m.lit, [0, 0.02, 0]);
    for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.35 + 1.35 * Math.sqrt(i / 17), x = r * Math.cos(a), z = r * Math.sin(a), h = 0.35 + (i % 4) * 0.13; s.put(s.cyl(h, 0.06), n, s.mat('#6b4f35', 0, 0.9), [x, h / 2, z]); s.put(gem(s, 0.17 + (i % 3) * 0.05, 3), n, leaf, [x, h + 0.12, z]); }
    around(4, (a) => { s.put(s.box(1.8, 0.03, 0.9), n, m.panel, [3.1 * Math.cos(a), -0.3, 3.1 * Math.sin(a)], [0, -a, 0]); }); s.fuse(n); s.put(B.MeshBuilder.CreateSphere('d', { diameter: 4, slice: 0.5, segments: 32 }, s.scene), n, glass);
    const cage = s.put(B.MeshBuilder.CreateSphere('d', { diameter: 4.03, slice: 0.5, segments: 5 }, s.scene), n, s.wire('#dce7ff', 0.3)); cage.isPickable = false; return (t, dt, q) => { n.rotation.y += dt * 0.07 * q; };
  },
  'space-mind'(s, root, m) {
    const c = node(s, root, [2.8, 2.2, 2.9]), core = s.put(gem(s, 0.24, 2), c, m.blue), shell = halo(s, 0.62, '#86b1ff', 2.2, 0.9); shell.parent = c; const cage = s.put(B.MeshBuilder.CreateIcoSphere('c', { radius: 0.48, subdivisions: 2 }, s.scene), c, s.wire('#dce7ff', 0.45));
    const plates = node(s, c, [0, 0, 0], [0.4, 0, 0.3]); around(6, (a) => { s.put(s.box(0.04, 0.42, 0.3), plates, m.panel, [0.95 * Math.cos(a), 0, 0.95 * Math.sin(a)], [0, -a, 0]); s.put(s.box(0.05, 0.03, 0.32), plates, m.foil, [0.95 * Math.cos(a), 0.22, 0.95 * Math.sin(a)], [0, -a, 0]); }); s.fuse(plates);
    return (t, dt, q) => { plates.rotation.y += dt * 0.5 * q; cage.rotation.y -= dt * 0.35 * q; core.rotation.x += dt * 0.6 * q; core.scaling.setAll(1 + 0.15 * Math.sin(t * 2.1) + s.boost * 0.4); c.position.y = 2.2 + 0.08 * Math.sin(t * 0.9); };
  },
  'space-halo'(s, root, m) {
    const n = node(s, root, [-7, -19.5, -9], [0.25, 0, -0.32]); s.put(s.ring(34.4, 0.16, 220), n, m.white); for (const d of [33.9, 34.9]) s.put(s.ring(d, 0.05, 220), n, m.blue); around(24, (a, i) => s.put(s.box(0.7, i % 6 ? 0.34 : 0.8, 0.5), n, i % 6 ? m.dark : m.foil, [17.2 * Math.cos(a), 0, 17.2 * Math.sin(a)], [0, -a, 0])); s.fuse(n);
    const runs = Array.from({ length: 12 }, () => s.put(s.ball(0.3, 10), n, m.lit)); return (t, dt, q) => { n.rotation.y += dt * 0.012 * q; runs.forEach((r, i) => { const a = t * 0.12 + (i / 12) * TAU; r.position.set(17.2 * Math.cos(a), 0.2, 17.2 * Math.sin(a)); }); };
  },
};

export const CYBER = {
  'cyber-index'(s, { over }, m) {
    const g = node(s, over, [0, -0.9, 0]); s.put(s.ring(9.9, 0.03, 128), g, m.green); s.put(s.ring(9.3, 0.02, 128), g, m.steel);
    const sheet = s.painted(1024, 128, (x) => { x.clearRect(0, 0, 1024, 128); x.font = '600 96px "JetBrains Mono"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e2edff'; for (let i = 0; i < 10; i++) x.fillText(i, 51.2 + i * 102.4, 68); }, true), mt = s.flat(sheet, true); g.onDisposeObservable.add(() => sheet.dispose());
    around(10, (a, i) => { const p = B.MeshBuilder.CreatePlane('n', { width: 0.5, height: 0.62, frontUVs: 0 }, s.scene); p.setVerticesData('uv', [i / 10, 0, (i + 1) / 10, 0, (i + 1) / 10, 1, i / 10, 1]); s.put(p, g, mt, [4.95 * Math.cos(a), 0.4, 4.95 * Math.sin(a)], [0, -a - HALF, 0]); });
    around(40, (a, i) => s.put(s.box(0.03, i % 4 ? 0.08 : 0.2, 0.06), g, i % 4 ? m.steel : m.green, [4.95 * Math.cos(a), 0, 4.95 * Math.sin(a)])); return (t, dt, q) => { g.rotation.y += dt * 0.1 * q; };
  },
  'cyber-lattice'(s, { floor }, m) {
    const cubes = [HALF, -HALF].map((a, k) => { const n = node(s, floor, [8.8 * Math.cos(a), 1.9, 8.8 * Math.sin(a)]), g = [], N = 4, at = (i) => (i - (N - 1) / 2) * 0.62; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) g.push([V(at(i), at(j), at(0)), V(at(i), at(j), at(3))], [V(at(i), at(0), at(j)), V(at(i), at(3), at(j))], [V(at(0), at(i), at(j)), V(at(3), at(i), at(j))]);
      lines(s, n, g, '#5c9dff', 0.4); const dots = node(s, n); for (let i = 0; i < 64; i++) s.put(s.box(0.1, 0.1, 0.1), dots, m.steel, [at(i % 4), at((i >> 2) % 4), at(i >> 4)]); s.fuse(dots); s.put(s.cyl(0.12, 2.2, 2.6, 4), floor, m.steel, [8.8 * Math.cos(a), 0.06, 8.8 * Math.sin(a)], [0, Math.PI / 4, 0]); return { n, at, k, hot: [0, 1, 2].map((i) => s.put(s.box(0.24, 0.24, 0.24), n, i ? m.green : m.warm)) }; });
    return (t, dt, q) => cubes.forEach(({ n, at, k, hot }) => { n.rotation.y += dt * (k ? -0.2 : 0.2) * q; hot.forEach((h, i) => { const c = (Math.floor(t * 2) + i * 23 + k * 9) % 64; h.position.set(at(c % 4), at((c >> 2) % 4), at(c >> 4)); }); });
  },
  'cyber-archive'(s, { floor }) {
    const g = node(s, floor), tex = s.painted(256, 352, (x) => { x.fillStyle = 'rgba(10,46,40,.85)'; x.fillRect(0, 0, 256, 352); x.strokeStyle = '#5c9dff'; x.lineWidth = 5; x.strokeRect(3, 3, 250, 346); x.fillStyle = '#e2edff'; x.fillRect(24, 28, 130, 16); x.fillStyle = '#5c9dff'; for (let i = 0; i < 11; i++) x.fillRect(24, 74 + i * 23, 70 + ((i * 67) % 130), 9); }, true), mt = s.flat(tex); mt.alpha = 0.85; g.onDisposeObservable.add(() => tex.dispose());
    const pages = []; around(12, (a, i) => { const p = s.put(plane(s, 0.72, 0.99), g, mt, [5.35 * Math.cos(a), 1.45, 5.35 * Math.sin(a)], [0, -a - HALF, 0]); pages.push([p, i]); }); return (t, dt, q) => { g.rotation.y += dt * 0.09 * q; pages.forEach(([p, i]) => { p.position.y = 1.45 + 0.16 * Math.sin(t * 0.8 + i * 1.05); }); };
  },
  'cyber-rain'(s, { floor }) {
    // Only the inside faces are drawn, so the rain is always behind the globe and never in front of it.
    const tex = s.painted(2048, 512, (x, W, H) => { x.clearRect(0, 0, W, H); x.font = '500 20px "JetBrains Mono"'; for (let c = 0; c < 92; c++) { if ((c * 7) % 3 === 0) continue; const top = (c * 131) % H, n = 6 + ((c * 5) % 9); for (let i = 0; i < n; i++) { x.globalAlpha = 0.15 + 0.8 * (i / n) ** 2; x.fillStyle = i === n - 1 ? '#f0f5ff' : '#5c9dff'; x.fillText('01<>=[]{}+*'[(c * 3 + i * 5) % 11], c * 22.2, (top + i * 24) % H); } } }, true);
    const c = B.MeshBuilder.CreateCylinder('rain', { height: 9, diameter: 26, tessellation: 64, cap: B.Mesh.NO_CAP, sideOrientation: B.Mesh.BACKSIDE }, s.scene), mt = s.flat(tex, true); mt.backFaceCulling = true; tex.uScale = 2; s.put(c, floor, mt, [0, 4.5, 0]); c.onDisposeObservable.add(() => tex.dispose()); return (t, dt, q) => { tex.vOffset += dt * 0.07 * q * (1 + s.boost * 3); };
  },
  'cyber-helix'(s, { over, R }, m) {
    const g = node(s, over), r = R * 1.13, turns = 5, n = 320, path = Array.from({ length: n + 1 }, (_, i) => { const f = i / n, lat = HALF * Math.cos(f * TAU) * 0.94, lon = f * TAU * turns; return V(r * Math.cos(lat) * Math.cos(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.sin(lon)); });
    lines(s, g, [path], '#5c9dff', 0.13); const beads = Array.from({ length: 30 }, (_, i) => s.put(s.ball(i % 5 ? 0.065 : 0.12, 8), g, i % 5 ? m.green : m.white)); let p = 0; return (t, dt, q) => { p += dt * 0.025 * q * (1 + s.boost * 4); beads.forEach((b, i) => { const f = ((p + i / 30) % 1) * n, k = Math.floor(f); B.Vector3.LerpToRef(path[k], path[k + 1], f - k, b.position); }); };
  },
  'cyber-matrix'(s, { floor }, m) {
    const base = s.put(s.box(0.72, 1, 0.72), floor, m.steel), cap = s.put(s.box(0.6, 0.02, 0.6), floor, glow(s, '#1b4a8f')), tiles = []; base.setEnabled(false); cap.setEnabled(false); const cube = node(s, floor);
    [10.4, 11.4, 12.4].forEach((r, k) => around(36, (a) => { const p = [r * Math.cos(a), 0, r * Math.sin(a)], u = base.createInstance('t'), c = cap.createInstance('c'); for (const x of [u, c]) { x.parent = cube; x.position.set(...p); x.rotation.y = -a; } tiles.push([u, c, a, k]); }));
    return (t) => tiles.forEach(([u, c, a, k]) => { const h = 0.16 + 0.34 * (1 + Math.sin(a * 3 + t * 1.1 - k * 0.8)) * (1 + s.boost); u.scaling.y = h; u.position.y = h / 2; c.position.y = h + 0.012; });
  },
  'cyber-splitter'(s, { floor }, m) {
    const n = node(s, floor, [9.0 * Math.cos(2.35), 0, 9.0 * Math.sin(2.35)], [0, -2.35 + HALF, 0]); s.put(s.box(1.2, 1.9, 1.1), n, m.black, [0, 0.95, 0]); for (const y of [0.1, 1.9]) s.put(s.box(1.3, 0.07, 1.2), n, m.steel, [0, y, 0]); for (const z of [0.56, -0.56]) s.put(s.ring(0.7, 0.05, 6), n, m.green, [0, 1.15, z], [HALF, 0, 0]); s.fuse(n);
    const paths = [1.9, 1.15, 0.4].map((y) => [V(-2.6, 1.15, 0), V(-0.6, 1.15, 0), V(0.6, y * 0.5 + 0.6, 0), V(2.6, y, 0)]); lines(s, n, paths, '#5c9dff', 0.4); const pk = Array.from({ length: 12 }, (_, i) => s.put(s.box(0.17, 0.17, 0.17), n, [m.green, m.white, m.warm][i % 3])); return (t) => pk.forEach((b, i) => { const f = ((t * 0.22 + i / 12) % 1) * 3, k = Math.floor(f); B.Vector3.LerpToRef(paths[i % 3][k], paths[i % 3][k + 1], f - k, b.position); });
  },
  'cyber-dishes'(s, { floor }, m) {
    const list = [0.86, 3.95, 5.5].map((a, i) => { const n = node(s, floor, [9.0 * Math.cos(a), 0, 9.0 * Math.sin(a)], [0, -a, 0]); s.put(s.cyl(0.3, 0.9, 1.3, 6), n, m.steel, [0, 0.15, 0]); s.put(s.cyl(1.2, 0.16), n, m.steel, [0, 0.85, 0]); const h = node(s, n, [0, 1.6, 0]), d = node(s, h, [0, 0, 0], [0, 0, -0.75]);
      s.put(B.MeshBuilder.CreateLathe('d', { shape: Array.from({ length: 14 }, (_, k) => V(k * 0.075, (k * 0.075) ** 2 * 0.42, 0)), tessellation: 36, sideOrientation: B.Mesh.DOUBLESIDE }, s.scene), d, m.steel); s.put(s.ring(1.95, 0.035, 48), d, m.green, [0, 0.4, 0]); s.put(s.cyl(0.8, 0.03), d, m.steel, [0, 0.4, 0]); s.put(s.ball(0.12, 10), d, m.white, [0, 0.82, 0]); s.fuse(d);
      return { h, i, w: [0, 1].map(() => s.put(s.ring(1, 0.02, 40), d, glow(s, '#b4d2ff', 0.6))) }; });
    return (t) => list.forEach(({ h, i, w }) => { h.rotation.y = 0.8 * Math.sin(t * 0.3 + i * 2); w.forEach((r, k) => { const f = (t * 0.35 + k / 2 + i * 0.2) % 1; r.position.y = 0.9 + (1 - f) * 2.2; r.scaling.setAll(0.3 + (1 - f) * 1.3); r.material.alpha = 0.6 * Math.sin(Math.PI * f); }); });
  },
  'cyber-neural'(s, { over }, m) {
    const g = node(s, over), pts = []; for (let i = 0; i < 46; i++) { const y = 1 - (2 * (i + 0.5)) / 46, a = i * 2.39996, r = Math.sqrt(1 - y * y); if (y > -0.35) pts.push(V(5.7 * r * Math.cos(a), 4.6 * y, 5.7 * r * Math.sin(a))); }
    const near = pts.flatMap((p, i) => pts.map((q, k) => [B.Vector3.Distance(p, q), k]).filter(([, k]) => k > i).sort((a, b) => a[0] - b[0]).slice(0, 3).filter(([d]) => d < 3.4).map(([, k]) => [i, k])); lines(s, g, near.map(([i, k]) => [pts[i], pts[k]]), '#5c9dff', 0.12);
    const cells = pts.map((p) => s.put(s.ball(0.11, 8), g, m.green, p.asArray())), sparks = Array.from({ length: 10 }, (_, i) => ({ b: s.put(s.ball(0.09, 8), g, m.white), e: near[(i * 7) % near.length], f: i / 10 }));
    return (t, dt, q) => { g.rotation.y -= dt * 0.05 * q; sparks.forEach((x, i) => { x.f += dt * 0.8 * q; if (x.f >= 1) { x.f = 0; const from = x.e[1], next = near.filter(([a, b]) => a === from || b === from); const e = next[Math.floor(t * 7 + i) % next.length]; x.e = e[0] === from ? e : [e[1], e[0]]; cells[from].scaling.setAll(2.4); } B.Vector3.LerpToRef(pts[x.e[0]], pts[x.e[1]], x.f, x.b.position); }); cells.forEach((c) => c.scaling.scaleInPlace(1 - dt * 1.5).maximizeInPlaceFromFloats(1, 1, 1)); };
  },
  'cyber-eye'(s, { over }, m) {
    // The globe is the pupil. The eye always turns to face the camera.
    const n = node(s, over); n.billboardMode = B.TransformNode.BILLBOARDMODE_Y; const lid = (k) => Array.from({ length: 41 }, (_, i) => { const x = (i / 20 - 1) * 7.4; return V(x, k * 3.75 * Math.cos((x / 7.4) * HALF) ** 0.8, 0); }), tube = (path, r) => B.MeshBuilder.CreateTube('lid', { path, radius: r, tessellation: 8 }, s.scene);
    const line = glow(s, '#b4d2ff', 0.75), lids = [1, -1].map((k) => s.put(tube(lid(k), 0.035), n, line)); for (const k of [1, -1]) s.put(gem(s, 0.16), n, m.white, [k * 7.4, 0, 0]);
    const iris = node(s, n), spokes = glow(s, '#5c9dff', 0.35); around(48, (a, i) => s.put(s.box(i % 4 ? 0.3 : 0.5, 0.035, 0.01), iris, spokes, [3.55 * Math.cos(a), 3.55 * Math.sin(a), 0], [0, 0, a])); s.fuse(iris);
    return (t, dt, q) => { iris.rotation.z += dt * 0.08 * q; const open = 1 - 0.75 * Math.max(0, Math.sin(t * 0.55) - 0.985) / 0.015; lids.forEach((l) => { l.scaling.y = s.calm ? 1 : open; }); line.alpha = 0.6 + 0.15 * Math.sin(t * 1.3) + s.boost * 0.2; };
  },
};
