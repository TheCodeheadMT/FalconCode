// The rules of the side-scrolling training levels. No drawing happens here: see platformer-view.js.
import { LEVELS } from './training-levels.js';

export const TILE = 40, METER = 10, VIEW_H = 540, FLOOR = 440;      // pixels
export const REACH = 450, ROUND = 900;                              // a round flies 45 m at 90 m/s, the same numbers the lessons use
const GRAVITY = 1700, RUN = 270, JUMP = 670, FALL = 900, STAND = 64, LOW = 38, MAG = 12, STEP = 1 / 60;
export const GUN = 52;                                               // how high standing rifles fire: over a crouching cadet (LOW)
export const ARMOR = 3, LIVES = 3, FRIENDLY_LIMIT = 3;
export const CHARGES = [[40, 12], [10, 15], [0, 13]];               // the jammer's start charge and gain in each part of the boss fight
export const secondsFor = ([charge, gain]) => Math.max(0, Math.ceil((100 - charge) / gain));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), up = (h) => FLOOR - h * TILE;
const over = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export class World {
  /** tools holds the cadet's programs: label(team, armed, meters), lead(meters, speed) and timer(part). */
  constructor(n, tools, hard = false) {
    this.hard = hard; this.full = hard ? 1 : ARMOR;                   // hard mode: one hit ends the level
    const L = (this.level = LEVELS[n]); this.n = n; this.tools = tools; this.time = 0; this.events = [];
    this.solids = [
      ...L.ground.map(([a, b, h]) => ({ x: a * TILE, y: up(h), w: (b - a) * TILE, h: 900, kind: 'ground' })),
      ...L.boxes.map(([x, h, w, t]) => ({ x: x * TILE, y: up(h + t), w: w * TILE, h: t * TILE, kind: 'box' })),
      ...L.ledges.map(([x, h, w]) => ({ x: x * TILE, y: up(h), w: w * TILE, h: 14, kind: 'ledge', thin: true })),
      ...L.lifts.map(([x, h, w, dx, dy, t]) => ({ x: x * TILE, y: up(h), w: w * TILE, h: 16, kind: 'lift', thin: true, x0: x * TILE, y0: up(h), dx: dx * TILE, dy: dy * TILE, t, vx: 0, vy: 0 })),
    ];
    this.foes = L.foes.map(([kind, x, h, span = 0, speed = 0], i) => (kind === 'drone' ? this.drone(x * TILE, up(h), span * TILE, speed, i) : { kind, x: x * TILE - 13, y: up(h) - STAND, w: 26, h: STAND, hp: 2, face: -1, wait: 0.5 + (i % 3) * 0.3, aim: 0, burst: 0 }));
    this.pals = L.pals.map(([kind, x, h, walk], i) => ({ kind, x: x * TILE - 13, y: up(h) - STAND, w: 26, h: STAND, x0: x * TILE - 13, walk: walk * TILE, t: i * 1.7, face: 1, hit: 0 }));
    this.items = L.items.filter(([kind]) => !hard || kind !== 'med').map(([kind, x, h]) => ({ kind, x: x * TILE - 14, y: up(h) - 34, w: 28, h: 28 }));
    this.flags = (hard ? [] : L.flags).map((x) => ({ x: x * TILE, y: this.topAt(x * TILE), up: false }));
    this.end = L.end && { x: L.end * TILE, y: this.topAt(L.end * TILE) };
    this.shots = []; this.bombs = []; this.jet = null; this.boss = null;
    this.score = 0; this.tagged = 0; this.friendly = 0; this.lost = 0; this.lives = hard ? 1 : LIVES; this.over = null; this.stop = 0;
    this.spawn = { x: 2.5 * TILE, y: this.topAt(2.5 * TILE) }; this.radios = 0; this.camera = 0;
    this.player = null; this.revive(); this.radios = n === 1 ? 0 : 1;
  }

  drone(x, y, span, speed, i = 0) { return { kind: 'drone', x, y, w: 44, h: 22, hp: 1, x0: x, span, speed, dir: i % 2 ? -1 : 1, vx: 0, wait: 0.8, alive: true }; }
  topAt(x) { return Math.min(...this.solids.filter((s) => s.kind === 'ground' && x >= s.x && x < s.x + s.w).map((s) => s.y), 900); }
  say(name, at = this.player, more) { this.events.push({ name, x: at.x + (at.w || 0) / 2, y: at.y + (at.h || 0) / 2, ...more }); }

  revive() {
    this.player = { x: this.spawn.x - 13, y: this.spawn.y - STAND, w: 26, h: STAND, vx: 0, vy: 0, face: 1, aim: 0, ground: true, coyote: 0, want: 0, low: false, roll: 0, rest: 0, safe: 2, armor: this.full, mag: MAG, reload: 0, cool: 0, stride: 0, drop: 0, home: { ...this.spawn } };
    this.shots = []; this.bombs = [];
    if (this.boss) { this.foes = this.foes.filter((f) => !f.boss); this.recharge(); this.boss.x = this.boss.x0; this.boss.move = null; this.boss.wait = 2; }
  }

  /** Move time forward. keys: left, right, up, down, jump, fire, roll, reload, support. point: where the mouse aims, or null. */
  step(keys, point) {
    if (this.over) return;
    this.time += STEP; this.keys = keys;
    for (const s of this.solids) if (s.kind === 'lift') {
      const a = (this.time / s.t) * Math.PI * 2, x = s.x0 + (s.dx * (1 - Math.cos(a))) / 2, y = s.y0 - (s.dy * (1 - Math.cos(a))) / 2;
      s.vx = (x - s.x) / STEP; s.vy = (y - s.y) / STEP; s.x = x; s.y = y;
    }
    if (this.stop > 0) { this.stop -= STEP; if (this.stop <= 0) this.lives > 0 ? this.revive() : (this.over = 'lives'); }
    else this.move(keys, point);
    this.people(); this.fly(); this.aid(); if (this.level.boss) this.fight();
    this.last = { ...keys };
  }
  pressed(k) { return this.keys[k] && !this.last?.[k]; }

  // ---------- the cadet ----------
  move(k, point) {
    const p = this.player, dt = STEP;
    for (const t of ['cool', 'rest', 'safe', 'coyote', 'want', 'drop']) p[t] = Math.max(0, p[t] - dt);
    const go = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    if (this.pressed('roll') && !p.roll && !p.rest && p.ground) { p.roll = 0.42; p.rest = 1; p.safe = Math.max(p.safe, 0.34); p.rollTo = go || p.face; this.say('roll'); }
    if (p.roll > 0) p.roll = Math.max(0, p.roll - dt);
    const low = p.roll > 0 || (p.ground && k.down && !go);
    if (low !== p.low) {
      const tall = { x: p.x, y: p.y + p.h - STAND, w: p.w, h: STAND };
      if (low) { p.y += STAND - LOW; p.h = LOW; p.low = true; } else if (!this.solids.some((s) => !s.thin && over(tall, s))) { p.y = tall.y; p.h = STAND; p.low = false; }
    }
    p.vx = p.roll > 0 ? p.rollTo * 440 : p.low ? 0 : go * RUN;
    if (this.pressed('jump')) p.want = 0.12;
    if (p.want && p.coyote && !p.roll) {
      if (k.down && p.on?.thin) { p.drop = 0.22; p.want = p.coyote = 0; p.ground = false; } else { p.vy = -JUMP; p.want = p.coyote = 0; p.ground = false; this.say('jump'); }
    }
    if (!k.jump && p.vy < -240) p.vy = -240;                          // let go early for a short hop
    p.vy = Math.min(FALL, p.vy + GRAVITY * dt);
    // Move across first, then up or down, so corners never catch.
    const ride = p.ground && p.on?.kind === 'lift' ? p.on : null;
    p.x += (p.vx + (ride ? ride.vx : 0)) * dt;
    for (const s of this.solids) if (!s.thin && over(p, s)) p.x = p.x + p.w / 2 < s.x + s.w / 2 ? s.x - p.w : s.x + s.w;
    p.x = clamp(p.x, this.boss ? this.level.boss.from * TILE : 0, this.level.length * TILE - p.w);
    const was = p.y + p.h; if (ride) p.y = ride.y - p.h;
    p.y += p.vy * dt; const landed = !p.ground; p.ground = false;
    for (const s of this.solids) {
      if (!over(p, s) && !(s.thin && p.vy >= 0 && p.x < s.x + s.w && p.x + p.w > s.x && Math.abs(p.y + p.h - s.y) < 2)) continue;
      if (s.thin) { if (p.vy < 0 || p.drop || was > s.y + 8 + Math.abs(s.vy || 0) * dt) continue; }
      if (p.vy >= 0 && (s.thin || was <= s.y + 12)) { p.y = s.y - p.h; p.vy = 0; p.ground = true; p.coyote = 0.09; p.on = s; } else if (!s.thin && p.vy < 0) { p.y = s.y + s.h; p.vy = 0; }
    }
    if (p.ground) {
      p.stride += Math.abs(p.vx) * dt; if (landed) this.say('land');
      const s = p.on; if (s.kind === 'ground') p.home = { x: clamp(p.x + p.w / 2, s.x + 50, s.x + s.w - 50), y: s.y };
    }
    if (p.y > 640) { this.hurt(true); if (this.stop <= 0) { Object.assign(p, { x: p.home.x - 13, y: p.home.y - p.h, vx: 0, vy: 0, safe: 1.6 }); } return; }
    // Aim at the mouse, or with the direction keys when the mouse is not in use.
    const s = this.shoulder();
    if (point) { p.aim = Math.atan2(point.y - s.y, point.x - s.x); p.face = point.x >= s.x ? 1 : -1; }
    else { if (go) p.face = go; const y = (k.up ? -1 : 0) + (k.down && !p.ground ? 1 : 0); p.aim = Math.atan2(y, y && !go ? 0 : p.face); }
    if (p.reload > 0) { p.reload -= dt; if (p.reload <= 0) { p.reload = 0; p.mag = MAG; this.say('ready'); } } else if ((this.pressed('reload') && p.mag < MAG) || !p.mag) { p.reload = 1; this.say('reload'); }
    if (k.fire && !p.cool && !p.reload && p.mag && !p.roll) {
      p.cool = 0.17; p.mag--; const c = Math.cos(p.aim), q = Math.sin(p.aim);
      this.shots.push({ x: s.x + c * 34, y: s.y + q * 34, vx: c * ROUND, vy: q * ROUND, left: REACH - 34, mine: true }); this.say('shot', { x: s.x + c * 46, y: s.y + q * 46 });
    }
    if (this.pressed('support') && this.radios && !this.jet) { this.radios--; this.jet = { x: this.camera - 260, done: false }; this.say('support'); }
    for (const f of this.flags) if (!f.up && p.x > f.x - 10 && Math.abs(p.y + p.h - f.y) < 260) { f.up = true; this.spawn = { x: f.x, y: f.y }; p.armor = ARMOR; this.say('flag', { x: f.x, y: f.y - 60 }); }
    if (this.end && p.x > this.end.x) this.win();
    const view = this.view || 960, lead = this.boss ? this.level.boss.from * TILE : clamp(p.x - view * 0.36, 0, this.level.length * TILE - view);
    this.camera += clamp((lead - this.camera) * 0.12, -20, 20);
  }
  shoulder() { const p = this.player; return { x: p.x + p.w / 2, y: p.y + p.h - (p.low ? 26 : GUN) }; }
  win() { this.over = 'won'; this.say('won'); }
  hurt(force) {
    const p = this.player; if ((p.safe && !force) || this.stop > 0 || this.over) return;
    p.armor--; p.safe = 1.3; this.say('hurt');
    if (p.armor <= 0) { this.lives--; this.lost++; this.stop = 1.3; this.say('down'); }
  }

  // ---------- everyone else ----------
  /** The word the cadet's own program gives for a contact. */
  label(c) { const m = this.metersTo(c); return c.kind === 'blue' ? this.tools.label('blue', 'yes', m) : c.kind === 'civ' ? this.tools.label('none', 'no', m) : this.tools.label('red', 'yes', m); }
  metersTo(c) { const p = this.player; return Math.hypot(c.x + c.w / 2 - p.x - p.w / 2, c.y + c.h / 2 - p.y - p.h / 2) / METER; }
  /** Where to aim to hit a moving drone, from the cadet's own function. */
  leadOf(d) { const s = this.shoulder(), m = Math.hypot(d.x + d.w / 2 - s.x, d.y + d.h / 2 - s.y) / METER; return { x: d.x + d.w / 2 + d.dir * this.tools.lead(m, d.speed) * METER, y: d.y + d.h / 2 }; }
  sees(f) {
    const p = this.player, a = { x: f.x + f.w / 2, y: f.y + 18 }, b = { x: p.x + p.w / 2, y: p.y + p.h - 30 }, d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > 500 || this.stop > 0) return false;
    for (let t = 0.05; t < 1; t += 0.05) { const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: 1, h: 1 }; if (this.solids.some((s) => !s.thin && over(q, s))) return false; }
    return true;
  }
  people() {
    const p = this.player, dt = STEP;
    for (const c of this.pals) { c.t += dt; c.hit = Math.max(0, c.hit - dt); const v = Math.sin(c.t * 0.9); c.x = c.x0 + c.walk * v; c.face = Math.cos(c.t * 0.9) >= 0 ? 1 : -1; c.stride = Math.abs(c.walk * v); }
    for (const f of this.foes) {
      if (f.out) { f.out += dt; continue; }
      f.flash = Math.max(0, (f.flash || 0) - dt); f.wait -= dt;
      const near = Math.abs(f.x - p.x);
      if (f.kind === 'drone') {
        if (near > 1100) continue;
        f.x += f.dir * f.speed * METER * dt; if (f.x > f.x0 + f.span) f.dir = -1; else if (f.x < f.x0) f.dir = 1;
        if (f.wait <= 0 && near < 36 && f.y < p.y) { f.wait = 1.7; this.bombs.push({ x: f.x + 22, y: f.y + 20, vx: 0, vy: 40, kind: 'paint' }); this.say('drop', f); }
        continue;
      }
      f.face = p.x < f.x ? -1 : 1;
      const eye = this.sees(f);
      if (f.kind === 'gren') {
        if (eye && f.wait <= 0) { f.wait = 2.7; const t = 0.95, dx = p.x + 13 - f.x, dy = p.y + p.h - 8 - (f.y + 10); this.bombs.push({ x: f.x + 13, y: f.y + 10, vx: dx / t, vy: dy / t - (1100 * t) / 2, kind: 'grenade', fuse: 0, mark: { x: p.x + 13, y: p.y + p.h } }); this.say('throw', f); }
        continue;
      }
      if (f.burst > 0) { f.pause -= dt; if (f.pause <= 0) { f.burst--; f.pause = 0.2; this.enemyShot(f); if (!f.burst) f.wait = 1.5; } }
      else if (f.aim > 0) { f.aim -= dt; if (!eye) { f.aim = 0; f.wait = 0.4; } else if (f.aim <= 0) { f.burst = 2; f.pause = 0; f.lock = Math.atan2(p.y + p.h - f.y - f.h, p.x - f.x); } }
      else if (eye && f.wait <= 0) { f.aim = 0.6; this.say('aim', f); }
    }
  }
  enemyShot(f) { const c = Math.cos(f.lock), q = Math.sin(f.lock); this.shots.push({ x: f.x + 13 + c * 30, y: f.y + f.h - GUN + q * 30, vx: c * 390, vy: q * 390, left: 620 }); this.say('pop', f); }
  tag(f, by) {
    f.hp--; f.flash = 0.12;
    if (f.hp > 0) return this.say('hit', f);
    f.out = 0.001; this.tagged++; this.score += f.kind === 'drone' ? 150 : 100; this.say(f.kind === 'drone' ? 'crash' : 'tag', f, { by });
  }
  fly() {
    const p = this.player, dt = STEP;
    this.shots = this.shots.filter((s) => {
      for (let i = 0; i < 3; i++) {                                    // small steps, so a fast round can't skip over a target
        s.x += (s.vx * dt) / 3; s.y += (s.vy * dt) / 3; s.left -= Math.hypot(s.vx, s.vy) * dt / 3;
        const b = { x: s.x - 4, y: s.y - 4, w: 8, h: 8 };
        if (this.solids.some((q) => !q.thin && over(b, q))) { this.say('spark', b, { mine: s.mine }); return false; }
        if (!s.mine) { if (over(b, p) && this.stop <= 0 && !p.safe) { this.hurt(); return false; } continue; }
        const f = this.foes.find((q) => !q.out && over(b, q)); if (f) { this.tag(f); return false; }
        const c = this.pals.find((q) => !q.hit && over(b, q));
        if (c) { c.hit = 2; this.friendly++; this.score -= 150; this.say('friendly', c); if (this.friendly >= FRIENDLY_LIMIT) this.over = 'friendly'; return false; }
        if (this.boss && this.strike(b)) return false;
      }
      return s.left > 0;
    });
    this.bombs = this.bombs.filter((b) => {
      if (b.boom) { b.boom += dt; return b.boom < 0.35; }
      const land = () => { b.boom = 0.001; b.r = b.kind === 'paint' ? 46 : 78; this.say('boom', b, { r: b.r }); const dx = Math.max(p.x - b.x, 0, b.x - p.x - p.w), dy = Math.max(p.y - b.y, 0, b.y - p.y - p.h); if (Math.hypot(dx, dy) < b.r) this.hurt(); };
      if (b.fuse > 0) { b.fuse -= dt; if (b.fuse <= 0) land(); return true; }
      b.vy += (b.kind === 'paint' ? 700 : 1100) * dt; const y0 = b.y; b.x += b.vx * dt; b.y += b.vy * dt;
      const s = this.solids.find((q) => over({ x: b.x - 6, y: b.y - 6, w: 12, h: 12 }, q) && b.vy > 0 && (!q.thin || y0 <= q.y + 2));
      if (s) { if (b.kind === 'paint') land(); else { b.y = Math.min(b.y, s.y - 6); b.vx = b.vy = 0; b.fuse = 0.55; b.mark = { x: b.x, y: s.y }; } }
      return b.y < 800;
    });
    this.items = this.items.filter((i) => {
      if (!over(p, i) || this.stop > 0 || (i.kind === 'med' && p.armor >= ARMOR)) return true;
      i.kind === 'med' ? p.armor++ : this.radios++; this.say('pick', i, { kind: i.kind }); return false;
    });
  }
  // The cadet's own aircraft flies past and tags every contact their rule marks ENGAGE or TRACK.
  aid() {
    const j = this.jet; if (!j) return; const view = this.view || 960; j.x += 900 * STEP;
    if (!j.done && j.x > this.camera + view / 2) {
      j.done = true; this.shots = this.shots.filter((s) => s.mine); this.bombs = []; this.say('flash', { x: this.camera + view / 2, y: 200 });
      for (const f of this.foes) if (!f.out && f.x > this.camera - 40 && f.x < this.camera + view + 40 && this.label(f) !== 'HOLD') { f.hp = 1; this.tag(f, 'jet'); }
      if (this.boss && !this.boss.shield) for (let i = 0; i < 4 && !this.boss.shield; i++) this.wound();
    }
    if (j.x > this.camera + view + 700) this.jet = null;
  }

  // ---------- the boss ----------
  recharge() { const b = this.boss; b.shield = true; b.part = Math.min(b.part, 2); b.charge = CHARGES[b.part][0]; b.tick = 0; b.shown = this.tools.timer(b.part); }
  fight() {
    const A = this.level.boss, p = this.player, dt = STEP;
    if (!this.boss) {
      if (p.x < A.from * TILE + 30 || this.stop > 0) return;
      const x = (A.to - 0.6) * TILE - 316; this.boss = { x, x0: x, y: FLOOR - 136, w: 316, h: 136, part: 0, hp: 10, wait: 2.2, turn: 0, move: null, flash: 0 }; this.recharge(); this.say('boss', this.boss); return;
    }
    const b = this.boss; b.flash = Math.max(0, b.flash - dt); b.clang = Math.max(0, (b.clang || 0) - dt);
    if (b.shield) {
      b.tick += dt; if (b.tick >= 1) { b.tick -= 1; b.charge = Math.min(100, b.charge + CHARGES[b.part][1]); b.shown = Math.max(0, b.shown - 1); if (b.charge >= 100) { b.shield = false; b.open = 6.5; this.say('open', b); } }
    } else { b.open -= dt; if (b.open <= 0) { this.recharge(); this.say('shield', b); } }
    if (this.stop > 0) return;
    if (over(p, { x: b.x + 26, y: b.y + 50, w: b.w - 40, h: 86 })) { this.hurt(); p.x = Math.max(A.from * TILE, p.x - 6); }
    if (b.move) {
      const m = b.move; m.t += dt;
      if (m.kind === 'charge') { const u = m.t - 1; b.x = b.x0 - (u < 0 ? 0 : u < 0.95 ? 520 * u : Math.max(0, 494 - 330 * (u - 0.95))); if (m.t > 3.5) { b.x = b.x0; b.move = null; b.wait = 1.1; } }
      else if (m.t > 0.75 && !m.fired) {
        m.fired = true;
        if (m.kind === 'lob') for (const d of [-150, 0, 150]) { const x = clamp(p.x + 13 + d, A.from * TILE + 20, b.x - 10), t = 1.1; this.bombs.push({ x: b.x + 120, y: b.y, vx: (x - b.x - 120) / t, vy: (FLOOR - b.y) / t - (1100 * t) / 2, kind: 'grenade', fuse: 0, mark: { x, y: FLOOR } }); }
        else if (m.kind === 'drones') for (const [x, y] of [[A.from + 2, 6.5], [A.from + 7, 7.5]]) this.foes.push({ ...this.drone(x * TILE, up(y), 11 * TILE, 13), boss: true });
        else this.shots.push({ x: b.x - 6, y: FLOOR - (m.kind === 'low' ? 18 : 55), vx: -470, vy: 0, left: 1100, shell: true });
        this.say('cannon', { x: b.x, y: FLOOR - (m.kind === 'high' ? 55 : 20) });
      } else if (m.t > 1.05) { b.move = null; b.wait = (b.shield ? 0.9 : 1.2) - b.part * 0.12; }
      return;
    }
    b.wait -= dt; if (b.wait > 0) return;
    const plan = [['low', 'high', 'lob'], ['low', 'lob', 'high', 'drones', 'low'], ['charge', 'high', 'lob', 'low', 'drones', 'low', 'high']][b.part];
    let kind = plan[b.turn++ % plan.length]; if (kind === 'drones' && this.foes.some((f) => f.boss && !f.out)) kind = 'low';
    b.move = { kind, t: 0 }; this.say('warn', b, { kind });
  }
  dish() { const b = this.boss; return { x: b.x + 118, y: b.y - 44, w: 74, h: 60 }; }
  strike(shot) {
    const b = this.boss, dome = over(shot, { x: b.x - 24, y: b.y - 64, w: b.w + 40, h: 220 });
    if (b.shield) { if (dome) { b.clang = 0.2; this.say('clang', shot); } return dome; }
    if (over(shot, this.dish())) { this.wound(); return true; }
    if (over(shot, { x: b.x + 20, y: b.y + 20, w: b.w - 30, h: 116 })) { this.say('spark', shot); return true; }
    return false;
  }
  wound() {
    const b = this.boss; b.hp--; b.flash = 0.12; this.score += 25; this.say('hit', this.dish());
    if (b.hp > 0) return;
    if (b.part === 2) { this.score += 1000; b.done = true; this.say('crash', b); return this.win(); }
    b.part++; b.hp = 10; this.recharge(); this.score += 250; this.say('stage', b);
    if (!this.hard && !this.items.some((i) => i.kind === 'med' && i.x > this.level.boss.from * TILE)) this.items.push({ kind: 'med', x: 129.5 * TILE - 14, y: up(2.4) - 34, w: 28, h: 28 });
  }
  /** One star for finishing, one for losing at most one life, one for losing none and never tagging a friendly. */
  stars() { return this.over !== 'won' ? 0 : 1 + (this.lost <= 1) + (this.lost === 0 && this.friendly === 0); }
}
