// Real coastlines, drawn onto a flat map. Longitude runs left to right, latitude top to bottom.
let rings = [];
export const mapReady = fetch(new URL('../vendor/land-110m.json', import.meta.url)).then((r) => r.json()).then((t) => {
  const { scale: [sx, sy], translate: [tx, ty] } = t.transform;
  const arcs = t.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
  const line = (ids) => ids.flatMap((i, n) => { const p = i < 0 ? [...arcs[~i]].reverse() : arcs[i]; return n ? p.slice(1) : p; });
  const raw = t.objects.land.geometries.flatMap((g) => (g.type === 'Polygon' ? [g.arcs] : g.arcs)).flatMap((poly) => poly.map(line));
  // Shapes that cross the date line are unrolled, then drawn once per side of the map.
  rings = raw.flatMap((r) => {
    let off = 0; const u = r.map(([lon, lat], i) => { if (i) { const d = lon - r[i - 1][0]; if (d > 180) off -= 360; else if (d < -180) off += 360; } return [lon + off, lat]; });
    if (Math.abs(u.at(-1)[0] - u[0][0]) > 180) u.push([u.at(-1)[0], -90], [u[0][0], -90]);   // Antarctica wraps the pole
    const xs = u.map((p) => p[0]), lo = Math.min(...xs), hi = Math.max(...xs);
    return [0, 360, -360].filter((k) => lo + k < 180 && hi + k > -180).map((k) => u.map(([x, y]) => [x + k, y]));
  });
}).catch(() => { rings = []; });

export function traceLand(g, w, h) {
  g.beginPath();
  for (const r of rings) { r.forEach(([lon, lat], i) => g[i ? 'lineTo' : 'moveTo'](((lon + 180) / 360) * w, ((90 - lat) / 180) * h)); g.closePath(); }
}

let mask;
export function isLand(lat, lon) {
  if (!mask) {
    const c = document.createElement('canvas'); c.width = 1440; c.height = 720;
    const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; traceLand(g, 1440, 720); g.fill('evenodd');
    mask = g.getImageData(0, 0, 1440, 720).data;
  }
  const x = Math.min(1439, Math.floor(((lon + 180) / 360) * 1440)), y = Math.min(719, Math.floor(((90 - lat) / 180) * 720));
  return mask[(y * 1440 + x) * 4 + 3] > 127;
}
