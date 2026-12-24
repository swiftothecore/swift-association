/* The Ruthless Game's metronome: a black lacquer case whose arm is a fountain pen, swinging once for every word the song writes.

   Built rather than sketched. It is a solid with real measurements seen through one camera, so its edges are straight and its
   corners meet, and a line's weight says what the line is (contour, edge, detail). Nothing in here is random: an earlier drawing
   put a hand-drawn shake on every line, and redrawn each frame that shake shivered. The case never moves. Only the arm does,
   with its ink and its shadow.

     metronomeStill()   one standing still: the play page's header, the section sheet, the results card
     liveMetronome()    the one on the page being played
     swingRecord()      the arm's timing on its own, with no drawing in it
     camera(), parts()  the geometry, also used by scripts/ruthless/metronome/stamp.js to print the front page's stamp

   Units are roughly millimetres. y is up, z is toward you. */
const RAD = Math.PI / 180, PI = Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// ---------- colours ----------
export const LACQUER = {
  ink: "#1d1717", front: "#332c2c", frontLit: "#4d4341", side: "#292121", sideLit: "#463b39", top: "#5d524e", edge: "#83746d",
  well: "#8e2328", wall: "#b23a35", plate: "#f7eedb", plateEdge: "#cdb98f", print: "#2b2322", red: "#b02c2c",
  brass: "#d9a441", brassLit: "#f3d48a", brassDark: "#96661d", ivory: "#f6ecd8", ivoryDark: "#d2c1a0",
  enamel: "#c0322f", enamelLit: "#e4695c", enamelDark: "#841d20", shade: "#120c0c",
};
// The same object still in pencil, for a section nobody has played. The greys turn over at night, so they live in styles.css.
export const PENCIL = Object.fromEntries(Object.keys(LACQUER).map((k) => [k, `var(--mmp-${k})`]));

// ---------- drawing ----------
/* `dist` brings the eye close enough for perspective, which only the stamp wants. Left out, the view is parallel, and that is
   what lets the live arm be drawn once and turned by a matrix. */
