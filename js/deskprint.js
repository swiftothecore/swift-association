// The print on the desk (skill: desk-print). Two things that hold no state of their own, so that
// app.js can keep everything stored: the daily deck, and the crushed sheet's drawing.

import { mulberry32, dailySeed } from "./util.js";
import { SHEET } from "./crumple.js";

/* ---------- The daily deck ----------
   Which print comes out today. The rule the whole thing answers to: two notebooks holding the
   same set of prints always show the same one on the same date, with nothing stored and nothing
   online, so this is a pure function of the date and the SET. The ids are sorted before they are
   used, which is what makes the order they were earned in, and the order of POLAROIDS, irrelevant.

   It deals, rather than rolls. A fresh roll each day is the honest meaning of "random" and it is
   worse in every way a player can see: with five prints the same one comes back the next morning
   one day in five, and a print can go missing for sixty-eight days. So each lap of the set is a
   fresh shuffle dealt out one a day, and every print gets exactly the same number of days.

   A plain reshuffle can hand back the print that closed the last lap, so the first third of a lap
   may not hold anything from the last third of the lap before. The swaps that enforce that only
   touch a lap's front and middle, so a lap's tail is always its raw shuffle, and the rule never
   has to look further back than one lap: there is no chain, and any day can be worked out alone.
   Twenty years of this, over 120 random sets of each size: never back to back, shortest gap 2, 4
   and 9 days for 5, 11 and 24 prints, longest wait 9, 21 and 47. */
const seedOf = (text) => mulberry32(dailySeed(text))() * 4294967296 | 0;
function dealtLap(ids, seed) {
  const lap = ids.slice(), roll = mulberry32(seed);
  for (let i = lap.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [lap[i], lap[j]] = [lap[j], lap[i]];
  }
  return lap;
}
export function dealPrint(owned, dateKey) {
  if (!owned.length) return null;
  const ids = owned.slice().sort(), n = ids.length, set = ids.join(",");
  const day = Math.floor(Date.UTC(+dateKey.slice(0, 4), +dateKey.slice(5, 7) - 1, +dateKey.slice(8, 10)) / 864e5);
  const lap = Math.floor(day / n), hold = Math.floor(n / 3);
  const hand = dealtLap(ids, seedOf(`desk|${set}|${lap}`));
  const tail = new Set(dealtLap(ids, seedOf(`desk|${set}|${lap - 1}`)).slice(n - hold));
  for (let i = 0; i < hold; i++) {
    if (!tail.has(hand[i])) continue;
    for (let j = hold; j < n - hold; j++) if (!tail.has(hand[j])) { [hand[i], hand[j]] = [hand[j], hand[i]]; break; }
  }
  return hand[((day % n) + n) % n];
}

/* ---------- The sheet ----------
   js/crumple.js is a real sheet with a polaroid's proportions, crushed in a simulation, and every
   keyframe of that crush. Run backwards it is the print opening, and every facet is a flat piece of
   the same print, which is what no hand-placed drawing could do. A ball of paper never moves by
   itself, so nothing here wiggles it: the only motion is t, which runs crushed (0) to flat (1). */
const unpack = (text) => {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  return new Int16Array(bytes.buffer);
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const smooth = (v) => v * v * (3 - 2 * v);
const qmat = ([w, x, y, z]) => [
  1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
  2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
  2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y),
];
function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], c = b;
  if (d < 0) { d = -d; c = b.map((v) => -v); }
  if (d > 0.9995) { const m = a.map((v, i) => v + (c[i] - v) * t), l = Math.hypot(...m); return m.map((v) => v / l); }
  const th = Math.acos(d), s = Math.sin(th), p = Math.sin((1 - t) * th) / s, q = Math.sin(t * th) / s;
  return a.map((v, i) => v * p + c[i] * q);
}

