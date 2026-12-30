// Replays recorded server calls against the demo's local API. Run by test_pages.py.
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { makeApi } from '../web/js/local-api.js';
import { intelFile } from '../web/js/phase1.js';
import { threatFile } from '../web/js/phase2.js';
import { messageFile } from '../web/js/phase3.js';
import { outcome } from '../web/js/planner.js';

const { content, runs, outcomes, intel, threats, messages } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
let steps = 0;
for (const { start, calls } of runs) {
  let saved = null;
  const api = makeApi(content, { read: () => null, write: (u) => { saved = u; } });
  api('demo/start', { finished: false });
  api('profile', start);
  for (const { path, body, status, want } of calls) {
    steps += 1;
    let got, code = 200;
    try { got = JSON.parse(JSON.stringify(api(path, body))); } catch (e) { if (!e.status) throw e; code = e.status; }
    const tidy = (r) => { const s = r.state ?? r; delete s.email; delete s.demo; s.earned?.sort(); r.achievements?.sort(); return r; };
    if (code !== status || (code === 200 && !isDeepStrictEqual(tidy(got), tidy(want)))) {
      console.error(`Step ${steps}: ${path} ${JSON.stringify(body)}\nserver ${status} ${JSON.stringify(want)}\ndemo   ${code} ${JSON.stringify(got)}`);
      process.exit(1);
    }
  }
  if (!saved) throw new Error('Nothing was saved');
}
const full = makeApi(content, { read: () => null, write: () => {} })('demo/start', { finished: true });
if (full.open.length !== content.missions.air.blocks.length || full.earned.length < 15) throw new Error('The unlocked demo is not fully unlocked');
for (const [id, order, slips, effects, risks] of outcomes) {
  const got = outcome(content.planning.scenarios.find((s) => s.id === id), order, slips);
  if (!isDeepStrictEqual(got, { effects, risks })) throw new Error(`Plan numbers differ: ${id} ${order} ${JSON.stringify(got)}`);
}
for (const [id, response, lines] of intel) if (!isDeepStrictEqual(intelFile(content.phases[0].sites[id], response), lines)) throw new Error(`Intel files differ: ${id} ${response}`);
for (const [names, strong, limit, response, lines] of threats) if (!isDeepStrictEqual(threatFile(names, strong, limit, response), lines)) throw new Error(`Threat files differ: ${names[0]} ${response}`);
for (const [names, alert, words, response, lines] of messages) if (!isDeepStrictEqual(messageFile(names, alert, words, response), lines)) throw new Error(`Message files differ: ${names[0]} ${response}`);
console.log(`${steps} steps match`);
