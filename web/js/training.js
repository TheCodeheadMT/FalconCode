// Pre-deployment training: the page that lists the levels, and the start screen for each one.
import { h } from './ui.js';
import { python } from './python.js';
import { sprites } from './sprites.js';
import { platformer } from './platformer-view.js';
import { CHARGES, secondsFor } from './platformer.js';
import { keySettings } from './controls.js';

const starsOf = (n) => h('span', { class: 'stars', 'aria-label': `${n} of 3 stars` }, '★'.repeat(n) + '☆'.repeat(3 - n));

export function trainingPage({ S, X, show, topbar, theme, stage, passed, drillOpen, dockShift }) {
  theme('air'); stage.place(null); stage.show('avatar', false, dockShift());
  const steps = X.training.flatMap((t) => [{ t, s: t.challenge, link: '#/code/', open: drillOpen(t) }, { t, s: t.game, link: '#/game/', open: drillOpen(t) && passed(t.challenge.id) }]);
  const next = steps.find((q) => q.open && !passed(q.s.id)), all = X.training.every((t) => passed(t.game.id) && !S.progress[t.game.id].skipped);
  show(topbar('training'), h('main', { class: 'dock' },
    h('div', { class: 'group' }, h('h1', {}, 'Pre-deployment training'), h('p', {}, 'Three side-scrolling levels that end with a boss. You play as your own avatar, and your own programs run inside the game.'), h('p', { class: 'muted' }, 'Optional. You can finish every lesson without it.')),
    X.training.map((t) => { const open = drillOpen(t), wait = X.training[t.n - 2];
      return h('section', { class: 'group' }, h('h2', {}, `Level ${t.n}: ${t.title}`), h('p', { class: 'muted' }, open ? t.does : wait && !passed(wait.game.id) ? `Opens after level ${wait.n} and Lesson ${t.lesson}.` : `Opens when you finish Lesson ${t.lesson} in any mission.`),
        h('ol', { class: 'steps' }, steps.filter((q) => q.t === t).map((q, i) => { const skip = S.progress[q.s.id]?.skipped, ok = passed(q.s.id) && !skip, inner = [h('span', { class: 'n' }, i + 1), h('span', {}, q.s.kind ? 'Play the level' : `Write the code: ${q.s.title}`), q.s.kind && ok ? h('span', {}, S.hard.includes(q.s.id) && h('small', {}, 'Hard mode done '), starsOf(S.progress[q.s.id].stars)) : h('small', {}, skip ? 'Open' : ok ? 'Done' : q.open ? 'Next' : 'Locked')];
          return h('li', { class: ok ? 'done' : q.open ? 'now' : '' }, q.open ? h('a', { href: q.link + q.s.id }, inner) : h('span', { class: 'row' }, inner)); }))); }),
    all && h('p', {}, 'Training complete. Your field suit is on the Avatar screen.'),
    next && h('a', { class: 'btn primary', href: next.link + next.s.id }, next.s.kind ? `Play level ${next.t.n}` : `Write the code for level ${next.t.n}`)));
}

// Ask the cadet's own finished programs for their answers before the level starts.
async function programs({ X, S }, n) {
  const code = (i) => S.progress[X.training[i].challenge.id]?.code, ask = (i, round) => (code(i) ? python.play(code(i), { game: 'probe', round }) : Promise.resolve(null));
  const who = [['red', 'yes'], ['blue', 'yes'], ['none', 'no']], at = [20, 45, 46, 80], places = [1, 10, 20, 30, 40, 45, 60], speeds = [10, 12, 13, 14, 16, 18];
  const [words, leads, times] = await Promise.all([ask(0, { inputs: who.flatMap(([a, b]) => at.map((m) => [a, b, m])) }), n > 1 ? ask(1, { fn: 'lead', args: speeds.flatMap((v) => places.map((m) => [m, v])) }) : null, n > 2 ? ask(2, { inputs: CHARGES }) : null]);
  // The answers below are used only if a saved program is missing.
  const known = ['HOLD', 'ENGAGE', 'TRACK'], word = (team, armed, m) => { const i = at.findIndex((v) => m <= v), said = words?.[who.findIndex(([a]) => a === team) * at.length + (i < 0 ? at.length - 1 : i)]?.toUpperCase(); return known.find((w) => said?.includes(w)) || (team === 'blue' || armed === 'no' ? 'HOLD' : m <= 45 ? 'ENGAGE' : 'TRACK'); };
  const lead = (m, v) => { const row = speeds.indexOf(v) * places.length; let i = places.findIndex((q) => m <= q); if (!leads || row < 0 || i < 0) return (v * m) / 90; i = Math.max(1, i); const a = leads[row + i - 1], b = leads[row + i]; if (a == null || b == null) return (v * m) / 90; return a + ((b - a) * (m - places[i - 1])) / (places[i] - places[i - 1]); };
  const timer = (part) => { const got = times?.[part]?.match(/\d+(?!.*\d)/); return got ? Number(got[0]) : secondsFor(CHARGES[part]); };
  return { label: word, lead, timer };
}

