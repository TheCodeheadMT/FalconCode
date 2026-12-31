// Turns the 3D models into flat pictures for the side-scrolling games, so cadets play as their own avatar and aircraft.
import { B, V, node, tube } from './shapes.js';
import { craft as build, fabrics, leg, torso } from './world-air.js';
import { PLANES, load as loadPlane } from './planes.js';

const SCALE = 110;                                     // pixels for each meter of a person
const HIP = 0.9, KNEE = 0.5;
const turn = ([x, y, z], [py, pz], a) => { const dy = y - py, dz = z - pz, c = Math.cos(a), q = Math.sin(a); return [x, py + dy * c + dz * q, pz - dy * q + dz * c]; };
const bend = (hip, knee) => (pts) => pts.map((p) => turn(p[1] < KNEE ? turn(p, [KNEE, 0.012], knee) : p, [HIP, 0], hip));
// Each pose: [hip, knee] for the near and far leg, then how far the body leans.
const stride = (f) => [0.08 + 0.58 * Math.sin(f), -0.2 - 1.15 * Math.max(0, Math.cos(f))];
const POSES = {
  idle: [[0.12, -0.12], [-0.16, -0.1], 0.03], jump: [[1.15, -1.5], [0.05, -0.9], 0.12], fall: [[0.5, -0.5], [-0.25, -0.7], 0.05],
  crouch: [[2.05, -2.45], [0.75, -2.3], 1.15], tagged: [[0.0, -1.55], [-0.08, -1.5], -0.06],
};
for (let i = 0; i < 8; i++) POSES['run' + i] = [stride((i / 8) * 6.2832), stride((i / 8) * 6.2832 + Math.PI), 0.16];

// ACES curve and gamma, for when the main view applies them as a later step.
const film = (v) => { const x = Math.max(0, v) * 1.05, y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); return 255 * Math.min(1, y) ** 0.4545; };

/** Photograph a node from the side. box: left, right, bottom and top in meters. */
async function snap(s, root, [l, r, b, t], scale = SCALE, tilt = 0.32) {
  const w = Math.ceil((r - l) * scale), h = Math.ceil((t - b) * scale), scene = s.scene;
  const rt = new B.RenderTargetTexture('snap', { width: w, height: h }, scene, false, true, B.Constants.TEXTURETYPE_HALF_FLOAT);
  const cam = new B.FreeCamera('snap', V(60 * Math.cos(tilt), 0, 60 * Math.sin(tilt)), scene, false);
  cam.setTarget(V(0, 0, 0)); cam.mode = B.Camera.ORTHOGRAPHIC_CAMERA; cam.minZ = 1; cam.maxZ = 140;
  Object.assign(cam, { orthoLeft: l, orthoRight: r, orthoBottom: b, orthoTop: t });
  rt.activeCamera = cam; rt.samples = 4; rt.clearColor = new B.Color4(0, 0, 0, 0); rt.renderList = root.getChildMeshes(); rt.renderParticles = false;
  try {
    for (let i = 0; !rt.isReadyForRendering(); i++) { if (i > 400) throw new Error('The model took too long to draw'); await new Promise((f) => setTimeout(f, 16)); }
    const linear = scene.imageProcessingConfiguration.applyByPostProcess;
    s.mood('air'); rt.render(); s.mood(s.view === 'avatar' ? 'air' : s.view);
    const px = await rt.readPixels(), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4, a = Math.min(1, px[i + 3]);
      if (a <= 0) continue;
      for (let q = 0; q < 3; q++) d[o + q] = linear ? film(px[i + q] / a) : 255 * Math.min(1, px[i + q] / a);
      d[o + 3] = 255 * a;
    }
    g.putImageData(img, 0, 0);
    return { img: c, w: (r - l), h: (t - b), l, b };
  } finally { rt.dispose(); cam.dispose(); }
}