export function camera({ yaw = 22, pitch = 8, dist = Infinity, yc = 100 } = {}) {
  const ca = Math.cos(yaw * RAD), sa = Math.sin(yaw * RAD), cb = Math.cos(pitch * RAD), sb = Math.sin(pitch * RAD);
  const P = ([x, y, z]) => {
    const X = x * ca - z * sa, Z = x * sa + z * ca, up = y - yc;
    const s = isFinite(dist) ? dist / (dist - (up * sb + Z * cb)) : 1;
    return [X * s, -(up * cb - Z * sb) * s];
  };
  P.above = pitch > 0;
  return P;
}
const n2 = (v) => (Math.round(v * 100) / 100).toString();
const poly = (pts, close = true) => "M" + pts.map((p) => n2(p[0]) + " " + n2(p[1])).join("L") + (close ? "Z" : "");
// A polygon with every corner turned on a small radius, so nothing ends in a spike and nothing is lumpy.
function rounded(pts, r) {
  const N = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(r, la / 2, lb / 2);
    const from = (q, l) => n2(p[0] + (q[0] - p[0]) / l * k) + " " + n2(p[1] + (q[1] - p[1]) / l * k);
    return `${i ? "L" : "M"}${from(a, la)}Q${n2(p[0])} ${n2(p[1])} ${from(b, lb)}`;
  }).join("") + "Z";
}
const fill = (d, c, x = "") => `<path d="${d}" fill="${c}"${x && " " + x}/>`;
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n2(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
const svg = (inner, box, cls = "mm") => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${inner}</svg>`;

// ---------- measurements ----------
const Y0 = 24, Y1 = 180, W0 = 43, W1 = 15.5, D0 = 33, D1 = 13;          // the tapered body: foot and head, half-widths, half-depths
const halfW = (t) => lerp(W0, W1, t), depth = (t) => lerp(D0, D1, t);
const face = (u, t, out = 0) => [u, lerp(Y0, Y1, t), depth(t) + out];     // a point on (or off) the front face
const side = (k, t) => [halfW(t), lerp(Y0, Y1, t), depth(t) * k];         // and on the side one, k -1 at the back
const LEAN = Math.atan((D0 - D1) / (Y1 - Y0));
const PIVOT = 0.125, WELL = 6;
const LAMP_X = 0.37, LAMP_Y = -0.5;   // every shadow falls this far right and down for each unit it falls back
const REACH = 178, RIB = REACH - 1;   // the pen's length from its pivot, and the circle its nib writes on

/* The scale's words come out of "State of Grace", the song the mode is named after, one word each and never a line of it.
   [centre up the case, word, size, colour, then the ink's own centre right of and above the text origin in ems]: Caveat's
   letters do not sit in the middle of their boxes. The marks stop for the lettering, as an engraver would lay them out. */
const SCALE = [
  [0.8345, "grace", 6.9, "print", 0.06, 0.095], [0.6825, "golden", 9.2, "print", 0.043, 0.22],
  [0.514, "fight", 11, "print", 0.1, 0.23], [0.3435, "ruthless", 12.6, "red", 0.088, 0.32],
];
const MARKS = [0.78, 0.748, 0.617, 0.585, 0.443, 0.411, 0.276, 0.244, 0.212];

let uid = 0;
/* Every piece, for one camera. `lod` is a different drawing and not a smaller one: 0 for 150px tall and up, 1 for anything
   below that. Fewer parts, a heavier contour and a thicker pen. `rim` lays a pale line behind the contour, which styles.css
   shows at night to stand the black case off the dark page. */
export function parts(P, { lod = 0, C = LACQUER, contour = null, rim = true } = {}) {
  const id = "mm" + ++uid, small = lod > 0;
  const cw = contour ?? [2.1, 3.8][lod], fat = [1, 1.25][lod], g = [1, 1.18][lod], armLine = [3.6, 5.8][lod];
  const outline = [], paint = [];
  const at = (pts) => pts.map(P);
  const halo = (list, w) => rim
    ? `<g class="mm-rim">${list.map((d) => `<path d="${d}" stroke-width="${n2(w + [1.9, 3][lod])}"/>`).join("")}</g>` : "";
  const contours = (list, w) => halo(list, w) + list.map((d) => line(d, C.ink, w)).join("");

  // ----- the case -----
  const solid = (pts, c) => { const d = rounded(at(pts), 0.4); outline.push(d); paint.push(fill(d, c)); };
  const box = (w0, d0, y0, w1, d1, y1, front, flank, top) => {
    if (P.above) solid([[-w1, y1, d1], [w1, y1, d1], [w1, y1, -d1], [-w1, y1, -d1]], top);
    solid([[w0, y0, d0], [w0, y0, -d0], [w1, y1, -d1], [w1, y1, d1]], flank);
    solid([[-w0, y0, d0], [w0, y0, d0], [w1, y1, d1], [-w1, y1, d1]], front);
  };
  const edge = (a, b, c = C.edge, w = 1) => paint.push(line(poly(at([a, b]), false), c, w * fat));
  const foot = (x, z) => {
    const [sx, sy] = P([x, 1.5, z]), r = 6.2, d = `M${n2(sx - r)} ${n2(sy - 3)}A${r} ${n2(r * 0.82)} 0 0 0 ${n2(sx + r)} ${n2(sy - 3)}Z`;
    outline.push(d);
    paint.push(fill(d, C.brass), line(`M${n2(sx - 3.4)} ${n2(sy - 0.8)}A5 4 0 0 0 ${n2(sx - 0.6)} ${n2(sy + 1)}`, C.brassLit, 1.1));
  };
  // the winding key stands off the far side, so it is laid down first
  const key = () => {
    const k = [1, 1.1][lod], K = ([u, v]) => P([halfW(0.47) + u, lerp(Y0, Y1, 0.47) + v, 0]);
    const oval = (cy, rx, ry, a) => Array.from({ length: 48 }, (_, i) => {
      const t = i / 48 * 2 * PI, X = Math.cos(t) * rx, Y = Math.sin(t) * ry;
      return K([27 + X * Math.cos(a) - Y * Math.sin(a), cy + X * Math.sin(a) + Y * Math.cos(a)]);
    });
    const bar = (u0, u1, h) => poly([[u0, h], [u1, h], [u1, -h], [u0, -h]].map(K));
    const wing = (e, inset = 0) => poly(oval(e * 9.4 * k, 7.2 * k - inset, 10 * k - inset * 1.25, e * -0.3));
    const [shaft, collar, up, down] = [bar(0, 27, 2.6 * k), bar(12, 16.5, 4.6 * k), wing(1), wing(-1)];
    outline.push(shaft, collar, up, down);
    paint.push(fill(shaft, C.brassDark), fill(bar(0, 27, k), C.brass), fill(up, C.brass), fill(down, C.brass), fill(collar, C.brass),
      fill(poly([[12, -1.2], [16.5, -1.2], [16.5, -4.6 * k], [12, -4.6 * k]].map(K)), C.brassDark));
    for (const e of [1, -1]) {
      paint.push(fill(wing(e, 4.1), C.ink));
      if (!small) paint.push(line(poly(oval(e * 9.4 * k, 5.7, 8.2, e * -0.3).slice(...(e > 0 ? [17, 27] : [19, 29])), false), C.brassLit, 1.15));
    }
  };
  const base = () => {
    box(53, 43, 4, 53, 43, 14, C.front, C.side, C.top);
    box(53, 43, 14, 48, 38, 19, C.frontLit, C.sideLit, C.top);
    box(48, 38, 19, 48, 38, Y0, C.front, C.side, C.top);
    edge([-53, 14, 43], [53, 14, 43], C.edge, 1.1);
    edge([53, 14, 43], [53, 14, -43], C.sideLit);
    edge([-48, 19, 38], [48, 19, 38], C.edge, 0.9);
    if (P.above) edge([-48, Y0, 38], [48, Y0, 38], C.edge, 0.9);
    edge([53, 5, 43], [53, 14, 43]);
  };
  const cap = () => {
    box(W1 + 3.2, D1 + 3, Y1, W1 + 3.2, D1 + 3, Y1 + 5, C.frontLit, C.side, C.top);
    box(W1 + 1, D1 + 1, Y1 + 5, 5.6, 4.8, Y1 + 20, C.front, C.side, C.top);
    edge([-W1 - 2.4, Y1 + 5, D1 + 3], [W1 + 2.6, Y1 + 5, D1 + 3]);
    edge([W1 + 0.6, Y1 + 5.6, D1 + 0.8], [5.7, Y1 + 19.5, 4.9]);
    paint.push(fill(poly(at([[-W1 - 0.4, Y1 + 5.4, D1 + 1], [-W1 + 4, Y1 + 5.4, D1 + 1], [-3.2, Y1 + 19.6, 4.8], [-5.2, Y1 + 19.6, 4.8]])), C.frontLit));
  };
  const body = () => {
    solid([side(1, 0), side(-1, 0), side(-1, 1), side(1, 1)], C.side);
    // one long window reflected in the lacquer
    paint.push(fill(poly(at([side(0.5, 0.06), side(0.05, 0.06), side(0.05, 0.95), side(0.5, 0.95)])), C.sideLit, 'opacity=".8"'));
    const front = [face(-W0, 0), face(W0, 0), face(W1, 1), face(-W1, 1)];
    solid(front, C.front);
    paint.push(fill(poly(at([face(-W0 + 0.4, 0.004), face(-W0 + 3.6, 0.004), face(-W1 + 2.4, 0.996), face(-W1 + 0.4, 0.996)])), C.frontLit));

    /* The recess, lit by the same lamp as the rest (above, left, in front). The frame shades a band of the floor along its top
       and left; the left wall faces away from the lamp, and the ledge at the foot faces up into it. */
    const a = 0.035, b = 0.945, back = -WELL, iw = (t) => halfW(t) - 6.4;
    const hole = rounded(at([face(-iw(a), a), face(iw(a), a), face(iw(b), b), face(-iw(b), b)]), 1);
    const brow = poly(at([[-W1 - 3.2, Y1, D1 + 3], [W1 + 3.2, Y1, D1 + 3], [W1 + 3.2, Y1 + 5, D1 + 3], [-W1 - 3.2, Y1 + 5, D1 + 3]]));
    // the arm's shadow falls on two depths, the recess and the frame round it, so each gets its own window (see SURFACES)
    paint.push(`<clipPath id="${id}o"><path d="${hole}"/></clipPath>` +
      `<clipPath id="${id}f"><path clip-rule="evenodd" d="${poly(at(front))}${hole}${brow}"/></clipPath>` +
      fill(hole, C.well) + `<g clip-path="url(#${id}o)">`);
    const drop = WELL * -LAMP_Y / (Y1 - Y0), in_ = WELL * LAMP_X;
    const lit = poly(at([face(-iw(a) + in_, a - 0.05, back), face(iw(a) + 6, a - 0.05, back), face(iw(b) + 6, b - drop, back), face(-iw(b) + in_, b - drop, back)]));
    const wall = poly(at([face(-iw(a) - 1, a - 0.02), face(-iw(b) - 1, b + 0.02), face(-iw(b) - 1, b + 0.02, back), face(-iw(a) - 1, a - 0.02, back)]));
    paint.push(fill(hole + lit, C.shade, 'fill-rule="evenodd" opacity=".36"'), fill(wall, C.well), fill(wall, C.shade, 'opacity=".2"'));
    if (P.above) paint.push(fill(poly(at([face(-iw(a) - 2, a), face(iw(a) + 2, a), face(iw(a) + 2, a, back), face(-iw(a), a, back)])), C.wall));

    // the scale: an enamel plate standing on the floor of the recess, printed square to it
    const pa = 0.062, pb = 0.905, pw = (t) => iw(t) - [3.2, 3.4][lod], on = (u, t) => face(u, t, back + 0.8);
    const plate = (ia, ib, up, over, r) => rounded(at([on(-pw(pa) + ia + over, pa + up), on(pw(pa) - ia + over, pa + up),
      on(pw(pb) - ib + over, pb - (over ? -up : up)), on(-pw(pb) + ib + over, pb - (over ? -up : up))]), r);
    paint.push(fill(plate(0, 0, -0.008, 0.9, 1.4), C.shade, 'opacity=".4"'), fill(plate(0, 0, 0, 0, 1.4), C.plate));
    const mark = (t, u0, u1, c, w) => paint.push(line(poly(at([on(u0, t), on(u1, t)]), false), c, w));
    if (small) {
      for (let i = 0; i < 6; i++) { const t = lerp(0.3, 0.82, i / 5), w = pw(t) * 0.82; mark(t, -w, w * (i % 2 ? 0.15 : 0.75), i ? C.print : C.red, 2.1); }
    } else {
      paint.push(line(plate(1.8, 1.6, 0.011, 0, 0.8), C.plateEdge, 0.7));
      for (const t of MARKS) { const w = pw(t) - 3.4; for (const e of [-1, 1]) mark(t, e * w, e * (w - 1.2 - pw(t) * 0.15), C.print, 0.95); }
      for (const [t, word, size, c, ex, ey] of SCALE) {
        const o = P(on(0, t)), across = P(on(10, t)), up = P(on(0, t + 0.05)), k = (Y1 - Y0) * 0.05;
        const m = [(across[0] - o[0]) / 10, (across[1] - o[1]) / 10, (o[0] - up[0]) / k, (o[1] - up[1]) / k, ...o].map(n2).join(" ");
        paint.push(`<text transform="matrix(${m})" text-anchor="middle" x="${n2(-ex * size)}" y="${n2(ey * size)}" font-family="Caveat"` +
          ` font-weight="700" font-size="${size}" fill="${C[c]}">${word}</text>`);
      }
    }
    paint.push("</g>", line(hole, C.ink, [1.3, 1.6][lod]));
    edge(face(W0, 0.004), face(W1, 0.996), C.edge, 1.15);
    paint.push(line(poly(at([face(-iw(a), a - 0.006), face(iw(a), a - 0.006)]), false), C.edge, 0.8));
  };
  key(); foot(-42, 32); foot(42, 32); foot(45, -28);
  for (const piece of P.above ? [base, body, cap] : [cap, body, base]) piece();
  const caseSvg = `<g>${contours(outline, cw * 2)}${paint.join("")}</g>`;

  /* ----- the arm -----
     Everything that moves is described once, in the arm's own plane: `u` across the pen, `v` along it from the pivot.
     throwOn(ang, h, k) puts a point of that plane where the lamp throws it on a surface `h` behind the arm, so the pen (h 0) and
     each of its shadows are the same kind of thing, and each is an affine map of the page. */
  const OUT = 5, py = lerp(Y0, Y1, PIVOT), pz = depth(PIVOT) + OUT, cl = Math.cos(LEAN), sl = Math.sin(LEAN);
  const throwOn = (ang, h = 0, k = 0) => {
    const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD);
    return (u, v) => {
      const far = h * (1 + k * v / REACH), x = u * c + v * s + far * LAMP_X, up = -u * s + v * c + far * LAMP_Y;
      return P([x, py + up * cl, pz - h - up * sl]);
    };
  };
  const curve = (v0, v1, f, k = 14) => Array.from({ length: k + 1 }, (_, i) => [lerp(v0, v1, i / k), f(i / k)]);
  // half-widths: barrel, grip, the nib's shoulders and its point
  const barrelW = (t) => 3.1 + 2.7 * Math.pow(t, 0.8), gripW = (t) => 5.5 - 1.5 * t + 0.9 * Math.pow(t, 6);
  const shoulderW = (t) => 3.7 + 2.7 * smooth(t), pointW = (t) => 6.4 * (1 - t) * (1 + 0.42 * t) + 0.4 * t;
  const penW = (v) => v <= 123 ? barrelW(clamp((v + 5) / 129)) : v <= 129 ? 6.3 : v <= 146 ? gripW((v - 129) / 18)
    : v <= 154 ? shoulderW((v - 146) / 8) : pointW(clamp((v - 154) / (REACH - 154)));
  const WC = 84, WH = 11, WA = 13.5, WB = 9.6, pinR = 6.4 * [1, 1.15][lod];   // the weight's middle, half-height and two half-widths

  /* A shadow is the silhouette let out by `e`: nothing at the pivot, more toward the nib, every end turned on a radius. Wide pale
     ones under a close dark one make the soft edge without a blur, so it stays flat and cannot shimmer. */
  const SURFACES = [
    { h: OUT + WELL - 0.8, k: 0.3, clip: "o", steps: small ? [[0.3, 1, 0.3]] : [[1, 2.9, 0.08], [0.45, 1.45, 0.1], [0, 0.2, 0.2]] },
    { h: OUT, k: 0.3, clip: "f", steps: small ? [[0.3, 1, 0.3]] : [[0.9, 2.6, 0.13], [0, 0.3, 0.24]] },
  ];
  const shadow = (ang, { h, k, steps }) => {
    const A = throwOn(ang, h, k), far = h / (OUT + WELL);
    return steps.map(([e0, e1, o]) => {
      const e = (v) => far * lerp(e0, e1, clamp(v / REACH)), left = [], right = [];
      for (let i = 0; i <= 46; i++) { const v = lerp(-5, REACH, i / 46), w = penW(v) * g + e(v); left.push([-w, v]); right.unshift([w, v]); }
      const arc = (v, r, a0, a1) => Array.from({ length: 9 }, (_, i) => { const a = lerp(a0, a1, (i + 0.5) / 9); return [Math.cos(a) * r, v + Math.sin(a) * r]; });
      const pen = [...left, ...arc(REACH, 0.4 * g + e(REACH), PI, 0), ...right, ...arc(-5, 3.1 * g + e(0), 0, -PI)];
      const ew = e(WC), a = WA * g + ew, b = WB * g + ew, hh = WH * g + ew;
      const pin = Array.from({ length: 28 }, (_, i) => { const t = -i / 28 * 2 * PI, r = pinR * 1.04 + e(0); return [Math.cos(t) * r, Math.sin(t) * r]; });
      const put = (pts) => pts.map(([u, v]) => A(u, v));
      // all three wound the same way, so one path is their union
      return fill(poly(put(pen)) + rounded(put([[-a, WC + hh], [a, WC + hh], [b, WC - hh], [-b, WC - hh]]), (3.4 * g + ew) * 0.9) + poly(put(pin)),
        C.shade, `fill-opacity="${o}"`);
    }).join("");
  };
  const pen = (ang) => {
    const A = throwOn(ang), out = [];
    const profile = (list) => [...list.map(([v, w]) => A(-w * g, v)), ...list.map(([v, w]) => A(w * g, v)).reverse()];
    const strip = (v0, v1, f, s0, s1) => poly([...curve(v0, v1, f).map(([v, w]) => A(s0 * w * g, v)), ...curve(v0, v1, f).reverse().map(([v, w]) => A(s1 * w * g, v))]);
    const q = (u, v) => A(u * g, WC + v * g);
    const barrel = poly(profile(curve(-5, 124, barrelW))), ring = poly(profile([[123, 6.3], [129, 6.3]])), grip = poly(profile(curve(129, 147, gripW)));
    const nib = poly(profile([...curve(146, 154, shoulderW, 10), ...curve(154, REACH, pointW, 20).slice(1)]));
    const weight = rounded([q(-WA, WH), q(WA, WH), q(WB, -WH), q(-WB, -WH)], 2.6 * g);
    out.push(contours([barrel, ring, grip, nib, weight], armLine), fill(barrel, C.ivory), fill(strip(-5, 124, barrelW, 0.38, 1), C.ivoryDark));
    if (!small) out.push(fill(strip(6, 118, barrelW, -0.62, -0.34), "#fffdf6"));
    // the weight shades the barrel just under it
    const bw = barrelW(0.6) * g, foot_ = WC - WH * g;
    out.push(fill(poly([A(-bw, foot_), A(bw, foot_), A(bw, foot_ - 4.2), A(-bw, foot_ - 2.2)]), C.shade, 'opacity=".3"'), fill(grip, C.front));
    if (!small) out.push(line(poly([A(-2.6, 131.5), A(-1.9, 143)], false), C.edge, 1.3));
    out.push(fill(ring, C.brass), fill(poly(profile([[126.6, 6.3], [129, 6.3]])), C.brassDark), fill(nib, C.brass),
      fill(poly([A(0, 147), ...curve(154, REACH, pointW, 20).map(([v, u]) => A(u * g, v)), A(0, REACH)]), C.brassDark, 'opacity=".55"'));
    const hole = A(0, 157);
    out.push(line(poly([hole, A(0, REACH - 1)], false), C.ink, [1.1, 1.7][lod]), `<circle cx="${n2(hole[0])}" cy="${n2(hole[1])}" r="${[1.7, 2.3][lod]}" fill="${C.ink}"/>`);
    if (!small) out.push(line(poly([A(-4.1, 154.5), A(-2.5, 165)], false), C.brassLit, 1.2));
    out.push(fill(weight, C.enamel), fill(poly([q(-9.1, -10.2), q(9.1, -10.2), q(10.1, -5), q(-10.1, -5)]), C.enamelDark),
      fill(poly([q(-12.3, 9.6), q(12.3, 9.6), q(11.9, 7.2), q(-11.9, 7.2)]), C.enamelLit));
    return out.join("");
  };
  // the pivot is a brass pin through the case, so it is lit like the case and does not turn with the arm
  const pin = () => {
    const [x, y] = throwOn(0)(0, 0), disc = (r, c) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${c}"/>`;
    return disc(pinR + armLine / 2, C.ink) + disc(pinR, C.brass) +
      line(`M${n2(x - pinR * 0.62)} ${n2(y - pinR * 0.3)}A${n2(pinR * 0.7)} ${n2(pinR * 0.7)} 0 0 1 ${n2(x + pinR * 0.1)} ${n2(y - pinR * 0.68)}`, C.brassLit, 1.4) +
      line(`M${n2(x - 2.6)} ${n2(y + 2.2)}L${n2(x + 2.8)} ${n2(y - 1.8)}`, C.brassDark, 1.7);
  };
  const windowed = (s, inner) => `<g clip-path="url(#${id}${s.clip})">${inner}</g>`;
  const arm = (ang) => SURFACES.map((s) => windowed(s, shadow(ang, s))).join("") + pen(ang) + pin();

  // The live arm is drawn once, upright. pose(ang) gives the matrix that turns the pen and the one for each shadow.
  const between = (from, to) => {
    const o0 = from(0, 0), u0 = from(1, 0), v0 = from(0, 1), o1 = to(0, 0), u1 = to(1, 0), v1 = to(0, 1);
    const a = u0[0] - o0[0], b = u0[1] - o0[1], c = v0[0] - o0[0], d = v0[1] - o0[1], det = a * d - b * c;
    const p = u1[0] - o1[0], q = u1[1] - o1[1], r = v1[0] - o1[0], t = v1[1] - o1[1];
    const m = [(p * d - r * b) / det, (q * d - t * b) / det, (r * a - p * c) / det, (t * a - q * c) / det];
    return [...m, o1[0] - m[0] * o0[0] - m[2] * o0[1], o1[1] - m[1] * o0[0] - m[3] * o0[1]];
  };
  const live = {
    svg: SURFACES.map((s) => windowed(s, `<g class="mm-shadow">${shadow(0, s)}</g>`)).join("") + `<g class="mm-pen">${pen(0)}</g>` + pin(),
    pose: (ang) => ({ pen: between(throwOn(0), throwOn(ang)), shadows: SURFACES.map((s) => between(throwOn(0, s.h, s.k), throwOn(ang, s.h, s.k))) }),
  };

  // ----- the ink -----
  // `run` is a list of [angle, width] along one direction of travel, so whoever calls it decides how the stroke swells and dies.
  const ribbon = (run) => {
    if (run.length < 2) return "";
    const over = [], under = [];
    for (const [ang, w] of run) { const A = throwOn(ang); over.push(A(0, RIB + w * 0.55)); under.unshift(A(0, RIB - w * 0.45)); }
    return poly([...over, ...under]);
  };
  /* One drop in flight. `pos` is where it is in the arm's plane, `vel` the way it is going, `z` its size now. A round head, and two
     sides that leave it on its own tangent and meet at a tail, longer the faster it goes. */
  const drop = (pos, vel, z) => {
    if (z < 0.05) return "";
    const A = throwOn(0), sp = Math.hypot(...vel), L = z * (1 + Math.min(2.1, sp / 38));
    const dir = sp > 1e-6 ? Math.atan2(vel[1], vel[0]) : PI / 2, th = Math.acos(Math.min(1, z / L));
    const pt = (a, r) => [pos[0] + Math.cos(dir + a) * r, pos[1] + Math.sin(dir + a) * r];
    const s = (p) => A(p[0], p[1]).map(n2).join(" "), tail = pt(PI, L);
    const head = Array.from({ length: 23 }, (_, i) => pt(lerp(PI - th, th - PI, i / 22), z));
    const sideOf = (e) => {
      const m = pt(e * (PI - th), z), axis = pt(PI, (L + z * Math.cos(th)) / 2);
      return [lerp((m[0] + tail[0]) / 2, axis[0], 0.45), lerp((m[1] + tail[1]) / 2, axis[1], 0.45)];
    };
    return `M${s(tail)}Q${s(sideOf(1))} ${s(head[0])}L${head.slice(1).map(s).join("L")}Q${s(sideOf(-1))} ${s(tail)}Z`;
  };
  // the shadow on the table: flat, cast back and to the right by the same lamp
  const ground = `<path class="mm-ground" d="${rounded(at([[-51, 0, 46], [60, 0, 46], [84, 0, -34], [60, 0, -52], [-20, 0, -44]]), 9)}"/>`;
  return { case: caseSvg, arm, live, ribbon, drop, ground, size: g };
}