let unpacked = null;
function sheet() {
  if (unpacked) return unpacked;
  const { W, H, B, PH, q } = SHEET;
  const raw = unpack(SHEET.pts), pts = [];
  for (let i = 0; i < raw.length; i += 2) pts.push([raw[i] / 50, raw[i + 1] / 50]);
  const rawT = new Uint16Array(unpack(SHEET.tris).buffer), tris = [];
  for (let i = 0; i < rawT.length; i += 3) tris.push([rawT[i], rawT[i + 1], rawT[i + 2]]);
  const keys = SHEET.keys.map((k) => Float64Array.from(unpack(k), (v) => v / 50));
  const last = keys[keys.length - 1];
  const normal = ([a, b, c]) => {
    const ux = last[b * 3] - last[a * 3], uy = last[b * 3 + 1] - last[a * 3 + 1], uz = last[b * 3 + 2] - last[a * 3 + 2];
    const vx = last[c * 3] - last[a * 3], vy = last[c * 3 + 1] - last[a * 3 + 1], vz = last[c * 3 + 2] - last[a * 3 + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n) || 1;
    return n.map((v) => v / l);
  };
  const film = (t) => {
    const u = (pts[t[0]][0] + pts[t[1]][0] + pts[t[2]][0]) / 3, v = (pts[t[0]][1] + pts[t[1]][1] + pts[t[2]][1]) / 3;
    return u > B && u < B + PH && v > B && v < B + PH;
  };
  // Where a crease crosses the film the emulsion splits and the white shows through, the one mark
  // a crushed PHOTOGRAPH has that crushed paper does not. Kept per facet, so a split paints in
  // depth order with the film it sits on.
  const edges = new Map();
  tris.forEach((t, id) => {
    for (let k = 0; k < 3; k++) {
      const a = t[k], b = t[(k + 1) % 3], key = a < b ? a + "," + b : b + "," + a;
      (edges.get(key) || edges.set(key, []).get(key)).push(id);
    }
  });
  const cracks = tris.map(() => []), lines = [];
  for (const [key, list] of edges) {
    if (list.length !== 2) continue;
    const na = normal(tris[list[0]]), nb = normal(tris[list[1]]);
    const cos = na[0] * nb[0] + na[1] * nb[1] + na[2] * nb[2];
    const [u, v] = key.split(",").map(Number);
    if (cos < 0.55) lines.push({ u, v, s: Math.min(1, (0.55 - cos) / 0.9) });
    if (cos > 0.8 || !film(tris[list[0]]) || !film(tris[list[1]])) continue;
    const crack = { u, v, a: list[0], b: list[1] };
    cracks[list[0]].push(crack); cracks[list[1]].push(crack);
  }
  // How far the crushed lump reaches under its chosen view, which fixes its size on the desk.
  const R = qmat(q), n = last.length / 3;
  let mx = 0, my = 0, mz = 0, ext = 1;
  for (let v = 0; v < n; v++) { mx += last[v * 3]; my += last[v * 3 + 1]; mz += last[v * 3 + 2]; }
  mx /= n; my /= n; mz /= n;
  for (let v = 0; v < n; v++) {
    const a = last[v * 3] - mx, b = last[v * 3 + 1] - my, c = last[v * 3 + 2] - mz;
    ext = Math.max(ext, Math.abs(R[0] * a + R[1] * b + R[2] * c), Math.abs(R[3] * a + R[4] * b + R[5] * c));
  }
  // For the light: the facets round each point, each facet's share of the cut edge, and which are film.
  const near = pts.map(() => []), rim = tris.map(() => []), photo = tris.map(film);
  tris.forEach((t, id) => t.forEach((v) => near[v].push(id)));
  for (const [key, list] of edges) if (list.length === 1) rim[list[0]].push(key.split(",").map(Number));
  unpacked = { W, H, B, PH, q, pts, tris, keys, cracks, lines, ext, last, normal, near, rim, photo };
  return unpacked;
}

// The sheet's own face on a canvas: the real print, its caption and however much of the grey-green
// film is still over it. Every facet on the desk is a piece of this, which is how the ball
// can be the actual photo and open into the real print with nothing swapped. The drain of colour
// is a composite rather than canvas `filter`, which Safari does not have.
const PX = 6;   // canvas pixels per millimetre of print
const images = new Map();
function printImage(art) {
  if (!images.has(art)) images.set(art, new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = fail;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(art.replace("<svg ", '<svg width="520" height="520" '));
  }));
  return images.get(art);
}
async function faceTexture({ art, name, sub, level, w = 214 }) {
  const m = sheet(), c = document.createElement("canvas");
  c.width = m.W * PX; c.height = m.H * PX;
  const x = c.getContext("2d", { willReadFrequently: true }), B = m.B * PX, P = m.PH * PX;
  x.fillStyle = "#f7f2e5"; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#0c0a07"; x.fillRect(B, B, P, P);
  if (art && level > 0) {
    x.drawImage(await printImage(art), B, B, P, P);
    if (level < 1) {
      x.globalCompositeOperation = "saturation";
      x.globalAlpha = 1 - level * level;
      x.fillStyle = "#808080"; x.fillRect(B, B, P, P);
      x.globalCompositeOperation = "source-over";
    }
  }
  x.globalAlpha = Math.pow(1 - level, 1.3);
  x.fillStyle = "#56625b"; x.fillRect(B, B, P, P);
  x.globalAlpha = 1;
  x.strokeStyle = "#cfc6b0"; x.lineWidth = 1.5; x.strokeRect(B, B, P, P);
  if (art && level > 0) {
    const mid = c.width / 2, lip = (m.B + m.PH) * PX;
    // The finished print's own two sizes (15px and 10.5px, .di-print in styles.css), its inks, and where its lip sets
    // them, so the writing holds still when the real print takes over. `w` is how wide that print is.
    const css = c.width / w, mark = lip + (w * 0.13635 - 1) * css;   // the middle of the lip's box, 2px over and 4px under
    try { await document.fonts.load(`600 ${15 * css}px Caveat`); } catch (e) { /* the fallback hand will do */ }
    x.textAlign = "center"; x.globalAlpha = Math.min(1, level * 1.6);
    x.fillStyle = "#403a2e"; x.font = `600 ${15 * css}px Caveat, cursive`;
    x.fillText(name, mid, mark + (sub ? -0.8 : 5) * css, c.width - 8 * PX);
    if (sub) { x.fillStyle = "#5e5649"; x.font = `500 ${10.5 * css}px Caveat, cursive`; x.fillText(sub, mid, mark + 11.3 * css, c.width - 8 * PX); }
    x.globalAlpha = 1;
  }
  const data = x.getImageData(0, 0, c.width, c.height).data;
  // A browser set against fingerprinting hands back noise. The corner of the frame tells, and then the film is left blank.
  if (Math.abs(data[0] - 247) + Math.abs(data[1] - 242) + Math.abs(data[2] - 229) > 24) for (let i = 0; i < data.length; i += 4) {
    const px = i / 4 % c.width, py = Math.floor(i / 4 / c.width), film = px >= B && px < B + P && py >= B && py < B + P;
    [data[i], data[i + 1], data[i + 2]] = film ? [86, 98, 91] : [247, 242, 229];
  }
  return { data, w: c.width, h: c.height };
}

