// The 3D world behind every screen. All models are built here from simple shapes.
const B = window.BABYLON;
const V = (x, y, z) => new B.Vector3(x, y, z);
const C = (hex) => B.Color3.FromHexString(hex).toLinearSpace();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VIEWS = {
  air: { a: 0.8, b: 1.37, r: 14.5, t: [0.3, 1.45, 0.3], lim: [0.1, 2.9, 0.9, 1.52, 9, 17] },
  avatar: { a: 1.15, b: 1.42, r: 4.6, t: [3.3, 1.0, 3.9], lim: [0.2, 2.6, 1.1, 1.52, 3, 7] },
  space: { a: 0.9, b: 1.2, r: 11, t: [0, 0, 0], lim: [null, null, 0.5, 2.0, 7, 22] },
  cyber: { a: 0.9, b: 1.12, r: 17, t: [0, 1.6, 0], lim: [null, null, 0.5, 1.45, 10, 26] },
};

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ok = false;
    this.gear = new Set();
    this.look = { helmet: '#e7ebef', stripe: '#ff8a3d', skin: '#b98262', visor: 'visor-smoke', suit: 'suit-sage' };
    this.view = null;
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
    s.environmentTexture = B.CubeTexture.CreateFromPrefilteredData('/vendor/environment.env', s);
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
      const p = new B.DefaultRenderingPipeline('fx', true, s, [cam]);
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
      if (this.slow && now - last < 32) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      this.time += calm ? dt * 0.15 : dt;
      this.boost = Math.max(0, this.boost - dt * 0.4);
      this.tick(dt);
      s.render();
    });
    addEventListener('resize', () => { engine.resize(); this.reframe(); });
  }

  // ---------- materials and shapes ----------
  mat(hex, metallic = 0.3, roughness = 0.5, glow = 0) {
    const key = [hex, metallic, roughness, glow].join();
    this.mats ??= {};
    if (this.mats[key]) return this.mats[key];
    const m = new B.PBRMaterial(key, this.scene);
    m.albedoColor = C(hex); m.metallic = metallic; m.roughness = roughness;
    m.backFaceCulling = false; m.twoSidedLighting = true;
    if (glow) { m.emissiveColor = C(hex); m.emissiveIntensity = glow; }
    return (this.mats[key] = m);
  }

  put(mesh, parent, mat, pos, rot) {
    mesh.parent = parent; mesh.material = mat;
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

  // A faceted body from cross-sections: [z, halfWidth, halfHeight, y, squareness]
  loft(stations, n = 14, flat = true) {
    const paths = stations.map(([z, w, h, y = 0, sq = 2.4]) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      return V(w * Math.sign(c) * Math.abs(c) ** (2 / sq), y + h * Math.sign(s) * Math.abs(s) ** (2 / sq), z);
    }));
    const cap = (st) => paths[0].map(() => V(0, st[3] || 0, st[0]));
    const m = B.MeshBuilder.CreateRibbon('loft', { pathArray: [cap(stations[0]), ...paths, cap(stations.at(-1))], closePath: true, sideOrientation: B.Mesh.DOUBLESIDE }, this.scene);
    if (flat) m.convertToFlatShadedMesh();
    return m;
  }

  // A tapered blade. Corners are [x, y, z]: root front, root back, tip front, tip back.
  blade(rf, rb, tf, tb, rootT, tipT) {
    const v = (p) => V(...p), span = v(tf).subtract(v(rf)), chord = v(rb).subtract(v(rf));
    const n = B.Vector3.Cross(span, chord).normalize();
    const mid = (f, b, t, sgn) => v(f).add(v(b).subtract(v(f)).scale(0.38)).add(n.scale(sgn * t / 2)).asArray();
    const p = [rf, mid(rf, rb, rootT, 1), rb, mid(rf, rb, rootT, -1), tf, mid(tf, tb, tipT, 1), tb, mid(tf, tb, tipT, -1)];
    return this.faces(p, [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7]]);
  }

  both(parent, mat, ...args) {
    for (const s of [1, -1]) this.put(this.blade(...args.slice(0, 4).map(([x, y, z]) => [x * s, y, z]), args[4], args[5]), parent, mat);
  }

  cyl(h, d1, d2 = d1, n = 20) { return B.MeshBuilder.CreateCylinder('c', { height: h, diameterTop: d1, diameterBottom: d2, tessellation: n }, this.scene); }
  box(w, h, d) { return B.MeshBuilder.CreateBox('b', { width: w, height: h, depth: d }, this.scene); }
  ball(d, seg = 20) { return B.MeshBuilder.CreateSphere('s', { diameter: d, segments: seg }, this.scene); }
  ring(d, t, n = 64) { return B.MeshBuilder.CreateTorus('t', { diameter: d, thickness: t, tessellation: n }, this.scene); }
  capsule(h, r) { return B.MeshBuilder.CreateCapsule('p', { height: h, radius: r, tessellation: 14, capSubdivisions: 5 }, this.scene); }

  painted(w, h, draw, alpha = false) {
    const t = new B.DynamicTexture('paint', { width: w, height: h }, this.scene, true);
    draw(t.getContext(), w, h);
    t.update(); t.hasAlpha = alpha; t.anisotropicFilteringLevel = 8;
    return t;
  }

  flat(tex, alpha = false) {
    const m = new B.StandardMaterial('flat', this.scene);
    m.disableLighting = true; m.emissiveTexture = tex; m.backFaceCulling = false;
    if (alpha) { m.opacityTexture = tex; m.alphaMode = B.Engine.ALPHA_ADD; }
    return m;
  }

  // ---------- air ----------
  buildAir() {
    const root = new B.TransformNode('air', this.scene);
    const floorTex = this.painted(2048, 2048, (g, w) => {
      g.fillStyle = '#3b4148'; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '15,18,22' : '120,130,140'},${Math.random() * 0.07})`; g.fillRect(Math.random() * w, Math.random() * w, Math.random() * 26, Math.random() * 5); }
      g.strokeStyle = 'rgba(12,15,18,.55)'; g.lineWidth = 3;
      for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, w); g.moveTo(0, i * 256); g.lineTo(w, i * 256); g.stroke(); }
      g.fillStyle = '#c9a227'; g.fillRect(w / 2 - 7, 0, 14, w);
      g.strokeStyle = '#d5dade'; g.lineWidth = 9; g.setLineDash([70, 46]);
      g.strokeRect(w * 0.31, w * 0.27, w * 0.38, w * 0.46);
    });
    const floor = B.MeshBuilder.CreateGround('floor', { width: 44, height: 44 }, this.scene);
    const fm = new B.PBRMaterial('floor', this.scene);
    fm.albedoTexture = floorTex; fm.metallic = 0.15; fm.roughness = 0.42; fm.environmentIntensity = 0.5;
    floor.material = fm; floor.parent = root; floor.receiveShadows = true;

    const sky = this.painted(1024, 512, (g, w, h) => {
      const k = g.createLinearGradient(0, 0, 0, h);
      [[0, '#16243f'], [0.4, '#4b5b83'], [0.62, '#c98a70'], [0.75, '#ffc48a'], [1, '#ffd9a8']].forEach(([p, c]) => k.addColorStop(p, c));
      g.fillStyle = k; g.fillRect(0, 0, w, h);
      [['#5e6384', 0.60, 60, 1.3], ['#39415f', 0.70, 46, 4.1], ['#1c2438', 0.81, 26, 8.7]].forEach(([c, base, amp, seed]) => {
        g.fillStyle = c; g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 6) g.lineTo(x, h * base - amp * (Math.sin(x * 0.008 + seed) + 0.5 * Math.sin(x * 0.023 + seed * 2) + 0.25 * Math.sin(x * 0.071 + seed)));
        g.lineTo(w, h); g.fill();
      });
    });
    const back = B.MeshBuilder.CreatePlane('sky', { width: 60, height: 26 }, this.scene);
    back.material = this.flat(sky); back.position.set(0, 9, -34); back.rotation.y = Math.PI; back.parent = root;

    const wall = this.mat('#55606c', 0.1, 0.8), beam = this.mat('#343d47', 0.3, 0.6), lamp = this.mat('#ffe8c8', 0, 1, 2.6), orange = this.mat('#ff8a3d', 0, 0.8, 0.5);
    for (const s of [1, -1]) {
      this.put(this.box(0.5, 11, 44), root, wall, [s * 16, 5.5, 0]);
      this.put(this.box(7, 11, 0.6), root, wall, [s * 13, 5.5, -21]);
      this.put(this.box(0.14, 0.14, 40), root, orange, [s * 15.6, 1.4, 0]);
      for (let z = -18; z <= 14; z += 8) this.put(this.box(0.7, 11, 0.7), root, beam, [s * 15.4, 5.5, z]);
      for (let i = 0; i < 3; i++) {
        this.put(this.box(2, 1.6, 1.2), root, this.mat(['#39434d', '#7a3f22', '#2f3b46'][i], 0.5, 0.6), [s * 13.4, 0.8, -12 + i * 5.5]);
        this.put(this.box(2.06, 0.08, 1.26), root, beam, [s * 13.4, 1.2, -12 + i * 5.5]);
      }
    }
    this.put(this.box(33, 2.2, 0.6), root, wall, [0, 10, -21]);
    this.put(this.box(33, 0.4, 44), root, beam, [0, 11.2, 0]);
    for (let z = -16; z <= 14; z += 7.5) {
      this.put(this.box(32, 0.6, 0.35), root, beam, [0, 10.4, z]);
      for (const x of [-7, 0, 7]) this.put(this.box(4, 0.1, 0.4), root, lamp, [x, 10, z]);
    }
    return { root, tick: (t) => this.tickAir(t) };
  }

  dressAir() {
    const w = this.worlds.air;
    w.jet?.dispose(); w.pilot?.dispose();
    this.casting = true;
    const j = w.jet = new B.TransformNode('jet', this.scene);
    j.parent = w.root; j.position.y = 1.55;
    const g = this.gear, paint = g.has('air-paint');
    const skin = this.mat(paint ? '#6f8799' : '#89929a', 0.55, 0.42), dark = this.mat(paint ? '#26384a' : '#565f68', 0.55, 0.45);
    const edge = this.mat('#3a4148', 0.6, 0.4), hot = this.mat('#23272c', 0.9, 0.32), trim = this.mat('#ff8a3d', 0.2, 0.5);
    this.put(this.loft([[5.5, 0.03, 0.03, -0.02], [4.7, 0.2, 0.15, 0], [3.6, 0.42, 0.31, 0.04], [2.2, 0.62, 0.46, 0.08, 2.2], [0.9, 0.82, 0.52, 0.08, 2.6], [-0.6, 1.02, 0.5, 0.05, 3], [-2.4, 1.05, 0.46, 0.04, 3.2], [-3.9, 0.96, 0.36, 0.06, 3.4]], 16), j, skin);
    const glass = this.mat('#2a2117', 0.95, 0.08);
    this.put(this.loft([[3.35, 0.04, 0.03, 0.4], [2.8, 0.27, 0.27, 0.42, 2], [2.0, 0.35, 0.42, 0.46, 2], [1.1, 0.33, 0.36, 0.48, 2], [0.1, 0.12, 0.08, 0.52, 2]], 16, false), j, glass);
    for (const s of [1, -1]) {
      this.put(this.loft([[1.5, 0.3, 0.36, -0.1, 5], [0.4, 0.34, 0.4, -0.08, 5], [-1.8, 0.2, 0.3, 0, 4]], 12), j, dark, [s * 0.98, 0, 0]);
      this.put(this.box(0.5, 0.6, 0.06), j, this.mat('#0b0d10', 0.1, 0.9), [s * 0.98, -0.1, 1.5]);
    }
    // Leading-edge extensions, wings, tailplanes and canted fins
    this.both(j, dark, [0.5, 0.16, 2.7], [0.8, 0.12, 0.6], [1.35, 0.1, 1.0], [1.4, 0.1, 0.5], 0.08, 0.05);
    this.both(j, skin, [0.95, 0.08, 1.35], [0.95, 0.06, -2.5], [4.5, -0.02, -1.55], [4.5, -0.02, -2.5], 0.24, 0.07);
    this.both(j, edge, [2.9, 0.045, -2.1], [2.9, 0.03, -2.72], [4.5, -0.015, -2.4], [4.5, -0.015, -2.7], 0.08, 0.04);
    this.both(j, skin, [0.92, 0.04, -3.0], [0.92, 0.04, -4.45], [2.75, 0, -4.3], [2.75, 0, -4.95], 0.13, 0.05);
    this.both(j, dark, [0.78, 0.35, -2.0], [0.82, 0.35, -3.75], [1.45, 1.95, -3.55], [1.45, 1.95, -4.3], 0.15, 0.05);
    this.both(j, trim, [1.37, 1.76, -3.38], [1.37, 1.76, -4.24], [1.46, 1.97, -3.57], [1.46, 1.97, -4.31], 0.09, 0.07);
    if (paint) {
      this.both(j, dark, [1.5, 0.14, 0.72], [1.9, 0.13, -1.2], [2.6, 0.1, -0.35], [2.3, 0.1, -1.6], 0.06, 0.05);
      this.both(j, this.mat('#a9bccb', 0.5, 0.42), [3.0, 0.09, -0.75], [2.7, 0.09, -2.0], [4.0, 0.05, -1.5], [3.6, 0.05, -2.2], 0.05, 0.04);
    }
    // Engines
    const big = g.has('air-engines');
    w.flames = [];
    for (const s of [1, -1]) {
      this.put(this.cyl(1.0, big ? 0.74 : 0.62, 0.84), j, hot, [s * 0.5, 0.05, -4.3], [-Math.PI / 2, 0, 0]);
      this.put(this.ring(big ? 0.76 : 0.64, 0.07, 28), j, edge, [s * 0.5, 0.05, -4.8], [Math.PI / 2, 0, 0]);
      const core = new B.PBRMaterial('core', this.scene);
      core.albedoColor = B.Color3.Black(); core.emissiveColor = C('#ff7a30'); core.emissiveIntensity = big ? 2.4 : 0.35; core.backFaceCulling = false;
      this.casting = false;
      this.put(B.MeshBuilder.CreateDisc('d', { radius: 0.29, tessellation: 24 }, this.scene), j, core, [s * 0.5, 0.05, -4.78]);
      const fm = new B.StandardMaterial('flame', this.scene);
      fm.disableLighting = true; fm.emissiveColor = B.Color3.FromHexString('#7fb2ff'); fm.alpha = 0; fm.alphaMode = B.Engine.ALPHA_ADD; fm.backFaceCulling = false;
      const cone = this.cyl(2.6, 0.02, 0.56, 24);
      cone.setPivotPoint(V(0, -1.3, 0));
      this.put(cone, j, fm, [s * 0.5, 1.35, -4.8], [-Math.PI / 2, 0, 0]);
      w.flames.push({ cone, fm, core, big });
      this.casting = true;
    }
    // Landing gear
    const metal = this.mat('#c4cbd1', 0.8, 0.35), tyre = this.mat('#121417', 0.1, 0.85);
    for (const [x, z, r] of [[0, 2.9, 0.26], [1.15, -1.5, 0.36], [-1.15, -1.5, 0.36]]) {
      this.put(this.cyl(1.2, 0.1), j, metal, [x, -0.72, z]);
      this.put(this.cyl(0.2, r * 2), j, tyre, [x + Math.sign(x) * 0.12, -1.55 + r, z], [0, 0, Math.PI / 2]);
    }
    if (g.has('air-tanks')) for (const s of [1, -1]) {
      this.put(this.loft([[1.5, 0.02, 0.02], [0.9, 0.2, 0.2, 0, 2], [-0.9, 0.22, 0.22, 0, 2], [-1.9, 0.03, 0.03]], 14, false), j, this.mat('#a7afb6', 0.5, 0.4), [s * 2.15, -0.5, -0.9]);
      this.put(this.box(0.07, 0.36, 1), j, dark, [s * 2.15, -0.2, -1]);
    }
    if (g.has('air-avionics')) {
      this.put(this.loft([[0, 0.04, 0.02, 0.55], [-0.6, 0.14, 0.12, 0.6, 2], [-2.6, 0.1, 0.1, 0.55, 2], [-3.2, 0.02, 0.02, 0.45]], 10), j, dark);
      this.put(this.cyl(0.9, 0.02, 0.05), j, metal, [0, -0.02, 5.85], [Math.PI / 2, 0, 0]);
      this.put(this.box(0.4, 0.03, 0.05), j, this.mat('#66f0b6', 0, 1, 2.2), [0, 0.66, 2.55]);
      for (const s of [1, -1]) this.put(this.ball(0.09, 8), j, this.mat(s > 0 ? '#ff4b4b' : '#4bff8a', 0, 1, 3), [s * 4.52, 0, -1.9]);
    }
    if (g.has('air-targeting')) {
      for (const s of [1, -1]) {
        this.put(this.cyl(2.1, 0.13, 0.13, 12), j, this.mat('#dfe4e8', 0.3, 0.4), [s * 4.6, -0.04, -1.7], [Math.PI / 2, 0, 0]);
        this.put(this.cyl(0.35, 0, 0.13, 12), j, this.mat('#30353a', 0.6, 0.3), [s * 4.6, -0.04, -0.48], [Math.PI / 2, 0, 0]);
        this.put(this.box(0.5, 0.02, 0.24), j, dark, [s * 4.6, -0.04, -2.6]);
        this.put(this.box(0.02, 0.5, 0.24), j, dark, [s * 4.6, -0.04, -2.6]);
      }
      this.put(this.ball(0.3), j, this.mat('#0f1a26', 0.9, 0.08), [0, 0.42, 3.35]);
    }
    w.pilot = this.pilot();
    w.pilot.parent = w.root; w.pilot.position.set(3.3, 0, 3.9); w.pilot.rotation.y = 0.35;
    this.casting = false;
  }

  pilot() {
    const p = new B.TransformNode('pilot', this.scene), L = this.look;
    const suits = { 'suit-sage': ['#67735a', '#4a5341'], 'suit-midnight': ['#22355f', '#152242'], 'suit-aggressor': ['#1b1d21', '#a3282a'] };
    const [a, b] = suits[L.suit] || suits['suit-sage'];
    const suit = this.mat(a, 0, 0.82), trim = this.mat(b, 0, 0.8), gear = this.mat('#2c3034', 0.1, 0.7), boot = this.mat('#15171a', 0.1, 0.55), skin = this.mat(L.skin, 0, 0.6);
    for (const s of [1, -1]) {
      this.put(this.capsule(0.9, 0.095), p, suit, [s * 0.115, 0.52, 0], [0, 0, s * 0.03]);
      this.put(this.box(0.13, 0.17, 0.02), p, trim, [s * 0.12, 0.66, 0.09]);
      this.put(this.loft([[0.17, 0.05, 0.05, 0.05, 3], [0.06, 0.065, 0.065, 0.065, 3], [-0.09, 0.06, 0.12, 0.12, 3]], 10), p, boot, [s * 0.13, 0, 0.02]);
      this.put(this.capsule(0.4, 0.068), p, suit, [s * 0.265, 1.27, 0], [0, 0, s * 0.24]);
      this.put(this.capsule(0.38, 0.058), p, suit, [s * 0.315, 1.0, 0.05], [-0.35, 0, s * 0.06]);
      this.put(this.ball(0.12, 10), p, boot, [s * 0.32, 0.83, 0.12]);
      this.put(this.box(0.05, 0.46, 0.03), p, gear, [s * 0.1, 1.24, 0.128], [-0.06, 0, 0]);
    }
    const torso = this.put(this.loft([[0.86, 0.17, 0.11, 0, 2.6], [1.0, 0.155, 0.105, 0, 2.6], [1.2, 0.2, 0.13, 0, 2.6], [1.38, 0.215, 0.12, 0, 2.6], [1.47, 0.09, 0.08, 0, 2]], 16, false), p, suit);
    torso.rotation.x = -Math.PI / 2;
    this.put(this.box(0.33, 0.05, 0.24), p, gear, [0, 0.95, 0]);
    this.put(this.box(0.1, 0.07, 0.02), p, this.mat(L.stripe, 0.1, 0.6), [0.12, 1.36, 0.125]);
    this.put(this.cyl(0.12, 0.11), p, skin, [0, 1.5, 0]);
    this.put(this.ball(0.22), p, skin, [0, 1.62, 0.025]);
    const helmet = this.put(this.ball(0.31, 28), p, this.mat(L.helmet, 0.2, 0.25), [0, 1.67, -0.015]);
    helmet.scaling.set(0.95, 1, 1.05);
    const stripe = this.put(this.ball(0.314, 28), p, this.mat(L.stripe, 0.2, 0.3), [0, 1.671, -0.016]);
    stripe.scaling.set(0.2, 1, 1.05);
    const visors = { 'visor-smoke': ['#14181d', 0.9, 0.07, 0], 'visor-gold': ['#e0a030', 1, 0.12, 0.12], 'visor-aurora': ['#3fd6a8', 0.9, 0.1, 0.4] };
    const visor = this.put(this.ball(0.3, 28), p, this.mat(...(visors[L.visor] || visors['visor-smoke'])), [0, 1.665, 0.022]);
    visor.scaling.set(0.99, 0.52, 1);
    if (L.visor === 'visor-aurora') this.put(this.ball(0.3, 28), p, this.mat('#8b5cff', 0.9, 0.1, 0.4), [0, 1.645, 0.02]).scaling.set(0.985, 0.42, 1.005);
    this.put(this.loft([[0.12, 0.05, 0.045, 0, 3], [0.2, 0.035, 0.035, -0.015, 3]], 12), p, gear, [0, 1.565, 0]);
    this.put(this.capsule(0.32, 0.018), p, gear, [0.05, 1.44, 0.15], [0.25, 0, 0.2]);
    return p;
  }

  tickAir(t) {
    const w = this.worlds.air;
    for (const f of w.flames || []) {
      const p = Math.max(this.boost, f.big ? 0.22 : 0), k = 1 + 0.08 * Math.sin(t * 47) + 0.05 * Math.sin(t * 71);
      f.fm.alpha = Math.min(0.75, p * 0.9); f.cone.scaling.set(1, (0.25 + p) * k, 1);
      f.core.emissiveIntensity = (f.big ? 2.4 : 0.35) + this.boost * 5;
    }
    if (w.jet) w.jet.position.y = 1.55 + (calm ? 0 : this.boost * 0.02 * Math.sin(t * 60));
    if (w.pilot) w.pilot.scaling.y = 1 + (calm ? 0 : 0.004 * Math.sin(t * 1.7));
  }

  // ---------- space ----------
  buildSpace() {
    const root = new B.TransformNode('space', this.scene);
    const pts = 1800, pos = [], col = [];
    for (let i = 0; i < pts; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), b = 0.25 + Math.random() ** 4;
      pos.push(120 * r * Math.cos(a), 120 * u, 120 * r * Math.sin(a)); col.push(b, b, b * 1.08, 1);
    }
    const stars = new B.Mesh('stars', this.scene), d = new B.VertexData();
    d.positions = pos; d.colors = col; d.indices = pos.slice(0, pts).map((_, i) => i); d.applyToMesh(stars);
    const sm = new B.StandardMaterial('stars', this.scene);
    sm.disableLighting = true; sm.emissiveColor = B.Color3.White(); sm.pointsCloud = true; sm.pointSize = 2;
    stars.material = sm; stars.parent = root;
    const earth = this.ball(30, 64);
    const em = new B.PBRMaterial('earth', this.scene);
    em.albedoTexture = this.earthTexture(); em.metallic = 0; em.roughness = 0.75; em.environmentIntensity = 0.12;
    this.put(earth, root, em, [-7, -19.5, -9]); earth.rotation.set(1.15, 0, 0.5);
    const air = this.ball(30.9, 48), am = new B.StandardMaterial('atmo', this.scene);
    am.disableLighting = true; am.emissiveColor = B.Color3.Black(); am.alpha = 0; am.alphaMode = B.Engine.ALPHA_ADD;
    am.emissiveFresnelParameters = new B.FresnelParameters({ leftColor: B.Color3.FromHexString('#5aa2ff'), rightColor: B.Color3.Black(), bias: 0.35, power: 3 });
    am.opacityFresnelParameters = new B.FresnelParameters({ leftColor: B.Color3.White(), rightColor: B.Color3.Black(), bias: 0.35, power: 3 });
    am.alpha = 0.02;
    this.put(air, root, am, [-7, -19.5, -9]);
    return { root, earth, tick: (t, dt) => this.tickSpace(t, dt) };
  }

  earthTexture() {
    const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
    const sm = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
    const noise = (x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z);
      const c = (i, j, k) => hash(X + i, Y + j, Z + k);
      return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
    };
    const fbm = (x, y, z, o) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; };
    return this.painted(1024, 512, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const lat = (j / h - 0.5) * Math.PI, lon = (i / w) * Math.PI * 2, r = Math.cos(lat);
        const x = r * Math.cos(lon), y = Math.sin(lat), z = r * Math.sin(lon);
        const n = fbm(x * 2.1 + 5, y * 2.1 + 5, z * 2.1 + 5, 5), cl = fbm(x * 3.6 + 20, y * 7 + 20, z * 3.6 + 20, 4);
        const st = (a, b, v) => sm(Math.min(1, Math.max(0, (v - a) / (b - a)))), blend = (a, b, t) => a.map((v, m) => mix(v, b[m], t));
        let c = blend([10, 38, 84], [32, 92, 118], st(0.44, 0.492, n));
        c = blend(c, blend([62, 88, 54], [126, 112, 80], st(0.54, 0.64, n)), st(0.492, 0.502, n));
        c = blend(c, [225, 232, 238], st(0.84, 0.93, Math.abs(y) + (n - 0.5) * 0.5));
        const k = Math.min(1, Math.max(0, (cl - 0.5) * 6)) * 0.85, q = (j * w + i) * 4;
        for (let m = 0; m < 3; m++) img.data[q + m] = mix(c[m], 240, k);
        img.data[q + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }

  dressSpace() {
    const w = this.worlds.space, g = this.gear;
    w.craft?.dispose();
    const c = w.craft = new B.TransformNode('craft', this.scene);
    c.parent = w.root;
    const foil = this.mat('#d09a3a', 0.95, 0.3), white = this.mat('#aeb6be', 0.2, 0.5), dark = this.mat('#4a525c', 0.6, 0.4);
    if (!w.cellMat) {
      w.cellMat = new B.PBRMaterial('cells', this.scene);
      w.cellMat.albedoTexture = this.painted(512, 256, (x, W, H) => {
        x.fillStyle = '#c3ccd6'; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 16; i++) for (let k = 0; k < 8; k++) { x.fillStyle = (i + k) % 3 ? '#16327a' : '#1e4196'; x.fillRect(i * 32 + 1, k * 32 + 1, 30, 30); }
      });
      w.cellMat.metallic = 0.6; w.cellMat.roughness = 0.28; w.cellMat.backFaceCulling = false;
    }
    const s = w.sat = new B.TransformNode('sat', this.scene);
    s.parent = c; s.rotation.set(0.25, 0.5, 0.12);
    this.put(this.box(1.3, 1.7, 1.3), s, foil);
    this.put(this.box(1.38, 0.12, 1.38), s, dark, [0, 0.8, 0]);
    this.put(this.box(1.38, 0.12, 1.38), s, dark, [0, -0.8, 0]);
    this.put(this.box(0.7, 0.8, 0.05), s, white, [0, 0.1, 0.68]);
    this.put(this.cyl(0.5, 0.36, 0.44), s, dark, [0, -0.1, 0.85], [Math.PI / 2, 0, 0]);
    this.put(this.ball(0.3), s, this.mat('#0b1a30', 0.9, 0.05), [0, -0.1, 1.05]);
    const len = g.has('space-panels') ? 4.4 : 2.1;
    for (const k of [1, -1]) {
      this.put(this.cyl(0.7, 0.09), s, dark, [k * 0.95, 0, 0], [0, 0, Math.PI / 2]);
      this.put(this.box(len, 0.05, 1.25), s, w.cellMat, [k * (1.25 + len / 2), 0, 0], [-0.7, 0, 0]);
    }
    this.put(this.cyl(1, 0.02, 0.05), s, white, [0.45, 1.3, 0.3]);
    this.put(this.ball(0.09, 8), s, this.mat('#ff5d5d', 0, 1, 3), [0.45, 1.8, 0.3]);
    w.beam = null;
    if (g.has('space-dish')) {
      const shape = Array.from({ length: 12 }, (_, i) => V(i * 0.085, (i * 0.085) ** 2 * 0.45, 0));
      const dish = new B.TransformNode('dish', this.scene);
      dish.parent = s; dish.position.set(0, -1, 0); dish.rotation.x = Math.PI;
      this.put(B.MeshBuilder.CreateLathe('l', { shape, tessellation: 32, sideOrientation: B.Mesh.DOUBLESIDE }, this.scene), dish, white);
      this.put(this.cyl(0.6, 0.03), dish, dark, [0, 0.3, 0]);
      this.put(this.ball(0.12, 10), dish, this.mat('#9ab8ff', 0, 1, 2), [0, 0.62, 0]);
      const bm = new B.StandardMaterial('beam', this.scene);
      bm.disableLighting = true; bm.emissiveColor = B.Color3.FromHexString('#6d95ff'); bm.alpha = 0.1; bm.alphaMode = B.Engine.ALPHA_ADD; bm.backFaceCulling = false;
      w.beam = bm;
      this.put(this.cyl(9, 1.9, 0.1, 24), dish, bm, [0, 5, 0]);
    }
    w.plumes = [];
    if (g.has('space-thruster')) for (const [x, z] of [[0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]]) {
      this.put(this.cyl(0.24, 0.13, 0.22), s, dark, [x, 0.95, z]);
      const pm = new B.StandardMaterial('plume', this.scene);
      pm.disableLighting = true; pm.emissiveColor = B.Color3.FromHexString('#62c4ff'); pm.alphaMode = B.Engine.ALPHA_ADD; pm.alpha = 0.5; pm.backFaceCulling = false;
      const m = this.put(this.cyl(1.1, 0.01, 0.16), s, pm, [x, 1.6, z]);
      w.plumes.push(m);
    }
    // The rest of the network: small craft on tilted rings around the planet
    const tilts = g.has('space-plane') ? [[0.5, 0], [-0.55, 0.9]] : [[0.5, 0]];
    w.fleet = [];
    const count = g.has('space-plane') ? 6 : 2;
    tilts.forEach(([x, z], pl) => {
      const orbit = new B.TransformNode('orbit', this.scene);
      orbit.parent = c; orbit.position.set(-7, -19.5, -9); orbit.rotation.set(x, 0, z);
      const R = 18.6 + pl * 1.1, path = Array.from({ length: 129 }, (_, i) => V(R * Math.cos(i / 64 * Math.PI), 0, R * Math.sin(i / 64 * Math.PI)));
      const line = B.MeshBuilder.CreateLines('path', { points: path }, this.scene);
      line.color = B.Color3.FromHexString('#8fb0ff'); line.alpha = 0.28; line.parent = orbit;
      for (let i = 0; i < count; i++) {
        const n = new B.TransformNode('mini', this.scene);
        n.parent = orbit;
        this.put(this.box(0.3, 0.4, 0.3), n, foil);
        this.put(this.box(1.5, 0.03, 0.34), n, w.cellMat);
        this.put(this.ball(0.12, 8), n, this.mat('#cfe0ff', 0, 1, 4), [0, 0.28, 0]);
        w.fleet.push({ n, R, a: (i / count) * 6.283 + pl, v: pl ? -0.05 : 0.06 });
      }
    });
    w.links = null;
    if (g.has('space-links')) {
      w.linkPts = () => { c.computeWorldMatrix(true); const p = w.fleet.map((f) => f.n.getAbsolutePosition().clone()); return p.map((q, i) => [q, i % 2 ? p[(i + 1) % p.length] : s.getAbsolutePosition().clone()]); };
      w.links = B.MeshBuilder.CreateLineSystem('links', { lines: w.linkPts(), updatable: true }, this.scene);
      w.links.color = B.Color3.FromHexString('#ff9d5c'); w.links.alpha = 0.55; w.links.parent = null;
      const old = c.dispose.bind(c), links = w.links;
      c.dispose = () => { links.dispose(); old(); };
    }
  }

  tickSpace(t, dt) {
    const w = this.worlds.space, k = 1 + this.boost * 8;
    w.earth.rotate(B.Axis.Y, dt * 0.008 * (calm ? 0.1 : 1), B.Space.LOCAL);
    if (!w.sat) return;
    w.sat.rotation.y = 0.5 + 0.18 * Math.sin(t * 0.2) + this.boost * 0.8;
    w.sat.position.y = 0.12 * Math.sin(t * 0.5) + this.boost * 0.6;
    for (const f of w.fleet) { f.a += f.v * dt * k * (calm ? 0.15 : 1); f.n.position.set(f.R * Math.cos(f.a), 0, f.R * Math.sin(f.a)); f.n.rotation.y = -f.a; }
    w.plumes.forEach((m, i) => { m.scaling.y = 0.55 + 0.1 * Math.sin(t * 30 + i) + this.boost * 1.6; });
    if (w.beam) w.beam.alpha = 0.07 + 0.04 * Math.sin(t * 3) + this.boost * 0.15;
    if (w.links) w.links = B.MeshBuilder.CreateLineSystem('links', { lines: w.linkPts(), instance: w.links });
  }

  // ---------- cyber ----------
  buildCyber() {
    const root = new B.TransformNode('cyber', this.scene);
    const grid = this.painted(1024, 1024, (g, w) => {
      g.fillStyle = '#04100d'; g.fillRect(0, 0, w, w);
      for (let i = 0; i <= 32; i++) { g.strokeStyle = i % 4 ? 'rgba(70,220,160,.13)' : 'rgba(70,220,160,.38)'; g.lineWidth = 2; g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, w); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); }
      const f = g.createRadialGradient(w / 2, w / 2, w * 0.15, w / 2, w / 2, w * 0.5);
      f.addColorStop(0, 'rgba(3,10,9,0)'); f.addColorStop(1, 'rgba(3,10,9,1)'); g.fillStyle = f; g.fillRect(0, 0, w, w);
    });
    const floor = B.MeshBuilder.CreateGround('grid', { width: 46, height: 46 }, this.scene);
    floor.material = this.flat(grid); floor.parent = root;
    const nodes = [], tower = this.mat('#17312b', 0.6, 0.35), cap = this.mat('#4be3a0', 0, 1, 1.5), warm = this.mat('#ffb45c', 0, 1, 1.8);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39996, r = 3.8 + Math.sqrt(i) * 1.32, h = 0.5 + rnd() * 2.3 * (0.4 + r / 12), x = r * Math.cos(a), z = r * Math.sin(a), b = 0.42 + rnd() * 0.3;
      this.put(this.box(b, h, b), root, tower, [x, h / 2, z]);
      this.put(this.box(b * 0.8, 0.05, b * 0.8), root, rnd() < 0.12 ? warm : cap, [x, h + 0.03, z]);
      for (let k = 0.3; k < h; k += 0.34) if (rnd() < 0.6) this.put(this.box(b + 0.02, 0.035, b * 0.5), root, cap, [x, k, z]);
      nodes.push(V(x, h + 0.05, z));
    }
    const links = nodes.map((p, i) => {
      const near = nodes.map((q, j) => [B.Vector3.Distance(p, q), j]).sort((x, y) => x[0] - y[0]);
      return [i, near[1 + (i % 2)][1]];
    }).concat(nodes.slice(0, 9).map((_, i) => [i, -1]));
    const arc = ([i, j]) => { const p = nodes[i], q = j < 0 ? V(0, 2.4, 0) : nodes[j], m = p.add(q).scale(0.5); m.y += 0.7 + B.Vector3.Distance(p, q) * 0.16; return B.Curve3.CreateQuadraticBezier(p, m, q, 16).getPoints(); };
    const paths = links.map(arc);
    const net = B.MeshBuilder.CreateLineSystem('net', { lines: paths }, this.scene);
    net.color = B.Color3.FromHexString('#3fbf8c'); net.alpha = 0.32; net.parent = root;
    const pulses = paths.slice(0, 34).map((p, i) => ({ m: this.put(this.ball(0.11, 6), root, i % 7 ? cap : warm), p, o: rnd(), v: 0.2 + rnd() * 0.3 }));
    return { root, nodes, net, pulses, tick: (t, dt) => this.tickCyber(t, dt) };
  }

  dressCyber() {
    const w = this.worlds.cyber, g = this.gear;
    w.kit?.dispose();
    const k = w.kit = new B.TransformNode('kit', this.scene);
    k.parent = w.root;
    const steel = this.mat('#22453c', 0.8, 0.25), glow = this.mat('#4be3a0', 0, 1, 2), warm = this.mat('#ffb45c', 0, 1, 2.2);
    this.put(this.cyl(0.35, 2.4, 3, 6), k, steel, [0, 0.18, 0]);
    this.put(this.cyl(0.05, 2.2, 2.2, 6), k, glow, [0, 0.38, 0]);
    w.core = this.put(B.MeshBuilder.CreatePolyhedron('core', { type: 3, size: 0.72 }, this.scene), k, steel, [0, 2.4, 0]);
    w.heart = this.put(this.ball(0.75, 12), k, this.mat('#a9ffd8', 0, 1, 1.7), [0, 2.4, 0]);
    w.core.visibility = 0.28;
    const edges = this.put(B.MeshBuilder.CreatePolyhedron('cage', { type: 3, size: 0.92 }, this.scene), w.core, this.mat('#4be3a0', 0, 1, 1.2));
    edges.material = this.wire('#4be3a0', 0.8);
    w.rings = [];
    if (g.has('cyber-cipher')) [2.7, 3.2, 3.7].forEach((d, i) => {
      const r = new B.TransformNode('ring', this.scene);
      r.parent = k; r.position.y = 2.4; r.rotation.set(0.6 * i + 0.3, 0, 0.9 * i);
      this.put(this.ring(d, 0.045), r, i === 1 ? warm : glow);
      for (let n = 0; n < 26; n += 2) { const a = (n / 26) * 6.283; this.put(this.box(0.05, 0.16, 0.12), r, steel, [d / 2 * Math.cos(a), 0, d / 2 * Math.sin(a)], [0, -a, 0]); }
      w.rings.push(r);
    });
    w.shell = null;
    if (g.has('cyber-firewall')) {
      w.shell = this.put(B.MeshBuilder.CreateIcoSphere('shell', { radius: 3.1, subdivisions: 3 }, this.scene), k, this.wire('#6fffc4', 0.22), [0, 1.7, 0]);
      const skin = new B.StandardMaterial('skin', this.scene);
      skin.disableLighting = true; skin.emissiveColor = B.Color3.FromHexString('#1d7f5e'); skin.alpha = 0.09; skin.alphaMode = B.Engine.ALPHA_ADD;
      this.put(this.ball(6.1, 24), k, skin, [0, 1.7, 0]);
    }
    w.sweep = null;
    if (g.has('cyber-scanner')) {
      const sm = new B.StandardMaterial('sweep', this.scene);
      sm.disableLighting = true; sm.emissiveColor = B.Color3.FromHexString('#58f0b0'); sm.alphaMode = B.Engine.ALPHA_ADD; sm.backFaceCulling = false;
      w.sweep = this.put(this.ring(2, 0.014), k, sm, [0, 0.15, 0]);
      this.put(this.cyl(1.3, 0.04, 0.1), k, steel, [0, 4.1, 0]);
      this.put(this.ball(0.16, 8), k, warm, [0, 4.8, 0]);
    }
    w.agents = [];
    const n = (g.has('cyber-analyst') ? 4 : 0) + (g.has('cyber-swarm') ? 5 : 0);
    for (let i = 0; i < n; i++) {
      const a = new B.TransformNode('agent', this.scene);
      a.parent = k;
      this.put(B.MeshBuilder.CreatePolyhedron('body', { type: 1, size: 0.17 }, this.scene), a, steel);
      this.put(this.ball(0.13, 8), a, warm, [0, 0, 0.16]);
      this.put(this.ring(0.56, 0.03, 24), a, glow);
      w.agents.push({ a, r: 4.4 + (i % 3) * 1.5, o: (i / n) * 6.283, h: 2.8 + (i % 4) * 0.5, v: i % 2 ? 0.28 : -0.22 });
    }
    w.net.alpha = g.has('cyber-swarm') ? 0.75 : 0.32;
  }

  wire(hex, alpha) {
    const m = new B.StandardMaterial('wire', this.scene);
    m.disableLighting = true; m.wireframe = true; m.emissiveColor = B.Color3.FromHexString(hex); m.alpha = alpha; m.backFaceCulling = false;
    return m;
  }

  tickCyber(t) {
    const w = this.worlds.cyber, k = 1 + this.boost * 5;
    w.phase = (w.phase || 0) + (t - (w.last ?? t)) * k; w.last = t;
    const p = w.phase;
    for (const u of w.pulses) { const f = ((p * u.v + u.o) % 1) * (u.p.length - 1), i = Math.floor(f); B.Vector3.LerpToRef(u.p[i], u.p[i + 1], f - i, u.m.position); }
    if (!w.core) return;
    w.core.rotation.set(p * 0.2, p * 0.35, 0);
    w.heart.scaling.setAll(0.9 + 0.08 * Math.sin(t * 2.2) + this.boost * 0.5);
    w.rings.forEach((r, i) => { r.rotation.y = p * (0.3 + i * 0.17) * (i % 2 ? -1 : 1); });
    if (w.shell) w.shell.rotation.y = p * 0.06;
    if (w.sweep) { const f = (p * 0.22) % 1; w.sweep.scaling.set(1 + f * 11, 1, 1 + f * 11); w.sweep.material.alpha = (1 - f) * 0.8; }
    for (const q of w.agents) { const a = q.o + p * q.v; q.a.position.set(q.r * Math.cos(a), q.h + 0.25 * Math.sin(p + q.o), q.r * Math.sin(a)); q.a.rotation.y = -a + (q.v > 0 ? 0 : Math.PI); }
  }

  // ---------- control ----------
  tick(dt) {
    const world = this.view === 'avatar' ? 'air' : this.view;
    this.worlds[world]?.tick(this.time, dt);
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
    const [a0, a1, b0, b1, r0, r1] = VIEWS[this.view].lim, c = this.cam, z = this.zoom();
    c.lowerAlphaLimit = a0; c.upperAlphaLimit = a1; c.lowerBetaLimit = b0; c.upperBetaLimit = b1; c.lowerRadiusLimit = r0 * z; c.upperRadiusLimit = r1 * z;
  }

  // Pull back on narrow views so the model still fits.
  zoom() {
    const r = this.canvas.getBoundingClientRect(), free = (r.width * (1 - this.shift)) / Math.max(1, r.height);
    return Math.min(2.1, Math.max(1, 1.25 / free));
  }

  reframe() { if (this.ok && this.view) this.show(this.view, true); }

  // shift: the share of the width, from the left, that a panel covers.
  show(view, again = false, shift = this.shift) {
    if (!this.ok) return;
    const world = view === 'avatar' ? 'air' : view, first = !this.view;
    const changed = view !== this.view || shift !== this.shift;
    const sameWorld = this.view && (this.view === 'avatar' ? 'air' : this.view) === world;
    this.view = view; this.shift = shift;
    if (!this.worlds[world]) { this.worlds[world] = this['build' + world[0].toUpperCase() + world.slice(1)](); this.dress(world); }
    for (const [k, w] of Object.entries(this.worlds)) { w.root.setEnabled(k === world); if (k === 'space' && w.links) w.links.setEnabled(k === world); }
    const mood = {
      air: ['#0a0e14', 3.4, '#ffe0bd', 0.9, 1.15], space: ['#02040a', 4.2, '#fff4e4', 0.1, 1.5], cyber: ['#030b0a', 1.2, '#b9ffe2', 0.35, 0.35],
    }[world];
    const c = B.Color3.FromHexString(mood[0]).toLinearSpace();
    this.scene.clearColor = new B.Color4(c.r, c.g, c.b, 1);
    this.sun.intensity = mood[1]; this.sun.diffuse = C(mood[2]); this.fill.intensity = mood[3]; this.scene.environmentIntensity = mood[4];
    this.sun.direction = world === 'space' ? V(-0.8, -0.35, -0.5) : V(-0.5, -1, -0.6);
    if (!changed && !again) return;
    const v = VIEWS[view], cam = this.cam, z = this.zoom(), to = { a: v.a, b: v.b, r: v.r * z, t: V(...v.t) };
    for (const k of ['lowerAlphaLimit', 'upperAlphaLimit', 'lowerBetaLimit', 'upperBetaLimit', 'lowerRadiusLimit', 'upperRadiusLimit']) cam[k] = null;
    const width = 2 * to.r * Math.tan(cam.fov / 2) * this.engine.getAspectRatio(cam);
    cam.targetScreenOffset.x = (this.shift / 2) * width;
    const from = first || !sameWorld ? { a: to.a - 0.35, b: to.b, r: to.r * 1.18, t: to.t.clone() } : { a: cam.alpha, b: cam.beta, r: cam.radius, t: cam.target.clone() };
    this.fly = { from, to, k: 0 };
  }

  dress(world) { this['dress' + world[0].toUpperCase() + world.slice(1)](); }

  outfit(gear, look) {
    const sig = JSON.stringify([[...gear].sort(), look]);
    if (sig === this.sig) return;
    this.sig = sig; this.gear = gear;
    if (look) this.look = { ...this.look, ...look };
    if (this.ok) for (const w of Object.keys(this.worlds)) this.dress(w);
  }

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
