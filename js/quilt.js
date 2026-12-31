/* The Album Focus quilt: a cloth for each of the twelve studio albums, pieced into one blanket.

   How far a patch is sewn IS the record. Never played, it is a paper pattern with its cloth printed faintly on it, in
   the album's own colour. Played, it is laid on and half sewn, the stitches as far round as the best score has got and
   the last corner still turned back. Beaten, it is sewn in. Perfected, it is chain-stitched in gold. The border is one
   strip per album to a side, filled in as each is beaten.

   Pure drawing, no game state. It is handed entries ({ id, name, i, best, played, beaten, perfect }) and gives back
   markup; app.js owns the page round it, the words, and the taps. The styles are under "The quilt" in styles.css. Every
   cloth is an album by colour, material, and mood. None is drawn from a cover, and none should be. The Songbook's headings wear
   the same cloths cut small (quiltSwatch), and four more that are only there.

   The rules that keep it clean. Every one is here because an earlier drawing broke it.
    - A cloth runs to its seams. No frame, no mount, no line round it: framed, it read as twelve swatches on a card.
    - A woven or pieced cloth is fitted: a whole number of repeats across, so both side seams meet it at the same place.
    - Gulls and hearts are placed whole, clear of the thread and the label.
    - A stitch is a drawn line with a dark edge all round, never a dash pattern, so cream and gold both show on any cloth.
      Each side holds a whole number, none turns a corner, and the bottom row stops either side of the label.
    - The label is a woven tag caught in the bottom seam. One size of lettering for all twelve, whatever the name.
    - Every seam is drawn once, and stops short of the far edge of the seam it meets, so nothing pokes through.
    - Paper, half sewn, and sewn are one drawing in three states. Nothing in it moves, the name included.

   scripts/albumfocus/redesign/sheet.html draws every patch in every state from this file, close up, and measures them. */
import { ALBUM_FOCUS_TARGET as BEAT, TOTAL_ROUNDS as PAGES } from "./config.js";

const INK = "#2b2722", CREAM = "#fdf4df", GOLD = "#f5bd30";
const f = (n) => +(+n).toFixed(2);
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s) => {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
const fit = (len, want, min = 1) => Math.max(min, Math.round(len / want));
const disc = (x, y, r) => {
  const q = f(r);
  return `M${f(x - q)} ${f(y)}a${q} ${q} 0 1 0 ${f(q * 2)} 0a${q} ${q} 0 1 0 ${f(-q * 2)} 0Z`;
};
const at = (x, y, rot, s, body, sx = 1, cls = "") => `<g${cls ? ` class="${cls}"` : ""} transform="translate(${f(x)} ${f(y)})${rot
      ? ` rotate(${f(rot)})`
      : ""} scale(${f(s * sx)} ${f(s)})">` +
  `${body}</g>`;
const base = (w, h, c) => `<rect width="${f(w)}" height="${f(h)}" fill="${c}"/>`;
const KEEP = 12.6;   // how far a placed motif stays from the seam: past the thread

/* ---------- a paisley, and the row of dots round it ---------- */
const COMMA = [
  [-0.5, 13], [-8, 13], [-12.6, 7.8], [-12.6, 1.2], [-12.6, -7.4], [-5.4, -14], [5, -14.6], [8.6, -14.8], [11.4, -13.2], [
    12.2, -10.6,
  ], [8.8, -11.4], [5.8, -9.8], [5.4, -7], [5.1, -4.4], [7.2, -2.8], [9.2, -0.4], [10.9, 1.6], [11.7, 3.4], [11.6, 5.2],
  [11.3, 10], [6.3, 13], [-0.5, 13],
];
const commaPath = `M${COMMA[0].join(" ")}C${COMMA.slice(1).map((p) => p.join(" ")).join(" ")}Z`;
let ringDots = null;
function ring(off = 3.3, step = 3.5) {   // walked along the outline at an even distance, a whole number of dots
  if (ringDots) return ringDots;
  const on = [], out = [];
  for (let i = 0; i + 3 < COMMA.length; i += 3) {
    const [a, b, c, d] = COMMA.slice(i, i + 4);
    for (let k = 0; k < 24; k++) {
      const t = k / 24, u = 1 - t, p = [0, 1].map((q) => u * u * u * a[q] + 3 * u * u * t * b[q] + 3 * u * t * t * c[q] +
          t * t * t * d[q]),
        v = [0, 1].map((q) => 3 * u * u * (b[q] - a[q]) + 6 * u * t * (c[q] - b[q]) + 3 * t * t * (d[q] - c[q])),
        l = Math.hypot(...v) || 1;
      on.push(p);
      out.push([p[0] + v[1] / l * off, p[1] - v[0] / l * off]);
    }
  }
  const ok = out.filter((p) => on.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > off - 0.12));
  ok.push(ok[0]);
  const run = [0];
  for (let i = 1; i < ok.length; i++) run.push(run[i - 1] + Math.hypot(ok[i][0] - ok[i - 1][0], ok[i][1] - ok[i - 1][1]));
  const L = run[run.length - 1], n = Math.round(L / step);
  ringDots = Array.from({ length: n }, (_, k) => {
      const s = k * L / n;
      let i = 1;
      while (run[i] < s) i++;
      const t = (s - run[i - 1]) / (run[i] - run[i - 1] || 1);
      return [ok[i - 1][0] + (ok[i][0] - ok[i - 1][0]) * t, ok[i - 1][1] + (ok[i][1] - ok[i - 1][1]) * t];
    });
  return ringDots;
}

/* ---------- the twelve cloths ----------
   Each fills w by h exactly. `c` is its colours; `o` holds the seeded source and the label's box. The paper
   pattern is the same drawing in faint tints of the album's own colour. */
