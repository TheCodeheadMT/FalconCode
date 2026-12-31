// The four aircraft. Each one takes the same five upgrades.
import { B, V, arch, bodyShell, decal, foil, hull, node, pair, sheet, skinOf, smooth, tube } from './shapes.js';
import { LIVERY } from './skins.js';

/** The colors in use: the cadet's choice, or the factory color where they have not chosen one. */
export function paintOf(look, camo) {
  const night = look.aircraft === 'helicopter', f = LIVERY[look.livery]?.paint || (camo ? (night ? ['#4a5458', '#20272c'] : ['#7f95a6', '#33475a']) : night ? ['#3f484d', '#2a3136'] : ['#8b949c', '#626c75']);
  return { primary: look.primary || f[0], secondary: look.secondary || f[1], accent: look.accent || f[2] || '#ffc72c' };
}
/** Paint the aircraft. Safe to call on every move of a color picker. */
export function coat(s) {
  const camo = s.gear.has('air-paint'), c = paintOf(s.look, camo), design = LIVERY[s.look.livery];
  const skin = hull(s, 'primary', c.primary, camo || design ? c.secondary : '', design, c.accent), second = hull(s, 'secondary', c.secondary, '');
  const trim = (s.hulls.accent ??= Object.assign(new B.PBRMaterial('hull-accent', s.scene), { metallic: 0.2, roughness: 0.5, backFaceCulling: false, twoSidedLighting: true }));
  trim.albedoColor = B.Color3.FromHexString(c.accent).toLinearSpace();
  return { skin, belly: second, second, trim };
}
export function kit(s) {
  if (!s.glass) { const m = (s.glass = new B.PBRMaterial('glass', s.scene)); m.albedoColor = B.Color3.FromHexString('#7a5318').toLinearSpace(); m.metallic = 0.65; m.roughness = 0.05; m.alpha = 0.72; m.backFaceCulling = false; m.clearCoat.isEnabled = true; }
  return {
    ...coat(s),
    edge: s.mat('#4c555d', 0.4, 0.5, 0, 'metal'), hot: s.mat('#5b5450', 0.95, 0.3, 0, 'metal'), black: s.mat('#0a0c0f', 0.1, 0.9), metal: s.mat('#c4cbd1', 0.85, 0.3, 0, 'metal'), white: s.mat('#a9b0b6', 0.2, 0.5, 0, 'paint'),
    tyre: s.mat('#14171a', 0.05, 0.85, 0, 'leather'), lit: s.mat('#66f0b6', 0, 1, 2),
  };
}
// The hot core and exhaust plume of one engine. It points along -z.
export function flame(s, w, parent, [x, y, z], r, len, big, rings = true) {
  const cast = s.casting; s.casting = false;
  const core = new B.PBRMaterial('core', s.scene); core.albedoColor = B.Color3.Black(); core.emissiveColor = B.Color3.FromHexString(big ? '#ff8a3a' : '#a8401a').toLinearSpace(); core.backFaceCulling = false;
  s.put(B.MeshBuilder.CreateDisc('d', { radius: r * 0.9, tessellation: 28 }, s.scene), parent, core, [x, y, z + 0.15]);
  if (rings) for (const q of [0.45, 0.75]) s.put(s.ring(r * 2 * q, 0.02, 28), parent, s.mat('#0a0c0f', 0.1, 0.9), [x, y, z + 0.13], [Math.PI / 2, 0, 0]);
  const layers = [['#5f8dff', 0.8, len], ['#cfe2ff', 0.42, len * 0.56]].map(([c, wd, l]) => { const fm = new B.StandardMaterial('flame', s.scene); fm.disableLighting = true; fm.emissiveColor = B.Color3.FromHexString(c); fm.alpha = 0; fm.alphaMode = B.Engine.ALPHA_ADD; fm.backFaceCulling = false; const cone = s.cyl(l, 0.01, r * 2 * wd, 28); cone.moves = true; cone.setPivotPoint(V(0, -l / 2, 0)); s.put(cone, parent, fm, [x, y + l / 2, z], [-Math.PI / 2, 0, 0]); return { cone, fm }; });
  w.flames.push({ layers, core, big }); s.casting = cast;
}
// Wheels touch the floor at y = -1.62.
function gear(s, j, m, legs) {
  if (s.wheelsUp) return;
  for (const [x, z, r, top = -0.27, twin] of legs) {
    const k = Math.sign(x), wheels = !k ? [0.11, -0.11] : twin ? [0.16, -0.16] : [0.13 * k], h = top + 1.42;
    s.put(s.cyl(h, 0.12), j, m.white, [x, top - h / 2, z]); s.put(s.cyl(0.5, 0.07), j, m.metal, [x, -1.3, z]); s.put(s.cyl(0.95, 0.05), j, m.white, [x, -0.78, z + 0.32], [0.62, 0, 0]);
    for (const o of wheels) { s.put(s.cyl(k ? 0.24 : 0.13, r * 2, r * 2, 32), j, m.tyre, [x + o, -1.62 + r, z], [0, 0, Math.PI / 2]); s.put(s.cyl((k ? 0.24 : 0.13) + 0.02, r * 1.1, r * 1.1, 24), j, m.white, [x + o, -1.62 + r, z], [0, 0, Math.PI / 2]); }
    if (top > -0.5) s.put(s.box(0.03, 0.55, k ? 1.3 : 0.9), j, m.white, [x + (k ? k * 0.42 : 0.3), -0.7, z], [0, 0, k * 0.25]);
  }
}
export function missile(s, j, m, [x, y, z], q = 1) {
  const n = new B.TransformNode('missile', s.scene); n.parent = j; n.position.set(x, y, z); n.scaling.setAll(q);
  s.put(s.cyl(2.5, 0.15, 0.15, 20), n, m.white, null, [Math.PI / 2, 0, 0]); s.put(s.cyl(0.42, 0.01, 0.15, 20), n, s.mat('#2c3238', 0.5, 0.25), [0, 0, 1.46], [Math.PI / 2, 0, 0]); s.put(s.cyl(0.07, 0.156, 0.156, 20), n, m.trim, [0, 0, 0.8], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) for (const [fz, len] of [[-1.05, 0.2], [0.35, 0.13]]) { const a = i * 1.5708 + 0.785; s.put(s.box(len, 0.015, 0.24), n, m.edge, [(0.07 + len / 2) * Math.cos(a), (0.07 + len / 2) * Math.sin(a), fz], [0, 0, a]); }
  s.put(s.box(0.09, 0.26, 1.1), n, m.edge, [0, 0.19, -0.1]);
}
export function tank(s, j, m, [x, y, z], q = 1) {
  const r2 = smooth([[1.9, 0.01], [1.3, 0.2], [0.3, 0.29], [-1.2, 0.27], [-2.3, 0.02]], 22);
  s.put(sheet(s, r2.map(([dz, r]) => Array.from({ length: 21 }, (_, i) => V(x + q * r * Math.cos(i * 0.31416), y + q * r * Math.sin(i * 0.31416), z + q * dz)))), j, m.belly); s.put(s.box(0.1, 0.36, 1.2 * q), j, m.edge, [x, y + 0.3, z]);
}
export const sensorBall = (s, j, p, d = 0.17) => { const e = s.put(B.MeshBuilder.CreatePolyhedron('eots', { type: 2, size: d }, s.scene), j, s.mat('#6b4a12', 0.95, 0.04), p); e.scaling.y = 0.8; };
export const lamps = (s, j, x, y, z) => { for (const [k, c] of [[1, '#ff4b4b'], [-1, '#4bff8a']]) s.put(s.ball(0.07, 8), j, s.mat(c, 0, 1, 3), [k * x, y, z]); };
const canopy = (s, j, m, rows, base, bows) => {
  const can = smooth(rows, 26); s.put(sheet(s, can.map((r) => arch(r, 16, base))), j, s.glass);
  for (const b of bows) s.put(tube(s, arch(can[b], 16, base).map((p) => p.asArray()), Array(17).fill(0.022), 8), j, m.edge);
};

