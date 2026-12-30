// The rules of the three Phase 4 games. No drawing happens here: see phase4-view.js.
// Input is the same as in phase1.js. Each game has eight places, kept in sites, and the urgent ones can't wait.
import { SITES, STEP } from './phase1.js';
import { Threats } from './phase2.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
/** The lines of reports.txt for one run. The same rule is in server/content/phases.py. */
export const reportFile = (names, urgent, response) => names.map((n, i) => { const hot = urgent.includes(i), waiting = hot ? 60 + i * 5 : 40 + i * 6; return `${n},${waiting},${hot ? (i * 3 + response) % 10 : waiting - 5 - ((i * 7 + response * 3) % 30)}`; });

class Relief extends Threats {
  axis(k) { return [(k.right ? 1 : 0) - (k.left ? 1 : 0), (k.up ? 1 : 0) - (k.down ? 1 : 0)]; }
  /** Give each urgent place its own clock, in seconds. */
  clocks(times) { this.sites.filter((s) => s.strong).forEach((s, i) => { s.left = times[i] - this.risk * 2 + (this.wide ? 10 : 0); }); }
  /** Run the clocks. A place whose clock runs out is gone. */
  tick(paused = () => false) { for (const s of this.sites) if (s.strong && !s.done && !s.gone && !paused(s)) { s.left -= STEP; if (s.left <= 0) { s.gone = true; this.say('away', s.x, s.y); } } }
  /** End the game when time is up, nothing is left to do, or the goal is out of reach. */
  settle() { const left = this.sites.filter((s) => !s.gone).length; if (!this.over && (this.time >= this.window || left < this.need || this.sites.every((s) => s.done || s.gone))) this.finish(); }
}