const CLOTH = {
  // a western bandana
  "Taylor Swift": {
    ink: ["#2a8c85", "#fbf3df", "#17615c", "#bfe0d6"],
    draw(w, h, c, o) {
      const petals = [0, 72, 144, 216, 288].map((a) => `<ellipse transform="rotate(${a} -.4 3.4)" cx="-.4" cy=".9" rx="1.5" ry="2.3"/>`).join("");
      const body = `<path d="${commaPath}" fill="${c[1]}"/>` +
        `<path d="M-.6 10.3C-5.6 10.3-9.4 6.8-9.4 2-9.4-4.2-4.6-9 2.2-11.2 1.2-8.4 1.4-5.6 3.2-2.8 5 0 8.1 1.6 8.1 4.6 8.1 8 4.2 10.3-.6 10.3Z" fill="${c[2]}"/>` +
        `<g fill="${c[1]}">${petals}</g><circle cx="-.4" cy="3.4" r="1.1" fill="${c[2]}"/>` +
        `<path d="M-1.8-3.4C-1.3-5.4-.5-6.8.6-8" fill="none" stroke="${c[1]}" stroke-width="1.2" stroke-linecap="round"/>` +
        `<path d="${ring().map(([x, y]) => disc(x, y, 0.85)).join("")}" fill="${c[3]}"/>`;
      const daisy = [0, 60, 120, 180, 240, 300].map((a) => `<ellipse transform="rotate(${a})" cy="-2.7" rx="1.15" ry="1.9"/>`).join("") +
        `<circle r="1.1"/>`;
      // set out whole in a half-drop repeat, up and down by turns, with a daisy in every gap that has the room
      const low = o.lb ? o.lb[1] : h - KEEP + 2, rows = low < 70 ? 1 : 2, Z = rows < 2
          ? (w < 150 ? 0.8 : 1)
          : low < 80 ? 0.74 : low < 100 ? 0.8 : 1.06, half = 18.2 * Z, x0 = KEEP + half, n = Math.max(2,
          Math.floor((w - x0 * 2) / (35 * Z)) + 1), px = (w - x0 * 2) / (n - 1), y1 = rows > 1
          ? KEEP + half + 0.6
          : low / 2 + 2.5, py = low - 2 - half - y1, spots = [];
      let s = "", d = "";
      for (let q = 0; q < rows; q++) for (let i = 0; i < n - (q % 2); i++) spots.push([x0 + (i + (q % 2) / 2) * px, y1 + q * py, (i + q) % 2]);
      for (const [x, y, up] of spots) s += at(x, y, up ? 180 : 0, Z, body, 1, "qm");
      const free = (x, y) => x > KEEP + 3 && x < w - KEEP - 3 && y > KEEP + 2 && y < h - KEEP + 0.5 &&
        !(o.lb && x > o.lb[0] - 7 && x < o.lb[2] + 7 && y > o.lb[1] - 6) &&
        spots.every((p) => Math.hypot(p[0] - x, p[1] - y) > half + 5);
      for (let i = 0; i < n * 2 - 1; i++) {
        for (const y of rows > 1 ? [y1 + py, y1 + py / 2, y1] : [y1 - 14, y1 + 14, y1]) {
          const X = x0 + i * px / 2, k = i % 2 ? Math.floor(i / 2) % 2 : 0;
          if (rows === 1 && (i % 2 === 0 || y !== [y1 + 14, y1 - 14][k])) continue;
          if (rows > 1 && (y === y1 ? i % 2 === 0 : y === y1 + py ? i % 2 === 1 : 1)) continue;
          if (free(X, y)) d += at(X, y, 0, 0.8, daisy);
        }
      }
      if (o.lb) {
        for (const X of [(KEEP + o.lb[0]) / 2, w - (KEEP + o.lb[0]) / 2]) if (free(X, h - 18)) d += at(X, h - 18, 0, 0.8, daisy);
      }
      return base(w, h, c[0]) + `<g fill="${c[3]}">${d}</g>` + s;
    },
  },
  // the gold fringe dress: straight strands in tiers, cut in swags, a beaded band over each
  "Fearless": {
    ink: ["#553609", "#e2b44c", "#f4d98a", "#c48e2a"],
    draw(w, h, c) {
      const top = 11, T = Math.max(1, Math.round((h - top) / 45)), th = (h - top) / T, n = fit(w, 3.1), u = w / n,
        sw = w / fit(w, 43), m = fit(w, 7.5), g = w / m;
      let s = "", band = "";
      for (let k = 0; k < T; k++) {
        const y = top + k * th, by = ["", "", ""];
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * u, ph = (x / sw + (k % 2 ? 0.5 : 0)) % 1;
          by[[0, 1, 0, 2][i % 4]] += `M${f(x)} ${f(y + 5)}V${f(y + th - 11.5 + Math.sin(ph * Math.PI) * 9)}`;
        }
        s += by.map((d, q) => `<path d="${d}" stroke="${c[1 + q]}"/>`).join("");
        band += `<path d="M0 ${f(y)}H${w}V${f(y + 5.6)}H0Z" fill="${c[3]}"/>` +
          `<path d="M0 ${f(y)}H${w}M0 ${f(y + 5.6)}H${w}" stroke="${c[0]}" stroke-width="1"/>` +
          `<path d="${Array.from({ length: m }, (_, i) => disc((i + 0.5) * g, y + 2.8, 1.35)).join("")}" fill="${c[2]}"/>`;
      }
      return base(w, h, c[0]) + base(w, top + 1, c[3]) +
        `<g fill="none" stroke-width="2.1" stroke-linecap="round">${s}</g>${band}`;
    },
  },
  // a velvet brocade: big ogees, crowned where they meet, a closed bloom in each. (Seven open fingers on a stem were a leaf nobody meant.)
  "Speak Now": {
    ink: ["#5a3570", "#b08acb", "#472759", "#e6d6ef"],
    draw(w, h, c, o) {
      const n = fit(w, 74, 2), cw = w / n, m = fit(h, 62), hh = h / m, k = Math.min(cw / 50, hh / 39);
      let net = "", s = "", crowns = "";
      // the net is one wave and its mirror, side by side, so where two meet they are the same line
      for (let j = 0; j < n * 2; j++) {
        const a = j * cw / 2, b = a + cw / 2;
        let l = j % 2;
        net += `M${f(l ? b : a)} ${f(-hh / 2)}`;
        for (let q = 0; q <= m; q++) {
          const x = l ? b : a, X = l ? a : b, y = (q - 0.5) * hh;
          if (o.lb && y > o.lb[1] - 20) break;   // no scrap of net between the last crown and the label
          net += `C${f(x)} ${f(y + hh * 0.58)} ${f(X)} ${f(y + hh * 0.42)} ${f(X)} ${f(y + hh)}`;
          l = l ? 0 : 1;
        }
      }
      const P = (a, len, wd) => `<path transform="rotate(${a} 0 2)" d="M0 2C${wd} ${f(-len * 0.3)} ${f(wd * 0.9)} ${f(-len * 0.8)} 0 ${-len}C${f(-wd * 0.9)} ${f(-len * 0.8)} ${-wd} ${f(-len * 0.3)} 0 2Z"/>`;
      const leaf = "M.6 14.5C2.6 10.5 6 9.8 8.6 11 7.6 14.4 4.2 16.4.6 14.5ZM-.6 14.5C-2.6 10.5-6 9.8-8.6 11-7.6 14.4-4.2 16.4-.6 14.5Z";
      const fleur = (stem) => `<g fill="${c[1]}">` +
        `${P(44, 15.5, 6.2)}${P(-44, 15.5, 6.2)}${P(118, 9, 3)}${P(-118, 9, 3)}${P(0, 19, 7.4)}${stem
            ? `<path d="M-.8 4H.8V17.5H-.8Z${leaf}"/>`
            : `<path d="${leaf}"/>`}</g>` +
        `<g stroke="${c[0]}" stroke-width=".8" stroke-linecap="round" fill="none">` +
        `<path d="M-4.6 1.5C-6.2-4-3.8-10 0-15.5 3.8-10 6.2-4 4.6 1.5" stroke-width="1.5"/></g>` +
        `<path d="M0-10.5C2.2-7 2.9-4 2.1-1.6H-2.1C-2.9-4-2.2-7 0-10.5Z" fill="${c[3]}"/>` +
        `<circle cy="2" r="3.5" fill="${c[2]}"/><circle cy="2" r="1.5" fill="${c[3]}"/>`;
      const crown = `<path d="M-8.5 5.5L-9.8-3.4-4.9.4 0-6.2 4.9.4 9.8-3.4 8.5 5.5Z" fill="${c[3]}" stroke="${c[0]}" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>` +
        `<path d="${disc(-9.8, -4.2, 1.5)}${disc(0, -7.2, 1.7)}${disc(9.8, -4.2, 1.5)}" fill="${c[3]}"/>` +
        `<path d="M-7.9 2.9H7.9" stroke="${c[0]}" stroke-width="1"/>`;
      for (let q = -1; q <= m; q++) {
        for (let i = 0; i <= n; i++) {
          const odd = ((q % 2) + 2) % 2, x = odd ? (i + 0.5) * cw : i * cw, X = odd ? i * cw : (i + 0.5) * cw,
            y = (q + 0.5) * hh;
          if (x < w + 1) s += at(x, y, 0, k, fleur(x > 1 && x < w - 1));
          if (X > 1 && X < w - 1) crowns += at(X, y, 0, Math.min(0.95, k * 0.62), crown);
        }
      }
      return base(w, h, c[0]) + `<path d="${net}" fill="none" stroke="${c[1]}" stroke-width="5"/>` +
          `<path d="${net}" fill="none" stroke="${c[0]}" stroke-width="2"/>${s}${crowns}`;
    },
  },
  // tartan, turned so a dark band runs down every edge
  "Red": {
    ink: ["#b5302d", "#7a1c1e", "#4d1013", "#f3e4c6", "#e3b34f"],
    draw(w, h, c) {
      const nx = fit(w, 68), ny = fit(h, 68), px = w / nx, py = h / ny, bx = px * 0.225, by = py * 0.225;
      let v = "", z = "", x2 = "", cl = "", gl = "";
      const X = Array.from({ length: nx + 1 }, (_, i) => [Math.max(0, i * px - bx), Math.min(w, i * px + bx)]),
        Y = Array.from({ length: ny + 1 }, (_, i) => [Math.max(0, i * py - by), Math.min(h, i * py + by)]);
      for (const [a, b] of X) v += `M${f(a)} 0H${f(b)}V${h}H${f(a)}Z`;
      for (const [a, b] of Y) z += `M0 ${f(a)}H${w}V${f(b)}H0Z`;
      for (const [a, b] of X) for (const [p, q] of Y) x2 += `M${f(a)} ${f(p)}H${f(b)}V${f(q)}H${f(a)}Z`;
      for (let i = 0; i < nx; i++) {
        const x = (i + 0.5) * px;
        cl += `M${f(x)} 0V${h}`;
        gl += `M${f(x - px * 0.17)} 0V${h}M${f(x + px * 0.17)} 0V${h}`;
      }
      for (let i = 0; i < ny; i++) {
        const y = (i + 0.5) * py;
        cl += `M0 ${f(y)}H${w}`;
        gl += `M0 ${f(y - py * 0.17)}H${w}M0 ${f(y + py * 0.17)}H${w}`;
      }
      return base(w, h, c[0]) + `<path d="${v}${z}" fill="${c[1]}"/><path d="${x2}" fill="${c[2]}"/>` +
          `<path d="${gl}" stroke="${c[4]}" stroke-width="1.1"/><path d="${cl}" stroke="${c[3]}" stroke-width="2.4"/>`;
    },
  },
  // gulls over a shirting stripe, all going one way
  "1989": {
    ink: ["#7bb3d8", "#fdf9ee", "#3e5f7b", "#8dbfe0", "#dce7ec", "#e0912f"],
    draw(w, h, c, o) {
      const B = GULL.map((g) => `<path d="${g.far}" fill="${c[4]}"/><path d="${g.farTip}" fill="${c[2]}"/><path d="${g.body}" fill="${c[1]}"/>` +
        `<path d="${g.beak}" fill="${c[5]}"/><path d="${g.near}" fill="${c[1]}"/><path d="${g.nearTip}" fill="${c[2]}"/>` +
        `<circle cx="-10.2" cy=".9" r=".75" fill="${c[2]}"/>`);
      const n = fit(w, 9) | 1, sw = w / n, low = (o.lb ? o.lb[1] : h) - 2;
      let st = "", s = "";
      for (let i = 1; i < n; i += 2) st += `M${f(i * sw)} 0h${f(sw)}V${h}h${f(-sw)}Z`;   // an odd count, so both seams meet the same stripe
      const x0 = KEEP + 19.5, x1 = w - KEEP - 23, y0 = KEEP + 16.5, y1 = low - 10, across = Math.max(2,
          Math.floor((x1 - x0) / 46) + 1), rows = Math.max(y1 - y0 < 38 ? 2 : 3, Math.round((y1 - y0) / 33) + 1),
        dx = (x1 - x0) / (across - 1), big = Math.min(1, (y1 - y0) / (rows - 1) / 31, dx / 41);
      for (let q = 0; q < rows; q++) {
        const odd = q % 2, y = y0 + (y1 - y0) * q / (rows - 1);
        for (let i = 0; i < across - odd; i++) {
          const x = x0 + (i + odd / 2) * dx, z = q ? (q * 2 + i) % 3 : i % 2;
          s += at(x, y, [0, -5, 4][z], [0.96, 0.94, 0.9][z] * big, B[z], 1, "qm");
        }
      }
      return base(w, h, c[0]) + `<path d="${st}" fill="${c[3]}"/>${s}`;
    },
  },
  // a python's back: dark saddles, each with its own pale ring, set apart so they never join into a lattice
  "reputation": {
    ink: ["#151417", "#8f8b94", "#d3cfc6", "#232227", "#77737c"],
    draw(w, h, c, o) {
      // counted in scales: x in half scales, eight scales to a saddle, so every saddle is whole and even
      const m = fit(w, 74), nx = m * 8, a = w / nx / 2, b = 6.6, low = o.lb ? o.lb[1] : h,
        mid = 2 * Math.round(((low * (low > 95 ? 0.3 : 0.5)) / b + 1) / 2),
        far = (v, p) => { const q = ((v % p) + p) % p; return Math.min(q, p - q); }, rows = [];
      for (let j = Math.ceil(h / b) + 2; j >= -2; j--) {
        const by = [[], [], [], []], odd = ((j % 2) + 2) % 2, y = (j - 1.3) * b;
        for (let i = -1; i <= nx + 1; i++) {
          const k = i * 2 + odd, x = (k + 1) * a, X = k + 1, d = Math.min(...(low > 95 ? [-1, 0, 1, 2] : [0]).map((r) => {
              const p = far(X - 8 - (r & 1 ? 8 : 0), 16), v = Math.abs(j - mid - r * 11);
              return Math.max(p / 6.9 + v / Math.min(4.4, low / 19), p / 4.9);
            })), q = d < 0.36 ? 3 : d < 0.97 ? 2 : d < 1.3 ? 1 : 0;
          by[q].push(`M${f(x - a)} ${f(y)}V${f(y + b * 0.6)}Q${f(x - a * 0.85)} ${f(y + b * 1.35)} ${f(x)} ${f(y + b * 2.05)}Q${f(x +
                a * 0.85)} ${f(y + b * 1.35)} ${f(x + a)} ${f(y + b * 0.6)}V${f(y)}Z`);
        }
        rows.push(by.map((p, q) => p.length ? `<path d="${p.join("")}" fill="${c[q + 1]}"/>` : "").join("") +
          `<path d="${by.flat().join("")}" fill="none" stroke="${c[0]}" stroke-width=".9"/>`);
      }
      return base(w, h, c[0]) + rows.join("");
    },
  },
  // hearts worked in cross-stitch on gingham
  "Lover": {
    ink: ["#fdf0f4", "#f8d5e1", "#efb1c8", "#bf3a78"],
    draw(w, h, c, o) {
      // the cloth is counted, as it would be for the needle: an odd number of squares, so a heart can stand in the middle
      const nx = fit(w, 4.8) | 1, u = w / nx, ny = fit(h, u), v = h / ny, HEART = [
          "0110110", "1111111", "1111111", "0111110", "0011100", "0001000",
        ];
      let a = "", b = "", d = "", x2 = "", s = "";
      for (let i = 0; i < nx; i += 2) a += `M${f(i * u)} 0h${f(u)}V${h}h${f(-u)}Z`;
      for (let j = 0; j < ny; j += 2) b += `M0 ${f(j * v)}H${w}v${f(v)}H0Z`;
      for (let i = 0; i < nx; i += 2) for (let j = 0; j < ny; j += 2) d += `M${f(i * u)} ${f(j * v)}h${f(u)}v${f(v)}h${f(-u)}Z`;
      const x0 = Math.ceil(KEEP / u), y0 = Math.ceil(KEEP / v), low = Math.floor(((o.lb ? o.lb[1] - 2 : h - KEEP)) / v),
        across = Math.floor((nx - x0 * 2 + 1) / 8), rows = Math.max(1, Math.floor((low - y0 + 1) / 7)),
        top = y0 + Math.floor((low - y0 - (rows * 7 - 1)) / 2), one = (X, Y) => {
          let p = "";
          HEART.forEach((row, j) => [...row].forEach((on, g) => {
            if (on === "1") {
              const x = (X + g) * u, y = (Y + j) * v, m = 0.95;
              p += `M${f(x + m)} ${f(y + m)}L${f(x + u - m)} ${f(y + v - m)}M${f(x + u - m)} ${f(y + m)}L${f(x + m)} ${f(y +
                    v - m)}`;
            }
          }));
          return `<path class="qm" d="${p}"/>`;
        };
      for (let q = 0; q < rows; q++) {
        const n = across - (q % 2), left = (nx - (n * 8 - 1)) / 2;
        for (let i = 0; i < n; i++) s += one(left + i * 8, top + q * 7);
      }
      if (rows === 1 && o.lb) {
        const left = (nx - (across * 8 - 1)) / 2, Y = top + 7;
        if ((left + 7) * u < o.lb[0] - 3 && (Y + 6) * v < h - KEEP + 1.5) s += one(left, Y) + one(nx - left - 7, Y);
      }   // one either side of the label
      return base(w, h, c[0]) + `<path d="${a}${b}" fill="${c[1]}"/><path d="${d}" fill="${c[2]}"/>` +
          `<g fill="none" stroke="${c[3]}" stroke-width="1.5" stroke-linecap="round">${s}</g>`;
    },
  },
  // a cable-knit cardigan: cables, with two ribs of plain stitches between each pair
  "folklore": {
    ink: ["#b7b3a7", "#dedad0", "#827e74"],
    draw(w, h, c) {
      const n = fit(w, 51), col = w / n, m = fit(h, 28), p = h / m, amp = 6.2;
      let rib = "", s = "";
      const sk = m * 4, sy = h / sk,
        vee = (x, y) => `M${f(x - 2.8)} ${f(y + 1.9)}L${f(x)} ${f(y + sy - 1.5)}L${f(x + 2.8)} ${f(y + 1.9)}`;
      for (let i = 0; i <= n; i++) {
        if (i > 0 && i < n) for (let k = 0; k < sk; k++) rib += vee(i * col - 5, k * sy) + vee(i * col + 5, k * sy);
        if (i === n) break;
        const x = (i + 0.5) * col;
        for (let k = 0; k < m; k++) {
          const y = k * p,
            seg = (d) => `M${f(x - d * amp)} ${f(y)}C${f(x - d * amp)} ${f(y + p * 0.42)} ${f(x + d * amp)} ${f(y + p * 0.58)} ${f(x +
                  d * amp)} ${f(y + p)}`;
          for (const d of [-1, 1]) {
            let t = "";
            for (const i2 of d < 0 ? [0, 3] : [0, 1, 2, 3]) {
              const q = (i2 + 0.5) / 4, e = q * q * (3 - 2 * q), cx = x + d * amp * (2 * e - 1), cy = y + q * p;
              t += `M${f(cx - 3.4)} ${f(cy - 1.7)}Q${f(cx)} ${f(cy + 1.7)} ${f(cx + 3.4)} ${f(cy - 1.7)}`;
            }
            s += `<path d="${seg(d)}" stroke="${c[2]}" stroke-width="13.5"/>` +
              `<path d="${seg(d)}" stroke="${c[1]}" stroke-width="11.3"/>` +
              `<path d="${t}" stroke="${c[2]}" stroke-width=".9" stroke-linecap="round"/>`;
          }
        }
      }
      return base(w, h, c[0]) + `<g fill="none">` +
          `<path d="${rib}" stroke="${c[2]}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>${s}</g>`;
    },
  },
  // a French braid, the quilter's pattern: strips laid left over right, the colour turning every pair
  "evermore": {
    ink: ["#2b1c10", "#efdcb4", "#e3b069", "#cc7033", "#a4532a", "#3f4a2c", "#6b4526"],
    draw(w, h, c, o) {
      const n = w < 150 ? 2 : fit(w, 53), cw = w / n, H = cw / 2, t = 13, m = Math.ceil((h + H) / t) + 3;
      let s = "";
      for (let i = 0; i < n; i++) {
        let g = "";
        for (let k = 0; k < m; k++) {
          const y = h + H + t * 2 - k * t, d = k % 2 ? 1 : -1;
          g += `<path d="M${f(d * H)} ${f(y - H)}L${f(-d * t / 2)} ${f(y + t / 2)}L${f(d * t / 2)} ${f(y + t * 1.5)}L${f(d * H)} ${f(y - H +
                t * 2)}Z" fill="${c[1 + (k >> 1) % 6]}"/>`;
        }
        s += `<clipPath id="${o.id}b${i}"><rect x="${f(-H)}" width="${f(cw)}" height="${h}"/></clipPath>` +
          `<g transform="translate(${f((i + 0.5) * cw)} 0)"><g clip-path="url(#${o.id}b${i})">${g}</g>` +
          `${i ? `<path d="M${f(-H)} 0V${h}"/>` : ""}</g>`;
      }
      return base(w, h, c[6]) + `<g stroke="${c[0]}" stroke-width="1.1" stroke-linejoin="round">${s}</g>`;
    },
  },
  // the quilter's Attic Windows, thirteen of them lit: one for each sleepless night
  "Midnights": {
    ink: ["#141b3a", "#1b2550", "#5365b4", "#8f98da", "#f6d68f"],
    draw(w, h, c) {
      const map = WINDOWS[h > w * 1.08 ? "tall" : w > h * 1.08 ? "wide" : "square"], ny = map.length, nx = map[0].length,
        u = w / nx, v = h / ny, e = Math.min(5, u * 0.23);
      let dark = "", lit = "", left = "", foot = "", line = "";
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const x = i * u, y = j * v, X = x + u, Y = y + v, pane = `M${f(x + e)} ${f(y)}H${f(X)}V${f(Y - e)}H${f(x + e)}Z`;
          if (map[j][i] === "#") lit += pane; else dark += pane;
          left += `M${f(x)} ${f(y)}H${f(x + e)}V${f(Y - e)}L${f(x)} ${f(Y)}Z`;
          foot += `M${f(x)} ${f(Y)}L${f(x + e)} ${f(Y - e)}H${f(X)}V${f(Y)}Z`;
          line += `M${f(x + e)} ${f(y)}V${f(Y - e)}H${f(X)}M${f(x + e)} ${f(Y - e)}L${f(x)} ${f(Y)}`;
        }
      }
      for (let i = 1; i < nx; i++) line += `M${f(i * u)} 0V${h}`;
      for (let j = 1; j < ny; j++) line += `M0 ${f(j * v)}H${w}`;
      return base(w, h, c[1]) + `<path d="${dark}" fill="${c[1]}"/><path class="q-lit" d="${lit}" fill="${c[4]}"/>` +
          `<path d="${left}" fill="${c[2]}"/><path d="${foot}" fill="${c[3]}"/>` +
          `<path d="${line}" fill="none" stroke="${c[0]}" stroke-width=".9"/>`;
    },
  },
  // a manuscript printed on calico: a hand that says nothing, on the slant and off every edge
  "The Tortured Poets Department": {
    ink: ["#cfb98f", "#3a2c22"],
    draw(w, h, c, o) {
      // pen gestures, not letters, so it can never be read as a word: a tall loop, a tail, arches, a small loop, a wave
      const G = [
        ["c5-3 8.5-13.5 6-16.5c-2.5-2-5.5 7-3 16.5", 3], ["c4 1 5 13 1.5 14c-3 0-1.5-9 4.5-14", 6], [
          "c1.5-5 3.5-7 4-4.5c.4 2-.6 4.5.4 4.5c1.5-5 3.5-7 4-4.5c.4 2-.4 4.5 1.6 4.5", 10,
        ], ["c4 0 6.5-6.5 3.8-7.5c-3-.5-4.8 7.5 2.2 7.5", 6], ["c1.5 0 2-5 3-5c1 0 .5 5 2 5c1.5 0 2-5 3-5c1 0 .5 5 2 5", 10],
      ];
      // a small hand: a loop over a tail has to fit between two lines
      const Z = 0.67, lh = 21 / Z, R = 11 * Math.PI / 180, reach = Math.hypot(w, h) / 2 / Z + 24;
      let s = "", cut = "", was = -1, q = 0, struck = 0, last = -1;
      for (let y = -reach + 6; y < reach + 10; y += lh, q++) {
        let x = -reach - o.r() * 26;
        while (x < reach) {
          const from = x, n = 2 + Math.floor(o.r() * 4);
          let d = `M${f(x)} ${f(y)}`;
          for (let i = 0; i < n; i++) {
            let z = Math.floor(o.r() * 5);
            if (z === was) z = (z + 1 + Math.floor(o.r() * 4)) % 5;
            was = z;
            d += G[z][0];
            x += G[z][1];
          }
          s += d;
          const cx = (from + x) / 2, X = (cx * Math.cos(R) + y * Math.sin(R)) * Z + w / 2, Y = (-cx * Math.sin(R) +
                y * Math.cos(R)) * Z + h / 2;
          if (x - from > 20 && struck < 2 && q !== last && X > 38 && X < w - 38 && Y > 24 &&
            Y < (o.lb ? o.lb[1] - 14 : h - 24)) {
            struck++;
            last = q;
            cut += `M${f(from - 1.5)} ${f(y - 2.2)}L${f(x + 1.5)} ${f(y - 4.4)}M${f(from - 0.5)} ${f(y + 0.4)}L${f(x + 1)} ${f(y - 1.6)}`;
          }
          x += 8.5;
        }
      }
      return base(w, h, c[0]) +
        `<g transform="translate(${f(w / 2)} ${f(h / 2)}) rotate(-11) scale(${Z})" fill="none" stroke="${c[1]}" stroke-linecap="round" stroke-linejoin="round">` +
          `<path d="${s}" stroke-width="1.9"/><path d="${cut}" stroke-width="2.3"/></g>`;
    },
  },
  // deco fans, each row standing in front of the last
  "The Life of a Showgirl": {
    ink: ["#e67b2d", "#8d3710", "#fcdcab", "#7cc3ab", "#24705c", "#def2e6"],
    draw(w, h, c) {
      // half a fan between the rows: any more and the flat of the fan behind shows through
      const n = fit(w, 56), R = w / n / 2, v = R / 2, m = Math.ceil(h / v) + 2;
      let s = "";
      const fan = ([body, line, pale]) => {
        let ribs = "", tips = "";
        for (let i = 3; i < 9; i++) {
          const a = Math.PI * i / 11;
          ribs += `M${f(-Math.cos(a) * R * 0.3)} ${f(-Math.sin(a) * R * 0.3)}L${f(-Math.cos(a) * R * 0.77)} ${f(-Math.sin(a) * R * 0.77)}`;
        }
        for (let i = 0; i < 11; i++) {
          const a = Math.PI * (i + 0.5) / 11;
          tips += disc(-Math.cos(a) * R * 0.87, -Math.sin(a) * R * 0.87, R * 0.085);
        }
        return `<path d="M${f(-R)} 0A${f(R)} ${f(R)} 0 0 1 ${f(R)} 0Z" fill="${line}"/>` +
          `<path d="M${f(-R + 0.9)} 0A${f(R - 0.9)} ${f(R - 0.9)} 0 0 1 ${f(R - 0.9)} 0Z" fill="${body}"/>` +
          `<path d="${tips}" fill="${pale}"/>` +
          `<path d="${ribs}" stroke="${line}" stroke-width="1.2" stroke-linecap="round"/>`;
      };
      const F = [fan([c[0], c[1], c[2]]), fan([c[3], c[4], c[5]])];
      for (let j = 0; j <= m; j++) {
        for (let i = 0; i <= n; i++) {
          const x = j % 2 ? i * R * 2 : (i + 0.5) * R * 2;
          if (x > w + 1) continue;
          s += `<g transform="translate(${f(x)} ${f((j + 0.4) * v)})">${F[j % 3 === 1 ? 1 : 0]}</g>`;
        }
      }
      return base(w, h, c[1]) + s;
    },
  },

  /* The four collections, which are not albums. Only the Songbook's headings wear these: a patch on the quilt is an album
     that can be played and beaten, and none of the four can. */
  // a tree farm in the snow: the quilter's pine tree, half in each of two greens, planted in rows
  "Holiday Collection": {
    ink: ["#c3dfec", "#24513f", "#3f7f60", "#fffaf0", "#b43a42", "#6b4526"],
    draw(w, h, c, o) {
      const half = (d) => {   // a tree is two cloths, one either side of its trunk
        let s = "";
        for (const [y, a, b, t] of [[-14, 0, 7.5, 9.5], [-6.5, 3, 11, 9.5], [1, 5.5, 14.5, 10.5]]) s += `M0 ${y}L${d * a} ${y}L${d * b} ${y + t}H0Z`;
        return s;
      };
      const tree = `<path d="M-2.2 11H2.2V17H-2.2Z" fill="${c[5]}"/><path d="${half(-1)}" fill="${c[1]}"/><path d="${half(1)}" fill="${c[2]}"/>` +
        `<path d="M0-20.2L1.6-16.3 5.8-16 2.6-13.3 3.6-9.2 0-11.4-3.6-9.2-2.6-13.3-5.8-16-1.6-16.3Z" fill="${c[4]}"/>`;
      // set out whole, clear of the thread, each row standing in its own snow and in the gaps of the last
      const low = (o.lb ? o.lb[1] : h - KEEP) - 1, rows = Math.max(1, Math.round((low - KEEP) / 30)), py = (low - KEEP) / rows, k = Math.min(1, py / 37),
        x0 = KEEP + 14.5 * k, n = Math.max(2, Math.floor((w - x0 * 2) / (30 * k)) + 1), px = (w - x0 * 2) / (n - 1), waves = fit(w, 28), q = w / waves / 2;
      let s = "";
      for (let j = 0; j < rows; j++) {
        const y = KEEP + (j + 1) * py, odd = j % 2;
        let drift = `M0 ${f(y - 3.4)}`;
        for (let i = 0; i < waves * 2; i++) drift += `q${f(q / 2)} ${(i + j) % 2 ? 2.2 : -2.2} ${f(q)} 0`;
        for (let i = 0; i < n - odd; i++) s += `<g class="qm" transform="translate(${f(x0 + (i + odd / 2) * px)} ${f(y - 17.4 * k)}) scale(${f(k)})">${tree}</g>`;
        s += `<path d="${drift}V${f(j === rows - 1 ? h : y + 1.4)}H0Z" fill="${c[3]}"/>`;
      }
      return base(w, h, c[0]) + s;
    },
  },
  // strips of film: the moon comes up over the hills one frame at a time, and goes down again
  "Songs From Movies": {
    ink: ["#2f6b4f", "#122c21", "#8cc0a2", "#f6dc92", "#e9ead2", "#1f4d38"],
    draw(w, h, c) {
      // the strips run through from seam to seam, with cloth enough either side for the thread
      const n = fit(w - 27, 43), sp = (w - 27 + 6) / n, sw = sp - 6, m = fit(h, 28), fh = h / m, hole = fh / 4, side = sw * 0.17, fw = sw - side * 2, all = n * (m - 1);
      let film = "", holes = "", sky = "", moon = "", hill = "";
      for (let i = 0; i < n; i++) {
        const x = 13.5 + i * sp;
        film += `M${f(x)} 0h${f(sw)}V${h}h${f(-sw)}Z`;
        for (let k = 0; k < m * 4; k++) for (const X of [x + side / 2 - 1.5, x + sw - side / 2 - 1.5]) holes += `M${f(X)} ${f((k + 0.5) * hole - 2)}h3v4h-3Z`;
        for (let j = 0; j <= m; j++) {
          const X = x + side, y = (j - 0.5) * fh + 1.5, H = fh - 3, t = (i * (m - 1) + j - 0.5) / all, b = y + H;
          sky += `M${f(X)} ${f(y)}h${f(fw)}v${f(H - 0.6)}h${f(-fw)}Z`;
          if (j && j < m) moon += disc(X + fw * (0.2 + t * 0.6), b - H * 0.3 - Math.sin(t * Math.PI) * H * 0.42, 4);
          hill += `M${f(X)} ${f(b)}v${f(-H * 0.26)}C${f(X + fw * 0.16)} ${f(b - H * 0.5)} ${f(X + fw * 0.32)} ${f(b - H * 0.46)} ${f(X + fw * 0.52)} ${f(b - H * 0.2)}C${f(X + fw * 0.68)} ${f(b - H * 0.36)} ${f(X + fw * 0.84)} ${f(b - H * 0.4)} ${f(X + fw)} ${f(b - H * 0.3)}V${f(b)}Z`;
        }
      }
      return base(w, h, c[0]) + `<path d="${film}" fill="${c[1]}"/><path d="${sky}" fill="${c[2]}"/><path d="${moon}" fill="${c[3]}"/>` +
        `<path d="${hill}" fill="${c[5]}"/><path d="${holes}" fill="${c[4]}"/>`;
    },
  },
  // letters in the post, back and front by turns, every one addressed to somebody else
  "Written for Others": {
    ink: ["#7e7634", "#fdf4df", "#e6d5a6", "#3d3916", "#b43a42", "#35557f"],
    draw(w, h, c, o) {
      const X = 20, Y = 12.6, low = o.lb ? o.lb[1] - 1 : h - KEEP;
      // pen gestures, not letters, so a name can never be read as a word: a tall loop, arches, a small loop, a wave
      const G = ["c5-3 8.5-13.5 6-16.5c-2.5-2-5.5 7-3 16.5", "c1.5-5 3.5-7 4-4.5c.4 2-.6 4.5.4 4.5c1.5-5 3.5-7 4-4.5c.4 2-.4 4.5 1.6 4.5", "c4 0 6.5-6.5 3.8-7.5c-3-.5-4.8 7.5 2.2 7.5",
        "c1.5 0 2-5 3-5c1 0 .5 5 2 5c1.5 0 2-5 3-5c1 0 .5 5 2 5"], sign = (l) => [...l].map((k) => G[k]).join("");
      const TO = ["01323", "32013", "20310"];
      const card = `<path d="M${-X} ${-Y}H${X}V${Y}H${-X}Z" fill="${c[1]}" stroke="${c[3]}" stroke-width="1.3" stroke-linejoin="round"/>`;
      const back = card + `<path d="M${-X} ${Y}L-3 .5H3L${X} ${Y}Z" fill="${c[2]}" stroke="${c[3]}" stroke-width="1.1" stroke-linejoin="round"/>` +
        `<path d="M${-X} ${-Y}L-2 3.2Q0 4.6 2 3.2L${X} ${-Y}Z" fill="${c[1]}" stroke="${c[3]}" stroke-width="1.3" stroke-linejoin="round"/>` +
        `<path d="${disc(0, 2.4, 4.6)}" fill="${c[4]}" stroke="${c[3]}" stroke-width="1"/>`;
      const front = (name) => card + `<path d="M9.4-9.6H16.6V-1H9.4Z" fill="${c[4]}"/><path d="M11-8H15V-2.6H11Z" fill="${c[2]}"/>` +
        `<g fill="none" stroke="${c[5]}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path transform="translate(-15.5 1) scale(.56)" d="M0 0${sign(name)}"/>` +
        `<path transform="translate(-15.5 7.8) scale(.56)" d="M0 0${sign("313")}"/></g>`;
      // whole, clear of the thread, and laid not quite straight
      const n = Math.max(1, Math.floor((w - KEEP * 2 + 4) / 45)), m = Math.max(1, Math.floor((low - KEEP + 3) / 29)), gx = (w - KEEP * 2) / n, gy = (low - KEEP) / m;
      let s = "";
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++)
        s += at(KEEP + (i + 0.5) * gx, KEEP + (j + 0.5) * gy, [-1.6, 1.4, 1.8, -1.2, -1, 1.6][(j * 2 + i) % 6], 1, (i + j) % 2 ? front(TO[j % 3]) : back, 1, "qm");
      return base(w, h, c[0]) + s;
    },
  },
  // two ribbons woven together, hers one way and theirs the other, over and under
  Collaborations: {
    ink: ["#33111e", "#8d3a57", "#d58a98", "#f6ddd2", "#c0798a"],
    draw(w, h, c) {
      // Both run corner to corner on one square net, a whole number to each side, so the seams meet at crossings. Each piece is
      // the part of a ribbon that lies on top: from the edge of the one before to the edge of the next.
      const n = fit(w, 37.4), m = fit(h, 37.4), px = w / n, py = h / m, z = 0.175, L = 0.5 - z - 0.012;
      const A = ["", ""], B = ["", ""];
      for (let j = 0; j <= m * 2; j++) for (let i = j % 2; i <= n * 2; i += 2) {
        const x = i * px / 2, y = j * py / 2, d = i % 2 ? -1 : 1, T = i % 2 ? B : A,
          p = (a, b) => `${f(x + (a + b) * px)} ${f(y + d * (a - b) * py)}`, bar = (b, e) => `M${p(-L, b)}L${p(L, b)}L${p(L, e)}L${p(-L, e)}Z`;
        T[0] += bar(-z, z);
        T[1] += bar(-z + 0.045, -z + 0.08) + bar(z - 0.08, z - 0.045);
      }
      return base(w, h, c[0]) + `<path d="${A[0]}" fill="${c[1]}"/><path d="${A[1]}" fill="${c[2]}"/><path d="${B[0]}" fill="${c[3]}"/><path d="${B[1]}" fill="${c[4]}"/>`;
    },
  },
};

