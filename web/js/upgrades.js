// 3D parts for the Lesson 12 to 14 upgrades. None of them attach to one craft, so they fit every aircraft and satellite.
import { halo } from './world-space.js';
const B = window.BABYLON, V = (x, y, z) => new B.Vector3(x, y, z), TAU = 6.2832;
const node = (s, parent, pos = [0, 0, 0], rot = [0, 0, 0]) => { const n = new B.TransformNode('up', s.scene); n.parent = parent; n.position.set(...pos); n.rotation.set(...rot); return n; };
const glow = (s, hex, alpha = 1) => { const m = new B.StandardMaterial('glow', s.scene); m.disableLighting = true; m.emissiveColor = B.Color3.FromHexString(hex); m.alpha = alpha; m.backFaceCulling = false; if (alpha < 1) m.alphaMode = B.Engine.ALPHA_ADD; return m; };
const around = (n, fn) => { for (let i = 0; i < n; i++) fn((i / n) * TAU, i); };

// Each builder returns a function that animates its parts. Time t is in seconds, q is lower with reduced motion.
const AIR = {
  'air-radar'(s, root, m) {
    const base = node(s, root, [-12, 0, -3.5]);
    s.put(s.box(2.2, 0.5, 2.2), base, m.dark, [0, 0.25, 0]); s.put(s.cyl(2.2, 0.36, 0.7), base, m.gray, [0, 1.6, 0]);
    around(4, (a) => s.put(s.box(0.12, 1.7, 0.12), base, m.steel, [0.6 * Math.cos(a), 1.2, 0.6 * Math.sin(a)], [0.35 * Math.sin(a), 0, -0.35 * Math.cos(a)]));
    const head = node(s, base, [0, 2.9, 0]); s.put(s.box(0.7, 0.5, 0.7), head, m.dark); s.put(s.box(0.14, 1.0, 0.5), head, m.steel, [0, 0.5, 0]);
    const face = node(s, head, [0, 1.15, 0.3], [-0.18, 0, 0]);
    s.put(s.box(3.6, 1.5, 0.1), face, m.dark); for (let x = -4; x <= 4; x++) s.put(s.box(0.05, 1.5, 0.08), face, m.steel, [x * 0.42, 0, 0.09]); for (const y of [-0.5, 0, 0.5]) s.put(s.box(3.6, 0.04, 0.08), face, m.steel, [0, y, 0.09]);
    s.put(s.box(3.7, 0.06, 0.16), face, m.orange, [0, 0.78, 0]); s.put(rodOf(s, [0, -0.6, 0.1], [0, -0.35, 1.1], 0.04), face, m.steel); s.put(s.box(0.7, 0.14, 0.16), face, m.white, [0, -0.35, 1.1]);
    s.fuse(head); return (t, dt, q) => { head.rotation.y += dt * 0.9 * q; };
  },
  'air-turrets'(s, root, m) {
    const heads = [1, -1].map((k) => {
      const base = node(s, root, [k * 9.2, 0, -16.5]); s.put(s.cyl(0.7, 1.9, 2.4, 8), base, m.dark, [0, 0.35, 0]); s.put(s.ring(1.7, 0.06), base, m.orange, [0, 0.72, 0]);
      const h = node(s, base, [0, 0.7, 0]); s.put(s.cyl(0.4, 1.3, 1.5, 24), h, m.gray, [0, 0.2, 0]); s.put(s.box(1.0, 0.8, 1.2), h, m.white, [0, 0.8, 0]); s.put(s.ball(0.5), h, m.lens, [0, 0.95, -0.6]);
      for (const x of [0.68, -0.68]) { s.put(s.box(0.3, 0.5, 1.3), h, m.dark, [x, 0.85, 0]); s.put(s.cyl(1.4, 0.13), h, m.steel, [x, 0.95, -1.2], [Math.PI / 2 - 0.12, 0, 0]); }
      s.put(s.cyl(1.0, 0.8, 0.8, 28), h, m.white, [0, 1.7, 0]); s.put(s.ball(0.8, 24), h, m.white, [0, 2.2, 0]); s.fuse(h); return h;
    });
    return (t) => heads.forEach((h, i) => { h.rotation.y = 0.55 * Math.sin(t * 0.4 + i * 2.4); });
  },
  'air-table'(s, root, m) {
    const base = node(s, root, [-9.4, 0, 2.2]); s.put(s.cyl(0.9, 1.3, 1.7, 8), base, m.dark, [0, 0.45, 0]); s.put(s.cyl(0.14, 2.7, 2.5, 8), base, m.gray, [0, 0.96, 0]); s.put(s.ring(2.35, 0.04), base, m.orange, [0, 1.04, 0]);
    const n = 18, top = (i, k) => { const x = i / n - 0.5, z = k / n - 0.5, r = Math.hypot(x, z); return V(x * 2, Math.max(0, 0.75 * Math.exp(-((x - 0.12) ** 2 + (z + 0.1) ** 2) * 26) + 0.45 * Math.exp(-((x + 0.22) ** 2 + (z - 0.18) ** 2) * 40) + 0.05 * Math.sin(i * 1.7) * Math.cos(k * 1.3)) * (r < 0.5 ? 1 : 0), z * 2); };
    const lines = []; for (let a = 0; a <= n; a++) for (const f of [(b) => [a, b], (b) => [b, a]]) { const p = Array.from({ length: n + 1 }, (_, b) => top(...f(b))).filter((v) => Math.hypot(v.x, v.z) < 1); if (p.length > 1) lines.push(p); }
    const map = node(s, base, [0, 1.2, 0]), hill = B.MeshBuilder.CreateLineSystem('hill', { lines }, s.scene); hill.color = B.Color3.FromHexString('#ffb072'); hill.alpha = 0.8; hill.parent = map;
    s.casting = false; s.put(s.cyl(0.9, 2.2, 1.6, 32), base, glow(s, '#ff8a3d', 0.07), [0, 1.5, 0]); const pin = s.put(s.cyl(0.24, 0.14, 0.001, 4), map, glow(s, '#ffffff'), [0.24, 0.95, -0.2]); s.casting = true;
    return (t, dt, q) => { map.rotation.y += dt * 0.25 * q; pin.position.y = 0.95 + 0.05 * Math.sin(t * 2); };
  },
  'air-robots'(s, root, m) {
    const bots = [0, 1].map((i) => {
      const b = node(s, root); s.put(s.box(0.9, 0.34, 1.5), b, m.white, [0, 0.45, 0]); s.put(s.box(0.92, 0.06, 1.52), b, m.orange, [0, 0.36, 0]); s.put(s.box(0.7, 0.12, 1.0), b, m.dark, [0, 0.67, -0.1]);
      for (const x of [0.46, -0.46]) for (const z of [0.5, -0.5]) s.put(s.cyl(0.18, 0.42, 0.42, 24), b, m.dark, [x, 0.21, z], [0, 0, Math.PI / 2]);
      s.put(s.box(0.6, 0.07, 0.03), b, m.led, [0, 0.5, 0.76]);
      if (i) for (const x of [0.17, -0.17]) { s.put(s.cyl(1.0, 0.16), b, m.gray, [x, 0.82, -0.05], [Math.PI / 2, 0, 0]); s.put(s.cyl(0.26, 0.01, 0.16), b, m.orange, [x, 0.82, 0.58], [Math.PI / 2, 0, 0]); }
      else { s.put(s.cyl(0.2, 0.4), b, m.gray, [0, 0.8, -0.2]); s.put(rodOf(s, [0, 0.85, -0.2], [0, 1.6, -0.45], 0.07), b, m.white); s.put(s.ball(0.2), b, m.dark, [0, 1.6, -0.45]); s.put(rodOf(s, [0, 1.6, -0.45], [0, 1.45, 0.35], 0.055), b, m.white); for (const x of [0.09, -0.09]) s.put(s.box(0.04, 0.24, 0.1), b, m.steel, [x, 1.33, 0.36]); }
      s.fuse(b); return b;
    });
    return (t, dt, q) => bots.forEach((b, i) => { b.a = (b.a ?? 2.6 + i * Math.PI) + dt * 0.11 * q; b.position.set(7.75 * Math.cos(b.a), 0, 7.75 * Math.sin(b.a)); b.rotation.y = -b.a; });
  },
  'air-wingmen'(s, root, m) {
    const drones = [1, -1].map((k) => {
      const d = node(s, root);
      s.put(s.faces([[0, 0, 1.3], [1.5, 0, -0.7], [0.5, 0, -0.45], [0, 0, -0.9], [-0.5, 0, -0.45], [-1.5, 0, -0.7], [0, 0.26, 0], [0, -0.16, 0]], [[0, 1, 6], [1, 2, 6], [2, 3, 6], [3, 4, 6], [4, 5, 6], [5, 0, 6], [1, 0, 7], [2, 1, 7], [3, 2, 7], [4, 3, 7], [5, 4, 7], [0, 5, 7]]), d, m.gray);
      s.put(s.ball(0.24), d, m.lens, [0, -0.1, 0.65]); s.put(s.cyl(0.3, 0.26, 0.2), d, m.dark, [0, 0.03, -0.72], [Math.PI / 2, 0, 0]); s.put(s.ball(0.17, 10), d, m.jet, [0, 0.03, -0.86]);
      for (const x of [1.42, -1.42]) s.put(s.ball(0.08, 8), d, x > 0 ? m.green : m.red, [x, 0, -0.66]); s.fuse(d); d.k = k; return d;
    });
    return (t) => drones.forEach((d) => { d.position.set(d.k * 4.2 - 0.9 + 0.15 * Math.sin(t * 0.7 + d.k), 5.6 + 0.16 * Math.sin(t * 1.1 + d.k * 2), -3.4); d.rotation.set(0, 0, 0.09 * Math.sin(t * 0.7 + d.k * 1.3)); });
  },
  'air-dome'(s, root, m) {
    s.casting = false; const skin = halo(s, 9.9, '#ff9d5c', 3, 0.7), net = s.put(B.MeshBuilder.CreateIcoSphere('dome', { radius: 9.8, subdivisions: 5 }, s.scene), root, s.wire('#ffb27a', 0.16)); skin.parent = root; skin.scaling.y = net.scaling.y = 0.66;
    s.put(s.ring(19.6, 0.05, 128), root, glow(s, '#ff9d5c'), [0, 0.03, 0]); around(8, (a) => s.put(s.cyl(0.3, 0.3, 0.6, 8), root, m.dark, [9.8 * Math.cos(a), 0.15, 9.8 * Math.sin(a)])); s.casting = true;
    return (t) => { net.material.alpha = 0.14 + 0.05 * Math.sin(t * 1.3) + s.boost * 0.15; };
  },
};

