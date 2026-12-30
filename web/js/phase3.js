// The rules of the three Phase 3 games. No drawing happens here: see phase3-view.js.
// Input is the same as in phase1.js. Each game has eight targets, kept in sites, and some of them are on alert.
import { SITES, STEP, turn } from './phase1.js';
import { Threats } from './phase2.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
/** The lines of messages.txt for one run. The same rule is in server/content/phases.py. */
export const messageFile = (names, alert, words, response) => names.map((n, i) => `${n},${alert.includes(i) ? words[response] : words[2 + ((i + response) % 3)]}`);

class Final extends Threats {
  /** gift: Air led Phase 1 well, so one target is done before the game starts. */
  constructor(o) { super(o); if (o.gift) this.sites.find((s) => !s.strong).done = true; }
  axis(k) { return [(k.right ? 1 : 0) - (k.left ? 1 : 0), (k.down ? 1 : 0) - (k.up ? 1 : 0)]; }
}

// ---------- Precision strike: bomb eight targets in two passes ----------
export const AREA = { w: 960, h: 540 }, FALL = 0.85, HIT = 36, BUS = 54, SPACING = 540, PASSES = 2;
const HULL = 25, FIRST = 900;
export class Strike extends Final {
  constructor(o) {
    super(o); this.x = 0; this.y = 270; this.vx = 165; this.vy = 0; this.pass = 1; this.bombs = 14; this.falling = []; this.shots = []; this.rest = 0; this.end = FIRST + (SITES - 1) * SPACING + 500; this.lead = this.wide ? 1 : 0.65;
    this.sites.forEach((s, i) => { s.x = FIRST + i * SPACING; s.y = 100 + this.roll() * 340; s.bus = i % 2 === this.response; s.sway = this.roll() * TAU; s.rate = 0.9 + this.roll() * 0.3; s.wait = 0.4; s.warn = 0; });
    const count = 2 + this.risk; this.guns = Array.from({ length: count }, (_, i) => ({ x: FIRST + SPACING * (0.5 + Math.floor((i * (SITES - 1)) / count)), y: 70 + this.roll() * 400, wait: 0.5, warn: 0, gun: true }));
  }
  busAt(s, t = this.time) { return { x: s.x, y: s.y + 125 * Math.sin(s.sway + t * s.rate) }; }
  /** Where a bomb would land if it left the aircraft now. */
  aim() { return { x: this.x + this.vx * FALL, y: this.y + this.vy * FALL * 0.4 }; }
  step(k) {
    if (!this.begin(k)) return; const p = k.point; let [dx, dy] = this.axis(k); if (p) { dx = clamp((p.x - this.x - 60) / 90, -1, 1); dy = clamp((p.y - this.y) / 30, -1, 1); }
    this.vx += (165 + dx * 60 - this.vx) * 4 * STEP; this.vy += (dy * 230 - this.vy) * 9 * STEP; this.x += this.vx * STEP; this.y = clamp(this.y + this.vy * STEP, 40, 500); this.rest -= STEP;
    if (this.tap && this.bombs > 0 && this.rest <= 0) { this.bombs--; this.rest = 0.45; const a = this.aim(); this.falling.push({ x0: this.x, y0: this.y, x: a.x, y: a.y, t: 0 }); this.say('drop'); }
    for (const b of this.falling) { b.t += STEP; if (b.t >= FALL) this.land(b); } this.falling = this.falling.filter((b) => b.t < FALL);
    for (const s of this.sites) if (s.strong && !s.done) this.shooter(s, 60, 600, 3 - this.risk * 0.12); for (const q of this.guns) this.shooter(q, 0, 520, 2.1);
    for (const m of this.shots) {
      m.t += STEP; if (m.missile) m.a = turn(m.a + clamp(turn(Math.atan2(this.y - m.y, this.x - m.x) - m.a), -0.95 * STEP, 0.95 * STEP)); m.x += m.v * Math.cos(m.a) * STEP; m.y += m.v * Math.sin(m.a) * STEP;
      if (near(m, this, HULL) && this.hurt(m.missile ? 'missile' : 'shell')) m.gone = true;
    }
    this.shots = this.shots.filter((m) => !m.gone && m.t < 4 && m.x > this.x - 260); if (this.over) return;
    if (this.sites.every((s) => s.done)) this.finish();
    else if ((this.x > this.end || (!this.bombs && this.x > FIRST)) && !this.falling.length) { if (this.pass === PASSES || !this.bombs) this.finish(); else { this.pass++; this.x = 250; this.shots = []; this.say('again'); } }
  }
  land(b) {
    const bus = this.sites.find((s) => s.bus && near(this.busAt(s), b, BUS)); this.say('boom', b.x, b.y); if (bus) { this.waste++; return this.say('waste', b.x, b.y); }
    const s = this.sites.find((q) => !q.done && near(q, b, HIT)); if (s) { s.done = true; this.say('good', s.x, s.y); } else this.say('miss', b.x, b.y);
  }
  /** One gun or missile launcher. It warns first, then fires. */
  shooter(s, a, b, every) {
    const gap = s.x - this.x; if (gap < a || gap > b) { s.warn = 0; return; } s.wait -= STEP; if (s.wait <= 0 && !s.warn) { s.warn = this.lead; if (!s.gun) this.say('warn', s.x, s.y); }
    if (!s.warn) return; s.warn = Math.max(0, s.warn - STEP); if (s.warn) return; s.wait = every;
    const v = s.gun ? 235 : 235 + this.risk * 9, soon = Math.hypot(gap, this.y - s.y) / (v + this.vx); this.shots.push({ x: s.x, y: s.y, v, a: Math.atan2(this.y + (s.gun ? this.vy * soon * 0.5 : 0) - s.y, this.x + this.vx * soon - s.x), t: 0, missile: !s.gun }); this.say('shoot', s.x, s.y);
  }
}

