// The drawn extra the dice stamp beside Start writing wears on each studio album's release day
// (and on its Taylor's Version's, which shares the record's ink), on each guest's day and on Christmas
// Day: one small object apiece, the way her birthday has its candle in index.html.
// paintChanceDice (js/app.js) asks for the day's record or guest and drops the drawing into the
// stamp; styles.css, THE DICE PICK UP THE DAY, has the rules and the reasoning. Designed on
// scripts/ui/chance-album-trinkets.html and chance-guest-trinkets.html, which draw from this module,
// as do the close-up renderers beside them.
//
// The objects are DRAWN AS THINGS, not typed as polygons: the snake, scarf, ivy, quill and plumes
// are bodies laid round a curved spine with a width that changes along it (tube), so they taper,
// bend and hang. Each is placed where the real thing would be: resting on a die, hanging off it
// under gravity, tucked behind it, or growing at its foot. Each is built only when asked for, so
// a day without one pays nothing for it.
//
// Where a drawing goes (`at`), in the stamp's mark (24-unit box, overflow visible):
//   top       over everything, still while the dice are thrown
//   between   behind the front die, in front of the back one; the front die's knock hides it
//   behind    behind both dice; the back die gets a knock of its own to hide it
//   backrock  in the back die's rock, after its face: mark coords, rides the back die
//   frontrock in the front die's rock, after its face: mark coords, rides the front die
//   back      inside the back die's own -13deg tilt, like the candle: its top edge is y 2.4
// The free corners are top right (x 14..26, y -4..9) and bottom left (x -3..8, y 16..26).
// Back die corners: TL (0.8, 4) TR (12.8, 1.2) BR (15.6, 13.2) BL (3.6, 16).
// Front die corners: TL (10.8, 8) TR (23, 10.6) BR (20.4, 22.8) BL (8.3, 20.2).

import { mulberry32 as rng } from "./util.js";

const f = (n) => +(+n).toFixed(2);
const pt = (p) => `${f(p[0])} ${f(p[1])}`;
const rot = ([x, y], a, [cx, cy] = [0, 0]) => { const c = Math.cos(a), s = Math.sin(a);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; };
const D = Math.PI / 180;