const SPACE = {
  'space-tracker'(s, root, m) {
    const arm = node(s, root, [0, 0, 0], [0, 0.5, 0]), turn = node(s, arm); s.put(s.ring(6.2, 0.035, 128), arm, m.steel, [0, 0, 0], [0, 0, Math.PI / 2]);
    s.put(s.box(0.34, 0.3, 0.5), turn, m.dark, [0, 3.1, 0]); s.put(s.cyl(0.12, 0.26, 0.2, 24), turn, m.white, [0, 3.3, 0]); s.put(s.ball(0.17, 14), turn, m.blue, [0, 3.38, 0]);
    const fan = s.put(s.cyl(3.4, 1.7, 0.05, 32), turn, glow(s, '#7aa2ff', 0.07), [0, 5.1, 0]); fan.scaling.z = 0.12;
    return (t, dt, q) => { turn.rotation.x += dt * 0.5 * q; };
  },
  'space-shield'(s, root) {
    const h = halo(s, 1, '#86b1ff', 3, 0.7), long = s.gear.has('space-panels') ? 6.3 : 4.0; h.parent = root; h.scaling.set(long, 3.5, 3.3); h.rotation.set(0.25, 0.5, 0.12);
    return (t) => { h.scaling.set(long * (1 + 0.012 * Math.sin(t)), 3.5, 3.3); };
  },
  'space-ground'(s, root, m) {
    // The stations sit on the Earth and turn with it. Beams widen as they rise.
    const g = node(s, s.worlds.space.earth), beam = glow(s, '#a9c4ff', 0.3), lamp = glow(s, '#dce7ff'); root.onDisposeObservable.add(() => g.dispose());
    for (const [lat, lon] of [[39, -105], [65, -147], [52, 0], [-32, 116], [13, 145]]) {
      const a = (lat * Math.PI) / 180, o = (lon * Math.PI) / 180, up = V(Math.cos(a) * Math.cos(o), Math.sin(a), Math.cos(a) * Math.sin(o)), n = node(s, g); n.position = up.scale(15); n.rotationQuaternion = B.Quaternion.FromUnitVectorsToRef(B.Axis.Y, up, new B.Quaternion());
      s.put(s.cyl(0.06, 0.5, 0.56, 8), n, m.dark, [0, 0.03, 0]); s.put(s.ball(0.3, 16), n, m.white, [0, 0.14, 0]); s.put(s.ring(0.62, 0.025, 32), n, lamp, [0, 0.04, 0]); s.put(s.cyl(3.2, 0.55, 0.05, 20), n, beam, [0, 1.8, 0]);
    }
    s.fuse(g); return (t) => { beam.alpha = 0.26 + 0.1 * Math.sin(t * 2.2) + s.boost * 0.2; };
  },
  'space-drones'(s, root, m) {
    const list = [0, 1, 2].map((i) => {
      const d = node(s, root); s.put(s.box(0.24, 0.2, 0.3), d, m.white); s.put(s.box(0.26, 0.05, 0.32), d, m.foil, [0, -0.05, 0]); s.put(s.ball(0.12, 12), d, m.blue, [0, 0.02, 0.16]);
      for (const x of [1, -1]) { s.put(s.box(0.3, 0.015, 0.2), d, m.panel, [x * 0.29, 0, -0.04]); s.put(rodOf(s, [x * 0.09, -0.08, 0.13], [x * 0.13, -0.14, 0.34], 0.014), d, m.steel); s.put(s.box(0.05, 0.02, 0.07), d, m.dark, [x * 0.12, -0.14, 0.37]); }
      s.fuse(d); d.a = i * 2.1; return d;
    });
    return (t, dt, q) => list.forEach((d, i) => { d.a += dt * (0.22 + i * 0.05) * q; d.position.set((1.9 + i * 0.35) * Math.cos(d.a), 1 + 0.6 * Math.sin(d.a * 1.4 + i), (2.0 + i * 0.2) * Math.sin(d.a)); d.lookAt(B.Vector3.Zero()); });
  },
  'space-station'(s, root, m) {
    const st = node(s, root, [-14.6, 0.4, -7.6], [0.35, 0.6, 0.2]), wheel = node(s, st);
    s.put(s.cyl(4.2, 0.62, 0.62, 28), st, m.white); for (const y of [-1.6, -0.7, 0.7, 1.6]) s.put(s.ring(0.64, 0.06, 32), st, m.steel, [0, y, 0]);
    around(4, (a) => { s.put(s.ball(0.95, 24), st, m.foil, [0.72 * Math.cos(a), -1.55, 0.72 * Math.sin(a)]); }); s.put(s.cyl(0.3, 0.9, 0.5, 24), st, m.dark, [0, 2.2, 0]); s.put(s.ring(0.8, 0.05, 32), st, m.blue, [0, 2.36, 0]);
    for (const k of [1, -1]) { s.put(rodOf(s, [0, 1.35, 0], [k * 1.4, 1.35, 0], 0.05), st, m.steel); s.put(s.box(2.3, 0.03, 0.9), st, m.panel, [k * 2.5, 1.35, 0], [0.5, 0, 0]); }
    s.put(s.ring(3.6, 0.42, 72), wheel, m.white); s.put(s.ring(3.98, 0.06, 72), wheel, m.lit); around(4, (a) => s.put(rodOf(s, [0.3 * Math.cos(a), 0, 0.3 * Math.sin(a)], [1.65 * Math.cos(a), 0, 1.65 * Math.sin(a)], 0.1), wheel, m.steel)); around(12, (a) => s.put(s.box(0.3, 0.46, 0.12), wheel, m.dark, [1.8 * Math.cos(a), 0, 1.8 * Math.sin(a)], [0, -a, 0]));
    s.fuse(wheel); return (t, dt, q) => { wheel.rotation.y += dt * 0.35 * q; };
  },
};

