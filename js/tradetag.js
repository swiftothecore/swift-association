// The leather tag: what hangs off a finished strand to be copied or sent, and the same tag on its
// side, tied to whatever a friend sent (js/app.js hangs them). Pure drawing, no state.
//
// It is lit as the beads are (js/bracelet.js): one lamp up and to the left, so the bevel is bright
// there and dark below, a thickness that shows along the foot and the right side, and a shadow that
// seats it on the page. It hangs on the strand's own cord, spun finer. A flat thing gets even light:
// the face is one colour, and the edge, the stitches, and the stamped words carry the lamp.
//
// The leather's colours are the --lt-* set in styles.css, so night only names darker ones. The shadow
// is a filter on the body and the cord alone. On the whole drawing it would soften the words.
import { cordStack } from "./bracelet.js";

export const TAG_W = 58, TAG_H = 72;
const HOLE_Y = 12.6;          // how far down the tag its eyelet sits
const LIE_H = 40, TALL_H = 58, LIE_X = 15;   // a tag on its side: how deep it is, with one line or two, and where its eyelet is along it
const LIE_TIE = 13;           // and how far above it the cord goes into the paper
const THICK = 1.7, LINE = "#2b2722";

const n = (v) => (+v).toFixed(2);

/* ---- the outline: a convex shape as its corners, [x, y, how round] ---- */
const HANGING = [[TAG_W / 2 - 7, 0, 5], [TAG_W / 2 + 7, 0, 5], [TAG_W, 15.4, 8], [TAG_W - 0.3, TAG_H, 5], [0.2, TAG_H - 0.2, 5], [0, 15.1, 8]];
const lying = (w, h) => [[15, 0, 9], [w - 0.2, 0.3, 5.5], [w, h, 5.5], [15, h - 0.2, 9], [0, h / 2 + 5, 5], [0, h / 2 - 5, 5]];

// The same shape set in by `d` all round.
function inset(P, d, dr = 0) {
  const N = P.length;
  const sides = P.map((a, i) => {
    const b = P[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] - (b[1] - a[1]) / l * d, a[1] + (b[0] - a[0]) / l * d, b[0] - a[0], b[1] - a[1]];
  });
  return sides.map((m, i) => {
    const k = sides[(i + N - 1) % N], t = ((m[0] - k[0]) * m[3] - (m[1] - k[1]) * m[2]) / (k[2] * m[3] - k[3] * m[2]);
    return [k[0] + k[2] * t, k[1] + k[3] * t, P[i][2] + dr];
  });
}
// Where each corner's curve begins and ends.
const corners = (P) => P.map((p, i) => {
  const to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * p[2] / l, p[1] + (q[1] - p[1]) * p[2] / l]; };
  return [to(P[(i + P.length - 1) % P.length]), p, to(P[(i + 1) % P.length])];
});
const path = (P, dx = 0, dy = 0) => corners(P).map(([a, c, b], i) =>
  `${i ? "L" : "M"}${n(a[0] + dx)},${n(a[1] + dy)}Q${n(c[0] + dx)},${n(c[1] + dy)} ${n(b[0] + dx)},${n(b[1] + dy)}`).join("") + "Z";

/* Saddle stitching: short waxed threads lying in a groove, each its own piece with a gap after it.
   Counted out side by side, from the middle of one corner to the middle of the next, so every corner
   is turned the same way, with a hole of the awl at its middle and a stitch coming away on each side. */
