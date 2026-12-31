// The 3D world behind every screen. All models are built here from simple shapes.
import * as air from './world-air.js';
import * as space from './world-space.js';
import * as cyber from './world-cyber.js';
import { coat } from './aircraft.js';
import { BASE } from './skins.js';
import { grain, measure } from './surface.js';
const WORLDS = { air, space, cyber };
const B = window.BABYLON;
const V = (x, y, z) => new B.Vector3(x, y, z);
const C = (hex) => B.Color3.FromHexString(hex).toLinearSpace();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VIEWS = {
  air: { a: 1.05, b: 1.36, r: 15.5, t: [0.2, 1.5, 0.2], lim: [0.1, 2.9, 0.9, 1.52, 9, 17] },
  avatar: { a: 1.15, b: 1.45, r: 2.5, t: [3.7, 1.12, 3.9], lim: [-0.4, 3.2, 1.0, 1.54, 1.1, 6] },
  space: { a: 0.9, b: 1.2, r: 11, t: [0, 0, 0], lim: [null, null, 0.5, 2.0, 7, 22] },
  cyber: { a: 0.9, b: 1.33, r: 17, t: [0, 2.35, 0], lim: [null, null, 0.6, 1.5, 9, 22] },
};

const LOOK = { body: 'male', helmet: '#e7ebef', stripe: '#ffc72c', skin: '#b98262', visor: 'visor-smoke', suit: 'suit-sage', unit: 'bolt', mission: '', aircraft: 'fighter', satellite: 'recon', primary: '', secondary: '', accent: '', livery: '', base: '' };
const SIZE = { air: { helicopter: 0.94, bomber: 1.12, airlifter: 1.16 } };   // how far back the camera stands for each craft

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ok = false;
    this.gear = new Set();
    this.look = { ...LOOK };
    this.ident = {}; this.networks = []; this.calm = calm;
    this.view = null; this.day = false;
    this.boost = 0;
    this.time = 0;
    this.shift = 0;
    try { this.start(); this.ok = true; } catch (e) { console.warn('3D view unavailable:', e.message); canvas.hidden = true; }
  }

  start() {
    const high = localStorage.getItem('quality') !== 'low';
    this.high = high;
    const engine = this.engine = new B.Engine(this.canvas, true, { stencil: false, powerPreference: 'high-performance' });
    engine.setHardwareScalingLevel(high ? Math.max(1 / devicePixelRatio, 0.67) : 1.6);
    const s = this.scene = new B.Scene(engine);
    s.skipPointerMovePicking = true;
    s.environmentTexture = B.CubeTexture.CreateFromPrefilteredData(new URL('../vendor/environment.env', import.meta.url).href, s);
    const cam = this.cam = new B.ArcRotateCamera('cam', 0.9, 1.3, 14, V(0, 1, 0), s);
    cam.attachControl(this.canvas, true);
    cam.wheelPrecision = 60; cam.panningSensibility = 0; cam.minZ = 0.1; cam.fov = 0.72;
    this.sun = new B.DirectionalLight('sun', V(-0.5, -1, -0.6), s);
    this.sun.position = V(8, 16, 10);
    this.fill = new B.HemisphericLight('fill', V(0, 1, 0), s);
    if (high) {
      this.shadows = new B.ShadowGenerator(1024, this.sun);
      this.shadows.usePercentageCloserFiltering = true;
      this.shadows.bias = 0.002; this.shadows.normalBias = 0.02;
      const p = this.fx = new B.DefaultRenderingPipeline('fx', true, s, [cam]);
      // Soft shadows where parts meet: under the wings, between the straps and beside the wheels
      const o = this.creases = new B.SSAO2RenderingPipeline('creases', s, { ssaoRatio: 0.5, blurRatio: 1 }, [cam], true, B.Constants.TEXTURETYPE_HALF_FLOAT);   // half floats keep the bright colors
      o.radius = 0.9; o.totalStrength = 0.9; o.samples = 12; o.maxZ = 60; o.minZAspect = 0.5; o.expensiveBlur = true; o.textureSamples = 4;
      p.samples = 4; p.fxaaEnabled = true;
      p.bloomEnabled = true; p.bloomThreshold = 0.96; p.bloomWeight = 0.45; p.bloomKernel = 64; p.bloomScale = 0.5;
      p.imageProcessing.vignetteEnabled = true; p.imageProcessing.vignetteWeight = 2.2;
      p.imageProcessing.vignetteColor = new B.Color4(0, 0, 0, 0);
    }
    const ip = s.imageProcessingConfiguration;
    ip.toneMappingEnabled = true; ip.toneMappingType = B.ImageProcessingConfiguration.TONEMAPPING_ACES;
    ip.contrast = 1.15; ip.exposure = 1.15;
    this.worlds = {};
    let last = 0;
    engine.runRenderLoop(() => {
      const now = performance.now();
      if (this.asleep || (this.slow && now - last < 32)) return;     // asleep: a full-screen 2D game covers the view
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      this.time += calm ? dt * 0.15 : dt;
      this.boost = Math.max(0, this.boost - dt * 0.4);
      this.tick(dt);
      s.render();
      this.pace(performance.now() - now);
    });
    addEventListener('resize', () => { engine.resize(); this.reframe(); });
  }

  // Lower the detail one step at a time if this computer needs more than 24 ms to draw a frame.
  pace(cpu) {
    if (!this.high || this.steps === 3) return;
    if (!this.meter) { this.meter = new B.EngineInstrumentation(this.engine); this.meter.captureGPUFrameTime = true; this.load = { n: 0, cpu: 0, gpu: 0 }; }
    const l = this.load; l.n++;
    if (l.n < 40) return;                         // skip the frames that compile shaders
    l.cpu += cpu; l.gpu += Math.max(0, this.meter.gpuFrameTimeCounter.current * 1e-6);
    if (l.n < 130) return;
    const slow = Math.max(l.cpu, l.gpu) / 91 > 24;
    this.load = { n: 0, cpu: 0, gpu: 0 };
    if (!slow) return;
    this.steps = (this.steps || 0) + 1;
    if (this.steps === 1) { this.creases.dispose(); this.fx.samples = 1; this.worlds.air?.dull?.(); this.engine.setHardwareScalingLevel(1); }
    if (this.steps === 2) { this.fx.bloomEnabled = false; this.engine.setHardwareScalingLevel(1.4); }
    if (this.steps === 3) { this.shadows.getShadowMap().refreshRate = 6; this.engine.setHardwareScalingLevel(1.8); this.meter.dispose(); }
  }

  // Join the still parts under a node into one mesh per material. Far fewer draw calls.
  fuse(root) {
    const groups = new Map();
    for (const m of root.getChildMeshes()) {
      if (m.moves || m.thinInstanceCount || !m.getTotalVertices() || m.getClassName() !== 'Mesh' || !m.material || m.billboardMode) continue;
      const k = [m.material.uniqueId, m.receiveShadows, m.getVerticesDataKinds().sort()].join();
      groups.set(k, [...(groups.get(k) || []), m]);
    }
    root.computeWorldMatrix(true);
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      list.forEach((m) => { m.computeWorldMatrix(true); this.shadows?.removeShadowCaster(m); });
      const { material, receiveShadows } = list[0], one = B.Mesh.MergeMeshes(list, true, true);
      if (!one) continue;
      one.material = material; one.receiveShadows = receiveShadows; one.setParent(root);
      if (receiveShadows) this.shadows?.addShadowCaster(one);
    }
  }

  // ---------- materials and shapes ----------
  mat(hex, metallic = 0.3, roughness = 0.5, glow = 0, texture = '') {
    const key = [hex, metallic, roughness, glow, texture].join();
    this.mats ??= {};
    if (this.mats[key]) return this.mats[key];
    const m = new B.PBRMaterial(key, this.scene);
    m.albedoColor = C(hex); m.metallic = metallic; m.roughness = roughness;
    m.backFaceCulling = false; m.twoSidedLighting = true;
    if (glow) { m.emissiveColor = C(hex); m.emissiveIntensity = glow; }
    if (texture) grain(this, m, texture);
    return (this.mats[key] = m);
  }

  put(mesh, parent, mat, pos, rot) {
    mesh.parent = parent; mesh.material = mat;
    if (mat?.grain) measure(mesh, mat.grain);
    if (pos) mesh.position.set(...pos);
    if (rot) mesh.rotation.set(...rot);
    if (this.shadows && this.casting) { this.shadows.addShadowCaster(mesh); mesh.receiveShadows = true; }
    return mesh;
  }

  faces(points, tris) {
    const pos = [], idx = [], nor = [];
    for (const t of tris) for (const i of t) { idx.push(idx.length); pos.push(...points[i]); }
    B.VertexData.ComputeNormals(pos, idx, nor);
    const d = new B.VertexData();
    Object.assign(d, { positions: pos, indices: idx, normals: nor });
    const m = new B.Mesh('faces', this.scene);
    d.applyToMesh(m);
    return m;
  }

  cyl(h, d1, d2 = d1, n = 20) { return B.MeshBuilder.CreateCylinder('c', { height: h, diameterTop: d1, diameterBottom: d2, tessellation: n }, this.scene); }
  box(w, h, d) { return B.MeshBuilder.CreateBox('b', { width: w, height: h, depth: d }, this.scene); }
  ball(d, seg = 20) { return B.MeshBuilder.CreateSphere('s', { diameter: d, segments: seg }, this.scene); }
  ring(d, t, n = 64) { return B.MeshBuilder.CreateTorus('t', { diameter: d, thickness: t, tessellation: n }, this.scene); }

  painted(w, h, draw, alpha = false) {
    const t = new B.DynamicTexture('paint', { width: w, height: h }, this.scene, true);
    draw(t.getContext(), w, h);
    t.update(); t.hasAlpha = alpha; t.anisotropicFilteringLevel = 8;
    return t;
  }

  // Paint heights in gray and get back the surface normals the lights need.
  relief(size, draw, strength = 2) {
    return this.painted(size, size, (g) => {
      draw(g, size);
      const img = g.getImageData(0, 0, size, size), d = img.data, H = new Float32Array(size * size), w = (v) => (v + size) % size;
      for (let i = 0; i < H.length; i++) H[i] = d[i * 4] / 255;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const i = y * size + x, nx = (H[y * size + w(x - 1)] - H[y * size + w(x + 1)]) * strength, ny = (H[w(y - 1) * size + x] - H[w(y + 1) * size + x]) * strength, l = 127.5 / Math.hypot(nx, ny, 1);
        d[i * 4] = 127.5 + nx * l; d[i * 4 + 1] = 127.5 + ny * l; d[i * 4 + 2] = 127.5 + l; d[i * 4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }

  flat(tex, alpha = false) {
    const m = new B.StandardMaterial('flat', this.scene);
    m.disableLighting = true; m.emissiveTexture = tex; m.backFaceCulling = false;
    if (alpha) { m.opacityTexture = tex; m.alphaMode = B.Engine.ALPHA_ADD; }
    return m;
  }

  wire(hex, alpha) {
    const m = new B.StandardMaterial('wire', this.scene);
    m.disableLighting = true; m.wireframe = true; m.emissiveColor = B.Color3.FromHexString(hex); m.alpha = alpha; m.backFaceCulling = false;
    return m;
  }

  // ---------- control ----------
  tick(dt) {
    const world = this.view === 'avatar' ? 'air' : this.view;
    this.worlds[world]?.tick(this.time, dt);
    const eye = this.cam.position, inside = Math.abs(eye.x) < 15.8 && Math.abs(eye.z) < 20;
    this.cam.minZ = this.view !== 'air' ? 0.1 : inside || this.look.aircraft === 'airlifter' ? 1 : this.cam.radius * 0.36;   // skip a hangar wall that is right in front of the camera
    if (this.fly) {
      const f = this.fly; f.k = Math.min(1, f.k + dt / (calm ? 0.01 : 0.9));
      const e = 1 - (1 - f.k) ** 3, mix = (a, b) => a + (b - a) * e, c = this.cam;
      c.alpha = mix(f.from.a, f.to.a); c.beta = mix(f.from.b, f.to.b); c.radius = mix(f.from.r, f.to.r);
      c.target.copyFrom(B.Vector3.Lerp(f.from.t, f.to.t, e));
      if (f.k === 1) { this.fly = null; this.limit(); }
    } else if (!calm && !this.held && this.view !== 'avatar') {
      const v = VIEWS[this.view];
      if (v?.lim[0] === null) this.cam.alpha += dt * 0.035;
    }
  }

  limit() {
    const [a0, a1, b0, b1, r0, r1] = VIEWS[this.view].lim, c = this.cam, z = this.view === 'air' ? 1 : this.zoom();
    c.lowerAlphaLimit = a0; c.upperAlphaLimit = a1; c.lowerBetaLimit = b0; c.upperBetaLimit = b1; c.lowerRadiusLimit = r0 * z; c.upperRadiusLimit = r1 * z;
  }

  // Pull back on narrow views so the model still fits.
  zoom() {
    const r = this.canvas.getBoundingClientRect(), free = (r.width * (1 - this.shift)) / Math.max(1, r.height);
    return Math.min(2.1, Math.max(1, 1.25 / free)) * (SIZE[this.view]?.[this.look.aircraft] || 1);
  }

  reframe() { if (this.ok && this.view) this.show(this.view, true); }

  // The light in each world. The airfield and hangar have daylight in light mode and dusk in dark mode.
  mood(world) {
    const m = { air: this.day ? ['#b4d3ee', 3.9, '#fff3e0', 1.15, 1.25] : ['#0a1426', 3.4, '#ffe0bd', 0.9, 1.15], space: ['#02040a', 4.2, '#fff4e4', 0.1, 1.5], cyber: ['#020a1a', 2.2, '#dbe8ff', 0.3, 0.9] }[world], c = C(m[0]), tint = world === 'air' && BASE[this.look.base]?.sun; if (tint) m[2] = tint[this.day ? 0 : 1];
    this.scene.clearColor = new B.Color4(c.r, c.g, c.b, 1);
    this.sun.intensity = m[1]; this.sun.diffuse = C(m[2]); this.fill.intensity = m[3]; this.scene.environmentIntensity = m[4];
    if (this.fx) this.fx.bloomWeight = world === 'air' && this.day ? 0.2 : 0.45;   // white buildings must not glow at noon
    this.sun.direction = world === 'space' ? V(-0.8, -0.35, -0.5) : V(-0.5, -1, -0.6);
  }

  daylight(day) {
    if (day === this.day) return; this.day = day; if (!this.ok) return;
    this.worlds.air?.light(day); if (this.view) this.mood(this.view === 'avatar' ? 'air' : this.view);
  }

  // shift: the share of the width, from the left, that a panel covers.
  show(view, again = false, shift = this.shift) {
    if (!this.ok) return;
    const world = view === 'avatar' ? 'air' : view, first = !this.view;
    const changed = view !== this.view || shift !== this.shift;
    const sameWorld = this.view && (this.view === 'avatar' ? 'air' : this.view) === world;
    this.view = view; this.shift = shift;
    if (!this.worlds[world]) { this.worlds[world] = WORLDS[world].build(this); this.dress(world); }
    for (const [k, w] of Object.entries(this.worlds)) { w.root.setEnabled(k === world); if (k === 'space' && w.links) w.links.setEnabled(k === world); }
    this.mood(world);
    if (view === 'avatar' && this.high) ['male', 'female'].forEach(air.preload);   // so switching is quick
    if (!changed && !again) return;
    const v = VIEWS[view], cam = this.cam, wide = view === 'air';
    // The hangar has walls, so widen the lens there instead of backing the camera into one.
    cam.fov = wide ? 2 * Math.atan(Math.tan(0.36) * this.zoom()) : 0.72;
    const z = wide ? 1 : this.zoom(), to = { a: v.a, b: v.b, r: v.r * z, t: V(...v.t) };
    if (view === 'avatar' && this.look.aircraft === 'airlifter') to.t.z = 5.3;   // the cadet stands clear of the propellers
    for (const k of ['lowerAlphaLimit', 'upperAlphaLimit', 'lowerBetaLimit', 'upperBetaLimit', 'lowerRadiusLimit', 'upperRadiusLimit']) cam[k] = null;
    const width = 2 * to.r * Math.tan(cam.fov / 2) * this.engine.getAspectRatio(cam);
    cam.targetScreenOffset.x = (this.shift / 2) * width;
    const from = first || !sameWorld ? { a: to.a - 0.35, b: to.b, r: to.r * 1.18, t: to.t.clone() } : { a: cam.alpha, b: cam.beta, r: cam.radius, t: cam.target.clone() };
    this.fly = { from, to, k: 0 };
  }

  // Rebuild a world's movable parts, then drop the one-off materials the last build made.
  dress(world) {
    const w = this.worlds[world], had = new Set(this.scene.materials), old = w.loose || [];
    WORLDS[world].dress(this);
    const kept = new Set([...Object.values(this.mats || {}), ...Object.values(this.hulls || {}), ...Object.values(this.cloths || {}), this.glass, this.foilM, w.cell, ...(w.field?.mats || [])]);
    w.loose = this.scene.materials.filter((m) => !had.has(m) && !kept.has(m));
    old.forEach((m) => m.dispose());
  }

  // What a cadet can see of an adversary network, given the tools they own.
  levelOf(net) { return this.gear.has(net.needs) || this.opened?.has(net.needs) ? 'access' : this.gear.has('cyber-scanner') || this.opened?.has('cyber-scanner') ? 'located' : 'unknown'; }

  outfit(gear, look, ident = this.ident, opened = this.opened) {
    const { primary, secondary, accent, livery, ...shape } = look || {};   // paint does not change any shape
    this.paint({ primary, secondary, accent, livery });
    const sig = JSON.stringify([[...gear].sort(), shape, ident, [...(opened || [])].sort()]);
    if (sig === this.sig) return;
    this.sig = sig; this.gear = gear; this.ident = ident; this.opened = opened;
    this.look = { ...LOOK, ...look };
    if (this.ok) { for (const w of Object.keys(this.worlds)) this.dress(w); if (this.view === 'air' || this.view === 'avatar') this.mood('air'); }
  }

  // Show new aircraft colors at once, without rebuilding anything.
  paint(colors) { Object.assign(this.look, colors); if (this.ok && this.worlds?.air) coat(this); }

  celebrate() { this.boost = 1.3; }
  hold(on) { this.held = on; }

  place(slot) {
    const s = this.canvas.style, r = slot?.getBoundingClientRect();
    if (r) Object.assign(s, { left: r.left + scrollX + 'px', top: r.top + scrollY + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 3, position: 'absolute' });
    else Object.assign(s, { left: 0, top: 0, width: '100vw', height: '100dvh', zIndex: 0, position: 'fixed' });
    this.slow = !!r;
    if (this.ok) { this.engine.resize(); this.reframe(); }
  }
}