// One frame of the sheet.
function paintFrame(g, m, tex, { t, spin, cx, cy, scale, still }) {
  const K = m.keys.length - 1, pos = (1 - t) * K, i = Math.min(K - 1, Math.floor(pos)), f = pos - i;
  const A = m.keys[i], B = m.keys[i + 1], n = A.length / 3;
  const R = qmat(slerp(m.q, [1, 0, 0, 0], smooth(t)));
  const P = new Float64Array(n * 3);
  let mx = 0, my = 0, mz = 0;
  for (let v = 0; v < n * 3; v++) {
    const x = A[v] + (B[v] - A[v]) * f;
    P[v] = x;
    if (v % 3 === 0) mx += x; else if (v % 3 === 1) my += x; else mz += x;
  }
  mx /= n; my /= n; mz /= n;
  for (let v = 0; v < n; v++) {
    const a = P[v * 3] - mx, b = P[v * 3 + 1] - my, c = P[v * 3 + 2] - mz;
    P[v * 3] = R[0] * a + R[1] * b + R[2] * c;
    P[v * 3 + 1] = R[3] * a + R[4] * b + R[5] * c;
    P[v * 3 + 2] = R[6] * a + R[7] * b + R[8] * c;
  }
  // The last of the opening goes over to the finished print's own light and creases (creaseSvg), so they are
  // already there when it takes the sheet's place.
  const land = smooth(clamp01((t - 0.84) / 0.16));
  // The sheet is held by the middle of its corners' average, and the print by the middle of its paper: two pixels apart.
  let offX = 0, offY = 0;
  if (land) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let v = 0; v < n; v++) { x0 = Math.min(x0, P[v * 3]); x1 = Math.max(x1, P[v * 3]); y0 = Math.min(y0, P[v * 3 + 1]); y1 = Math.max(y1, P[v * 3 + 1]); }
    offX = land * (x0 + x1) / 2; offY = land * (y0 + y1) / 2;
  }
  const cs = Math.cos(spin), sn = Math.sin(spin);
  const X = new Float64Array(n), Y = new Float64Array(n);
  for (let v = 0; v < n; v++) {
    X[v] = ((P[v * 3] - offX) * cs - (P[v * 3 + 1] - offY) * sn) * scale + cx;
    Y[v] = ((P[v * 3] - offX) * sn + (P[v * 3 + 1] - offY) * cs) * scale + cy;
  }
  // The folds come up in the film as it opens, and are all there by the time it is flat.
  const kept = smooth(clamp01((t - 0.34) / 0.3)), dpr = window.devicePixelRatio || 1;
  // Twice as fine as the screen while it holds still, which is what softens its edges, and no finer than it needs while it moves.
  paintFilm(g, m, tex, { P, X, Y, scale, land, kept, sharp: still ? Math.min(6, dpr * 2) : Math.min(2, dpr) });
  if (!kept) return;
  const { folds } = smoothed();
  g.save();
  g.globalAlpha = kept; g.lineCap = "round"; g.globalCompositeOperation = "source-atop";   // never past the paper
  for (const { u, v, s } of folds) {
    g.strokeStyle = `rgba(251,247,236,${0.28 + 0.5 * s})`; g.lineWidth = (0.2 + 0.3 * s) * scale;
    g.beginPath(); g.moveTo(X[u], Y[u]); g.lineTo(X[v], Y[v]); g.stroke();
  }
  g.restore();
}

