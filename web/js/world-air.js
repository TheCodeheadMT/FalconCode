import { drawMission, drawName, drawUnit } from './patches.js';
import { airlifter, bomber, fighter, helicopter } from './aircraft.js';
import * as airfield from './airfield.js';
import { fit } from './upgrades.js';
import { B, V, sheet, smooth, tube } from './shapes.js';
import { grain } from './surface.js';
import { load, person, stand } from './people.js';
import { PLANES, load as loadPlane, plane } from './planes.js';
import { BASE, SUIT, decorate, weave } from './skins.js';
export { load as preload };
// Three of the aircraft are detailed models once their files are here, or the simple ones with Simpler graphics or if they cannot load. The bomber is always the one in aircraft.js.
const SIMPLE = { fighter, helicopter, bomber, airlifter };
export function craft(s, name, j, w) {
  if (!SIMPLE[name]) name = 'fighter';
  const box = s.high && plane(name);
  if (!s.high || !PLANES[name] || box?.failed) return SIMPLE[name](s, j, w);
  if (box?.ready) return PLANES[name](s, j, w);
  loadPlane(name).then(() => { if (s.look.aircraft === name) s.dress('air'); });
}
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
  w.flames = []; w.rotor = w.fan = w.props = null; craft(s, s.look.aircraft, j, w);
  w.pilot = pilot(s); w.pilot.parent = w.root; w.pilot.position.set(3.7, 0, out ? 5.3 : 3.9); w.pilot.rotation.y = 0.35;
  w.kit = new B.TransformNode('kit', s.scene); w.kit.parent = w.root; w.move = fit(s, 'air', w.kit); s.casting = false;
  w.decor = decorate(s, w.root, s.look.base, out);
  s.fuse(j); s.fuse(w.pilot.hat || w.pilot);   // the helmet turns with the head, so it stays apart from the body
  if (w.mirror) w.mirror.renderList = [...w.fixed, ...w.jet.getChildMeshes(), ...w.pilot.getChildMeshes(), ...w.kit.getChildMeshes(), ...w.decor.getChildMeshes()];
}