const VIEW = camera();
const TIGHT = "-66 -112 144 220";      // the case and a raised arm
const ROOM = "-108 -128 206 238";      // room for the whole swing and the ink it throws

/* One standing still. `ang` is where the arm was left, `stroke` a colour for the ink behind the nib, `pencil` a section
   nobody has played, `ground` its shadow on the paper. */
export function metronomeStill({ lod = 1, ang = 30, pencil = false, stroke = null, ground = false } = {}) {
  const m = parts(VIEW, { lod, C: pencil ? PENCIL : LACQUER, rim: !pencil });
  let ink = "";
  if (stroke) {   // thin where it began, full behind the nib, drawn in again where the nib covers it
    const from = -20 * Math.sign(ang), w = lod ? 13 : 7;
    ink = fill(m.ribbon(Array.from({ length: 41 }, (_, i) => { const t = i / 40; return [lerp(from, ang, t), w * Math.pow(t, 1.25) * (1 - Math.pow(t, 14) * 0.55)]; })), stroke);
  }
  return svg((ground ? m.ground : "") + ink + m.case + m.arm(ang), TIGHT);
}

/* ---------- the swing ----------
   The arm keeps a phase and not a position: its angle is -A cos(phase), so it is all but still at each end and quickest through
   the middle. go() asks the phase to be one half-turn further on when the next word is due. A word that lands a hair early or
   late then only changes how fast the phase runs through the turn, the arm waits at the end of a swing for one that is really
   late, and it cannot drift, because every word sets the target afresh.

   The past is kept as straight segments, so where the nib was a moment ago can be read back off it. Nothing is remembered frame
   to frame: the same clock always draws the same picture. */
