// The rules of the planning table. No drawing happens here: see planning.js.
export const DOMAINS = ['air', 'space', 'cyber'];
export const ZONE = [0.6, 0.78], LOOK = 1.2;                         // where a counter works, and the pause between enemy moves
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Mix a list the same way every time for the same seed. */
export function shuffle(list, seed) {
  const out = [...list]; let s = (seed % 2147483646) + 1;
  for (let i = out.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
/** Give one phase a new lead. The domain that held it takes the other phase, so each domain still leads once. */
export function lead(order, phase, domain) {
  const out = [...order], from = out.indexOf(domain); [out[phase], out[from]] = [out[from], out[phase]]; return out;
}
/** Effects and risks for a plan. slips: risk added in each response and phase. The same rule is in server/content/planning.py. */
export function outcome(s, order, slips = [[0, 0, 0], [0, 0, 0]]) {
  return {
    effects: order.map((d, i) => s.effects[d][i] + (i === 2 && order[0] === 'air' ? 1 : 0)),
    risks: order.map((d, i) => Math.max(...s.responses.map((r, n) => clamp(r.exposure[d][i] + slips[n][i] - (i === 1 && order[0] === 'cyber' ? 1 : 0), 0, 5)))),
  };
}
export const SLIP = { stopped: 0, late: 1, missed: 2 };              // risk added by each result

/** One wargame: three enemy moves cross the map, and each needs the right team at the right moment. */
export class Wargame {
  constructor(moves, needs, { order = DOMAINS, slow = false } = {}) {
    this.moves = moves; this.needs = needs; this.slow = slow; this.at = 0; this.t = -LOOK; this.results = []; this.sent = null; this.over = false;
    this.zones = moves.map((_, i) => (i > 0 && order[0] === 'space' ? [ZONE[0] - 0.09, ZONE[1]] : ZONE));
  }
  /** Seconds the current move takes to arrive. Each one is a little faster. */
  get length() { return [4.4, 3.9, 3.4][this.at] * (this.slow ? 1.8 : 1); }
  get zone() { return this.zones[this.at]; }
  get x() { return clamp(this.t / this.length, 0, 1); }
  /** Send a team. Each move takes one answer. Returns the result, or null if there is nothing to answer yet. */
  send(team) {
    if (this.over || this.sent || this.t <= 0) return null;
    const [a, b] = this.zone, right = team === this.needs[this.at], on = this.x >= a && this.x <= b;
    this.sent = { team, right, on, early: this.x < a, x: this.x }; return this.settle(right && on ? 'stopped' : right ? 'late' : 'missed');
  }
  settle(result) { this.results.push(result); this.wait = 1.5; return result; }
  step(dt) {
    if (this.over) return;
    if (this.wait > 0) {
      this.wait -= dt; if (this.wait > 0) return;
      this.at++; this.t = -LOOK; this.sent = null; if (this.at >= this.moves.length) { this.at = this.moves.length - 1; this.over = true; } return;
    }
    this.t += dt; if (this.t >= this.length) { this.sent = { none: true, x: 1 }; this.settle('missed'); }
  }
}

/** One star for an approved plan, one for sound analysis, one for a sharp wargame. */
export const starsFor = ({ misses, stopped }) => 1 + (misses <= 2) + (stopped >= 9);
/** Who leads each of the four phases. The plan sets the first three, and the scenario sets the last. */
export const leads = (X, plan) => [...plan.order, X.planning.scenarios.find((s) => s.id === plan.scenario).phase4];
