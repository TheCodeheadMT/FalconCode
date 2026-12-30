// Replays recorded server calls against the demo's local API. Run by test_pages.py.
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { makeApi } from '../web/js/local-api.js';
import { intelFile } from '../web/js/phase1.js';
import { threatFile } from '../web/js/phase2.js';
import { messageFile } from '../web/js/phase3.js';
import { reportFile } from '../web/js/phase4.js';
import { outcome } from '../web/js/planner.js';
import { moveDrafts, renumber } from '../web/js/renumber.js';

const { content, runs, outcomes, intel, threats, messages, reports } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
let steps = 0;
for (const { start, teacher, calls } of runs) {
  let saved = null;
  const api = makeApi(content, { read: () => null, write: (u) => { saved = u; } });
  api('demo/start', { finished: false, teacher });
  api('profile', start);
  for (const { path, body, status, want } of calls) {
    steps += 1;
    let got, code = 200;
    try { got = JSON.parse(JSON.stringify(api(path, body))); } catch (e) { if (!e.status) throw e; code = e.status; }
    const tidy = (r) => { const s = r.state ?? r; delete s.email; delete s.demo; for (const p of Object.values(s.progress ?? {})) if (p.skipped) delete p.code;    /* the demo has no course answers */ s.earned?.sort(); r.achievements?.sort(); return r; };
    if (code !== status || (code === 200 && !isDeepStrictEqual(tidy(got), tidy(want)))) {
      console.error(`Step ${steps}: ${path} ${JSON.stringify(body)}\nserver ${status} ${JSON.stringify(want)}\ndemo   ${code} ${JSON.stringify(got)}`);
      process.exit(1);
    }
  }
  if (!saved) throw new Error('Nothing was saved');
}
let kept = null;
const open = makeApi(content, { read: () => null, write: (u) => { kept = structuredClone(u); } }), full = open('demo/start', { finished: true });
if (full.role !== 'instructor' || Object.values(full.progress).some((p) => !p.passed)) throw new Error('The unlocked demo is not in instructor mode');
for (const p of content.phases) for (const g of Object.values(p.games)) open('game', { item: g.id, stars: 1 });
open('plan', { scenario: 'plan-gray', order: ['air', 'space', 'cyber'], response: 0, risks: [1, 1, 1], stars: 1 });
// Unlocked games saved before this change become instructor games too, and a cadet's own game does not.
delete kept.teacher; if (makeApi(content, { read: () => structuredClone(kept), write: () => {} })('me').role !== 'instructor') throw new Error('An older unlocked game stayed locked');
{ let mine; const api = makeApi(content, { read: () => null, write: (u) => { mine = structuredClone(u); } }); api('demo/start', { finished: false }); api('attempt', { item: content.tutorial[0].id, kind: 'launch', passed: true, code: 'x' }); delete mine.teacher;
  if (makeApi(content, { read: () => mine, write: () => {} })('me').role !== 'cadet') throw new Error('A new game became an instructor game'); }
// Progress and drafts saved under the old lesson numbers move to the new ones.
{ const old = structuredClone(kept); old.teacher = false; old.progress = { 'tut-1': old.progress['tut-1'], 'air-11-1': { ...old.progress['air-2-1'], stars: 0 }, 'cyber-21-game': { ...old.progress['cyber-10-game'], stars: 2 } };
  const now = makeApi(content, { read: () => old, write: () => {} })('me').progress; if (Object.keys(now).join() !== 'tut-1,air-2-1,cyber-10-game' || now['cyber-10-game'].stars !== 2) throw new Error('Old progress was lost: ' + Object.keys(now));
  if (renumber('air-10-1') !== 'air-10-1' || renumber('draft:V-1:space-12-3') !== 'draft:V-1:space-3-3' || renumber('phase-1-code') !== 'phase-1-code') throw new Error('Wrong new id');
  const box = new (class { getItem(k) { return this[k] ?? null; } setItem(k, v) { this[k] = v; } removeItem(k) { delete this[k]; } })(); box['draft:V:air-11-2'] = 'x = 1'; moveDrafts(box); if (Object.keys(box).join() !== 'draft:V:air-2-2') throw new Error('A draft was lost'); }
if (Object.keys(full.owned).length) throw new Error('Instructor mode must start with no upgrades');
if (full.open.length !== content.missions.air.blocks.length || full.earned.length < 15) throw new Error('The unlocked demo is not fully unlocked');
for (const [id, order, slips, effects, risks] of outcomes) {
  const got = outcome(content.planning.scenarios.find((s) => s.id === id), order, slips);
  if (!isDeepStrictEqual(got, { effects, risks })) throw new Error(`Plan numbers differ: ${id} ${order} ${JSON.stringify(got)}`);
}
for (const [id, response, lines] of intel) if (!isDeepStrictEqual(intelFile(content.phases[0].sites[id], response), lines)) throw new Error(`Intel files differ: ${id} ${response}`);
for (const [names, strong, limit, response, lines] of threats) if (!isDeepStrictEqual(threatFile(names, strong, limit, response), lines)) throw new Error(`Threat files differ: ${names[0]} ${response}`);
for (const [names, alert, words, response, lines] of messages) if (!isDeepStrictEqual(messageFile(names, alert, words, response), lines)) throw new Error(`Message files differ: ${names[0]} ${response}`);
for (const [names, urgent, response, lines] of reports) if (!isDeepStrictEqual(reportFile(names, urgent, response), lines)) throw new Error(`Report files differ: ${names[0]} ${response}`);
console.log(`${steps} steps match`);
