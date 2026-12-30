// The rules of the three Phase 1 games. No drawing happens here: see phase1-view.js.
// Each game moves in steps of 1/60 second. Input: left, right, up, down, act, and point (where the mouse aims, or null).
export const STEP = 1 / 60, LIVES = 3, SITES = 8;
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pad = (n) => String(n).padStart(2, '0');
const rng = (n) => { n = (n * 7919) % 2147483646 + 1; const f = () => (n = (n * 16807) % 2147483647) / 2147483647; f(); f(); return f; };
export const turn = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;       // the shortest way around a circle

/** The lines of intel.txt for one run. The same rule is in server/content/phases.py. */
export const intelFile = (s, response) => s.names.map((n, i) => `${n},${s.guarded[response].includes(i) ? 'guarded' : 'clear'},${pad(5 + i)}${pad((i * 17) % 60)}`);

/** What every game shares: eight sites, lives, and stars. */
export class Phase {
  /** at: the scenario number, 0 to 2. risk: 0 to 5, from the plan. guarded: site numbers. */
  constructor({ at = 0, response = 0, risk = 1, guarded = [], hard = false }) {
    this.at = at; this.response = response; this.risk = risk; this.hard = hard; this.rand = rng(at * 2 + response + 1);
    this.sites = Array.from({ length: SITES }, (_, i) => ({ i, guarded: guarded.includes(i), done: false }));
    this.time = 0; this.events = []; this.lives = hard ? 1 : LIVES; this.lost = 0; this.over = null; this.safe = 0;
  }
  get done() { return this.sites.filter((s) => s.done).length; }
  say(name, x = this.x, y = this.y, more) { this.events.push({ name, x, y, ...more }); }
  hurt(why) { if (this.safe > 0 || this.over) return false; this.lost++; this.lives--; this.safe = 2.2; this.say('hurt', this.x, this.y, { why }); if (this.lives <= 0) this.over = 'lives'; return true; }
  finish() { this.over = this.done >= this.need ? 'won' : 'short'; }
  /** One star for finishing, a second for nearly everything with one life lost at most, a third for a clean run. */
  stars() { if (this.over !== 'won') return 0; const all = this.done >= this.goal && !this.waste; return all && !this.lost ? 3 : this.done >= this.goal - 1 && this.lost <= 1 ? 2 : 1; }
  begin(k) { if (this.over) return false; this.time += STEP; this.safe = Math.max(0, this.safe - STEP); this.tap = k.act && !this.was; this.was = k.act; return true; }
}