/* ---- curves ---- */
// Catmull-Rom through the points, as cubic commands with no leading M.
function cr(pts, closed = false) {
  const n = pts.length, at = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = '';
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    d += `C${pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${pt(p2)}`;
  }
  return d;
}
const smooth = (pts, closed = true) => `M${pt(pts[0])}${cr(pts, closed)}${closed ? 'Z' : ''}`;
const poly = (pts) => `M${pts.map(pt).join('L')}Z`;
// Points along a Catmull-Rom spine, evenly spaced by length, with their unit normals
// (the normal of a rightward stroke points down the page).
function walk(spine, n) {
  const fine = [];
  const m = spine.length, at = (i) => spine[Math.max(0, Math.min(m - 1, i))];
  for (let i = 0; i < m - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    for (let k = i ? 1 : 0; k <= 40; k++) { const t = k / 40, u = 1 - t;
      fine.push([0, 1].map((j) => u * u * u * p1[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * p2[j])); }
  }
  const L = [0];
  for (let i = 1; i < fine.length; i++) L.push(L[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const out = []; let j = 0;
  for (let i = 0; i <= n; i++) {
    const target = L.at(-1) * i / n;
    while (j < L.length - 2 && L[j + 1] < target) j++;
    const t = (target - L[j]) / ((L[j + 1] - L[j]) || 1);
    out.push([fine[j][0] + (fine[j + 1][0] - fine[j][0]) * t, fine[j][1] + (fine[j + 1][1] - fine[j][1]) * t]);
  }
  const nm = out.map((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(n, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  return { p: out, nm, len: L.at(-1) };
}
// A filled body round a spine, `left(s)` wide on the normal side and `right(s)` on the other,
// s running 0..1 from the first spine point. Ends are cut straight across.
function tube(spine, left, right = left, n = 40) {
  const { p, nm } = walk(spine, n);
  const A = p.map((q, i) => [q[0] + nm[i][0] * left(i / n), q[1] + nm[i][1] * left(i / n)]);
  const B = p.map((q, i) => [q[0] - nm[i][0] * right(i / n), q[1] - nm[i][1] * right(i / n)]).reverse();
  return `M${pt(A[0])}${cr(A)}L${pt(B[0])}${cr(B)}Z`;
}
// A line running beside a spine at `off(s)`, between s0 and s1.
function beside(spine, off, s0 = 0, s1 = 1, n = 40) {
  const { p, nm } = walk(spine, n), o = typeof off === 'function' ? off : () => off;
  const pts = p.map((q, i) => [q[0] + nm[i][0] * o(i / n), q[1] + nm[i][1] * o(i / n)]).filter((_, i) => i / n >= s0 - 1e-9 && i / n <= s1 + 1e-9);
  return smooth(pts, false);
}
const at = (spine, s, n = 80) => { const w = walk(spine, n), i = Math.round(s * n); return { p: w.p[i], nm: w.nm[i] }; };

/* ---- marks ---- */
// tk: a filled shape outlined in the stamp's ink (or in `sc`). w is the outline weight, 0 for none.
// ln: an open stroke.
const tk = (d, fill, w = .5, extra = '', sc = '') =>
  `<path class="day-fill" style="--tf:${fill};--tw:${w}${sc ? `;--tc:${sc}` : ''}" d="${d}"${extra}/>`;
const ln = (d, stroke = 'currentColor', w = .4, extra = '') =>
  `<path class="day-line" style="--lc:${stroke};--lw:${w}" d="${d}"${extra}/>`;
const dot = (x, y, r, fill, w = 0) => `<circle class="day-fill" style="--tf:${fill};--tw:${w}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
const g = (t, inner) => `<g transform="${t}">${inner}</g>`;
// A twinkle: four arms of their own lengths, pinched by concave sides, turned a little.
const twinkle = (x, y, up, side, turn = 0, fill = '#e2bd52', w = .3, pinch = .2) => {
  const arms = [[0, -up], [side, 0], [0, up * 1.12], [-side * .88, 0]];
  const k = Math.min(up, side) * pinch;
  const d = arms.map((a, i) => { const b = arms[(i + 1) % 4], mid = [Math.sign(a[0] + b[0]) * k, Math.sign(a[1] + b[1]) * k];
    return `${i ? '' : `M${pt(rot(a, turn * D))}`}Q${pt(rot(mid, turn * D))} ${pt(rot(b, turn * D))}`; }).join('') + 'Z';
  return tk(d, fill, w, ` transform="translate(${f(x)} ${f(y)})"`);
};

/* ===================== Taylor Swift: the guitar ===================== */
// A dreadnought leaning in behind the front die, its lower bout hidden by it. Local frame:
// the body runs y 3.6 (tail) to -3.8 (neck joint); the neck to -10.4; the headstock to -13.3.
const guitar = () => {
  const body = smooth([[0, 3.62], [1.85, 3.32], [2.95, 2.2], [3.06, .72], [2.52, -.55], [2.04, -1.38], [2.28, -2.32],
    [2.12, -3.18], [1.38, -3.66], [.48, -3.82], [-.55, -3.8], [-1.46, -3.62], [-2.2, -3.12], [-2.33, -2.26], [-2.02, -1.36],
    [-2.56, -.5], [-3.07, .78], [-2.92, 2.26], [-1.8, 3.34]]);
  const guard = smooth([[.74, -1.3], [1.32, -.98], [1.74, -.32], [1.72, .3], [1.27, .58], [.84, .36], [.68, -.32]]);
  const frets = [-4.35, -5.2, -5.98, -6.7, -7.36, -7.98, -8.55, -9.08].map((y) => `M${-.47 + (y + 3.6) * .012} ${y}L${.47 - (y + 3.6) * .012} ${y}`).join('');
  return g('translate(20.5 7.3) rotate(26) scale(.84)',
    tk(body, '#dcb06e', .6)
    + tk(guard, '#6e3b22', 0)
    + ln('M0 -.7A1.2 1.2 0 1 1 0 -3.1A1.2 1.2 0 1 1 0 -.7', '#9a764c', .22)
    + dot(0, -1.9, .86, '#33200f')
    + tk('M-1.3 1.62Q-1.36 2.12 -.82 2.1L.82 2.1Q1.36 2.12 1.3 1.62Q1.24 1.46 .92 1.5L-.92 1.5Q-1.24 1.46 -1.3 1.62Z', '#4a2c18', 0)
    + tk('M-.56 -3.15L-.45 -10.4L.45 -10.4L.56 -3.15Z', '#4b3020', .5)
    + ln(frets, '#b8a07c', .17)
    + tk('M-.45 -10.36C-.78 -11.2 -.92 -12.4 -.72 -13.02Q0 -13.48 .74 -12.96C.92 -12.3 .8 -11.2 .45 -10.36Z', '#3e2618', .5)
    + [-11.25, -11.95, -12.62].map((y) => dot(-1.02, y, .22, '#d8cdb5', .15) + dot(1.04, y + .04, .22, '#d8cdb5', .15)).join('')
    + ln('M-.29 1.72L-.21 -10.38M.01 1.72L0 -10.38M.3 1.72L.21 -10.38', '#efe3c8', .12)
    + ln('M-.45 -10.4L.45 -10.4', '#efe3c8', .26));
};

/* ===================== Fearless: glitter coming off ===================== */
// Thrown off the dice into both empty corners: two twinkles and a spray of flakes, densest
// against the dice and thinning outwards, every flake its own size, tone and turn.
const glitter = () => {
  const r = rng(1108), golds = ['#c9a038', '#e6c463', '#ad8524', '#f0d98c', '#d8b04a'];
  // Each spray leaves a dice edge on a heading and thins out along it.
  const sprays = [[[14.4, 3.2], -40, 9], [[16.6, 7.6], -10, 8], [[13.2, .8], -75, 5], [[3.0, 17.2], 120, 8], [[6.6, 20.8], 150, 7], [[1.2, 15.4], 175, 4]];
  let flakes = '';
  for (const [[x0, y0], head, count] of sprays) for (let k = 0; k < count; k++) {
    const t = Math.pow((k + r() * .8) / count, 1.25), dist = .6 + t * 9.5, a = (head + (r() - .5) * 34) * D;
    const x = x0 + Math.cos(a) * dist, y = y0 + Math.sin(a) * dist, s = (.5 - t * .28) * (.75 + r() * .5);
    const sides = r() < .35 ? 3 : 4, turn = r() * 6.28;
    const pts = Array.from({ length: sides }, (_, j) => { const q = rot([s * (.75 + r() * .4), 0], turn + j * 2 * Math.PI / sides + (r() - .5) * .45); return [q[0] + x, q[1] + y]; });
    flakes += tk(poly(pts), golds[Math.floor(r() * 5)], 0);
    if (s > .38 && r() < .5) flakes += dot(x - s * .2, y - s * .2, .09, '#fbf1cf');
  }
  return flakes + twinkle(19.7, 3.4, 2.5, 1.65, -9, '#e9cb6e', .3, .27) + twinkle(1.6, 20.3, 1.75, 1.15, 8, '#e9cb6e', .28, .27)
    + twinkle(24.2, 1.1, .95, .68, 4, '#f0d98c', .22, .28) + twinkle(-1.6, 17.0, .7, .5, -6, '#f0d98c', .2, .3);
};

/* ===================== Speak Now: the crown ===================== */
// In the back die's frame, set on its top edge a touch askew. A ring of gold seen from the
// front: the back of the band shows between the points, and the front of the base dips over
// the edge because it is nearer.
const crown = () => {
  const xs = [5.2, 6.7, 8.3, 9.9, 11.4], hs = [-.95, -1.65, -2.55, -1.7, -.9];
  const vx = [5.95, 7.5, 9.1, 10.65], vy = [.65, .75, .75, .65];
  const band = (x) => 1.25 + .55 * Math.sin(Math.PI * (x - 5.05) / 6.5);  // top of the band
  let d = `M5.05 2.45L${pt([5.05, band(5.05)])}L${pt([xs[0], hs[0]])}`;
  for (let i = 0; i < 4; i++) d += `Q${pt([(xs[i] + vx[i]) / 2 + .05, (hs[i] + vy[i]) / 2 + .3])} ${pt([vx[i], vy[i]])}Q${pt([(vx[i] + xs[i + 1]) / 2 - .05, (vy[i] + hs[i + 1]) / 2 + .3])} ${pt([xs[i + 1], hs[i + 1]])}`;
  d += `L${pt([11.55, band(11.55)])}L11.55 2.45Q8.3 3.25 5.05 2.45Z`;
  const back = tk('M5.4 1.0Q8.3 .1 11.2 1.0L11.2 1.5Q8.3 .7 5.4 1.5Z', '#b48a2c', 0);
  const rim = ln(`M5.05 ${f(band(5.05) + .02)}Q8.3 ${f(band(8.3) + .62)} 11.55 ${f(band(11.55) + .02)}`, '#9b7624', .3);
  return g('rotate(5 8.3 2.4)',
    back + tk(d, '#e2bb52', .36) + rim
    + xs.map((x, i) => dot(x + (i - 2) * .05, hs[i] - .32, i === 2 ? .46 : .37, '#efd27a', .25)).join('')
    + `<ellipse class="day-fill" style="--tf:#7d5bb5;--tw:.3" cx="8.3" cy="2.28" rx=".62" ry=".5"/>`
    + dot(8.12, 2.14, .11, '#e6dcf5') + dot(6.45, 2.05, .27, '#9a82d0', .2) + dot(10.15, 2.05, .27, '#9a82d0', .2)
    + dot(5.55, 1.9, .16, '#f4efe4') + dot(7.3, 2.15, .16, '#f4efe4') + dot(9.3, 2.15, .16, '#f4efe4') + dot(11.05, 1.9, .16, '#f4efe4'));
};

/* ===================== Red: the scarf ===================== */
// Thrown over the back die's shoulder in the mark's own frame, so it hangs straight down under
// gravity while the die is tilted, and peels away from the die's side as it falls. Ribbed
// along its length; the fringe is the end of the knitting, every strand its own length.
const scarf = () => {
  const spine = [[11.9, .15], [8.6, .85], [5.2, 1.5], [2.7, 2.05], [.75, 3.0], [-.45, 5.3], [-.95, 8.3], [-.95, 11.3], [-.7, 14.0], [-.8, 16.3]];
  // Lying on the die it is seen nearly edge on; where it turns down it bunches, then hangs flat
  // and a little wider toward the end.
  const w = (s) => s < .28 ? .9 + s * .6 : s < .4 ? 1.07 + .32 * Math.sin(Math.PI * (s - .28) / .12) : 1.2 + (s - .4) * .45 + .05 * Math.sin(s * 17);
  const body = tube(spine, w, w, 56);
  const { p, nm, len } = walk(spine, 120);
  // Stockinette: columns of small Vs pointing down the scarf, the way knitting looks.
  let knit = '';
  const step = .72, cols = [-.52, .1, .7];
  for (let d = .7; d < len - .5; d += step) {
    const i = Math.round(d / len * 120), q = p[i], n = nm[i], t = [n[1], -n[0]], s = i / 120;
    if (s > .27 && s < .42) continue;  // the bunched fold shows no clean rows
    for (const c of cols) { const o = c * w(s) / 1.1, half = .26, drop = .3;
      const a = [q[0] + n[0] * (o - half) - t[0] * 0, q[1] + n[1] * (o - half)], m = [q[0] + n[0] * o + t[0] * drop, q[1] + n[1] * o + t[1] * drop], b = [q[0] + n[0] * (o + half), q[1] + n[1] * (o + half)];
      knit += `M${pt(a)}L${pt(m)}L${pt(b)}`; }
  }
  const folds = ln(beside(spine, (s) => -w(s) * .55, .29, .41) + beside(spine, (s) => w(s) * .35, .31, .4), '#7d1d25', .24);
  const end = at(spine, 1), tang = [end.nm[1], -end.nm[0]];
  const fr = [-1.05, -.65, -.25, .15, .55, .95].map((o, i) => {
    const base = [end.p[0] + end.nm[0] * o * w(1), end.p[1] + end.nm[1] * o * w(1)], L = [1.7, 2.3, 1.5, 2.1, 1.6, 1.9][i], sway = [.2, -.15, .25, -.1, .3, .05][i];
    const tip = [base[0] + tang[0] * L + sway, base[1] + tang[1] * L];
    return `M${pt(base)}Q${pt([base[0] + tang[0] * L * .55 - sway * .6, base[1] + tang[1] * L * .55])} ${pt(tip)}`;
  }).join('');
  return ln(fr, '#7d1d25', .4) + tk(body, '#b3323b', .45) + ln(knit, '#86222b', .17) + folds;
};

/* ===================== 1989: the polaroid ===================== */
// Poked in behind both dice. The print is only weather: sky, sea, a strip of sand and the sun,
// with a caption scrawled in the thick bottom margin the way people write on them.
const polaroid = () => g('translate(18.9 2.3) rotate(13)',
  tk('M-4.3 -4.95L4.32 -4.9L4.36 5.35L-4.33 5.32Z', '#fbf8f1', .5)
  + `<rect x="-3.6" y="-4.2" width="7.2" height="6.95" fill="#bfd3e5"/>`
  + tk('M-3.6 .15Q-1.8 -.05 0 .12T3.6 .1L3.6 2.75L-3.6 2.75Z', '#6f96bd', 0)
  + tk('M-3.6 1.85Q-1.2 1.5 1.1 1.75T3.6 1.6L3.6 2.75L-3.6 2.75Z', '#e6d6b3', 0)
  + ln('M-2.7 .8Q-2.3 .66 -1.9 .8M.6 .66Q1.0 .52 1.4 .66M-.9 1.3Q-.6 1.2 -.3 1.3', '#e6eef5', .13)
  + dot(1.75, -2.25, .78, '#f7ecc8')
  + ln('M-3.6 -4.2L3.6 -4.2L3.6 2.75L-3.6 2.75Z', '#93a8ba', .12)
  + ln('M-2.7 4.15C-2.5 3.55 -2.15 3.6 -2.2 4.05C-2.25 4.4 -1.85 4.3 -1.6 3.85C-1.45 3.6 -1.2 3.7 -1.25 4C-1.3 4.35 -.9 4.35 -.7 3.95Q-.45 3.55 -.3 3.95C-.2 4.25 .2 4.2 .35 3.85M.8 3.8C1.0 3.55 1.35 3.6 1.3 3.9C1.25 4.2 .95 4.3 1.25 4.45', '#3f6fa3', .22));

/* ===================== reputation: the snake ===================== */
// Lying along the back die's top edge, in the mark's frame inside the back die's rock. The tail
// hangs straight down off the corner; the body tapers to it and narrows again behind the head,
// which is lifted clear with the tongue out.
const SNAKE = '#33373c';
const snake = () => {
  const spine = [[-.35, 9.4], [-.15, 7.2], [.2, 5.1], [1.2, 3.25], [3.0, 2.82], [5.0, 2.36], [7.0, 1.82], [9.0, 1.5], [10.5, .95],
    [11.5, -.35], [12.1, -1.75], [13.0, -2.75], [14.05, -3.05]];
  const w = (s) => .66 * Math.min(1, .12 + s * 3.2) * (s > .78 ? 1 - (s - .78) * 1.2 : 1) + .06 * Math.sin(s * 23) * (s > .2 && s < .75);
  const body = tube(spine, w, w);
  const belly = ln(beside(spine, (s) => w(s) - .22, .72, .99), '#8d929a', .3);
  const scales = [.3, .36, .42, .48, .54, .6, .66].map((s0) => ln(beside(spine, (s) => -w(s) * .15, s0, s0 + .03), '#4c5158', .2)).join('');
  const head = g('translate(13.75 -3.0) rotate(-12)',
    tk(smooth([[-.4, -.58], [.55, -.8], [1.5, -.66], [2.18, -.26], [2.3, .12], [1.86, .46], [.95, .64], [-.3, .56]]), SNAKE, .45)
    + dot(1.2, -.22, .2, '#e7d9a2') + dot(1.24, -.22, .07, '#1e2023')
    + ln('M2.25 .1L3.15 .2M3.15 .2L3.6 -.12M3.15 .2L3.55 .5', '#b3262b', .3));
  return tk(body, SNAKE, .45) + scales + belly + head;
};

/* ===================== Lover: the butterfly ===================== */
// Come down on the front die's top edge near its corner, in the front die's rock. Seen at an
// angle, so the far wings are foreshortened and every wing is its own drawing; each wears a
// rose border round a pale middle, and the antennae end in clubs.
const butterfly = () => {
  const wing = (outer, inner, fillO, fillI) => tk(smooth(outer), fillO, .4) + tk(smooth(inner), fillI, 0);
  const shrink = (pts, k, c) => pts.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
  const nearF = [[-.25, -.5], [-1.4, -2.5], [-3.1, -3.7], [-4.55, -3.55], [-4.85, -2.45], [-4.3, -1.1], [-3.2, -.25], [-1.6, .1]];
  const nearH = [[-.3, .2], [-1.7, .3], [-3.15, .75], [-3.35, 1.8], [-2.75, 2.85], [-1.7, 3.05], [-.95, 2.3], [-.45, 1.2]];
  const farF = [[.25, -.5], [.9, -2.1], [1.95, -3.05], [2.85, -3.0], [3.05, -2.1], [2.7, -1.0], [1.85, -.25], [.9, .05]];
  const farH = [[.3, .25], [1.25, .35], [2.15, .8], [2.2, 1.6], [1.75, 2.3], [1.15, 2.35], [.7, 1.7], [.4, .95]];
  return g('translate(20.0 8.0) rotate(16)',
    wing(farF, shrink(farF, .62, [.5, -.6]), '#c24a80', '#f2b0cb') + wing(farH, shrink(farH, .58, [.5, .5]), '#9f6fc2', '#d3bdf0')
    + wing(nearF, shrink(nearF, .64, [-.6, -.7]), '#c24a80', '#f4a6c6') + wing(nearH, shrink(nearH, .6, [-.6, .6]), '#9f6fc2', '#ccb4ee')
    + [[-4.2, -3.05], [-4.55, -2.3], [-3.6, -3.5], [2.55, -2.65], [-2.9, 2.55]].map(([x, y]) => dot(x, y, .17, '#fbf2f6')).join('')
    + tk(smooth([[0, -1.25], [.38, -.7], [.32, .6], [.14, 2.35], [0, 2.6], [-.14, 2.35], [-.32, .6], [-.38, -.7]]), '#4a3442', .3)
    + dot(0, -1.45, .34, '#4a3442', .3)
    + ln('M-.12 -1.7C-.4 -2.6 -.9 -3.15 -1.45 -3.45M.12 -1.7C.3 -2.5 .7 -3 1.05 -3.25', 'currentColor', .25)
    + dot(-1.5, -3.48, .2, 'currentColor') + dot(1.1, -3.28, .18, 'currentColor')
    + ln('M-.2 .4L-.75 1.55M.15 .5L.45 1.75', 'currentColor', .2));
};

/* ===================== folklore: the mushrooms ===================== */
// Come up in the bottom corner at the foot of the dice, between them so the front die stands in
// front. A big one, a small one leaning off it and a button just through the moss.
const mushrooms = () => {
  const shroom = (stemPts, sw, cap, gills, capFill, spots) =>
    tk(tube(stemPts, (s) => sw * (1.25 - s * .4), (s) => sw * (1.15 - s * .35)), '#ece4d4', .4)
    + tk(smooth(gills), '#cdbfa8', .35)
    + tk(smooth(cap), capFill, .45)
    + spots.map(([x, y, r]) => tk(smooth([[x - r, y], [x - r * .2, y - r * .8], [x + r, y - r * .2], [x + r * .3, y + r * .7]]), '#f1eadb', 0)).join('');
  const big = shroom([[3.25, 24.1], [3.35, 22.2], [3.7, 20.1]], .62,
    [[.45, 20.1], [.75, 18.55], [1.95, 17.35], [3.75, 16.95], [5.55, 17.35], [6.7, 18.6], [6.95, 19.9], [5.5, 20.15], [3.7, 20.25], [1.9, 20.25]],
    [[.9, 20.0], [3.7, 20.15], [6.5, 19.85], [5.2, 20.75], [3.7, 20.95], [2.1, 20.8]], '#8e8174',
    [[2.4, 18.6, .42], [4.7, 18.05, .36], [5.75, 19.15, .28], [3.5, 17.75, .22]]);
  const small = shroom([[6.9, 24.25], [7.15, 23.1], [7.55, 22.05]], .38,
    [[6.05, 22.35], [6.4, 21.35], [7.55, 20.95], [8.7, 21.35], [9.05, 22.15], [7.6, 22.45]],
    [[6.25, 22.3], [7.6, 22.4], [8.95, 22.1], [8.2, 22.75], [7.0, 22.75]], '#a39789', [[7.2, 21.6, .25], [8.2, 21.7, .2]]);
  const button = tk(smooth([[-.2, 24.1], [-.05, 23.25], [.6, 22.9], [1.3, 23.25], [1.45, 24.1]]), '#9a8e80', .38);
  const tuft = (x, y, wd, ht, seed) => { const r = rng(seed), n = 7, top = [];
    for (let i = 0; i <= n; i++) top.push([x - wd / 2 + wd * i / n, y - ht * Math.sin(Math.PI * i / n) * (.75 + r() * .5)]);
    return tk(smooth([...top, [x + wd / 2 - .2, y + .25], [x, y + .4], [x - wd / 2 + .2, y + .25]]), '#7f8d6b', .32); };
  const moss = tuft(1.7, 24.15, 3.6, .75, 3) + tuft(5.6, 24.25, 3.0, .6, 5) + tuft(8.3, 24.45, 1.7, .45, 9);
  const blade = (x, y, len, lean) => tk(tube([[x, y], [x + lean * .3, y - len * .55], [x + lean, y - len]], (s) => .2 * (1 - s), (s) => .2 * (1 - s), 16), '#66744f', .2);
  return blade(-.2, 24.3, 2.3, -.7) + blade(.5, 24.2, 1.5, .25) + big + small + button + moss + blade(4.6, 24.3, 1.8, .55) + blade(9.0, 24.5, 1.4, .6) + blade(2.9, 24.3, 1.1, -.3);
};

/* ===================== evermore: the ivy ===================== */
// Up from the ground beside the back die, over its shoulder and along the top, in the back die's
// rock. The leaves shrink toward the growing tip, alternate sides, turn to face the light at
// their own angles, and each is drawn from the same ivy leaf pulled a little out of true.
const ivy = () => {
  const r = rng(1211);
  const spine = [[2.9, 24.1], [1.9, 22.0], [1.6, 19.9], [.75, 17.6], [.55, 15.2], [-.2, 12.9], [-.05, 10.4], [-.45, 8.0], [.1, 5.6], [.6, 4.0], [1.6, 2.85],
    [2.9, 2.2], [4.3, 2.15], [5.4, 1.45], [5.75, .55], [5.35, -.05], [4.9, .15]];
  const vine = tk(tube(spine, (s) => .3 - s * .2, (s) => .3 - s * .2), '#5b6b3e', .3);
  const LEAF = [[0, .12], [-.62, .26], [-1.42, .1], [-2.02, -.36], [-1.72, -.86], [-1.95, -1.55], [-1.22, -1.86], [-.72, -2.58],
    [0, -3.2], [.7, -2.55], [1.2, -1.84], [1.95, -1.6], [1.74, -.85], [2.0, -.33], [1.4, .1], [.6, .26]];
  const leaf = (x, y, angle, size, fill) => {
    const pts = LEAF.map(([a, b]) => [a + (r() - .5) * .22, b + (r() - .5) * .22]);
    const veins = ln('M0 -.05L0 -2.6M0 -.1L-1.45 -1.45M0 -.1L1.45 -1.5M0 -.05L-1.5 -.4M0 -.05L1.45 -.4', '#9fb886', .13 / size);
    return g(`translate(${f(x)} ${f(y)}) rotate(${f(angle)}) scale(${f(size)})`, tk(smooth(pts), fill, .3 / size) + veins);
  };
  const plan = [[.06, -1, .95, '#3f6339'], [.17, 1, .88, '#4a6f3d'], [.3, -1, .8, '#3f6339'], [.43, 1, .72, '#557d45'], [.55, -1, .64, '#4a6f3d'],
    [.68, -1, .54, '#557d45'], [.8, -1, .44, '#6a9150'], [.9, 1, .34, '#7fa35c']];
  const { p, nm } = walk(spine, 100);
  const leaves = plan.map(([s, side, size, fill]) => {
    const i = Math.round(s * 100), q = p[i], n = nm[i]; size *= 1.15;
    const stalk = [q[0] + n[0] * side * .75, q[1] + n[1] * side * .75 - .25];
    let out = Math.atan2(n[1] * side, n[0] * side) / D + 90;   // pointing away from the vine
    if (out > 180) out -= 360;
    const angle = out * .6 + (r() - .5) * 24;   // and turned up toward the light
    return ln(`M${pt(q)}Q${pt([(q[0] + stalk[0]) / 2, Math.min(q[1], stalk[1]) - .1])} ${pt(stalk)}`, '#5b6b3e', .2) + leaf(stalk[0], stalk[1], angle, size, fill);
  });
  return vine + leaves.join('');
};

/* ===================== Midnights: the moon ===================== */
// A crescent cut from two circles, three twinkles of different sizes and a few pinprick stars.
const moon = () => {
  const C1 = [20.3, 3.0], R1 = 3.3, C2 = [21.6, 2.05], R2 = 3.0;
  const d = Math.hypot(C2[0] - C1[0], C2[1] - C1[1]), a = (R1 * R1 - R2 * R2 + d * d) / (2 * d), h = Math.sqrt(R1 * R1 - a * a);
  const ux = (C2[0] - C1[0]) / d, uy = (C2[1] - C1[1]) / d, P = [C1[0] + a * ux, C1[1] + a * uy];
  const I1 = [P[0] - h * uy, P[1] + h * ux], I2 = [P[0] + h * uy, P[1] - h * ux];
  const away = Math.atan2(-uy, -ux), ang = (c, p) => Math.atan2(p[1] - c[1], p[0] - c[0]);
  const arc = (c, rr, from, to) => { let a0 = ang(c, from), a1 = ang(c, to);
    // go round through `away`
    const span = (x) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    let sweep = span(a1 - a0); if (span(away - a0) > sweep) sweep -= 2 * Math.PI;
    return Array.from({ length: 29 }, (_, k) => [c[0] + rr * Math.cos(a0 + sweep * k / 28), c[1] + rr * Math.sin(a0 + sweep * k / 28)]); };
  const outer = arc(C1, R1, I1, I2), inner = arc(C2, R2, I2, I1);
  const crescent = `M${outer.map(pt).join('L')}L${inner.slice(1).map(pt).join('L')}Z`;
  return tk(crescent, '#efd385', .38)
    + twinkle(24.5, -1.1, 1.35, .88, 6, '#efd385', .28, .27) + twinkle(16.0, -1.4, .9, .62, -8, '#efd385', .24, .28)
    + twinkle(24.9, 6.6, .7, .5, -3, '#efd385', .2, .3)
    + dot(22.6, 6.9, .17, '#efd385') + dot(17.4, 1.6, .13, '#efd385') + dot(25.8, 2.6, .15, '#efd385');
};

/* ===================== TTPD: the quill ===================== */
// A flight feather, so the vane is lopsided: wide on one side, narrow on the other, with the bare
// quill below it, a couple of splits where the barbs have parted, and down at the foot of the
// vane. It is set down on the front die nib first, in the front die's rock, with the blot it made.
const quill = () => {
  const spine = [[0, 0], [.05, -3.4], [.25, -7.4], [.62, -10.9], [1.2, -13.9]];
  const notch = (s, s0) => 1 - .5 * Math.exp(-(((s - s0) / .012) ** 2));
  const arch = (s, span, k) => s < .24 ? 0 : Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, (s - .24) / span))), k);
  const wl = (s) => 2.1 * arch(s, .79, .7) * notch(s, .62) + .12;
  const wr = (s) => 1.15 * arch(s, .78, .65) * notch(s, .69) + .12;
  const featherD = (() => { const { p, nm } = walk(spine, 80);
    const A = [], B = [];
    p.forEach((q, i) => { const s = i / 80; if (s < .235) return;
      A.push([q[0] + nm[i][0] * wl(s), q[1] + nm[i][1] * wl(s)]); B.push([q[0] - nm[i][0] * wr(s), q[1] - nm[i][1] * wr(s)]); });
    return `M${pt(A[0])}${cr(A)}L${pt(B.at(-1))}${cr(B.reverse())}Z`; })();
  const { p, nm } = walk(spine, 80);
  // Barbs: fine, many, raked toward the tip and stopping short of the edge, spaced unevenly.
  const rb = rng(1904);
  let barbs = '';
  for (const side of [1, -1]) for (let s = .29; s < .95; s += .038 + rb() * .02) {
    const i = Math.round(s * 80), q = p[i], n = nm[i], t = [-n[1], n[0]], L = (side > 0 ? wl(s) : wr(s)) * (.55 + rb() * .15);
    barbs += `M${pt(q)}L${pt([q[0] + n[0] * side * L - t[0] * L * .45, q[1] + n[1] * side * L - t[1] * L * .45])}`;
  }
  const down = [[.24, 1, 1.0], [.26, 1, .75], [.25, -1, .65], [.27, -1, .8]].map(([s, side, L]) => { const i = Math.round(s * 80), q = p[i], n = nm[i];
    return `M${pt(q)}Q${pt([q[0] + n[0] * side * L * .6, q[1] + n[1] * side * L * .6 + .3])} ${pt([q[0] + n[0] * side * L, q[1] + n[1] * side * L + .1])}`; }).join('');
  const shaft = tk(tube([[0, 0], [.03, -1.8], [.08, -3.6]], (s) => .07 + s * .2, (s) => .07 + s * .2, 20), '#eadfc8', .32, '', '#4d4335');
  const nib = tk('M0 0L-.2 -1.1L.2 -1.1Z', '#2b2722', 0);
  return g('translate(16.5 9.45) rotate(37) scale(.86)',
    ln(down, '#b9ab93', .22) + tk(featherD, '#f3ecdf', .4, '', '#4d4335') + ln(barbs, '#cdbfa6', .13)
    + ln(beside(spine, 0, .27, .985), '#c8b89a', .24) + shaft + nib + ln('M0 -.15L0 -.85', '#f3ecdf', .1))
    + tk(smooth([[15.95, 10.05], [16.45, 9.85], [16.95, 10.05], [17.05, 10.45], [16.8, 10.7], [16.6, 11.25], [16.4, 10.75], [16.0, 10.55]]), '#2b2722', 0)
    + dot(15.45, 10.35, .14, '#2b2722') + dot(17.55, 10.85, .11, '#2b2722') + dot(15.85, 11.05, .09, '#2b2722');
};

/* ===================== Showgirl: the plume ===================== */
// Three ostrich feathers out of a jewelled clasp on the back die, in its frame. Each is soft:
// the edges are frilled rather than cut, the tips droop and curl, and they are three different
// lengths, bends and colours. The clasp is gold round a turquoise stone.
const plume = () => {
  const feather = (spine, maxW, fill, edge, barb, seed) => {
    const r = rng(seed), ph = r() * 6, ph2 = r() * 6;
    const frill = (s) => 1 + .09 * Math.sin(s * 63 + ph) + .06 * Math.sin(s * 101 + ph2);
    const w = (s) => maxW * (.15 + .85 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.05) * .9 + .12), .6)) * frill(s);
    const wl = (s) => w(s) * (.95 + .12 * Math.sin(s * 7 + ph)), wr = (s) => w(s) * (1.05 - .12 * Math.sin(s * 7 + ph));
    const { p, nm } = walk(spine, 70);
    const barbs = [.2, .3, .4, .5, .6, .7, .8].flatMap((s) => [1, -1].map((side) => { const i = Math.round(s * 70), q = p[i], n = nm[i],
      t = [p[Math.min(70, i + 1)][0] - p[Math.max(0, i - 1)][0], p[Math.min(70, i + 1)][1] - p[Math.max(0, i - 1)][1]], tl = Math.hypot(...t) || 1,
      L = (side > 0 ? wl(s) : wr(s)) * (.6 + r() * .25);
      return `M${pt(q)}Q${pt([q[0] + n[0] * side * L * .5 + t[0] / tl * L * .15, q[1] + n[1] * side * L * .5 + t[1] / tl * L * .15])} ${pt([q[0] + n[0] * side * L + t[0] / tl * L * .5, q[1] + n[1] * side * L + t[1] / tl * L * .5])}`; })).join('');
    return tk(tube(spine, wl, wr, 70), fill, .38, '', edge) + ln(barbs, barb, .16) + ln(beside(spine, 0, .02, .92), '#fbe8cf', .2);
  };
  return feather([[7.75, 2.05], [6.45, .15], [4.85, -1.5], [3.2, -2.35], [2.0, -2.05], [1.45, -1.05]], 1.15, '#f2a65a', '#b8692a', '#d68840', 3)
    + feather([[8.85, 2.0], [10.15, .25], [11.75, -1.0], [13.15, -1.2], [13.95, -.35], [13.9, .45]], 1.0, '#ec95a4', '#a8505f', '#cd7484', 7)
    + feather([[8.3, 2.0], [8.1, -1.0], [8.0, -3.7], [8.5, -5.6], [9.55, -6.2], [10.25, -5.55]], 1.3, '#ea7d33', '#a24a17', '#c9622a', 11)
    + `<ellipse class="day-fill" style="--tf:#e2bb52;--tw:.38" cx="8.3" cy="2.15" rx="1.3" ry="1.02"/>`
    + `<ellipse class="day-fill" style="--tf:#3fa69a;--tw:.22" cx="8.3" cy="2.15" rx=".72" ry=".56"/>`
    + dot(8.08, 1.96, .17, '#d9f2ee')
    + [0, 55, 118, 180, 236, 298].map((a) => dot(8.3 + 1.02 * Math.cos(a * D), 2.15 + .8 * Math.sin(a * D), .13, '#f4e3a8')).join('');
};

/* =============================== THE GUEST SHELF'S DAYS ===============================
   One object for each day GUEST_DAYS keeps, by the same rules as the records': it rests, hangs or
   leans where the real thing would. Each belongs with the Start writing finish beside it that day
   (js/anniversarycta.js) without repeating its drawing. Designed on scripts/ui/chance-guest-trinkets.html. */

/* ===================== Harry Styles: the slice ===================== */
// Watermelon Sugar: a wedge stood on its point behind the front die, rind up, with a bite gone
// from one cut side. Polar coordinates about the hidden point: r out along the slice, a in
// degrees either side of its middle.
const slice = () => {
  const P = (r, a) => [r * Math.sin(a * D), -r * Math.cos(a * D)], L = -28, R = 26.5;
  const bite = (r0, r1, r2, r3) => `L${pt(P(r0, R))}Q${pt(P(r0 - .25, 13.5))} ${pt(P(r1, 15.5))}Q${pt(P(r1 - .5, 8.5))} ${pt(P(r2, 11))}Q${pt(P(r2 - .9, 6))} ${pt(P(r3, R))}`;
  const wedge = (r) => `M0 0L${pt(P(r, L))}A${r} ${f(r * 1.03)} 0 0 1 ${pt(P(r, R))}${bite(8.35, 7.1, 5.7, 4.5)}Z`;
  const band = (r0, r1) => `M${pt(P(r0, L))}A${r0} ${r0} 0 0 1 ${pt(P(r0, R))}L${pt(P(r1, R))}A${r1} ${r1} 0 0 0 ${pt(P(r1, L))}Z`;
  const seed = (r, a, turn, k = 1) => { const [x, y] = P(r, a);
    return g(`translate(${f(x)} ${f(y)}) rotate(${turn}) scale(${k})`, tk('M0 .62C.42 .1 .5 -.3 .32 -.55C.16 -.74 -.16 -.74 -.32 -.55C-.5 -.3 -.42 .1 0 .62Z', '#2a1510', 0) + dot(-.1, -.3, .09, '#8b5a49')); };
  const fleck = [[8.9, -21], [8.2, -9], [9.1, 3], [8.8, 20], [6.6, -21], [6.4, -1], [5.2, -11], [4.4, 6], [9.3, -14]]
    .map(([r, a]) => `M${pt(P(r, a))}L${pt(P(r + .34, a + .6))}`).join('');
  const stripes = [-25, -19.5, -13, -7.5, -1, 5, 11.5, 17, 23].map((a, i) => `M${pt(P(11.4, a))}L${pt(P(10.92 - (i % 3) * .07, a + (i % 2 ? .9 : -.7)))}`).join('');
  return g('translate(16.4 11.4) rotate(25)',
    tk(wedge(11.5), '#e2506a', 0) + tk(band(11.5, 10.72), '#3d7a40', 0) + tk(band(10.75, 10.3), '#bcd48a', 0) + tk(band(10.32, 9.82), '#f3efd6', 0)
    + ln(stripes, '#24522c', .34) + ln(fleck, '#f39aa6', .2)
    + seed(8.1, -17, -20) + seed(8.5, -3.5, -2) + seed(8.75, 13, 16, .92) + seed(6.4, -11, -9, .95) + seed(6.9, 3.5, 7, .9)
    + tk(wedge(11.5), 'none', .55));
};

/* ===================== Olivia Rodrigo: the car keys ===================== */
// drivers license. Slung over the back die's shoulder by a violet wrist loop, in the mark's own frame so
// the key hangs straight down while the die is tilted. The loop lies along the top of the die; the
// ring at its end carries the key and a butterfly tag, each at the angle its own weight finds.
const keys = () => {
  // The wrist loop: one strap, out along the die and back again, both ends caught in the clasp.
  const loop = [[-.98, 7.7], [-.95, 6.2], [-.6, 4.7], [.45, 3.3], [2.3, 2.3], [4.7, 1.6], [7.2, 1.0], [9.3, .5], [10.75, -.15], [11.15, -1.2], [10.3, -1.95], [8.8, -1.75],
    [7.0, -1.1], [4.7, -.35], [2.3, .45], [.1, 1.45], [-1.35, 2.95], [-1.95, 4.8], [-1.75, 6.4], [-1.42, 7.7]];
  const strap = tk(tube(loop, () => .5, () => .5, 90), '#8d63c4', .36) + ln(beside(loop, 0, .06, .93, 90), '#dccaf3', .17, ' stroke-dasharray=".5 .38"');
  const clasp = tk('M-1.95 7.3L-.45 7.35L-.5 8.35Q-1.2 8.8 -1.9 8.3Z', '#c9ccd2', .34);
  const RING = 'M-1.2 8.3A1.5 1.55 0 1 1 -1.25 11.4A1.5 1.55 0 1 1 -1.2 8.3';
  const ring = ln(RING, 'currentColor', .84) + ln(RING, '#d3d6db', .4);
  // The key: a black moulded head with its own hole, and a cut steel blade.
  const blade = 'M-.66 4.1L-.7 9.5L-.1 10.4L.66 9.6L.66 8.8L.2 8.35L.66 7.9L.66 7.2L.3 6.85L.66 6.4L.66 5.7L.38 5.4L.66 5.1L.64 4.1Z';
  const key = g('translate(-.95 10.6) rotate(-5)',
    tk(blade, '#cfd2d8', .38) + ln('M-.2 4.5L-.22 9.2', '#8b9099', .2)
    + tk('M-1.2 -.35Q0 -.85 1.2 -.35Q1.95 .5 1.85 2.1Q1.75 3.5 1.05 4.25Q0 4.6 -1.05 4.25Q-1.8 3.4 -1.88 2.1Q-1.95 .5 -1.2 -.35Z', '#3b3444', .42)
    + dot(0, .5, .5, '#f4eddf', .22) + ln('M-1.35 1.1Q-1.5 2.2 -1.2 3.2', '#7d7389', .22)
    + dot(0, 2.1, .42, '#a47fd6') + dot(0, 3.25, .4, '#6c6377') + dot(-.1, 1.98, .1, '#efe5fa'));
  // The tag hangs off the outside of the ring, resting against the key's head.
  const tag = g('translate(-2.55 10.3) rotate(17) scale(1.12)',
    ln('M.1 -.4L.02 3.2', 'currentColor', .3) + g('translate(0 1.35)', tk('M-.1 2.05C-.6 1.0 -1.85 .5 -2.2 1.3C-2.45 2.1 -1.55 2.75 -.8 2.75C-1.7 2.95 -1.95 3.85 -1.35 4.25C-.7 4.5 -.2 3.65 0 2.95C.25 3.7 .85 4.4 1.4 4.1C1.9 3.65 1.6 2.9 .8 2.7C1.6 2.65 2.35 1.9 2.05 1.15C1.65 .5 .65 1.0 .1 2.05Z', '#c6a8ea', .36)
    + tk('M-.45 2.2C-.8 1.6 -1.5 1.3 -1.65 1.7C-1.75 2.1 -1.2 2.35 -.45 2.2ZM.5 2.15C.8 1.55 1.45 1.2 1.6 1.55C1.65 1.95 1.2 2.25 .5 2.15Z', '#efe3fb', 0)
    + ln('M0 1.75L.03 3.5', 'currentColor', .4)));
  return strap + clasp + key + tag + ring;
};

/* ===================== Hannah Montana: the wig ===================== */
// The best of both worlds: the back die has the wig on. In the die's frame, so it sits on it like a
// head; the fringe hangs over the face, one length falls down the left side and the other goes
// behind the front die.
const wig = () => {
  const hair = [[-.95, 16.7], [-1.75, 13.2], [-1.35, 8.8], [-.55, 4.6], [1.3, .9], [4.4, -1.25], [8.0, -1.85], [11.8, -1.4], [14.9, .55], [16.6, 4.4], [17.3, 8.8], [17.7, 13], [17.2, 16.9]];
  const inner = [[15.5, 16.2], [14.75, 12.6], [14.35, 8.8], [13.5, 5.95], [11.7, 6.15], [9.9, 5.75], [8.0, 6.05], [6.1, 5.7], [4.3, 6.1], [2.85, 6.0], [2.05, 9.0], [1.75, 13.0], [.95, 16.0]];
  const d = `M${pt(hair[0])}${cr(hair)}L${pt(inner[0])}${cr(inner)}L.5 17.3L.05 16.5L-.55 17.9Z`;
  const lock = (pts, c, w) => ln(smooth(pts, false), c, w);
  const dark = [[[7.6, -1.4], [4.6, -.2], [2.2, 3.0], [1.1, 7.6], [.45, 12.2], [.1, 15.6]], [[7.0, -.9], [4.3, .9], [3.0, 3.4], [2.4, 5.6]], [[1.9, 1.4], [.1, 5.2], [-.55, 10], [-.55, 14.8]],
    [[8.7, -1.5], [11.9, -.1], [14.3, 3.1], [15.5, 7.6], [16.0, 12]], [[9.2, -.9], [11.9, .9], [13.2, 3.3], [13.9, 5.9]],
    [[7.9, -1.0], [6.9, 1.6], [6.2, 5.2]], [[8.3, -1.0], [9.3, 1.7], [9.9, 5.3]], [[7.7, .2], [5.6, 2.5], [4.6, 5.6]], [[8.7, .2], [10.9, 2.6], [11.7, 5.6]]];
  const lit = [[[5.8, -.7], [3.0, 1.5], [1.6, 5.0], [.9, 9.4]], [[10.6, -.75], [13.4, 1.6], [14.9, 5.4]], [[8.05, .5], [7.7, 3.0], [7.75, 5.4]], [[6.9, 1.2], [5.5, 3.6], [5.2, 5.3]], [[9.8, 1.3], [10.7, 3.4], [10.9, 5.4]], [[-.3, 7.2], [-.6, 10.6], [-.55, 13.6]]];
  return tk(d, '#eec25c', .5) + dark.map((q, i) => lock(q, '#b27f2c', i % 2 ? .22 : .28)).join('') + lit.map((q) => lock(q, '#fdeab0', .34)).join('');
};
// The two lights still on her, in the empty corner.
const spotlit = () => twinkle(20.6, 3.0, 2.3, 1.55, -8, '#f0cd5e', .3, .27) + twinkle(24.6, -.4, 1.05, .74, 6, '#f0cd5e', .24, .28) + twinkle(24.9, 6.7, .7, .5, -5, '#f0cd5e', .2, .3);

/* ===================== Sabrina Carpenter: the espresso ===================== */
// Set down on the back die, in its frame: a baby-blue cup on its saucer, crema on top, the
// lipstick left on the side of it and the steam still coming off.
const espresso = () => {
  const LIP = 'M-9 .2C-6.4 -1.4 -4.6 -4.2 -2.4 -4.4C-1.2 -4.5 -.5 -3.6 0 -3C.5 -3.6 1.2 -4.5 2.4 -4.4C4.6 -4.2 6.4 -1.4 9 .2C6 .6 3 .2 0 .5C-3 .2 -6 .6 -9 .2ZM-9 .6C-6 1 -3 .9 0 1.1C3 .9 6 1 9 .6C7 3.6 4.4 5.2 0 5.3C-4.4 5.2 -7 3.6 -9 .6Z';
  const oval = (x, y, rx, ry, fill, w) => `<ellipse class="day-fill" style="--tf:${fill};--tw:${w}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
  const wisp = (pts, w) => tk(tube(pts, (s) => w * Math.sin(Math.PI * Math.min(1, s * .94 + .06)), (s) => w * Math.sin(Math.PI * Math.min(1, s * .94 + .06)), 30), '#fffaf1', .24, '', '#8a6a55');
  return wisp([[7.2, -4.4], [6.55, -5.5], [7.35, -6.6], [6.75, -7.8], [7.2, -8.7]], .34) + wisp([[9.3, -4.3], [9.95, -5.3], [9.2, -6.3], [9.8, -7.3], [9.5, -8.0]], .3)
    + oval(8.35, 1.3, 5.3, 1.12, '#f9f2e6', .45) + ln('M4.5 1.45Q8.3 2.35 12.2 1.42', '#cbbba4', .22)
    + oval(8.3, .95, 2.3, .42, '#cbbba4', 0)
    + ln('M11.35 -2.35C13.9 -3.2 14.6 -.35 10.7 -.05', 'currentColor', 1.35) + ln('M11.35 -2.35C13.9 -3.2 14.6 -.35 10.7 -.05', '#a9cddb', .62)
    + tk('M4.7 -3.35C4.75 -1.1 5.75 .85 6.95 1.1Q8.3 1.35 9.65 1.1C10.85 .85 11.85 -1.1 11.9 -3.35Z', '#a9cddb', .45)
    + tk('M10.4 -2.3C10.3 -.9 9.8 .3 9.2 .85C10.4 .55 11.2 -1 11.35 -2.5Z', '#82aebf', 0)
    + ln('M5.35 -2.1Q5.65 -.65 6.35 .15', '#e6f3f7', .34)
    + oval(8.3, -3.35, 3.6, .88, '#f9f2e6', .42) + oval(8.3, -3.22, 2.95, .6, '#6b3617', 0) + oval(8.15, -3.2, 2.35, .4, '#c98a4b', 0) + oval(7.6, -3.26, .9, .15, '#e7b983', 0)
    + g('translate(7.95 -.95) rotate(-9) scale(.185)', `<path class="day-fill" style="--tf:#c02f40;--tw:0" d="${LIP}"/>`);
};

/* ===================== Ariana Grande: petal ===================== */
// A black-and-white daisy, like the record, leaning in behind the front die and turned a little
// away, so its far petals are shorter. It is letting go of them: there is a gap in the ring, one
// is on its way down and two have already landed at the foot of the dice.
const PETAL_GREYS = ['#fdfcfa', '#eceded', '#f6f5f3', '#dedfe2'];
const loosePetal = (x, y, turn, k, fill) => g(`translate(${x} ${y}) rotate(${turn}) scale(${k})`,
  tk('M0 1.7C-.75 1.2 -1.2 .1 -1.05 -.85C-.92 -1.6 -.4 -1.85 -.05 -1.45C.3 -1.9 .95 -1.6 1.05 -.8C1.15 .15 .7 1.25 0 1.7Z', fill, .36 / k) + ln('M0 1.3Q.16 .1 -.02 -.95M.3 .7Q.5 0 .45 -.6', '#9b9da3', .17 / k));
const daisy = () => {
  const r = rng(817), n = 12, C = [20.6, 2.2];
  const stem = [[20.2, 3.4], [19.6, 6.2], [18.6, 9.2], [17.4, 12.4]];
  let back = '', front = '';
  for (let i = 0; i < n; i++) {
    if (i === 3) continue;   // the one on its way down
    const a = i / n * 360 + (r() - .5) * 11, L = 5.0 + (r() - .5) * .6, W = 1.16 + r() * .2, bend = (r() - .5) * .5;
    const d = smooth([[-.3, -.9], [-W * .8, -L * .45], [-W + bend, -L * .8], [-.5 + bend, -L], [bend + .03, -L * .965], [.55 + bend, -L * .99], [W + bend, -L * .77], [W * .82, -L * .42], [.3, -.9]]);
    const p = g(`rotate(${f(a)})`, tk(d, PETAL_GREYS[i % 4], .36) + ln(`M-.2 -1.8Q${f(bend * .4 - .25)} ${f(-L * .5)} ${f(bend - .25)} ${f(-L * .76)}M.28 -1.8Q${f(bend * .4 + .3)} ${f(-L * .45)} ${f(bend + .34)} ${f(-L * .64)}`, '#b9bbc0', .15));
    if (i % 2) back += p; else front += p;
  }
  let florets = '';
  for (let i = 0; i < 26; i++) { const q = Math.sqrt((i + .5) / 26) * 1.2, a = i * 2.39996; florets += dot(q * Math.cos(a), q * Math.sin(a), .13, i % 3 ? '#77787d' : '#a5a6ab'); }
  return tk(tube(stem, () => .3, () => .3, 20), '#5c5f61', .32)
    + g(`translate(${C[0]} ${C[1]}) rotate(-24) scale(1 .86)`, back + front + dot(0, 0, 1.5, '#3d3e42', .34) + florets);
};
const fallen = () => loosePetal(27.3, 9.6, 62, 1.12, '#f6f5f3') + loosePetal(1.5, 20.2, -56, 1.25, '#fdfcfa') + loosePetal(6.0, 23.2, 74, 1.05, '#e4e5e7');

/* ===================== Beyoncé: honey, and the bee ===================== */
// Honey run over the top of the back die, in its frame, the drips each let go at their own time.
const honey = () => {
  const top = [[2.05, 5.0], [1.75, 3.4], [2.7, 1.65], [5.0, .95], [8.2, .75], [11.4, .95], [14.2, 1.6], [15.5, 3.4], [15.35, 5.2]];
  const under = [[14.7, 6.7], [13.75, 6.85], [13.05, 5.5], [11.7, 4.35], [10.75, 4.2], [10.25, 5.0], [9.6, 5.25], [9.1, 4.5], [8.0, 3.95], [6.7, 4.2], [6.05, 5.6], [5.95, 8.4], [5.65, 10.1], [4.75, 10.75], [3.9, 10.05], [3.85, 8.3], [3.8, 6.2], [3.2, 5.2]];
  return tk(smooth([...top, ...under]), '#e79d1f', .45, '', '#6e3d06')
    + ln('M2.75 3.3Q3.3 2.3 5.1 1.85M6.3 1.65Q7.1 1.55 7.8 1.55', '#fdebb0', .46) + ln('M4.35 7.3Q4.3 8.5 4.45 9.4', '#fdebb0', .4) + ln('M13.5 4.6L13.75 5.5', '#fdebb0', .32)
    + ln('M5.45 9.9Q5.1 10.35 4.6 10.25M14.8 5.4Q14.7 6.1 14.2 6.35M8.7 3.55Q11 3.3 13.6 4.0', '#b56a0c', .28)
    + tk(smooth([[4.0, 17.3], [3.4, 18.4], [4.0, 19.15], [4.65, 18.4]]), '#e79d1f', .32, '', '#6e3d06');
};
// The bee, having found it: hovering over the front die, with the loop it flew in on.
const bee = () => {
  const body = smooth([[-3.05, .1], [-2.5, -.85], [-1.2, -1.32], [.1, -1.1], [.65, -.2], [.4, .75], [-.7, 1.2], [-2.2, 1.0]]);
  const wing = (pts, c) => tk(smooth(pts), '#eef4f6', .3) + ln(c, '#a7b8c0', .15);
  return ln('M15.0 -.6C16.3 -2.6 18.6 -3.3 19.6 -2.1C20.5 -.9 19.2 .3 18.3 -.5C17.4 -1.5 19.6 -3.4 21.7 -1.6C22.4 -1 22.7 -.2 22.7 .5', 'currentColor', .3, ' stroke-dasharray=".55 .75"')
    + g('translate(21.6 4.1) rotate(24) scale(1.12)',
      wing([[.35, -.9], [.9, -2.6], [2.0, -3.7], [2.75, -3.3], [2.5, -2.1], [1.35, -.95]], 'M.7 -1.3L2.1 -3')
      + ln('M.5 .9L.2 1.9L-.25 2.2M1.0 .95L1.0 1.95L.65 2.35M1.5 .8L1.85 1.7L1.65 2.15', 'currentColor', .26)
      + tk(body, '#f0b430', .4)
      + tk('M-2.55 -.8Q-1.95 .1 -2.3 1.0Q-1.95 1.12 -1.6 1.16Q-1.25 .05 -1.8 -1.15Q-2.2 -1.05 -2.55 -.8ZM-1.15 -1.33Q-.55 -.05 -.95 1.2Q-.6 1.22 -.25 1.12Q.1 -.1 -.45 -1.25Q-.8 -1.35 -1.15 -1.33Z', '#2f2a24', 0)
      + ln('M-3.05 .1L-3.55 .22', 'currentColor', .3)
      + tk(smooth([[.25, -.85], [1.1, -1.2], [1.85, -.75], [1.95, .15], [1.35, .9], [.45, .8], [.1, 0]]), '#c98a2a', .36) + ln('M.6 -.6L.45 -.25M1.05 -.8L.95 -.4M1.5 -.55L1.35 -.15M.7 .2L.6 .5M1.25 .25L1.1 .6', '#f6d27a', .18)
      + dot(2.55, .1, .78, '#2f2a24', .3) + dot(2.8, -.1, .22, '#f4eddf')
      + ln('M2.85 -.55Q3.3 -1.3 3.95 -1.35M3.15 -.3Q3.8 -.8 4.35 -.6', 'currentColor', .24)
      + wing([[.75, -1.0], [-.05, -2.7], [-.35, -4.0], [.45, -4.4], [1.35, -3.5], [1.35, -1.9]], 'M.85 -1.4L.45 -3.7M.9 -1.5L1.0 -3'));
};

/* ===================== Wicked: the hat, and the bubble ===================== */
// Elphaba's hat put down on the back die, in its frame: a brim wider than the die and a cone that
// has been sat on once or twice, bent at the point. Glinda is the bubble in the corner.
const witchHat = () => {
  const brim = smooth([[1.0, 1.75], [2.1, .65], [4.8, .1], [8.3, -.1], [11.9, .15], [14.6, .85], [15.6, 1.95], [14.0, 2.6], [11.2, 2.75], [8.0, 3.05], [4.6, 2.8], [2.2, 2.55]]);
  const L = [[4.35, 1.05], [5.0, -.75], [5.25, -2.4], [6.3, -4.3], [6.75, -5.9], [8.0, -7.35], [9.9, -7.95], [11.7, -7.3], [12.75, -5.9]];
  const R = [[11.4, -6.4], [10.15, -6.1], [9.75, -5.0], [10.35, -3.8], [10.15, -2.5], [11.05, -.95], [12.0, 1.05]];
  const cone = `M${pt(L[0])}${cr(L)}${cr([L.at(-1), ...R])}Q8.2 2.25 4.35 1.05Z`;
  return tk(brim, '#3a3b43', .42) + ln('M2.4 1.35Q4 .75 5.0 .62M12.6 .7Q14.0 .98 14.6 1.6', '#777a85', .3)
    + tk(cone, '#3a3b43', .42)
    + tk(smooth([[5.2, .95], [5.7, -.9], [6.0, -2.4], [6.95, -4.2], [7.4, -5.7], [8.4, -6.8], [7.55, -5.3], [7.35, -3.8], [6.7, -2.2], [6.65, -.6], [6.3, 1.2]]), '#676a75', 0)
    + ln('M5.35 -2.35Q7.2 -1.7 8.7 -2.1M10.2 -2.6Q9.3 -1.85 8.0 -1.75M6.4 -4.3Q8.0 -3.7 9.1 -4.1M9.85 -5.0Q9.0 -4.75 8.3 -5.0M7.2 -6.35Q8.5 -5.9 9.6 -6.35', '#17181c', .34)
    + ln('M4.75 -.15Q8.2 1.0 11.55 -.1M4.45 .65Q8.2 1.85 11.9 .7', '#17181c', .3) + ln('M5.6 .5Q7.6 .98 9.4 .85', '#777a85', .24);
};
const bubble = () => `<circle class="day-fill" style="--tf:#f3b6d2;--tw:.36;--tc:#a8517b" cx="20.7" cy="2.7" r="2.75" fill-opacity=".8"/>`
  + tk(smooth([[22.9, 2.2], [22.6, 3.9], [21.2, 4.95], [19.6, 4.8], [21.3, 4.2]]), '#e58ab5', 0) + ln('M18.75 2.4A2.05 2.05 0 0 1 20.3 .75', '#fffafc', .5) + dot(21.5, .95, .2, '#fffafc')
  + `<circle class="day-fill" style="--tf:#f3b6d2;--tw:.28;--tc:#a8517b" cx="24.7" cy="-.9" r=".95" fill-opacity=".8"/>` + ln('M24.05 -1.05A.7 .7 0 0 1 24.6 -1.58', '#fffafc', .26)
  + `<circle class="day-fill" style="--tf:#f3b6d2;--tw:.24;--tc:#a8517b" cx="24.9" cy="5.6" r=".55" fill-opacity=".8"/>`;

/* ===================== Miley Cyrus: the wrecking ball ===================== */
// Come in off the top of the card on its chain and hit the back die: the ball hangs still, and the
// cracks it made are in the die's own rock, so they go with the die when it is thrown.
const ball = () => {
  const C = [18.15, 3.5], R = 3.45, top = [21.3, -9.3];   // the card's edge is y -9.4
  const dx = top[0] - C[0], dy = top[1] - C[1], len = Math.hypot(dx, dy), tilt = Math.atan2(dx, -dy) / D;
  // Links alternate face on and edge on, as a chain hangs. The last is edge on and runs out over the
  // card's border in the border's own colour (cream at night), so it reads as passing behind it at
  // every stamp size.
  const n = 9, step = (len - R - 1.0) / n;
  let links = ln(`M0 ${f(-len - .1)}L0 ${f(-len - 1.5)}`, 'var(--ink)', .72);
  for (let k = 0; k < n; k++) { const y = -R - .8 - k * step, link = `M0 ${f(y)}C-.72 ${f(y)} -.72 ${f(y - 1.45)} 0 ${f(y - 1.45)}C.72 ${f(y - 1.45)} .72 ${f(y)} 0 ${f(y)}`;
    links += k % 2 ? ln(link, 'currentColor', .56) + ln(link, '#8e939c', .26)
      : `<rect class="day-fill" style="--tf:#8e939c;--tw:.24" x="-.24" y="${f(y - step - .3)}" width=".48" height="${f(step + .5)}" rx=".24"/>`; }
  return g(`translate(${C[0]} ${C[1]}) rotate(${f(tilt)})`, links + tk(`M-.95 ${f(-R + .35)}L-.7 ${f(-R - .95)}Q0 ${f(-R - 1.3)} .7 ${f(-R - .95)}L.95 ${f(-R + .35)}Z`, '#5b6069', .36))
    + dot(C[0], C[1], R, '#565b64', .5)
    + tk(smooth([[21.0, 2.0], [21.25, 4.0], [20.2, 5.8], [18.2, 6.6], [16.2, 6.1], [18.6, 5.5], [20.2, 4.0]]), '#3a3e46', 0)
    + tk(smooth([[16.0, 2.6], [16.7, 1.35], [17.9, .85], [18.1, 1.35], [17.1, 1.95], [16.5, 2.9]]), '#a9aeb7', 0) + dot(16.1, 3.65, .2, '#a9aeb7')
    + ln('M18.7 2.6L19.5 3.0M17.1 4.4L17.6 5.1M19.6 1.5L20.0 2.0', '#7d828c', .2);
};
const cracks = () => ln('M13.6 4.1L12.3 4.5L11.4 3.75L9.9 4.15L8.9 3.4M12.3 4.5L11.5 5.8L11.75 6.95L10.8 7.9M11.5 5.8L10.0 6.0M12.9 3.7L12.0 2.9L10.9 3.0', 'currentColor', .42)
  + ln('M9.9 4.15L9.4 5.0L8.6 5.1', 'currentColor', .28);
// What came off it.
const chips = () => [[13.9, -1.4, .74, 20], [12.0, -2.7, .5, 70], [14.6, -3.9, .42, -20], [10.4, -1.7, .34, 45]].map(([x, y, s, a]) =>
  g(`translate(${x} ${y}) rotate(${a}) scale(${s})`, tk('M-1 -.3L-.2 -1L.95 -.45L.7 .75L-.5 .9Z', '#cdbfa4', .3 / s))).join('');

/* ===================== Billie Eilish: the spider ===================== */
// A web spun in the notch where the back die's foot meets the front one's side, and the spider let
// down from it on one thread. In the back die's rock; the front die covers its own end of the web.
const spider = () => {
  const O = [9.9, 15.55];
  const spokes = [[4.9, 16.65], [5.2, 18.4], [6.7, 19.65], [8.9, 20.7]];
  const on = (i, t) => [O[0] + (spokes[i][0] - O[0]) * t, O[1] + (spokes[i][1] - O[1]) * t];
  let web = spokes.map((s) => `M${pt(O)}L${pt(s)}`).join('');
  for (const t of [.42, .6, .8, 1]) for (let i = 0; i < 3; i++) { const a = on(i, t - (t < 1 && i % 2) * .02), b = on(i + 1, t - (t < 1 && (i + 1) % 2) * .02), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    web += `M${pt(a)}Q${pt([m[0] + (O[0] - m[0]) * .17, m[1] + (O[1] - m[1]) * .17])} ${pt(b)}`; }
  const legs = 'M-.8 -.9Q-2.5 -3.0 -3.2 -1.3L-3.75 .35M-.95 -.5Q-3.0 -1.5 -3.75 .1L-4.2 1.9M-.95 -.05Q-2.8 .3 -3.2 1.8L-3.3 3.4M-.75 .3Q-1.9 1.4 -2.0 2.9L-1.65 4.3'
    + 'M.8 -.9Q2.3 -3.2 3.2 -1.6L3.9 0M.95 -.5Q3.1 -1.3 3.7 .35L4.0 2.1M.95 -.05Q2.7 .45 3.0 2.0L2.95 3.55M.75 .3Q1.7 1.5 1.75 3.0L1.35 4.25';
  const S = [2.85, 21.9];
  return ln(web, '#4c514a', .2) + ln(`M2.95 14.9L${pt([S[0], S[1] - 1.2])}`, '#4c514a', .26)
    + g(`translate(${S[0]} ${S[1]}) rotate(4) scale(.94)`, ln(legs, '#20241f', .44)
      + tk(smooth([[0, .3], [1.15, .75], [1.55, 1.95], [1.0, 3.1], [0, 3.5], [-1.05, 3.05], [-1.55, 1.9], [-1.1, .7]]), '#262b25', .3)
      + tk(smooth([[0, 1.1], [.42, 1.65], [.1, 2.05], [.48, 2.75], [-.45, 2.75], [-.1, 2.05], [-.45, 1.65]]), '#a9cc2c', 0)
      + ln('M-1.0 1.35Q-1.2 1.9 -1.0 2.4', '#6d7568', .22)
      + dot(0, -.45, 1.02, '#262b25', .3) + dot(-.38, -.85, .2, '#c5e64a') + dot(.36, -.87, .2, '#c5e64a'));
};

/* ===================== Christmas Day: the Santa hat ===================== */
// Pulled down over the top of the back die, in its frame, in the felt and fur of the hat on the
// title's S (.mast-hat, styles.css). The point has flopped over and hangs off the side by its bobble.
const santaHat = () => {
  // Fur: a closed run of uneven tufts round a shape given by its angle.
  const fur = (n, seed, shape) => { const r = rng(seed), pts = [];
    for (let i = 0; i < n; i++) for (const k of [1, .87]) pts.push(shape((i + (k < 1 ? .5 : 0) + (r() - .5) * .22) / n * 2 * Math.PI, k + (r() - .5) * .05));
    return smooth(pts); };
  // The band bows with the die's face: a long flat roll, deeper than the die is wide.
  const band = fur(22, 1225, (a, k) => { const c = Math.cos(a), q = Math.sin(a), x = Math.sign(c) * Math.pow(Math.abs(c), .55);
    return [8.2 + x * (7.05 + k * .25), 1.75 + .28 * (1 - x * x) + Math.sign(q) * Math.pow(Math.abs(q), .7) * (1.75 * k)]; });
  const bobble = fur(10, 24, (a, k) => [16.75 + Math.cos(a) * 2.05 * k, .75 + Math.sin(a) * 1.95 * k]);
  const felt = 'M2.2 1.4C2.3 -1.6 4.0 -5.0 7.0 -6.5C9.9 -7.8 13.2 -6.5 15.2 -4.0C16.5 -2.4 17.4 -.9 17.5 .4L15.7 .7C15.1 -.8 14.0 -2.0 12.7 -2.5C13.5 -1.3 14.0 .1 14.1 1.4Z';
  return tk(felt, '#b3262b', .45)
    // The inside of the flop, and the folds it pulls out of the crown.
    + tk('M12.7 -2.5C14.0 -2.0 15.1 -.8 15.7 .7L16.5 .55C15.9 -1.6 14.3 -3.5 12.0 -4.0C10.8 -4.2 9.8 -3.9 9.3 -3.4C10.6 -3.6 11.8 -3.2 12.7 -2.5Z', '#861a21', 0)
    + tk('M14.1 1.4C14.0 .1 13.5 -1.3 12.7 -2.5C12.2 -2.9 11.6 -3.1 11.1 -3.2C12.0 -1.8 12.3 -.2 12.2 1.4Z', '#861a21', 0)
    + ln('M4.3 -.4C4.7 -2.2 5.8 -3.9 7.3 -4.9M7.2 -.3C7.3 -1.4 7.8 -2.4 8.5 -3.1', '#861a21', .36)
    + ln('M5.6 -4.6C6.6 -5.6 8.0 -6.1 9.4 -6.1', '#d4565a', .5)
    + tk(band, '#fbfcfd', .45) + tk('M1.95 2.0Q8.2 3.2 14.45 2.0Q14.2 2.7 13.2 2.85Q8.2 3.5 3.2 2.85Q2.2 2.7 1.95 2.0Z', '#d3dce6', 0)
    + ln('M3.3 1.0Q3.8 .7 4.3 .95M6.6 1.35Q7.1 1.0 7.7 1.3M10.4 .95Q10.9 .7 11.5 1.0M12.9 1.5Q13.3 1.25 13.7 1.5M5.0 2.1Q5.5 1.85 6.0 2.1M9.0 2.2Q9.6 1.95 10.1 2.2', '#b9c6d4', .22)
    + tk(bobble, '#fbfcfd', .45) + tk('M15.45 1.3Q17.0 2.1 18.2 .85Q17.95 1.9 16.8 2.1Q15.8 2.1 15.45 1.3Z', '#d3dce6', 0)
    + ln('M15.9 .1Q16.3 -.3 16.8 0M17.2 .8Q17.6 .5 18.0 .75', '#b9c6d4', .22);
};

/* ---- the records by masthead ink slug, the guests by GUEST_DAYS id, and Christmas ---- */
const DRAW = {
  debut: ['between', guitar], fearless: ['top', glitter], speaknow: ['back', crown], red: ['backrock', scarf],
  nineteen89: ['behind', polaroid], reputation: ['backrock', snake], lover: ['frontrock', butterfly], folklore: ['between', mushrooms],
  evermore: ['backrock', ivy], midnights: ['top', moon], poets: ['frontrock', quill], showgirl: ['back', plume],
  'harry-styles': ['between', slice], 'olivia-rodrigo': ['backrock', keys], 'hannah-montana': ['back', wig, 'top', spotlit],
  'sabrina-carpenter': ['back', espresso], 'ariana-grande': ['between', daisy, 'top', fallen], beyonce: ['back', honey, 'top', bee],
  'wicked-soundtrack': ['back', witchHat, 'top', bubble], 'miley-cyrus': ['backrock', cracks, 'between', () => chips() + ball()],
  'billie-eilish': ['backrock', spider], christmas: ['back', santaHat],
};
const made = {};
// The day's drawing as its pieces, [{ at, svg }], for a record's ink slug, a guest's id or "christmas"; empty for
// any other day. Most are one piece. A drawing is two when part of it rides a die and part does not.
export function dayTrinket(slug) {
  const d = DRAW[slug];
  if (!d) return [];
  return made[slug] ||= d.flatMap((at, i) => i % 2 ? [] : [{ at, svg: d[i + 1]() }]);
}