export function trainingLevel(kit, t) {
  const { S, X, api, show, topbar, theme, stage, store, look, debrief, apply, finish } = kit, g = t.game;
  theme('air'); stage.place(null); stage.show('air', false, 0);
  const MODES = [['relaxed', 'Relaxed', 'Three lives. The level runs at about two thirds speed, for the same rewards.'], ['standard', 'Standard', 'Three lives, with armor and checkpoints.'], ['hard', 'Hard', 'One hit or one fall ends the level. No checkpoints, no medkits. Earns its own achievements.']];
  const mode = () => { const m = store.get('level-mode'); return MODES.some(([id]) => id === m) ? m : store.get('relaxed') === '1' ? 'relaxed' : 'standard'; };
  const pace = () => {
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Difficulty' }), note = h('p', { class: 'muted', role: 'status' });
    const draw = () => { seg.replaceChildren(...MODES.map(([id, name]) => h('button', { 'aria-pressed': String(id === mode()), onclick: () => { store.set('level-mode', id); draw(); seg.querySelector('[aria-pressed=true]').focus(); } }, name))); note.textContent = MODES.find(([id]) => id === mode())[2]; };
    draw(); return h('div', { class: 'group' }, h('h2', {}, 'Difficulty'), seg, note);
  };
  const page = (...kids) => { const c = keySettings(); show(topbar('training'), h('div', { class: 'game' }, h('main', { class: 'intro' }, ...kids, c.el))); finish(c.stop); };
  const failed = (title, text, again) => page(h('h1', {}, title), h('p', {}, text), h('button', { class: 'btn primary', onclick: again }, 'Try again'));

  async function begin() {
    let here = true; show(topbar('training'), h('div', { class: 'game' }, h('p', { class: 'boot', role: 'status' }, 'Getting your gear ready…'))); finish(() => { here = false; });
    let tools, art; try { [tools, art] = await Promise.all([programs({ X, S }, t.n), sprites(stage)]); } catch (e) { return here && failed('The level didn\'t load', e.message, begin); }
    if (!here) return;
    const box = platformer({ n: t.n, tools, art, look: look(), relaxed: mode() === 'relaxed', hard: mode() === 'hard', done: over });
    show(h('div', { class: 'game play' }, h('header', {}, h('h1', {}, `Level ${t.n}: ${t.title}${mode() === 'hard' ? ', hard mode' : ''}`), h('button', { class: 'btn small', onclick: () => box.pause(true) }, 'Pause'), h('a', { class: 'btn small', href: '#/training' }, 'Leave level')), box.el));
    stage.asleep = true; finish(() => { stage.asleep = false; box.stop(); }); window.falcon.level = box;
  }
  async function over(r) {
    let res; try { res = await api('game', { item: g.id, stars: r.stars, hard: r.hard }); } catch (e) { return failed('Result not saved', e.message, () => over(r)); }
    if (r.stars) return debrief(g, { ...res, stars: r.stars });
    apply(res);
    page(h('p', { class: 'muted' }, `Score ${r.score}`), h('h1', {}, r.why === 'friendly' ? 'Exercise stopped' : r.hard ? 'You were hit' : 'Out of lives'),
      h('p', {}, r.why === 'friendly' ? 'You tagged three friendlies. Check the label before you fire, and hold when someone stands between you and OPFOR.' : r.hard ? 'In hard mode, one hit ends the level. Crouch under rounds, roll through danger and clear each area before you move on.' : 'Use cover, crouch under rounds and roll through danger. Each checkpoint restores your armor.'), pace(),
      h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: begin }, 'Try again'), h('a', { class: 'btn', href: '#/training' }, 'Back to training')));
  }
  page(h('p', { class: 'muted' }, `Pre-deployment training, level ${t.n}`), h('h1', {}, g.title), h('p', {}, g.blurb), h('ul', { class: 'goals' }, g.goals.map((x) => h('li', {}, x))), h('p', {}, h('b', {}, 'Your code at work: '), t.does),
    h('p', { class: 'muted' }, 'Earn one star for finishing, a second for losing no more than one life, and a third for losing none and never tagging a friendly.'),
    !matchMedia('(any-pointer:fine)').matches && h('p', {}, h('b', {}, 'This level needs a keyboard. '), 'Play it on a computer.'), pace(),
    h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: begin }, 'Start'), h('a', { class: 'btn', href: '#/training' }, 'Back')));
}
