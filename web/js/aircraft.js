// The three aircraft. Each one takes the same five upgrades.
import { B, V, arch, bodyShell, foil, hull, pair, sheet, smooth, tube } from './shapes.js';

/** The colors in use: the cadet's choice, or the factory color where they have not chosen one. */
export function paintOf(look, camo) {
  const f = camo ? ['#7f95a6', '#33475a'] : ['#8b949c', '#626c75'];
  return { primary: look.primary || f[0], secondary: look.secondary || f[1], accent: look.accent || '#ff8a3d' };
}
/** Paint the aircraft. Safe to call on every move of a color picker. */
export function coat(s) {
  const camo = s.gear.has('air-paint'), c = paintOf(s.look, camo);
  const skin = hull(s, 'primary', c.primary, camo ? c.secondary : ''), second = hull(s, 'secondary', c.secondary, '');
  const trim = (s.hulls.accent ??= Object.assign(new B.PBRMaterial('hull-accent', s.scene), { metallic: 0.2, roughness: 0.5, backFaceCulling: false, twoSidedLighting: true }));
  trim.albedoColor = B.Color3.FromHexString(c.accent).toLinearSpace();
  return { skin, belly: second, second, trim };
}
function kit(s) {
  if (!s.glass) { const m = (s.glass = new B.PBRMaterial('glass', s.scene)); m.albedoColor = B.Color3.FromHexString('#7a5318').toLinearSpace(); m.metallic = 0.65; m.roughness = 0.05; m.alpha = 0.72; m.backFaceCulling = false; m.clearCoat.isEnabled = true; }
  return {
    ...coat(s),
    edge: s.mat('#4c555d', 0.4, 0.5), hot: s.mat('#5b5450', 0.95, 0.3), black: s.mat('#0a0c0f', 0.1, 0.9), metal: s.mat('#c4cbd1', 0.85, 0.3), white: s.mat('#a9b0b6', 0.2, 0.5),
    tyre: s.mat('#14171a', 0.05, 0.85), lit: s.mat('#66f0b6', 0, 1, 2),
  };
}
// The hot core and exhaust plume of one engine. It points along -z.
function flame(s, w, parent, [x, y, z], r, len, big, rings = true) {
  const cast = s.casting; s.casting = false;
  const core = new B.PBRMaterial('core', s.scene); core.albedoColor = B.Color3.Black(); core.emissiveColor = B.Color3.FromHexString(big ? '#ff8a3a' : '#a8401a').toLinearSpace(); core.backFaceCulling = false;
  s.put(B.MeshBuilder.CreateDisc('d', { radius: r * 0.9, tessellation: 28 }, s.scene), parent, core, [x, y, z + 0.15]);
  if (rings) for (const q of [0.45, 0.75]) s.put(s.ring(r * 2 * q, 0.02, 28), parent, s.mat('#0a0c0f', 0.1, 0.9), [x, y, z + 0.13], [Math.PI / 2, 0, 0]);
  const layers = [['#5f8dff', 0.8, len], ['#cfe2ff', 0.42, len * 0.56]].map(([c, wd, l]) => { const fm = new B.StandardMaterial('flame', s.scene); fm.disableLighting = true; fm.emissiveColor = B.Color3.FromHexString(c); fm.alpha = 0; fm.alphaMode = B.Engine.ALPHA_ADD; fm.backFaceCulling = false; const cone = s.cyl(l, 0.01, r * 2 * wd, 28); cone.moves = true; cone.setPivotPoint(V(0, -l / 2, 0)); s.put(cone, parent, fm, [x, y + l / 2, z], [-Math.PI / 2, 0, 0]); return { cone, fm }; });
  w.flames.push({ layers, core, big }); s.casting = cast;
}
// Wheels touch the floor at y = -1.62.
function gear(s, j, m, legs) {
  for (const [x, z, r, top = -0.27, twin] of legs) {
    const k = Math.sign(x), wheels = !k ? [0.11, -0.11] : twin ? [0.16, -0.16] : [0.13 * k], h = top + 1.42;
    s.put(s.cyl(h, 0.12), j, m.white, [x, top - h / 2, z]); s.put(s.cyl(0.5, 0.07), j, m.metal, [x, -1.3, z]); s.put(s.cyl(0.95, 0.05), j, m.white, [x, -0.78, z + 0.32], [0.62, 0, 0]);
    for (const o of wheels) { s.put(s.cyl(k ? 0.24 : 0.13, r * 2, r * 2, 32), j, m.tyre, [x + o, -1.62 + r, z], [0, 0, Math.PI / 2]); s.put(s.cyl((k ? 0.24 : 0.13) + 0.02, r * 1.1, r * 1.1, 24), j, m.white, [x + o, -1.62 + r, z], [0, 0, Math.PI / 2]); }
    if (top > -0.5) s.put(s.box(0.03, 0.55, k ? 1.3 : 0.9), j, m.white, [x + (k ? k * 0.42 : 0.3), -0.7, z], [0, 0, k * 0.25]);
  }
}
function missile(s, j, m, [x, y, z], q = 1) {
  const n = new B.TransformNode('missile', s.scene); n.parent = j; n.position.set(x, y, z); n.scaling.setAll(q);
  s.put(s.cyl(2.5, 0.15, 0.15, 20), n, m.white, null, [Math.PI / 2, 0, 0]); s.put(s.cyl(0.42, 0.01, 0.15, 20), n, s.mat('#2c3238', 0.5, 0.25), [0, 0, 1.46], [Math.PI / 2, 0, 0]); s.put(s.cyl(0.07, 0.156, 0.156, 20), n, m.trim, [0, 0, 0.8], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) for (const [fz, len] of [[-1.05, 0.2], [0.35, 0.13]]) { const a = i * 1.5708 + 0.785; s.put(s.box(len, 0.015, 0.24), n, m.edge, [(0.07 + len / 2) * Math.cos(a), (0.07 + len / 2) * Math.sin(a), fz], [0, 0, a]); }
  s.put(s.box(0.09, 0.26, 1.1), n, m.edge, [0, 0.19, -0.1]);
}
function tank(s, j, m, [x, y, z], q = 1) {
  const r2 = smooth([[1.9, 0.01], [1.3, 0.2], [0.3, 0.29], [-1.2, 0.27], [-2.3, 0.02]], 22);
  s.put(sheet(s, r2.map(([dz, r]) => Array.from({ length: 21 }, (_, i) => V(x + q * r * Math.cos(i * 0.31416), y + q * r * Math.sin(i * 0.31416), z + q * dz)))), j, m.belly); s.put(s.box(0.1, 0.36, 1.2 * q), j, m.edge, [x, y + 0.3, z]);
}
const sensorBall = (s, j, p, d = 0.17) => { const e = s.put(B.MeshBuilder.CreatePolyhedron('eots', { type: 2, size: d }, s.scene), j, s.mat('#6b4a12', 0.95, 0.04), p); e.scaling.y = 0.8; };
const lamps = (s, j, x, y, z) => { for (const [k, c] of [[1, '#ff4b4b'], [-1, '#4bff8a']]) s.put(s.ball(0.07, 8), j, s.mat(c, 0, 1, 3), [k * x, y, z]); };
const canopy = (s, j, m, rows, base, bows) => {
  const can = smooth(rows, 26); s.put(sheet(s, can.map((r) => arch(r, 16, base))), j, s.glass);
  for (const b of bows) s.put(tube(s, arch(can[b], 16, base).map((p) => p.asArray()), Array(17).fill(0.022), 8), j, m.edge);
};