// The folds in a flight suit, and its side seams with a row of stitches on each side. They run around a sleeve, a leg or the chest.
const FOLDS = (() => { let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647; return Array.from({ length: 34 }, () => { const x = rnd() * 512, y = rnd() * 512, w = 90 + rnd() * 190; return [x, y, x + w / 2, y + (rnd() - 0.5) * 70, x + w, y + (rnd() - 0.5) * 34, 7 + rnd() * 13]; }); })();
function tailor(g, dark, light) {
  g.save(); g.lineCap = 'round'; g.filter = 'blur(5px)';
  for (const [x, y, cx, cy, x2, y2, w] of FOLDS) for (const over of [0, -512]) { g.lineWidth = w; g.strokeStyle = dark; g.beginPath(); g.moveTo(x + over, y); g.quadraticCurveTo(cx + over, cy, x2 + over, y2); g.stroke(); g.lineWidth = w * 0.7; g.strokeStyle = light; g.beginPath(); g.moveTo(x + over, y - w); g.quadraticCurveTo(cx + over, cy - w, x2 + over, y2 - w); g.stroke(); }
  g.filter = 'none'; for (const x of [4, 256]) { g.strokeStyle = dark; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); g.setLineDash([7, 5]); g.lineWidth = 2; g.strokeStyle = light; for (const k of [-7, 7]) { g.beginPath(); g.moveTo(x + k, 0); g.lineTo(x + k, 512); g.stroke(); } g.setLineDash([]); }
  g.restore();
}
function camo(g) { g.fillStyle = '#9a9472'; g.fillRect(0, 0, 256, 256); ['#6b6e4c', '#4d4a35', '#b3a987'].forEach((c, q) => { g.fillStyle = c; for (let i = 0; i < 26; i++) { const x = (i * 97 + q * 53) % 256, y = (i * 61 + q * 119) % 256; g.beginPath(); g.ellipse(x, y, 12 + ((i * 7) % 18), 6 + ((i * 5) % 9), i, 0, 7); g.fill(); } }); }
function cloth(s, hex, kind = 'cloth') {
  s.cloths ??= {}; const key = hex + kind; if (s.cloths[key]) return s.cloths[key];
  const m = new B.PBRMaterial('cloth' + key, s.scene); m.metallic = 0; m.roughness = 0.82;
  s.weave ??= s.relief(512, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); tailor(g, 'rgba(0,0,0,.34)', 'rgba(255,255,255,.3)'); }, 5);
  m.albedoTexture = s.painted(512, 512, (g) => {
    g.save(); g.scale(2, 2);
    if (hex[0] === '#') { g.fillStyle = hex; g.fillRect(0, 0, 256, 256); } else if (hex !== 'camo') weave(g, hex);
    else camo(g);
    g.restore(); tailor(g, 'rgba(0,0,0,.2)', 'rgba(255,255,255,.06)');
  });
  m.bumpTexture = s.weave; m.sheen.isEnabled = s.high; m.sheen.intensity = 0.07; m.sheen.roughness = 0.6;
  return (s.cloths[key] = grain(s, m, kind));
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
export const fabrics = (s, L) => { const [a, b, v = '#363c42', band] = SUITS[L.suit] || SUITS['suit-sage']; return { suit: cloth(s, a), gsuit: cloth(s, b), vest: cloth(s, v, 'nylon'), pouch: s.mat(v, 0, 0.8, 0, 'nylon'), band: band && s.mat(...band), boot: s.mat('#1d1f22', 0, 0.5, 0, 'leather') }; };
/** The cadet. A real character once its files are here, or the simple one with Simpler graphics or if they cannot load. */
function pilot(s) {
  const name = s.look.body, box = s.high && person(name);
  if (!s.high || box?.failed) return simple(s);
  if (!box?.ready) { load(name).then(() => { if (s.look.body === name) s.dress('air'); }); return new B.TransformNode('pilot', s.scene); }
  const L = s.look, id = s.ident, [suit, trim, vest = '#363c42'] = SUITS[L.suit] || SUITS['suit-sage'], used = [];
  const badge = (label) => { const d = label === 'name' ? id.callsign && [384, 128, (g, W, H) => drawName(g, W, H, id.callsign)] : label === 'mission' ? L.mission && [384, 384, (g, S) => drawMission(g, S, L.mission, id.done?.[L.mission])] : id.section && [384, 384, (g, S) => drawUnit(g, S, L.unit || 'bolt', L.stripe, id.section)]; if (!d) return null; used.push(sewn(s, ...d)); return used.at(-1); };
  const p = stand(s, name, L, { suit, trim, vest }, camo, badge); helmet(s, p.hat, L, name); p.onDisposeObservable.add(() => used.forEach((m) => { m.albedoTexture.dispose(); m.dispose(); }));
  return p;
}
const simple = (s) => { const p = torso(s, s.look, s.ident, true); for (const k of [1, -1]) leg(s, p, k, fabrics(s, s.look)); return p; };
export { leg };

// The middle of an arm from shoulder to wrist, and how thick it is there: x, y, z, radius
const SLEEVE = [[0.165, 1.39, -0.005, 0.07], [0.228, 1.33, -0.008, 0.068], [0.262, 1.18, -0.012, 0.056], [0.275, 1.07, 0.01, 0.05], [0.27, 0.94, 0.06, 0.043], [0.262, 0.86, 0.09, 0.036]];
/** The shape of a patch wrapped around the sleeve, just above the cloth. side: 1 or -1; y: height of its middle; turn: how far it faces outward. */
function wrapped(side, y, w, h, turn) {
  const mid = smooth(SLEEVE, 200);
  return Array.from({ length: 9 }, (_, r) => {
    const at = Math.max(1, mid.findIndex((q) => q[1] <= y + (0.5 - r / 8) * h)), [x0, y0, z0, rad] = mid[at], [x1, y1, z1] = mid[at + 1], [x2, y2, z2] = mid[at - 1], along = V(side * (x1 - x2), y1 - y2, z1 - z2).normalize();
    return Array.from({ length: 17 }, (_, i) => { const a = side * turn + ((i / 16 - 0.5) * w) / rad, out = V(Math.sin(a), 0, Math.cos(a)); return V(side * x0, y0, z0).add(out.subtract(along.scale(B.Vector3.Dot(out, along))).normalize().scale(rad + 0.0025)); });
  });
}