// A window: dark backing, then glass just above it.
const pane = (s, j, at, ...box) => { decal(s, j, s.mat('#0a0c0f', 0.1, 0.9), at, ...box, 0.024); decal(s, j, s.glass, at, ...box, 0.04); };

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
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; s.put(s.box(r * 0.36, 0.035, 0.52), j, i % 2 ? m.hot : s.mat('#6d6058', 0.95, 0.35, 0, 'metal'), [x + (r - 0.03) * Math.cos(a), 0.03 + (r - 0.03) * Math.sin(a), -5.45], [0, 0, a + Math.PI / 2]); }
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
  // A special operations helicopter: big cabin, open side doors, refueling probe, nose radar and shielded exhausts.
  const g = s.gear, m = kit(s), { skin, belly, second, edge, black, trim, metal } = m, big = g.has('air-engines');
  const body = [[4.0, 0.05, -0.28, -0.42, -0.35, 2], [3.75, 0.36, -0.08, -0.66, -0.34, 2.2], [3.1, 0.66, 0.3, -0.84, -0.28, 2.4], [2.3, 0.8, 0.72, -0.9, -0.2, 2.6], [1.4, 0.84, 0.8, -0.92, -0.15, 2.6], [0, 0.84, 0.8, -0.92, -0.12, 2.6], [-1.3, 0.8, 0.78, -0.86, -0.05, 2.6], [-2.3, 0.5, 0.72, -0.3, 0.2, 2.2], [-3.4, 0.27, 0.6, 0.1, 0.34, 2], [-5.0, 0.2, 0.54, 0.2, 0.37, 2], [-5.7, 0.13, 0.52, 0.26, 0.39, 2]], at = skinOf(body);
  bodyShell(s, j, skin, belly, body);
  const red = s.mat('#ff4a3d', 0, 1, 1.5);
  for (const k of [0, 1]) {
    const a = (x) => (k ? Math.PI - x : x), side = k ? -1 : 1;
    pane(s, j, at, 3.3, 2.42, a(0.72), a(1.5)); pane(s, j, at, 2.6, 1.85, a(0.12), a(0.62)); pane(s, j, at, 3.6, 3.25, a(-0.55), a(-0.2));
    // The open door, with dim red light inside
    decal(s, j, edge, at, 1.32, -0.62, a(-0.62), a(0.52), 0.02); decal(s, j, black, at, 1.22, -0.52, a(-0.52), a(0.44), 0.032);
    s.put(s.box(0.03, 0.05, 1.3), j, red, [side * 0.8, 0.4, 0.35]); s.put(s.box(0.05, 0.05, 3.1), j, metal, [side * 0.8, 0.56, -0.35]); s.put(s.box(0.06, 1.0, 1.25), j, second, [side * 0.87, -0.06, -1.2]); s.put(s.box(0.02, 0.36, 0.5), j, s.glass, [side * 0.905, 0.16, -1.2]);
    s.put(s.box(0.16, 0.05, 1.7), j, edge, [side * 0.88, -0.72, 0.35]);
  }
  // Rescue hoist above the right door, refueling probe on the left
  s.put(s.cyl(0.42, 0.2), j, metal, [0.98, 0.72, 0.55], [Math.PI / 2, 0, 0]); s.put(s.box(0.36, 0.08, 0.12), j, edge, [0.84, 0.78, 0.55]);
  s.put(tube(s, [[-0.72, -0.62, 1.7], [-0.76, -0.62, 3.2], [-0.72, -0.56, 5.0]], [0.085, 0.07, 0.05], 16), j, second); s.put(s.cyl(0.3, 0.07, 0.13), j, metal, [-0.72, -0.555, 5.12], [Math.PI / 2, 0, 0]);
  s.put(s.ball(0.5, 24), j, black, [0.34, -0.1, 3.62]).scaling.z = 1.25;
  // Engines, with boxes that hide the hot exhaust
  for (const k of [1, -1]) {
    const x = k * 0.56, q = big ? 1.22 : 1;
    s.put(tube(s, [[x, 0.96, 0.95], [x, 1.0, 0.3], [x, 0.98, -0.7], [k * 0.66, 0.94, -1.25]], [0.2 * q, 0.27 * q, 0.26 * q, 0.2 * q], 22), j, second);
    s.put(s.ring(0.4 * q, 0.05, 28), j, edge, [x, 0.96, 0.97], [Math.PI / 2, 0, 0]); s.put(s.ball(0.3 * q, 20), j, black, [x, 0.96, 0.92]);
    s.put(s.box(0.44 * q, 0.4 * q, 0.95), j, edge, [k * 0.76, 0.95, -1.6], [0, k * -0.22, 0]); for (let i = 0; i < 4; i++) s.put(s.box(0.03, 0.3 * q, 0.14), j, m.hot, [k * (0.96 + 0.07 * q - i * 0.035), 0.95, -1.3 - i * 0.2], [0, k * -0.7, 0]);
    flame(s, w, j, [k * 0.88, 0.95, -2.08], 0.15 * q, 1.0, big, false);
  }
  s.put(sheet(s, smooth([[1.1, 0.03, 0.8], [0.6, 0.3, 1.14], [-0.4, 0.36, 1.22], [-1.6, 0.26, 1.06], [-2.7, 0.04, 0.66]], 18).map((r) => arch(r, 14, 0.66))), j, second);
  s.put(s.cyl(0.6, 0.15, 0.26), j, metal, [0, 1.42, -0.3]);
  const rotor = (w.rotor = new B.TransformNode('rotor', s.scene)); rotor.parent = j; rotor.position.set(0, 1.74, -0.3);
  s.put(s.cyl(0.16, 0.34, 0.46, 28), rotor, metal); s.put(s.cyl(0.05, 0.62, 0.62, 28), rotor, edge, [0, -0.06, 0]);
  for (let i = 0; i < 5; i++) {
    const arm = new B.TransformNode('arm', s.scene); arm.parent = rotor; arm.rotation.y = i * 1.25664 + 0.35;
    s.put(s.box(0.62, 0.07, 0.13), arm, metal, [0.45, 0, 0]);
    s.put(foil(s, [0.7, 0, 0.18], [0.7, 0.02, -0.2], [4.6, -0.09, 0.18], [4.6, -0.07, -0.2], 0.2, 0.12), arm, black);
    s.put(foil(s, [4.6, -0.09, 0.18], [4.6, -0.07, -0.2], [5.1, -0.14, -0.12], [5.1, -0.13, -0.28], 0.12, 0.06), arm, trim);
  }
  // Tail: a swept fin with an open rotor near the top
  s.put(foil(s, [0, 0.3, -4.9], [0, 0.3, -6.0], [0, 1.95, -6.1], [0, 1.95, -6.75], 0.5, 0.28), j, second); s.put(foil(s, [0, 1.75, -5.96], [0, 1.75, -6.67], [0, 1.97, -6.11], [0, 1.97, -6.76], 0.31, 0.27), j, trim);
  s.put(s.cyl(0.4, 0.16), j, metal, [0.16, 1.62, -6.32], [0, 0, Math.PI / 2]);
  const fan = (w.fan = new B.TransformNode('fan', s.scene)); fan.parent = j; fan.position.set(0.36, 1.62, -6.32);
  s.put(s.cyl(0.12, 0.22), fan, edge, null, [0, 0, Math.PI / 2]);
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.4; s.put(s.box(0.03, 0.92, 0.13), fan, black, [0, 0.52 * Math.cos(a), 0.52 * Math.sin(a)], [a, 0, 0]); s.put(s.box(0.034, 0.1, 0.135), fan, trim, [0, 0.93 * Math.cos(a), 0.93 * Math.sin(a)], [a, 0, 0]); }
  pair(s, j, skin, [0.1, 0.42, -5.0], [0.1, 0.42, -5.7], [1.5, 0.42, -5.15], [1.5, 0.42, -5.65], 0.26, 0.16); pair(s, j, trim, [1.42, 0.42, -5.14], [1.42, 0.42, -5.66], [1.53, 0.42, -5.16], [1.53, 0.42, -5.64], 0.17, 0.15);
  // Short wings that carry tanks and stores
  pair(s, j, skin, [0.6, 0.5, 0.0], [0.6, 0.5, -0.95], [2.55, 0.3, -0.15], [2.55, 0.3, -0.85], 0.4, 0.26); pair(s, j, trim, [2.48, 0.31, -0.14], [2.48, 0.31, -0.86], [2.58, 0.3, -0.16], [2.58, 0.3, -0.84], 0.27, 0.25);
  gear(s, j, m, [[0, 2.65, 0.22, -0.78], [1.05, -0.9, 0.31, -0.6], [-1.05, -0.9, 0.31, -0.6]]); for (const k of [1, -1]) s.put(tube(s, [[k * 0.6, -0.62, -0.8], [k * 0.85, -0.62, -0.88], [k * 1.07, -0.62, -0.9]], [0.1, 0.09, 0.08], 12), j, m.white);
  lamps(s, j, 2.6, 0.3, -0.5);
  for (const r of [rotor, fan]) { s.fuse(r); r.getChildMeshes().forEach((q) => { q.moves = true; }); }
  if (g.has('air-tanks')) for (const k of [1, -1]) tank(s, j, m, [k * 1.62, -0.12, -0.35], 0.72);
  if (g.has('air-avionics')) {
    s.put(s.cyl(0.2, 0.12), j, metal, [0, 1.92, -0.3]); s.put(s.ball(0.66, 28), j, edge, [0, 2.16, -0.3]).scaling.y = 0.62; s.put(s.ring(0.62, 0.025, 40), j, m.lit, [0, 2.14, -0.3]);
    for (const z of [-3.1, -3.9]) s.put(s.box(0.03, 0.34, 0.22), j, edge, [0, 0.74, z], [-0.3, 0, 0]); for (const k of [1, -1]) s.put(s.box(0.42, 0.14, 0.02), j, m.lit, [k * 0.3, 0.12, 3.02], [-0.5, 0, 0]);
    s.put(s.cyl(0.9, 0.015, 0.045), j, metal, [0, -0.35, 4.35], [Math.PI / 2, 0, 0]);
  }
  if (g.has('air-targeting')) { s.put(s.cyl(0.2, 0.3), j, edge, [0, -0.82, 3.2]); sensorBall(s, j, [0, -1.02, 3.2], 0.18); for (const k of [1, -1]) for (const o of [-0.14, 0.14]) missile(s, j, m, [k * 2.3 + o, 0.02, -0.4], 0.55); }
}