// ---------- Airlift to safety: land, load, and bring people home ----------
export const HOME = 150, FIRST = 640, GAP = 400, LOW = 50, PAD = 80, SEATS = 3, BOARD = 1.2, AID = 40, GENTLE = 125, FLIGHT = 220, TOP = 480;
export class Rescue extends Relief {
  constructor(o) {
    super(o); this.window = FLIGHT; this.sites.forEach((s, i) => { s.x = FIRST + i * GAP; s.y = LOW; s.load = 0; s.on = false; }); this.clocks([60, 85, 110]);
    this.hills = Array.from({ length: SITES }, () => 40 + this.roll() * 110); this.crates = 4; this.falling = []; this.shots = []; this.rest = 0; this.way = 1; this.lead = this.wide ? 1 : 0.65; this.long = FIRST + (SITES - 1) * GAP + 260; this.start();
    const count = 2 + Math.ceil(this.risk * 0.6); this.guns = Array.from({ length: count }, (_, i) => { const x = FIRST + GAP * (Math.floor(((i + 0.5) * (SITES - 1)) / count) + 0.5); return { x, y: this.land(x) + 8, wait: 0.6 + this.roll(), warn: 0 }; });
  }
  start() { this.x = HOME; this.y = this.land(HOME) + 16; this.vx = this.vy = 0; this.down = true; }
  /** Height of the ground. The base and every place are flat, with a hill between each pair. */
  land(x) { const f = (x - FIRST) / GAP + 1, i = Math.floor(f), t = (f - i - 0.25) / 0.5; return LOW + (i >= 0 && i < SITES && t > 0 && t < 1 ? this.hills[i] * Math.sin(Math.PI * t) ** 2 : 0); }
  get aboard() { return this.sites.filter((s) => s.on); }
  /** The place the helicopter is standing at, if people there are waiting. */
  get here() { return this.down ? this.sites.find((s) => Math.abs(s.x - this.x) < PAD && !s.done && !s.gone && !s.on) : null; }
  crash(why) { if (!this.hurt(why)) return; for (const s of this.aboard) { s.on = false; s.load = 0; } if (!this.over) { this.start(); this.shots = []; } }
  step(k) {
    if (!this.begin(k)) return; const p = k.point; let [dx, dy] = this.axis(k); if (p) { dx = clamp((p.x - this.x) / 130, -1, 1); dy = clamp((p.y - this.y) / 60, -1, 1); if (Math.abs(p.x - this.x) < 14) dx = 0; }
    if (this.down && dy <= 0) { dx = 0; this.vx *= 0.85; } this.vx += (dx * 310 - this.vx) * 2.4 * STEP; this.vy += (dy * 185 - this.vy) * 4.5 * STEP; if (Math.abs(this.vx) > 25) this.way = Math.sign(this.vx);
    this.x = clamp(this.x + this.vx * STEP, 40, this.long); this.y = Math.min(TOP, this.y + this.vy * STEP);
    const low = Math.max(this.land(this.x - 26), this.land(this.x), this.land(this.x + 26)) + 16, flat = low - LOW < 17;
    if (this.y <= low) { if (!flat || this.vy < -GENTLE) { const hard = flat; this.y = low; this.vy = 120; this.crash(hard ? 'hard' : 'ground'); } else { if (!this.down) this.say('touch'); this.y = low; this.vy = 0; this.down = true; } } else if (this.y > low + 3) this.down = false;
    if (this.over) return; this.rest -= STEP; if (this.tap && !this.down && this.crates && this.rest <= 0) { this.crates--; this.rest = 0.5; this.falling.push({ x: this.x, y: this.y - 14, vx: this.vx, vy: 0 }); this.say('drop'); }
    for (const c of this.falling) { c.vy += (-130 - c.vy) * 3 * STEP; c.vx *= 1 - 2.2 * STEP; c.x += c.vx * STEP; c.y += c.vy * STEP; if (c.y < this.land(c.x) + 8) { c.gone = true; const s = this.sites.find((q) => q.strong && !q.done && !q.gone && !q.on && Math.abs(q.x - c.x) < PAD); if (s) { s.left += AID; this.say('aid', c.x, c.y); } else this.say('miss', c.x, c.y); } } this.falling = this.falling.filter((c) => !c.gone);
    const s = this.here; if (s && this.aboard.length < SEATS && Math.abs(this.vx) < 40) { s.load += STEP; if (s.load >= BOARD) { s.on = true; this.say('aboard', s.x, s.y); } }
    if (this.down && Math.abs(this.x - HOME) < PAD + 20) { this.crates = 4; for (const q of this.aboard) { q.on = false; q.done = true; this.say('good', this.x, this.y); } }
    for (const q of this.guns) { q.wait -= STEP; // Guns can't see a helicopter on the ground, because the hills hide it.
      const far = Math.abs(q.x - this.x) > 340 || this.down; if (far) { q.warn = 0; continue; } if (q.wait <= 0 && !q.warn) q.warn = this.lead; if (q.warn) { q.warn = Math.max(0, q.warn - STEP); if (!q.warn) { q.wait = 3 - this.risk * 0.14; const v = 160 + this.risk * 6, soon = (Math.hypot(q.x - this.x, q.y - this.y) / v) * 0.6, a = Math.atan2(this.y + this.vy * soon - q.y, this.x + this.vx * soon - q.x); this.shots.push({ x: q.x, y: q.y + 8, vx: v * Math.cos(a), vy: v * Math.sin(a), t: 0 }); this.say('shoot', q.x, q.y); } } }
    for (const b of this.shots) { b.t += STEP; b.x += b.vx * STEP; b.y += b.vy * STEP; if (b.t > 3 || b.y < this.land(b.x)) b.gone = true; else if (near(b, this, 20) && !this.safe) { b.gone = true; this.crash('shot'); break; } } this.shots = this.shots.filter((b) => !b.gone);
    this.tick((q) => q.on || q === s); this.settle();
  }
}

