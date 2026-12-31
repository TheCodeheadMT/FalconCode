// Three of the aircraft as detailed models, from files in web/models made by tools/planes.py.
// The paint comes from hull() in shapes.js, so every color, camouflage and scenario design works on every shape.
import { B, foil, node, tube } from './shapes.js';
import { flame, kit, lamps, missile, sensorBall, tank } from './aircraft.js';
import { grain } from './surface.js';

const at = (file) => new URL('../models/' + file, import.meta.url).href;
const kept = {};
/** Fetch a model once. The answer is kept in kept[name].ready, or kept[name].failed. */
export function load(name) {
  if (kept[name]) return kept[name].job;
  const box = (kept[name] = {});
  box.job = (async () => {
    const r = await fetch(at(name + '.bin')); if (!r.ok) throw new Error('HTTP ' + r.status);
    const bin = await r.arrayBuffer(), n = new DataView(bin).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n))), kind = { i2: Int16Array, i1: Int8Array, u2: Uint16Array, u4: Uint32Array };
    await Promise.all(['-art.webp', '-paint.png'].map((f) => { const i = new Image(); i.src = at(name + f); return i.decode(); }));
    return (box.ready = { ...head, a: Object.fromEntries(Object.entries(head.arrays).map(([k, [from, size, type]]) => [k, new kind[type](bin.slice(4 + n + from, 4 + n + from + size * Number(type[1])))])) });
  })().catch((e) => { console.warn('Using the simple aircraft:', e.message); box.failed = true; return null; });
  return box.job;
}
export const plane = (name) => kept[name];

/** Adds the model's own picture to the hull paint: which color goes where, light and dark, and the parts that are never painted. */
class Livery extends B.MaterialPluginBase {
  constructor(m, s, name) {
    super(m, 'Livery', 200, { LIVERY: false }); this.s = s;
    this.art = new B.Texture(at(name + '-art.webp'), s.scene, false, false); this.mask = new B.Texture(at(name + '-paint.png'), s.scene, false, false);
    for (const t of [this.art, this.mask]) t.anisotropicFilteringLevel = 8;
    this._enable(true);
  }
  getClassName() { return 'Livery'; }
  isReadyForSubMesh() { return this.art.isReady() && this.mask.isReady(); }
  prepareDefines(d) { d.LIVERY = true; }
  getSamplers(list) { list.push('liveryArt', 'liveryMask', 'liverySecond'); }
  getUniforms() { return { ubo: [{ name: 'liveryAccent', size: 3, type: 'vec3' }], fragment: 'uniform vec3 liveryAccent;' }; }
  bindForSubMesh(u) { const { secondary, accent } = this.s.hulls; u.updateColor3('liveryAccent', accent.albedoColor); u.setTexture('liveryArt', this.art); u.setTexture('liveryMask', this.mask); u.setTexture('liverySecond', secondary.albedoTexture); }
  getActiveTextures(list) { list.push(this.art, this.mask); }
  hasTexture(t) { return t === this.art || t === this.mask; }
  dispose() { this.art.dispose(); this.mask.dispose(); }
  getCustomCode(kind) {
    return kind === 'vertex' ? { CUSTOM_VERTEX_DEFINITIONS: 'varying vec2 vLivery; varying vec2 vFlow;', CUSTOM_VERTEX_MAIN_END: 'vLivery = uv3; vFlow = uv;' } : {
      CUSTOM_FRAGMENT_DEFINITIONS: 'uniform sampler2D liveryArt; uniform sampler2D liveryMask; uniform sampler2D liverySecond; varying vec2 vLivery; varying vec2 vFlow;',
      // Red: painted, or bare (0), glass (0.24) or metal (0.47). Green: light and dark. Blue: primary, secondary or accent.
      CUSTOM_FRAGMENT_UPDATE_ALBEDO: `vec3 lm = texture2D(liveryMask, vLivery).rgb; float worn = 2.0 * mix(0.5, detailColor.r, vDetailInfos.y);
        vec3 coat = mix(surfaceAlbedo, toLinearSpace(texture2D(liverySecond, vFlow).rgb) * worn * worn, smoothstep(0.1, 0.4, lm.b));
        coat = mix(coat, liveryAccent * worn * worn, smoothstep(0.6, 0.9, lm.b)); float dim = lm.g * 1.992;
        surfaceAlbedo = mix(toLinearSpace(texture2D(liveryArt, vLivery).rgb), coat * dim * dim, smoothstep(0.7, 0.95, lm.r));`,
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS: `float lk = texture2D(liveryMask, vLivery).r, bare = 1.0 - smoothstep(0.7, 0.95, lk), shiny = 1.0 - smoothstep(0.02, 0.1, abs(lk - 0.235)), steel = 1.0 - smoothstep(0.04, 0.12, abs(lk - 0.47));
        metallicRoughness.r = mix(metallicRoughness.r, steel * 0.85, bare); metallicRoughness.g = mix(metallicRoughness.g, mix(mix(0.72, 0.38, steel), 0.07, shiny), bare);`,
    };
  }
}

