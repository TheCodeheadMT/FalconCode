// The rules of the three Phase 2 games. No drawing happens here: see phase2-view.js.
// Input is the same as in phase1.js. Each game has eight threats, kept in sites, and some of them are strong.
import { Phase, SITES, STEP, turn } from './phase1.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** The lines of threats.txt for one run. The same rule is in server/content/phases.py. */
export const threatFile = (names, strong, limit, response) => names.map((n, i) => `${n},${strong.includes(i) ? limit + (i % 3) : 2 + ((i * 3 + response) % 5)}`);

export class Threats extends Phase {
  /** wide: Space led Phase 1 well, so every warning lasts longer. */
  constructor(o) { super(o); this.wide = !!o.wide; this.seed = Math.floor(this.rand() * 1e9) + 1; this.need = 6; this.goal = SITES; this.waste = 0; this.sites.forEach((s) => { s.strong = s.guarded; }); }
  /** A random number from 0 to 1. The seed is part of the game, so a copy of the game rolls the same numbers. */
  roll() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  get clock() { return Math.max(0, this.window - this.time); }
}

// ---------- Clear skies: shoot down eight pilots ----------
export const SKY = { w: 960, h: 540 }, HOLD = 9, COOL = 0.4;
const FLY = 320, ROUND = 900;
export class ClearSkies extends Threats {
  constructor(o) {
    super(o); this.x = 150; this.y = 270; this.vx = this.vy = 0; this.heat = 0; this.jam = false; this.rest = 0; this.rounds = []; this.shots = []; this.flash = this.wide ? 0.75 : 0.5; this.every = 2.5 - this.risk * 0.14;
    this.sites.forEach((s, i) => { const pair = Math.floor(i / 2); s.x = 1040; s.y = (i % 2 ? 385 : 150) + (pair % 2 ? 20 : 0); s.mid = s.y; s.stand = (pair % 2 ? 660 : 820) + this.roll() * 50; s.at = 1.5 + pair * 8 + (i % 2) * 0.8; s.sway = this.roll() * TAU; s.rate = 1 + this.roll() * 0.5; s.hp = s.full = s.guarded ? 12 : 6; s.wait = 1.6 + this.roll(); s.warn = 0; s.mode = 'far'; });
  }
  step(k) {
    if (!this.begin(k)) return; const p = k.point; let dx = (k.right ? 1 : 0) - (k.left ? 1 : 0), dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    if (p) { dx = clamp((p.x - this.x) / 30, -1, 1); dy = clamp((p.y - this.y) / 30, -1, 1); } const d = Math.max(1, Math.hypot(dx, dy));
    this.vx += ((dx / d) * FLY - this.vx) * 9 * STEP; this.vy += ((dy / d) * FLY - this.vy) * 9 * STEP; this.x = clamp(this.x + this.vx * STEP, 60, 520); this.y = clamp(this.y + this.vy * STEP, 50, 490);
    this.rest -= STEP; this.heat = Math.max(0, this.heat - COOL * STEP); if (this.jam && this.heat < 0.35) this.jam = false;
    if (k.act && !this.jam && this.rest <= 0) { this.rest = 0.12; this.heat += 0.1; this.rounds.push({ x: this.x + 46, y: this.y + 2 }); this.say('fire'); if (this.heat >= 1) { this.jam = true; this.say('jam'); } }
    for (const s of this.sites) this.pilot(s);
    for (const b of this.rounds) { b.x += ROUND * STEP; const s = this.sites.find((q) => this.live(q) && Math.abs(q.x - b.x) < 36 && Math.abs(q.y - b.y) < 22); if (s) { b.gone = true; s.hp--; if (s.hp <= 0) { s.done = true; this.say('good', s.x, s.y); } else this.say('chip', b.x, b.y); } }
    this.rounds = this.rounds.filter((b) => !b.gone && b.x < 1000);
    for (const b of this.shots) { b.x += b.vx * STEP; b.y += b.vy * STEP; if (Math.abs(b.x - this.x) < 38 && Math.abs(b.y - this.y) < 14 && this.hurt('shot')) b.gone = true; }
    this.shots = this.shots.filter((b) => !b.gone && b.x > -20 && b.y > -20 && b.y < SKY.h + 20);
    if (!this.over && this.sites.every((s) => s.done || s.gone)) this.finish();
  }
  live(s) { return s.mode !== 'far' && !s.done && !s.gone; }
  pilot(s) {
    if (s.done || s.gone) return; const t = this.time - s.at; if (t < 0) return;
    if (s.mode === 'far') { s.mode = 'in'; this.say('enter', s.x, s.y); }
    if (s.mode === 'in') { s.x -= 260 * STEP; if (s.x <= s.stand) s.mode = 'hold'; }
    if (s.mode === 'hold' || s.mode === 'in') s.y = s.mid + 85 * Math.sin(s.sway + t * s.rate);
    if (s.mode === 'hold') {
      s.wait -= STEP; if (s.wait <= 0 && !s.warn) s.warn = this.flash;
      if (s.warn) { s.warn = Math.max(0, s.warn - STEP); if (!s.warn) { const a = Math.atan2(this.y - s.y, this.x - s.x), v = 290 + this.risk * 12; for (const off of s.strong ? [-0.2, 0, 0.2] : [0]) this.shots.push({ x: s.x - 40, y: s.y, vx: v * Math.cos(a + off), vy: v * Math.sin(a + off) }); s.wait = this.every; this.say('shoot', s.x, s.y); } }
      if (t > HOLD + 1.5) { s.mode = 'set'; s.set = this.flash + 0.3; s.aim = this.y; s.warn = 0; this.say('warn', s.x, s.y); }
    } else if (s.mode === 'set') { s.set -= STEP; s.y += (s.aim - s.y) * 4 * STEP; if (s.set <= 0) s.mode = 'dive'; }
    else if (s.mode === 'dive') { s.x -= 520 * STEP; if (s.x < -60) { s.gone = true; this.say('away', 0, s.y); } }
    if (Math.abs(s.x - this.x) < 60 && Math.abs(s.y - this.y) < 26) this.hurt('ram');
  }
}

