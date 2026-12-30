// The campaign phases: the start screen, the game and the report that follows it.
import { h, sound } from './ui.js';
import { python } from './python.js';
import { airlifter, satellite } from './sprites.js';
import { keySettings } from './controls.js';
import { intelFile } from './phase1.js';
import { KEYS, MOUSE, phaseGame } from './phase1-view.js';

const NAME = { air: 'Air', space: 'Space', cyber: 'Cyber' }, starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const MODES = [['relaxed', 'Relaxed', 'Three lives. The game runs at about two thirds speed, for the same rewards.'], ['standard', 'Standard', 'Three lives.'], ['hard', 'Hard', 'One life. The first hit ends the phase.']];
const WHY = {
  air: { short: 'You landed, but too few sites got their supplies.', lives: 'You lost the last aircraft.' },
  space: { short: 'Too few sites are covered.', lives: 'You lost the last launch vehicle.' },
  cyber: { time: 'The enemy traced the connection before you got out.', lives: 'The enemy found the probe too many times.' },
};
const TIPS = {
  air: 'Stay just above the hills between sites. When a red circle appears, climb or descend out of it.',
  space: 'Start with a spot where one satellite covers two sites. Guarded sites need two satellites, so aim between a guarded site and a clear one.',
  cyber: 'Watch each patrol walk its route once before you move. Progress on a node is kept, so you can map it in two short visits.',
};

/** Ask the cadet's own program about every line of this run's intel file. */
async function readIntel(code, sites, response) {
  const lines = intelFile(sites, response), real = sites.names.map((name, i) => ({ name, status: sites.guarded[response].includes(i) ? 'guarded' : 'clear' }));
  const said = code ? await python.play(code, { game: 'probe', round: { inputs: lines.map((_, i) => [i]), files: { 'intel.txt': lines.map((l) => l + '\n').join('') } } }) : [];
  // The real status is used only if the saved program is missing or prints something unexpected.
  return { lines, tags: real.map((r, i) => { const t = said[i]?.toLowerCase() || '', got = ['guarded', 'clear'].filter((q) => t.includes(q)); return { name: r.name, status: got.length === 1 ? got[0] : r.status, said: said[i]?.replace(/\s+/g, ' ') || `${r.name} ${r.status}` }; }) };
}

