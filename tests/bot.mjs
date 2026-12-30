// A simple player that proves every training level can be finished. Run by test_pages.py.
import { CHARGES, World, secondsFor } from '../web/js/platformer.js';

export const TOOLS = {
  label: (team, armed, m) => (team === 'blue' || armed === 'no' ? 'HOLD' : m <= 45 ? 'ENGAGE' : 'TRACK'),
  lead: (m, v) => (v * m) / 90, timer: (part) => secondsFor(CHARGES[part]),
};
const mid = (o) => ({ x: o.x + o.w / 2, y: o.y + o.h / 2 });

// A copy of the level that can be played ahead without changing the real one.
const copy = (w) => { const { tools, level, ...rest } = w; return Object.assign(Object.create(World.prototype), structuredClone(rest), { tools, level }); };
const MOVES = [{ jump: true }, { down: true }, { left: true }, { roll: true, left: true }, { roll: true, right: true }, { jump: true, left: true }, { jump: true, right: true }, {}, { right: true }];

/** Play one level. skill: how often it reacts, from 0 to 1. Hard mode also looks ahead for a move that avoids each hit. */
export function play(n, skill = 1, tools = TOOLS, minutes = 8, hard = false) {
  let w = new World(n, tools, hard), plan = null; const log = []; let idle = 0, sure = 0, seed = 7 + n; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clear = (a, b, thick = 3) => { const d = Math.hypot(b.x - a.x, b.y - a.y), k = Math.ceil(d / 8); for (let i = 1; i < k; i++) { const x = a.x + ((b.x - a.x) * i) / k, y = a.y + ((b.y - a.y) * i) / k; if (w.solids.some((s) => !s.thin && x > s.x - thick && x < s.x + s.w + thick && y > s.y - thick && y < s.y + s.h)) return false; } return true; };
  const friendly = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y) + 40, c = (b.x - a.x) / d, q = (b.y - a.y) / d; return w.pals.some((p) => { for (let t = 0; t < Math.min(d + 60, 460); t += 8) { const x = a.x + c * t, y = a.y + q * t; if (x > p.x - 14 && x < p.x + p.w + 14 && y > p.y - 10 && y < p.y + p.h) return true; } return false; }); };
  const frame = (f, force) => {
    const p = w.player, k = {}, me = w.shoulder(), feet = p.y + p.h, b = w.boss; let point = null, hold = false;
    if (f % 6 === 0) sure = chance() < skill;
    const foe = w.foes.filter((q) => !q.out && w.label(q) === 'ENGAGE').map((q) => ({ q, at: q.kind === 'drone' ? w.leadOf(q) : { x: q.x + 13, y: q.y + 24 } })).filter((q) => clear(me, q.at) && Math.hypot(q.at.x - me.x, q.at.y - me.y) < 440).sort((a, c) => Math.abs(a.at.x - me.x) - Math.abs(c.at.x - me.x))[0];
    if (foe) { point = foe.at; if (!friendly(me, foe.at)) k.fire = sure; hold = idle < 260 && p.ground && foe.q.kind !== 'drone'; }
    if (b) {
      const d = mid(w.dish()), spot = 133.6 * 40; hold = true;
      if (b.move?.kind === 'charge') { if (p.x > 5000) k.left = true; } else if (p.x < spot - 20) k.right = true; else if (p.x > spot + 60) k.left = true;
      if (!b.shield && Math.hypot(d.x - me.x, d.y - me.y) < 440) { point = d; k.fire = true; }
      if (w.radios && !b.shield) k.support = f % 2 === 0;
    } else k.right = !hold;
    idle = hold && !b ? idle + 1 : Math.max(0, idle - 2);
    // Obstacles and gaps
    const go = k.right ? 1 : k.left ? -1 : 0;
    if (p.ground && go) {
      const wall = w.solids.some((s) => !s.thin && s.y < feet - 6 && s.y + s.h > p.y && (go > 0 ? s.x - p.x - p.w > -4 && s.x - p.x - p.w < 34 : p.x - s.x - s.w > -4 && p.x - s.x - s.w < 34));
      const front = go > 0 ? p.x + p.w + 6 : p.x - 6, under = w.solids.some((s) => front > s.x && front < s.x + s.w && s.y >= feet - 4 && s.y < feet + (p.on?.kind === 'lift' ? 60 : 170));
      if (wall) k.jump = true;
      else if (!under && go > 0) { const land = w.solids.some((s) => { const x = s.x + (s.vx || 0) * 0.6, y = s.y + (s.vy || 0) * 0.6, rise = feet - y, reach = rise > 60 ? 150 : 195; return x + s.w > front + 26 && x - front < reach && rise < 118 && rise > -330; }); land ? (k.jump = true) : (k.right = false); }
    } else if (!p.ground && p.vy < 0) k.jump = true;
    // Danger
    if (sure) {
      const shot = w.shots.find((s) => !s.mine && Math.abs(s.x - me.x) < 130 && (p.x - s.x) * s.vx > 0);
      if (shot && p.ground) { if (shot.y > feet - 36) { if (Math.abs(shot.x - me.x) < 120) k.jump = true; } else if (shot.y > feet - 74) { k.down = true; k.left = k.right = false; } }
      const bomb = w.bombs.find((q) => !q.boom && Math.abs((q.mark?.x ?? q.x) - me.x) < 95 && Math.abs(q.y - feet) < 260);
      if (bomb && !k.jump) { const away = (bomb.mark?.x ?? bomb.x) >= me.x ? 'left' : 'right'; k.left = k.right = false; k[away] = true; if (p.ground && !p.rest) k.roll = f % 2 === 0; }
    }
    if (!p.ground) k.down = false;
    if (k.jump && p.ground && w.last?.jump) k.jump = false;           // a new press for each jump
    if (force) { for (const q of ['left', 'right', 'jump', 'down', 'roll']) k[q] = !!force[q]; if (k.roll && w.last?.roll) k.roll = false; }
    const lives = w.lives; w.step(k, point || { x: me.x + 200, y: me.y }); w.events = [];
    if (w.lives < lives) log.push([Math.round(p.x / 40), Math.round(w.time)]);
  };
  // Does the level stay clean for the next 1.5 seconds if the bot makes this move first?
  const clean = (f, move, frames) => {
    const real = w, was = [idle, sure, seed, log.length]; w = copy(real); let i = 0;
    while (i < 90 && !w.lost && !w.over) { frame(f + i, i < frames ? move : null); i++; }
    const ok = !w.lost && w.friendly === real.friendly; w = real; [idle, sure, seed] = was; log.length = was[3]; return ok ? 999 : i;
  };
  for (let f = 0; f < minutes * 3600 && !w.over; f++) {
    if (hard && skill === 1 && !(plan && f < plan.until) && f % 6 === 0) {
      plan = null;
      if (clean(f, null, 0) < 999) {
        let best = 0;
        for (const frames of [12, 24, 45]) for (const move of MOVES) if (best < 999) { const q = clean(f, move, frames); if (q > best) { best = q; plan = { move, until: f + (q === 999 ? frames : 6) }; } }
      }
    }
    frame(f, plan && f < plan.until ? plan.move : null);
  }
  return { n, over: w.over, x: Math.round(w.player.x / 40), time: Math.round(w.time), tagged: w.tagged, of: w.foes.length, lost: w.lost, friendly: w.friendly, stars: w.stars(), part: w.boss?.part, log };
}
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('bot.mjs')) {
  const runs = [false, true].flatMap((hard) => [1, 2, 3].map((n) => play(n, 1, TOOLS, 8, hard))); console.log(JSON.stringify(runs));
  if (runs.some((r) => r.over !== 'won')) process.exit(1);
}