function skin(s, name) {
  s.cloths ??= {}; const key = 'plane-' + name; if (s.cloths[key]) return s.cloths[key];
  const h = s.hulls.primary, m = new B.PBRMaterial(key, s.scene);
  for (const k of ['albedoTexture', 'bumpTexture', 'metallicTexture', 'metallic', 'roughness', 'useAmbientOcclusionFromMetallicTextureRed', 'useRoughnessFromMetallicTextureGreen', 'useRoughnessFromMetallicTextureAlpha', 'useMetallnessFromMetallicTextureBlue']) m[k] = h[k];
  m.clearCoat.isEnabled = true; m.clearCoat.intensity = 0.2; m.clearCoat.roughness = 0.35; m.backFaceCulling = false; m.twoSidedLighting = true;
  grain(s, m, 'paint'); new Livery(m, s, name); return (s.cloths[key] = m);
}

/** Put the parts of a loaded model under a node. Gives the nodes that turn: rotor, fan, prop0 to prop3. */
function assemble(s, j, name, leave = []) {
  const d = kept[name].ready, { a } = d, mat = skin(s, name), turn = {};
  for (const [label, from, count] of d.groups) {
    if (!count || leave.includes(label)) continue;
    let lo = 1e9, hi = 0; for (let i = from; i < from + count; i++) { lo = Math.min(lo, a.index[i]); hi = Math.max(hi, a.index[i]); }
    const cut = (k, n, by) => Float32Array.from(a[k].subarray(lo * n, (hi + 1) * n), (v) => v / by), v = new B.VertexData(), m = new B.Mesh(label, s.scene);
    Object.assign(v, { positions: cut('points', 3, 1000), normals: cut('normals', 3, 127), uvs: cut('flow', 2, 4096), uvs3: cut('art', 2, 65535), indices: Array.from(a.index.subarray(from, from + count), (i) => i - lo) }); v.applyToMesh(m);
    let up = j; if (d[label]) { up = turn[label] = node(s, j, d[label]); m.moves = true; }
    s.put(m, up, label === 'glass' ? s.glass : mat);
  }
  return turn;
}

