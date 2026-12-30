// The campaign phases: the start screen, the game and the report that follows it.
import { h, sound } from './ui.js';
import { python } from './python.js';
import { airlifter, bomber, fighter, satellite } from './sprites.js';
import { keySettings } from './controls.js';
import { intelFile } from './phase1.js';
import { threatFile } from './phase2.js';
import { messageFile } from './phase3.js';
import { phaseGame } from './phase-shell.js';
import { pack as one } from './phase1-view.js';
import { pack as two } from './phase2-view.js';
import { pack as three } from './phase3-view.js';

const PACKS = { 1: one, 2: two, 3: three };
// What each phase calls its eight places, and which cadet aircraft flies when Air leads.
const EACH = { 1: 'site', 2: 'threat', 3: 'target' }, FLIES = { 1: airlifter, 2: fighter, 3: bomber };
const NAME = { air: 'Air', space: 'Space', cyber: 'Cyber' }, starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const MODES = [['relaxed', 'Relaxed', 'Three lives. The game runs at about two thirds speed, for the same rewards.'], ['standard', 'Standard', 'Three lives.'], ['hard', 'Hard', 'One life. The first hit ends the phase.']];
/** Ask the cadet's own program about every line of this run's intel file. */
async function readIntel(code, p, domain, sites, response) {
  if (p.n > 1) {
    const names = p.names[domain], marked = sites.guarded[response];
    return p.n === 2 ? readMarked(code, names, marked, { file: 'threats.txt', lines: threatFile(names, marked, p.limit, response), input: p.limit, asked: `a limit of ${p.limit}`, label: 'Strong', other: 'light' })
      : readMarked(code, names, marked, { file: 'messages.txt', lines: messageFile(names, marked, p.words, response), input: p.words[response], asked: `the code word ${p.words[response]}`, label: 'Alert', other: 'ready' });
  }
  const lines = intelFile(sites, response), real = sites.names.map((name, i) => ({ name, status: sites.guarded[response].includes(i) ? 'guarded' : 'clear' }));
  const said = code ? await python.play(code, { game: 'probe', round: { inputs: lines.map((_, i) => [i]), files: { 'intel.txt': lines.map((l) => l + '\n').join('') } } }) : [];
  // The real status is used only if the saved program is missing or prints something unexpected.
  return { lines, tags: real.map((r, i) => { const t = said[i]?.toLowerCase() || '', got = ['guarded', 'clear'].filter((q) => t.includes(q)); return { name: r.name, status: got.length === 1 ? got[0] : r.status, said: said[i]?.replace(/\s+/g, ' ') || `${r.name} ${r.status}` }; }) };
}

/** Phases 2 and 3: one run of the program names every marked line, then counts them. */
async function readMarked(code, names, marked, { file, lines, input, asked, label, other }) {
  const files = { [file]: lines.map((l) => l + '\n').join('') };
  const said = code ? (await python.play(code, { game: 'probe', round: { inputs: [[input]], files } }))[0] || '' : '', got = said.split('\n').map((x) => x.trim()), named = names.filter((n) => got.includes(n));
  const right = named.length === marked.length && marked.every((i) => named.includes(names[i]));                     // otherwise, use the real answer
  return { lines, file, asked, said: right ? said : [...marked.map((i) => names[i]), `${label}: ${marked.length}`].join('\n'), tags: names.map((name, i) => ({ name, status: marked.includes(i) ? label.toLowerCase() : other })) };
}