// ---------- Airlift: drop supplies on the clear sites, then land ----------
export const GAP = 1000, RADAR = 340, ZONE = 75, BLAST = 62, FUSE = 0.95, SOFT = 125, RUNWAY = 1500;
const LOW = 50, REACH = 520;
export class Airlift extends Phase {
  constructor(o) {
    super(o); this.need = 3; this.goal = SITES - this.sites.filter((s) => s.guarded).length; this.waste = 0;
    this.sites.forEach((s, i) => { s.x = 900 + i * GAP; s.y = LOW; s.wait = 0.6; });
    this.hills = Array.from({ length: SITES }, (_, i) => 80 + this.rand() * 130); this.winds = Array.from({ length: SITES + 1 }, () => Math.round((this.rand() - 0.5) * 90));
    this.start = 900 + (SITES - 1) * GAP + 800; this.end = this.start + RUNWAY; this.x = 0; this.y = 210; this.vx = 200; this.vy = 0;
    this.crates = this.goal + 3; this.falling = []; this.bursts = []; this.rest = 0; this.lone = 2; this.ground = false;
  }
  /** Height of the ground. Sites and the runway are flat, with a hill between each pair of sites. */
  land(x) { const f = (x - 900) / GAP, i = Math.floor(f), t = (f - i - 0.22) / 0.56; return LOW + (i >= 0 && i < SITES - 1 && t > 0 && t < 1 ? this.hills[i] * Math.sin(Math.PI * t) ** 2 : 0); }
  wind(x = this.x) { return this.winds[clamp(Math.round((x - 900) / GAP), 0, SITES)]; }
  fall(c) { c.t += STEP; if (c.t < 0.35) c.vy -= 500 * STEP; else { c.vy += (-105 - c.vy) * 5 * STEP; c.vx += (this.wind(c.x) - c.vx) * 2.4 * STEP; } c.x += c.vx * STEP; c.y += c.vy * STEP; return c.y > this.land(c.x) + 8; }
  /** Where a crate would land if it left the aircraft now. */
  aim() { const c = { x: this.x, y: this.y - 14, vx: this.vx, vy: 0, t: 0 }; for (let i = 0; i < 900 && this.fall(c); i++); return c.x; }
  shoot(x, y) { this.bursts.push({ x, y, t: 0 }); }
  step(k) {
    if (!this.begin(k)) return; const p = k.point;
    if (this.ground) {
      this.vx = Math.max(0, this.vx - (k.left ? 130 : 75) * STEP); this.x += this.vx * STEP;
      if (this.x > this.end) { this.around('end'); } else if (this.vx === 0) { this.say('land'); this.finish(); }
    } else {
      const go = p ? clamp((p.x - this.x - 60) * 0.6, -55, 75) : (k.right ? 75 : 0) - (k.left ? 55 : 0), lift = p ? clamp((p.y - this.y) * 3.2, -195, 195) : ((k.up ? 1 : 0) - (k.down ? 1 : 0)) * 195;
      this.vx += (200 + go - this.vx) * 3 * STEP; this.vy += (lift - this.vy) * 7 * STEP; this.x += this.vx * STEP; this.y = Math.min(480, this.y + this.vy * STEP);
      const low = Math.max(this.land(this.x - 34), this.land(this.x), this.land(this.x + 34)) + 15;
      if (this.y < low) {
        if (this.x > this.start && this.x < this.end && this.vy > -SOFT) { this.ground = true; this.y = LOW + 15; this.vy = 0; this.say('touch'); }
        else { const strip = this.x > this.start; this.hurt(strip ? 'hard' : 'ground'); this.y = low; this.vy = Math.max(this.vy, 170); }
      }
      if (this.x > this.end - 150) this.around('past');
      this.rest -= STEP; if (this.tap && this.crates > 0 && this.rest <= 0 && this.x < this.start - 200) { this.crates--; this.rest = 0.5; this.falling.push({ x: this.x, y: this.y - 14, vx: this.vx, vy: 0, t: 0 }); this.say('drop'); }
    }
    this.falling = this.falling.filter((c) => { if (this.fall(c)) return true; this.landed(c); return false; });
    this.guns();
  }
  landed(c) {
    const s = this.sites.find((q) => Math.abs(q.x - c.x) <= ZONE);
    if (!s || s.done) return this.say('miss', c.x, c.y); if (s.guarded) { this.waste++; s.taken = true; return this.say('taken', c.x, c.y); } s.done = true; this.say('good', c.x, c.y);
  }
  // Too fast, too far or too hard: fly the approach again.
  around(why) { this.hurt(why); if (this.over) return; this.ground = false; this.x = this.start - 650; this.y = 230; this.vx = 200; this.vy = 0; this.safe = 2.2; }
  guns() {
    const every = 1.75 - this.risk * 0.13, x = this.x + this.vx * FUSE, y = clamp(this.y + this.vy * 0.35, 70, 470);
    if (!this.ground && this.x < this.start - 100) {
      for (const s of this.sites) if (s.guarded && Math.abs(s.x - this.x) < REACH) { s.wait -= STEP; if (s.wait <= 0) { s.wait = every; this.shoot(x, y); } }
      if (this.y > RADAR) { this.lone -= STEP; if (this.lone <= 0) { this.lone = 0.8; this.shoot(x, y); this.say('radar'); } } else this.lone = Math.min(1.2, this.lone + STEP);
    }
    for (const b of this.bursts) { const was = b.t; b.t += STEP; if (was < FUSE && b.t >= FUSE) { this.say('boom', b.x, b.y); if (!this.ground && Math.hypot((this.x - b.x) * 0.85, this.y - b.y) < BLAST + 8) this.hurt('gun'); } }
    this.bursts = this.bursts.filter((b) => b.t < FUSE + 0.35);
  }
}