/** Every pose of one person, plus their arms holding a training rifle. */
async function person(s, L, ident) {
  const root = new B.TransformNode('actor', s.scene), upper = torso(s, L, ident, false), mats = fabrics(s, L), out = {};
  upper.parent = root; upper.setPivotPoint(V(0, HIP, 0));
  s.fuse(upper);
  for (const [name, [near, far, lean]] of Object.entries(POSES)) {
    const legs = node(s, root), low = [];
    for (const [k, a] of [[1, near], [-1, far]]) {
      const move = bend(...a); leg(s, legs, k, mats, (pts) => { const q = move(pts); low.push(...q.map((p) => p[1])); return q; });
    }
    upper.rotation.x = lean; root.position.y = 0.045 - Math.min(...low);
    out[name] = Object.assign(await snap(s, root, [-0.75, 0.75, -0.05, 2.0]), { sx: 0.43 * Math.sin(lean), sy: HIP + 0.43 * Math.cos(lean) + root.position.y });       // where the shoulder is
    legs.dispose();
  }
  upper.dispose();
  // The arms, with the shoulder at the middle of the picture so the game can turn them to aim.
  const arms = node(s, root), dark = s.mat('#23282e', 0.5, 0.4), mark = s.mat(L.stripe || '#ffc72c', 0.1, 0.4); root.position.y = 0;
  if (L.helmet) {
    s.put(tube(s, [[-0.2, 0.02, 0], [-0.19, -0.16, 0.2], [-0.06, -0.09, 0.5]], [0.068, 0.054, 0.038], 16), arms, mats.suit); s.put(s.ball(0.095, 14), arms, mats.boot, [-0.05, -0.08, 0.52]);
    for (const [a, b, c, z, h, m] of [[0.055, 0.1, 0.42, 0.42, 0, dark], [0.05, 0.13, 0.26, 0.1, -0.03, dark], [0.03, 0.03, 0.34, 0.78, 0.01, dark], [0.06, 0.05, 0.07, 0.92, 0.01, mark], [0.045, 0.2, 0.08, 0.36, -0.12, dark], [0.04, 0.05, 0.16, 0.38, 0.085, dark], [0.062, 0.03, 0.2, 0.5, 0.0, mark]]) s.put(s.box(a, b, c), arms, m, [0.03, h - 0.02, z]);
    s.put(tube(s, [[0.2, 0.02, 0], [0.22, -0.2, 0.08], [0.08, -0.12, 0.28]], [0.07, 0.056, 0.04], 16), arms, mats.suit); s.put(s.ball(0.095, 14), arms, mats.boot, [0.07, -0.11, 0.3]);
  } else for (const k of [1, -1]) s.put(tube(s, [[k * 0.2, 0.02, 0], [k * 0.25, -0.24, 0.02], [k * 0.22, -0.45, 0.1]], [0.066, 0.054, 0.04], 16), arms, mats.suit);
  out.arms = await snap(s, arms, [-0.35, 1.05, -0.6, 0.35]);
  root.dispose();
  return out;
}

// A shape cut from a side view, given as (z, y) points, and pushed out to a width.
const slab = (s, pts, half) => { const n = pts.length, P = [...pts.map(([z, y]) => [half, y, z]), ...pts.map(([z, y]) => [-half, y, z])], T = []; for (let i = 1; i < n - 1; i++) T.push([0, i, i + 1], [n, n + i + 1, n + i]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; T.push([i, n + i, j], [j, n + i, n + j]); } return s.faces(P, T); };

async function machines(s) {
  const root = new B.TransformNode('machines', s.scene), out = {};
  const tan = s.mat('#8a6a42', 0.35, 0.55), dark = s.mat('#2a2622', 0.5, 0.5), steel = s.mat('#6d6a66', 0.8, 0.35), red = s.mat('#d8353b', 0.1, 0.5, 0.35), tyre = s.mat('#15161a', 0.05, 0.85), lens = s.mat('#ff5a4d', 0, 1, 2);
  // The OPFOR commander's vehicle faces left, toward the cadet.
  const v = node(s, root);
  s.put(slab(s, [[-3.7, 0.95], [-2.6, 0.55], [3.4, 0.55], [3.7, 1.0], [3.6, 1.95], [-1.9, 1.95]], 1.3), v, tan); s.put(slab(s, [[-3.3, 1.1], [3.5, 1.1], [3.5, 1.24], [-3.0, 1.24]], 1.33), v, red);
  for (const z of [-2.4, -0.8, 0.9, 2.6]) { s.put(s.cyl(0.5, 1.15), v, tyre, [1.2, 0.57, z], [0, 0, Math.PI / 2]); s.put(s.cyl(0.54, 0.55), v, steel, [1.2, 0.57, z], [0, 0, Math.PI / 2]); s.put(s.cyl(0.56, 0.2), v, dark, [1.2, 0.57, z], [0, 0, Math.PI / 2]); }
  for (const z of [0.4, 1.4, 2.4]) s.put(s.box(0.1, 0.45, 0.7), v, dark, [1.3, 1.6, z]);
  s.put(slab(s, [[-1.7, 1.95], [1.7, 1.95], [1.4, 2.65], [-1.1, 2.65]], 0.9), v, tan); s.put(s.box(0.1, 0.16, 0.5), v, lens, [0.9, 2.4, -0.7]); s.put(s.cyl(0.8, 0.12), v, steel, [0, 2.95, 1.1]);
  s.fuse(v); out.boss = await snap(s, v, [-3.95, 3.95, 0, 3.4], 90, 0.2); v.dispose();
  const d = node(s, root), bowl = node(s, d, [0, 0.12, 0], [-0.95, 0, 0]);
  s.put(s.cyl(0.36, 1.15, 0.2, 32), bowl, steel, [0, 0.18, 0]); s.put(s.cyl(0.02, 1.0, 1.0, 32), bowl, dark, [0, 0.365, 0]); s.put(s.cyl(0.4, 0.05), bowl, red, [0, 0.5, 0]); s.put(s.ball(0.22), bowl, lens, [0, 0.72, 0]); s.put(s.cyl(0.5, 0.14), d, dark, [0, -0.2, 0.05]);
  out.dish = await snap(s, d, [-0.95, 0.75, -0.45, 0.95], 110, 0.2); d.dispose();
  const q = node(s, root); s.put(s.ball(0.5), q, dark).scaling.set(1, 0.55, 1.4); s.put(s.ball(0.17), q, lens, [0.12, -0.06, -0.3]);
  for (const x of [0.45, -0.45]) for (const z of [0.5, -0.5]) { s.put(s.box(0.07, 0.05, 0.75), q, steel, [x / 2, 0.05, z / 2], [0, x * z > 0 ? 0.75 : -0.75, 0]); s.put(s.cyl(0.14, 0.12), q, red, [x, 0.12, z]); }
  out.drone = await snap(s, q, [-0.8, 0.8, -0.35, 0.35], 90, 0.45); q.dispose(); root.dispose();
  return out;
}

