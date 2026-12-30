// Simple players that prove every version of the Phase 1 games can be won. Run by test_pages.py.
import { Airlift, CELL, COLS, Coverage, FUSE, QuietMap, ROWS, SCAN, STEP, turn } from '../web/js/phase1.js';

// A copy of the game that can be played ahead without changing the real one.
const copy = (g) => { const { rand, ...rest } = g; return Object.assign(Object.create(Object.getPrototypeOf(g)), structuredClone(rest), { rand }); };
/** Keep the first move that avoids a hit for the next second or so. */
const safest = (g, moves, hold, ahead) => { let best = moves[0], most = -1; for (const m of moves) { const c = copy(g); let i = 0; for (; i < ahead && c.lost === g.lost && !c.over; i++) c.step(i < hold ? { ...m, act: false } : {}); if (i === ahead) return m; if (i > most) { most = i; best = m; } } return best; };

function fly(g) {
  const k = {}, tight = 22; let goal = 210;
  if (g.x > g.start - 270) { goal = g.x < g.start - 60 ? 150 : 40; k.down = goal === 40 ? g.vy > -70 : g.y > goal + 10; k.up = goal === 40 ? g.vy < -100 : g.y < goal - 10; return k; }
  let floor = 0; for (let d = -40; d < 330; d += 20) floor = Math.max(floor, g.land(g.x + d) + 60); goal = Math.min(300, Math.max(150, floor));
  k.up = g.y < goal - 6; k.down = g.y > goal + 6; const x = g.aim(), s = g.sites.find((q) => Math.abs(q.x - x) < tight); k.act = !!s && !s.guarded && !s.done && !g.falling.some((c) => Math.abs(c.x - s.x) < 400) && !g.was;
  if (!g.bursts.length || k.act) return k; return safest(g, [k, { up: true }, { down: true }, { up: true, right: true }, { down: true, left: true }, { right: true }, { left: true }], 40, 60);
}
function place(g) {
  const short = (ring) => g.sites.reduce((t, s) => t + Math.max(0, g.need2(s) - ring.filter((q) => Math.abs(turn(q - s.a)) < 0.56).length), 0), ring = [...g.ring, ...g.rising.map((q) => { const c = { ...q }; while (g.climb(c)); return c; })].map((q) => q.a), now = short(ring);
  let best = null; for (let a = -3.14; a < 3.14; a += 0.03) { const gain = now - short([...ring, a]), dist = Math.abs(turn(a - g.a)); if (gain && (!best || gain > best.gain || (gain === best.gain && dist < best.dist))) best = { a, gain, dist }; }
  const k = {}, q = g.ghost(); if (!best) return k; const off = turn(best.a - q.a);
  if (Math.abs(off) < 0.04 && !q.hit && !g.was && !g.rest) { k.act = true; return k; } k.right = off > 0.02; k.left = off < -0.02;
  return safest(g, [k, { ...k, up: true }, { ...k, down: true }, { left: true }, { right: true }, { up: true, left: true }, { down: true, right: true }], 45, 80);
}
// The patrols repeat, so the bot can plan a path through both space and time.
const DIRS = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]];
const BEAT = Math.round(CELL / 180 / STEP);
function sneak(g) {
  const seen = new Map(), at = (c, r) => ({ x: (c + 0.5) * CELL, y: (r + 0.5) * CELL }), start = Math.round(g.time / STEP);
  // Would anything see the probe while it moves from one cell to the next in beat n?
  const bad = (a, b, c, r, n) => { const id = [a, b, c, r, n].join(); if (!seen.has(id)) { const p = at(a, b), q = at(c, r); seen.set(id, [0.2, 0.4, 0.6, 0.8, 1].some((f) => g.eyes((start + (n - 1 + f) * BEAT) * STEP).some((e) => g.sees(e, p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f, 14)))); } return seen.get(id); };
  const from = [Math.floor(g.x / CELL), Math.floor(g.y / CELL)], wants = g.done < 8 ? g.sites.filter((s) => !s.done) : [g.gate], line = [{ c: from[0], r: from[1], n: 0, up: null }], had = new Set(), trail = (q) => { const path = []; for (let e = q; e.up; e = e.up) path.unshift(at(e.c, e.r)); return path; }; let last = line[0];
  // Can the probe stay out of sight for this many more beats?
  const memo = new Map(), alive = (c, r, n, more) => { if (!more) return true; const id = [c, r, n, more].join(); if (!memo.has(id)) memo.set(id, DIRS.some(([x, y]) => { const a = c + x, b = r + y; return a >= 0 && b >= 0 && a < COLS && b < ROWS && !g.wall(at(a, b).x, at(a, b).y) && !bad(c, r, a, b, n + 1) && alive(a, b, n + 1, more - 1); })); return memo.get(id); };
  for (const q of line) {
    if (q.n > 240) break; const p = at(q.c, q.r), t = wants.find((s) => Math.hypot(s.x - p.x, s.y - p.y) < (s.guarded ? 62 : 5));
    if (t) {
      // Scan for as long as nothing looks this way. Progress is kept, so a node can take two visits.
      const need = t === g.gate ? 0 : Math.ceil((SCAN - t.scan) / STEP / BEAT) + 1; let calm = 0; while (calm < need && !bad(q.c, q.r, q.c, q.r, q.n + calm + 1)) calm++;
      while (calm > 1 && !alive(q.c, q.r, q.n + calm, 14)) calm--;
      if (calm >= Math.min(need, 2)) return { path: trail(q), scan: calm };
    }
    if (q.n > last.n) last = q;
    for (const [x, y] of DIRS) { const c = q.c + x, r = q.r + y, id = (q.n + 1) * 200 + r * COLS + c; if (c < 0 || r < 0 || c >= COLS || r >= ROWS || had.has(id) || g.wall(at(c, r).x, at(c, r).y) || bad(q.c, q.r, c, r, q.n + 1)) continue; had.add(id); line.push({ c, r, n: q.n + 1, up: q }); }
  }
  return last.n ? { path: trail(last).slice(0, 8), scan: 0 } : null;             // no way in yet, so stay hidden
}
export { fly, place, sneak, BEAT };
export function play(domain, o, log) {
  const g = new { air: Airlift, space: Coverage, cyber: QuietMap }[domain](o); let n = 0;
  if (domain === 'cyber') while (!g.over && n++ < 200) { const plan = sneak(g); log?.(g, plan); if (!plan) { for (let i = 0; i < BEAT; i++) g.step({}); continue; } const lost = g.lost; for (const p of plan.path) for (let i = 0; i < BEAT && g.lost === lost; i++) g.step({ point: p }); if (plan.scan && g.lost === lost) for (let i = 0; i < plan.scan * BEAT && g.lost === lost; i++) g.step({ act: g.sites.some((s) => !s.done && Math.hypot(s.x - g.x, s.y - g.y) < 66) }); }
  else while (!g.over && n++ < 60 * 200) g.step(domain === 'air' ? fly(g) : place(g));
  return { domain, at: o.at, response: o.response, risk: o.risk, over: g.over, done: g.done, lost: g.lost, stars: g.stars(), time: Math.round(g.time), why: g.events.filter((e) => e.why).map((e) => e.why).join() };
}
/** Every scenario, enemy response and risk. guarded: the site numbers for each scenario and response. */
export const all = (guarded) => ['air', 'space', 'cyber'].flatMap((d) => guarded.flatMap((g, at) => [0, 1].flatMap((response) => [0, 3, 5].map((risk) => play(d, { at, response, risk, guarded: g[response] })))));
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('phase-bot.mjs')) {
  const runs = all(JSON.parse(process.argv[2])); console.log(JSON.stringify(runs)); if (runs.some((r) => r.over !== 'won')) process.exit(1);
}