// thirteen lit, none of them where the thread or the label would cover it whole
const WINDOWS = {
  tall: [".......", ".#..#..", "...#.#.", ".##..#.", "...##..", ".#...#.", "..#.#..", "......."], wide: [
    "..........", ".##...#...", "...#.#..#.", ".#..#.##..", "..#..#..#.", "..........", "..........",
  ], square: ["........", ".#..#...", "...#..#.", ".##..#..", "....#...", ".#.#..#.", "..#..#..", "........"],
};

// a gull in three beats of the wing, going left: the far wing, the body, the beak, and the near wing over it
const GULL = [
  {
    far: "M-3 .5C-5.5-5-9-10-15.5-13.5-10.5-14.5-5-12-1.5-7.5.5-5 1.5-2 2 1Z",
    farTip: "M-15.5-13.5C-10.5-14.5-7.5-13.5-5.2-11.6-8.5-12-10.5-11.6-11.7-10.9-12.8-12-14-12.8-15.5-13.5Z",
    body: "M-13 2C-12.5-.4-9.5-1.5-7-.6-2-1.4 4-.4 9 2.2L16 3 15.5 5.8 8.5 5.6C3 7.4-4 7.2-7.8 4.6-10 4.9-12.5 4-13 2Z",
    beak: "M-12.8.9L-17 2.7-12.4 3.4Z",
    near: "M-5.5 1.5C-4.5-5.5-.5-11.5 6.5-15 10.5-17 15-17.6 19-17 13.5-13.5 10.5-9.5 8.5-4.5 7-1 4.5 2 1 3.6-1.5 4.2-4.5 3.2-5.5 1.5Z",
    nearTip: "M19-17C15-17.6 11.5-17.2 8.3-15.9 11-15.2 12.7-13.8 13.2-12.2 14.8-14 16.7-15.7 19-17Z",
  }, {
    far: "M-3 .6C-7-3.5-11-6-18-6.5-13.5-8.8-7-8.5-2.5-5 0-3 1.5-1 2 1Z",
    farTip: "M-18-6.5C-14.5-8.3-11-8.5-7.8-7.6-10.5-7-12.3-6.2-13.3-5.7-14.7-6.1-16.2-6.4-18-6.5Z",
    body: "M-13 2C-12.5-.4-9.5-1.5-7-.6-2-1.4 4-.4 9 2.2L16 3 15.5 5.8 8.5 5.6C3 7.4-4 7.2-7.8 4.6-10 4.9-12.5 4-13 2Z",
    beak: "M-12.8.9L-17 2.7-12.4 3.4Z",
    near: "M-5.5 1.5C-3-4.5 2-8.5 9-9.6 13.5-10.2 18-9.5 21.5-7.5 15.5-6.5 11.5-4.5 8.5-1.5 6 1 3.5 3 .5 3.7-2 4.2-4.7 3.3-5.5 1.5Z",
    nearTip: "M21.5-7.5C18.5-9.2 15-10 11.5-9.9 13.6-8.7 14.6-7.2 14.7-5.5 16.7-6.5 19-7.2 21.5-7.5Z",
  }, {
    far: "M-2.5.5C-6.5-4-9.5-9-10.5-16-5.5-13-1.5-9 1-3.5 1.8-1.5 2 0 2 1Z",
    farTip: "M-10.5-16C-8-14.6-5.8-12.9-3.9-10.9-6-11-7.8-10.7-9.2-10.1-10-12-10.3-14-10.5-16Z",
    body: "M-13 2C-12.5-.4-9.5-1.5-7-.6-2-1.4 4-.4 9 2.2L16 3 15.5 5.8 8.5 5.6C3 7.4-4 7.2-7.8 4.6-10 4.9-12.5 4-13 2Z",
    beak: "M-12.8.9L-17 2.7-12.4 3.4Z",
    near: "M-5.5 1.5C-5-6-1.5-13.5 5.5-20 6.2-13.5 7.5-7 9.5-1.8 8 1.5 4.5 3.3 1 3.7-1.5 4.2-4.5 3.2-5.5 1.5Z",
    nearTip: "M5.5-20C3.6-18.2 2-16.3.6-14.4 2.7-15 4.9-14.7 6.7-13.5 6.2-15.7 5.8-17.9 5.5-20Z",
  },
];