export function phaseLevel(kit, p, domain) {
  const { S, X, api, show, topbar, theme, stage, store, look, apply, finish, passed, phaseOpen, sample } = kit, g = p.games[domain], plan = S.plan, scene = X.planning.scenarios.find((s) => s.id === plan.scenario), at = X.planning.scenarios.indexOf(scene), sites = p.sites[scene.id], phase = X.planning.phases[p.n - 1], pack = PACKS[p.n];
  // What the earlier phases left behind: a failed one makes the enemy bolder. A good start by Space gives longer warnings, and one by Air gives a head start in phase 3.
  const failedLast = p.n > 1 && !plan.results[p.n - 2], wide = p.n > 1 && plan.order[0] === 'space' && plan.results[0] > 0, gift = p.n === 3 && plan.order[0] === 'air' && plan.results[0] > 0, risk = Math.min(5, plan.risks[p.n - 1] + (failedLast ? 1 : 0));
  const world = domain === 'space' ? 'space' : 'air'; theme(domain); stage.place(null); stage.show(world, false, 0);
  const mode = () => { const m = store.get('level-mode'); return MODES.some(([id]) => id === m) ? m : store.get('relaxed') === '1' ? 'relaxed' : 'standard'; };
  const pace = () => {
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Difficulty' }), note = h('p', { class: 'muted', role: 'status' });
    const draw = () => { seg.replaceChildren(...MODES.map(([id, name]) => h('button', { 'aria-pressed': String(id === mode()), onclick: () => { store.set('level-mode', id); draw(); seg.querySelector('[aria-pressed=true]').focus(); } }, name))); note.textContent = MODES.find(([id]) => id === mode())[2]; };
    draw(); return h('div', { class: 'group' }, h('h2', {}, 'Difficulty'), seg, note);
  };
  const page = (...kids) => { const c = keySettings(pack.keys[domain], pack.mouse[domain] + ' You can also use only the keyboard.'); show(topbar('campaign'), h('div', { class: 'game' }, h('main', { class: 'intro' }, ...kids, c.el))); finish(c.stop); };
  const wait = (text) => { let here = true; show(topbar('campaign'), h('div', { class: 'game' }, h('p', { class: 'boot', role: 'status' }, text))); finish(() => { here = false; }); return () => here; };
  const failed = (title, text, again) => page(h('h1', {}, title), h('p', {}, text), h('button', { class: 'btn primary', onclick: again }, 'Try again'));

  // What the earlier phases left behind, in the order the cadet needs to read it.
  const legacy = () => {
    if (failedLast) return [`Phase ${p.n - 1} isn't done, so the enemy is bolder. This phase plays at 1 more risk. To fix that, go back and finish it first.`, gift && 'Air led phase 1 and cleared out jammers, so one target is already done.', wide && 'Space led phase 1 well, so every warning lasts longer.'].filter(Boolean);
    if (wide) return ['Space led phase 1 well, so you see threats sooner. Every warning lasts longer.']; if (gift) return ['Air led phase 1 and cleared out jammers. Your team used the opening, so one target is already done.'];
    if (p.n === 2 && plan.results[0] > 0) return [plan.order[0] === 'cyber' ? 'Cyber led phase 1 and weakened the enemy radars. Your plan already counts 1 less risk here.' : 'Air led phase 1 and cleared out jammers. That helps you in phase 3.'];
    return [`Phase ${p.n - 1} is done, so you start without a penalty.`];
  };

  async function brief() {
    const here = wait('Running your program…'); let intel; try { intel = await readIntel(S.progress[p.challenge.id]?.code, p, domain, sites, plan.response); } catch (e) { return here() && failed('The intel didn\'t load', e.message, brief); } if (!here()) return;
    page(h('p', { class: 'muted' }, `${scene.op}, phase ${p.n}: ${phase.name}`), h('h1', {}, `${g.title}: ${NAME[domain]} leads`), h('p', {}, g.blurb), h('ul', { class: 'goals' }, g.goals.map((x) => h('li', {}, x))),
      h('div', { class: 'group' }, h('h2', {}, 'Your code at work'), h('p', {}, p.does), p.n === 1 ? answers(intel) : sorted(intel), h('p', {}, h('b', {}, { 1: 'Guarded: ', 2: 'Strong: ', 3: 'On alert: ' }[p.n]), g.guard)),
      p.n > 1 && h('div', { class: 'group' }, h('h2', {}, p.n === 2 ? 'From phase 1' : 'From phases 1 and 2'), legacy().map((x) => h('p', {}, x))),
      h('p', { class: 'muted' }, sample ? `Instructor mode: this game isn't next in a plan, so it uses a sample one with a risk of ${risk} out of 5. A higher risk means a more active enemy.` : `Your plan accepted a risk of ${plan.risks[p.n - 1]} out of 5 for this phase${risk > plan.risks[p.n - 1] ? `, and it plays at ${risk}` : ''}. A higher risk means a more active enemy.`),
      h('p', { class: 'muted' }, `Earn one star for finishing, a second for missing no more than one ${EACH[p.n]} and losing no more than one life, and a third for a perfect run.`), pace(),
      h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => begin(intel) }, 'Start'), h('a', { class: 'btn', href: '#/campaign' }, 'Back')));
  }
  const answers = (intel) => h('div', { class: 'wide' }, h('table', { class: 'table intel' }, h('tr', {}, ['Report', 'Line in intel.txt', 'What your program printed'].map((t) => h('th', { scope: 'col' }, t))), intel.lines.map((l, i) => h('tr', {}, h('td', {}, i), h('td', {}, h('code', {}, l)), h('td', { class: 'is-' + intel.tags[i].status }, h('code', {}, intel.tags[i].said))))));
  const sorted = (intel) => h('div', { class: 'files' }, [[intel.file, intel.lines.join('\n')], [`What your program printed for ${intel.asked}`, intel.said]].map(([name, text]) => h('div', {}, h('h3', {}, name), h('pre', {}, text))));
  async function begin(intel) {
    const here = wait('Getting your gear ready…'), art = domain === 'air' ? await FLIES[p.n](stage) : domain === 'space' ? await satellite(stage) : null; if (!here()) return;
    const hard = mode() === 'hard', box = phaseGame({ pack, domain, tags: intel.tags, art, look: look(), relaxed: mode() === 'relaxed', setup: { at, response: plan.response, risk, wide, gift, guarded: sites.guarded[plan.response], hard }, done: (r) => over({ ...r, hard }, intel) });
    show(h('div', { class: 'game play' }, h('header', {}, h('h1', {}, `Phase ${p.n}: ${g.title}${hard ? ', hard mode' : ''}`), h('button', { class: 'btn small', onclick: () => box.pause(true) }, 'Pause'), h('a', { class: 'btn small', href: '#/campaign' }, 'Leave game')), box.el));
    stage.asleep = true; finish(() => { stage.asleep = false; box.stop(); }); window.falcon.level = box;
  }
  async function over(r, intel) {
    let res; try { res = await api('game', { item: g.id, stars: r.stars, hard: r.hard }); } catch (e) { return failed('Result not saved', e.message, () => over(r, intel)); }
    apply(res);
    const next = X.planning.phases[p.n], lead = [...plan.order, scene.phase4][p.n], built = X.phases[p.n], can = built && phaseOpen(built), coded = can && passed(built.challenge.id), best = sample ? r.stars : res.state.plan.results[p.n - 1], won = r.stars > 0; if (won) { stage.celebrate(); sound.play('win'); }
    page(h('p', { class: 'muted' }, `${scene.op}, phase ${p.n} report`), h('h1', {}, won ? `${phase.name}: done` : `${phase.name}: not done yet`), won && h('p', { class: 'stars', style: 'font-size:34px;line-height:1', 'aria-label': `${r.stars} of 3 stars` }, starText(r.stars)),
      won && (res.gained.xp || res.gained.credits ? h('p', { class: 'gains' }, h('span', {}, `+${res.gained.xp} XP`), h('span', {}, `+${res.gained.credits} credits`)) : h('p', { class: 'muted' }, 'You already earned the rewards for this one.')),
      h('div', { class: 'group' }, h('h2', {}, 'What changed'), h('ul', { class: 'goals' }, h('li', {}, won ? g.won : r.hard && r.why === 'lives' ? 'You were hit. In hard mode, one hit ends the phase.' : pack.why[domain][r.why]), h('li', {}, `${pack.unit[domain]}: ${r.done} of ${r.goal}. You needed ${r.need}.`), h('li', {}, `Lives lost: ${r.lost}.`), !won && best > 0 && h('li', {}, `Your best result still counts: ${best} of 3 stars.`), r.waste > 0 && h('li', {}, `${pack.waste[domain] ?? pack.waste}: ${r.waste}.`))),
      h('div', { class: 'group' }, h('h2', {}, `Next: phase ${next.n}, ${next.name}`), h('p', {}, h('b', { class: 'lead ' + lead }, NAME[lead]), ` leads. ${next.games[lead]}.`), h('p', {}, best > 0 ? (p.n === 1 || (p.n === 2 && plan.order[0] !== 'cyber' && plan.results[0] > 0) ? `From your plan: ${X.planning.carry[plan.order[0]]}` : 'You start the next phase without a penalty.') : 'The campaign goes on, but the next phase starts at a disadvantage. Play this phase again to fix that.'), h('p', { class: 'muted' }, !built ? `Phase ${next.n} is still being built.` : !can ? `Opens when you finish Lesson ${built.lesson} in any mission.` : coded ? 'It is ready to play.' : `First, write its program: ${built.challenge.title}.`)),
      !won && h('p', {}, h('b', {}, 'Tip: '), pack.tips[domain]), pace(),
      h('div', { class: 'row-btns' }, h('button', { class: won ? 'btn' : 'btn primary', onclick: () => begin(intel) }, won ? 'Play again' : 'Try again'), won && can && h('a', { class: 'btn primary', href: coded ? '#/game/' + built.games[lead].id : '#/code/' + built.challenge.id }, coded ? `Play phase ${next.n}` : `Write the code for phase ${next.n}`), h('a', { class: won && !can ? 'btn primary' : 'btn', href: '#/campaign' }, 'Back to campaign')));
  }
  brief();
}