export function swingRecord() {
  let segs = [{ t: -Infinity, phi: 0, rate: 0, cap: 0 }], target = 0, held = false;
  const phaseIn = (s, t) => isFinite(s.t) ? s.phi + s.rate * (t - s.t) : s.phi;
  // `before` reads a moment from the segment that ends there and not the one that starts, for the ink either side of a change of pace
  const read = (t, before = false) => {
    let i = segs.length - 1;
    while (i > 0 && (before ? segs[i].t >= t : segs[i].t > t)) i--;
    const s = segs[i], free = phaseIn(s, t);
    return { phi: Math.min(s.cap, free), rate: free < s.cap ? s.rate : 0 };
  };
  const cut = (t, phi, rate, cap) => { segs.push({ t, phi, rate, cap }); if (segs.length > 8) segs.splice(1, 1); };
  return {
    read, segments: () => segs,
    // set off for the other side, to land there `ms` from now. A swing Settings interrupted is finished first.
    go(now, ms) {
      const { phi } = read(now);
      if (!(held && phi < target - 0.02)) target = (Math.round(phi / PI) + 1) * PI;
      held = false;
      cut(now, phi, (target - phi) / Math.max(1, ms), target);
    },
    hold(now) { if (held) return; held = true; const { phi } = read(now); cut(now, phi, 0, phi); },
    // when the arm passed a phase, or null if it hasn't or that is too long ago to matter
    when(phi) {
      for (let i = segs.length - 1; i > 0; i--) {
        const s = segs[i], end = Math.min(s.cap, i + 1 < segs.length ? phaseIn(s, segs[i + 1].t) : s.cap);
        if (s.rate > 0 && phi > s.phi && phi <= end) return s.t + (phi - s.phi) / s.rate;
      }
      return null;
    },
  };
}