async function craft(s, kind = s.look.aircraft, above = false) {
  if (s.high && PLANES[kind]) await loadPlane(kind);
  const jet = new B.TransformNode('flyby', s.scene); s.wheelsUp = true;
  try { build(s, kind, jet, { flames: [] }); } finally { s.wheelsUp = false; }
  s.fuse(jet); if (above) jet.rotation.z = -Math.PI / 2; jet.computeWorldMatrix(true); jet.getChildMeshes().forEach((m) => m.computeWorldMatrix(true));
  const { min, max } = jet.getHierarchyBoundingVectors(true), size = Math.max(max.z - min.z, max.x - min.x) / 2 + 0.6, y = (min.y + max.y) / 2, tall = (max.y - min.y) / 2 + 1;
  try { return await snap(s, jet, [-size, size, y - tall, y + tall], 640 / (2 * size), above ? 0 : 0.35); } finally { jet.dispose(); }
}

// One picture for a campaign phase. Returns null when there is no 3D view, and the game draws a simple shape.
const one = async (s, draw) => { const was = s.casting; s.casting = false; try { return await draw(); } catch (e) { console.warn('Drawing a simple shape instead:', e.message); return null; } finally { s.casting = was; } };
/** An airlifter in the cadet's colors. */
export const airlifter = (s) => (s.ok && s.worlds?.air ? one(s, () => craft(s, 'airlifter')) : Promise.resolve(null));
/** A fighter in the cadet's colors. */
export const fighter = (s) => (s.ok && s.worlds?.air ? one(s, () => craft(s, 'fighter')) : Promise.resolve(null));
/** A bomber in the cadet's colors, seen from above. */
export const bomber = (s) => (s.ok && s.worlds?.air ? one(s, () => craft(s, 'bomber', true)) : Promise.resolve(null));
/** A helicopter in the cadet's colors. */
export const helicopter = (s) => (s.ok && s.worlds?.air ? one(s, () => craft(s, 'helicopter')) : Promise.resolve(null));
/** The cadet's own satellite, with the upgrades they installed. The Space view must be on screen. */
export const satellite = (s) => (s.ok && s.worlds?.space?.sat ? one(s, () => snap(s, { getChildMeshes: () => s.worlds.space.sat.getChildMeshes().filter((m) => !/^(beam|plume)$/.test(m.material?.name)) }, [-6, 6, -3.2, 3.2], 40, 0.9)) : Promise.resolve(null));

let kept;
/** All pictures for a game. Kept until the cadet changes their look. Returns null when there is no 3D view. */
export function sprites(s) {
  if (!s.ok || !s.worlds?.air) return Promise.resolve(null);
  const key = s.sig + JSON.stringify([s.look.primary, s.look.secondary, s.look.accent, s.look.livery]);
  if (kept?.key !== key) {
    const base = { visor: 'visor-smoke', skin: '#b98262', unit: 'star', mission: '' };
    const job = (async () => {
      const was = s.casting; s.casting = false;
      try {
        return {
          me: await person(s, s.look, s.ident), craft: await craft(s), ...(await machines(s)),
          foe: await person(s, { ...base, helmet: '#4a3623', stripe: '#d8353b', suit: 'opfor', skin: '#8f5d40' }, {}),
          blue: await person(s, { ...base, helmet: '#2f6fe0', stripe: '#ffffff', suit: 'suit-midnight', visor: 'visor-gold' }, {}),
          civ: await person(s, { ...base, helmet: '', stripe: '#ffffff', suit: 'civilian', skin: '#dba67f' }, {}),
        };
      } catch (e) { console.warn('Drawing simple sprites instead:', e.message); return null; } finally { s.casting = was; }
    })();
    kept = { key, job };
  }
  return kept.job;
}