const CYBER = {
  'cyber-decoys'(s, { globe, R }, m) {
    const wire = s.wire('#d8fff0', 0.55), core = glow(s, '#4be3a0', 0.35);
    const list = [[2, -28], [-28, 78], [33, -150], [58, -32], [-48, -120], [8, 66]].map(([lat, lon], i) => {
      const a = (lat * Math.PI) / 180, o = (lon * Math.PI) / 180, up = V(Math.cos(a) * Math.cos(o), Math.sin(a), Math.cos(a) * Math.sin(o)), n = node(s, globe); n.position = up.scale(R + 0.24); n.rotationQuaternion = B.Quaternion.FromUnitVectorsToRef(B.Axis.Y, up, new B.Quaternion());
      const box = node(s, n); s.put(s.box(0.26, 0.34, 0.26), box, wire); for (const y of [-0.1, 0, 0.1]) s.put(s.box(0.2, 0.05, 0.2), box, core, [0, y, 0]); s.put(s.cyl(0.24, 0.012), n, core, [0, -0.2, 0]); box.i = i; return box;
    });
    return (t, dt, q) => { list.forEach((b) => { b.rotation.y += dt * 0.6 * q; b.position.y = 0.03 * Math.sin(t * 1.4 + b.i); }); };
  },
  'cyber-towers'(s, { floor }, m) {
    const beam = glow(s, '#4be3a0', 0.1), still = node(s, floor);
    around(6, (a) => {
      const n = node(s, still, [6.6 * Math.cos(a + 0.5), 0, 6.6 * Math.sin(a + 0.5)], [0, -a - 0.5, 0]); s.put(s.cyl(0.25, 1.0, 1.2, 6), n, m.steel, [0, 0.12, 0]); s.put(s.cyl(2.3, 0.22, 0.5, 6), n, m.steel, [0, 1.35, 0]);
      for (const y of [0.8, 1.5, 2.2]) s.put(s.ring(0.56 - y * 0.09, 0.035, 6), n, m.green, [0, y, 0]); s.put(s.cyl(0.14, 0.62, 0.3, 6), n, m.steel, [0, 2.56, 0]); s.put(B.MeshBuilder.CreatePolyhedron('eye', { type: 1, size: 0.17 }, s.scene), n, m.white, [0, 2.92, 0]); s.put(s.cyl(3.6, 0.5, 0.1, 20), n, beam, [0, 4.8, 0]);
    });
    s.fuse(still); return (t) => { beam.alpha = 0.08 + 0.03 * Math.sin(t * 1.6) + s.boost * 0.15; };
  },
  'cyber-vault'(s, { floor }, m) {
    const ring = node(s, floor, [0, 1.15, 0]), list = []; s.put(s.ring(7.1, 0.02, 96), ring, m.green);
    around(10, (a, i) => { const c = node(s, ring, [3.55 * Math.cos(a), 0, 3.55 * Math.sin(a)], [0, -a, 0]); s.put(s.box(0.36, 0.36, 0.36), c, m.steel); for (const y of [0.1, -0.1]) s.put(s.box(0.38, 0.03, 0.38), c, m.green, [0, y, 0]); s.put(s.box(0.02, 0.12, 0.1), c, i % 5 ? m.white : m.warm, [0.19, 0, 0]); s.fuse(c); list.push(c); });
    return (t, dt, q) => { ring.rotation.y -= dt * 0.12 * q; list.forEach((c, i) => { c.position.y = 0.06 * Math.sin(t * 1.2 + i * 1.3); }); };
  },
  'cyber-racks'(s, { floor }, m) {
    const still = node(s, floor), lights = [m.green, m.white, m.green, m.warm];
    for (const side of [0, Math.PI]) for (let i = -2; i <= 2; i++) {
      const a = side + i * 0.17, n = node(s, still, [8.3 * Math.cos(a), 0, 8.3 * Math.sin(a)], [0, -a - Math.PI / 2, 0]); s.put(s.box(1.24, 2.1, 0.9), n, m.black, [0, 1.05, 0]); s.put(s.box(1.3, 0.06, 0.96), n, m.steel, [0, 2.12, 0]); s.put(s.box(1.3, 0.1, 0.96), n, m.steel, [0, 0.05, 0]);
      for (const f of [1, -1]) for (let y = 0; y < 9; y++) { s.put(s.box(1.1, 0.16, 0.02), n, m.steel, [0, 0.27 + y * 0.21, f * 0.455]); for (let x = 0; x < 3; x++) s.put(s.box(x ? 0.05 : 0.3, 0.03, 0.02), n, lights[(y * 3 + x + i + 8) % 4], [f * (0.38 - (x ? 0.62 + x * 0.1 : 0)), 0.27 + y * 0.21, f * 0.47]); }
    }
    s.fuse(still); return () => {};
  },
  'cyber-pulse'(s, { globe, R }) {
    const [lat, lon] = s.home || [39, -105], a = (lat * Math.PI) / 180, o = (lon * Math.PI) / 180, up = V(Math.cos(a) * Math.cos(o), Math.sin(a), Math.cos(a) * Math.sin(o)), n = node(s, globe); n.rotationQuaternion = B.Quaternion.FromUnitVectorsToRef(B.Axis.Y, up, new B.Quaternion());
    const waves = [0, 1, 2].map(() => s.put(s.ring(2, 0.012, 96), n, glow(s, '#b8ffe2', 0.8))); let p = 0;
    return (t, dt, q) => { p += dt * 0.09 * q * (1 + s.boost * 4); waves.forEach((r, i) => { const f = (p + i / 3) % 1, ang = 0.02 + f * 3.0, k = R * 1.012 * Math.sin(ang); r.position.y = R * 1.012 * Math.cos(ang); r.scaling.set(k, 1, k); r.material.alpha = 0.85 * (1 - f); }); };
  },
  'cyber-crown'(s, { over, R }, m) {
    const c = node(s, over, [0, R + 0.95, 0]); s.put(s.ring(3.3, 0.07, 96), c, m.steel); s.put(s.ring(3.05, 0.02, 96), c, m.green); s.put(s.ring(3.55, 0.02, 96), c, m.green);
    const gem = (size) => B.MeshBuilder.CreatePolyhedron('gem', { type: 1, size }, s.scene), up = V(0, 0.95, 0);
    around(8, (a, i) => { const x = 1.65 * Math.cos(a), z = 1.65 * Math.sin(a), y = i % 2 ? 0.3 : 0.55; s.put(rodOf(s, [x, 0, z], [x, y, z], 0.03), c, m.steel); s.put(gem(i % 2 ? 0.09 : 0.14), c, i % 2 ? m.green : m.white, [x, y + 0.1, z]); s.put(rodOf(s, [x, y + 0.1, z], up.asArray(), 0.008), c, m.green); });
    s.put(gem(0.22), c, m.white, up.asArray()); s.fuse(c); return (t, dt, q) => { c.rotation.y += dt * 0.2 * q; c.position.y = R + 0.95 + 0.05 * Math.sin(t); };
  },
};
function rodOf(s, a, b, r) { return B.MeshBuilder.CreateTube('rod', { path: [V(...a), V(...b)], radius: r, tessellation: 8 }, s.scene); }