// ---------- Bring the signal back: dock with broken satellites ----------
export const ROOM = { w: 960, h: 540 }, DEPOT = { x: 480, y: 270, r: 46 }, REACH = 46, BODY = 21, SLOW = 75, RAM = 135, REPAIR = 1.7, HOLD = 2, ORBIT = 130;
const SPOTS = [[120, 100], [340, 80], [610, 85], [840, 115], [865, 385], [650, 465], [370, 455], [115, 400]];
export class Repair extends Relief {
  constructor(o) {
    super(o); this.window = ORBIT; this.x = DEPOT.x; this.y = DEPOT.y; this.vx = this.vy = 0; this.parts = HOLD; this.sites.forEach((s, i) => { s.cx = SPOTS[i][0] + (this.roll() - 0.5) * 30; s.cy = SPOTS[i][1] + (this.roll() - 0.5) * 30; s.sway = this.roll() * TAU; s.fix = 0; }); this.drift(); this.clocks([38, 58, 78]);
    this.rocks = Array.from({ length: 5 + this.risk }, (_, i) => { const a = this.roll() * TAU, v = 45 + this.roll() * 40 + this.risk * 4; return { x: i % 2 ? this.roll() * ROOM.w : (i % 4) * 480, y: i % 2 ? (i % 4 > 1 ? 0 : ROOM.h) : this.roll() * ROOM.h, vx: v * Math.cos(a), vy: v * Math.sin(a), r: 11 + this.roll() * 9 }; });
  }
  drift() { for (const s of this.sites) { const a = s.sway + this.time * 0.35; s.x = s.cx + 24 * Math.cos(a); s.y = s.cy + 24 * Math.sin(a); } }
  get speed() { return Math.hypot(this.vx, this.vy); }
  step(k) {
    if (!this.begin(k)) return; this.drift(); const p = k.point; let [dx, dy] = this.axis(k); dy = -dy;
    if (p) { const wx = clamp((p.x - this.x) * 1.6, -190, 190), wy = clamp((p.y - this.y) * 1.6, -190, 190); dx = clamp((wx - this.vx) / 45, -1, 1); dy = clamp((wy - this.vy) / 45, -1, 1); } const d = Math.max(1, Math.hypot(dx, dy)); this.push = { x: dx / d, y: dy / d };
    this.vx += (dx / d) * 240 * STEP; this.vy += (dy / d) * 240 * STEP; if (k.act) { this.vx *= 1 - 3.6 * STEP; this.vy *= 1 - 3.6 * STEP; } const v = this.speed; if (v > 250) { this.vx *= 250 / v; this.vy *= 250 / v; } this.x += this.vx * STEP; this.y += this.vy * STEP;
    if (this.x < 22 || this.x > ROOM.w - 22) { this.x = clamp(this.x, 22, ROOM.w - 22); this.vx *= -0.4; } if (this.y < 22 || this.y > ROOM.h - 22) { this.y = clamp(this.y, 22, ROOM.h - 22); this.vy *= -0.4; }
    if (this.parts < HOLD && near(this, DEPOT, DEPOT.r)) { this.parts = HOLD; this.say('stock'); }
    this.at = null; for (const s of this.sites) {
      const gap = Math.hypot(s.x - this.x, s.y - this.y); if (gap < BODY + 13) { if (this.speed > RAM && !this.safe) this.hurt('ram'); const nx = (this.x - s.x) / (gap || 1), ny = (this.y - s.y) / (gap || 1); this.x = s.x + nx * (BODY + 13); this.y = s.y + ny * (BODY + 13); const into = this.vx * nx + this.vy * ny; if (into < 0) { this.vx -= into * 1.3 * nx; this.vy -= into * 1.3 * ny; } }
      if (s.done || s.gone || gap > REACH + 6) continue; if (this.parts && this.speed < SLOW) { this.at = s; s.fix += STEP; if (s.fix >= REPAIR) { s.done = true; this.parts--; this.say('good', s.x, s.y); } }
    }
    for (const r of this.rocks) { r.x += r.vx * STEP; r.y += r.vy * STEP; if (r.x < -30) r.x = ROOM.w + 30; if (r.x > ROOM.w + 30) r.x = -30; if (r.y < -30) r.y = ROOM.h + 30; if (r.y > ROOM.h + 30) r.y = -30; if (near(r, this, r.r + 14) && this.hurt('junk')) { this.vx = r.vx; this.vy = r.vy; } }
    if (!this.over) { this.tick((s) => s === this.at); this.settle(); }
  }
}

