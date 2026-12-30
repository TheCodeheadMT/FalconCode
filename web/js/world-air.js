import { drawMission, drawName, drawUnit } from './patches.js';
import { airlifter, bomber, fighter, helicopter } from './aircraft.js';
import * as airfield from './airfield.js';
import { fit } from './upgrades.js';
import { B, V, sheet, smooth, tube } from './shapes.js';
import { BASE, SUIT, decorate, weave } from './skins.js';
export const CRAFT = { fighter, helicopter, bomber, airlifter };
export function build(s) {
  const top = new B.TransformNode('air', s.scene), root = new B.TransformNode('hangar', s.scene), w = { root: top, hall: root }; root.parent = top;
  const floor = B.MeshBuilder.CreateGround('floor', { width: 44, height: 44 }, s.scene), fm = new B.PBRMaterial('floor', s.scene);
  const deck = (g, S = 2048) => {
    const T = BASE[s.look.base] || BASE['']; g.fillStyle = T.floor; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '20,24,28' : '190,200,210'},${Math.random() * 0.03})`; g.beginPath(); g.ellipse(Math.random() * S, Math.random() * S, 20 + Math.random() * 90, 8 + Math.random() * 40, Math.random() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(25,30,36,.5)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo((i * S) / 6, 0); g.lineTo((i * S) / 6, S); g.moveTo(0, (i * S) / 6); g.lineTo(S, (i * S) / 6); g.stroke(); }
    g.fillStyle = T.line; g.fillRect(S / 2 - 6, 0, 12, S);
    g.strokeStyle = '#eef2f5'; g.lineWidth = 7; g.beginPath(); g.arc(S / 2, S / 2, S * 0.175, 0, 6.2832); g.stroke();
    g.strokeStyle = T.trim; g.lineWidth = 20; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(S / 2, S / 2, S * 0.186, i * 1.5708 + 0.5, i * 1.5708 + 1.07); g.stroke(); }
  };
  fm.albedoTexture = s.painted(2048, 2048, deck);
  fm.metallic = 0; fm.roughness = 0.32; floor.material = fm; floor.parent = root; floor.receiveShadows = true;

  const sky = s.painted(1536, 640, (g, W, H) => airfield.paintSky(g, W, H, s.day, 1, s.look.base, 0.78));
  const back = B.MeshBuilder.CreatePlane('sky', { width: 74, height: 31 }, s.scene); back.material = s.flat(sky); back.position.set(0, 10.5, -36); back.rotation.y = Math.PI; back.parent = root;

  const wall = s.mat('#7b868f', 0.1, 0.75), rib = s.mat('#39434d', 0.5, 0.45), trim = Object.assign(new B.PBRMaterial('hall-trim', s.scene), { metallic: 0, roughness: 0.8, emissiveIntensity: 0.9 }), led = s.mat('#f2f7ff', 0, 1, 2.4), dark = s.mat('#1d242c', 0.4, 0.5);
  for (const k of [1, -1]) {
    s.put(s.box(0.4, 12, 44), root, wall, [k * 17, 6, 0]); s.put(s.box(6, 12, 0.6), root, wall, [k * 14.2, 6, -21]); s.put(s.box(0.35, 12, 0.9), root, rib, [k * 11.2, 6, -21]);
    s.put(s.box(0.1, 0.1, 42), root, trim, [k * 16.7, 0.35, 0]); s.put(s.box(0.12, 2.6, 42), root, dark, [k * 16.75, 1.6, 0]);
    for (let z = -17; z <= 17; z += 6.8) {
      for (const [x, y, len, r] of [[16.3, 5, 10, 0], [13.6, 11, 5.8, 1.15], [6, 12.6, 11, 1.46]]) s.put(s.box(0.42, len, 0.42), root, rib, [k * x, y, z], [0, 0, k * r]);
      s.put(s.box(0.08, 3.4, 0.12), root, led, [k * 16.05, 5.2, z + 0.3]);
    }
    // Service carts and a sealed equipment locker
    for (const [z, wd, h] of [[-13, 2.4, 1.5], [-7.5, 1.7, 1.1], [7, 2.2, 1.9]]) { s.put(s.box(1.3, h, wd), root, s.mat('#4b5660', 0.5, 0.4), [k * 15, h / 2 + 0.2, z]); s.put(s.box(1.34, 0.05, wd + 0.04), root, trim, [k * 15, h * 0.72, z]); s.put(s.box(1.4, 0.2, wd + 0.1), root, dark, [k * 15, 0.12, z]); }
  }
  s.put(s.box(29, 2, 0.6), root, wall, [0, 12.2, -21]); s.put(s.box(40, 0.3, 44), root, dark, [0, 13.6, 0]);
  for (const z of [-12, -5, 2, 9]) for (const x of [-6, 0, 6]) for (let i = 0; i < 6; i++) { const a = i * 1.0472; s.put(s.box(1.5, 0.07, 0.1), root, led, [x + 1.3 * Math.cos(a), 12.2, z + 1.3 * Math.sin(a)], [0, -a + Math.PI / 2, 0]); }
  s.fuse(root);
  if (s.high && !s.steps) {
    const mir = w.mirror = new B.MirrorTexture('mirror', 1024, s.scene, false);
    mir.mirrorPlane = new B.Plane(0, -1, 0, 0); mir.adaptiveBlurKernel = 28; mir.level = 0.55; fm.reflectionTexture = mir; w.fixed = root.getChildMeshes().filter((m) => m !== floor);
    w.dull = () => { fm.reflectionTexture = null; fm.environmentIntensity = 0.5; mir.dispose(); w.mirror = null; };
  } else fm.environmentIntensity = 0.5;
  w.tick = (t, dt) => tick(s, t, dt);
  const glow = () => { trim.albedoColor = trim.emissiveColor = B.Color3.FromHexString((BASE[s.look.base] || BASE['']).trim).toLinearSpace(); }; glow();
  w.light = (day) => { airfield.paintSky(sky.getContext(), 1536, 640, day, 1, s.look.base, 0.78); sky.update(); w.field?.sky(day); };
  w.base = s.look.base; w.restyle = () => { if (w.base === s.look.base) return; w.base = s.look.base; glow(); deck(fm.albedoTexture.getContext()); fm.albedoTexture.update(); w.light(s.day); };
  return w;
}

export function dress(s) {
  const w = s.worlds.air; w.jet?.dispose(); w.pilot?.dispose(); w.kit?.dispose(); w.decor?.dispose(); w.restyle(); s.casting = true;
  const out = s.look.aircraft === 'airlifter'; if (out) w.field ??= airfield.build(s, w.root); w.hall.setEnabled(!out); w.field?.root.setEnabled(out);
  const j = (w.jet = new B.TransformNode('jet', s.scene)); j.parent = w.root; j.position.y = 1.62;
  w.flames = []; w.rotor = w.fan = w.props = null; (CRAFT[s.look.aircraft] || fighter)(s, j, w);
  w.pilot = pilot(s); w.pilot.parent = w.root; w.pilot.position.set(3.7, 0, out ? 5.3 : 3.9); w.pilot.rotation.y = 0.35;
  w.kit = new B.TransformNode('kit', s.scene); w.kit.parent = w.root; w.move = fit(s, 'air', w.kit); s.casting = false;
  w.decor = decorate(s, w.root, s.look.base, out);
  s.fuse(j); s.fuse(w.pilot);
  if (w.mirror) w.mirror.renderList = [...w.fixed, ...w.jet.getChildMeshes(), ...w.pilot.getChildMeshes(), ...w.kit.getChildMeshes(), ...w.decor.getChildMeshes()];
}

function cloth(s, hex) {
  s.cloths ??= {}; if (s.cloths[hex]) return s.cloths[hex];
  const m = new B.PBRMaterial('cloth' + hex, s.scene); m.metallic = 0; m.roughness = 0.86;
  if (!s.weave) { s.weave = s.relief(256, (g) => { g.filter = 'blur(3px)'; g.fillStyle = '#888'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},.13)`; g.lineWidth = 4 + Math.random() * 9; g.beginPath(); const y = Math.random() * 256; g.moveTo(-10, y); g.bezierCurveTo(80, y + 30 * Math.random(), 170, y - 40 * Math.random(), 266, y + 10); g.stroke(); } }, 1.6); }
  if (hex[0] !== '#' && hex !== 'camo') m.albedoTexture = s.painted(256, 256, (g) => weave(g, hex));
  else if (hex !== 'camo') m.albedoColor = B.Color3.FromHexString(hex).toLinearSpace();
  else m.albedoTexture = s.painted(256, 256, (g) => { g.fillStyle = '#9a9472'; g.fillRect(0, 0, 256, 256); ['#6b6e4c', '#4d4a35', '#b3a987'].forEach((c, q) => { g.fillStyle = c; for (let i = 0; i < 26; i++) { const x = (i * 97 + q * 53) % 256, y = (i * 61 + q * 119) % 256; g.beginPath(); g.ellipse(x, y, 12 + ((i * 7) % 18), 6 + ((i * 5) % 9), i, 0, 7); g.fill(); } }); });
  m.bumpTexture = s.weave; return (s.cloths[hex] = m);
}