// ---------- Coverage: release satellites so every site is watched ----------
export const PLANET = 120, RING = 245, BELT = 208, NEAR = 143, FAR = 188, ARC = 0.6, WINDOW = 90, READY = 4.5, WARN = 1;
const RISE = 56;
export class Coverage extends Phase {
  constructor(o) {
    super(o); this.need = 6; this.goal = SITES; this.sites.forEach((s, i) => { s.a = turn((i * TAU) / SITES + (this.rand() - 0.5) * 0.24); s.wait = 3 + this.rand() * 4; s.seen = 0; });
    this.a = -Math.PI / 2; this.r = 165; this.va = 0.25; this.left = 8; this.rest = 1; this.ring = []; this.rising = []; this.shots = [];
    const junk = (n, r, v) => Array.from({ length: n }, (_, i) => ({ a: ((i + this.rand() * 0.5) / n) * TAU, r, v, size: 7 + this.rand() * 4, spin: this.rand() * 6 }));
    this.junk = [...junk(4 + Math.ceil(this.risk / 2), BELT, -0.42), ...junk(1, 150, -0.35), ...junk(1, 180, 0.62)].filter((j) => j.r === BELT || Math.abs(turn(j.a - this.a)) > 0.8);
  }
  get x() { return this.r * Math.cos(this.a); } get y() { return this.r * Math.sin(this.a); }
  get clock() { return Math.max(0, WINDOW - this.time); }
  need2(s) { return s.guarded ? 2 : 1; }
  climb(q) { q.va *= 1 - 1.1 * STEP; q.a += q.va * STEP; q.r += RISE * STEP; return q.r < RING; }
  /** Where a satellite released now would end up, and whether debris would hit it on the way. */
  ghost() {
    const q = { a: this.a, r: this.r, va: this.va }; let t = 0, hit = false;
    while (this.climb(q)) { t += STEP; for (const j of this.junk) if (Math.abs(j.r - q.r) < j.size + 9 && Math.abs(turn(j.a + j.v * t - q.a)) * q.r < j.size + 9) hit = true; } return { a: turn(q.a), hit };
  }
  count() { for (const s of this.sites) { s.seen = this.ring.filter((q) => Math.abs(turn(q.a - s.a)) <= ARC).length; if (!s.done && s.seen >= this.need2(s)) { s.done = true; this.say('good', PLANET * Math.cos(s.a), PLANET * Math.sin(s.a)); } } }
  step(k) {
    if (!this.begin(k)) return; const p = k.point; let push = (k.right ? 1 : 0) - (k.left ? 1 : 0), climb = (k.up ? 1 : 0) - (k.down ? 1 : 0);
    if (p) { push = clamp(turn(Math.atan2(p.y, p.x) - this.a) * 2.5, -1, 1); climb = clamp((Math.hypot(p.x, p.y) - this.r) / 12, -1, 1); }
    this.va += ((push ? push * 0.95 : p ? 0 : 0.12) - this.va) * 3 * STEP; this.a = turn(this.a + this.va * STEP); this.r = clamp(this.r + climb * 75 * STEP, NEAR, FAR);
    this.rest = Math.max(0, this.rest - STEP); if (this.tap && this.left > 0 && !this.rest) { this.left--; this.rest = READY; this.rising.push({ a: this.a, r: this.r, va: this.va }); this.say('drop'); }
    for (const j of this.junk) { j.a = turn(j.a + j.v * STEP); if (this.touch(j, this)) this.hurt('junk'); }
    this.rising = this.rising.filter((q) => {
      if (this.junk.some((j) => this.touch(j, q))) { this.say('boom', q.r * Math.cos(q.a), q.r * Math.sin(q.a)); this.say('miss'); return false; }
      if (this.climb(q)) return true; this.ring.push({ a: turn(q.a) }); this.say('land', RING * Math.cos(q.a), RING * Math.sin(q.a)); this.count(); return false;
    });
    this.missiles();
    if (this.over) return; if (this.done === SITES) this.finish(); else if (this.time >= WINDOW || (!this.left && !this.rising.length)) this.finish();
  }
  touch(j, q) { return Math.abs(j.r - q.r) < j.size + 9 && Math.abs(turn(j.a - q.a)) * q.r < j.size + 9; }
  missiles() {
    const every = 8 - this.risk * 0.7;
    for (const s of this.sites) if (s.guarded) {
      const close = Math.abs(turn(s.a - this.a)) < 0.9; if (s.wait > 0) { s.wait -= STEP; continue; } if (!close || this.shots.some((m) => m.wait > 0)) continue;
      const x = PLANET * Math.cos(s.a), y = PLANET * Math.sin(s.a), a = this.a + this.va * WARN * 0.9, tx = this.r * Math.cos(a), ty = this.r * Math.sin(a), d = Math.hypot(tx - x, ty - y) || 1;
      this.shots.push({ x, y, x0: x, y0: y, vx: ((tx - x) / d) * 170, vy: ((ty - y) / d) * 170, wait: WARN }); s.wait = every; this.say('warn', x, y);
    }
    for (const m of this.shots) { if (m.wait > 0) { m.wait -= STEP; continue; } m.x += m.vx * STEP; m.y += m.vy * STEP; if (Math.hypot(m.x - this.x, m.y - this.y) < 15 && this.hurt('missile')) { m.gone = true; this.say('boom', m.x, m.y); } }
    this.shots = this.shots.filter((m) => !m.gone && Math.hypot(m.x, m.y) < 300);
  }
}