export function fighter(s, j, w) {
  const g = s.gear, m = kit(s), { skin, belly, second, edge, black, trim, metal } = m;
  // Body rows: z, half width at the chine, top, bottom, chine height, top fullness
  bodyShell(s, j, skin, belly, [[6.3, 0.015, 0.01, -0.01, 0, 1.3], [5.6, 0.2, 0.14, -0.09, 0.01, 1.4], [4.6, 0.42, 0.29, -0.2, 0.02, 1.5], [3.4, 0.62, 0.42, -0.32, 0.03, 1.6], [2.2, 0.95, 0.5, -0.42, 0.03, 1.35], [1.0, 1.5, 0.55, -0.5, 0.02, 1.15], [-0.4, 1.85, 0.56, -0.5, 0.01, 1.15], [-1.9, 1.85, 0.52, -0.46, 0, 1.2], [-3.2, 1.6, 0.42, -0.36, 0, 1.3], [-4.3, 1.28, 0.3, -0.26, 0, 1.6], [-4.9, 1.12, 0.22, -0.2, 0, 1.8]]);
  canopy(s, j, m, [[4.35, 0.02, 0.28], [3.9, 0.2, 0.5], [3.2, 0.32, 0.76], [2.4, 0.36, 0.86], [1.5, 0.31, 0.8], [0.7, 0.2, 0.68], [0.0, 0.04, 0.55]], 0.28, [13]);
  s.put(s.box(0.4, 0.2, 2.1), j, black, [0, 0.42, 2.4]); s.put(s.box(0.26, 0.5, 0.12), j, s.mat('#2b3138', 0.2, 0.7), [0, 0.52, 1.75], [-0.25, 0, 0]);
  // Raked intakes under the chines
  for (const k of [1, -1]) {
    const lip = (o, z) => [[0.62, -0.02], [1.32, 0.0], [1.2, -0.46], [0.66, -0.52]].map(([x, y]) => V(k * (0.95 + (x - 0.95) * o), -0.25 + (y + 0.25) * o, z + y * 0.7));
    const loop = (p) => [...p, p[0]];
    s.put(sheet(s, [loop(lip(1.1, 2.35)), loop(lip(1.08, 1.2)), loop(lip(1.0, -0.4))]), j, belly); s.put(sheet(s, [loop(lip(1.1, 2.35)), loop(lip(0.88, 2.3)), loop(lip(0.86, 1.4))]), j, edge);
    s.put(s.faces(lip(0.88, 1.9).map((p) => p.asArray()), [[0, 1, 2], [0, 2, 3]]), j, black);
  }
  pair(s, j, skin, [1.45, 0.02, 0.9], [1.5, 0.0, -3.3], [5.1, -0.06, -2.15], [5.1, -0.06, -2.95], 0.3, 0.06);
  pair(s, j, second, [1.6, 0.02, 0.84], [1.6, 0.02, 0.62], [5.12, -0.06, -2.1], [5.12, -0.06, -2.24], 0.07, 0.03);
  pair(s, j, second, [2.3, 0.0, -2.72], [2.3, -0.02, -3.27], [4.3, -0.04, -2.62], [4.3, -0.05, -3.02], 0.1, 0.05);
  pair(s, j, skin, [1.12, 0.02, -3.5], [1.12, 0.02, -5.1], [3.0, -0.04, -5.0], [3.0, -0.04, -5.65], 0.13, 0.04);
  pair(s, j, second, [0.98, 0.3, -2.2], [1.02, 0.24, -4.2], [1.95, 1.85, -3.9], [1.95, 1.85, -4.75], 0.16, 0.05);
  pair(s, j, trim, [1.84, 1.68, -3.68], [1.84, 1.68, -4.72], [1.96, 1.87, -3.92], [1.96, 1.87, -4.77], 0.075, 0.055);
  const big = g.has('air-engines');
  for (const k of [1, -1]) {
    const x = k * 0.56, r = big ? 0.42 : 0.35;
    s.put(s.cyl(0.9, r * 2, 0.94, 32), j, edge, [x, 0.03, -4.85], [-Math.PI / 2, 0, 0]);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; s.put(s.box(r * 0.36, 0.035, 0.52), j, i % 2 ? m.hot : s.mat('#6d6058', 0.95, 0.35), [x + (r - 0.03) * Math.cos(a), 0.03 + (r - 0.03) * Math.sin(a), -5.45], [0, 0, a + Math.PI / 2]); }
    if (big) s.put(s.ring(r * 2.05, 0.05, 40), j, metal, [x, 0.03, -5.22], [Math.PI / 2, 0, 0]);
    flame(s, w, j, [x, 0.03, -5.5], r, 3.2, big);
  }
  gear(s, j, m, [[0, 3.1, 0.25], [1.25, -1.5, 0.37], [-1.25, -1.5, 0.37]]); lamps(s, j, 5.13, -0.05, -2.5);
  if (g.has('air-tanks')) for (const k of [1, -1]) tank(s, j, m, [k * 2.7, -0.52, -0.9]);
  if (g.has('air-avionics')) {
    s.put(sheet(s, smooth([[0.3, 0.02, 0.56], [-0.5, 0.17, 0.74], [-1.8, 0.16, 0.72], [-3.1, 0.03, 0.5]], 20).map((r) => arch(r, 12))), j, second);
    s.put(s.cyl(1.1, 0.015, 0.05), j, metal, [0, 0, 6.75], [Math.PI / 2, 0, 0]);
    for (const x of [-0.13, 0, 0.13]) s.put(s.box(0.1, 0.09, 0.02), j, m.lit, [x, 0.57, 3.2], [-0.4, 0, 0]);
    for (const k of [1, -1]) s.put(s.box(0.5, 0.012, 0.06), j, s.mat('#a5ffd8', 0, 1, 1.6), [k * 0.42, 0.2, 4.35], [0, k * -0.2, k * -0.45]);
  }
  if (g.has('air-targeting')) { sensorBall(s, j, [0, -0.27, 4.2]); for (const k of [1, -1]) missile(s, j, m, [k * 3.75, -0.36, -1.5]); }
}