// ---------- Hold the line: stop attacks before they reach the city ----------
export const CITY = { w: 960, h: 540, y: 470 }, SHIFT = 90, OPEN = 0.2, BURST = 1.25, WIDE = 54, CHARGES = 4;
export const reach = (b) => { const t = b.t - OPEN; return t <= 0 ? 0 : t < 0.35 ? (WIDE * t) / 0.35 : t < 0.75 ? WIDE : Math.max(0, WIDE * (1 - (t - 0.75) / (BURST - OPEN - 0.75))); };
export class Defend extends Relief {
  constructor(o) {
    super(o); this.window = SHIFT; this.x = 480; this.y = 250; this.bursts = []; this.falls = []; this.charge = CHARGES; this.next = 1; this.mail = 8; this.refill = this.wide ? 0.62 : 0.75;
    this.sites.forEach((s, i) => { s.x = 76 + i * 115.4; s.y = CITY.y; s.hp = s.full = s.strong ? 1 : 2; s.done = true; });
  }
  drop(x, y, to, v, more) { const a = Math.atan2(CITY.y - 14 - y, this.sites[to].x - x); this.falls.push({ x, y, x0: x, y0: y, vx: v * Math.cos(a), vy: v * Math.sin(a), v, to, ...more }); }
  step(k) {
    if (!this.begin(k)) return; const p = k.point; let [dx, dy] = this.axis(k); if (p) { this.x += (p.x - this.x) * 0.35; this.y += (p.y - this.y) * 0.35; } else { this.x += dx * 520 * STEP; this.y -= dy * 520 * STEP; } this.x = clamp(this.x, 10, CITY.w - 10); this.y = clamp(this.y, 20, CITY.y - 45);
    this.charge = Math.min(CHARGES, this.charge + STEP / this.refill); if (this.tap) { if (this.charge >= 1) { this.charge--; this.bursts.push({ x: this.x, y: this.y, t: 0 }); this.say('push'); } else this.say('empty'); }
    this.next -= STEP; this.mail -= STEP; const v = 50 + this.risk * 4 + this.time * 0.22, up = this.sites.filter((s) => s.done), quiet = this.time > SHIFT - 8;
    if (this.next <= 0 && !quiet && up.length) { const to = up[Math.floor(this.roll() * up.length)].i; this.drop(60 + this.roll() * 840, -10, to, v * (0.85 + this.roll() * 0.35), { split: this.roll() < 0.2 + this.risk * 0.03 ? 150 + this.roll() * 80 : 0 }); this.next = (1.75 - this.risk * 0.1 - this.time * 0.005) * (0.7 + this.roll() * 0.6); }
    if (this.mail <= 0 && !quiet && up.length) { const to = up.find((s) => s.hp < s.full) || up[Math.floor(this.roll() * up.length)]; this.drop(clamp(to.x + (this.roll() - 0.5) * 300, 40, 920), -10, to.i, v * 0.9, { friend: true }); this.mail = 11; }
    for (const b of this.bursts) b.t += STEP; this.bursts = this.bursts.filter((b) => b.t < BURST); const born = [];
    for (const q of this.falls) {
      q.x += q.vx * STEP; q.y += q.vy * STEP; if (this.bursts.some((b) => near(b, q, reach(b)))) { q.gone = true; if (q.friend) { this.waste++; this.say('waste', q.x, q.y); } else this.say('block', q.x, q.y); continue; }
      if (q.split && q.y > q.split) { q.split = 0; const to = clamp(q.to + (q.to > 3 ? -2 : 2), 0, SITES - 1); if (this.sites[to].done) born.push([q.x, q.y, to, q.v]); }
      if (q.y < CITY.y - 16) continue; q.gone = true; const s = this.sites[q.to]; if (q.friend) { if (s.done) s.hp = s.full; this.say('mail', s.x, s.y); continue; } if (!s.done) continue;
      s.hp--; this.say('boom', s.x, s.y); if (s.hp <= 0) { s.done = false; s.gone = true; this.hurt('down'); }
    }
    this.falls = this.falls.filter((q) => !q.gone); for (const q of born) this.drop(...q); if (!this.over && (this.time >= SHIFT || this.done < this.need || (quiet && this.time > SHIFT - 7 && !this.falls.length))) this.finish();
  }
}
export const GAMES = { air: Rescue, space: Repair, cyber: Defend };
