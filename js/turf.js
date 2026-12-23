/* The lawn under Home Turf's album picker: a cut slab of turf with ragged blades along its top, a
   tufted field and a strip of soil along the bottom edge. Pure drawing, no game state.
   Two scenes are laid on it, the lawn signs and the picnic quilt (see showTurfPicker in app.js).

   Nothing here is measured. The fringe and the soil are drawn wider than the picker can get
   (TURF_W, against .is-turf's max-width) and cropped by the slab, so the lawn fits any width or
   text size without being redrawn. The greens are custom properties in styles.css, so the lawn goes
   dark with the desk. Everything is seeded, so it is the same lawn every time. */

export const TURF_SCENES = ["signs", "quilt"];
const TURF_W = 520, FIELD_H = 640;

function rng(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f1 = (n) => n.toFixed(1);

// One blade: rooted at (x, y), `h` tall, its tip pushed `lean` sideways.
function blade(x, y, h, lean, w) {
  return `M${f1(x - w / 2)} ${f1(y)}C${f1(x - w / 2 + lean * 0.1)} ${f1(y - h * 0.5)} ${f1(x + lean * 0.5)} ${f1(y - h * 0.8)} ${f1(x + lean)} ${f1(y - h)}` +
    `C${f1(x + lean * 0.62 + w * 0.5)} ${f1(y - h * 0.62)} ${f1(x + w / 2 + lean * 0.15)} ${f1(y - h * 0.35)} ${f1(x + w / 2)} ${f1(y)}Z`;
}

function tuftPaths(r, x, y, k, n) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    s += `<path class="${r() > 0.5 ? "tf-b" : "tf-c"}" d="${blade(x + t * 13 * k, y + r() * 1.5,
      (9 + r() * 8) * k * (1 - Math.abs(t) * 0.55), t * 13 * k + (r() - 0.5) * 4, 3.1 * k)}"/>`;
  }
  return s;
}
// The grass a sign's two legs go into. `gap` is how far apart the legs stand.
export function legTufts(seed, gap = 52, k = 0.85) {
  const r = rng(seed), w = gap + 48;
  return `<svg class="tf-tufts" viewBox="0 0 ${w} 20" style="width:${w}px" aria-hidden="true">` +
    tuftPaths(r, 24, 18, k, 5) + tuftPaths(r, w - 24, 18.5, k, 5) + `</svg>`;
}

const DAISY = `<path class="tf-petal" d="M0-6C2-6 2-2 0 0C-2-2-2-6 0-6M6-1C6 1 2 2 0 0C1-3 5-3 6-1M3 5C1 6-1 3 0 0C3 0 5 3 3 5M-4 5C-6 3-3 0 0 0C1 3-2 6-4 5M-6-2C-5-4-1-3 0 0C-3 2-7 0-6-2"/>` +
  `<path class="tf-eye" d="M-1.7 .2a1.8 1.7 0 1 0 3.5-.3a1.8 1.7 0 1 0-3.5 .3"/>`;
const daisy = (x, y) => `<svg class="tf-daisy" viewBox="-7 -7 14 14" style="left:${x};top:${y}">${DAISY}</svg>`;

let drawn = "";
function lawn() {
  if (drawn) return drawn;
  const r = rng(1306), W = TURF_W;
  let back = "", front = "", marks = "", edge = "M-2 0", pebbles = "";
  for (let x = 5; x < W; x += 5.2 + r() * 3.4)
    back += `<path class="${r() > 0.5 ? "tf-a" : "tf-c"}" d="${blade(x, 27, 14 + r() * 11, (r() - 0.5) * 13, 4.6)}"/>`;
  for (let x = 4; x < W; x += 4.6 + r() * 3)
    front += `<path class="${r() > 0.45 ? "tf-a" : "tf-b"}" d="${blade(x, 31, 9 + r() * 8, (r() - 0.5) * 10, 4.4)}"/>`;
  for (let i = 0; i < (W * FIELD_H) / 1500; i++) {
    const x = 8 + r() * (W - 16), y = 10 + r() * (FIELD_H - 14);
    marks += `M${f1(x)} ${f1(y)}l${f1(-2 - r() * 2)} ${f1(-5 - r() * 3)}M${f1(x + 2)} ${f1(y)}l${f1(1 + r() * 3)} ${f1(-6 - r() * 3)}`;
  }
  for (let x = 0; x < W; x += 9) edge += `L${x + 5} ${f1(6 + r() * 5)}L${x + 9} ${f1(2 + r() * 2)}`;
  for (let i = 0; i < W / 21; i++)
    pebbles += `M${f1(8 + r() * (W - 16))} ${f1(12.5 + r() * 4)}l1.6-1.9 2.6.3 1 1.7-1.7 1.4z`;
  drawn =
    `<span class="tf-field"><svg class="tf-marks" width="${W}" height="${FIELD_H}"><path d="${marks}"/></svg></span>` +
    `<svg class="tf-fringe" width="${W}" height="31" viewBox="0 0 ${W} 31">${back}${front}</svg>` +
    `<svg class="tf-soil" width="${W}" height="21" viewBox="0 0 ${W} 21"><path class="tf-dirt" d="M-2 2H${W}V21H-2Z"/>` +
    `<path class="tf-pebble" d="${pebbles}"/><path class="tf-a" d="${edge}V-2H-2Z"/></svg>`;
  return drawn;
}

// The slab itself, laid behind whatever stands on it. `daisies` is a list of [left, top] in CSS units.
export function turfSlab(daisies = []) {
  return `<span class="turf-slab" aria-hidden="true">${lawn()}${daisies.map(([x, y]) => daisy(x, y)).join("")}</span>`;
}