// How the film takes the light. A sheet bends, so the light runs across it and only a real fold is a hard line: with one
// flat shade to a facet and a white line round each, the ball read as a cut stone.
//
// The pixels are worked out here and handed to the canvas as one picture a frame. Canvas can do all of it with clips and
// gradients, and did: Safari then opened the print at five frames a second, and showed a pale hairline between facets.
const LAMP = [-0.46, -0.58, 0.67];
const GLINT = (() => { const h = [LAMP[0], LAMP[1], LAMP[2] + 1], l = Math.hypot(...h); return h.map((v) => v / l); })();
const SHADE_REACH = 9;        // millimetres: how near a part of the sheet has to lie over another to shade it
const SHADOW = [30, 22, 16], SHINE = [255, 252, 244], EDGE = [250, 244, 230], CRACK = [240, 236, 226], BACK = [58, 54, 50];   // the back of a real print is black plastic, and it is half of what says "not paper"

// The picture being worked out: its colors, and how high the sheet stands at each pixel.
function easel(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext("2d"), image = g.createImageData(w, h);
  return { canvas, g, image, w, h, px: image.data, top: new Float32Array(w * h).fill(-1e9) };
}
// One triangle. `at` holds x, y, and height for each corner; `vary` whatever else runs evenly across it, three numbers
// each; and `ink` is given those at every pixel that nothing stands over, and where to write.
function lay(e, at, vary, ink) {
  const [x0, y0, z0, x1, y1, z1, x2, y2, z2] = at, det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (Math.abs(det) < 1e-6) return;
  const slope = (a, b, c) => [((b - a) * (y2 - y0) - (c - a) * (y1 - y0)) / det, ((c - a) * (x1 - x0) - (b - a) * (x2 - x0)) / det];
  const [zx, zy] = slope(z0, z1, z2), k = vary.length, run = vary.map((v) => slope(...v)), now = new Float64Array(k);
  const last = Math.min(e.h - 1, Math.ceil(Math.max(y0, y1, y2) - 0.5) - 1);
  for (let y = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - 0.5)); y <= last; y++) {
    const c = y + 0.5;
    let from = 1e9, to = -1e9;
    for (const [ax, ay, bx, by] of [[x0, y0, x1, y1], [x1, y1, x2, y2], [x2, y2, x0, y0]]) {
      if ((ay <= c) === (by <= c)) continue;
      const x = ax + (bx - ax) * (c - ay) / (by - ay);
      if (x < from) from = x;
      if (x > to) to = x;
    }
    const start = Math.max(0, Math.ceil(from - 0.5)), end = Math.min(e.w - 1, Math.ceil(to - 0.5) - 1), dx = start + 0.5 - x0, dy = c - y0;
    let z = z0 + zx * dx + zy * dy;
    for (let n = 0; n < k; n++) now[n] = vary[n][0] + run[n][0] * dx + run[n][1] * dy;
    for (let x = start, i = y * e.w + start; x <= end; x++, i++) {
      if (z > e.top[i]) { e.top[i] = z; ink(now, i * 4); }
      z += zx;
      for (let n = 0; n < k; n++) now[n] += run[n][0];
    }
  }
}
// P is the turned sheet in millimetres, X and Y where it lands on the canvas, `land` how far the opening has gone over
// to the flat print, `kept` how far its folds have come up in the film, and `sharp` how many pixels to work out for each
// one on the page.
function paintFilm(g, m, tex, { P, X, Y, scale, land, kept, sharp }) {
  const n = m.pts.length, count = m.tris.length, N = new Float64Array(count * 3), area = new Float64Array(count);
  m.tris.forEach(([a, b, c], i) => {
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
    N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; area[i] = l;
  });
  const facing = (i, j) => N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2];
  // What lies over each point, near enough to take its light.
  const open = new Float64Array(n), R2 = SHADE_REACH * SHADE_REACH;
  for (let i = 0; i < n; i++) {
    let over = 0;
    for (let j = 0; j < n; j++) {
      const dz = P[j * 3 + 2] - P[i * 3 + 2];
      if (dz < 1) continue;
      const dx = P[j * 3] - P[i * 3], dy = P[j * 3 + 1] - P[i * 3 + 1], q = dx * dx + dy * dy;
      if (q < R2) over += (1 - q / R2) * Math.min(1, dz / 8);
    }
    open[i] = 1 / (1 + over * 0.13);
  }
  const pad = 2, left = Math.floor(Math.min(...X)) - pad, top = Math.floor(Math.min(...Y)) - pad;
  const wide = Math.ceil(Math.max(...X)) + pad - left, tall = Math.ceil(Math.max(...Y)) + pad - top;
  const e = easel(Math.round(wide * sharp), Math.round(tall * sharp)), px = e.px, tints = tintOf();
  const sx = (v) => (X[v] - left) * sharp, sy = (v) => (Y[v] - top) * sharp, drawn = scale * sharp;
  const { data, w: tw, h: th } = tex;
  m.tris.forEach((t, id) => {
    const front = N[id * 3 + 2] >= 0, side = front ? 1 : -1, film = front && m.photo[id];
    const shade = [0, 0, 0], shine = [0, 0, 0];
    t.forEach((v, k) => {
      // The bend at this corner: every facet round it that is not across a fold from this one.
      let x = 0, y = 0, z = 0;
      for (const j of m.near[v]) {
        const w = (j === id ? 1 : smooth(clamp01((facing(id, j) - 0.64) / 0.27))) * area[j];
        x += N[j * 3] * w; y += N[j * 3 + 1] * w; z += N[j * 3 + 2] * w;
      }
      const l = (Math.hypot(x, y, z) || 1) * side;
      x /= l; y /= l; z = Math.max(0.02, z / l);
      const diff = Math.max(0, x * LAMP[0] + y * LAMP[1] + z * LAMP[2]), lit = Math.min(1.06, (0.43 + 0.13 * z + 0.56 * diff) * open[v]);
      shade[k] = clamp01((1 - lit) * (1 - land));
      const glint = Math.max(0, x * GLINT[0] + y * GLINT[1] + z * GLINT[2]);
      shine[k] = (1 - land) * open[v] * Math.pow(glint, film ? 22 : 9) * (film ? 0.62 : front ? 0.1 : 0.3);   // film is glossy, its frame is not
    });
    const at = t.flatMap((v) => [sx(v), sy(v), P[v * 3 + 2]]);
    // The tint a smoothed fold leaves (`smoothed`), coming up as the sheet opens.
    const [white, a] = tints[id], fold = front ? a * kept : 0, mark = white ? [255, 255, 255] : [44, 36, 26];
    const write = (o, r, gr, b, s, h) => {
      for (let c = 0; c < 3; c++) {
        let v = c === 0 ? r : c === 1 ? gr : b;
        v += (SHADOW[c] - v) * s; v += (SHINE[c] - v) * h; v += (mark[c] - v) * fold;
        px[o + c] = v;
      }
      px[o + 3] = 255;
    };
    if (front) lay(e, at, [shade, shine, t.map((v) => m.pts[v][0] * PX - 0.5), t.map((v) => m.pts[v][1] * PX - 0.5)], ([s, h, u, v], o) => {
      const x = Math.max(0, Math.min(tw - 1.001, u)), y = Math.max(0, Math.min(th - 1.001, v)), i = (y | 0) * tw + (x | 0) << 2, j = i + tw * 4, fx = x % 1, fy = y % 1;
      const p = (1 - fx) * (1 - fy), q = fx * (1 - fy), r = (1 - fx) * fy, w = fx * fy;
      write(o, data[i] * p + data[i + 4] * q + data[j] * r + data[j + 4] * w, data[i + 1] * p + data[i + 5] * q + data[j + 1] * r + data[j + 5] * w, data[i + 2] * p + data[i + 6] * q + data[j + 2] * r + data[j + 6] * w, s, h);
    });
    else lay(e, at, [shade, shine], ([s, h], o) => write(o, BACK[0], BACK[1], BACK[2], s, h));
    if (land === 1) return;
    // A line along one side of a facet, lying just over it, so that whatever covers the facet covers the line.
    const line = (u, v, width, color, alpha) => {
      const ax = sx(u), ay = sy(u), bx = sx(v), by = sy(v), l = Math.hypot(bx - ax, by - ay) || 1, ox = -(by - ay) / l * width * drawn / 2, oy = (bx - ax) / l * width * drawn / 2;
      const au = P[u * 3 + 2] + 0.25, av = P[v * 3 + 2] + 0.25, c = [[ax + ox, ay + oy, au], [bx + ox, by + oy, av], [bx - ox, by - oy, av], [ax - ox, ay - oy, au]];
      const over = (_, o) => { const k = px[o + 3] ? alpha : 1; for (let i = 0; i < 3; i++) px[o + i] += (color[i] - px[o + i]) * k; px[o + 3] = 255; };
      lay(e, [...c[0], ...c[1], ...c[2]], [], over);
      lay(e, [...c[0], ...c[2], ...c[3]], [], over);
    };
    // The cut edge of the print has a thickness, and is white all the way through.
    for (const [u, v] of m.rim[id]) {
      const s = Math.max(0, (shade[t.indexOf(u)] + shade[t.indexOf(v)]) / 2 * 1.12 - 0.17);
      line(u, v, 0.35, EDGE.map((c, i) => c + (SHADOW[i] - c) * s), 1 - land);
    }
    if (film) for (const k of m.cracks[id]) {
      const s = clamp01((0.45 - facing(k.a, k.b)) / 0.9);   // only where the fold is hard now
      if (s && id === Math.max(k.a, k.b)) line(k.u, k.v, 0.14 + 0.3 * s, CRACK, (0.22 + 0.28 * s) * (1 - land));
    }
  });
  e.g.putImageData(e.image, 0, 0);
  g.imageSmoothingQuality = "high";
  g.drawImage(e.canvas, left, top, wide, tall);
  e.canvas.width = 0;   // several megabytes, which Safari is slow to take back by itself
}