export function airlifter(s, parent, w) {
  // Built at the size below, then scaled up so the wheels still touch the ground.
  const j = new B.TransformNode('lift', s.scene), Q = 1.15; j.parent = parent; j.scaling.setAll(Q); j.position.y = 1.62 * (Q - 1);
  const g = s.gear, m = kit(s), { skin, belly, second, edge, black, trim, metal } = m, big = g.has('air-engines');
  const body = [[5.75, 0.05, -0.5, -0.64, -0.57, 2], [5.66, 0.32, -0.26, -0.88, -0.56, 2], [5.3, 0.56, 0.0, -1.1, -0.52, 2], [4.85, 0.7, 0.24, -1.17, -0.47, 2], [4.4, 0.79, 0.52, -1.21, -0.4, 2], [3.7, 0.85, 0.62, -1.24, -0.34, 2.1], [2, 0.86, 0.64, -1.25, -0.32, 2.1], [0, 0.86, 0.64, -1.25, -0.32, 2.1], [-1.9, 0.86, 0.64, -1.22, -0.3, 2.1], [-3.2, 0.78, 0.63, -0.78, -0.05, 2.1], [-4.5, 0.54, 0.6, -0.18, 0.2, 2], [-5.6, 0.24, 0.53, 0.2, 0.36, 2], [-6.0, 0.05, 0.46, 0.34, 0.4, 2]], at = skinOf(body);
  bodyShell(s, j, skin, belly, body);
  const tip = node(s, j, [0, -0.56 * -0.03, 0.02]); tip.scaling.set(1.03, 1.03, 1); bodyShell(s, tip, edge, edge, body.slice(0, 3));   // the radar cover on the nose
  // Flight deck windows, then the crew door, cabin windows and cargo ramp
  for (let i = 0; i < 6; i++) { const a = 0.62 + i * 0.32; pane(s, j, at, 4.92 - Math.abs(i - 2.5) * 0.05, 4.4, a, a + 0.27); }
  for (const k of [0, 1]) {
    const a = (x) => (k ? Math.PI - x : x); pane(s, j, at, 4.85, 4.42, a(0.22), a(0.54)); pane(s, j, at, 4.3, 3.95, a(0.3), a(0.6)); pane(s, j, at, 4.95, 4.6, a(-0.22), a(0.08));
    decal(s, j, edge, at, 3.7, 3.1, a(-0.85), a(0.2), 0.02); decal(s, j, second, at, 3.67, 3.13, a(-0.82), a(0.17), 0.032); decal(s, j, edge, at, -2.1, -2.75, a(-0.7), a(0.35), 0.02); decal(s, j, second, at, -2.13, -2.72, a(-0.67), a(0.32), 0.032);
    for (const z of [2.6, 1.7, -1.5]) pane(s, j, at, z, z - 0.2, a(0.14), a(0.4)); decal(s, j, trim, at, 3.0, -1.9, a(-0.12), a(-0.04), 0.022);
    // Wheel housings on each side, with two wheels in line
    const x = k ? -1 : 1; s.put(sheet(s, smooth([[1.5, 0.02, 0.02], [1.1, 0.24, 0.26], [0, 0.34, 0.36], [-1.2, 0.3, 0.32], [-2.0, 0.02, 0.02]], 22).map(([z, rx, ry]) => Array.from({ length: 21 }, (_, i) => V(x * 0.84 + rx * Math.cos(i * 0.31416), -0.94 + ry * Math.sin(i * 0.31416), z)))), j, belly);
    for (const z of [0.42, -0.62]) { s.put(s.cyl(0.26, 0.74, 0.74, 32), j, m.tyre, [x * 0.92, -1.25, z], [0, 0, Math.PI / 2]); s.put(s.cyl(0.28, 0.36, 0.36, 24), j, m.white, [x * 0.92, -1.25, z], [0, 0, Math.PI / 2]); }
  }
  decal(s, j, edge, at, -2.9, -2.96, -Math.PI + 0.5, -0.5, 0.02); decal(s, j, edge, at, -4.5, -4.56, -Math.PI + 0.4, -0.4, 0.02);
  for (const o of [0.13, -0.13]) { s.put(s.cyl(0.14, 0.5, 0.5, 32), j, m.tyre, [o, -1.37, 4.0], [0, 0, Math.PI / 2]); s.put(s.cyl(0.15, 0.24, 0.24, 24), j, m.white, [o, -1.37, 4.0], [0, 0, Math.PI / 2]); } s.put(s.cyl(0.5, 0.1), j, metal, [0, -1.15, 4.0]);
  // A long straight wing on top of the body
  s.put(sheet(s, smooth([[1.75, 0.04, 0.6], [1.35, 0.6, 0.8], [0.4, 0.72, 0.9], [-0.7, 0.62, 0.8], [-1.5, 0.05, 0.62]], 18).map((r) => arch(r, 14, 0.5))), j, skin);
  pair(s, j, skin, [0, 0.72, 1.25], [0, 0.72, -0.65], [3.9, 0.76, 1.18], [3.9, 0.76, -0.55], 0.36, 0.3); pair(s, j, skin, [3.9, 0.76, 1.18], [3.9, 0.76, -0.55], [7.7, 0.86, 0.85], [7.7, 0.86, -0.2], 0.3, 0.15);
  pair(s, j, second, [0.9, 0.73, -0.36], [0.9, 0.72, -0.7], [3.85, 0.77, -0.28], [3.85, 0.76, -0.6], 0.13, 0.11); pair(s, j, second, [4.1, 0.78, -0.26], [4.1, 0.77, -0.58], [7.2, 0.855, 0.0], [7.2, 0.85, -0.28], 0.1, 0.07);
  pair(s, j, trim, [7.3, 0.85, 0.89], [7.3, 0.85, -0.15], [7.74, 0.862, 0.85], [7.74, 0.862, -0.2], 0.17, 0.155);
  // Four engines, each turning a six-blade propeller
  w.props = [];
  for (const [x, y] of [[1.95, 0.46], [-1.95, 0.46], [3.95, 0.5], [-3.95, 0.5]]) {
    const q = big ? 1.2 : 1;
    s.put(tube(s, [[x, y, 2.05], [x, y - 0.02, 1.6], [x, y, 0.8], [x, y + 0.08, -0.1], [x, y + 0.14, -0.95]], [0.19 * q, 0.27 * q, 0.28 * q, 0.22 * q, 0.1], 24), j, second);
    s.put(s.ball(0.3 * q, 18), j, black, [x, y - 0.27 * q, 1.86]).scaling.set(1.05, 0.62, 0.5); s.put(s.ring(0.3 * q, 0.045, 28), j, edge, [x, y - 0.27 * q, 1.93], [Math.PI / 2, 0, 0]).scaling.z = 0.62;
    s.put(s.cyl(0.34, 0.17 * q, 0.22 * q, 20), j, m.hot, [x, y - 0.16, -0.62], [-Math.PI / 2 + 0.12, 0, 0]); flame(s, w, j, [x, y - 0.17, -0.82], 0.11 * q, 1.0, big, false);
    const p = new B.TransformNode('prop', s.scene); p.parent = j; p.position.set(x, y, 2.16); p.rotation.z = x * 0.7;
    s.put(s.cyl(0.2, 0.36 * q, 0.38 * q, 28), p, metal, [0, 0, 0], [Math.PI / 2, 0, 0]); s.put(s.cyl(0.34, 0.03, 0.36 * q, 28), p, trim, [0, 0, 0.27], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) {
      const b = new B.TransformNode('blade', s.scene); b.parent = p; b.rotation.z = i * 1.0472;
      s.put(foil(s, [0.12, 0.05, 0.05], [0.12, -0.05, -0.05], [0.55, 0.12, 0.07], [0.55, -0.1, -0.07], 0.12, 0.09), b, black); s.put(foil(s, [0.55, 0.12, 0.07], [0.55, -0.1, -0.07], [0.94, 0.02, 0.05], [0.94, -0.13, -0.04], 0.09, 0.05), b, black); s.put(foil(s, [0.9, 0.032, 0.054], [0.9, -0.128, -0.044], [1.0, -0.03, 0.03], [1.0, -0.13, -0.03], 0.058, 0.04), b, trim);
    }
    s.fuse(p); p.getChildMeshes().forEach((q2) => { q2.moves = true; }); w.props.push(p);
  }
  // A tall tail
  s.put(foil(s, [0, 0.5, -2.7], [0, 0.5, -5.9], [0, 1.15, -4.35], [0, 1.15, -5.95], 0.4, 0.32), j, skin); s.put(foil(s, [0, 1.1, -4.3], [0, 1.1, -5.95], [0, 3.1, -5.15], [0, 3.1, -6.15], 0.32, 0.16), j, second); s.put(foil(s, [0, 2.66, -4.96], [0, 2.66, -6.12], [0, 3.13, -5.16], [0, 3.13, -6.17], 0.21, 0.17), j, trim);
  pair(s, j, skin, [0.1, 0.52, -4.75], [0.1, 0.52, -5.95], [3.1, 0.58, -5.2], [3.1, 0.58, -5.9], 0.26, 0.13); pair(s, j, second, [0.4, 0.53, -5.66], [0.4, 0.52, -5.99], [3.0, 0.585, -5.68], [3.0, 0.58, -5.94], 0.1, 0.07);
  lamps(s, j, 7.76, 0.86, 0.35);
  if (g.has('air-tanks')) for (const k of [1, -1]) tank(s, j, m, [k * 2.95, 0.2, 0.3], 0.82);
  if (g.has('air-avionics')) {
    s.put(s.ball(0.8, 28), j, edge, [0, 0.66, 2.6]).scaling.set(0.8, 0.42, 1.5); s.put(s.cyl(0.8, 0.015, 0.05), j, metal, [0, -0.57, 6.05], [Math.PI / 2, 0, 0]);
    for (const z of [-1.9, -2.4]) s.put(s.box(0.03, 0.4, 0.26), j, edge, [0, 0.8, z], [-0.35, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = 0.66 + i * 0.32; decal(s, j, m.lit, at, 4.5, 4.44, a, a + 0.19, 0.055); }
  }
  if (g.has('air-targeting')) { s.put(s.cyl(0.18, 0.3), j, edge, [0, -1.02, 4.9]); sensorBall(s, j, [0, -1.2, 4.9], 0.17); for (const k of [1, -1]) for (const x of [5.3, 6.1]) missile(s, j, m, [k * x, 0.46, 0.35], 0.72); }
}

export function bomber(s, j, w) {
  const g = s.gear, m = kit(s), { skin, belly, second, edge, black, trim, metal } = m, big = g.has('air-engines'), H = 6.6;
  const front = (x) => 4.4 - 0.74 * (Math.sqrt(x * x + 0.16) - 0.4), SAW = [[0, -2.75], [0.8591, -2.0], [1.7182, -2.75], [3.4313, -1.05], [H, -2.0]], back = (x) => { const a = Math.min(H, Math.abs(x)), i = Math.max(1, SAW.findIndex((q) => a <= q[0])), [x0, z0] = SAW[i - 1], [x1, z1] = SAW[i]; return z0 + ((a - x0) / (x1 - x0)) * (z1 - z0); };   // the sawtooth back edge
  const prof = (c) => 10 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4);
  const thick = (x, up) => { const q = 1 - Math.abs(x) / H; return up ? 0.05 + 0.26 * q + 0.56 * Math.exp(-((x / 1.15) ** 2)) : 0.05 + 0.2 * q + 0.24 * Math.exp(-((x / 1.7) ** 2)); };
  const at = (x, c, up = true, lift = 0) => V(x, (up ? 1 : -1) * (thick(x, up) * prof(c) + lift), front(x) + (back(x) - front(x)) * c);
  const over = (x, z) => thick(x, true) * prof(Math.min(1, Math.max(0, (front(x) - z) / (front(x) - back(x)))));
  const xs = [...Array.from({ length: 23 }, (_, i) => (i / 22) * 2.7), ...Array.from({ length: 16 }, (_, i) => 2.7 + ((i + 1) / 16) * (H - 2.7))], all = [...xs.slice(1).map((x) => -x).reverse(), ...xs], cs = Array.from({ length: 25 }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / 24));
  const wing = (rows) => Object.assign(sheet(s, rows), { turned: true });
  s.put(wing(all.map((x) => cs.map((c) => at(x, c)))), j, skin); s.put(wing(all.map((x) => cs.map((c) => at(x, c, false)))), j, belly);
  const patch = (x0, x1, c0, c1, mat, lift = 0.012, up = true) => s.put(wing(Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (_, q) => at(x0 + ((x1 - x0) * i) / 8, c0 + ((c1 - c0) * q) / 8, up, lift)))), j, mat);
  // Cockpit windows, control surfaces and wingtip bands
  for (const k of [1, -1]) {
    patch(k * 0.03, k * 0.36, 0.085, 0.15, s.glass); patch(k * 0.41, k * 0.72, 0.09, 0.15, s.glass); patch(k * 0.03, k * 0.72, 0.082, 0.153, black, 0.006);
    patch(k * 3.0, k * 4.4, 0.85, 0.99, second, 0.006); patch(k * 4.5, k * 6.1, 0.82, 0.99, second, 0.006); patch(k * 6.3, k * 6.58, 0.02, 0.98, trim, 0.006);
    // Engines sit on top, with raised intakes and flat exhausts
    const cx = k * 1.55, hi = big ? 0.46 : 0.34, wd = big ? 0.58 : 0.5, zs = [2.05, 1.7, 1.1, 0.4, -0.3, -0.9, -1.3], up = [0.8, 1, 1.05, 0.95, 0.7, 0.35, 0.05];
    s.put(sheet(s, zs.map((z, i) => Array.from({ length: 19 }, (_, q) => { const a = (Math.PI * q) / 18, x = cx + wd * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7; return V(x, over(x, z) - 0.03 + hi * up[i] * Math.sin(a) ** 0.8, z + 0.12 * Math.sin(a)); }))), j, second);
    s.put(sheet(s, [0, 1].map((e) => Array.from({ length: 19 }, (_, q) => { const a = (Math.PI * q) / 18, x = cx + (wd - 0.05) * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7; return V(x, over(x, 1.95) - 0.03 + e * (hi * 0.8 - 0.05) * Math.sin(a) ** 0.8, 1.95); }))), j, black);
    patch(cx - 0.42, cx + 0.42, 0.8, 0.97, m.hot, 0.012); patch(cx - 0.34, cx + 0.34, 0.83, 0.93, big ? s.mat('#ff8a3a', 0, 1, 1.1) : black, 0.02);
    const slot = new B.TransformNode('slot', s.scene); slot.parent = j; slot.position.set(cx, 0.03, back(1.55) + 0.1); slot.scaling.set(1.9, 0.22, 1); flame(s, w, slot, [0, 0, 0], big ? 0.24 : 0.18, 2.4, big, false);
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