// ---------- Quiet map: scan every node without being seen ----------
export const CELL = 60, COLS = 16, ROWS = 9, SCAN = 1.5, CLOSE = 66, SIGHT = 165, CONE = 0.45, BEAM = 135, SWEEP = 0.32, TRACE = 150, PACE = 180;
// S is the gateway, # is a wall and 1 to 8 are the nodes. Each patrol walks between its two cells and back.
export const MAPS = [
  { rows: ['S....#....2.....', '..##.#.##...##.3', '..#....#....#...', '....1..#.##.#.4.', '.##.#......#....', '.#..#.##.5...##.', '...8...#...#..#.', '.#.##.....##....', '.7....#.6.......'], patrols: [[[6, 0], [5, 7]], [[11, 1], [12, 8]], [[3, 6], [0, 5]]] },
  { rows: ['..1...##...3....', '.##.#....##..##.', '.#..#.##..#...#.', '...2..#.....#.4.', 'S.##....##.##...', '..#..##.5#....#.', '.....#.....##.#.', '.#.#...##.....6.', '.8.##...7.#.....'], patrols: [[[5, 0], [6, 4]], [[8, 1], [11, 3]], [[13, 4], [11, 7]]] },
  { rows: ['....2.#...3.....', '.##...#.##..#.#.', '.#.##...#...#.4.', '1..#..#...##....', '..#..##.#..#.##.', '.....#..S#...#..', '.##.#..##..#...5', '.#8...#...##.#..', '....#...7....6..'], patrols: [[[1, 4], [4, 5]], [[7, 0], [9, 3]], [[12, 5], [11, 8]]] },
];
const mid = ([c, r]) => ({ x: (c + 0.5) * CELL, y: (r + 0.5) * CELL });
export class QuietMap extends Phase {
  constructor(o) {
    super(o); this.need = 6; this.goal = SITES; const M = (this.map = MAPS[this.at]); this.alarm = 0; this.speed = 70 + this.risk * 5;
    M.rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'S') this.gate = mid([c, r]); else if (/\d/.test(ch)) Object.assign(this.sites[ch - 1], mid([c, r]), { scan: 0, from: this.rand() * TAU, way: this.rand() < 0.5 ? -1 : 1 }); }));
    this.beats = M.patrols.map(([a, b], i) => { const path = this.route(a, b).map(mid); return { path, long: (path.length - 1) * CELL, shift: this.rand() * path.length * CELL }; }); this.x = this.gate.x; this.y = this.gate.y; this.back = this.gate; this.home = true;
  }
  wall(x, y) { const row = this.map.rows[Math.floor(y / CELL)]; return !row || (row[Math.floor(x / CELL)] ?? '#') === '#'; }
  /** The shortest path between two cells. */
  route([a, b], [c, d]) {
    const key = (q) => q[0] + q[1] * COLS, from = new Map([[key([a, b]), null]]), line = [[a, b]];
    for (const q of line) { if (q[0] === c && q[1] === d) { const out = []; for (let n = q; n; n = from.get(key(n))) out.unshift(n); return out; } for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const n = [q[0] + x, q[1] + y]; if (!from.has(key(n)) && !this.wall(mid(n).x, mid(n).y)) { from.set(key(n), q); line.push(n); } } }
    return null;
  }
  /** Where a patrol is and which way it looks at any time. It turns smoothly at corners. */
  patrol(b, t) {
    const spot = (d) => { d = ((d % (2 * b.long)) + 2 * b.long) % (2 * b.long); if (d > b.long) d = 2 * b.long - d; const i = Math.min(b.path.length - 2, Math.floor(d / CELL)), f = d / CELL - i, p = b.path[i], q = b.path[i + 1]; return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f }; };
    const d = b.shift + t * this.speed, p = spot(d), q = spot(d + 22), r = spot(d - 6); return { ...p, a: Math.atan2(q.y - r.y, q.x - r.x) };
  }
  /** Everything that can see, at time t: patrols, then the sensors on guarded nodes. */
  eyes(t = this.time) { return [...this.beats.map((b) => ({ ...this.patrol(b, t), far: SIGHT, wide: CONE })), ...this.sites.filter((s) => s.guarded).map((s) => ({ x: s.x, y: s.y, a: s.from + s.way * t * (0.85 + this.risk * 0.05), far: BEAM, wide: SWEEP, fixed: true }))]; }
  sees(e, x, y, room = 6) {
    const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d < 24 + room) return true; if (d > e.far + room || Math.abs(turn(Math.atan2(dy, dx) - e.a)) > e.wide + room / Math.max(30, d)) return false;
    for (let i = 8; i < d; i += 8) if (this.wall(e.x + (dx * i) / d, e.y + (dy * i) / d)) return false; return true;
  }
  step(k) {
    if (!this.begin(k)) return; const p = k.point; let dx = (k.right ? 1 : 0) - (k.left ? 1 : 0), dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    if (p) { dx = p.x - this.x; dy = p.y - this.y; if (Math.hypot(dx, dy) < 4) dx = dy = 0; }
    const d = Math.hypot(dx, dy), near = this.sites.find((s) => !s.done && Math.hypot(s.x - this.x, s.y - this.y) < CLOSE), hold = k.act && near; this.near = near || null; this.moving = d > 0 && !hold;
    if (this.moving) { const free = (x, y) => [[11, 11], [-11, 11], [11, -11], [-11, -11]].every(([a, b]) => !this.wall(x + a, y + b)), x = this.x + (dx / d) * PACE * STEP, y = this.y + (dy / d) * PACE * STEP; if (free(x, this.y)) this.x = x; if (free(this.x, y)) this.y = y; this.face = Math.atan2(dy, dx); }
    if (hold) { near.scan += STEP; if (near.scan >= SCAN) { near.done = true; if (!near.guarded) this.back = near; this.say('good', near.x, near.y); if (this.done === this.need) this.say('enough'); } }
    this.spotted = this.safe <= 0 && this.eyes().some((e) => this.sees(e, this.x, this.y));
    if (this.spotted && this.alarm === 0) this.say('warn'); this.alarm = clamp(this.alarm + (this.spotted ? STEP / 0.6 : -STEP / 1.6), 0, 1);
    if (this.alarm >= 1) { this.hurt('seen'); this.alarm = 0; if (!this.over) { this.x = this.back.x; this.y = this.back.y; } }
    const at = Math.hypot(this.x - this.gate.x, this.y - this.gate.y) < 30; if (at && this.done >= this.need && !this.over && (this.done === SITES || !this.home)) { this.finish(); this.say('land'); } this.home = at;
    if (!this.over && this.time >= TRACE) this.over = 'time';
  }
  get clock() { return Math.max(0, TRACE - this.time); }
}
export const GAMES = { air: Airlift, space: Coverage, cyber: QuietMap };