const straight = (points) => points;
/** Put a limb together from points. bend moves the points, so the same limb can run, jump or kneel. */
function leg(s, p, k, { suit, gsuit, boot, band }, bend = straight) {
  const limb = (pts, radii, n, mat) => s.put(tube(s, bend(pts), radii, n), p, mat);
  limb([[k * 0.085, 0.9, 0], [k * 0.105, 0.72, 0.012], [k * 0.115, 0.5, 0.012], [k * 0.12, 0.3, -0.008], [k * 0.125, 0.13, -0.005]], [0.098, 0.093, 0.068, 0.066, 0.052], 20, suit);
  limb([[k * 0.1, 0.8, 0.012], [k * 0.109, 0.68, 0.016], [k * 0.113, 0.58, 0.018]], [0.099, 0.096, 0.082], 20, gsuit); limb([[k * 0.117, 0.42, 0], [k * 0.121, 0.3, -0.01], [k * 0.123, 0.2, -0.008]], [0.071, 0.074, 0.062], 20, gsuit);
  if (band) limb([[k * 0.1155, 0.5, 0.012], [k * 0.1165, 0.465, 0.009]], [0.0745, 0.0745], 20, band);
  limb([[k * 0.125, 0.23, -0.01], [k * 0.126, 0.1, -0.012], [k * 0.128, 0.05, 0.0]], [0.071, 0.066, 0.058], 18, boot); limb([[k * 0.128, 0.045, -0.06], [k * 0.131, 0.05, 0.04], [k * 0.138, 0.045, 0.13], [k * 0.14, 0.035, 0.19]], [0.045, 0.052, 0.05, 0.03], 18, boot);
}
const SUITS = { 'suit-sage': ['#6a7560', '#4b5542'], 'suit-midnight': ['#2b4378', '#18284f'], 'suit-aggressor': ['#25282d', '#a3282a'], 'suit-field': ['camo', '#5d5a42'], opfor: ['#96703f', '#5b3f24'], civilian: ['#4c6f9c', '#77716a'], ...SUIT };
export const fabrics = (s, L) => { const [a, b, v = '#363c42', band] = SUITS[L.suit] || SUITS['suit-sage']; return { suit: cloth(s, a), gsuit: cloth(s, b), vest: cloth(s, v), band: band && s.mat(...band), boot: s.mat('#17191c', 0.1, 0.4) }; };
const pilot = (s) => { const p = torso(s, s.look, s.ident, true); for (const k of [1, -1]) leg(s, p, k, fabrics(s, s.look)); return p; };
export { leg };

