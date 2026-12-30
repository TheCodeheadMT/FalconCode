// Simple players that prove every version of the Phase 2 games can be won. Run by test_pages.py.
import { STEP, turn } from '../web/js/phase1.js';
import { GAMES, HOME, SPEED } from '../web/js/phase2.js';

const copy = (g) => { const { rand, ...rest } = g; return Object.assign(Object.create(Object.getPrototypeOf(g)), structuredClone(rest)); };
const MOVES = [{}, { up: true }, { down: true }, { left: true }, { right: true }, { up: true, left: true }, { down: true, left: true }, { up: true, right: true }, { down: true, right: true }];
/** Keep the first move that avoids a hit for the next second. */
function safest(g, first) {
  let best = first, most = -1;
  for (const m of [first, ...MOVES]) { const c = copy(g); let i = 0; for (; i < 66 && c.lost === g.lost && !c.over; i++) c.step(i < 24 ? { ...m, act: false } : {}); if (i >= 66 || c.lost === g.lost) return m; if (i > most) { most = i; best = m; } } return best;
}
function fight(g) {
  const k = {}, s = g.sites.filter((q) => g.live(q)).sort((a, b) => (b.mode !== 'hold') - (a.mode !== 'hold') || a.hp - b.hp || a.i - b.i)[0], y = s ? s.y + 85 * s.rate * Math.cos(s.sway + (g.time - s.at) * s.rate) * ((s.x - g.x) / 900) * (s.mode === 'hold' ? 1 : 0) : 270;
  k.up = g.y > y + 8; k.down = g.y < y - 8; k.left = g.x > 170; const act = !!s && Math.abs(g.y - y) < 20 && g.heat < 0.88;
  return { ...((g.shots.length || g.sites.some((q) => /set|dive/.test(q.mode) && g.live(q))) && !g.safe ? safest(g, k) : k), act };
}
function guard(g) {
  const p = g.pulses.filter((q) => !q.back && q.r > 70).sort((a, b) => g.due(a) - g.due(b))[0]; if (!p) return {};
  let want = p.a; if (p.friend) { const off = turn(g.a - p.a); if (Math.abs(off) > 0.6) return {}; want = p.a + (off < 0 ? -0.8 : 0.8); } const d = turn(want - g.a);
  return { right: d > 0.06, left: d < -0.06, act: !p.friend && Math.abs(d) < 0.3 && g.due(p) < 0.14 };
}
// The traffic repeats, so the bot can plan a path through both space and time.
const BEAT = 7, CELL = SPEED * STEP * BEAT;
function cross(g) {
  const line = [{ x: g.x, y: g.y, n: 0 }], had = new Set(), at = (n) => g.time + n * BEAT * STEP;
  for (const q of line) {
    const s = q.x >= HOME && g.sites.find((z) => !z.done && Math.abs(z.y - q.y) < 18 && g.unlocked(z, at(q.n)) && g.unlocked(z, at(q.n) - 0.1)); if (s || q.n > 200) { const path = []; for (let e = q; e.up; e = e.up) path.unshift(e); return path; }
    for (const [dx, dy] of [[1, 0], [0, 1], [0, -1], [0, 0], [-1, 0]]) {
      const x = Math.min(HOME + 6, Math.max(30, q.x + dx * CELL)), y = Math.min(506, Math.max(34, q.y + dy * CELL)), id = [Math.round(x / 6), Math.round(y / 6), q.n + 1].join(); if (had.has(id)) continue; had.add(id);
      if ([0.25, 0.5, 0.75, 1].some((f) => g.hits(q.x + (x - q.x) * f, q.y + (y - q.y) * f, at(q.n + f), 13))) continue; line.push({ x, y, n: q.n + 1, dx, dy, up: q });
    }
  }
  return null;
}
export { cross, fight, guard, BEAT };
export function play(domain, o) {
  const g = new GAMES[domain](o); let n = 0;
  if (domain === 'cyber') while (!g.over && n++ < 60) { const path = cross(g), lost = g.lost; if (!path) { g.step({}); continue; } const done = g.done; for (const p of path) for (let i = 0; i < BEAT && g.lost === lost && g.done === done; i++) g.step({ right: p.dx > 0, left: p.dx < 0, down: p.dy > 0, up: p.dy < 0 }); }
  else while (!g.over && n++ < 60 * 200) g.step(domain === 'air' ? fight(g) : guard(g));
  return { domain, at: o.at, response: o.response, risk: o.risk, wide: !!o.wide, over: g.over, done: g.done, lost: g.lost, stars: g.stars(), time: Math.round(g.time), why: g.events.filter((e) => e.why).map((e) => e.why).join() };
}
/** Every scenario, enemy response and risk. strong: the threat numbers for each scenario and response. */
export const all = (strong, only) => (only ? [only] : ['air', 'space', 'cyber']).flatMap((d) => strong.flatMap((g, at) => [0, 1].flatMap((response) => [0, 3, 5].map((risk) => play(d, { at, response, risk, guarded: g[response], wide: risk === 3 })))));
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('phase2-bot.mjs')) {
  const runs = all(JSON.parse(process.argv[2]), process.argv[3]); console.log(JSON.stringify(runs)); if (runs.some((r) => r.over !== 'won')) process.exit(1);
}