// What a crush leaves on a print smoothed flat: a tint on each facet, and the folds. Drawn by the sheet as it
// finishes opening, and by creaseSvg on the print it opens into.
let marks = null;
function smoothed() {
  if (marks) return marks;
  const m = sheet(), tints = [];
  for (const t of m.tris) {
    const n = m.normal(t), lit = n[0] * -0.46 + n[1] * -0.58 + n[2] * 0.67, a = Math.min(0.13, Math.abs(lit) * 0.1);
    if (a >= 0.02) tints.push([t, lit > 0, a.toFixed(3)]);
  }
  return marks = { tints, folds: m.lines };
}
// The tint of every facet, by its place in the sheet: whether it lightens, and by how much.
let tinted = null;
function tintOf() {
  if (tinted) return tinted;
  const by = new Map(smoothed().tints.map(([t, white, a]) => [t, [white, +a]]));
  return tinted = sheet().tris.map((t) => by.get(t) || [false, 0]);
}
// The same marks in the print's own units, laid over the real keepsake for the one day it is out with
// its creases still in it.
export function creaseSvg() {
  const m = sheet(), flat = (v) => `${m.pts[v][0].toFixed(1)} ${m.pts[v][1].toFixed(1)}`, rows = [];
  for (const [t, white, a] of smoothed().tints) rows.push(`<path d="M${t.map(flat).join("L")}Z" fill="${white ? "#fff" : "#2c241a"}" fill-opacity="${a}"/>`);
  for (const { u, v, s } of m.lines) {
    rows.push(`<path d="M${flat(u)}L${flat(v)}" stroke="#fbf7ec" stroke-opacity="${(0.28 + 0.5 * s).toFixed(2)}" stroke-width="${(0.2 + 0.3 * s).toFixed(2)}" fill="none" stroke-linecap="round"/>`);
  }
  return `<svg viewBox="0 0 ${m.W} ${m.H}" preserveAspectRatio="none" aria-hidden="true">${rows.join("")}</svg>`;
}