// ---------- Clear signal: block jamming, or push it back at its source ----------
export const FIELD = 215, SHIELD = 76, SPAN = 0.42, PUSH = 0.24, PASS = 80, SPIN = 3.6;
export class ClearSignal extends Threats {
  constructor(o) {
    super(o); this.window = PASS; this.x = this.y = 0; this.a = -Math.PI / 2; this.va = 0; this.push = 0; this.cool = 0; this.pulses = []; this.next = 1.2; this.mail = 5; this.got = 0; this.last = { t: 0, a: this.a };
    this.lead = this.wide ? 1.15 : 0.8; this.every = 1.75 - this.risk * 0.11; this.sites.forEach((s, i) => { s.a = turn((i * TAU) / SITES - 1.2 + (this.roll() - 0.5) * 0.2); s.hp = s.strong ? 2 : 1; s.x = FIELD * Math.cos(s.a); s.y = FIELD * Math.sin(s.a); });
  }
  /** Seconds until a pulse reaches the shield. */
  due(p) { return p.back ? Infinity : p.wait + (p.r - SHIELD) / p.v; }
  /** Send a pulse only if a shield that just met the last one still has time to turn. */
  send(a, v, more) {
    const t = this.time + this.lead + (FIELD - SHIELD) / v; if (t < this.last.t + Math.max(this.last.friend ? 1.25 : 0.6, Math.abs(turn(a - this.last.a)) / (SPIN * 0.8) + 0.35)) return false;
    this.pulses.push({ a, r: FIELD, v, wait: this.lead, ...more }); this.last = { t, a, friend: more.friend }; return true;
  }
  step(k) {
    if (!this.begin(k)) return; const p = k.point; let dir = (k.right ? 1 : 0) - (k.left ? 1 : 0); if (p && Math.hypot(p.x, p.y) > 12) dir = clamp(turn(Math.atan2(p.y, p.x) - this.a) * 7, -1, 1);
    this.va += (dir * SPIN - this.va) * 16 * STEP; this.a = turn(this.a + this.va * STEP); this.push = Math.max(0, this.push - STEP); this.cool = Math.max(0, this.cool - STEP);
    if (this.tap && !this.cool) { this.push = PUSH; this.cool = 0.5; this.say('push', SHIELD * Math.cos(this.a), SHIELD * Math.sin(this.a)); }
    this.next -= STEP; this.mail -= STEP; const up = this.sites.filter((s) => !s.done);
    if (this.mail <= 0) { const i = Math.floor(this.roll() * SITES), a = turn(this.sites[i].a + TAU / SITES / 2); if (this.send(a, 110, { friend: true })) this.mail = 7; }
    else if (this.next <= 0) { const s = up[Math.floor(this.roll() * up.length)]; if (this.send(s.a, s.strong ? 150 : 112, { from: s.i })) this.next = this.every * (0.8 + this.roll() * 0.4); }
    for (const q of this.pulses) {
      if (q.wait > 0) { q.wait -= STEP; continue; } const was = q.r; q.r += (q.back ? 420 : -q.v) * STEP; const x = q.r * Math.cos(q.a), y = q.r * Math.sin(q.a);
      if (q.back) { if (q.r >= FIELD) { q.gone = true; const s = this.sites[q.from]; if (s.done) continue; s.hp--; if (s.hp <= 0) { s.done = true; this.say('good', x, y); } else this.say('chip', x, y); } continue; }
      if (was > SHIELD && q.r <= SHIELD && Math.abs(turn(q.a - this.a)) < SPAN) { if (q.friend) { q.gone = true; this.waste++; this.say('waste', x, y); } else if (this.push > 0) { q.back = true; this.say('bounce', x, y); } else { q.gone = true; this.say('block', x, y); } }
      else if (q.r < 22) { q.gone = true; if (q.friend) { this.got++; this.say('mail', 0, 0); } else this.hurt('jam'); }
    }
    this.pulses = this.pulses.filter((q) => !q.gone && (q.friend || q.back || !this.sites[q.from].done));
    if (!this.over && (this.done === SITES || this.time >= PASS)) this.finish();
  }
}