/** Everything above the legs. The training sprites leave the arms off and draw them holding a rifle. */
export function torso(s, L, id, arms) {
  const p = new B.TransformNode('pilot', s.scene);
  const { suit, vest, boot, band } = fabrics(s, L), skin = s.mat(L.skin, 0, 0.55), strap = s.mat('#22262a', 0.1, 0.6), clip = s.mat('#c4cbd1', 0.9, 0.3);
  const ring = (rows, n = 30) => sheet(s, smooth(rows, 24).map(([y, rx, rz, z]) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 6.2832, c = Math.cos(t), q = Math.sin(t); return V(rx * Math.sign(c) * Math.abs(c) ** 0.85, y, z + rz * Math.sign(q) * Math.abs(q) ** 0.85); })));
  s.put(ring([[0.84, 0.15, 0.105, 0], [0.93, 0.168, 0.118, 0], [1.05, 0.148, 0.105, 0.005], [1.2, 0.178, 0.122, 0.012], [1.34, 0.196, 0.125, 0.008], [1.42, 0.17, 0.1, -0.005], [1.48, 0.07, 0.066, -0.005]]), p, suit);
  s.put(ring([[1.08, 0.158, 0.118, 0.008], [1.2, 0.187, 0.138, 0.014], [1.33, 0.2, 0.138, 0.01], [1.4, 0.176, 0.112, 0]]), p, vest);
  if (band) s.put(ring([[1.105, 0.168, 0.127, 0.009], [1.14, 0.178, 0.133, 0.011]]), p, band);
  s.put(ring([[0.985, 0.165, 0.121, 0.002], [1.03, 0.159, 0.116, 0.004]]), p, strap); s.put(s.box(0.05, 0.04, 0.02), p, clip, [0, 1.007, 0.122]);
  for (const k of [1, -1]) {
    if (arms) {
      s.put(tube(s, [[k * 0.165, 1.39, -0.005], [k * 0.228, 1.33, -0.008], [k * 0.262, 1.18, -0.012], [k * 0.275, 1.07, 0.01], [k * 0.27, 0.94, 0.06], [k * 0.262, 0.86, 0.09]], [0.07, 0.068, 0.056, 0.05, 0.043, 0.036], 20), p, suit);
      s.put(tube(s, [[k * 0.263, 0.885, 0.083], [k * 0.258, 0.82, 0.108], [k * 0.25, 0.755, 0.125]], [0.042, 0.045, 0.026], 16), p, boot); s.put(tube(s, [[k * 0.245, 0.85, 0.12], [k * 0.225, 0.81, 0.145]], [0.017, 0.013], 10), p, boot);
    }
    s.put(tube(s, [[k * 0.075, 1.43, 0.05], [k * 0.085, 1.36, 0.135], [k * 0.078, 1.2, 0.152], [k * 0.07, 1.06, 0.128]], [0.013, 0.013, 0.013, 0.013], 8), p, strap); s.put(s.box(0.045, 0.03, 0.02), p, clip, [k * 0.082, 1.36, 0.147]);
    s.put(s.box(0.075, 0.1, 0.045), p, vest, [k * 0.115, 1.13, 0.128]);
  }
  s.put(tube(s, [[0, 1.44, -0.005], [0, 1.56, 0.005]], [0.058, 0.055]), p, skin); s.put(s.ball(0.2, 28), p, skin, [0, 1.635, 0.022]).scaling.set(0.86, 1.1, 0.98);
  if (!L.helmet) { s.put(s.ball(0.225, 24), p, s.mat('#2a2019', 0, 0.8), [0, 1.672, -0.012]).scaling.set(0.86, 0.95, 0.98); return p; }
  // Helmet: main shell, ear cups, stripe, visor and rail
  const gloss = s.mat(L.helmet, 0.15, 0.18), accent = s.mat(L.stripe, 0.15, 0.25);
  const cap = (d, mat, pos, sc, cut = 0.62) => { const m = s.put(B.MeshBuilder.CreateSphere('cap', { diameter: d, segments: 40, slice: cut, sideOrientation: B.Mesh.DOUBLESIDE }, s.scene), p, mat, pos); m.scaling.set(...sc); return m; };
  cap(0.292, gloss, [0, 1.672, -0.012], [0.93, 1, 1.08], 0.66).rotation.x = -0.2; cap(0.2955, accent, [0, 1.672, -0.012], [0.17, 1, 1.08], 0.6).rotation.x = -0.2;
  for (const k of [1, -1]) { s.put(s.ball(0.12, 24), p, gloss, [k * 0.117, 1.622, -0.012]).scaling.set(0.4, 1.25, 1); s.put(s.cyl(0.02, 0.05), p, strap, [k * 0.142, 1.63, -0.01], [0, 0, Math.PI / 2]); }
  const visors = { 'visor-smoke': ['#1c232b', 0.8, 0.05, 0], 'visor-gold': ['#f0ad35', 1, 0.08, 0.08], 'visor-aurora': ['#2fd0b0', 0.95, 0.06, 0.25] };
  const vz = s.put(sheet(s, Array.from({ length: 13 }, (_, i) => { const e = 0.42 - i * 0.062; return Array.from({ length: 33 }, (_, q) => { const t = ((q - 16) / 16) * 1.32; return V(0.14 * Math.cos(e) * Math.sin(t), 0.15 * Math.sin(e), 0.162 * Math.cos(e) * Math.cos(t)); }); })), p, s.mat(...(visors[L.visor] || visors['visor-smoke'])), [0, 1.672, -0.008]);
  if (L.visor === 'visor-aurora') { const m = s.put(vz.clone('v2'), p, s.mat('#8b5cff', 0.95, 0.06, 0.3), [0, 1.662, -0.0065]); m.scaling.set(1.003, 0.6, 1.003); }
  s.put(tube(s, Array.from({ length: 9 }, (_, q) => { const t = ((q - 4) / 4) * 1.34; return [0.136 * Math.sin(t), 1.737, -0.008 + 0.152 * Math.cos(t)]; }), Array(9).fill(0.008), 8), p, strap);
  s.put(tube(s, [[0, 1.6, 0.09], [0, 1.588, 0.14], [0, 1.575, 0.175]], [0.052, 0.045, 0.026], 20), p, strap); s.put(s.cyl(0.02, 0.036), p, clip, [0, 1.573, 0.178], [1.4, 0, 0]);
  s.put(tube(s, [[0.0, 1.565, 0.165], [0.008, 1.5, 0.19], [0.012, 1.4, 0.182], [0.006, 1.25, 0.172], [0.0, 1.12, 0.14]], [0.014, 0.014, 0.014, 0.014, 0.014], 12), p, strap);
  // Patches
  const sew = (tw, th, draw, w, h, pos, rot) => {
    const m = new B.PBRMaterial('patch', s.scene); m.albedoTexture = s.painted(tw, th, draw, true); m.metallic = 0; m.roughness = 0.8; m.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHATEST; m.alphaCutOff = 0.5; m.backFaceCulling = false; m.zOffset = -2;
    const bend = sheet(s, [h / 2, 0, -h / 2].map((y) => Array.from({ length: 9 }, (_, i) => { const x = (i / 8 - 0.5) * w; return V(x, y, -x * x * 3.2); }))), uv = [];
    for (let side = 0; side < 2; side++) for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) uv.push(1 - i / 8, 1 - r / 2);
    bend.setVerticesData('uv', uv); const cast = s.casting; s.casting = false; s.put(bend, p, m, pos, rot); s.casting = cast; p.onDisposeObservable.add(() => { m.albedoTexture.dispose(); m.dispose(); });
  };
  if (id.callsign) sew(384, 128, (g, W, H) => drawName(g, W, H, id.callsign), 0.115, 0.038, [0.128, 1.285, 0.16], [-0.08, 0.32, 0]);
  if (L.mission) sew(384, 384, (g, S) => drawMission(g, S, L.mission, id.done?.[L.mission]), 0.114, 0.114, [-0.13, 1.262, 0.16], [-0.05, -0.32, 0]);
  if (id.section) sew(384, 384, (g, S) => drawUnit(g, S, L.unit || 'bolt', L.stripe, id.section), 0.108, 0.116, [-0.29, 1.245, 0.036], [0, -1.02, -0.1]);
  if (id.section) sew(384, 384, (g, S) => drawUnit(g, S, L.unit || 'bolt', L.stripe, id.section), 0.108, 0.116, [0.29, 1.245, 0.036], [0, 1.02, 0.1]);
  return p;
}