/* The canvas the sheet lives on. It keeps t and where the ball and the print sit, and app.js only
   ever says what to show. place() is measured off the real elements, so the sheet lands on the
   print's own pixels and the handover at the end of the opening cannot jump. */
export function sheetStage(canvas) {
  const g = canvas.getContext("2d"), m = sheet();
  let tex = null, t = 0, from = null, to = null, run = 0, asked = null, wide = 0, moving = false;
  const paint = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || !tex || !from) return;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const p = smooth(clamp01((t - 0.03) / 0.97));
    paintFrame(g, m, tex, {
      t, still: !moving, spin: (5 * Math.PI / 180) * p,
      cx: from.x + (to.x - from.x) * p, cy: from.y + (to.y - from.y) * p, scale: from.scale + (to.scale - from.scale) * p,
    });
  };
  return {
    get t() { return t; },
    async face(print) { asked = print; tex = await faceTexture({ ...print, w: wide || undefined }); paint(); },
    place(ballRect, printRect, printWidth) {
      const c = canvas.getBoundingClientRect();
      from = { x: ballRect.left + ballRect.width / 2 - c.left, y: ballRect.top + ballRect.height / 2 - c.top, scale: 74 / m.ext };
      to = { x: printRect.left + printRect.width / 2 - c.left, y: printRect.top + printRect.height / 2 - c.top, scale: printWidth / m.W };
      if (asked && wide !== printWidth) { wide = printWidth; this.face(asked); }   // the writing is sized by the print's width, which a resize changes
      wide = printWidth;
      paint();
    },
    pose(v) { run++; moving = false; t = v; paint(); },
    // Resolves true if it reached the end, false if something took over first.
    glide(target, ms, ease) {
      return new Promise((done) => {
        const id = ++run, start = t, t0 = performance.now();
        const tick = (now) => {
          if (id !== run) return done(false);
          const p = Math.min(1, (now - t0) / ms);
          t = start + (target - start) * ease(p);
          moving = p < 1;
          paint();
          if (p < 1) requestAnimationFrame(tick); else done(true);
        };
        requestAnimationFrame(tick);
      });
    },
    clear() { run++; t = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); },
  };
}