// ---------- Cut the links: cross the traffic and unplug every radar ----------
export const LANE = 60, LINES = 6, HOME = 860, GUARD = { w: 15, h: 23 }, SPOOL = 110, SPEED = 185;
export class CutLinks extends Threats {
  constructor(o) {
    super(o); this.window = SPOOL; this.x = 50; this.y = 270; this.dash = 0; this.cool = 0; this.face = 0; this.open = this.wide ? 2.3 : 1.7;
    this.sites.forEach((s, i) => { s.x = 905; s.y = LANE + i * LANE; s.beat = this.roll() * 3.6; });
    this.lines = Array.from({ length: LINES }, (_, i) => { const gap = 150 + this.roll() * 60, n = Math.ceil(660 / gap); return { x: 200 + i * 115, gap, long: gap * n, n, off: this.roll() * gap, v: (i % 2 ? -1 : 1) * (55 + this.roll() * 45 + this.risk * 7) * (this.wide ? 0.88 : 1) }; });
  }
  /** Where every guard in a column is at time t. */
  guards(c, t = this.time) { return Array.from({ length: c.n }, (_, i) => ((((c.off + i * c.gap + c.v * t) % c.long) + c.long) % c.long) - 55); }
  hits(x, y, t = this.time, room = 9) { return this.lines.some((c) => Math.abs(c.x - x) < GUARD.w + room && this.guards(c, t).some((g) => Math.abs(g - y) < GUARD.h + room)); }
  unlocked(s, t = this.time) { return !s.strong || (t + s.beat) % 3.6 < this.open; }
  step(k) {
    if (!this.begin(k)) return; const p = k.point; let dx = (k.right ? 1 : 0) - (k.left ? 1 : 0), dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    if (p) { dx = p.x - this.x; dy = p.y - this.y; if (Math.hypot(dx, dy) < 5) dx = dy = 0; } const d = Math.hypot(dx, dy);
    this.dash = Math.max(0, this.dash - STEP); this.cool = Math.max(0, this.cool - STEP); if (this.tap && !this.cool && d) { this.dash = 0.17; this.cool = 1.3; this.say('dash'); }
    if (d) { const v = SPEED * (this.dash ? 2.6 : 1) * STEP; this.x = clamp(this.x + (dx / d) * v, 30, HOME + 6); this.y = clamp(this.y + (dy / d) * v, 34, 506); this.face = Math.atan2(dy, dx); }
    if (this.safe <= 0 && this.hits(this.x, this.y)) { this.hurt('guard'); if (!this.over) this.home(); }
    if (this.x >= HOME) { const s = this.sites.find((q) => Math.abs(q.y - this.y) < 24); this.shut = !!s && !s.done && !this.unlocked(s); if (s && !s.done && !this.shut) { s.done = true; this.say('good', s.x, s.y); this.home(); } } else this.shut = false;
    if (!this.over && (this.done === SITES || this.time >= SPOOL)) this.finish();
  }
  home() { this.x = 50; this.dash = 0; }
}
export const GAMES = { air: ClearSkies, space: ClearSignal, cyber: CutLinks };
