// The planning table: pick a scenario, then work through seven planning steps to an approved plan.
import { h, sound } from './ui.js';
import { python } from './python.js';
import { sprites } from './sprites.js';
import { DOMAINS, SLIP, Wargame, lead, leads, outcome, shuffle, starsFor } from './planner.js';
import { planMap } from './plan-map.js';

const NAME = { air: 'Air', space: 'Space', cyber: 'Cyber' }, STEPS = ['Start', 'Analyze', 'Build plans', 'Wargame', 'Compare', 'Approve', 'Orders'];
const starsOf = (n) => h('span', { class: 'stars', 'aria-label': `${n} of 3 stars` }, '★'.repeat(n) + '☆'.repeat(3 - n));
const chip = (d) => h('b', { class: 'lead ' + d }, NAME[d]);
const listOf = (a) => `[${a.join(', ')}]`;

export function planningPage({ S, X, api, act, apply, go, show, topbar, theme, stage, passed, planOpen, phaseOpen, dockShift }) {
  const P = X.planning, open = planOpen(), codes = P.challenges, teacher = S.role === 'instructor', skipped = (id) => !!S.progress[id]?.skipped, ready = open && codes.every((c) => passed(c.id)), next = codes.find((c) => !passed(c.id)), now = S.plan && P.scenarios.find((s) => s.id === S.plan.scenario);
  // The one next step, if a phase is waiting
  const wait = ready && now && X.phases.find((p) => phaseOpen(p) && !S.plan.results[p.n - 1]), phase = wait && (passed(wait.challenge.id) ? ['#/game/' + wait.games[leads(X, S.plan)[wait.n - 1]].id, `Play phase ${wait.n}`] : ['#/code/' + wait.challenge.id, `Write the code: ${wait.challenge.title}`]);
  const others = S.other_plans, opOf = (s) => s.op.replace('Operation ', ''), played = (plan) => { const n = plan.results.filter((r) => r > 0).length; return n === X.phases.length ? `Operation complete, ${plan.results.reduce((a, b) => a + b, 0)} of ${n * 3} stars` : n ? `${n} of ${X.phases.length} phases done` : 'No phases done yet'; };
  // Every finished plan stays, with its phase results. One of them is active, and the phases below follow it.
  const swap = (s) => act(async () => { apply(await api('plan/switch', { item: s.id })); go('#/campaign'); document.querySelector('.active-plan')?.focus({ preventScroll: true }); });
  const scenario = (s, i) => {
    const plan = s === now ? S.plan : others.find((p) => p.scenario === s.id), own = passed(s.id) && !skipped(s.id), li = row(i + 1, s.title, '#/game/' + s.id, ready, passed(s.id), own ? starsOf(S.progress[s.id].stars) : ready && h('small', {}, 'Open'));
    if (plan) { li.classList.add('planned'); if (s === now) li.classList.add('active'); li.append(h('div', {}, h('small', {}, played(plan)), s === now ? h('b', { class: 'on' }, 'Active') : h('button', { class: 'btn small', onclick: () => swap(s), 'aria-label': `Switch to ${s.title}` }, 'Switch to this plan'))); } return li;
  };
  theme('air'); stage.place(null); stage.show('air', false, dockShift());
  const row = (n, title, link, can, done, end) => { const id = link && link.split('/').pop(), ok = done && !skipped(id); if (done && !ok) end = h('small', {}, 'Open'); const inner = [h('span', { class: 'n' }, n), h('span', {}, title), end || h('small', {}, ok ? 'Done' : can ? 'Next' : 'Locked')]; return h('li', { class: ok ? 'done' : can ? 'now' : '' }, can ? h('a', { href: link }, inner) : h('span', { class: 'row' }, inner)); };
  show(topbar('campaign'), h('main', { class: 'dock' },
    h('div', { class: 'group' }, h('h1', {}, 'Campaign'), h('p', {}, 'Plan a joint operation. You choose which domain leads each phase, test your plans against the enemy, and approve the best one.'), h('p', { class: 'muted' }, open ? teacher ? 'Instructor mode: every phase game below is open, with or without a plan.' : 'Optional. You can finish every lesson without it.' : `Opens when you finish Lesson ${P.lesson} in any mission.`)),
    now && h('section', { class: 'active-plan', tabindex: -1, 'aria-label': 'Active scenario' }, h('span', {}, 'Active scenario'), h('b', {}, opOf(now)), h('span', {}, `${now.title}. ${played(S.plan)}.`)),
    h('section', { class: 'group' }, h('h2', {}, 'Programs for the planning table'), h('ol', { class: 'steps' }, codes.map((c, i) => row(i + 1, c.title, '#/code/' + c.id, open && (i === 0 || passed(codes[i - 1].id)), passed(c.id))))),
    h('section', { class: 'group' }, h('h2', {}, 'Scenarios'), h('p', { class: 'muted' }, ready ? others.length ? 'Your finished plans are saved with their results. Switch between them at any time.' : 'Choose any one. Every place and group is made up.' : 'These open after both programs.', ' Finish all four phases of a scenario to earn its skins.'),
      h('ol', { class: 'steps' }, P.scenarios.map(scenario))),
    now && h('section', { class: 'group' }, h('h2', {}, 'Active plan'), h('p', {}, `${now.op}, ${now.title.toLowerCase()}`), h('ol', { class: 'leads' }, [...S.plan.order, now.phase4].map((d, i) => h('li', {}, `Phase ${i + 1}: ${P.phases[i].name}. `, chip(d), ' leads.'))), h('p', { class: 'muted' }, 'You play the phases in this order.')),
    ready && X.phases.map((p) => {
      const can = phaseOpen(p), coded = passed(p.challenge.id), g = now && p.games[leads(X, S.plan)[p.n - 1]], got = S.plan?.results[p.n - 1], fit = can && coded && g && S.plan.results.length >= p.n - 1;
      return h('section', { class: 'group' }, h('h2', {}, `Phase ${p.n}: ${P.phases[p.n - 1].name}`), h('p', { class: 'muted' }, !can ? `Opens when you finish Lesson ${p.lesson} in any mission.` : now || teacher ? P.phases[p.n - 1].goal : 'Approve a plan first. Your plan decides which game you play.'),
        h('ol', { class: 'steps' }, row(1, `Write the code: ${p.challenge.title}`, '#/code/' + p.challenge.id, can, coded), teacher ? Object.entries(p.games).map(([d, q], i) => row(i + 2, `Play ${q.title} (${NAME[d]})`, '#/game/' + q.id, true, true, starsOf(S.progress[q.id].stars))) : row(2, g ? `Play ${g.title}` : 'Play the phase', g && '#/game/' + g.id, fit, got > 0, got > 0 ? starsOf(got) : got === 0 && h('small', {}, 'Not done yet'))));
    }),
    open && next && h('a', { class: 'btn primary', href: '#/code/' + next.id }, `Write the code: ${next.title}`), phase && h('a', { class: 'btn primary', href: phase[0] }, phase[1])));
}