function stitches(P) {
  const Q = inset(P, 2.9, -2.4), C = corners(Q);
  const curve = ([a, c, b], from, to) => [0, 1, 2, 3].map((k) => {
    const t = from + (to - from) * k / 3, m = 1 - t;
    return [m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]];
  });
  let d = "";
  C.forEach((corner, i) => {
    const line = [...curve(corner, 0.5, 1), ...curve(C[(i + 1) % C.length], 0, 0.5)], far = [0];
    for (let k = 1; k < line.length; k++) far.push(far[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
    const total = far[far.length - 1], count = Math.max(1, Math.round(total / 5.2)), step = total / count;
    const at = (v) => {
      let k = 1;
      while (k < far.length - 1 && far[k] < v) k++;
      const f = (v - far[k - 1]) / (far[k] - far[k - 1] || 1), [a, b] = [line[k - 1], line[k]];
      return `${n(a[0] + (b[0] - a[0]) * f)},${n(a[1] + (b[1] - a[1]) * f)}`;
    };
    for (let k = 0; k < count; k++) d += `M${at(k * step + 0.8)}L${at((k + 1) * step - 0.8)}`;
  });
  const groove = path(Q);
  return `<path class="lt-groove" d="${groove}"/><path class="lt-groove-lip" d="${groove}" transform="translate(.35 .7)"/>` +
    `<path class="lt-stitch-foot" d="${d}" transform="translate(.15 .3)"/><path class="lt-stitch" d="${d}"/><path class="lt-stitch-lit" d="${d}" transform="translate(-.1 -.25)"/>`;
}

const ring = (x, y, r) => `M${n(x - r)},${n(y)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`;
const EYE_R = 2.9;
// A rolled brass eyelet: its shadow on the leather, the ring turned to the lamp, the wall going
// down, and the page seen through it with the ring's shade across the top of it.
function eyelet(u, x, y) {
  const R = 5.2, dot = (r, cls, dx = 0, dy = 0) => `<circle class="${cls}" cx="${n(x + dx)}" cy="${n(y + dy)}" r="${r}"/>`;
  return dot(R + 0.35, "lt-eye-cast", 0.5, 0.9) + dot(R, "lt-eye-line") +
    `<circle cx="${n(x - 0.12)}" cy="${n(y - 0.14)}" r="${R - 0.5}" fill="url(#${u}ring)"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="4" fill="none" stroke="url(#${u}roll)" stroke-width=".8"/>` +
    dot(EYE_R + 0.55, "lt-eye-line") + dot(EYE_R, "lt-eye-hole") +
    `<path class="lt-eye-shade" d="${ring(x, y, EYE_R)}${ring(x + 0.75, y + 1, EYE_R - 0.1)}" clip-path="url(#${u}hole)"/>`;
}

// The two bevels run across the tag's own diagonal, so the lit one turns to the dark one at its top
// right and bottom left corners whatever its shape.
function bevels(u, w, h) {
  const s = w * h / (w * w + h * h), gx = h * s, gy = w * s;
  const g = (id, c, stops) => `<linearGradient id="${u}${id}" gradientUnits="userSpaceOnUse" x1="${n(w / 2 - gx)}" y1="${n(h / 2 - gy)}" x2="${n(w / 2 + gx)}" y2="${n(h / 2 + gy)}">` +
    stops.map(([o, a]) => `<stop offset="${o}" style="stop-color:var(${c})" stop-opacity="${a}"/>`).join("") + `</linearGradient>`;
  return g("lit", "--lt-lit", [[0, 1], [0.36, 0.95], [0.58, 0]]) + g("low", "--lt-low", [[0.4, 0], [0.62, 0.8], [1, 0.95]]);
}
const shadow = (u) => `<filter id="${u}cast" x="-30%" y="-30%" width="170%" height="180%" color-interpolation-filters="sRGB">` +
  `<feDropShadow dx=".5" dy="1.1" stdDeviation=".6" flood-color="${LINE}" flood-opacity=".28"/><feDropShadow dx="1.6" dy="3.8" stdDeviation="2.4" flood-color="${LINE}" flood-opacity=".24"/></filter>`;
const brass = (id, a, b, c) => `<linearGradient id="${id}" x1=".15" y1=".1" x2=".85" y2=".95"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;

// The leather itself, eyelet and all. `leg` is the cord that goes down the front of it.
function leather(u, P, w, h, x, y, leg) {
  const top = path(P);
  return `<defs>${bevels(u, w, h)}${shadow(u)}${brass(u + "ring", "#fdeeb5", "#dcb65a", "#9a7024")}${brass(u + "roll", "#fff9e0", "#e3c06a", "#b98c38")}` +
      `<clipPath id="${u}face"><path d="${top}"/></clipPath><clipPath id="${u}over"><path d="M-60,-90H400V${n(y)}H-60Z"/></clipPath><clipPath id="${u}hole"><circle cx="${n(x)}" cy="${n(y)}" r="${EYE_R}"/></clipPath></defs>` +
    `<g filter="url(#${u}cast)"><path class="lt-line" d="${path(P, THICK * 0.55, THICK)}" stroke-width="1.5"/><path class="lt-line" d="${top}" stroke-width=".9"/></g>` +
    `<path class="lt-edge" d="${path(P, THICK * 0.5, THICK)}"/><path class="lt-core" d="${path(P, THICK * 0.25, THICK * 0.5)}"/><path class="lt-face tag-stock" d="${top}"/>` +
    `<g clip-path="url(#${u}face)" fill="none"><path d="${top}" stroke="url(#${u}low)" stroke-width="3"/><path d="${top}" stroke="url(#${u}lit)" stroke-width="2.55"/></g>` +
    stitches(P) + `<g clip-path="url(#${u}over)"><path class="lt-leg-cast" d="${leg}" clip-path="url(#${u}face)" transform="translate(1.1 1.5)"/></g>` + eyelet(u, x, y);
}

/* A word is stamped in: gold in the bottom of the cut, and the cut's own shade along the side the
   lamp is on. The words are drawn twice, so a reader is told what they say by the button. */
const stamp = (cls, x, y, words) => `<text aria-hidden="true" class="lt-cut ${cls}" x="${n(x - 0.38)}" y="${n(y - 0.42)}">${words}</text><text aria-hidden="true" class="lt-gold ${cls}" x="${n(x)}" y="${n(y)}">${words}</text>`;
const TICK = "M23.4 53.2 L27.4 57.2 L35.2 48.8";

/* What each side can say. Every x puts the word's measured ink on the tag's centre line, not its
   box: Caveat leans, and tracked caps trail a space. Measure again (canvas measureText, against the
   self-hosted faces) if a word, a size, or a tracking in styles.css changes. */
export const TAG_WORDS = {
  copy: ["COPY", 10.2, "to trade", 5.98], open: ["OPEN", 10.3, "to see", 12.61], dare: ["DARE", 10.57, "a friend", 6.01],
  yours: ["YOUR", 10.34, "turn", 16.06], copied: ["copied", 7.88], failed: ["oops", 13.95, "RETRY", 11.16],
};
let uid = 0;

// One side of the hanging tag, front or back. `len` and `lean` are its cord's, for the shade the cord lays on it.
export function tagFace(side, words, len = 20, lean = 0) {
  const u = `lt${uid++}`, [big, bx, small, sx] = TAG_WORDS[words];
  const said = words === "copied" ? stamp("tag-hand tag-hand--big", bx, 42, big) + `<path class="lt-cut-line" d="${TICK}" transform="translate(-.38 -.42)"/><path class="lt-gold-line" d="${TICK}"/>`
    : words === "failed" ? stamp("tag-hand tag-hand--big", bx, 40.5, big) + stamp("tag-type tag-type--small", sx, 57, small)
    : stamp("tag-type", bx, 40.4, big) + stamp("tag-hand", sx, 57.4, small);
  return `<svg class="tag-face tag-face--${side}" viewBox="0 0 ${TAG_W} ${TAG_H}" aria-hidden="true" focusable="false">` +
    leather(u, HANGING, TAG_W, TAG_H, TAG_W / 2, HOLE_Y, frontLeg(TAG_W / 2, HOLE_Y, 1 - len, lean)) + said + `</svg>`;
}

/* ---- the cord ----
   Doubled through the eyelet: one leg comes down the front and goes in, the other passes behind.
   Both are drawn in the tag's own space, `up` above it, and `lean` is how far to the right the end
   they are tied to stands (a phone's paper runs out before the tag does). */
const CORD_W = 1.75;
const frontLeg = (x, y, top, lean = 0) => `M${n(x + lean - 1.6)},${n(top)}C${n(x + lean * 0.6 - 3.4)},${n(top * 0.55)} ${n(x - 3)},${n(y * 0.2)} ${n(x - 0.2)},${n(y + 4)}`;
const backLeg = (x, top, lean = 0) => `M${n(x + lean + 1.6)},${n(top)}C${n(x + lean * 0.6 + 3.1)},${n(top * 0.6)} ${n(x + 2.7)},${n(top * 0.25)} ${n(x + 1.4)},4`;
// The front leg goes into the hole and out of sight behind its lower rim.
function threaded(u, x, y, leg) {
  return `<defs><clipPath id="${u}dive"><path d="M-60,-90H400V${n(y)}H-60Z"/><circle cx="${n(x)}" cy="${n(y)}" r="${EYE_R}"/></clipPath><clipPath id="${u}deep"><path d="${ring(x + 0.4, y + 1.9, 2.1)}"/></clipPath></defs>` +
    `<g clip-path="url(#${u}dive)">${cordStack(leg, CORD_W, { cut: true })}<path class="lt-deep" d="${leg}" clip-path="url(#${u}deep)"/></g>`;
}
const HITCH = ["M-2.7,-1.5C-1.2,-3 1.7,-2.9 2.7,-1.3", "M-2.8,0.5C-1.2,-1 1.6,-0.9 2.8,0.7"].map((d) => cordStack(d, 1.9)).join("");

// The hanging tag's cord, as the piece behind the card and the piece before it. The hitch is
// centred on the top edge of both, over the strand's loose end.
export function tagThread(len, lean = 0) {
  const u = `lt${uid++}`, x = TAG_W / 2, open = `<svg class="tag-thread`;
  const box = `viewBox="0 ${-len} ${TAG_W} ${len + TAG_H}" width="${TAG_W}" height="${len + TAG_H}" aria-hidden="true" focusable="false">`;
  return [`${open} tag-thread--back" ${box}${cordStack(backLeg(x, 1 - len, lean), CORD_W)}</svg>`,
    `${open} tag-thread--front" ${box}${threaded(u, x, HOLE_Y, frontLeg(x, HOLE_Y, 1 - len, lean))}<g transform="translate(${n(x + lean)} ${n(0.2 - len)})">${HITCH}</g></svg>`];
}