export function helicopter(s, j, w) {
  const g = s.gear, m = kit(s), { skin, belly, second, edge, black, trim, metal } = m, big = g.has('air-engines');
  bodyShell(s, j, skin, belly, [[3.75, 0.03, 0.03, -0.12, -0.05, 1.6], [3.3, 0.3, 0.16, -0.36, -0.06, 1.7], [2.4, 0.56, 0.36, -0.6, -0.05, 1.7], [1.2, 0.72, 0.6, -0.72, -0.02, 1.5], [0, 0.78, 0.74, -0.72, 0.02, 1.5], [-1.2, 0.7, 0.72, -0.56, 0.08, 1.5], [-2.3, 0.42, 0.55, -0.16, 0.18, 1.6], [-3.6, 0.23, 0.46, 0.04, 0.24, 1.8], [-5.0, 0.17, 0.42, 0.1, 0.26, 1.9], [-5.7, 0.1, 0.4, 0.14, 0.27, 2]]);
  canopy(s, j, m, [[3.1, 0.04, 0.1], [2.75, 0.32, 0.42], [2.2, 0.45, 0.74], [1.6, 0.5, 0.98], [1.0, 0.5, 1.1], [0.5, 0.42, 1.0], [0.1, 0.2, 0.8]], 0.08, [9, 16]);
  for (const [z, y] of [[2.1, 0.2], [1.1, 0.42]]) { s.put(s.box(0.6, 0.24, 0.8), j, black, [0, y, z]); s.put(s.box(0.32, 0.5, 0.12), j, s.mat('#2b3138', 0.2, 0.7), [0, y + 0.22, z - 0.3], [-0.2, 0, 0]); }
  // Engines beside the mast, then the rotor
  for (const k of [1, -1]) {
    const x = k * 0.62, q = big ? 1.25 : 1;
    s.put(tube(s, [[x, 0.74, 0.55], [x, 0.78, 0], [x, 0.76, -0.9], [k * 0.7, 0.72, -1.5]], [0.21 * q, 0.27 * q, 0.25 * q, 0.17 * q], 22), j, second);
    s.put(s.ring(0.42 * q, 0.05, 28), j, edge, [x, 0.74, 0.56], [Math.PI / 2, 0, 0]); s.put(s.ball(0.3 * q, 20), j, black, [x, 0.74, 0.52]);
    s.put(s.cyl(0.35, 0.3 * q, 0.36 * q, 24), j, m.hot, [k * 0.71, 0.72, -1.6], [-Math.PI / 2, 0, 0]);
    flame(s, w, j, [k * 0.72, 0.72, -1.8], 0.14 * q, 1.1, big, false);
  }
  s.put(sheet(s, smooth([[0.7, 0.03, 0.7], [0.3, 0.28, 1.02], [-0.5, 0.32, 1.08], [-1.5, 0.2, 0.9], [-2.3, 0.04, 0.6]], 18).map((r) => arch(r, 14, 0.6))), j, second);
  s.put(s.cyl(0.62, 0.15, 0.24), j, metal, [0, 1.28, -0.3]);
  const rotor = (w.rotor = new B.TransformNode('rotor', s.scene)); rotor.parent = j; rotor.position.set(0, 1.58, -0.3);
  s.put(s.cyl(0.16, 0.34, 0.46, 28), rotor, metal); s.put(s.cyl(0.05, 0.62, 0.62, 28), rotor, edge, [0, -0.06, 0]);
  for (let i = 0; i < 5; i++) {
    const arm = new B.TransformNode('arm', s.scene); arm.parent = rotor; arm.rotation.y = i * 1.25664 + 0.35;
    s.put(s.box(0.62, 0.07, 0.13), arm, metal, [0.45, 0, 0]);
    s.put(foil(s, [0.7, 0, 0.17], [0.7, 0.02, -0.19], [4.35, -0.07, 0.17], [4.35, -0.05, -0.19], 0.2, 0.12), arm, black);
    s.put(foil(s, [4.35, -0.07, 0.17], [4.35, -0.05, -0.19], [4.8, -0.11, -0.12], [4.8, -0.1, -0.27], 0.12, 0.06), arm, trim);
  }
  // Tail: a swept fin with an enclosed fan
  s.put(foil(s, [0, 0.3, -4.7], [0, 0.3, -6.1], [0, 1.75, -6.0], [0, 1.75, -6.6], 0.5, 0.25), j, second); s.put(foil(s, [0, 1.55, -5.84], [0, 1.55, -6.54], [0, 1.77, -6.02], [0, 1.77, -6.61], 0.3, 0.24), j, trim);
  s.put(s.ring(1.12, 0.17, 44), j, second, [0, 0.42, -5.75], [0, 0, Math.PI / 2]); s.put(s.cyl(0.1, 0.98, 0.98, 36), j, black, [0, 0.42, -5.75], [0, 0, Math.PI / 2]);
  const fan = (w.fan = new B.TransformNode('fan', s.scene)); fan.parent = j; fan.position.set(0.07, 0.42, -5.75);
  for (let i = 0; i < 9; i++) { const a = i * 0.69813; s.put(s.box(0.03, 0.36, 0.09), fan, metal, [0, 0.28 * Math.cos(a), 0.28 * Math.sin(a)], [a, 0, 0]); } s.put(s.cyl(0.06, 0.2), fan, edge, null, [0, 0, Math.PI / 2]);
  pair(s, j, skin, [0.14, 0.32, -4.3], [0.14, 0.32, -4.95], [1.35, 0.32, -4.6], [1.35, 0.32, -5.0], 0.26, 0.16); pair(s, j, trim, [1.33, 0.32, -4.58], [1.33, 0.32, -5.0], [1.4, 0.5, -4.7], [1.4, 0.5, -5.04], 0.16, 0.1);
  pair(s, j, skin, [0.6, -0.02, 0.35], [0.6, -0.02, -0.75], [2.35, -0.2, 0.05], [2.35, -0.2, -0.65], 0.45, 0.28);
  gear(s, j, m, [[0, 2.45, 0.22, -0.52], [1.0, -0.9, 0.3, -0.55], [-1.0, -0.9, 0.3, -0.55]]); for (const k of [1, -1]) s.put(tube(s, [[k * 0.55, -0.42, -0.8], [k * 0.8, -0.5, -0.88], [k * 1.0, -0.6, -0.9]], [0.08, 0.075, 0.07], 12), j, m.white);
  lamps(s, j, 2.38, -0.18, -0.3);
  for (const r of [rotor, fan]) { s.fuse(r); r.getChildMeshes().forEach((q) => { q.moves = true; }); }
  if (g.has('air-tanks')) for (const k of [1, -1]) tank(s, j, m, [k * 1.42, -0.62, -0.15], 0.62);
  if (g.has('air-avionics')) {
    s.put(s.cyl(0.2, 0.12), j, metal, [0, 1.76, -0.3]); s.put(s.ball(0.66, 28), j, edge, [0, 2.0, -0.3]).scaling.y = 0.62; s.put(s.ring(0.62, 0.025, 40), j, m.lit, [0, 1.98, -0.3]);
    s.put(s.cyl(0.9, 0.015, 0.045), j, metal, [0.12, -0.08, 4.1], [Math.PI / 2, 0, 0]);
    for (const [z, y] of [[2.45, 0.4], [1.45, 0.64]]) for (const x of [-0.13, 0.13]) s.put(s.box(0.2, 0.13, 0.02), j, m.lit, [x, y, z], [-0.3, 0, 0]);
  }
  if (g.has('air-targeting')) { s.put(s.cyl(0.16, 0.26), j, edge, [0, -0.46, 3.05]); sensorBall(s, j, [0, -0.62, 3.05], 0.16); for (const k of [1, -1]) for (const o of [-0.14, 0.14]) missile(s, j, m, [k * 2.1 + o, -0.5, -0.25], 0.55); }
}