function tick(s, t, dt) {
  const w = s.worlds.air, calm = s.calm;
  for (const f of w.flames || []) {
    const p = Math.max(s.boost, f.big ? 0.2 : 0), k = 1 + 0.07 * Math.sin(t * 47) + 0.05 * Math.sin(t * 71);
    f.layers.forEach((l, i) => { l.fm.alpha = Math.min(0.6, p * (i ? 1.1 : 0.7)); l.cone.scaling.set(1, (0.25 + p) * k, 1); }); f.core.emissiveIntensity = (f.big ? 1.8 : 0.6) + s.boost * 5;
  }
  if (w.jet) w.jet.position.y = 1.62 + (calm ? 0 : s.boost * 0.012 * Math.sin(t * 60));
  if (w.rotor) { const turn = dt * (calm ? 0.1 : 1.1 + s.boost * 16); w.rotor.rotation.y -= turn; w.fan.rotation.x += turn * 2.5; }
  if (w.props) for (const p of w.props) p.rotation.z -= dt * (calm ? 0.1 : 1.3 + s.boost * 22);
  if (w.hall && !w.hall.isEnabled()) w.field.tick(t, dt, calm);
  w.move?.(t, dt);
  if (w.pilot) w.pilot.scaling.y = 1 + (calm ? 0 : 0.003 * Math.sin(t * 1.7));
}