const VISORS = { 'visor-smoke': ['#1c232b', 0.8, 0.05, 0], 'visor-gold': ['#f0ad35', 1, 0.08, 0.08], 'visor-aurora': ['#2fd0b0', 0.95, 0.06, 0.25] };
/** The paint on a helmet and its stripe. */
function shells(s, L) {
  const gloss = s.mat(L.helmet, 0, 0.42, 0, 'shell'), accent = s.mat(L.stripe, 0, 0.45, 0, 'shell');
  for (const m of [gloss, accent]) if (!m.clearCoat.isEnabled) { m.clearCoat.isEnabled = true; m.clearCoat.intensity = 0.5; m.clearCoat.roughness = 0.12; m.albedoColor.scaleInPlace(0.72); }   // a white helmet must not glow
  return [gloss, accent];
}

// Where each person's helmet sits: its middle, then half its width, height and depth
const HEADS = { male: [1.7, 0.022, 0.119, 0.13, 0.137], female: [1.634, -0.034, 0.121, 0.13, 0.137] };
/** An open flight helmet with the visor pushed up, so the face shows. */
function helmet(s, p, L, name) {
  const [cy, cz, rx, ry, rz] = HEADS[name], [gloss, accent] = shells(s, L), strap = s.mat('#262a2e', 0, 0.7, 0, 'nylon'), clip = s.mat('#8d959c', 0.9, 0.38), edge = s.mat('#17191c', 0, 0.75);
  // turn: 0 is straight ahead. rise: the angle up from the middle of the head. out: how far above the shell.
  const spot = (turn, rise, out = 0) => V((rx + out) * Math.cos(rise) * Math.sin(turn), cy + (ry + out) * Math.sin(rise), cz + (rz + out) * Math.cos(rise) * Math.cos(turn));
  const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  const low = (turn) => { const a = Math.abs(turn); return 0.3 - 1.12 * ease((a - 0.98) / 0.42) + 0.17 * ease((a - 1.9) / 0.9); };   // high over the brow, down over the ears, a little up at the neck
  const N = 72, turns = Array.from({ length: N + 1 }, (_, i) => (i / N - 0.5) * 6.2832);
  s.put(sheet(s, Array.from({ length: 25 }, (_, r) => turns.map((a) => spot(a, 1.5708 + (low(a) - 1.5708) * (r / 24))))), p, gloss);
  s.put(tube(s, turns.map((a) => { const q = spot(a, low(a)); return [q.x, q.y, q.z]; }), turns.map(() => 0.0055), 10), p, edge);
  s.put(sheet(s, Array.from({ length: 41 }, (_, r) => Array.from({ length: 7 }, (_, i) => { const e = 0.32 + (r / 40) * 3.2, x = (i / 6 - 0.5) * 0.042, k = Math.sqrt(1 - (x / rx) ** 2); return V(x, cy + (ry * k + 0.0015) * Math.sin(e), cz + (rz * k + 0.0015) * Math.cos(e)); }))), p, accent);
  const shade = (out, from, to, wide) => sheet(s, Array.from({ length: 15 }, (_, r) => Array.from({ length: 33 }, (_, i) => { const a = (i / 16 - 1) * wide, e = from + (to - from) * (r / 14); return spot(a, e - 0.1 * (a / wide) ** 2, out); })));
  s.put(shade(0.011, 0.36, 1.02, 1.12), p, s.mat(...(VISORS[L.visor] || VISORS['visor-smoke']))); if (L.visor === 'visor-aurora') s.put(shade(0.0122, 0.5, 0.86, 1.1), p, s.mat('#8b5cff', 0.95, 0.06, 0.3));
  s.put(tube(s, Array.from({ length: 17 }, (_, i) => { const a = (i / 8 - 1) * 1.16, q = spot(a, 1.04 - 0.1 * (a / 1.12) ** 2, 0.009); return [q.x, q.y, q.z]; }), Array(17).fill(0.006), 8), p, strap);
  for (const k of [1, -1]) {
    const ear = spot(k * 1.5708, -0.3, 0); s.put(s.ball(0.1, 24), p, gloss, [ear.x - k * 0.012, ear.y, ear.z]).scaling.set(0.46, 1.2, 1.05);
    const knob = spot(k * 1.2, 0.72, 0.012); s.put(s.cyl(0.012, 0.03), p, clip, [knob.x, knob.y, knob.z], [0, 0, k * 1.1]);
    const from = spot(k * 1.42, -0.72, -0.012); s.put(tube(s, [[from.x, from.y, from.z], [k * 0.062, cy - 0.125, cz + 0.055], [k * 0.02, cy - 0.142, cz + 0.088]], [0.006, 0.006, 0.006], 8), p, strap);
  }
}