const SWING = 31, BEAT = 1000, INK_LIFE = 300, SLOWEST = 400, GRAVITY = 150;
/* The drops, thrown just before each turn: where in the swing it lets go, how long it lasts, how much of the nib's speed it
   keeps, a push off the line, its size. */
const DROPS = [[0.94, 330, 1.45, 6, 2.2], [0.955, 300, 0.8, 26, 1.5], [0.97, 260, 0.9, -14, 1.05]];

/* The one on the page. go(ms) sends the arm across to land with the next word, hold() stops it dead where it is and lets the ink
   it had already thrown finish falling. It runs its own frames, and only while something is moving. */
export function liveMetronome(host, { lod = 0, clock = () => performance.now(), raf = (f) => requestAnimationFrame(f) } = {}) {
  const m = parts(VIEW, { lod }), swing = swingRecord(), inkW = [7, 11.5][lod], topSpeed = SWING * PI / BEAT;
  const blanks = (n) => "<path/>".repeat(n);
  // four sheets laid exactly over each other, so a frame repaints the ink and the arm and never the case between them
  host.innerHTML = `<div class="mm-stack">` + svg(m.ground, ROOM) + svg(blanks(3 + DROPS.length * 2), ROOM, "mm mm-ink") +
    svg(m.case, ROOM, "mm mm-still") + svg(m.live.svg, ROOM, "mm mm-arm") + `</div>`;
  const ink = [...host.querySelectorAll(".mm-ink path")], pen = host.querySelector(".mm-pen"), shadows = [...host.querySelectorAll(".mm-shadow")];
  const matrix = (q) => `matrix(${q.map((v) => Math.round(v * 1e5) / 1e5).join(" ")})`;
  const angle = (phi) => -SWING * Math.cos(phi);
  const pose = (ang) => { const q = m.live.pose(ang); pen.setAttribute("transform", matrix(q.pen)); shadows.forEach((el, i) => el.setAttribute("transform", matrix(q.shadows[i]))); };
  // How wide the ink is: by how fast the nib was going there, and how long ago. Thin at the nib, full just behind it, then gone.
  const width = ({ phi, rate }, age) => inkW * Math.pow(Math.abs(Math.sin(phi)) * rate * SWING / topSpeed, 0.7) *
    (0.3 + 0.7 * smooth(age / INK_LIFE / 0.14)) * Math.pow(1 - age / INK_LIFE, 1.3);
  pose(-SWING);

  function ribbons(now) {
    // thirty looks back along the record, with an extra pair either side of every change of pace so no edge is rounded off
    const looks = Array.from({ length: 31 }, (_, j) => [INK_LIFE * j / 30, false]);
    for (const s of swing.segments()) { const age = now - s.t; if (age > 0 && age < INK_LIFE) looks.push([age, false], [age, true]); }
    looks.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const runs = [[]]; let prev = null;
    for (const [age, before] of looks) {
      const r = swing.read(now - age, before), k = Math.floor(r.phi / PI + 1e-9);
      if (prev !== null && k !== prev) { const turn = [angle(prev * PI), 0]; runs[runs.length - 1].push(turn); runs.push([turn]); }   // both halves come to a point at the far end of a swing
      runs[runs.length - 1].push([angle(r.phi), width(r, age)]); prev = k;
    }
    return [0, 1, 2].map((i) => { const run = runs[i] || [], wide = Math.max(0, ...run.map((p) => p[1])); return wide > 0.04 ? { run, wide } : null; });
  }
  // Each drop leaves the nib a moment before the turn, going the way the nib was going, so it carries on as the nib slows, and falls.
  function dropAt(now, k, [f, life, keep, push, size]) {
    const left = k >= 0 ? swing.when((k + f) * PI) : null, age = left === null ? -1 : now - left;
    if (age < 0 || age >= life) return null;
    const a = angle((k + f) * PI) * RAD, s = age / 1000;
    const speed = keep * SWING * Math.sin((k + f) * PI) * swing.read(left, true).rate * RAD * 1000 * RIB;
    const v0 = [speed * Math.cos(a) + push * Math.sin(a), -speed * Math.sin(a) + push * Math.cos(a)];
    return {
      pos: [RIB * Math.sin(a) + v0[0] * s, RIB * Math.cos(a) + v0[1] * s - GRAVITY * s * s / 2], vel: [v0[0], v0[1] - GRAVITY * s],
      z: size * m.size * smooth(age / life / 0.32) * (1 - smooth((age / life - 0.5) / 0.5)),
    };
  }
  function draw(now) {
    const { phi } = swing.read(now), k = Math.floor(phi / PI + 1e-9), out = { ang: angle(phi), ribbons: ribbons(now), drops: [] };
    pose(out.ang);
    out.ribbons.forEach((r, i) => ink[i].setAttribute("d", r ? m.ribbon(r.run) : ""));
    for (const turn of [k, k - 1]) DROPS.forEach((spec, i) => {
      const d = dropAt(now, turn, spec);
      ink[3 + (turn & 1) * DROPS.length + i].setAttribute("d", d ? m.drop(d.pos, d.vel, d.z) : "");
      if (d) out.drops.push({ id: turn * DROPS.length + i, ...d });
    });
    return out;
  }
  let until = 0, running = false;
  const frame = () => {
    const now = clock();
    if (host.isConnected === false) { running = false; return; }
    draw(now);
    if (now > until) { running = false; return; }
    raf(frame);
  };
  const wake = (ms) => { until = clock() + ms; if (!running) { running = true; raf(frame); } };
  const settle = Math.max(INK_LIFE, ...DROPS.map((d) => d[1])) + 50;
  return {
    go(ms = BEAT) { const land = Math.max(SLOWEST, ms); swing.go(clock(), land); wake(land + settle); },
    hold() { swing.hold(clock()); if (running) wake(settle); },
    draw,
  };
}
