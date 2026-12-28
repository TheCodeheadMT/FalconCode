// Small helpers. Text always goes in as text nodes, never as HTML.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((c) => c != null && c !== false).map((c) => (c instanceof Node ? c : document.createTextNode(c))));
  return el;
}

export async function api(path, body) {
  let res;
  try {
    res = await fetch('/api/' + path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw Object.assign(new Error("Can't reach the server. Check your connection, then try again."), { status: 0 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data.detail === 'string' ? data.detail : res.status === 422 ? 'Check what you entered, then try again.' : 'Something went wrong. Try again.';
    throw Object.assign(new Error(msg), { status: res.status });
  }
  return data;
}

export function toast(title, text, kind = '') {
  const box = document.getElementById('toasts');
  const el = h('div', { class: 'toast ' + kind }, h('strong', {}, title), text && h('span', {}, text));
  box.append(el);
  setTimeout(() => el.remove(), 5200);
}

let audio;
export const sound = {
  get on() { return localStorage.getItem('sound') === 'on'; },
  play(name) {
    if (!this.on) return;
    audio ??= new AudioContext();
    const notes = { win: [523, 659, 784, 1047], buy: [392, 587], hit: [880, 1320], miss: [196, 147], tap: [440] }[name] || [440];
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.08;
      o.type = name === 'miss' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.24);
    });
  },
};