/* ---------- The door hanger ----------
   What hangs on the peg of the print that is out on the desk, both sides of it. The clock is the
   wide mantel clock from the user's own sketch, a hundred units wide and fifty-four tall, its two
   shoulders drawn separately because a mirrored pair reads as a stamp. It stands at seven minutes
   to midnight: that is the moment the desk's print changes, so this side is telling the truth. */
const INK = "#2b2722";
const CX = 50, CY = 24.7;

const polar = (deg, r) => {
  const a = (deg * Math.PI) / 180;
  return [CX + Math.sin(a) * r, CY - Math.cos(a) * r];
};
const f1 = (v) => v.toFixed(2);

// A hand as a leaf: widest a third of the way out, a short tail behind the pin.
function hand(deg, len, wide, tail) {
  const at = (r, side) => {
    const [x, y] = polar(deg, r), n = ((deg + 90) * Math.PI) / 180;
    return [x + Math.sin(n) * side, y - Math.cos(n) * side];
  };
  const [tx, ty] = at(len, 0), [lx, ly] = at(len * 0.34, wide), [rx, ry] = at(len * 0.34, -wide), [bx, by] = at(-tail, 0);
  return `<path d="M${f1(bx)} ${f1(by)} L${f1(lx)} ${f1(ly)} L${f1(tx)} ${f1(ty)} L${f1(rx)} ${f1(ry)} Z" fill="${INK}" stroke="${INK}" stroke-width=".25" stroke-linejoin="round"/>`;
}

function batons() {
  let out = "";
  for (let i = 0; i < 12; i++) {
    const deg = i * 30, quarter = i % 3 === 0;
    const [x0, y0] = polar(deg, quarter ? 13.2 : 14.6), [x1, y1] = polar(deg, 17.3);
    out += `<path d="M${f1(x0)} ${f1(y0)} L${f1(x1)} ${f1(y1)}" stroke="${INK}" stroke-width="${quarter ? 1.9 : 0.95}" stroke-linecap="butt"/>`;
  }
  return out;
}

function mantel() {
  const c = { body: "#7d4029", lit: "#a9633f", deep: "#572a1a", foot: "#4a2315", line: "#e4c48f" };
  return `
  <path d="M1.2 47.4 C1 46.5 1.6 45.9 2.6 45.9 L97.6 45.6 C98.6 45.6 99.1 46.2 99 47.1 L98.8 51.4 C98.7 52.5 98.1 53 97 53.1 C70 53.7 30 53.8 3 53.3 C1.9 53.2 1.3 52.7 1.2 51.7 Z" fill="${c.foot}" stroke="${INK}" stroke-width="1"/>
  <path d="M2.4 48.1 C30 47.7 70 47.6 97.8 47.8" fill="none" stroke="${c.lit}" stroke-width=".7" stroke-linecap="round"/>
  <path d="M4.2 46.4 L4.3 40.6 C4.6 32.4 12 26.2 22.4 24 C26.8 23.1 30.6 22.8 34 22.8 L66 21.6 C72.2 21.8 79.4 23.2 85.8 26.2 C92.4 29.4 96.2 34.6 96.4 41 L96.4 46.2 Z" fill="${c.body}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
  <path d="M5 46 L5.1 42.6 C14 43.8 26 44.2 38 44.2 L64 44 C74 43.9 86 43.4 95.6 42.2 L95.6 45.8 Z" fill="${c.deep}"/>
  <path d="M6.6 38.2 C8.4 32 14.4 27.6 23 25.8 C26.8 25 29.6 24.8 31.6 24.8" fill="none" stroke="${c.lit}" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M70 24 C75.4 24.6 80.6 26 85 28.2" fill="none" stroke="${c.lit}" stroke-width="1.1" stroke-linecap="round"/>
  <path d="M8.6 43 C8.4 35.2 15 30 24 28.2 C26.4 27.7 28 27.5 29.4 27.4" fill="none" stroke="${c.line}" stroke-width=".65" stroke-linecap="round"/>
  <path d="M71.8 26.8 C78 27.6 84 30 88.2 34 C91 36.8 92.2 39.8 92.2 42.8" fill="none" stroke="${c.line}" stroke-width=".65" stroke-linecap="round"/>
  <path d="M12 41.4 C13.6 37.6 17.4 34.8 22.6 33.4 M14.6 42.2 C16.4 39.8 19.2 38.2 23 37.2 M77.8 34 C81.6 35.6 84.4 38.2 85.8 41.8 M78.8 38.4 C80.6 39.4 81.8 40.8 82.6 42.4" fill="none" stroke="${c.deep}" stroke-width=".55" stroke-linecap="round"/>
  <path d="M50.4 0.5 C64.2 0.3 75 11.2 75 24.6 C75 38.4 64 49.4 50.2 49.5 C36.2 49.6 25.2 38.6 25.2 24.8 C25.2 11.2 36.4 0.7 50.4 0.5 Z" fill="#d9b563" stroke="${INK}" stroke-width="1.1"/>
  <path d="M33.2 7 C37.6 3.6 44 1.9 50.2 2 M27 21 C27.4 18.2 28.2 15.6 29.4 13.2" fill="none" stroke="#f4e3ad" stroke-width="1" stroke-linecap="round"/>
  <path d="M66.8 42.6 C62.4 46 56.6 47.9 50.2 47.9 C47.8 47.9 45.6 47.6 43.4 47" fill="none" stroke="#a9863f" stroke-width="1.1" stroke-linecap="round"/>
  <circle cx="${CX}" cy="${CY}" r="21.2" fill="#fbf4e2" stroke="#8c6c30" stroke-width=".9"/>
  <path d="M31.4 17.6 C33.8 11 39.4 6.6 46.4 5.4 C39.6 7.6 34.8 11.6 32.6 18.4 Z" fill="#8c6c30" fill-opacity=".28"/>
  ${batons()}
  <circle cx="42.4" cy="33.4" r="1.1" fill="#fbf4e2" stroke="#8c6c30" stroke-width=".6"/>
  <circle cx="57.8" cy="33.4" r="1.1" fill="#fbf4e2" stroke="#8c6c30" stroke-width=".6"/>
  ${hand(357, 10.6, 1.45, 2.4)}
  ${hand(318, 16.6, 1.05, 3.2)}
  <circle cx="${CX}" cy="${CY}" r="1.55" fill="#d9b563" stroke="${INK}" stroke-width=".7"/>`;
}