/** The material of a sewn patch. */
function sewn(s, tw, th, draw) {
  const m = new B.PBRMaterial('patch', s.scene); m.albedoTexture = s.painted(tw, th, draw, true); m.metallic = 0; m.roughness = 0.8; m.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHATEST; m.alphaCutOff = 0.5; m.backFaceCulling = false; m.zOffset = -2;
  return m;
}

/** Everything above the legs. The training sprites leave the arms off and draw them holding a rifle. */
export function torso(s, L, id, arms) {
  const p = new B.TransformNode('pilot', s.scene);
  const { suit, vest, pouch, boot, band } = fabrics(s, L), skin = s.mat(L.skin, 0, 0.58, 0, 'skin'), strap = s.mat('#262a2e', 0, 0.7, 0, 'nylon'), clip = s.mat('#8d959c', 0.9, 0.38);
  const ring = (rows, n = 30) => sheet(s, smooth(rows, 24).map(([y, rx, rz, z]) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 6.2832, c = Math.cos(t), q = Math.sin(t); return V(rx * Math.sign(c) * Math.abs(c) ** 0.85, y, z + rz * Math.sign(q) * Math.abs(q) ** 0.85); })));
  s.put(ring([[0.84, 0.15, 0.105, 0], [0.93, 0.168, 0.118, 0], [1.05, 0.148, 0.105, 0.005], [1.2, 0.178, 0.122, 0.012], [1.34, 0.196, 0.125, 0.008], [1.42, 0.17, 0.1, -0.005], [1.48, 0.07, 0.066, -0.005]]), p, suit);
  s.put(ring([[1.08, 0.158, 0.118, 0.008], [1.2, 0.187, 0.138, 0.014], [1.33, 0.2, 0.138, 0.01], [1.4, 0.176, 0.112, 0]]), p, vest);
  if (band) s.put(ring([[1.105, 0.168, 0.127, 0.009], [1.14, 0.178, 0.133, 0.011]]), p, band);
  s.put(ring([[0.985, 0.165, 0.121, 0.002], [1.03, 0.159, 0.116, 0.004]]), p, strap); s.put(s.box(0.05, 0.04, 0.02), p, clip, [0, 1.007, 0.122]);
  for (const k of [1, -1]) {
    if (arms) {
      s.put(tube(s, SLEEVE.map(([x, y, z]) => [k * x, y, z]), SLEEVE.map((q) => q[3]), 20), p, suit);
      s.put(tube(s, [[k * 0.263, 0.885, 0.083], [k * 0.258, 0.82, 0.108], [k * 0.25, 0.755, 0.125]], [0.042, 0.045, 0.026], 16), p, boot); s.put(tube(s, [[k * 0.245, 0.85, 0.12], [k * 0.225, 0.81, 0.145]], [0.017, 0.013], 10), p, boot);
    }
    s.put(tube(s, [[k * 0.075, 1.43, 0.05], [k * 0.085, 1.36, 0.135], [k * 0.078, 1.2, 0.152], [k * 0.07, 1.06, 0.128]], [0.013, 0.013, 0.013, 0.013], 8), p, strap); s.put(s.box(0.045, 0.03, 0.02), p, clip, [k * 0.082, 1.36, 0.147]);
    s.put(s.box(0.075, 0.1, 0.045), p, pouch, [k * 0.115, 1.13, 0.128]);
  }
  s.put(tube(s, [[0, 1.44, -0.005], [0, 1.56, 0.005]], [0.058, 0.055]), p, skin); s.put(s.ball(0.2, 28), p, skin, [0, 1.635, 0.022]).scaling.set(0.86, 1.1, 0.98);
  if (!L.helmet) { s.put(s.ball(0.225, 24), p, s.mat('#2a2019', 0, 0.8), [0, 1.672, -0.012]).scaling.set(0.86, 0.95, 0.98); return p; }
  // Helmet: main shell, ear cups, stripe, visor and rail
  const [gloss, accent] = shells(s, L);
  const cap = (d, mat, pos, sc, cut = 0.62) => { const m = s.put(B.MeshBuilder.CreateSphere('cap', { diameter: d, segments: 40, slice: cut, sideOrientation: B.Mesh.DOUBLESIDE }, s.scene), p, mat, pos); m.scaling.set(...sc); return m; };
  cap(0.292, gloss, [0, 1.672, -0.012], [0.93, 1, 1.08], 0.66).rotation.x = -0.2; cap(0.2955, accent, [0, 1.672, -0.012], [0.17, 1, 1.08], 0.6).rotation.x = -0.2;
  for (const k of [1, -1]) { s.put(s.ball(0.12, 24), p, gloss, [k * 0.117, 1.622, -0.012]).scaling.set(0.4, 1.25, 1); s.put(s.cyl(0.02, 0.05), p, strap, [k * 0.142, 1.63, -0.01], [0, 0, Math.PI / 2]); }
  const vz = s.put(sheet(s, Array.from({ length: 13 }, (_, i) => { const e = 0.42 - i * 0.062; return Array.from({ length: 33 }, (_, q) => { const t = ((q - 16) / 16) * 1.32; return V(0.14 * Math.cos(e) * Math.sin(t), 0.15 * Math.sin(e), 0.162 * Math.cos(e) * Math.cos(t)); }); })), p, s.mat(...(VISORS[L.visor] || VISORS['visor-smoke'])), [0, 1.672, -0.008]);
  if (L.visor === 'visor-aurora') { const m = s.put(vz.clone('v2'), p, s.mat('#8b5cff', 0.95, 0.06, 0.3), [0, 1.662, -0.0065]); m.scaling.set(1.003, 0.6, 1.003); }
  s.put(tube(s, Array.from({ length: 9 }, (_, q) => { const t = ((q - 4) / 4) * 1.34; return [0.136 * Math.sin(t), 1.737, -0.008 + 0.152 * Math.cos(t)]; }), Array(9).fill(0.008), 8), p, strap);
  s.put(tube(s, [[0, 1.6, 0.09], [0, 1.588, 0.14], [0, 1.575, 0.175]], [0.052, 0.045, 0.026], 20), p, strap); s.put(s.cyl(0.02, 0.036), p, clip, [0, 1.573, 0.178], [1.4, 0, 0]);
  s.put(tube(s, [[0.0, 1.565, 0.165], [0.008, 1.5, 0.19], [0.012, 1.4, 0.182], [0.006, 1.25, 0.172], [0.0, 1.12, 0.14]], [0.014, 0.014, 0.014, 0.014, 0.014], 12), p, strap);
  // Patches
  const flat = (w, h) => [h / 2, 0, -h / 2].map((y) => Array.from({ length: 9 }, (_, i) => { const x = (i / 8 - 0.5) * w; return V(x, y, -x * x * 3.2); }));
  const sew = (tw, th, draw, rows, pos, rot) => {
    const m = sewn(s, tw, th, draw);
    const bend = sheet(s, rows), uv = [], R = rows.length, C = rows[0].length;
    for (let side = 0; side < 2; side++) for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) uv.push(1 - i / (C - 1), 1 - r / (R - 1));
    bend.setVerticesData('uv', uv); const cast = s.casting; s.casting = false; s.put(bend, p, m, pos, rot); s.casting = cast; p.onDisposeObservable.add(() => { m.albedoTexture.dispose(); m.dispose(); });
  };
  if (id.callsign) sew(384, 128, (g, W, H) => drawName(g, W, H, id.callsign), flat(0.115, 0.038), [0.128, 1.285, 0.16], [-0.08, 0.32, 0]);
  if (L.mission) sew(384, 384, (g, S) => drawMission(g, S, L.mission, id.done?.[L.mission]), flat(0.114, 0.114), [-0.13, 1.262, 0.16], [-0.05, -0.32, 0]);
  if (id.section) for (const k of [1, -1]) sew(384, 384, (g, S) => drawUnit(g, S, L.unit || 'bolt', L.stripe, id.section), wrapped(k, 1.24, 0.098, 0.105, 1.1));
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
  if (w.pilot?.pose) w.pilot.pose(calm ? 0 : t); else if (w.pilot) w.pilot.scaling.y = 1 + (calm ? 0 : 0.003 * Math.sin(t * 1.7));
}