export function bomber(s, j, w) {
  const g = s.gear, m = kit(s), { skin, belly, second, edge, black, trim, metal } = m, big = g.has('air-engines'), H = 6.6;
  const front = (x) => 4.4 - 0.74 * (Math.sqrt(x * x + 0.16) - 0.4), back = (x) => { const a = Math.abs(x); return a < 2.7 ? -2.9 + (a / 2.7) * 2.2 : -0.7 - ((a - 2.7) / (H - 2.7)) * 1.2; };
  const prof = (c) => 10 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4);
  const thick = (x, up) => { const q = 1 - Math.abs(x) / H; return up ? 0.05 + 0.26 * q + 0.56 * Math.exp(-((x / 1.15) ** 2)) : 0.05 + 0.2 * q + 0.24 * Math.exp(-((x / 1.7) ** 2)); };
  const at = (x, c, up = true, lift = 0) => V(x, (up ? 1 : -1) * (thick(x, up) * prof(c) + lift), front(x) + (back(x) - front(x)) * c);
  const over = (x, z) => thick(x, true) * prof(Math.min(1, Math.max(0, (front(x) - z) / (front(x) - back(x)))));
  const xs = [...Array.from({ length: 23 }, (_, i) => (i / 22) * 2.7), ...Array.from({ length: 16 }, (_, i) => 2.7 + ((i + 1) / 16) * (H - 2.7))], all = [...xs.slice(1).map((x) => -x).reverse(), ...xs], cs = Array.from({ length: 25 }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / 24));
  s.put(sheet(s, all.map((x) => cs.map((c) => at(x, c)))), j, skin); s.put(sheet(s, all.map((x) => cs.map((c) => at(x, c, false)))), j, belly);
  const patch = (x0, x1, c0, c1, mat, lift = 0.012, up = true) => s.put(sheet(s, Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (_, q) => at(x0 + ((x1 - x0) * i) / 8, c0 + ((c1 - c0) * q) / 8, up, lift)))), j, mat);
  // Cockpit windows, control surfaces and wingtip bands
  for (const k of [1, -1]) {
    patch(k * 0.03, k * 0.36, 0.085, 0.15, s.glass); patch(k * 0.41, k * 0.72, 0.09, 0.15, s.glass); patch(k * 0.03, k * 0.72, 0.082, 0.153, black, 0.006);
    patch(k * 3.0, k * 4.4, 0.85, 0.99, second, 0.006); patch(k * 4.5, k * 6.1, 0.82, 0.99, second, 0.006); patch(k * 6.3, k * 6.58, 0.02, 0.98, trim, 0.006);
    // Engines sit on top, with raised intakes and flat exhausts
    const cx = k * 1.55, hi = big ? 0.46 : 0.34, wd = big ? 0.58 : 0.5, zs = [2.05, 1.7, 1.1, 0.4, -0.3, -0.9, -1.3], up = [0.8, 1, 1.05, 0.95, 0.7, 0.35, 0.05];
    s.put(sheet(s, zs.map((z, i) => Array.from({ length: 19 }, (_, q) => { const a = (Math.PI * q) / 18, x = cx + wd * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7; return V(x, over(x, z) - 0.03 + hi * up[i] * Math.sin(a) ** 0.8, z + 0.12 * Math.sin(a)); }))), j, second);
    s.put(sheet(s, [0, 1].map((e) => Array.from({ length: 19 }, (_, q) => { const a = (Math.PI * q) / 18, x = cx + (wd - 0.05) * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7; return V(x, over(x, 1.95) - 0.03 + e * (hi * 0.8 - 0.05) * Math.sin(a) ** 0.8, 1.95); }))), j, black);
    patch(cx - 0.42, cx + 0.42, 0.8, 0.97, m.hot, 0.012); patch(cx - 0.34, cx + 0.34, 0.83, 0.93, big ? s.mat('#ff8a3a', 0, 1, 1.1) : black, 0.02);
    const slot = new B.TransformNode('slot', s.scene); slot.parent = j; slot.position.set(cx, 0.1, back(1.55) + 0.05); slot.scaling.set(1.9, 0.4, 1); flame(s, w, slot, [0, 0, 0], big ? 0.24 : 0.18, 2.4, big, false);
  }
  // Weapon bay doors
  for (const k of [1, -1]) patch(k * 0.05, k * 0.75, 0.38, 0.72, edge, 0.008, false);
  gear(s, j, m, [[0, 3.0, 0.27, -0.3], [1.9, -0.1, 0.36, -0.2, true], [-1.9, -0.1, 0.36, -0.2, true]]); lamps(s, j, 6.62, 0, -0.9);
  if (g.has('air-tanks')) for (const k of [1, -1]) tank(s, j, m, [k * 3.2, -0.62, 0.6], 0.85);
  if (g.has('air-avionics')) {
    s.put(s.ball(0.9, 28), j, edge, [0, 0.84, 0.9]).scaling.set(0.62, 0.34, 1.5); s.put(s.cyl(0.9, 0.015, 0.05), j, metal, [0, 0, 4.8], [Math.PI / 2, 0, 0]);
    for (const k of [1, -1]) { patch(k * 0.8, k * 2.6, 0.02, 0.035, m.lit, 0.012); s.put(s.box(0.2, 0.09, 0.02), j, m.lit, [k * 0.2, 0.62, 3.55], [-0.6, 0, 0]); }
  }
  if (g.has('air-targeting')) { sensorBall(s, j, [0, -0.42, 3.55], 0.2); for (const k of [1, -1]) for (const x of [4.2, 4.9]) missile(s, j, m, [k * x, -0.42, -0.35], 0.8); }
}