const HANGER_D = "M15 7 C33 4.4 88 4.6 105 6.6 C108.6 7 110.4 9 110.4 12.6 L112 202 C112 206.4 109.6 208.8 105.2 209 C80 210.4 38 210.6 15.4 209.6 C11 209.4 8.6 207 8.6 202.6 L9.4 12.8 C9.4 9.4 11.4 7.4 15 7 Z M60 26 C47 26 37 36 37 49 C37 62 47 72 60 72 C73 72 83.4 62 83.4 49 C83.4 36 73 26 60 26 Z";
export function deskHangerSVG(kept, name = "") {
  // The print's name (escaped already), written on the top rule as on the line of a form. The longest there is, christmas
  // tree farm, sets the size of them all.
  const who = (ink) => `<text class="kh-hand kh-name" x="60" y="88.6" font-size="12.5" fill="${ink}">${name}</text>`;
  const edge = `stroke="#2b2722" stroke-width="1.3" stroke-linejoin="round"`;
  if (kept) {
    return `<svg viewBox="0 0 120 214" aria-hidden="true"><path fill-rule="evenodd" fill="#a8322e" ${edge} d="${HANGER_D}"/>` +
      `<path d="M17 92 L103 91.4 M20 196 L100 195.4" fill="none" stroke="#f3dcc0" stroke-opacity=".65" stroke-linecap="round"/>` + who("#fbf1dc") +
      `<text class="kh-type" x="60" y="112.6" font-size="12.5" letter-spacing="3" fill="#fbf1dc">DO NOT</text>` +
      `<text class="kh-hand" x="60" y="146" font-size="34" fill="#fbf1dc">disturb</text>` +
      `<text class="kh-type" x="60" y="170" font-size="9.5" fill="#f3dcc0">staying on</text>` +
      `<text class="kh-type" x="60" y="183" font-size="9.5" fill="#f3dcc0">the desk</text></svg>`;
  }
  return `<svg viewBox="0 0 120 214" aria-hidden="true"><path fill-rule="evenodd" fill="#f2e6cc" ${edge} d="${HANGER_D}"/>` +
    `<path d="M17 92 L103 91.4 M20 196 L100 195.4" fill="none" stroke="#a8322e" stroke-opacity=".5" stroke-linecap="round"/>` + who("#5e5649") +
    `<text class="kh-hand" x="60" y="109.6" font-size="21.5" fill="#a8322e">back</text>` +
    `<text class="kh-hand" x="60" y="128.4" font-size="21.5" fill="#a8322e">tomorrow</text>` +
    `<g transform="translate(14.6 142) scale(.91)">${mantel()}</g></svg>`;
}