// the paper pattern: each of the cloth's inks as a strength of the album's one colour, 0 being the bare paper
const PRINT = {
  "Taylor Swift": [0, 2, 0, 1], "Fearless": [0, 1, 2, 3], "Speak Now": [0, 2, 0, 3], "Red": [0, 1, 2, 3, 2], "1989": [
    0, 3, 3, 1, 2, 3,
  ], "reputation": [2, 0, 1, 3, 1], "Lover": [0, 1, 2, 3], "folklore": [0, 1, 3], "evermore": [3, 0, 1, 2, 0, 1, 2],
  "Midnights": [3, "pane", 1, "sill", "lit"], "The Tortured Poets Department": [0, 3],
  "The Life of a Showgirl": [1, 3, 0, 2, 3, 0],
};

// what an album is in one colour: its strips in the border, and its paper pattern (the second is for night)
const KEY = {
  "Taylor Swift": ["#2a8c85", "#8fd6cc"], "Fearless": ["#d39a34", "#ecc873"], "Speak Now": ["#71468a", "#c9a6e0"], "Red": [
    "#b5302d", "#ef9a8c",
  ], "1989": ["#7bb3d8", "#a9d6f2"], "reputation": ["#2b2a2e", "#bdb9c2"], "Lover": ["#ee9dbd", "#f6bcd2", "#d2568f"],
  "folklore": ["#a7a397", "#d6d2c7", "#827e74"], "evermore": ["#8a4f2a", "#dba877"], "Midnights": ["#2f3d78", "#a5afe8"],
  "The Tortured Poets Department": ["#cfb98f", "#e3d2ad", "#a07f45"], "The Life of a Showgirl": ["#e67b2d", "#f5ae78"],
};