// ---------- Guide the strike: steer weapons while a satellite can reach them ----------
export const BASE = { x: 46, y: 270 }, LIMIT = 150, FUEL = 11, GUNS = 46, WALL = 1.05, TOWN = 34, ZONE = 40, STRIKE = 17;
const SPOTS = [[455, 85], [430, 300], [505, 455], [655, 190], [670, 372], [850, 75], [885, 270], [835, 450]], BAD = [[290, 175], [310, 385], [760, 165], [555, 235], [755, 395]], TOWNS = [[320, 65], [585, 475], [775, 285]];
export class Guide extends Final {
  constructor(o) {
    super(o); this.window = LIMIT; this.x = BASE.x; this.y = BASE.y; this.a = 0; this.shot = null; this.rest = 0.5; const j = () => (this.roll() - 0.5) * 24;
    this.sites.forEach((s, i) => { const [x, y] = SPOTS[i]; s.x = x + j(); s.y = y + j(); s.face = Math.atan2(BASE.y - s.y, BASE.x - s.x); });
    this.zones = BAD.slice(0, 2 + Math.ceil(this.risk / 2)).map(([x, y]) => ({ x, y })); this.towns = TOWNS.map(([x, y]) => ({ x, y })); this.r = 138 - this.risk * 3 + (this.wide ? 16 : 0);
    this.sats = Array.from({ length: 6 }, (_, i) => ({ y: 105 + (i % 3) * 165, off: (i * 640) + this.roll() * 200, v: 78 + (i % 3) * 14, way: i % 3 === 1 ? -1 : 1 }));
  }
  /** Where every satellite's signal reaches at time t. */
  beam(s, t) { const long = AREA.w + this.r * 2, d = (s.off + s.v * t) % long; return (s.way > 0 ? d : long - d) - this.r; }
  beams(t = this.time) { return this.sats.map((s) => ({ x: this.beam(s, t), y: s.y })); }
  linked(q, t = this.time) { return Math.hypot(q.x - BASE.x, q.y - BASE.y) < 70 || this.sats.some((s) => Math.abs(s.y - q.y) < this.r && Math.hypot(this.beam(s, t) - q.x, s.y - q.y) < this.r); }
  /** Move a weapon by one step. The result is what it ran into, or nothing. */
  fly(q, dir, fast, t) {
    const link = this.linked(q, t); q.link = link; if (link) q.a = turn(q.a + dir * 2.3 * STEP); const v = link && fast ? 200 : 125; q.fast = v > 150; q.x += v * Math.cos(q.a) * STEP; q.y += v * Math.sin(q.a) * STEP; q.t += STEP;
    if (q.x < 0 || q.y < 0 || q.x > AREA.w || q.y > AREA.h || q.t > FUEL) return 'lost'; if (this.zones.some((z) => near(z, q, ZONE))) return 'zone'; if (this.towns.some((z) => near(z, q, TOWN))) return 'town';
    for (const s of this.sites) { if (s.done) continue; const d = Math.hypot(q.x - s.x, q.y - s.y); if (d < STRIKE) return s; if (s.strong && d < GUNS && d > GUNS - 9 && Math.abs(turn(Math.atan2(q.y - s.y, q.x - s.x) - s.face)) < WALL) return 'wall'; } return null;
  }
  step(k) {
    if (!this.begin(k)) return; const p = k.point, q = this.shot, from = q || BASE; let [dir] = this.axis(k); if (p) dir = Math.hypot(p.x - from.x, p.y - from.y) < 10 ? 0 : clamp(turn(Math.atan2(p.y - from.y, p.x - from.x) - (q ? q.a : this.a)) * 8, -1, 1);
    this.rest -= STEP;
    if (!q) { this.a = clamp(this.a + dir * 2.3 * STEP, -1.45, 1.45); if (this.tap && this.rest <= 0) { this.shot = { x: BASE.x, y: BASE.y, a: this.a, t: 0, link: true }; this.held = true; this.say('launch'); } }
    else {
      if (!k.act) this.held = false; const had = q.link, end = this.fly(q, dir, k.act && !this.held, this.time); this.x = q.x; this.y = q.y; if (had && !q.link) this.say('dark'); else if (!had && q.link) this.say('link');
      if (end) { this.shot = null; this.rest = 0.5; if (end.i !== undefined) { end.done = true; this.say('good', end.x, end.y); } else if (end === 'lost') this.say('miss'); else if (end === 'town') { this.waste++; this.say('waste'); } else { this.say('boom'); this.hurt(end); } }
    }
    if (!this.over && (this.done === SITES || this.time >= LIMIT)) this.finish();
  }
}

