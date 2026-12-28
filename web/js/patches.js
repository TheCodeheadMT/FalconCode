// Mission and unit patches, drawn in code. They are original designs, not official emblems.
export const UNITS = [['bolt', 'Bolt'], ['talon', 'Talon'], ['star', 'North star'], ['wings', 'Wings'], ['compass', 'Compass'], ['flame', 'Flame']];
export const MISSION_PATCHES = { air: ['KESTREL', 'AIR'], space: ['LANTERN', 'SPACE'], cyber: ['SENTINEL', 'CYBER'] };
const HEAD = '"Barlow Condensed", sans-serif';

function arcText(g, text, r, mid, size, flip) {
  g.font = `700 ${size}px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const gap = size * 0.09, widths = [...text].map((c) => g.measureText(c).width + gap), total = widths.reduce((a, b) => a + b, 0);
  let a = mid + ((flip ? 1 : -1) * total) / 2 / r;
  [...text].forEach((c, i) => {
    a += ((flip ? -1 : 1) * widths[i]) / 2 / r;
    g.save(); g.translate(r * Math.cos(a), r * Math.sin(a)); g.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2)); g.fillText(c, 0, 0); g.restore();
    a += ((flip ? -1 : 1) * widths[i]) / 2 / r;
  });
}
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); };

// Fine diagonal lines over the finished art read as embroidery thread.
function thread(g, s) {
  g.save(); g.globalCompositeOperation = 'source-atop'; g.lineWidth = s * 0.0035;
  for (let i = -s; i < s; i += s * 0.011) { g.strokeStyle = 'rgba(255,255,255,.09)'; g.beginPath(); g.moveTo(i, -s); g.lineTo(i + s, s); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.1)'; g.beginPath(); g.moveTo(i + s * 0.005, -s); g.lineTo(i + s * 1.005, s); g.stroke(); }
  g.restore();
}

export function drawMission(g, s, kind, done) {
  const R = s * 0.48, [name, field] = MISSION_PATCHES[kind], rim = done ? '#e3b04b' : '#c9d1d9';
  g.clearRect(0, 0, s, s); g.save(); g.translate(s / 2, s / 2);
  const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.fill(); };
  disc(R, rim); disc(R * 0.94, { air: '#1d2c46', space: '#131a3c', cyber: '#0b2a25' }[kind]); disc(R * 0.68, rim);
  g.save(); g.beginPath(); g.arc(0, 0, R * 0.65, 0, 6.2832); g.clip();
  const u = R * 0.65;
  if (kind === 'air') {
    const k = g.createLinearGradient(0, -u, 0, u); k.addColorStop(0, '#22406f'); k.addColorStop(0.55, '#e8875a'); k.addColorStop(1, '#ffd08f');
    g.fillStyle = k; g.fillRect(-u, -u, 2 * u, 2 * u);
    g.fillStyle = '#233453'; poly(g, [[-u, u], [-u, u * 0.45], [-u * 0.5, u * 0.05], [-u * 0.15, u * 0.42], [u * 0.3, u * 0.12], [u, u * 0.6], [u, u]]); g.fill();
    g.save(); g.rotate(0.6); g.fillStyle = '#f4f6f8';
    poly(g, [[0, -0.85], [0.1, -0.45], [0.14, -0.1], [0.72, 0.32], [0.7, 0.44], [0.17, 0.32], [0.14, 0.5], [0.34, 0.72], [0, 0.62], [-0.34, 0.72], [-0.14, 0.5], [-0.17, 0.32], [-0.7, 0.44], [-0.72, 0.32], [-0.14, -0.1], [-0.1, -0.45]].map(([x, y]) => [x * u, y * u])); g.fill();
    g.fillStyle = '#ff8a3d'; poly(g, [[0, -0.42], [0.06, -0.12], [0, 0.1], [-0.06, -0.12]].map(([x, y]) => [x * u, y * u])); g.fill(); g.restore();
  } else if (kind === 'space') {
    g.fillStyle = '#0b1030'; g.fillRect(-u, -u, 2 * u, 2 * u);
    g.fillStyle = '#fff'; for (let i = 0; i < 22; i++) { const a = i * 2.4, r = u * Math.sqrt(i / 22); g.fillRect(r * Math.cos(a), r * Math.sin(a) - u * 0.2, s * 0.006, s * 0.006); }
    g.fillStyle = '#3e7fd6'; g.beginPath(); g.arc(0, u * 1.35, u * 1.15, 0, 6.2832); g.fill(); g.fillStyle = '#7fc4a0'; g.beginPath(); g.ellipse(-u * 0.25, u * 0.72, u * 0.4, u * 0.16, -0.3, 0, 6.2832); g.fill();
    g.strokeStyle = '#f0c36a'; g.lineWidth = u * 0.06; g.beginPath(); g.ellipse(0, u * 0.12, u * 0.86, u * 0.3, -0.35, 0, 6.2832); g.stroke();
    g.fillStyle = '#fff1c4'; poly(g, Array.from({ length: 8 }, (_, i) => { const r = i % 2 ? 0.13 : 0.55, a = (i * Math.PI) / 4 - Math.PI / 2; return [r * u * Math.cos(a), r * u * Math.sin(a) - u * 0.2]; })); g.fill();
  } else {
    g.fillStyle = '#06201b'; g.fillRect(-u, -u, 2 * u, 2 * u); g.strokeStyle = '#4be3a0'; g.lineWidth = u * 0.035;
    for (const r of [0.05, 0.42, 0.78]) { g.beginPath(); g.ellipse(0, 0, u * r, u * 0.8, 0, 0, 6.2832); g.stroke(); }
    for (const y of [-0.42, 0, 0.42]) { const x = Math.sqrt(0.64 - y * y); g.beginPath(); g.moveTo(-x * u, y * u); g.lineTo(x * u, y * u); g.stroke(); }
    g.fillStyle = '#f4f6f8'; poly(g, [[0, -0.6], [0.46, -0.42], [0.42, 0.16], [0, 0.6], [-0.42, 0.16], [-0.46, -0.42]].map(([x, y]) => [x * u, y * u])); g.fill();
    g.fillStyle = '#0b2a25'; g.beginPath(); g.arc(0, -u * 0.1, u * 0.15, 0, 6.2832); g.fill(); poly(g, [[-0.07, -0.02], [0.07, -0.02], [0.12, 0.32], [-0.12, 0.32]].map(([x, y]) => [x * u, y * u])); g.fill();
  }
  g.restore();
  g.fillStyle = '#f4f6f8'; arcText(g, name, R * 0.81, -Math.PI / 2, R * 0.23); g.fillStyle = rim; arcText(g, done ? 'LESSON 11 COMPLETE' : field, R * 0.81, Math.PI / 2, R * (done ? 0.15 : 0.2), true);
  thread(g, s); g.restore();
}

export function drawUnit(g, s, emblem, color, section) {
  g.clearRect(0, 0, s, s); g.save(); g.translate(s / 2, s / 2);
  const shield = (k) => { g.beginPath(); g.moveTo(-0.42 * k, -0.45 * k); g.lineTo(0.42 * k, -0.45 * k); g.lineTo(0.42 * k, 0.08 * k); g.quadraticCurveTo(0.38 * k, 0.34 * k, 0, 0.49 * k); g.quadraticCurveTo(-0.38 * k, 0.34 * k, -0.42 * k, 0.08 * k); g.closePath(); };
  g.fillStyle = '#e8edf2'; shield(s); g.fill(); g.fillStyle = '#18202b'; shield(s * 0.94); g.fill();
  g.save(); shield(s * 0.94); g.clip(); g.fillStyle = color; g.globalAlpha = 0.22; poly(g, [[-0.5, 0.1], [0.5, -0.45], [0.5, 0.1], [-0.5, 0.6]].map(([x, y]) => [x * s, y * s])); g.fill(); g.restore();
  g.fillStyle = '#e8edf2'; g.fillRect(-0.395 * s, -0.425 * s, 0.79 * s, 0.2 * s); g.fillStyle = '#18202b';
  let size = s * 0.18; do { g.font = `700 ${size}px ${HEAD}`; size *= 0.92; } while (g.measureText(section).width > s * 0.7); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(section, 0, -0.318 * s);
  g.translate(0, s * 0.1); const u = s * 0.27, P = (pts) => { poly(g, pts.map(([x, y]) => [x * u, y * u])); g.fill(); };
  g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'round';
  if (emblem === 'bolt') P([[0.25, -1], [-0.6, 0.15], [-0.05, 0.15], [-0.28, 1], [0.6, -0.25], [0.05, -0.25]]);
  if (emblem === 'talon') for (const x of [-0.55, 0, 0.55]) P([[x - 0.02, -0.9], [x + 0.26, -0.8], [x + 0.2, 0.1], [x - 0.22, 0.95], [x - 0.06, 0.05]]);
  if (emblem === 'star') P(Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 0.2 : i % 4 ? 0.5 : 1, a = (i * Math.PI) / 8 - Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a)]; }));
  if (emblem === 'wings') { for (const k of [1, -1]) for (let i = 0; i < 3; i++) P([[k * 0.12, -0.2 + i * 0.28], [k * (1.2 - i * 0.28), -0.62 + i * 0.3], [k * (1 - i * 0.28), -0.28 + i * 0.3], [k * 0.12, 0.05 + i * 0.28]]); P([[0, -0.75], [0.2, -0.3], [0.12, 0.75], [0, 0.95], [-0.12, 0.75], [-0.2, -0.3]]); }
  if (emblem === 'compass') { g.lineWidth = u * 0.12; g.beginPath(); g.arc(0, 0, u * 0.82, 0, 6.2832); g.stroke(); P([[0.35, -0.62], [0.16, 0.12], [-0.35, 0.62], [-0.16, -0.12]]); g.fillStyle = '#18202b'; g.beginPath(); g.arc(0, 0, u * 0.1, 0, 6.2832); g.fill(); }
  if (emblem === 'flame') { g.beginPath(); g.moveTo(0.05 * u, -u); g.bezierCurveTo(0.2 * u, -0.45 * u, 0.8 * u, -0.1 * u, 0.62 * u, 0.5 * u); g.bezierCurveTo(0.5 * u, 1.05 * u, -0.5 * u, 1.05 * u, -0.62 * u, 0.5 * u); g.bezierCurveTo(-0.75 * u, 0, -0.35 * u, -0.1 * u, -0.3 * u, -0.45 * u); g.bezierCurveTo(-0.1 * u, -0.3 * u, 0.1 * u, -0.6 * u, 0.05 * u, -u); g.fill(); g.fillStyle = '#18202b'; g.beginPath(); g.ellipse(0, u * 0.55, u * 0.2, u * 0.3, 0, 0, 6.2832); g.fill(); }
  g.translate(0, -s * 0.1); thread(g, s); g.restore();
}

export function drawName(g, w, h, callsign) {
  g.fillStyle = '#c79a2f'; g.fillRect(0, 0, w, h); g.fillStyle = '#15181d'; g.fillRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
  g.fillStyle = '#e3b04b'; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = h * 0.6;
  do { g.font = `700 ${size}px ${HEAD}`; size *= 0.92; } while (g.measureText(callsign.toUpperCase()).width > w * 0.88);
  g.fillText(callsign.toUpperCase(), w / 2, h * 0.54);
}
export const fontReady = Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 40px "Barlow Condensed"`))).catch(() => {});