export function phaseLevel(kit, p, domain) {
  const { S, X, api, show, topbar, theme, stage, store, look, apply, finish } = kit, g = p.games[domain], plan = S.plan, scene = X.planning.scenarios.find((s) => s.id === plan.scenario), at = X.planning.scenarios.indexOf(scene), sites = p.sites[scene.id], phase = X.planning.phases[p.n - 1];
  const world = domain === 'space' ? 'space' : 'air'; theme(domain); stage.place(null); stage.show(world, false, 0);
  const mode = () => { const m = store.get('level-mode'); return MODES.some(([id]) => id === m) ? m : store.get('relaxed') === '1' ? 'relaxed' : 'standard'; };
  const pace = () => {
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Difficulty' }), note = h('p', { class: 'muted', role: 'status' });
    const draw = () => { seg.replaceChildren(...MODES.map(([id, name]) => h('button', { 'aria-pressed': String(id === mode()), onclick: () => { store.set('level-mode', id); draw(); seg.querySelector('[aria-pressed=true]').focus(); } }, name))); note.textContent = MODES.find(([id]) => id === mode())[2]; };
    draw(); return h('div', { class: 'group' }, h('h2', {}, 'Difficulty'), seg, note);
  };
  const page = (...kids) => { const c = keySettings(KEYS[domain], MOUSE[domain] + ' You can also use only the keyboard.'); show(topbar('campaign'), h('div', { class: 'game' }, h('main', { class: 'intro' }, ...kids, c.el))); finish(c.stop); };
  const wait = (text) => { let here = true; show(topbar('campaign'), h('div', { class: 'game' }, h('p', { class: 'boot', role: 'status' }, text))); finish(() => { here = false; }); return () => here; };
  const failed = (title, text, again) => page(h('h1', {}, title), h('p', {}, text), h('button', { class: 'btn primary', onclick: again }, 'Try again'));

  async function brief() {
    const here = wait('Reading the intel file…'); let intel; try { intel = await readIntel(S.progress[p.challenge.id]?.code, sites, plan.response); } catch (e) { return here() && failed('The intel didn\'t load', e.message, brief); } if (!here()) return;
    page(h('p', { class: 'muted' }, `${scene.op}, phase ${p.n}: ${phase.name}`), h('h1', {}, `${g.title}: ${NAME[domain]} leads`), h('p', {}, g.blurb), h('ul', { class: 'goals' }, g.goals.map((x) => h('li', {}, x))),
      h('div', { class: 'group' }, h('h2', {}, 'Your code at work'), h('p', {}, p.does), h('div', { class: 'wide' }, h('table', { class: 'table intel' }, h('tr', {}, ['Report', 'Line in intel.txt', 'What your program printed'].map((t) => h('th', { scope: 'col' }, t))), intel.lines.map((l, i) => h('tr', {}, h('td', {}, i), h('td', {}, h('code', {}, l)), h('td', { class: 'is-' + intel.tags[i].status }, h('code', {}, intel.tags[i].said)))))), h('p', {}, h('b', {}, 'Guarded: '), g.guard)),
      h('p', { class: 'muted' }, `Your plan accepted a risk of ${plan.risks[p.n - 1]} out of 5 for this phase. A higher risk means a more active enemy.`),
      h('p', { class: 'muted' }, `Earn one star for finishing, a second for missing no more than one site and losing no more than one life, and a third for a perfect run.`), pace(),
      h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => begin(intel) }, 'Start'), h('a', { class: 'btn', href: '#/campaign' }, 'Back')));
  }
  async function begin(intel) {
    const here = wait('Getting your gear ready…'), art = domain === 'air' ? await airlifter(stage) : domain === 'space' ? await satellite(stage) : null; if (!here()) return;
    const hard = mode() === 'hard', box = phaseGame({ domain, tags: intel.tags, art, look: look(), relaxed: mode() === 'relaxed', setup: { at, response: plan.response, risk: plan.risks[p.n - 1], guarded: sites.guarded[plan.response], hard }, done: (r) => over({ ...r, hard }, intel) });
    show(h('div', { class: 'game play' }, h('header', {}, h('h1', {}, `Phase ${p.n}: ${g.title}${hard ? ', hard mode' : ''}`), h('button', { class: 'btn small', onclick: () => box.pause(true) }, 'Pause'), h('a', { class: 'btn small', href: '#/campaign' }, 'Leave game')), box.el));
    stage.asleep = true; finish(() => { stage.asleep = false; box.stop(); }); window.falcon.level = box;
  }
  async function over(r, intel) {
    let res; try { res = await api('game', { item: g.id, stars: r.stars, hard: r.hard }); } catch (e) { return failed('Result not saved', e.message, () => over(r, intel)); }
    apply(res);
    const next = X.planning.phases[p.n], lead = [...plan.order, scene.phase4][p.n], best = res.state.plan.results[p.n - 1], won = r.stars > 0; if (won) { stage.celebrate(); sound.play('win'); }
    page(h('p', { class: 'muted' }, `${scene.op}, phase ${p.n} report`), h('h1', {}, won ? `${phase.name}: done` : `${phase.name}: not done yet`), won && h('p', { class: 'stars', style: 'font-size:34px;line-height:1', 'aria-label': `${r.stars} of 3 stars` }, starText(r.stars)),
      won && (res.gained.xp || res.gained.credits ? h('p', { class: 'gains' }, h('span', {}, `+${res.gained.xp} XP`), h('span', {}, `+${res.gained.credits} credits`)) : h('p', { class: 'muted' }, 'You already earned the rewards for this one.')),
      h('div', { class: 'group' }, h('h2', {}, 'What changed'), h('ul', { class: 'goals' }, h('li', {}, won ? g.won : r.hard && r.why === 'lives' ? 'You were hit. In hard mode, one hit ends the phase.' : WHY[domain][r.why]), h('li', {}, `${domain === 'cyber' ? 'Nodes' : 'Sites'}: ${r.done} of ${r.goal}. You needed ${r.need}.`), h('li', {}, `Lives lost: ${r.lost}.`), !won && best > 0 && h('li', {}, `Your best result still counts: ${best} of 3 stars.`), r.waste > 0 && h('li', {}, `Crates dropped on guarded sites: ${r.waste}.`))),
      h('div', { class: 'group' }, h('h2', {}, `Next: phase ${next.n}, ${next.name}`), h('p', {}, h('b', { class: 'lead ' + lead }, NAME[lead]), ` leads. ${next.games[lead]}.`), h('p', {}, best > 0 ? `From your plan: ${X.planning.carry[domain]}` : 'The campaign goes on, but the next phase starts at a disadvantage. Play this phase again to fix that.'), h('p', { class: 'muted' }, `Phase ${next.n} is still being built.`)),
      !won && h('p', {}, h('b', {}, 'Tip: '), TIPS[domain]), pace(),
      h('div', { class: 'row-btns' }, h('button', { class: won ? 'btn' : 'btn primary', onclick: () => begin(intel) }, won ? 'Play again' : 'Try again'), h('a', { class: won ? 'btn primary' : 'btn', href: '#/campaign' }, 'Back to campaign')));
  }
  brief();
}