/* ---- on a picture ----
   The hanging tag whole, with its cord, its colors, and its lettering, for a drawing outside the page's CSS (js/braceletcard.js). The
   colors and the sizes are the ones in styles.css (THE LEATHER TAG): keep the two in step. */
const LT_DAY = "--lt-face:#7d4727;--lt-core:#582f17;--lt-edge:#3f2010;--lt-lit:#b87c50;--lt-low:#57301a;--lt-groove:#5b3115;--lt-lip:#a06a42;--lt-wax:#e2cfa4;--lt-wax-lit:#fffaf0;--lt-gold:#f6db98;--lt-cut:#371a0b;";
const LT_NIGHT = "--lt-face:#734124;--lt-core:#502a14;--lt-edge:#371c0d;--lt-lit:#a66f47;--lt-low:#4d2a16;--lt-lip:#8f5e3a;--lt-wax:#cdbb93;--lt-wax-lit:#e8dfc9;--lt-gold:#ebcf8c;";
export const tagStyles = (night) => `svg{${LT_DAY}${night ? LT_NIGHT : ""}}.lt-line{fill:${night ? "#17120d" : "#2b2722"};stroke:${night ? "#17120d" : "#2b2722"};stroke-linejoin:round}` +
  ".lt-edge{fill:var(--lt-edge)}.lt-core{fill:var(--lt-core)}.lt-face{fill:var(--lt-face)}.lt-groove,.lt-groove-lip,.lt-stitch-foot,.lt-stitch,.lt-stitch-lit,.lt-leg-cast,.lt-deep{fill:none;stroke-linecap:round}" +
  ".lt-groove{stroke:var(--lt-groove);stroke-width:1.9}.lt-groove-lip{stroke:var(--lt-lip);stroke-width:.5}.lt-stitch-foot{stroke:#3a1d0b;stroke-width:1.75}.lt-stitch{stroke:var(--lt-wax);stroke-width:1.15}.lt-stitch-lit{stroke:var(--lt-wax-lit);stroke-width:.4}" +
  ".lt-leg-cast{stroke:#1d0e05;stroke-width:2;stroke-linecap:butt;opacity:.34}.lt-deep{stroke:#20160a;stroke-width:1.75;opacity:.4}.lt-eye-cast{fill:#1d0e05;opacity:.4}.lt-eye-line{fill:#5a4012}.lt-eye-hole{fill:var(--paper)}.lt-eye-shade{fill:#3a2a10;fill-rule:evenodd;opacity:.5}" +
  '.lt-gold{fill:var(--lt-gold)}.lt-cut{fill:var(--lt-cut)}.tag-type{font-family:"Courier Prime",monospace;font-weight:700;font-size:13.5px;letter-spacing:1.6px}.tag-hand{font-family:Caveat,cursive;font-weight:700;font-size:15.5px}';