const metals = (s) => ({ steel: s.mat('#a9b2bb', 0.9, 0.25), white: s.mat('#c3c9cf', 0.2, 0.4), dark: s.mat('#262d35', 0.6, 0.4), gray: s.mat('#737e89', 0.5, 0.4), lens: s.mat('#0b1420', 0.9, 0.05), orange: s.mat('#ff8a3d', 0, 0.8, 0.9), led: s.mat('#f2f7ff', 0, 1, 2.4), jet: s.mat('#ffb27a', 0, 1, 3), green: s.mat('#3ddc84', 0, 1, 2.5), red: s.mat('#ff5d5d', 0, 1, 2.5), foil: s.mat('#e0a640', 0.75, 0.35), blue: s.mat('#8fdcff', 0, 1, 1.6), panel: s.mat('#1b3a86', 0.5, 0.2), lit: s.mat('#ffe9b8', 0, 1, 1.4) });
const holo = (s) => ({ steel: s.mat('#31505a', 0.85, 0.25), black: s.mat('#0c1519', 0.6, 0.35), green: s.mat('#4be3a0', 0, 1, 1.8), white: s.mat('#d8fff0', 0, 1, 2), warm: s.mat('#ffb45c', 0, 1, 1.8) });

/** Build every owned upgrade for one world. Call the result each frame. */
export function fit(s, world, place) {
  const m = world === 'cyber' ? holo(s) : metals(s), run = Object.entries({ air: AIR, space: SPACE, cyber: CYBER }[world]).filter(([id]) => s.gear.has(id)).map(([, make]) => make(s, place, m));
  return (t, dt) => { const q = s.calm ? 0.1 : 1; for (const f of run) f(t, dt, q); };
}