// the wrong side of each cloth, seen where its corner is turned back
const BACK = {
  "Taylor Swift": "#9fd0c8", "Fearless": "#ecd39b", "Speak Now": "#c0a5cf", "Red": "#dc9c93", "1989": "#d3e7f3",
  "reputation": "#b9b6bd", "Lover": "#fcebf1", "folklore": "#e0ddd4", "evermore": "#dcc3a4", "Midnights": "#a9b2e0",
  "The Tortured Poets Department": "#eadfc6", "The Life of a Showgirl": "#f0b991",
};

// where the marks for the stitches still to come have to be dark
const PALE = new Set(["Holiday Collection", "1989", "Lover", "folklore", "The Tortured Poets Department"]);

/* ---------- sewing ---------- */
// The four sides, clockwise from the top right corner, so a patch part sewn has a place it has got to.
// With a label in the bottom seam, that side is two short runs, one either side of it.
function sides(c, ins, b, clear) {
  const x0 = c.x0 + ins, y0 = c.y0 + ins, x1 = c.x1 - ins, y1 = c.y1 - ins;
  // a label nearly as wide as its patch: the sides stop above it
  const foot = b && Math.min(b.x - c.x0, c.x1 - b.x - b.w) < ins + 3.5 ? b.y - 4 + clear : y1;
  return [
    [x1, y0, x1, foot, 0], ...(b
      ? [[x1, y1, b.x + b.w + 4.5 - clear, y1, 1], [x0, y1, b.x - 4.5 + clear, y1, 2]]
      : [[x1, y1, x0, y1, 0]]), [x0, foot, x0, y0, 0], [x0, y0, x1, y0, 0],
  ];
}
function running(c, ins, b, len = 6, gap = 4.4, clear = 3.6) {
  const out = [];
  for (const [x0, y0, x1, y1, bit] of sides(c, ins, b, clear)) {
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / (L || 1), uy = (y1 - y0) / (L || 1), use = (bit === 1
        ? x0 - x1
        : bit === 2 ? x1 - x0 : L) - clear * 2;
    const n = bit ? Math.floor((use + gap) / (len + gap)) : Math.max(1, Math.round((use + gap) / (len + gap))), l = bit
        ? len
        : (use - gap * (n - 1)) / n, set = [];
    for (let i = 0; i < n; i++) {
      const a = clear + i * (l + gap);
      set.push(`M${f(x0 + ux * a)} ${f(y0 + uy * a)}L${f(x0 + ux * (a + l))} ${f(y0 + uy * (a + l))}`);
    }
    out.push(...(bit === 2 ? set.reverse() : set));
  }
  return out;
}

