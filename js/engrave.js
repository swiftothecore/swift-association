/* The engraver behind the Mastery page's postage (js/postage.js). Pure and state-free: every function
   takes numbers and gives back SVG path data.

   Tone is made the way a stamp plate makes it: one dark ink in lines that swell and thin, over two or
   three flat tints. So a "line" here is never a stroke. It is a filled shape, cut from a run of points
   and a width at each one, and it lifts off the paper wherever the width falls under a minimum.
   The stamps themselves were drawn with the same tools and are baked (postage/, js/postagelist.js). */
export const f1 = (v) => String(Math.round(v * 10) / 10);   // called tens of thousands of times a page, so no tidying
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
export const PI = Math.PI;
export const row = (x0, x1, y, s = 2) => { const o = []; for (let x = x0; x <= x1 + .01; x += s) o.push([x, y(x)]); return o; };
// a curve through points, sampled every `step`
export function curve(p, step = 2) { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c, n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
  for (let j = 0; j < n; j++) { const t = j / n, q = (k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); o.push([q(0), q(1)]); } } o.push(p.at(-1)); return o; }
// points that change nothing are dropped, within `tol`
function thin(p, tol) { if (p.length < 4) return p; const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]];
  while (st.length) { const [a, b] = st.pop(), dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], L = Math.hypot(dx, dy) || 1e-9; let m = tol, k = -1; for (let i = a + 1; i < b; i++) { const d = L < 1e-3 ? Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]) : Math.abs((p[i][0] - p[a][0]) * dy - (p[i][1] - p[a][1]) * dx) / L; if (d > m) { m = d; k = i; } } if (k > 0) { keep[k] = 1; st.push([a, k], [k, b]); } } return p.filter((_, i) => keep[i]); }
export const poly = (p, tol = .1) => { const m = p.length >> 1, q = p.length < 6 ? p : thin(p.slice(0, m + 1), tol).concat(thin(p.slice(m), tol).slice(1)); return "M" + q.map((a) => f1(a[0]) + " " + f1(a[1])).join("L") + "Z"; };
// one cut of the burin: width(x, y, t) in units; it lifts off wherever the width falls under `min`
export function cut(p, width, min = .28, tol = .12) { let out = "", run = []; const flush = () => { if (run.length > 1) out += poly(run.map((r) => [r[0] + r[2] * r[4], r[1] + r[3] * r[4]]).concat(run.map((r) => [r[0] - r[2] * r[4], r[1] - r[3] * r[4]]).reverse()), tol); run = []; };
  p.forEach(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = width(x, y, i / (p.length - 1)); if (w < min) return flush(); run.push([x, y, -(b[1] - a[1]) / L, (b[0] - a[0]) / L, w / 2]); }); flush(); return out; }
// a stroke that swells from nothing and lifts to nothing
export const stroke = (p, w, step = 2, a = .5) => cut(curve(p, step), (x, y, t) => w * Math.sin(Math.PI * t ** (Math.log(.5) / Math.log(a))) ** .7 , .12, .08);
export const P = (fill, d, x = "") => `<path fill="${fill}" d="${d}"${x}/>`;
export const circ = (x, y, r, ry = r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(ry)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(ry)} 0 1 0 ${f1(-2 * r)} 0Z`;
export const arc = (x, y, r, a, b, ry = r, rot = 0, n = 0) => { const o = [], N = n || Math.max(6, Math.ceil(Math.abs(b - a) * r / 2)), c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i <= N; i++) { const t = mix(a, b, i / N), u = Math.cos(t) * r, v = Math.sin(t) * ry; o.push([x + u * c - v * s, y + u * s + v * c]); } return o; };