// ---------- Break in: bounce a packet through the firewall ----------
export const RELAY = { y: 494, w: 62 }, PACKET = 9, BOX = { w: 47, h: 18 }, BLOCK = { w: 30, h: 11 }, SESSION = 170, BOOST = 0.22;
export class BreakIn extends Final {
  constructor(o) {
    super(o); this.window = SESSION; this.x = 480; this.y = RELAY.y; this.v = (300 + this.risk * 12) * (this.wide ? 0.9 : 1); this.ball = null; this.traces = []; this.push = this.cool = this.hot = 0; this.lead = this.wide ? 1.2 : 0.8; this.every = 5.2 - this.risk * 0.35;
    this.sites.forEach((s, i) => { s.x = 135 + (i % 4) * 230; s.y = i < 4 ? 62 : 132; s.hp = s.strong ? 2 : 1; s.wait = 3 + this.roll() * 4; s.warn = 0; });
    this.friend = { x: this.response ? 34 : AREA.w - 34, y: 97, hit: 0 }; const rows = this.risk > 2 ? 3 : 2, hole = Math.floor(this.roll() * 14);
    this.blocks = Array.from({ length: rows * 15 }, (_, i) => ({ x: 32 + (i % 15) * 64, y: 196 + Math.floor(i / 15) * 27 })).filter((_, i) => Math.floor((i % 15) / 2) !== Math.floor(((hole + Math.floor(i / 15) * 5) % 14) / 2));
  }
  /** Bounce the ball off a box if it touches it. */
  bump(b, box, w, h, through) {
    const dx = b.x - box.x, dy = b.y - box.y, ox = w + PACKET - Math.abs(dx), oy = h + PACKET - Math.abs(dy); if (ox <= 0 || oy <= 0) return false;
    if (!through) { if (ox < oy) { b.vx = Math.abs(b.vx) * (Math.sign(dx) || 1); b.x += ox * (Math.sign(dx) || 1); } else { b.vy = Math.abs(b.vy) * (Math.sign(dy) || 1); b.y += oy * (Math.sign(dy) || 1); } } return true;
  }
  step(k) {
    if (!this.begin(k)) return; const p = k.point, [dir] = this.axis(k), go = p ? clamp((p.x - this.x) * 14, -560, 560) : dir * 480; this.x = clamp(this.x + go * STEP, RELAY.w, AREA.w - RELAY.w);
    this.push = Math.max(0, this.push - STEP); this.cool = Math.max(0, this.cool - STEP); this.hot = Math.max(0, this.hot - STEP); const b = this.ball;
    if (!b) { if (this.tap) { const a = (this.roll() - 0.5) * 0.7; this.ball = { x: this.x, y: RELAY.y - 24, vx: this.v * Math.sin(a), vy: -this.v * Math.cos(a) }; this.say('launch'); } } else { if (this.tap && !this.cool) { this.push = BOOST; this.cool = 0.6; this.say('push'); } this.roam(b); }
    for (const s of this.sites) if (s.strong && !s.done) { s.wait -= STEP; if (s.wait <= 0 && !s.warn) { s.warn = this.lead; this.say('warn', s.x, s.y); } if (s.warn) { s.warn = Math.max(0, s.warn - STEP); if (!s.warn) { s.wait = this.every; this.traces.push({ x: s.x, y: s.y + 20 }); } } }
    for (const q of this.traces) { q.y += 330 * STEP; if (Math.abs(q.y - RELAY.y) < 16 && Math.abs(q.x - this.x) < RELAY.w && this.hurt('trace')) q.gone = true; } this.traces = this.traces.filter((q) => !q.gone && q.y < AREA.h + 20);
    if (!this.over && (this.done === SITES || this.time >= SESSION)) this.finish();
  }
  roam(b) {
    b.x += b.vx * STEP; b.y += b.vy * STEP; if (b.x < PACKET) { b.x = PACKET; b.vx = Math.abs(b.vx); } if (b.x > AREA.w - PACKET) { b.x = AREA.w - PACKET; b.vx = -Math.abs(b.vx); } if (b.y < PACKET) { b.y = PACKET; b.vy = Math.abs(b.vy); }
    if (b.vy > 0 && b.y > RELAY.y - 16 && b.y < RELAY.y + 8 && Math.abs(b.x - this.x) < RELAY.w + PACKET) { const a = clamp((b.x - this.x) / RELAY.w, -1, 1) * 1.05; b.vx = this.v * Math.sin(a); b.vy = -this.v * Math.cos(a); b.y = RELAY.y - 16; if (this.push) { this.hot = 1.6; this.say('bounce', b.x, b.y); } else this.say('tap', b.x, b.y); }
    if (b.y > AREA.h + 14) { this.ball = null; this.hot = 0; this.x = clamp(this.x, RELAY.w, AREA.w - RELAY.w); this.hurt('drop'); return; }
    for (const q of this.blocks) if (this.bump(b, q, BLOCK.w, BLOCK.h, this.hot > 0)) { q.gone = true; this.say('chip', q.x, q.y); if (!this.hot) break; } this.blocks = this.blocks.filter((q) => !q.gone);
    for (const s of this.sites) if (!s.done && this.bump(b, s, BOX.w, BOX.h)) { s.hp--; if (s.hp <= 0) { s.done = true; this.say('good', s.x, s.y); } else this.say('crack', s.x, s.y); break; }
    if (this.bump(b, this.friend, 26, 20)) { this.friend.hit++; this.waste++; this.say('waste', this.friend.x, this.friend.y); }
  }
}
export const GAMES = { air: Strike, space: Guide, cyber: BreakIn };