// Gold is chain stitch: one closed ring of links, a whole number to a side, passing behind the label. It lies right on the
// seam, so golds that meet make one lattice; set in with the cream, twelve of them were twelve picture frames.
function chain(c, b, ins = 4.4, want = 6.6) {
  const x0 = c.x0 + ins, y0 = c.y0 + ins, x1 = c.x1 - ins, y1 = c.y1 - ins, k = 3.1;
  let d = "";
  const links = (x, y, X, Y, n) => {
    const L = Math.hypot(X - x, Y - y), ux = (X - x) / L, uy = (Y - y) / L, m = n || Math.round(L / want), s = L / m,
      g = Math.min(1, s / 5);
    for (let i = 0; i < m; i++) {
      const p = (a, v) => `${f(x + ux * (i + a) * s - uy * v * g)} ${f(y + uy * (i + a) * s + ux * v * g)}`;
      d += `M${p(0.03, 0)}C${p(0.25, -2.6)} ${p(0.95, -2.9)} ${p(1, 0)}C${p(0.95, 2.9)} ${p(0.25, 2.6)} ${p(0.03, 0)}Z`;
    }
  };
  links(x0 + k, y0, x1 - k, y0);
  links(x1 - k, y0, x1, y0 + k, 1);
  if (b && Math.min(b.x - c.x0, c.x1 - b.x - b.w) < 9) { links(x1, y0 + k, x1, b.y - 3.4); links(x0, b.y - 3.4, x0, y0 + k); } else {
    links(x1, y0 + k, x1, y1 - k);
    links(x1, y1 - k, x1 - k, y1, 1);
    links(x1 - k, y1, x0 + k, y1);
    links(x0 + k, y1, x0, y1 - k, 1);
    links(x0, y1 - k, x0, y0 + k);
  }
  links(x0, y0 + k, x0 + k, y0, 1);
  return d;
}

