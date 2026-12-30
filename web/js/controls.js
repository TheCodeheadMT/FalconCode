// Keyboard settings for the milestone games. Cadets can change every key, and the choice is kept in this browser.
import { h } from './ui.js';

export const ACTIONS = [
  ['left', 'Move left', ['KeyA', 'ArrowLeft']], ['right', 'Move right', ['KeyD', 'ArrowRight']], ['up', 'Aim up', ['KeyW', 'ArrowUp']], ['down', 'Crouch', ['KeyS', 'ArrowDown']],
  ['jump', 'Jump', ['Space', 'KeyK']], ['fire', 'Fire', ['KeyJ', 'KeyX']], ['roll', 'Roll', ['KeyE', 'KeyL']], ['reload', 'Reload', ['KeyR']], ['support', 'Call your aircraft', ['KeyF']], ['pause', 'Pause', ['KeyP', 'Escape']],
];
const KEY = 'game-keys', NAMES = { Space: 'Space', ArrowLeft: 'Left arrow', ArrowRight: 'Right arrow', ArrowUp: 'Up arrow', ArrowDown: 'Down arrow', Escape: 'Esc', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl' };
export const keyName = (code) => NAMES[code] || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Numpad ');
export function bindings() {
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* use the standard keys */ }
  return Object.fromEntries(ACTIONS.map(([id, , keys]) => [id, Array.isArray(saved[id]) && saved[id].length ? saved[id] : keys]));
}
export const hint = (id) => keyName(bindings()[id][0]);
/** Give an action one new key. An action that would be left with no key takes the old key instead. */
export function rebind(id, code) {
  const all = bindings(), old = all[id][0];
  for (const [other] of ACTIONS) if (other !== id && all[other].includes(code)) { const rest = all[other].filter((c) => c !== code); all[other] = rest.length ? rest : [old]; }
  all[id] = [code]; localStorage.setItem(KEY, JSON.stringify(all));
}

/** names and intro: a game that uses only some of the actions can give its own names for them. */
export function keySettings(names, intro = 'Aim and fire with the mouse, or use only the keyboard: aim with the direction keys.') {
  const acts = ACTIONS.filter(([id]) => !names || names[id]).map(([id, name]) => [id, names?.[id] || name]);
  const note = h('p', { class: 'muted', role: 'status' }), list = h('ul', { class: 'keys' }), box = h('details', { class: 'keybox' }, h('summary', {}, 'Controls'), h('p', {}, `${intro} To change a key, press its button, then press the new key.`), list, note);
  let wait = null;
  const cancel = () => { if (wait) removeEventListener('keydown', wait, true); wait = null; };
  const draw = (focus) => {
    const now = bindings();
    list.replaceChildren(...acts.map(([id, name]) => h('li', {}, h('span', {}, name), h('button', { class: 'btn small', 'data-key': id, 'aria-label': `${name}: ${now[id].map(keyName).join(' or ')}. Change`, onclick: (e) => {
      cancel(); draw(); const b = list.querySelector(`[data-key=${id}]`); b.textContent = 'Press a key'; b.focus(); note.textContent = `Press the new key for ${name.toLowerCase()}.`;
      wait = (ev) => { ev.preventDefault(); ev.stopPropagation(); cancel(); if (ev.code && ev.code !== 'Tab') { rebind(id, ev.code); note.textContent = `${name} is now ${keyName(ev.code)}.`; } else note.textContent = 'Nothing changed.'; draw(id); };
      addEventListener('keydown', wait, true);
    } }, now[id].map(keyName).join(' or ')))), h('li', {}, h('span', {}, 'Standard keys'), h('button', { class: 'btn small', 'data-key': 'reset', onclick: () => { cancel(); localStorage.removeItem(KEY); note.textContent = 'The standard keys are back.'; draw('reset'); } }, 'Reset keys')));
    if (focus) list.querySelector(`[data-key=${focus}]`)?.focus();
  };
  draw(); return { el: box, stop: cancel };
}