export function tagPicture(words, x, y, k, len, lean = 0) {
  const size = (svg, w, h) => svg.replace("<svg ", `<svg width="${w}" height="${h}" overflow="visible" `), own = (svg) => svg.replace("<svg ", '<svg overflow="visible" ');
  const [behind, before] = tagThread(len, lean);
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${k}) translate(${n(-TAG_W / 2 - lean)} 0)">${own(behind)}<g transform="translate(0 ${len})">${size(tagFace("front", words, len, lean), TAG_W, TAG_H)}</g>${own(before)}</g>`;
}

/* ---- on its side ----
   As long as its words. The caps are monospaced, so they are counted; the hand is measured, once,
   here. Its cord goes into a hole punched in whatever it is tied to. */
const HAND_W = { "see them all": 72, "your turn": 58, "see both": 51, "here’s today’s": 81, "not yet": 44, "one for later": 78, "copy the link": 77, "link copied": 63, "didn’t copy": 65,
  "go again": 51, "on Relaxed": 65, "on Easy": 49, "on Normal": 65, "on Hard": 51, "on Ultra": 52, "on Lyricist": 65 };
const TYPE_X = 30, TYPE_STEP = 8.2;
export const handWords = Object.keys(HAND_W);
// `room` is the longest thing this tag will say, so that turning from one phrase to another never moves it. `tall` lays the hand
// under the capitals, on a deeper piece that is only as long as the longer of the two.
export function lyingTag(type, hand, label = "", room = hand, tall = false) {
  const u = `lt${uid++}`, caps = type.length * TYPE_STEP, at = TYPE_X + caps + 9.5, h = tall ? TALL_H : LIE_H, y = h / 2;
  const w = Math.round((tall ? TYPE_X + Math.max(caps, HAND_W[room]) : at + HAND_W[room]) + 13.5), hx = tall ? TYPE_X - 1 : at + (HAND_W[room] - HAND_W[hand]) / 2;
  // Both legs run together over the punched hole's near rim and down out of the light: they are drawn past it,
  // cut to the hole, and the hole's own dark is laid back over them from its far side.
  const px = LIE_X + 1.4, py = -LIE_TIE, r = 3, top = py - r - 1;
  const side = (d) => `M${n(px + d)},${n(top)}C${n(px + d)},${n(py - 2)} ${n(px + d)},${n(py)} ${n(px + d)},${n(py + 1.4)}C${n(px + d)},${n(py + 5)}`;
  const leg = `${side(-0.85)} ${n(LIE_X - 2.6)},${n(y * 0.1)} ${n(LIE_X - 0.2)},${n(y + 4)}`, behind = `${side(0.85)} ${n(px + 2.6)},${n(py + 9)} ${n(LIE_X + 1.6)},4`;
  const into = (cord) => `<g clip-path="url(#${u}punch)">${cord}</g>`;
  return `<svg${tall ? ' class="is-tall"' : ""} viewBox="0 0 ${w} ${h + 2}" width="${w}" ${label ? `role="img" aria-label="${label}"` : `aria-hidden="true"`} focusable="false">` +
    `<defs><clipPath id="${u}punch"><path d="M-60,${n(py)}H400V90H-60Z"/><circle cx="${n(px)}" cy="${n(py)}" r="${r}"/></clipPath>` +
      `<linearGradient id="${u}dark" gradientUnits="userSpaceOnUse" x1="0" y1="${n(py - r)}" x2="0" y2="${n(py + r)}"><stop offset=".3" class="lt-dark"/><stop offset=".95" class="lt-dark" stop-opacity="0"/></linearGradient></defs>` +
    `<circle class="lt-punch-lip" cx="${n(px + 0.2)}" cy="${n(py + 0.35)}" r="${r + 0.35}"/><circle class="lt-punch" cx="${n(px)}" cy="${n(py)}" r="${r}"/>` +
    into(cordStack(behind, CORD_W)) + leather(u, lying(w, h), w, h, LIE_X, y, leg) +
    stamp("tag-type", TYPE_X, tall ? 24.5 : y + 4, type) + stamp("tag-hand", hx, tall ? 44 : y + 5.4, hand) + into(threaded(u, LIE_X, y, leg)) + `<circle cx="${n(px)}" cy="${n(py)}" r="${r}" fill="url(#${u}dark)"/></svg>`;
}