// the dark edge is one flat colour: see-through, it went grey wherever it crossed something pale
const thread = (d, col, w, edge) => `<path class="q-thread" d="${d}" fill="none" stroke="${edge}" stroke-width="${f(w + 1.7)}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const edgeOf = (id) => (PALE.has(id) ? "#6f5d45" : "#241810");

/* ---------- a patch laid on, not yet sewn down ---------- */
// Pinking shears: whole teeth on every side, and a whole tooth on every square corner. `run` is the outline as
// [x, y, how the corner points]; a corner that points nowhere is an end of the fold.
function pinked(run) {
  const pts = [], T = 2.6, A = 2.3;
  run.forEach(([x, y, cx, cy, nx, ny], i) => {
    const [X, Y, CX, CY] = run[(i + 1) % run.length], s = cx || cy ? 1 : 0, e = CX || CY ? 1 : 0,
      L = Math.hypot(X - x, Y - y);
    pts.push([x + cx * A * 0.62, y + cy * A * 0.62]);
    if (nx === undefined) return;
    let H = Math.round(L / T);
    if (H % 2 !== (s !== e ? 1 : 0)) H++;
    for (let k = 1; k < H; k++) {
      const up = (s + k) % 2, t = k / H;
      pts.push([x + (X - x) * t + (up ? nx * A : 0), y + (Y - y) * t + (up ? ny * A : 0)]);
    }
  });
  return "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + "Z";
}
const LAP = 6, FOLD = 22;   // how far the unsewn cloth stops short of the seam, and how much of its corner is turned back
function laid(c) {
  const x0 = c.x0 + LAP, y0 = c.y0 + LAP, x1 = c.x1 - LAP, y1 = c.y1 - LAP, X = x1 - FOLD, Y = y0 + FOLD;
  return {
    cloth: pinked([
      [x0, y0, -1, -1, 0, -1], [X, y0, 0, 0], [x1, Y, 0, 0, 1, 0], [x1, y1, 1, 1, 0, 1], [x0, y1, -1, 1, -1, 0],
    ]),
    flap: pinked([[X, y0, 0, 0, -1, 0], [X, Y, -1, 1, 0, 1], [x1, Y, 0, 0]]),
    X,
    Y,
  };
}

/* ---------- the label ---------- */
let pen = null;
const inkOf = (t, px, of) => {
    pen = pen || document.createElement("canvas").getContext("2d");
    pen.font = `700 ${px}px ${of}`;
    const m = pen.measureText(t);
    return {
      l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent,
      down: Math.max(0, m.actualBoundingBoxDescent),
    };
  }, HAND = "Caveat", TYPE = '"Courier Prime"';

// Labels are laid out from measured lettering, so a page drawn before its faces arrive has to be drawn again.
export const QUILT_FACES = [`700 22px ${HAND}`, `700 13px ${TYPE}`];
// One size for all twelve: the biggest that lets the longest name and the widest score sit inside the patch it has. Where
// that would be too small to read (a narrow phone, or large text), the score goes under the name instead.
function lettering(cs, by, step, slim) {
  const cap = (slim ? 19 : 21) + step, big = 13 + Math.max(0, step), fits = (px, sc, pad, gap, two) => {
      const fig = inkOf("13/13", sc, TYPE).w;
      return cs.every((c) => {
          const nm = inkOf(by[c.id].name, px, HAND).w;
          return (two ? Math.max(nm, fig) : nm + gap + fig) + pad * 2 <= c.x1 - c.x0 - 9;
        }) && { px, sc, pad, gap, fig, two, h: two ? Math.round(px * 0.8 + sc * 0.8 + 13) : Math.round(px * 0.95 + 6) };
    };
  for (let px = cap; px >= 9; px -= 0.5) {
    const S = fits(px, Math.max(11, Math.min(big, Math.round(px * 1.4) / 2)), px >= 19 ? 10 : px >= 16 ? 8 : 6, px >= 19
        ? 9
        : px >= 16 ? 7 : 5, false);
    if (S && slim && px < 16.5 + step * 1.5) break;
    if (S) return S;
  }
  for (let px = cap; ; px -= 0.5) {
    const S = fits(px, big, 9, 0, true);
    if (S || px <= 9) return S || fits(9, 9, 2, 0, true) || { px: 9, sc: 9, pad: 2, gap: 0, fig: 30, two: true, h: 27 };
  }
}

// Set for 13/13, the widest score there is, so neither the tag nor the name changes as you get better.
function tagBox(e, c, S) {
  const nm = inkOf(e.name, S.px, HAND),
    w = Math.round(((S.two ? Math.max(nm.w, S.fig) : nm.w + S.gap + S.fig) + S.pad * 2) / 2) * 2;
  return { nm, w, h: S.h, x: Math.round((c.x0 + c.x1) / 2 - w / 2), y: c.y1 - S.h };
}
function tag(e, c, S) {
  const b = tagBox(e, c, S), { x, y, w, h } = b, Y = y + h, score = e.played ? `${e.best}/${PAGES}` : `/${PAGES}`,
    si = inkOf(score, S.sc, TYPE), wide = inkOf(`13/${PAGES}`, S.sc, TYPE),
    k = e.played ? (e.perfect ? " is-gold" : "") : " is-paper";
  const mid = S.two ? y + 5 + S.px * 0.36 : y + (h + 1) / 2, foot = f(S.two ? Y - 5.5 : mid + wide.up / 2 - 0.3),
    left = S.two ? x + w / 2 - b.nm.w / 2 : x + S.pad,
    right = S.two ? x + w / 2 + (e.played ? si.w : wide.w) / 2 : x + w - S.pad;
  const shape = `M${x} ${Y}V${y + 1.5}Q${x} ${y} ${x + 1.5} ${y}H${x + w - 1.5}Q${x + w} ${y} ${x + w} ${y + 1.5}V${Y}`;
  return `<g class="q-tag${k}" aria-hidden="true">` +
    `${e.played ? `<path d="${shape}Z" fill="#140c04" opacity=".3" transform="translate(1.5 0)"/>` : ""}<path class="q-plate" d="${shape}"/>` +
    `<text class="q-nm" x="${f(left + b.nm.l)}" y="${f(mid + b.nm.up / 2 - (b.nm.up > S.px * 0.5 ? 0.8 : 0) - (S.two ? 0 : b.nm.down * 0.2))}" style="font-size:${S.px}px">` +
    `${e.name}</text><text class="q-sc" x="${f(right - si.w + si.l)}" y="${foot}" style="font-size:${S.sc}px">` +
    `${score}</text>` +
    `${quiltStarred(e)
        ? `<text class="q-sc" x="${f(right + 0.8)}" y="${foot}" style="font-size:${f(Math.min(S.sc * 0.86, 12.4))}px">*</text>`   // in the label's own margin, and clear of its edge
        : ""}${e.played ? "" : `<path class="q-blank" d="M${f(right - wide.w)} ${foot}H${f(right - si.w - 1.5)}"/>`}</g>`;
}

/* ---------- one patch ---------- */
// `b` is its label's box, or nothing where it is drawn without one.
function patch(e, c, id, b) {
  const w = c.x1 - c.x0, h = c.y1 - c.y0, lb = b && [b.x - c.x0, b.y - c.y0, b.x + b.w - c.x0, h], cloth = CLOTH[e.id],
    half = e.played && !e.beaten;
  const art = (inks) => `<g transform="translate(${c.x0} ${c.y0})">${cloth.draw(w, h, inks, {
            r: rng(hash(e.id) + 5), id, lb,
          })}</g>`, hold = (d, s) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${s}</g>`,
    box = `M${c.x0} ${c.y0}H${c.x1}V${c.y1}H${c.x0}Z`;
  if (!e.played) {
    return `<g class="q-paper" style="--q-day:${KEY[e.id][2] || KEY[e.id][0]};--q-night:${KEY[e.id][1]}">` +
      `${hold(box, art(PRINT[e.id].map((k) => `var(--q-p${k === +k ? k : "-" + k})`)))}<path d="${running(c, 7, b).join("")}" fill="none" stroke="var(--q-lead)" stroke-width="1.2" stroke-linecap="round"/>` +
      `</g>`;
  }
  if (half) {
    const cut = laid(c), all = running(c, 10.5, b).filter((d) => {
        const v = d.match(/-?[\d.]+/g).map(Number);
        return !(Math.max(v[0], v[2]) > cut.X - 5 && Math.min(v[1], v[3]) < cut.Y + 5);
      }), n = Math.round(all.length * Math.min(e.best, BEAT - 1) / BEAT);
    return `<path d="${box}" fill="var(--q-p0)"/>` +
        `<path d="${cut.cloth}" fill="#140c04" opacity=".24" transform="translate(.8 1.8)"/>` +
        `${hold(cut.cloth, art(cloth.ink) +
              `<path d="${cut.flap}" fill="#140c04" opacity=".34" transform="translate(.6 2.2)"/>`)}<path d="${cut.cloth}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>` +
        `<path class="q-fold" d="${cut.flap}" fill="${BACK[e.id]}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>` +
      (n < all.length
        ? `<path d="${all.slice(n).join("")}" fill="none" stroke="${PALE.has(e.id) ? "#4a3a26" : "#fff6e2"}" stroke-opacity=".5" stroke-width="1.1" stroke-linecap="round"/>`
        : "") + (n ? thread(all.slice(0, n).join(""), CREAM, 1.9, edgeOf(e.id)) : "");
  }
  return hold(box, art(cloth.ink)) + (e.perfect
      ? thread(chain(c, b), GOLD, 1.6, PALE.has(e.id) ? "#6a4710" : "#2f1d06")
      : thread(running(c, 7, b).join(""), CREAM, 1.9, edgeOf(e.id)));
}

/* ---------- how the blanket is cut ---------- */
const T = "Taylor Swift", F = "Fearless", S = "Speak Now", R = "Red", N = "1989", REP = "reputation", L = "Lover",
  K = "folklore", E = "evermore", M = "Midnights", TT = "The Tortured Poets Department", SG = "The Life of a Showgirl";

// Each band: its share of the height, then its columns as [share of the width, the albums down it with their shares].
// Both read in the order the albums came out. The stacked pair steps down the wide one from left to right.
const CUT = {
  wide: {
    h: 584,
    bands: [
      [202, [[216, [[T, 1], [F, 1]]], [178, [[S, 1]]], [156, [[R, 1]]]]],
      [184, [[160, [[N, 1]]], [230, [[REP, 1], [L, 1]]], [160, [[K, 1]]]]],
      [198, [[156, [[E, 1]]], [174, [[M, 1]]], [220, [[TT, 1], [SG, 1]]]]],
    ],
  },
  slim: {
    h: 636,
    bands: [
      [108, [[170, [[T, 1]]], [132, [[F, 1]]]]],
      [110, [[158, [[S, 1]]], [144, [[R, 1]]]]],
      [110, [[130, [[N, 1]]], [172, [[REP, 1]]]]],
      [110, [[160, [[L, 1]]], [142, [[K, 1]]]]],
      [112, [[138, [[E, 1]]], [164, [[M, 1]]]]],
      [110, [[170, [[TT, 1]]], [132, [[SG, 1]]]]],
    ],
  },
};
function cells(cut, W) {
  const H = cut.h, out = [], sum = (a) => a.reduce((t, v) => t + v[0], 0), all = sum(cut.bands);
  let ya = 0;
  for (const [bh, cols] of cut.bands) {
    const y0 = Math.round(ya / all * H);
    ya += bh;
    const y1 = Math.round(ya / all * H), cw = sum(cols);
    let xa = 0;
    for (const [w, stack] of cols) {
      const x0 = Math.round(xa / cw * W);
      xa += w;
      const x1 = Math.round(xa / cw * W), t = stack.reduce((q, v) => q + v[1], 0);
      let sa = 0;
      for (const [id, s] of stack) {
        const a = Math.round(y0 + sa / t * (y1 - y0));
        sa += s;
        out.push({ id, x0, y0: a, x1, y1: Math.round(y0 + sa / t * (y1 - y0)) });
      }
    }
  }
  return out;
}

// Every seam once: ink where either side is sewn, pencil where both are still paper. A seam runs just past the middle
// of the one it meets and no further: carried to its far edge, the two edges showed as a tick.
function seams(cs, by, W, H) {
  let ink = "", lead = "";
  const cuts = (k, v) => [
      ...new Set(cs.flatMap((c) => (k === "x" ? (c.y0 === v || c.y1 === v ? [c.x0, c.x1] : []) : (c.x0 === v || c.x1 === v ? [c.y0, c.y1] : [])))),
    ].sort((a, b) => a - b), X = 0.5;
  const seg = (k, v, a, b) => {
    const m = (a + b) / 2, near = cs.filter((c) => 
        k === "x" ? (c.y0 === v || c.y1 === v) && m > c.x0 && m < c.x1 : (c.x0 === v || c.x1 === v) && m > c.y0 && m < c.y1);
    if (near.length < 2) return;
    const d = k === "x" ? `M${f(a - X)} ${v}H${f(b + X)}` : `M${v} ${f(a - X)}V${f(b + X)}`;
    if (near.some((c) => by[c.id].beaten)) ink += d; else lead += d;
  };
  for (const [k, end, at] of [["x", H, (c) => [c.y0, c.y1]], ["y", W, (c) => [c.x0, c.x1]]]) {
    for (const v of new Set(cs.flatMap(at))) {
      const p = v > 0 && v < end ? cuts(k, v) : [];
      for (let i = 1; i < p.length; i++) seg(k, v, p[i - 1], p[i]);
    }
  }
  return `<path d="${lead}" stroke="var(--q-lead)" stroke-width="1.5"/><path d="${ink}" stroke="${INK}" stroke-width="1.5"/>`;
}