const wheels = (s) => (s.wheelsUp ? ['gear'] : []), SIDES = [1, -1], ALONG = [Math.PI / 2, 0, 0];
/** Each aircraft takes the same five upgrades as the simple ones in aircraft.js. */
export const PLANES = {
  fighter(s, j, w) {
    const g = s.gear, m = kit(s), big = g.has('air-engines'), armed = g.has('air-targeting');
    assemble(s, j, 'fighter', [...wheels(s), ...(armed && !s.wheelsUp ? [] : ['stores'])]);
    flame(s, w, j, [0, 0.12, -5.95], big ? 0.52 : 0.44, 3.4, big); if (big) s.put(s.ring(1.12, 0.06, 40), j, m.metal, [0, 0.12, -5.5], ALONG);
    lamps(s, j, 4.57, 0.25, -2.9);
    if (g.has('air-tanks')) for (const k of SIDES) tank(s, j, m, [k * 2.55, -0.17, -0.9]);
    if (g.has('air-avionics')) {
      s.put(s.ball(0.9, 28), j, m.second, [0, 1.0, -1.6]).scaling.set(0.5, 0.4, 1.9); s.put(s.cyl(1.0, 0.015, 0.05), j, m.metal, [0, 0.08, 6.85], ALONG);
    }
    if (armed) for (const k of SIDES) missile(s, j, m, [k * 3.5, -0.04, -1.9]);
  },
  // Refueling probe and sensor turret, as special operations crews have them
  helicopter(s, j, w) {
    const g = s.gear, m = kit(s), big = g.has('air-engines'), t = assemble(s, j, 'helicopter'), top = t.rotor.position; w.rotor = t.rotor; w.fan = t.fan;
    s.put(tube(s, [[-0.92, -0.98, 1.2], [-0.94, -0.98, 3.4], [-0.9, -0.92, 5.6]], [0.09, 0.075, 0.05], 16), j, m.second); s.put(s.cyl(0.3, 0.07, 0.14), j, m.metal, [-0.9, -0.915, 5.72], ALONG);
    s.put(s.cyl(0.24, 0.3), j, m.edge, [0, -1.16, 3.7]); sensorBall(s, j, [0, -1.33, 3.7], 0.18);
    for (const k of SIDES) { flame(s, w, j, [k * 0.86, 0.46, -1.0], big ? 0.19 : 0.14, 1.0, big, false); if (big) { s.put(s.box(0.42, 0.44, 0.9), j, m.edge, [k * 0.82, 0.46, -0.6], [0, k * -0.16, 0]); for (let i = 0; i < 4; i++) s.put(s.box(0.03, 0.34, 0.14), j, m.hot, [k * (1.05 - i * 0.02), 0.46, -0.3 - i * 0.2], [0, k * -0.7, 0]); } }
    if (g.has('air-tanks') || g.has('air-targeting')) for (const k of SIDES) s.put(foil(s, [k * 0.7, 0.28, 1.5], [k * 0.7, 0.28, 0.6], [k * 2.75, 0.2, 1.35], [k * 2.75, 0.2, 0.7], 0.3, 0.2), j, m.second);
    if (g.has('air-tanks')) for (const k of SIDES) tank(s, j, m, [k * 1.75, -0.2, 0.95], 0.72);
    if (g.has('air-targeting')) for (const k of SIDES) for (const o of [-0.14, 0.14]) missile(s, j, m, [k * 2.55 + o, -0.06, 0.95], 0.55);
    if (g.has('air-avionics')) {
      s.put(s.cyl(0.5, 0.12), j, m.metal, [0, top.y + 0.4, top.z]); s.put(s.ball(0.7, 28), j, m.edge, [0, top.y + 0.78, top.z]).scaling.y = 0.62; s.put(s.ring(0.66, 0.025, 40), j, m.lit, [0, top.y + 0.76, top.z]);
      for (const z of [-2.9, -3.7]) s.put(s.box(0.03, 0.36, 0.24), j, m.edge, [0, 0.22, z], [-0.3, 0, 0]); s.put(s.cyl(0.8, 0.015, 0.045), j, m.metal, [0.2, -0.85, 5.1], ALONG);
    }
  },
  airlifter(s, j, w) {
    const g = s.gear, m = kit(s), big = g.has('air-engines'), t = assemble(s, j, 'airlifter', wheels(s)); w.props = [0, 1, 2, 3].map((i) => t['prop' + i]);
    for (const p of w.props) { const { x, y } = p.position; flame(s, w, j, [x, y - 0.37, 1.0], big ? 0.14 : 0.1, 1.0, big, false); if (big) { s.put(s.ring(0.62, 0.05, 32), j, m.metal, [x, y, 1.93], ALONG); s.put(s.cyl(0.5, 0.26, 0.3, 20), j, m.hot, [x, y - 0.35, 1.2], [-Math.PI / 2, 0, 0]); } }
    lamps(s, j, 8.82, 0.58, 0.64);
    if (g.has('air-tanks')) for (const k of SIDES) tank(s, j, m, [k * 3.37, -0.12, 0.7], 0.9);
    if (g.has('air-avionics')) { s.put(s.ball(0.9, 28), j, m.edge, [0, 0.5, 2.7]).scaling.set(0.8, 0.42, 1.5); s.put(s.cyl(0.8, 0.015, 0.05), j, m.metal, [0, -0.67, 6.4], ALONG); for (const z of [-2.2, -2.8]) s.put(s.box(0.03, 0.44, 0.28), j, m.edge, [0, 0.78, z], [-0.35, 0, 0]); }
    if (g.has('air-targeting')) { s.put(s.cyl(0.2, 0.3), j, m.edge, [0, -1.2, 4.9]); sensorBall(s, j, [0, -1.36, 4.9], 0.17); for (const k of SIDES) for (const x of [5.7, 6.6]) missile(s, j, m, [k * x, 0.14, 0.6], 0.72); }
  },
};