export function planningTable(kit, s) {
  const { S, X, api, show, theme, stage, store, look, apply, finish, act } = kit, P = X.planning, key = `plan:${S.callsign}:${s.id}`, code = (i) => S.progress[P.challenges[i].id]?.code;
  const fresh = () => ({ step: 0, seed: 1 + Math.floor(Math.random() * 1e6), response: Math.random() < 0.5 ? 0 : 1, seen: 0, misses: 0, gravity: false, read: false, plans: [['air', 'space', 'cyber'], ['cyber', 'space', 'air']], war: [], scores: null, pick: null });
  let D; try { D = JSON.parse(store.get(key)); } catch { /* start again */ } if (!D || !(D.step >= 0) || D.step > 5) D = fresh();
  const save = () => store.set(key, JSON.stringify(D)), clean = `${s.op}: ${s.title}`;
  const enemy = s.responses, likely = D.response, label = (r) => (r === D.response ? 'most likely' : 'less likely'), intel = shuffle([...s.intel, ['fact', enemy[D.response].sign]], D.seed);
  let teams = ['air defense', 'engineers', 'tankers'].filter((t) => t !== s.delayed).concat(s.arriving), alive = true, keys = null;

  theme('air'); stage.place(null); stage.show('air', false, 0);
  const map = planMap(s, null), sheet = h('main', { class: 'sheet' }), bar = h('ol', { class: 'planbar', 'aria-label': 'Planning steps' });
  show(h('div', { class: 'game plan' }, h('header', {}, h('h1', {}, clean), h('a', { class: 'btn small', href: '#/campaign' }, 'Leave table')), bar, h('div', { class: 'table-top' }, sheet, map.el)));
  const press = (e) => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) keys?.(e); }; addEventListener('keydown', press);
  stage.asleep = true; finish(() => { alive = false; stage.asleep = false; map.stop(); removeEventListener('keydown', press); });
  window.falcon.plan = { map, get draft() { return D; } };
  sprites(stage).then((a) => { if (alive) { map.art = a; map.redraw(); } }).catch(() => {});       // the map has simple icons without them

  const page = (title, ...kids) => {
    keys = null; bar.replaceChildren(...STEPS.map((n, i) => h('li', { class: i < D.step ? 'done' : i === D.step ? 'now' : '', 'aria-current': i === D.step && 'step' }, h('b', {}, i + 1), h('span', {}, n))));
    const head = h('h2', { tabindex: -1 }, title); sheet.replaceChildren(head, ...kids.flat().filter(Boolean)); sheet.scrollTop = 0; head.focus({ preventScroll: true });
  };
  const go = (step) => { D.step = step; save(); draw(); };
  const primary = (text, f, off) => h('button', { class: 'btn primary', onclick: f, disabled: !!off }, text);
  const file = () => h('details', { class: 'file' }, h('summary', {}, 'Intel file'), h('ul', {}, intel.map(([, t]) => h('li', {}, t))));

  // 1. Planning initiation
  function begin() {
    map.set(null); const had = [S.plan, ...S.other_plans].find((p) => p?.scenario === s.id);
    page('Warning order', h('p', { class: 'big' }, s.order_text), h('p', {}, 'You have seven steps: read the intel, build two plans, test them, and send orders. You can leave at any time. Your work is saved in this browser.'),
      had && h('p', {}, 'You already have a finished plan for this scenario. If you approve a new one, it replaces that plan and its phases start over.'),
      h('ul', { class: 'plain' }, h('li', {}, h('b', {}, 'Support teams: '), `${teams.slice(0, 2).join(' and ')}. Just arrived: ${s.arriving}. Delayed: ${s.delayed}.`), h('li', {}, h('b', {}, 'Your code: '), 'your force list keeps track of the teams, and your score function compares the plans.')),
      primary('Accept the mission', () => go(1)));
  }

  // 2. Mission analysis
  function analyze() {
    map.set(null); const at = D.seen, say = h('p', { class: 'verdict', role: 'status' });
    if (at < intel.length) {
      const [kind, text] = intel[at], picks = Object.entries(P.kinds).map(([id, note], i) => h('button', { class: 'btn pick', onclick: () => choose(id) }, h('kbd', {}, i + 1), h('span', {}, note))), row = h('div', { class: 'picks' }, picks);
      const choose = (id) => { if (D.seen !== at) return; const ok = id === kind; D.seen++; if (!ok) D.misses++; save(); sound.play(ok ? 'hit' : 'miss'); picks.forEach((b, i) => { b.disabled = true; b.classList.toggle('right', Object.keys(P.kinds)[i] === kind); }); say.className = 'verdict ' + (ok ? 'good' : 'bad'); say.textContent = ok ? 'Right.' : `Not quite. This one is ${kind === 'assumption' ? 'an' : 'a'} ${kind}.`; const on = primary('Next', analyze); sheet.append(on); on.focus(); keys = null; };
      page('Read the intel file', h('p', { class: 'muted' }, `Report ${at + 1} of ${intel.length}. Sort each one, so your plan rests on facts and respects the limits.`), h('blockquote', {}, text), row, say);
      keys = (e) => { const i = Number(e.key) - 1; if (picks[i]) { e.preventDefault(); picks[i].click(); } }; return;
    }
    const ask = (title, lead, options, right, why, then) => {
      const go2 = (o, b) => { const ok = o === right; sound.play(ok ? 'hit' : 'miss'); if (!ok) { D.misses++; save(); b.disabled = true; say.className = 'verdict bad'; say.textContent = 'Not that one. Look at the intel file again.'; return; } then(); save(); box.querySelectorAll('button').forEach((q) => { q.disabled = true; }); b.classList.add('right'); say.className = 'verdict good'; say.textContent = `Right. ${why}`; const on = primary('Next', draw); sheet.append(on); on.focus(); };
      const box = h('div', { class: 'picks' }, options.map(([o, text, more]) => h('button', { class: 'btn pick', onclick: (e) => go2(o, e.currentTarget) }, h('span', {}, h('b', {}, text), more && h('small', {}, more)))));
      page(title, h('p', {}, lead), box, say, file());
    };
    if (!D.gravity) return ask('Find the center of gravity', 'The center of gravity is the source of the enemy\'s power. If they lose it, everything else falls apart. Which is it?', shuffle([[1, s.gravity.right], ...s.gravity.wrong.map((t) => [0, t])], D.seed + 5), 1, s.gravity.why, () => { D.gravity = true; });
    if (!D.read) return ask('Predict the enemy', 'The enemy can react in two ways. Which one does the intel point to?', enemy.map((r, i) => [i, r.name, r.text]), likely, enemy[likely].sign, () => { D.read = true; D.step = 2; });
    go(2);
  }

  // 3. Course of action development
  function build() {
    let shown = 0; const boxes = h('div', { class: 'coas' }), note = h('p', { class: 'muted', role: 'status' }), next = primary('Test both plans', () => { D.war = []; D.scores = null; go(3); });
    const paint = (focus) => {
      boxes.replaceChildren(...D.plans.map((order, p) => { const { effects } = outcome(s, order);
        return h('section', { class: 'coa' + (p === shown ? ' shown' : ''), onfocusin: () => see(p), onpointerdown: () => see(p) }, h('h3', {}, `Plan ${'AB'[p]}`), P.phases.slice(0, 3).map((ph, i) => h('div', { class: 'phase' }, h('p', {}, h('b', {}, `Phase ${i + 1}: ${ph.name}`), h('span', { class: 'num' }, `Effect ${effects[i]}`)),
          h('div', { class: 'seg', role: 'group', 'aria-label': `Plan ${'AB'[p]}, phase ${i + 1} lead` }, DOMAINS.map((d) => h('button', { 'data-at': `${p}${i}${d}`, 'aria-pressed': String(order[i] === d), onclick: () => { D.plans[p] = lead(order, i, d); D.war = []; D.scores = null; shown = p; save(); sound.play('tap'); paint(`${p}${i}${d}`); } }, NAME[d]))),
          h('small', {}, ph.games[order[i]] + '.'))), h('p', { class: 'carry' }, P.carry[order[0]])); }));
      const same = D.plans[0].join() === D.plans[1].join(); next.disabled = same; note.textContent = same ? 'The two plans are the same. Change one, so you have a real choice.' : 'Effect shows how much a phase helps the mission. Wargaming shows the risk.'; map.set(D.plans[shown]); if (focus) boxes.querySelector(`[data-at="${focus}"]`)?.focus();
    };
    const see = (p) => { if (p === shown) return; shown = p; [...boxes.children].forEach((b, i) => b.classList.toggle('shown', i === p)); map.set(D.plans[p]); };
    page('Build two plans', h('p', {}, 'Choose which domain leads each phase. Each domain leads once, so choosing one swaps it with another. The map shows the plan you touched last.'), boxes, note, next); paint();
  }

  // 4. Wargaming: each plan meets both enemy responses.
  const RUNS = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([p, r]) => [p, r ? 1 - D.response : D.response]);
  const slipsOf = (p) => [0, 1].map((r) => { const i = RUNS.findIndex(([a, b]) => a === p && b === r); return (D.war[i] || []).map((q) => SLIP[q]); });
  async function wargame() {
    map.set(null); const at = D.war.length; if (at >= RUNS.length) return go(4);
    const [p, r] = RUNS[at], foe = enemy[r], order = D.plans[p], slow = h('input', { type: 'checkbox', checked: store.get('relaxed') === '1', onchange: (e) => store.set('relaxed', e.target.checked ? '1' : '0') });
    if (at === 0) await loadTeams(); if (!alive || D.step !== 3) return;
    page(`Plan ${'AB'[p]} against "${foe.name}"`, h('p', { class: 'muted' }, `Wargame ${at + 1} of ${RUNS.length}. This response is ${label(r)}.`), h('p', {}, foe.text),
      h('h3', {}, 'What the enemy will try'), h('ol', { class: 'moves' }, foe.moves.map((m, i) => h('li', {}, h('b', {}, m.text), h('span', { class: 'muted' }, `. ${P.threats[m.threat].name}, while ${NAME[order[i]]} leads.`)))),
      h('h3', {}, 'Your teams'), h('ul', { class: 'plain' }, teams.map((t) => h('li', {}, h('b', {}, t[0].toUpperCase() + t.slice(1) + '. '), P.teams[t]))),
      h('p', {}, 'Send the right team while the marker is inside the yellow window. Each enemy move gets one answer.'), h('label', { class: 'check' }, slow, h('span', {}, 'Relaxed pace', h('br'), h('small', { class: 'muted' }, 'The enemy moves at about half speed, for the same rewards.'))),
      primary('Start wargame', () => fight(p, r, slow.checked)));
  }
  function fight(p, r, slow) {
    const foe = enemy[r], w = new Wargame(foe.moves, foe.moves.map((m) => P.threats[m.threat].team), { order: D.plans[p], slow }), WORD = { stopped: 'Stopped', late: 'Bad timing', missed: 'Not stopped' };
    const buttons = teams.map((t, i) => h('button', { class: 'btn team', onclick: () => send(t) }, h('kbd', {}, i + 1), h('span', {}, t[0].toUpperCase() + t.slice(1)))), say = h('p', { class: 'verdict', role: 'status' }), log = h('ol', { class: 'moves' }); let told = 0, moved = -1;
    const send = (t) => { if (w.t <= 0 && !w.sent && !w.over) { say.className = 'verdict'; say.textContent = 'Wait for the marker to appear.'; return; } w.send(t); tell(); };
    const tell = () => {
      if (w.at !== moved && !w.sent) { moved = w.at; say.className = 'verdict'; say.textContent = `Incoming: ${foe.moves[w.at].text}`; }
      if (w.results.length > told) { const q = w.results[told], c = w.sent, need = P.threats[foe.moves[told].threat].team; say.className = 'verdict ' + (q === 'stopped' ? 'good' : 'bad');
        say.textContent = q === 'stopped' ? 'Stopped. Right team, right moment.' : c.none ? `Too late. That needed ${need}.` : q === 'late' ? `Right team, but too ${c.early ? 'early' : 'late'}.` : `Wrong team. That needed ${need}.`;
        log.append(h('li', { class: q }, h('b', {}, foe.moves[told].text), h('span', {}, `. ${WORD[q]}. Risk ${SLIP[q] ? '+' + SLIP[q] : 'unchanged'}.`))); sound.play(q === 'stopped' ? 'hit' : 'miss'); told++; }
      if (w.over && map.game) { map.game = null; map.onStep = null; keys = null; D.war.push(w.results); save(); map.redraw(); buttons.forEach((b) => { b.disabled = true; }); const n = w.results.filter((q) => q === 'stopped').length; say.className = 'verdict'; say.textContent = `You stopped ${n} of 3 moves.`; const on = primary(D.war.length < RUNS.length ? 'Next wargame' : 'Compare the plans', draw); sheet.append(on); on.focus(); }
    };
    page(`Plan ${'AB'[p]} against "${foe.name}"`, h('p', {}, 'Click a team, or press its number.'), h('div', { class: 'teams' }, buttons), say, log); map.game = w; map.onStep = tell;
    keys = (e) => { const i = Number(e.key) - 1; if (buttons[i]) { e.preventDefault(); send(teams[i]); } };
    if (innerWidth <= 900) map.el.scrollIntoView({ block: 'start' });
  }
  // The cadet's own force list decides which teams are on the table.
  async function loadTeams() {
    if (!code(0)) return;
    const said = await python.play(code(0), { game: 'probe', round: { inputs: [[s.arriving, s.delayed]] } }).then((r) => r[0], () => ''), got = Object.keys(P.teams).filter((t) => said.toLowerCase().includes(t));
    if (got.length === 3 && teams.every((t) => got.includes(t))) teams = got.sort((a, b) => said.indexOf(a) - said.indexOf(b));
  }

  // 5. Comparison, with the cadet's score function
  async function compare() {
    map.set(null); const both = D.plans.map((o, p) => outcome(s, o, slipsOf(p)));
    if (!D.scores) {
      page('Compare the plans', h('p', { role: 'status' }, 'Running your score function…'));
      const got = code(1) ? await python.play(code(1), { game: 'probe', round: { fn: 'score', args: both.map((q) => [q.effects, q.risks]) } }).catch(() => []) : [];
      D.scores = both.map((q, i) => got?.[i] ?? q.effects.reduce((a, b) => a + b, 0) - Math.max(...q.risks)); save(); if (!alive || D.step !== 4) return;
    }
    const [a, b] = D.scores;
    page('Compare the plans', h('p', {}, 'Your own function scored both plans. The higher score is better.'), h('div', { class: 'coas' }, both.map((q, p) => h('section', { class: 'coa' }, h('h3', {}, `Plan ${'AB'[p]}`), h('p', {}, D.plans[p].map((d, i) => [i > 0 && ', then ', chip(d)])),
      h('dl', { class: 'facts' }, h('div', {}, h('dt', {}, 'Effects'), h('dd', {}, listOf(q.effects))), h('div', {}, h('dt', {}, 'Risks'), h('dd', {}, listOf(q.risks))), h('div', { class: 'score' }, h('dt', {}, 'Score'), h('dd', {}, D.scores[p]))), h('pre', {}, `score(${listOf(q.effects)}, ${listOf(q.risks)})`)))),
      h('p', { class: 'muted' }, 'Each risk is the worst result from the two wargames, from 0 to 5.'), h('p', {}, a === b ? 'It is a tie. Think about which risk you would rather take.' : `Plan ${a > b ? 'A' : 'B'} scores higher. You still make the decision.`), primary('Decide', () => go(5)));
  }

  // 6. Approval
  function approve() {
    const say = h('p', { class: 'verdict', role: 'status' }), show2 = (p) => { D.pick = p; save(); approve(); };
    const choose = h('div', { class: 'seg', role: 'group', 'aria-label': 'Plan to approve' }, [0, 1].map((p) => h('button', { 'aria-pressed': String(D.pick === p), onclick: () => { show2(p); sheet.querySelector('.seg [aria-pressed=true]')?.focus(); } }, `Plan ${'AB'[p]}, score ${D.scores[p]}`)));
    map.set(D.pick === null ? null : D.plans[D.pick]); if (D.pick === null) return page('Choose your plan', h('p', {}, 'Pick the plan you will stand behind.'), choose);
    const order = D.plans[D.pick], { risks } = outcome(s, order, slipsOf(D.pick)), top = Math.max(...risks), stopped = D.war.flat().filter((q) => q === 'stopped').length, stars = starsFor({ misses: D.misses, stopped });
    const picks = h('div', { class: 'picks' }, risks.map((v, i) => h('button', { class: 'btn pick', onclick: (e) => { const ok = v === top; sound.play(ok ? 'hit' : 'miss'); say.className = 'verdict ' + (ok ? 'good' : 'bad'); say.textContent = ok ? `Right. You accept a risk of ${top} there, and you will watch it closely.` : 'Another phase has a higher risk. Compare the numbers in the list.'; if (!ok) { e.currentTarget.disabled = true; return; } picks.querySelectorAll('button').forEach((b) => { b.disabled = true; }); const on = primary('Accept the risk and send orders', () => send(on)); sheet.append(on); on.focus(); } }, h('span', {}, `Phase ${i + 1}: ${P.phases[i].name}`))));
    const send = (b) => { b.disabled = true; act(async () => { try { const res = await api('plan', { scenario: s.id, order, response: D.response, risks, stars }); orders(res, { order, risks, stars, stopped, misses: D.misses }); } finally { b.disabled = false; } }); };
    page('Choose your plan', h('p', {}, 'Pick the plan you will stand behind.'), choose, h('p', { class: 'code-line' }, h('code', {}, `risks = ${listOf(risks)}`)), h('p', {}, 'A commander accepts risk with open eyes. Which phase carries the most risk?'), picks, say);
  }

  // 7. The tasking order
  function orders(res, { order, stars, stopped, misses }) {
    store.set(key, ''); D.step = 6; map.set([...order]); sound.play('win');
    page('Tasking order', h('p', { class: 'stars', style: 'font-size:32px;line-height:1', 'aria-label': `${stars} of 3 stars` }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
      res.gained.xp || res.gained.credits ? h('p', { class: 'gains' }, h('span', {}, `+${res.gained.xp} XP`), h('span', {}, `+${res.gained.credits} credits`)) : h('p', { class: 'muted' }, 'You already earned the rewards for this one.'),
      h('div', { class: 'orders' }, h('p', {}, h('b', {}, s.op)), h('p', {}, `Commander: ${S.callsign}, Section ${S.section}`), h('ol', {}, [...order, s.phase4].map((d, i) => h('li', {}, h('b', {}, P.phases[i].name), h('span', {}, chip(d), ` leads. ${P.phases[i].games[d]}.`))))),
      h('ul', { class: 'plain' }, h('li', {}, `Analysis: ${misses} ${misses === 1 ? 'mistake' : 'mistakes'}. Two or fewer earns a star.`), h('li', {}, `Wargame: stopped ${stopped} of 12 moves. Nine or more earns a star.`)),
      h('p', { class: 'muted' }, 'This plan is saved and is now your active scenario. You play the phases in this order, starting with phase 1 after Lesson 18.'),
      h('div', { class: 'row-btns' }, h('a', { class: 'btn primary', href: '#/campaign' }, 'Back to campaign'), h('button', { class: 'btn', onclick: () => { apply(res); planningTable({ ...kit, S: res.state }, s); } }, 'Plan it again')));
    apply(res);
  }
  const draw = () => [begin, analyze, build, wargame, compare, approve][D.step]();
  save(); draw();
}