// The border: twelve strips to a side, one for each album in order, the way a quilter uses up what is left over. A strip is
// bare paper until its album is sewn in. Four runs of little ones to a side were confetti. The binding turns gold with the last.
function border(W, H, K, list) {
  const Z = 3, B = K + Z, OW = W + B * 2, OH = H + B * 2, done = list.every((e) => e.beaten),
    all = list.every((e) => e.perfect), col = done ? "#dba02c" : "#a63d36";
  let keys = "", ink = "", lead = "", star = "";
  const side = (len, map) => {
    const n = list.length, s = len / n, fills = {};
    for (let i = 0; i < n; i++) {
      const e = list[i % list.length], a = i * s, b = a + s, q = [map(a, 0), map(b, 0), map(b, K), map(a, K)];
      const k = e.beaten ? KEY[e.id][0] : "var(--q-bare)";
      fills[k] = (fills[k] || "") + `M${q.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}Z`;
      if (i) {
        const d = `M${map(a, 0).map(f).join(" ")}L${map(a, K).map(f).join(" ")}`;
        if (e.beaten || list[(i - 1) % list.length].beaten) ink += d; else lead += d;
      }
    }
    keys += Object.entries(fills).map(([k, d]) => `<path d="${d}" fill="${k}"/>`).join("");
  };
  side(W, (u, v) => [B + u, B - v]);
  side(H, (u, v) => [OW - B + v, B + u]);
  side(W, (u, v) => [OW - B - u, OH - B + v]);
  side(H, (u, v) => [B - v, OH - B - u]);
  if (all) {
    star = [[Z, Z], [OW - B, Z], [OW - B, OH - B], [Z, OH - B]].map(([x, y]) => `<g transform="translate(${f(x + K / 2)} ${f(y +
          K / 2)}) scale(${f(K / 15)})">` +
      `<path d="M0-6.5L1.7-1.7 6.5 0 1.7 1.7 0 6.5-1.7 1.7-6.5 0-1.7-1.7Z" fill="#fff3cf"/>` +
      `<path d="M0-4.4L.9-.9 4.4 0 .9.9 0 4.4-.9.9-4.4 0-.9-.9Z" transform="rotate(45)" fill="#fff3cf"/></g>`).join("");
  }
  return {
    B,
    OW,
    OH,
    under: `<rect x="2.5" y="4.5" width="${OW}" height="${OH}" rx="4" fill="#140c04" opacity=".2"/>` +
      `<rect width="${OW}" height="${OH}" rx="4" fill="${col}"/>` +
      `${done
          ? ""
          : `<path d="${[[Z, Z], [OW - B, Z], [OW - B, OH - B], [Z, OH - B]].map(([x, y]) => `M${x} ${y}h${K}v${K}h${-K}Z`).join("")}" fill="var(--q-bare)"/>`}${keys}${star}`,
    over: `<path d="${lead}" stroke="var(--q-lead)" stroke-width="1"/>` +
      `<path d="${ink}" stroke="var(--q-rim)" stroke-width="1"/>` +
      `<path d="M${Z} ${Z}H${OW - Z}V${OH - Z}H${Z}Z" fill="none" stroke="var(--q-rim)" stroke-width="1"/>` +
      `<path d="M${B} ${Z}V${B}H${Z}M${OW - B} ${Z}V${B}H${OW - Z}M${OW - B} ${OH - Z}V${OH - B}H${OW - Z}M${B} ${OH - Z}V${OH - B}H${Z}" fill="none" stroke="var(--q-rim)" stroke-width="1"/>` +
      `<rect x="${B}" y="${B}" width="${W}" height="${H}" fill="none" stroke="var(--q-rim)" stroke-width="1.5"/>` +
      `<rect width="${OW}" height="${OH}" rx="4" fill="none" stroke="var(--q-rim)" stroke-width="1.8"/>`,
  };
}

/* ---------- the page ---------- */
// A run with hints is kept as a best score but sews nothing, so a score its patch doesn't match gets a star.
export const quiltStarred = (e) => (e.best >= PAGES ? !e.perfect : e.best >= BEAT && !e.beaten);
const said = (e) => (e.perfect
    ? `sewn in gold, ${PAGES} of ${PAGES}`
    : e.beaten
      ? `sewn in, best ${e.best} of ${PAGES}`
      : e.played ? `half sewn, best ${e.best} of ${PAGES}` : "not played yet") + (quiltStarred(e) ? " with hints" : "");
let uid = 0;

// The whole blanket, for a page `width` wide. `step` is what the text size setting adds to every size on the page.
export function quiltSVG(list, width, step = 0) {
  const u = ++uid, slim = width < 470, cut = slim ? CUT.slim : CUT.wide, K2 = slim ? 9 : 14,
    W = Math.max(200, Math.floor(width)) - (K2 + 3) * 2 - 2, H = cut.h;
  const cs = cells(cut, W), by = Object.fromEntries(list.map((e) => [e.id, e])), rim = border(W, H, K2, list),
    { B, OW, OH } = rim, S = lettering(cs, by, step, slim);
  const spot = (c) => {
    const w = c.x1 - c.x0, h = c.y1 - c.y0, ring = `x="${c.x0 + 4}" y="${c.y0 + 4}" width="${w - 8}" height="${h - 8}"/>`;
    return `<g class="q-hit" role="button" tabindex="0" data-album="${c.id}" aria-label="${c.id}: ${said(by[c.id])}">` +
      `<rect class="q-area" x="${c.x0}" y="${c.y0}" width="${w}" height="${h}"/>` +
      `<rect class="q-ring" ${ring}<rect class="q-ring q-ring2" ${ring}${tag(by[c.id], c, S)}</g>`;
  };
  return `<svg class="q-svg" role="group" aria-label="Albums" viewBox="-1 -1 ${OW + 2} ${OH + 6}"` +
    ` width="${OW + 2}" height="${OH + 6}">` +
    `<g aria-hidden="true">${rim.under}<g transform="translate(${B} ${B})">` +
    `${cs.map((c) => patch(by[c.id], c, `q${u}${by[c.id].i}`, tagBox(by[c.id], c, S))).join("")}</g>` +
    `<rect class="q-dim" width="${OW}" height="${OH}" rx="4"/></g><g transform="translate(${B} ${B})">` +
    `${cs.map(spot).join("")}<g class="q-over" aria-hidden="true">${seams(cs, by, W, H)}</g></g>` +
    `<g class="q-over" aria-hidden="true">${rim.over}</g></svg>`;
}

// The whole blanket as a picture, in the wide cut or the tall one: no labels on it, and nothing to press.
export function quiltPicture(list, slim) {
  const u = ++uid, cut = slim ? CUT.slim : CUT.wide, K2 = slim ? 9 : 14, W = slim ? 302 : 550, H = cut.h, cs = cells(cut, W),
    by = Object.fromEntries(list.map((e) => [e.id, e])), rim = border(W, H, K2, list), { B, OW, OH } = rim;
  return `<svg class="q-svg" aria-hidden="true" viewBox="-1 -1 ${OW + 2} ${OH + 6}">${rim.under}<g transform="translate(${B} ${B})">` +
    `${cs.map((c) => patch(by[c.id], c, `q${u}${by[c.id].i}`)).join("")}</g><rect class="q-dim" width="${OW}" height="${OH}" rx="4"/>` +
    `<g class="q-over"><g transform="translate(${B} ${B})">${seams(cs, by, W, H)}</g>${rim.over}</g></svg>`;
}

// The scrap that opens the album's own page: a whole 124 patch shown at two thirds, so there is enough cloth to know it by.
export function quiltScrap(e) {
  const s = 124, c = { x0: 0, y0: 0, x1: s, y1: s };
  return `<svg class="q-scrap" aria-hidden="true" viewBox="-1.5 -1.5 ${s + 6} ${s + 8}" width="87" height="88.3">` +
    `<rect x="2.5" y="4" width="${s}" height="${s}" fill="#140c04" opacity=".2"/>` +
    `${patch(e, c, "qb" + ++uid)}<rect class="q-dim" width="${s}" height="${s}"/>` +
    `<rect width="${s}" height="${s}" fill="none" stroke="${e.beaten ? INK : "var(--q-lead)"}" stroke-width="2.2"/>` +
    `</svg>`;
}

// A swatch of an album's cloth, cut out with pinking shears, for the card the dice deal and the Songbook's headings.
// `plain` is the ink of an album that has no cloth yet, which gets plain cotton in it.
export function quiltSwatch(id, plain) {
  const s = 112, c = { x0: 0, y0: 0, x1: s, y1: s }, k = "qs" + ++uid, a = 4, z = s - a,
    cut = pinked([[a, a, -1, -1, 0, -1], [z, a, 1, -1, 1, 0], [z, z, 1, 1, 0, 1], [a, z, -1, 1, -1, 0]]);
  return `<svg aria-hidden="true" viewBox="0 0 ${s + 2} ${s + 4}">` +
    `<path d="${cut}" fill="#140c04" opacity=".28" transform="translate(1.2 2.6)"/><clipPath id="${k}">` +
    `<path d="${cut}"/></clipPath><g clip-path="url(#${k})">` +
    `${CLOTH[id] ? CLOTH[id].draw(s, s, CLOTH[id].ink, { r: rng(hash(id) + 5), id: k }) : `<rect width="${s}" height="${s}" fill="${plain}"/>`}</g>` +
    `<path d="${cut}" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `${thread(running(c, 10, null).join(""), CREAM, 1.9, edgeOf(id))}</svg>`;
}

// Every album needs a cloth, a colour, and a place in both cuts, or it is simply not on the blanket. Names the ones missing.
export const quiltMissing = (albums) => albums.filter((id) => ![CLOTH, PRINT, KEY, BACK].every((t) => t[id]) ||
  ![CUT.wide, CUT.slim].every((c) => cells(c, 300).some((x) => x.id === id)));
export { patch, tag, tagBox, lettering, cells, CUT };   // for the close-up sheet and the tests
