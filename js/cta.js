// Shared start-button contents and opt-in hover behaviour for the launchpad and Mastery pickers.
// Decorative layers never own the label, take pointer input, or enter the accessible name.
import { CTA_LABELS, CTA_MARKS, PRIDE_BUTTON_BY_ID } from "./config.js";
import { escapeHtml, mulberry32 as seededRandom } from "./util.js";
import { anniversaryArt, anniversaryWords } from "./anniversarycta.js";

// The random draws (seededRandom) are fixed from load to load, so hand-scattered art never re-deals on reload,
// without the lockstep patterns an index formula leaves between one property and the next.
// Rain in two depths, laid out from the seeded generator rather than index arithmetic, so no
// run of drops repeats a spacing, start height or pace.
const rain = (count, seed) => {
  const rand = seededRandom(seed);
  return Array.from({ length: count }, () => `<i class="cta-drop" style="left:${(rand() * 100).toFixed(1)}%;` +
    `--drop-y:${Math.round(rand() * 56)}px;--drop-h:${(6 + rand() * 9).toFixed(1)}px;` +
    `--drop-delay:${(rand() * .5).toFixed(2)}s;--drop-duration:${(.42 + rand() * .24).toFixed(2)}s"></i>`).join("");
};
// Ink blotches: an irregular closed outline through noisy points round an ellipse,
// smoothed Catmull-Rom into curves. Overlapping impressions deepen like pigment.
const blotch = (cx, cy, rx, ry, rand) => {
  const n = 9, pts = Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2 + rand() * .2, k = .87 + rand() * .24;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
  const at = (i) => pts[(i + n) % n], f = (v) => v.toFixed(1);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d}Z`;
};
// Blush is letterpress on dyed cotton stock. Each copy owns its grain filter so a preview
// cannot resolve to a filter in a hidden screen. The seed holds the fibres still on repaint.
let letterpressSerial = 0;
const roseLetterpress = () => {
  const id = `ctaLetterpress${++letterpressSerial}`;
  return `<svg class="cta-letterpress-grain"><defs><filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency=".74" numOctaves="3" seed="28" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter></defs><rect width="100%" height="100%" filter="url(#${id})"/></svg><i class="cta-letterpress-frame"></i>`;
};
// Ink press: a stamp impression rather than a glossy slab. At rest the ink has not taken
// evenly: pale specks where the paper shows through and a few faint mottled patches, all
// scattered across the full cropped strip so nothing repeats. On hover fresh ink soaks
// outward from an off-centre point (placed by placeInkBleed) and stays while the button is
// held: one main blot, satellites and a little spatter, spaced so no more than two layers
// ever overlap, which keeps the lettering above 4.5:1 over the deepest of it.
const inkStamp = (() => {
  const rand = seededRandom(1311);
  const specks = Array.from({ length: 110 }, () => `<circle cx="${(rand() * 600).toFixed(1)}" cy="${(rand() * 60).toFixed(1)}" r="${(.35 + rand() * rand() * 1.3).toFixed(2)}" opacity="${(.06 + rand() * .18).toFixed(2)}"/>`).join("");
  const mottle = [[90, 20, 80, 16], [330, 44, 110, 14], [520, 18, 70, 12]].map(([x, y, rx, ry]) => `<path opacity=".045" d="${blotch(x, y, rx, ry, rand)}"/>`).join("");
  const blots = [[300, 30, 112, 30, 0], [196, 20, 42, 16, .12], [404, 42, 46, 14, .18], [236, 50, 30, 9, .24], [372, 11, 34, 9, .28]]
    .map(([x, y, rx, ry, delay]) => `<path class="cta-ink-blot" style="--ink-delay:${delay}s" d="${blotch(x, y, rx, ry, rand)}"/>`).join("");
  const spatter = Array.from({ length: 9 }, () => {
    const a = rand() * Math.PI * 2, r = 70 + rand() * 90;
    return `<circle class="cta-ink-blot" style="--ink-delay:${(.3 + rand() * .15).toFixed(2)}s" cx="${(300 + Math.cos(a) * r * 1.4).toFixed(1)}" cy="${(30 + Math.sin(a) * r * .22).toFixed(1)}" r="${(1 + rand() * 2.2).toFixed(1)}"/>`;
  }).join("");
  return `<svg class="cta-ink" viewBox="0 0 600 60" preserveAspectRatio="xMidYMid slice"><g class="cta-ink-grain">${mottle}${specks}</g><g class="cta-ink-bleed">${blots}${spatter}</g></svg>`;
})();
// Fair-weather clouds, each its own shape and none repeated, kept to the top edge (some cut
// off by it, as clouds are by a window frame) and two small ones low at the corners, so the
// label's band stays clear sky. The strip is cropped, never stretched. [x, y, width, opacity]
const cloudPuff = (x, y, w, rand) => {
  // Bumps sit ON a flat base at y and rise from it, the middle one tallest.
  const n = 3 + Math.floor(rand() * 2), step = w / (n + 1), mid = (n - 1) / 2;
  const bumps = Array.from({ length: n }, (_, i) => {
    const r = step * (.62 + rand() * .3) * (Math.abs(i - mid) < 1 ? 1.25 : 1);
    return `<circle cx="${(x + step * (i + 1)).toFixed(1)}" cy="${(y - r * .85).toFixed(1)}" r="${r.toFixed(1)}"/>`;
  }).join("");
  return `${bumps}<rect x="${(x + step * .35).toFixed(1)}" y="${(y - step * .75).toFixed(1)}" width="${(w - step * .7).toFixed(1)}" height="${(step * .75).toFixed(1)}" rx="${(step * .37).toFixed(1)}"/>`;
};
const DAY_CLOUDS = [[8, 15, 46, .85], [118, 12, 30, .55], [206, 16, 58, .8], [318, 12.5, 34, .6], [402, 16, 52, .82], [500, 11, 28, .5], [548, 15, 44, .78], [70, 60, 26, .45], [476, 61, 30, .5]];
const dayClouds = (() => {
  const rand = seededRandom(1989);
  return `<svg class="cta-day-clouds" viewBox="0 0 600 60" preserveAspectRatio="xMidYMid slice">${DAY_CLOUDS.map(([x, y, w, o]) => `<g opacity="${o}">${cloudPuff(x, y, w, rand)}</g>`).join("")}</svg>`;
})();
// The storm front is its own bank, heavier and lower than the fair-weather clouds and never
// the same shapes darkened: a pale back row of billows under a dark front row, drawn along
// the top so it rolls in over the sky rather than being a grey copy of it.
const stormBank = (() => {
  // Each row is ragged in height as well as spacing, so the underside of the storm is torn
  // rather than a scalloped valance.
  const rand = seededRandom(2012), row = (y, spread, rMin, rMax, gapMin, gapMax, cls) => {
    let out = "";
    for (let x = -30 + rand() * 20; x < 640; x += gapMin + rand() * (gapMax - gapMin)) out += `<circle cx="${x.toFixed(1)}" cy="${(y + rand() * spread).toFixed(1)}" r="${(rMin + rand() * (rMax - rMin)).toFixed(1)}"/>`;
    return `<g class="${cls}">${out}</g>`;
  };
  return `<svg class="cta-storm-clouds" viewBox="0 0 600 40" preserveAspectRatio="xMidYMin slice">${row(6, 14, 10, 24, 14, 34, "cta-storm-back")}${row(-4, 12, 8, 20, 12, 30, "cta-storm-front")}</svg>`;
})();
const bolt = `<svg class="cta-lightning" viewBox="0 0 48 60" aria-hidden="true"><path class="cta-bolt-halo" d="M28 -2L24 9L28 15L20 23L24 29L16 39L19 44L10 60M24 29L33 33L35 40L43 44M24 9L15 15L12 22"/><path class="cta-bolt-core" d="M28 -2L24 9L28 15L20 23L24 29L16 39L19 44L10 60"/><path class="cta-bolt-branch" d="M24 29L33 33L35 40L43 44M24 9L15 15L12 22"/></svg>`;
const FLOWER_COLOURS = ["#fff1c7", "#f3a48e", "#e99abd", "#b9a0de", "#95c9e3", "#edc45f", "#d8788d", "#d9c8ef"];
const FLOWER_HEADS = [
  // Daisy, tulip and poppy, sized to stay readable in the little Mastery swatches.
  `<ellipse rx="1.6" ry="4.5"/><ellipse rx="1.6" ry="4.5" transform="rotate(60)"/><ellipse rx="1.6" ry="4.5" transform="rotate(120)"/><circle r="1.6" fill="#d4a63e"/>`,
  `<path d="M-4 -4L-1 -1L0 -5L2 -1L4 -4Q5 4 0 4Q-5 4 -4 -4Z"/><path d="M0 3L0 -1" fill="none"/>`,
  `<path d="M0 -3C-5 -7 -7 0 -3 2C-4 7 3 7 3 3C8 2 5 -5 0 -3Z"/><circle r="1.5" fill="#65504c"/>`,
];
// Each flower is its own little drawing at its real size, placed by percentage, so no button
// width can stretch a head out of shape. The spots are deliberately uneven and reach into the
// middle, but only the outer flowers stand tall: on a phone the label wraps across nearly the
// whole face, so everything inward of the edges stays low in the grass to pass under it.
// [left %, head height, head scale, head kind]. The breeze delay follows the left edge, so the wind crosses the strip.
const MEADOW_FLOWERS = [[3, 17, 1.35, 0], [10.5, 12, 1.2, 2], [24, 8, 1.05, 1], [41, 7, 1, 0], [60, 7.5, 1, 2], [79, 8, 1.05, 1], [93.5, 12.5, 1.3, 0]];
const flower = ([left, h, scale, kind], i) => `<svg class="cta-flower" viewBox="-9 -27 18 27" style="left:calc(${left}% - 9px);--flower-delay:${(i * 0.07).toFixed(2)}s;--wind-delay:${(left / 100 * 0.6).toFixed(2)}s;--flower-colour:${FLOWER_COLOURS[i]}"><g class="cta-flower-sway"><path d="M0 0C${i % 2 ? 1 : -1} ${-h / 2} 0 ${-h * .7} 0 ${-h}M0 ${-h * .35}q${i % 2 ? 4 : -4} -1 ${i % 2 ? 4 : -4} -4" class="cta-flower-stem"/><g class="cta-petals" transform="translate(0 ${-h}) scale(${scale})" stroke="#785e32" stroke-width=".5">${FLOWER_HEADS[kind]}</g></g></svg>`;
// A 600-unit strip drawn at 1:1 and cropped from the middle, never stretched. Blades scatter
// in height, lean, curl, weight and spacing, in two greens for depth, and cluster into tufts;
// each carries a delay from its position so the breeze travels across instead of the whole
// strip shearing at once.
const grassBlades = (() => {
  const rand = seededRandom(1310), blades = [];
  for (let x = 1; x < 600;) {
    const tuft = 1 + Math.floor(rand() * 4);
    for (let t = 0; t < tuft; t++) {
      const bx = x + t * (1.2 + rand() * 2.2), h = 6 + rand() * 12, lean = rand() * 7 - 3, curl = rand() * 6 - 3;
      blades.push(`<path class="cta-blade${rand() < .35 ? " cta-blade--back" : ""}" style="--wind-delay:${(bx / 600 * 0.6).toFixed(2)}s;stroke-width:${(1 + rand() * .8).toFixed(2)}" d="M${bx.toFixed(1)} 31q${curl.toFixed(1)} ${(-h * .55).toFixed(1)} ${lean.toFixed(1)} ${(-h).toFixed(1)}"/>`);
    }
    x += 5 + rand() * 9;
  }
  return blades.join("");
})();
const garden = `<svg class="cta-garden" viewBox="0 0 600 30" preserveAspectRatio="xMidYMax slice">${grassBlades}</svg>${MEADOW_FLOWERS.map(flower).join("")}`;
// ---- The Seasons finish ---------------------------------------------------------------
// One Mastery pick, four finishes: the Seasons reward pins one of spring/summer/autumn/winter
// on the button all year, stored as the season's own id. Each season is a quiet material at
// rest and its own weather on hover, which runs a few seconds and holds.
const f = (n, d = 1) => Number(n).toFixed(d);
const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
// A tapered limb: a Catmull-Rom spine through [x, y, width] points, outlined and filled, so a
// branch thins from trunk to tip the way wood does instead of being one even stroke.
const limb = (pts, steps = 8) => {
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], spine = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const cr = (k) => .5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      spine.push([cr(0), cr(1), p1[2] + (p2[2] - p1[2]) * t]);
    }
  }
  spine.push(pts[pts.length - 1]);
  const L = [], R = [];
  spine.forEach((p, i) => {
    const a = spine[Math.max(0, i - 1)], b = spine[Math.min(spine.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const h = p[2] / 2;
    L.push([p[0] - dy * h, p[1] + dx * h]); R.push([p[0] + dy * h, p[1] - dx * h]);
  });
  return "M" + [...L, ...R.reverse()].map(([x, y]) => `${f(x, 2)} ${f(y, 2)}`).join("L") + "Z";
};
const ridge = (fn, w, h, step = 6) => {
  let d = `M0 ${f(fn(0), 2)}`;
  for (let x = step; x <= w; x += step) d += `L${x} ${f(fn(x), 2)}`;
  return `${d}V${h}H0Z`;
};

// Spring: cherry boughs in bud; on hover they open, sway, and shed petals on the wind.
const PETAL_TINTS = ["#fbe0e8", "#f7cad7", "#f3b8ca", "#fff4f7", "#efa6bc"];
const PETAL = "M0 0C-3.6 -1.4 -4.3 -6.6 -1.5 -8.5L0 -7.4L1.4 -8.6C4.3 -6.8 3.8 -1.5 0 0Z";
const blossom = (rand, tint) => {
  const turn = rand() * 72;
  let petals = "", veins = "";
  for (let i = 0; i < 5; i++) {
    const a = turn + i * 72 + (rand() * 16 - 8), k = .86 + rand() * .26;
    petals += `<path fill="${tint}" transform="rotate(${f(a)}) scale(${f(k, 2)})" d="${PETAL}"/>`;
    veins += `<path transform="rotate(${f(a)})" d="M0 -1.2L0 -4.2"/>`;
  }
  let stamens = "", tips = "";
  for (let i = 0; i < 8; i++) {
    const a = rand() * Math.PI * 2, r = 2.4 + rand() * 1.5, x = Math.cos(a) * r, y = Math.sin(a) * r;
    stamens += `M0 0L${f(x)} ${f(y)}`; tips += `<circle cx="${f(x)}" cy="${f(y)}" r=".45"/>`;
  }
  return `<g class="cta-bloom">${petals}<g class="cta-petal-vein">${veins}</g><path class="cta-stamen" d="${stamens}"/><g class="cta-anther">${tips}</g><circle class="cta-bloom-eye" r="1.4"/></g>`;
};
const bud = (rand) => `<g class="cta-bud" transform="rotate(${f(rand() * 70 - 35)})"><path class="cta-calyx" d="M-1.5 2C-.9 .5 .9 .5 1.5 2L0 3.4Z"/><path class="cta-bud-shape" d="M0 1.6C-2.4 0 -2 -3.6 0 -5.2C2 -3.6 2.4 0 0 1.6Z"/></g>`;
// Each bough is its own drawing, never one flipped. Flowers are [x, y, scale, state], where
// state is "open" at rest or the delay at which that bud opens on hover.
const BOUGHS = {
  left: { w: 150, h: 56,
    limbs: [[[-8, 1, 6.4], [14, 9, 5.6], [37, 20, 4.4], [60, 20.5, 3.4], [86, 15, 2.4], [110, 11, 1.6], [132, 12.5, .7]],
            [[36, 19, 2.6], [33, 30, 1.9], [29, 41, 1.1], [27, 47, .5]],
            [[73, 17.5, 1.9], [81, 10, 1.3], [89, 4, .8], [94, 1, .4]],
            [[103, 12, 1.2], [111, 19, .8], [116, 23, .4]]],
    flowers: [[44, 27, 1.25, "open"], [31, 17, .95, .25], [55, 32, .9, .55], [28, 45, 1.05, "open"], [20, 36, .8, .75],
              [80, 19, 1.02, "open"], [69, 11, .82, .4], [91, 3.5, .86, .9], [114, 11, .86, .62], [120, 24, .72, "open"]],
    buds: [[40, 10], [62, 14], [100, 8], [129, 10], [108, 21]] },
  right: { w: 104, h: 50,
    limbs: [[[110, -3, 5.4], [92, 6, 4.3], [72, 14, 3.2], [50, 17, 2.2], [30, 17, 1.3], [15, 15, .5]],
            [[70, 14, 2.1], [67, 25, 1.4], [63, 35, .8], [61, 39, .4]],
            [[45, 17, 1.1], [39, 9, .7], [35, 5, .3]]],
    flowers: [[62, 39, 1.12, "open"], [71, 30, .86, .45], [52, 21, 1.02, "open"], [29, 20, .86, .8], [86, 10, .95, .3], [36, 5, .62, 1]],
    buds: [[17, 15], [79, 21], [42, 25]] },
};
const bough = (side, seed) => {
  const rand = seededRandom(seed), { w, h, limbs, flowers, buds } = BOUGHS[side];
  const wood = limbs.map((pts) => `<path class="cta-wood" d="${limb(pts)}"/>`).join("");
  const budMarks = buds.map(([x, y]) => `<g transform="translate(${x} ${y})">${bud(rand)}</g>`).join("");
  const blooms = flowers.map(([x, y, s, state]) => {
    const flower = blossom(rand, PETAL_TINTS[Math.floor(rand() * PETAL_TINTS.length)]);
    if (state === "open") return `<g transform="translate(${x} ${y}) scale(${s})">${flower}</g>`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><g style="--open-at:${state}s">${bud(rand)}<g class="cta-opens">${flower}</g></g></g>`;
  }).join("");
  return `<svg class="cta-bough cta-bough--${side}" viewBox="0 0 ${w} ${h}" style="aspect-ratio:${w}/${h}"><g class="cta-bough-sway">${wood}${budMarks}${blooms}</g></svg>`;
};
const petalShower = (() => {
  const rand = seededRandom(415);
  return Array.from({ length: 30 }, () => {
    // Most petals leave from under the two boughs; the rest arrive on the wind from further up.
    const zone = rand();
    const left = zone < .45 ? 2 + rand() * 24 : zone < .72 ? 76 + rand() * 20 : 24 + rand() * 50;
    return `<i class="cta-petal" style="left:${f(left)}%;top:${f(-4 + rand() * 20)}px;--ps:${f(5 + rand() * 3)}px;` +
      `--pc:${PETAL_TINTS[Math.floor(rand() * PETAL_TINTS.length)]};--px:${f(46 + rand() * 70)}px;--pw:${f(rand() * 10 - 5)}px;` +
      `--pt:${f(2.4 + rand() * 1.5, 2)}s;--pd:${f(.5 + rand() * 2, 2)}s;--pf:${f(.9 + rand() * .8, 2)}s;--pr:${Math.round(rand() * 360)}deg"><b></b></i>`;
  }).join("");
})();
const petalSill = (() => {
  const rand = seededRandom(1204);
  const lay = (x, cls = "", land = 0) => `<ellipse class="${cls}" ${land ? `style="--land:${f(land, 2)}s"` : ""} cx="${f(x)}" cy="${f(5.5 + rand() * 3)}" rx="${f(2.2 + rand() * 1.2)}" ry="${f(1.2 + rand() * .5)}" fill="${PETAL_TINTS[Math.floor(rand() * 5)]}" stroke="#d98ea6" stroke-width=".4" transform="rotate(${Math.round(rand() * 60 - 30)} ${f(x)} 6)"/>`;
  let out = "";
  for (let i = 0; i < 12; i++) out += lay(rand() < .6 ? 30 + rand() * 130 : 450 + rand() * 120);
  for (let i = 0; i < 36; i++) out += lay(40 + rand() * 520, "cta-sill-late", 1.6 + rand() * 3.4);
  return `<svg class="cta-sill" viewBox="0 0 600 10" preserveAspectRatio="xMidYMax slice">${out}</svg>`;
})();
const spring = `<span class="cta-petalfall">${petalShower}</span>${petalSill}${bough("left", 31)}${bough("right", 77)}`;

// Summer: sea to the horizon over a sandy shore; on hover a wave washes up the sand.
// Sea to the horizon, a shore of sand along the sill. The shoreline is one function so the
// dry sand, the wet band and the wave's reach all follow the same curve.
const shore = (x) => 7.6 + 1.4 * Math.sin(x / 41) + 1.1 * Math.sin(x / 97 + 1.3) - 2.2 * bump(x, 90, 70) - 1.8 * bump(x, 520, 80);
const shoreLine = (fn) => { let d = `M0 ${f(fn(0), 2)}`; for (let x = 6; x <= 600; x += 6) d += `L${x} ${f(fn(x), 2)}`; return d; };
// The sand, the band of damp sand at the water's edge, and a soak mark that shows where the
// last wave reached: it appears as the water pulls back and dries out before the next.
const REACH = 5.2;
const soakEdge = (x) => shore(x) + REACH + .7 * Math.sin(x / 11) + .5 * Math.sin(x / 4.7);
const soakPath = `M0 ${f(shore(0), 2)}${shoreLine(shore).slice(shoreLine(shore).indexOf("L"))}` +
  Array.from({ length: 101 }, (_, i) => 600 - i * 6).map((x) => `L${x} ${f(soakEdge(x), 2)}`).join("") + "Z";
const sandLace = (() => {
  const rand = seededRandom(909);
  let dots = "";
  for (let x = 2; x < 600; x += 2.5 + rand() * 4.5) dots += `<circle cx="${f(x)}" cy="${f(soakEdge(x) - .4 - rand() * 1.4)}" r="${f(.35 + rand() * .55, 2)}"/>`;
  return `<g class="cta-lace-left">${dots}<path d="${shoreLine((x) => soakEdge(x) - .3)}"/></g>`;
})();
const sand = `<svg class="cta-sand" viewBox="0 0 600 20" preserveAspectRatio="xMidYMax slice"><path class="cta-sand-dry" d="${ridge(shore, 600, 20)}"/><path class="cta-sand-damp" d="${ridge(shore, 600, 20).replace(/V20H0Z$/, "")}${Array.from({ length: 101 }, (_, i) => 600 - i * 6).map((x) => `L${x} ${f(shore(x) + 2.4 + .5 * Math.sin(x / 9), 2)}`).join("")}Z"/><path class="cta-sand-soak" d="${soakPath}"/>${sandLace}</svg>`;
// The water itself comes up the beach. It is solid and joined to the sea, painted in the sea's
// own colour going pale in the shallows, and it ends in a foam lip with a second, broken line
// of foam riding just behind it. Only its front is ever seen: the element runs up well into
// the sea, so pushing it down the sand leaves nothing but more sea behind it.
const wash = (() => {
  const rand = seededRandom(707), top = 9, lip = (x) => top + shore(x) - .2 + .6 * Math.sin(x / 17 + 1) + .4 * Math.sin(x / 6.1);
  const trail = (x) => lip(x) - 2.6 - .8 * Math.sin(x / 9 + 2);
  let bubbles = "";
  for (let x = 1; x < 600; x += 2 + rand() * 5) bubbles += `<circle cx="${f(x)}" cy="${f(lip(x) - 1.2 - rand() * 3.4)}" r="${f(.3 + rand() * .7, 2)}"/>`;
  // the trailing foam is broken into runs, never one even line
  let runs = "";
  for (let x = 0; x < 600;) {
    const len = 14 + rand() * 40, gap = 5 + rand() * 18;
    let d = `M${f(x)} ${f(trail(x), 2)}`;
    for (let xx = x + 3; xx < Math.min(600, x + len); xx += 3) d += `L${f(xx)} ${f(trail(xx), 2)}`;
    runs += `<path d="${d}" stroke-width="${f(.7 + rand() * .8, 2)}"/>`;
    x += len + gap;
  }
  return `<svg class="cta-surf" viewBox="0 0 600 ${top + 20}" preserveAspectRatio="xMidYMax slice">` +
    `<defs><linearGradient id="__SURF__" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${top + 12}"><stop class="cta-surf-deep" offset="0" stop-opacity="0"/><stop class="cta-surf-deep" offset=".32"/><stop class="cta-surf-shallow" offset="1"/></linearGradient></defs>` +
    `<path class="cta-surf-water" fill="url(#__SURF__)" d="M0 0L0 ${f(lip(0), 2)}${shoreLine(lip).slice(shoreLine(lip).indexOf("L"))}L600 0Z"/>` +
    `<g class="cta-surf-trail">${runs}</g><g class="cta-surf-bubbles">${bubbles}</g><path class="cta-surf-lip" d="${shoreLine(lip)}"/></svg>`;
})();
const glints = (() => {
  const rand = seededRandom(1116);
  return Array.from({ length: 18 }, () => `<i class="cta-glint" style="left:${f(2 + rand() * 94)}%;top:${f(30 + rand() * 36)}%;width:${f(3 + rand() * 7)}px;--g0:${f(.08 + rand() * .3, 2)};--gd:${f(rand() * 1.4, 2)}s"></i>`).join("");
})();
const sailboat = `<svg class="cta-boat" viewBox="0 0 20 15"><path d="M9.6 1L9.6 11.4" stroke="#274a50" stroke-width=".8"/><path d="M9 1.6L9 10.2L2.6 10.2Z" fill="#fbf7ee" stroke="#274a50" stroke-width=".5"/><path d="M10.3 3.2L10.3 10.2L15.4 10.2Z" fill="#ef8a6c" stroke="#274a50" stroke-width=".5"/><path d="M2.4 11.2L17.6 11.2L15.6 13.6L4.6 13.6Z" fill="#274a50"/></svg>`;
const gull = (cls) => `<svg class="cta-gull ${cls}" viewBox="0 0 14 6"><path d="M.6 4.8C2.2 1.6 4.8 1.2 7 4C9.2 1 11.8 1.4 13.4 4.4" fill="none" stroke="var(--gull)" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const starfish = `<svg class="cta-starfish" viewBox="-7 -7 14 14"><path d="M0 -6.4L1.6 -2.1L6.2 -2L2.5 .9L3.9 5.4L0 2.8L-3.9 5.2L-2.6 .8L-6.1 -2.1L-1.6 -2.2Z" fill="#e98763" stroke="#a9502f" stroke-width=".6" stroke-linejoin="round"/><g fill="#fbd2b8"><circle cx="0" cy="-3.4" r=".5"/><circle cx="2.6" cy=".2" r=".5"/><circle cx="-2.5" cy=".3" r=".5"/><circle cx="1.6" cy="3" r=".45"/><circle cx="-1.6" cy="3" r=".45"/></g></svg>`;
const shell = `<svg class="cta-shell" viewBox="-7 -7 14 12"><path d="M0 4C-3.8 3.4 -6.4 .4 -6 -2.6C-4.6 -5.4 4.6 -5.4 6 -2.6C6.4 .4 3.8 3.4 0 4Z" fill="#f7e4d2" stroke="#b58867" stroke-width=".6"/><path d="M0 3.6L0 -4.2M0 3.6L-2.6 -4M0 3.6L2.6 -4M0 3.6L-4.6 -2.8M0 3.6L4.6 -2.8" stroke="#c99b78" stroke-width=".5" fill="none"/><path d="M-1.6 4.6L1.6 4.6L1 3.6L-1 3.6Z" fill="#e8c8ab" stroke="#b58867" stroke-width=".5"/></svg>`;
const tideArt = `${glints}${sailboat}${gull("cta-gull--a")}${gull("cta-gull--b")}${sand}${starfish}${shell}${wash}`;

// Autumn: leaf litter on woodland green; on hover a gust, and two leaves let go of the twig.
const LEAF = {
  maple: { d: "M0 -10.5L1.8 -5.6L5.6 -7.9L5 -2.6L10.2 -2.3L7.4 .8L9.3 4.2L3.6 3.3L1.3 7.8L.5 4.4L-.6 4.5L-1.7 7.5L-3.4 3.4L-8.8 4.7L-7.1 1L-10 -2.5L-5 -2.8L-5.8 -8.1L-1.9 -5.3Z",
           v: "M0 10.6V-8.6M0 3.4L7.6 -1.3M0 3.4L-7.4 -1.5M0 -2L3.8 -5.8M0 -2L-3.9 -6" },
  oak:   { d: "M0 -10.4C2.6 -10.4 2.4 -7.6 3.8 -7C6.4 -6.4 4.6 -3.8 6.2 -2.8C8.8 -1.6 6.2 1.6 5.6 2.4C7.4 4.6 3.6 6.6 1.2 7.4L.4 8.2L-.6 8.2C-3 6.8 -7 5.2 -5.4 2.6C-6.4 1.8 -8.6 -1.2 -6.2 -2.4C-4.8 -3.6 -6.8 -6.2 -3.8 -6.8C-2.2 -7.4 -2.8 -10.4 0 -10.4Z",
           v: "M0 11V-9M0 -3L4.8 -4.6M0 -3L-4.6 -4.2M0 2L4.6 1M0 2L-4.4 1.2" },
  beech: { d: "M0 -10.4C4.8 -7.6 6.4 -.6 3.4 4.6C2.2 6.6 .9 7.8 0 8.6C-1 7.6 -2.6 6.4 -3.6 4.4C-6.2 -.8 -4.6 -7.6 0 -10.4Z",
           v: "M0 11V-9.4M0 -5L3 -6.8M0 -1.6L4 -3.6M0 1.8L3.6 .2M0 -3.4L-3 -5M0 0L-3.8 -1.8M0 3.4L-3.2 2" },
  ginkgo:{ d: "M0 8.8C-.3 4.6 -.4 1.8 -.9 -.2C-5.4 -1.6 -9 -4.4 -9.4 -7.6C-5.6 -10.2 -1.8 -9.8 -.2 -7.8L.3 -9.4C2 -10.4 6.4 -10.2 9.6 -7.2C8.6 -4 5.2 -1.4 .9 -.2C.4 1.8 .3 4.6 0 8.8Z",
           v: "M0 8.6V-.4M-.4 -.6L-6 -6.6M.4 -.6L6 -6.8M0 -.6L-2.4 -8M0 -.6L2.8 -8.4" },
};
const LEAF_TONES = [["#c65a2e", "#7a2f14"], ["#e0922f", "#8a5012"], ["#e8bb44", "#8e6c16"], ["#a9352b", "#5c1912"], ["#8f5d2f", "#4c3016"], ["#b9a43c", "#675717"], ["#d4702c", "#7d3a11"]];
const leafShape = (kind, [fill, vein]) => `<path d="${LEAF[kind].d}" fill="${fill}" stroke="${vein}" stroke-width=".55" stroke-opacity=".7"/><path class="cta-leaf-v" d="${LEAF[kind].v}" stroke="${vein}" stroke-width=".75" stroke-opacity=".75"/>`;
const pickLeaf = (rand) => {
  const kinds = ["maple", "maple", "oak", "beech", "beech", "ginkgo"];
  const kind = kinds[Math.floor(rand() * kinds.length)];
  const tone = kind === "ginkgo" ? LEAF_TONES[2] : LEAF_TONES[Math.floor(rand() * LEAF_TONES.length)];
  return leafShape(kind, tone);
};
// Leaf litter banked along the sill like the snow drift: one solid mound, deep at the ends and
// low under the label, with whole leaves lying along its crest and a few half-buried in it.
// Each leaf rustles when the gust reaches it, left to right.
const litterCrest = (x) => 16 - 8 * bump(x, 95, 72) - 8.8 * bump(x, 505, 78) - 2.4 * bump(x, 300, 120) - 3 * bump(x, 0, 36) - 3 * bump(x, 600, 36);
const litter = (() => {
  const rand = seededRandom(64), leaves = [];
  const density = (x) => Math.max(bump(x, 95, 90), bump(x, 505, 95));
  for (let x = -4; x < 604; x += 3.5 + rand() * 5 + 13 * (1 - density(x))) {
    leaves.push({ x, y: litterCrest(x) + rand() * 3.4 - .6, s: .5 + rand() * .28, leaf: pickLeaf(rand), buried: false });
  }
  for (let i = 0; i < 26; i++) {
    const x = rand() < .5 ? 30 + rand() * 140 : 430 + rand() * 150, top = litterCrest(x) + 4;
    if (top < 20) leaves.push({ x, y: top + rand() * (22 - top), s: .42 + rand() * .2, leaf: pickLeaf(rand), buried: true });
  }
  leaves.sort((a, b) => (a.buried - b.buried) || a.y - b.y);
  const body = leaves.map(({ x, y, s, leaf, buried }) =>
    `<g transform="translate(${f(x)} ${f(y)}) rotate(${Math.round(rand() * 360)}) scale(${f(s, 2)})"${buried ? ' opacity=".55"' : ""}><g class="cta-heap-leaf" style="--rd:${f(.3 + x / 600 * 1.1, 2)}s;--rt:${f((rand() < .5 ? -1 : 1) * (8 + rand() * 12))}deg">${leaf}</g></g>`).join("");
  return `<svg class="cta-litter" viewBox="0 0 600 22" preserveAspectRatio="xMidYMax slice"><path class="cta-litter-bed" d="${ridge(litterCrest, 600, 22)}"/>${body}</svg>`;
})();
// Curls of wind, the way a picture book draws a gust: a long stroke that turns over on itself
// at the end. Drawn on and then off from the tail, so each one passes rather than lingers.
const WINDS = [
  ["M-10 15C40 9 96 19 150 13C176 10 190 2 178 -1.6C166 -3.6 162 8 178 10", 1.4, .05],
  ["M250 49C300 45 356 52 410 46C438 42 446 33 434 31C422 30 420 42 434 44", 1.3, .4],
  ["M360 12C400 8 460 15 540 7C566 4 580 9 612 5", 1.2, .7],
  ["M-12 38C30 34 70 40 110 36", 1.5, 1.05],
];
const winds = `<svg class="cta-winds" viewBox="0 0 600 60" preserveAspectRatio="xMidYMid slice">${WINDS.map(([d, t, delay]) => `<path class="cta-wind" pathLength="100" d="${d}" style="--wt:${t}s;--wd:${delay}s"/>`).join("")}</svg>`;
const gust = (() => {
  const rand = seededRandom(1031);
  return Array.from({ length: 18 }, (_, i) => {
    const y0 = 2 + rand() * 30;
    return `<i class="cta-gust" style="--gs:${f(11 + rand() * 7)}px;--gy0:${f(y0)}px;--gy1:${f(rand() * 14 - 4)}px;--gy2:${f(rand() * 18 - 2)}px;--gy3:${f(4 + rand() * 18)}px;` +
      `--gt:${f(1.5 + rand() * 1.1, 2)}s;--gd:${f(.1 + i * .075 + rand() * .25, 2)}s;--gf:${f(.55 + rand() * .5, 2)}s;--gr:${Math.round(rand() * 360)}deg">` +
      `<span><svg viewBox="-11 -11 22 22">${pickLeaf(rand)}</svg></span></i>`;
  }).join("");
})();
// The twig holds three leaves. Two let go and land on the litter, the third only swings.
const twigLeaves = [
  // [kind, tone, x, y, size, rest angle, landed angle, land dx, land lift, delay, dur, holds]
  ["maple", LEAF_TONES[0], 20, 24, 16, 172, 404, -34, 10, .45, 1.9, false],
  ["beech", LEAF_TONES[2], 40, 27, 13, 196, 470, -62, 9, 1.05, 2.2, false],
  ["oak",   LEAF_TONES[3], 57, 10, 12, 128, 128, 0, 0, 0, 0, true],
];
const twig = `<span class="cta-twig"><svg viewBox="0 0 76 40"><g class="cta-twig-sway"><path class="cta-twig-wood" d="${limb([[80, -3, 3.2], [64, 5, 2.4], [48, 9.5, 1.8], [34, 13, 1.3], [21, 17, .7]])}"/><path class="cta-twig-wood" d="${limb([[50, 9, 1.3], [46, 15, 1], [41, 21, .5]])}"/><path class="cta-twig-wood" d="${limb([[64, 5, 1], [59, 6, .7], [57, 7, .4]])}"/></g></svg>` +
  twigLeaves.map(([kind, tone, x, y, s, r0, r1, lx, ly, d, t, holds]) =>
    `<i class="cta-fall${holds ? " cta-fall--holds" : ""}" style="--fx:${x}px;--fy:${y}px;--fs:${s}px;--fr0:${r0}deg;--fr1:${r1}deg;--lx:${lx}px;--ly:${ly}px;--fd:${d}s;--ft:${t}s"><span><svg viewBox="-11 -11 22 22">${leafShape(kind, tone)}</svg></span></i>`).join("") + `</span>`;
const autumn = `${winds}${gust}${litter}${twig}`;

// Winter: drifts and hoarfrost; on hover a snowstorm in three depths, and the drifts build.
// Hoarfrost feathered in from both top corners: spines with barbs at sixty degrees, each its
// own length, and every stroke drawn with pathLength=1 so the frost can creep further in while
// the storm blows and draw back when it passes.
const frost = (side, seed) => {
  const rand = seededRandom(seed), w = 110, h = 56, paths = [], ox = side === "left" ? -2 : w + 2, oy = -2;
  // At rest only the crystals nearest the corner are there, drawn solid; the rest grow in on
  // hover, in order of their distance from the corner, so the frost creeps rather than fades.
  const reach = 30 + rand() * 6;
  const grow = (x, y, ang, len, depth) => {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    const near = Math.hypot(x - ox, y - oy), far = Math.hypot(x2 - ox, y2 - oy);
    const rest = far < reach ? 0 : 1;
    paths.push(`<path pathLength="1" d="M${f(x)} ${f(y)}L${f(x2)} ${f(y2)}" stroke-width="${f([1.7, 1.15, .75, .5][depth], 2)}" style="--rest:${rest};--fz:${f(.1 + near / 80 * 1.6, 2)}s"/>`);
    if (depth > 2) return;
    const barbs = 3 + Math.floor(rand() * 3);
    for (let i = 1; i <= barbs; i++) {
      const t = i / (barbs + 1) + rand() * .08, bx = x + Math.cos(ang) * len * t, by = y + Math.sin(ang) * len * t;
      const bl = len * (.3 + rand() * .22) * (1 - t * .5);
      grow(bx, by, ang + Math.PI / 3 + rand() * .15, bl, depth + 1);
      grow(bx, by, ang - Math.PI / 3 - rand() * .15, bl * (.7 + rand() * .5), depth + 1);
    }
  };
  const spines = side === "left" ? [[.16, 58], [.52, 46], [.92, 32], [1.3, 22]] : [[Math.PI - .2, 50], [Math.PI - .6, 38], [Math.PI - 1.02, 26]];
  spines.forEach(([a, len]) => grow(ox, oy, a + rand() * .1, len * (.85 + rand() * .3), 0));
  return `<svg class="cta-frost cta-frost--${side}" viewBox="0 0 ${w} ${h}" style="aspect-ratio:${w}/${h}">${paths.join("")}</svg>`;
};
// Snow in three depths, blown on a slant: small soft far flakes drifting slow, a middle layer,
// and a few big near flakes that are drawn as real six-armed crystals and turn as they pass.
// Every flake spawns upwind of the face and leaves downwind, measured in the button's own
// width (cqw), so a phone and a desktop both get the whole slant.
const CRYSTAL = `<svg viewBox="-6 -6 12 12"><g stroke="#fff" stroke-width="1" stroke-linecap="round" fill="none"><path d="M0 -5.4V5.4M-4.7 -2.7L4.7 2.7M-4.7 2.7L4.7 -2.7"/><path d="M0 -3.4L-1.3 -4.6M0 -3.4L1.3 -4.6M0 3.4L-1.3 4.6M0 3.4L1.3 4.6M-2.9 -1.7L-4.7 -1.2M2.9 1.7L4.7 1.2M-2.9 1.7L-4.7 1.2M2.9 -1.7L4.7 -1.2" stroke-width=".8"/></g></svg>`;
const flurry = (layer, count, seed, [s0, s1], [t0, t1], crystals = 0) => {
  const rand = seededRandom(seed);
  return `<span class="cta-flurry cta-flurry--${layer}">${Array.from({ length: count }, (_, i) => {
    const t = t0 + rand() * (t1 - t0), reps = Math.ceil(4.6 / t), size = s0 + rand() * (s1 - s0);
    return `<i class="cta-flake${i < crystals ? " cta-flake--crystal" : ""}" style="--x0:${f(-40 + rand() * 120)}cqw;--fsz:${f(size)}px;--ft:${f(t, 2)}s;--fd:${f(rand() * t + .1, 2)}s;--fn:${reps};` +
      `--fw:${f(26 + rand() * 30)}cqw;--fsway:${f(rand() * 10 - 5)}px;--fspin:${Math.round(180 + rand() * 360)}deg">${i < crystals ? CRYSTAL : ""}</i>`;
  }).join("")}</span>`;
};
const DRIFT_BACK = (x) => 12.5 - 4.5 * bump(x, 130, 90) - 3.5 * bump(x, 400, 70) - 5 * bump(x, 580, 60) + 2 * bump(x, 290, 70);
const DRIFT_FRONT = (x) => 17 - 7 * bump(x, 40, 70) - 5.5 * bump(x, 230, 85) - 6.5 * bump(x, 490, 90) + 1.2 * bump(x, 360, 50);
const drifts = `<svg class="cta-drifts cta-drifts--back" viewBox="0 0 600 24" preserveAspectRatio="xMidYMax slice"><path d="${ridge(DRIFT_BACK, 600, 24)}"/></svg>` +
  `<svg class="cta-drifts cta-drifts--front" viewBox="0 0 600 24" preserveAspectRatio="xMidYMax slice"><path d="${ridge(DRIFT_FRONT, 600, 24)}"/><path class="cta-drift-line" d="M0 21.6C60 20.8 120 22 190 21.2S320 20.6 380 21.6S520 22 600 21"/></svg>`;
const storm = `<i class="cta-storm-sky"></i>${frost("left", 26)}${frost("right", 1213)}` +
  flurry("far", 46, 11, [1.2, 2], [2.2, 3.2]) + `<i class="cta-whiteout"></i><i class="cta-whiteout cta-whiteout--2"></i>` +
  flurry("mid", 30, 22, [2.2, 3.2], [1.3, 1.9]) + drifts + flurry("near", 12, 33, [7, 10], [.95, 1.35], 6);


// ---- Snow day: December's button ----------------------------------------------------
// What the start button wears all December, over whatever finish is picked, unless the Mastery
// card's switch is off (decemberFinishFor in app.js): a garden under a grey
// snow sky, a snowman in a green knitted hat and a red scarf in the left gutter, a cardinal on
// a fence post in the right, and snowy pines out at the ends where only a wide button shows
// them. It is already snowing at rest, the flakes held where they are; on hover the snow comes
// down and thickens the longer the pointer stays, settles on the post and the hat, and the
// cardinal shakes it off its back. A soft fall straight down, never Winter storm's slant.
// Designed on scripts/cta/december-board.html (option A, after its paper chain was cut).
const g2 = (n) => String(Math.round(n * 100) / 100);
const sdPt = (x, y) => `${g2(x)} ${g2(y)}`;
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const quadAt = (p0, c, p2, t) => lerp2(lerp2(p0, c, t), lerp2(c, p2, t), t);
const cubicAt = (p0, c0, c1, p1, t) => quadAt(lerp2(p0, c0, t), lerp2(c0, c1, t), lerp2(c1, p1, t), t);
// The top of the snowfield and of the hill behind it at x. The firs are stood by the field's
// line, so each one is planted IN the snow rather than balanced on its edge.
const sdField = (x) => 47 + Math.sin(x * .018 + .6) * 1.6 + Math.sin(x * .07) * .5;
const sdHill = (x) => 41 - Math.sin(x * .011 + 1.2) * 3.2 - Math.sin(x * .04) * .8;
// A smooth run through points (Catmull-Rom laid as cubic Béziers), continuing a path that is
// already standing on pts[0]. Sampled lines drawn straight show their corners up close.
const sdCurve = (pts) => {
  let d = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${sdPt(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${sdPt(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${sdPt(...p2)}`;
  }
  return d;
};
// A snowy fir: three or four tiers, each flaring out to its bough tips with a skirt that hangs
// in scallops, and snow lying in lumps on its upper face so a band of dark green shows under
// every tier. Returned tier by tier from the bottom up, because each tier's skirt has to be laid
// over the snow on the tier below it.
const snowFir = (x, h, rand) => {
  const base = sdField(x) + .9 + rand() * .5, top = base - h;
  const w = h * (.5 + rand() * .1), lean = (rand() - .5) * .8;
  const spec = h > 27 ? [[0, .3, .2], [.19, .53, .31], [.41, .77, .42], [.64, 1, .53]] : [[0, .39, .23], [.27, .69, .37], [.56, 1, .52]];
  const tiers = spec.map(([a, b, half]) => {
    const ya = top + h * a, yb = top + h * b, th = yb - ya, hw = w * half;
    const apex = [x + lean * (1 - a), ya];
    const R = [x + hw * (.94 + rand() * .14), yb - rand() * th * .06], L = [x - hw * (.94 + rand() * .14), yb - rand() * th * .06];
    const cR = [apex[0] + (R[0] - apex[0]) * .38, apex[1] + (R[1] - apex[1]) * .66];
    const cL = [apex[0] + (L[0] - apex[0]) * .38, apex[1] + (L[1] - apex[1]) * .66];
    const n = 3 + (rand() < .5 ? 1 : 0), rise = th * .12;
    let skirt = "", prev = R;
    for (let i = 1; i <= n; i++) {
      const px = i === n ? L[0] : R[0] + (L[0] - R[0]) * (i / n + (rand() - .5) * .08);
      const py = i === n ? L[1] : yb - rise * (1 - Math.abs(px - x) / hw) - rand() * th * .03;
      skirt += `Q${sdPt((prev[0] + px) / 2, Math.max(prev[1], py) + th * (.05 + rand() * .04))} ${sdPt(px, py)}`;
      prev = [px, py];
    }
    const sr = .6 + rand() * .12, sl = .55 + rand() * .13;
    const SR = quadAt(apex, cR, R, sr), SL = quadAt(apex, cL, L, sl);
    let lumps = "", from = SR;
    const m = 3 + (rand() < .4 ? 1 : 0);
    for (let i = 1; i <= m; i++) {
      const to = i === m ? SL : [SR[0] + (SL[0] - SR[0]) * i / m + (rand() - .5) * hw * .08, SR[1] + (SL[1] - SR[1]) * i / m + (rand() - .3) * th * .05];
      lumps += `Q${sdPt((from[0] + to[0]) / 2, Math.max(from[1], to[1]) + th * (.06 + rand() * .05))} ${sdPt(...to)}`;
      from = to;
    }
    return [`M${sdPt(...apex)}Q${sdPt(...cR)} ${sdPt(...R)}${skirt}Q${sdPt(...cL)} ${sdPt(...apex)}Z`,
      `M${sdPt(...apex)}Q${sdPt(...lerp2(apex, cR, sr))} ${sdPt(...SR)}${lumps}Q${sdPt(...lerp2(apex, cL, sl))} ${sdPt(...apex)}Z`];
  });
  return { trunk: `M${sdPt(x - .5, base - h * .14)}h1V${g2(base + 1.5)}h-1Z`, tiers: tiers.reverse() };
};
// The shaded side of a snowball lit from the upper left: the part of the ball outside a slightly
// larger circle nudged towards the light. Two arcs, so it is a crescent whose horns taper to
// nothing, never a stroke with its ends cut square.
const sdArcFlags = (c, from, to, via) => {
  const T = Math.PI * 2, ang = (p) => Math.atan2(p[1] - c[1], p[0] - c[0]), m = (v) => ((v % T) + T) % T;
  const span = m(ang(to) - ang(from)), sweep = m(ang(via) - ang(from)) < span ? 1 : 0;
  return `${(sweep ? span : T - span) > Math.PI ? 1 : 0} ${sweep}`;
};
const sdCrescent = (cx, cy, r) => {
  const ox = -.2 * r, oy = -.27 * r, r2 = r * 1.04, d = Math.hypot(ox, oy), ux = ox / d, uy = oy / d;
  const a = (r * r - r2 * r2 + d * d) / (2 * d), hh = Math.sqrt(r * r - a * a);
  const P1 = [cx + a * ux - hh * uy, cy + a * uy + hh * ux], P2 = [cx + a * ux + hh * uy, cy + a * uy - hh * ux];
  const C2 = [cx + ox, cy + oy], far = [cx - r * ux, cy - r * uy], inner = [C2[0] - r2 * ux, C2[1] - r2 * uy];
  return `M${sdPt(...P1)}A${g2(r)} ${g2(r)} 0 ${sdArcFlags([cx, cy], P1, P2, far)} ${sdPt(...P2)}` +
    `A${g2(r2)} ${g2(r2)} 0 ${sdArcFlags(C2, P2, P1, inner)} ${sdPt(...P1)}Z`;
};
// Snow lying along a curve: thickest in the middle, tapering to nothing at both ends, a few
// lumps in its top, and its underside tucked just inside whatever it lies on. Up is the left of
// the curve's direction of travel.
const sdLying = (at, depth, rand, k = 12) => {
  const top = [], under = [];
  for (let i = 0; i <= k; i++) {
    const t = i / k, p = at(t), q = at(Math.min(1, t + .01)), o = at(Math.max(0, t - .01));
    let nx = q[1] - o[1], ny = o[0] - q[0]; const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
    const s = Math.sin(Math.PI * t) ** .7, lump = i && i < k ? 1 + (rand() - .5) * .35 : 1;
    top.push([p[0] + nx * depth * s * lump, p[1] + ny * depth * s * lump]);
    under.push([p[0] - nx * .14 * s, p[1] - ny * .14 * s]);
  }
  return `M${sdPt(...top[0])}${sdCurve(top)}${sdCurve(under.reverse())}Z`;
};
// Snow in three depths, plus two heavier ones that only fade in while the pointer stays:
// [count, radius range, seconds per fall, sideways drift, opacity, heavy]. Each flake is an
// <i> drawn at the spot it is held at rest; its fall runs the full height of the button
// through that spot (sliding past it halfway, so it weaves), and a negative delay starts the
// clock there. So the paused fall is exactly the drawn spot, and with motion reduced, when
// the game strips every animation off the button, the snow is still standing in the air.
// They are HTML rather than SVG so the fall is composited, not repainted, flake by flake.
const SNOW_DEPTHS = [[90, [.45, .75], [7, 10], 6, .7, false], [50, [.7, 1.1], [4.6, 6.4], 9, .9, false], [16, [1.2, 1.8], [3.1, 4.2], 12, .95, false],
  [90, [.55, 1], [3.4, 5], 10, .9, true], [20, [1.1, 1.7], [2.6, 3.4], 14, .95, true]];
const snowDayFall = (rand) => SNOW_DEPTHS.map(([n, [r0, r1], [t0, t1], drift, o, heavy]) => {
  let out = "";
  for (let k = 0; k < n; k++) {
    const x = rand() * 100, y = rand() * 104 - 2, t = t0 + rand() * (t1 - t0), w = (rand() - .35) * drift;
    const ph = (y + 6) / 112, sway = (rand() < .5 ? -1 : 1) * (.6 + rand() * r1 * 1.6), d = r0 + rand() * (r1 - r0);
    out += `<i style="left:${g2(x)}%;top:${g2(y)}%;--sz:${g2(d * 2)}px;--o:${o};--t:${g2(t)}s;--d:${g2(-t * ph)}s;` +
      `--xa:${g2(-w * ph)}px;--ya:${g2(-(y + 6))}cqh;--xm:${g2(w * (.5 - ph) + sway)}px;--ym:${g2(50 - y)}cqh;--xb:${g2(w * (1 - ph))}px;--yb:${g2(106 - y)}cqh"></i>`;
  }
  return `<span class="cta-sd-fall${heavy ? " cta-sd-heavy" : ""}">${out}</span>`;
}).join("");
const snowDay = (() => {
  const rand = seededRandom(1225);
  const xs = Array.from({ length: 62 }, (_, i) => i * 10 - 5);
  const edge = `M-5 ${g2(sdField(-5))}${sdCurve(xs.map((x) => [x, sdField(x)]))}`;
  // The hill runs down behind the whole field: stopped at the field's mean line, it left a
  // sliver of sky showing wherever the field dipped below it.
  const hill = `M-5 61V${g2(sdHill(-5))}${sdCurve(xs.map((x) => [x, sdHill(x)]))}V61Z`;
  // Each fir says where it stands, so one that the snowman or the cardinal is moved in front of can
  // step out of the scene (giveWay in anniversarycta.js).
  const firs = [[30, 30], [52, 22], [92, 34], [118, 20], [486, 26], [520, 36], [552, 24], [578, 31]].map(([x, h]) => {
    const { trunk, tiers } = snowFir(x, h, rand);
    return `<g data-lies="${g2(x - h * .3)} ${g2(x + h * .3)}"><path d="${trunk}" class="cta-sd-wood"/>` +
      tiers.map(([green, snow]) => `<path d="${green}" class="cta-sd-pine"/><path d="${snow}" class="cta-sd-snow"/>`).join("") + "</g>";
  }).join("");

  // The snowman stands in the left gutter, inside what a phone shows. Drawn at the origin and
  // moved over as one, all but the snow on the hat and the pompom sat on it: the snow grows from
  // a point given in the scene's own coordinates, so it is placed in them.
  const SX = 174, twig = (pts) => limb(pts, 6);
  const arms = [
    [[-3.6, 42.9, 1], [-6.6, 40.9, .78], [-9.6, 38.9, .5], [-12.1, 37.6, .22]], [[-8.6, 39.6, .42], [-9.9, 40.8, .28], [-11, 41.6, .14]],
    [[-11.1, 38.1, .3], [-11.5, 36.9, .2], [-11.7, 36.1, .1]],
    [[3.9, 42.5, 1], [6.6, 41.3, .76], [9.3, 40, .48], [11.9, 39.15, .2]], [[8.4, 40.4, .4], [9.3, 39.1, .27], [9.8, 37.8, .12]], [[10.7, 39.55, .28], [11.7, 40.3, .12]],
  ].map(twig).join("");
  const ball = ([cx, cy, r]) => `<circle class="cta-sd-ball" cx="${cx}" cy="${cy}" r="${r}"/><path class="cta-sd-round" d="${sdCrescent(cx, cy, r)}"/>`;
  const coal = (dots) => dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("");
  // The scarf: a band round the neck, a knot at the front, and two knitted tails, the front one
  // striped in the hat's cream and fringed at the end.
  const tail = (l0, lc, l1, r0, rc, r1, fringe) => {
    const stripe = [quadAt(l0, lc, l1, .7), quadAt(r0, rc, r1, .7), quadAt(r0, rc, r1, .8), quadAt(l0, lc, l1, .8)];
    return [`M${sdPt(...l0)}Q${sdPt(...lc)} ${sdPt(...l1)}L${sdPt(...r1)}Q${sdPt(...rc)} ${sdPt(...r0)}Z`, `M${stripe.map((p) => sdPt(...p)).join("L")}Z`,
      fringe.map((t) => { const p = lerp2(l1, r1, t); return `M${sdPt(...p)}l${g2(.08 - t * .1)} .62`; }).join("")];
  };
  const [backTail, , backFringe] = tail([1.75, 38.9], [1.55, 40.7], [1.6, 42.6], [2.75, 39.1], [2.45, 40.8], [2.55, 42.75], [.3, .75]);
  const [frontTail, frontStripe, frontFringe] = tail([2, 39], [2.75, 41.2], [2.95, 43.7], [3.05, 38.75], [3.9, 41.1], [4.35, 43.45], [.15, .4, .65, .9]);
  const bandTop = [[-2.9, 36.85], [.1, 38], [3, 36.75]], bandBottom = [[3.95, 38.45], [.1, 40.15], [-3.85, 38.55]];
  const scarf = `<path d="${backTail}" fill="#a12f27"/><path d="${backFringe}" fill="none" stroke="#a12f27" stroke-width=".24" stroke-linecap="round"/>` +
    `<path d="M-3.85 38.55C-3.9 37.6 -3.5 37 -2.9 36.85Q.1 38 3 36.75C3.6 36.9 4 37.5 3.95 38.45Q.1 40.15 -3.85 38.55Z" fill="#c43c30"/>` +
    `<path d="${[-2.55, -1.4, -.25, .9].map((x) => { const t = (x - bandTop[0][0]) / (bandTop[2][0] - bandTop[0][0]), u = (bandBottom[0][0] - x) / (bandBottom[0][0] - bandBottom[2][0]);
      return `M${sdPt(...quadAt(...bandTop, t))}L${sdPt(...quadAt(...bandBottom, u))}`; }).join("")}" fill="none" stroke="#a8322a" stroke-width=".2" opacity=".8"/>` +
    `<path d="${frontTail}" fill="#c43c30"/><path d="${frontStripe}" fill="#efe2c2"/><path d="${frontFringe}" fill="none" stroke="#c43c30" stroke-width=".24" stroke-linecap="round"/>` +
    `<ellipse cx="2.45" cy="38.75" rx=".9" ry=".78" fill="#b3352b"/>`;
  // The knitted hat: a dome, a turned-up cuff ribbed in cream, and a pompom seated on top.
  const dome = [[-3.2, 30.75], [-3.3, 28.5], [-1.7, 27.25], [.05, 27.2], [1.9, 27.15], [3.25, 28.45], [3.15, 30.75]];
  const cuffTop = [[-3.4, 30.15], [-.1, 31], [3.25, 30.05]], cuffBottom = [[-3.55, 31.85], [-.1, 32.75], [3.45, 31.75]];
  const ribs = [-2.75, -1.85, -.95, -.05, .85, 1.75, 2.6].map((x) => {
    const t = (x - cuffTop[0][0]) / (cuffTop[2][0] - cuffTop[0][0]), u = (x - cuffBottom[0][0]) / (cuffBottom[2][0] - cuffBottom[0][0]);
    const a = quadAt(...cuffTop, t), b = quadAt(...cuffBottom, u);
    return `M${sdPt(a[0], a[1] + .16)}L${sdPt(b[0], b[1] - .16)}`;
  }).join("");
  const hat = `<path d="M${sdPt(...dome[0])}C${dome.slice(1, 4).map((p) => sdPt(...p)).join(" ")}C${dome.slice(4).map((p) => sdPt(...p)).join(" ")}Z" fill="#3f7f4b"/>` +
    `<path d="M-3.55 31.85C-3.75 31.2 -3.65 30.55 -3.4 30.15Q-.1 31 3.25 30.05C3.5 30.5 3.6 31.15 3.45 31.75Q-.1 32.75 -3.55 31.85Z" fill="#efe2c2"/>` +
    `<path d="${ribs}" fill="none" stroke="#d6c69f" stroke-width=".24" stroke-linecap="round"/>`;
  // Snow lies over the crown the way it lies on the firs: its top a little proud of the dome,
  // its lower edge hanging in lumps across the green, and the pompom seated on top of it. On
  // hover it grows from the crown, so it creeps down the dome and stands taller.
  const crown = (x0, x1) => (t) => {
    const x = x0 + t * (x1 - x0), [p0, c0, c1, p1] = x < .05 ? dome.slice(0, 4) : dome.slice(3);
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (cubicAt(p0, c0, c1, p1, mid)[0] < x) lo = mid; else hi = mid; }
    const p = cubicAt(p0, c0, c1, p1, (lo + hi) / 2);
    return [p[0] + SX, p[1]];
  };
  const icing = (() => {
    const at = crown(-2.6, 2.65), top = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, p = at(t), q = at(Math.min(1, t + .01)), o = at(Math.max(0, t - .01));
      const len = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, s = Math.sin(Math.PI * t) ** .6 * .34;
      top.push([p[0] + (q[1] - o[1]) / len * s, p[1] - (q[0] - o[0]) / len * s]);
    }
    let d = `M${sdPt(...top[0])}${sdCurve(top)}`, from = top[12];
    for (let i = 1; i <= 4; i++) {
      const to = i === 4 ? top[0] : [top[12][0] + (top[0][0] - top[12][0]) * i / 4 + (rand() - .5) * .3, Math.max(top[12][1], top[0][1]) - .1 + rand() * .25];
      d += `Q${sdPt((from[0] + to[0]) / 2, Math.max(from[1], to[1]) + .38 + rand() * .18)} ${sdPt(...to)}`;
      from = to;
    }
    return `${d}Z`;
  })();
  const hatSnow = `<path class="cta-sd-cap cta-sd-cap--hat" style="transform-origin:${g2(SX + .05)}px 27.2px" d="${icing}"/>`;
  const pompom = `<path d="${blotch(SX + .25, 26.35, 1.25, 1.15, rand)}" fill="#efe2c2"/>`;
  const snowman = `<g transform="translate(${SX} 0)">` +
    `<ellipse cx=".5" cy="57.3" rx="10.2" ry="1.5" class="cta-sd-shade" opacity=".7"/><path class="cta-sd-wood" d="${arms}"/>` +
    [[0, 51.2, 7.3], [.3, 41.95, 5.1]].map(ball).join("") +
    `<g fill="#2b2722">${coal([[.35, 40.7, .42], [.4, 42.65, .42], [.45, 44.55, .4]])}</g>` + ball([-.1, 33.8, 3.8]) +
    `<g fill="#2b2722">${coal([[-1.4, 33.2, .42], [1.15, 33.1, .4], [-1.75, 35.65, .21], [-1, 36.1, .23], [-.15, 36.3, .24], [.7, 36.2, .22], [1.45, 35.85, .2]])}</g>` +
    `<path d="M.15 34C1.45 34.05 2.95 34.45 4.15 34.85C2.9 35.05 1.4 35.2 .15 35.1Z" fill="#e0782c"/><path d="M1.45 34.15L1.6 34.98M2.55 34.4L2.65 34.98" stroke="#b95e1f" stroke-width=".18" stroke-linecap="round"/>` +
    `${scarf}${hat}</g>${hatSnow}${pompom}`;

  // The cardinal on its post in the right gutter: sat down in the snow on the post, snow lying
  // along its back that it shakes off. Drawn at the origin, which is the top of the post's snow.
  const back = [[-1.75, -2.9], [-1, -3.85], [.05, -4.45], [.5, -5.15]];
  const backAt = (t) => cubicAt(...back, .04 + t * .68);
  let shed = "";
  for (let k = 0; k < 7; k++) {
    const [x, y] = backAt(.15 + rand() * .7), a = (-170 + rand() * 120) * Math.PI / 180, r = 3 + rand() * 4;
    shed += `<circle class="cta-sd-shed" style="--sx:${g2(Math.cos(a) * r)}px;--sy:${g2(Math.sin(a) * r)}px" cx="${g2(x)}" cy="${g2(y - .3)}" r="${g2(.35 + rand() * .3)}"/>`;
  }
  const bird = `<g transform="translate(411 44.45)"><g class="cta-sd-bird">` +
    `<path d="M-1.25 -1.35L-1.95 -2.5L-5.7 -.45L-5.4 -.08L-5.75 .3Z" fill="#962520"/>` +
    `<path d="M3.05 -4.2C3.15 -3 3.15 -1.55 2.2 -.55C1.35 .25 -.5 .2 -1.45 -.45C-2.25 -1.05 -2.35 -2.15 ${sdPt(...back[0])}C${back.slice(1).map((p) => sdPt(...p)).join(" ")}C.95 -5.95 2.3 -6.1 2.85 -5.3C3.05 -5 3.05 -4.6 3.05 -4.2Z" fill="#c22f2a"/>` +
    `<path d="M1 -5.75C1.05 -6.5 .9 -7 .35 -7.55C1.4 -7.25 2.2 -6.7 2.55 -5.85Z" fill="#c22f2a"/>` +
    `<path d="M-.15 -3.55C.95 -3.6 1.5 -2.55 1.05 -1.5C.55 -.55 -.95 -.55 -1.85 -1.25L-2.95 -2C-2.05 -2.2 -1.35 -3.05 -.15 -3.55Z" fill="#a3291f"/>` +
    `<path d="M.35 -2.35L-1.2 -2.5M-.05 -1.5L-1.75 -1.7" fill="none" stroke="#7f1d19" stroke-width=".16" stroke-linecap="round"/>` +
    `<path d="M3.1 -5C2.55 -5.05 2.05 -4.75 1.95 -4.2C1.95 -3.5 2.45 -3.05 3.15 -3.1Z" fill="#2b2722"/>` +
    `<path d="M2.95 -4.75L4.65 -4.05L2.95 -3.4Q2.75 -4.05 2.95 -4.75Z" fill="#ef7b3c"/><circle cx="2.5" cy="-4.35" r=".16" fill="#fff" opacity=".9"/>` +
    `<path d="M-.15 -.1L.05 .45M.65 -.05L.9 .45" stroke="#4a3524" stroke-width=".26" stroke-linecap="round"/>` +
    `<path class="cta-sd-back" d="${sdLying(backAt, .52, rand)}"/></g>${shed}</g>`;
  const post = `<path d="M409.55 61L409.68 45.62Q411 45.3 412.38 45.55L412.5 61Z" class="cta-sd-wood"/>` +
    `<path d="M410.35 47.4L410.3 53.2M411.75 49.6L411.82 57.2M410.9 55.6L410.85 60" class="cta-sd-grain"/><ellipse cx="411.2" cy="51.6" rx=".28" ry=".55" class="cta-sd-knot"/>` +
    `<path class="cta-sd-cap" style="transform-origin:411px 45.45px" d="M408.85 45.8C408.8 45.55 409.1 45.45 409.65 45.45L412.4 45.45C412.95 45.45 413.3 45.55 413.3 45.85C413.7 45.3 413.2 44.4 412.3 44.05C411.6 43.75 410.45 43.7 409.75 43.95C408.9 44.25 408.45 44.95 408.85 45.8Z"/>`;
  const scene = `<svg class="cta-sd-scene" viewBox="0 0 600 60" preserveAspectRatio="xMidYMid slice">` +
    `<path d="${hill}" class="cta-sd-hill"/>${firs}<path d="${edge}V61H-5Z" class="cta-sd-snow"/><path d="${edge}" class="cta-sd-edge"/>` +
    `<g data-side="l" data-span="162 186" data-over="162 186" data-edge="-4" data-clear="165.5 182.5 24 58">${snowman}</g><g data-side="r" data-span="405.2 415.8" data-over="405.2 415.8" data-clear="404.5 416.5 35.5 61">${post}${bird}</g></svg>`;
  // The fall keeps the deal it shipped with, from a generator the first scene had already drawn
  // 51 numbers from, so redrawing the scene never moves a flake.
  const fall = seededRandom(1201);
  for (let k = 0; k < 51; k++) fall();
  return `${scene}${snowDayFall(fall)}`;
})();

// Every copy of the summer finish gets its own gradient id: the home button and the Mastery
// swatches are all on the page together, and a url(#id) that resolves to a copy inside a
// hidden screen paints nothing.
let surfSerial = 0;
const tide = () => tideArt.replaceAll("__SURF__", `ctaSurf${++surfSerial}`);

// Two separately drawn vines, never one vine flipped: each is rooted in its own bottom corner
// (the stem's first point, which is also its hover pivot) and the right one is shorter and
// sparser, so the pair reads as grown rather than printed. Leaves are [x, y, rotate, scale].
const IVY_VINES = {
  left: { w: 110, h: 64, root: [4, 59],
    stem: "M4 59C30 47 9 27 31 13S75 17 104 2.5M26 21Q52 23.5 66 38M34 12Q48 2.5 72 3.5",
    leaves: [[10,49.5,-37,.98],[20,37.5,32,.98],[19,24.5,-52,.98],[32,14,27,.98],[45,11.5,-25,.98],[62,14,37,.98],[80,9.5,-35,.98],[97,4.5,42,.98],[46,25,-20,.98],[61,35,22,.98],[60,3.5,-30,.98]] },
  right: { w: 96, h: 70, root: [92, 64],
    stem: "M92 64C68 59 87 40 67 27S38 23 13 10M71 33Q55 37 49 50M57 24Q50 12 33 12",
    leaves: [[86,55,40,1.05],[77,44,-20,.9],[81,31,55,1],[66,24,-15,1.1],[51,20,30,.95],[36,17,-30,.9],[21,12,20,.85],[53,41,-25,1],[47,49,15,.8],[35,11,-45,.9]] },
  // The Mastery button card's pair (styles.css shows them only inside .bc-btn). There the label
  // fills the button nearly edge to edge, so these grow UP the side instead of in from the
  // corner: rooted below the bottom, over the top corner, spilling outward, the gold stitch
  // pinning each one at the middle. One unit is one pixel of the unscaled button.
  "card-left": { w: 36, h: 76, root: [13, 75],
    stem: "M13 75C6 66 16 58 10 49S5 33 12 25S8 11 15 6C20 2 26 2 33 5M10 49Q3 46 1 39M12 25Q20 22 22 15",
    leaves: [[13,69,38,.62],[5,61,-62,.6],[16,55,48,.56],[3,46,-78,.6],[13,41,28,.52],[2,37,-95,.5],[4,31,-52,.6],[15,28,62,.52],[22,15,18,.5],[6,19,-38,.58],[11,8,-18,.56],[23,5,72,.5],[32,6,96,.44]] },
  "card-right": { w: 36, h: 76, root: [22, 75],
    stem: "M22 75C29 68 20 61 26 53S31 39 24 31S28 16 21 9C17 4 11 2 4 4M26 53Q33 50 35 43M24 31Q15 28 13 21",
    leaves: [[22,70,-30,.6],[30,63,58,.6],[20,57,-44,.54],[33,48,82,.58],[25,42,-22,.52],[34,40,96,.48],[30,30,64,.58],[14,22,-48,.5],[22,13,30,.58],[13,5,-60,.52],[4,5,-92,.46]] },
};
const IVY_GREENS = ["#45643d", "#63834c", "#78905a"];
const ivyVine = (side) => {
  const { w, h, root, stem, leaves } = IVY_VINES[side];
  const shade = side.endsWith("left") ? 0 : 1;
  return `<svg class="cta-ivy cta-ivy--${side}" viewBox="0 0 ${w} ${h}" style="aspect-ratio:${w}/${h}"><g class="cta-ivy-stem" style="transform-origin:${root[0]}px ${root[1]}px"><path d="${stem}" fill="none" stroke="#425332" stroke-width="2"/>${leaves.map(([x, y, r, s], i) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g class="cta-ivy-leaf" style="--ivy-delay:${(i * .037).toFixed(3)}s;--ivy-turn:${-7 - (i + shade) % 3 * 4}deg"><path d="M0 10C-3 5 -10 4 -9 -2L-5 -1L-3 -9L1 -6L6 -10L7 -3L12 -1C10 6 4 5 0 10Z" fill="${IVY_GREENS[(i + shade) % 3]}" stroke="#344d31" stroke-width=".65"/><path d="M0 9L1 -5M0 4L-5 0M0 3L7 -1" fill="none" stroke="#b5c38a" stroke-width=".6" opacity=".7"/></g></g>`).join("")}</g></svg>`;
};
const ivy = ivyVine("left") + ivyVine("right") + ivyVine("card-left") + ivyVine("card-right");
// Pride's hover is the flag waving (styles.css, under Pride): the stripes cut into thin
// upright slices that rise and fall in turn, with the swing growing from the hoist (--a, in px)
// out to the fly, and the button's sheen laid back over the top. 64 slices keeps the wave a
// curve rather than a staircase on a desktop-width button.
const FLAG_SLICES = 64;
const prideRipple = Array.from({ length: FLAG_SLICES }, (_, i) =>
  `<i class="cta-flag-slice" style="--i:${i};--n:${FLAG_SLICES};--a:${(.6 + 2.6 * i / (FLAG_SLICES - 1)).toFixed(2)}"></i>`).join("") +
  `<i class="cta-flag-sheen"></i>`;
const FINISH_ART = {
  ink: inkStamp,
  rose: roseLetterpress,
  sky: `${dayClouds}${stormBank}<span class="cta-rain cta-rain--far">${rain(18, 1311)}</span><span class="cta-rain">${rain(24, 1989)}</span>${bolt}`,
  meadow: garden,
  ivy,
  spring,
  summer: tide,
  autumn,
  winter: storm,
  snowday: snowDay,
  pride: prideRipple,
};

// Gold's hover is a marker stroke dragged across the button, and it carries its own copy of
// the words, in cream. The fx layer sits ABOVE the real label for this finish, so wherever the
// stroke has reached it covers the dark lettering and shows the cream copy riding inside it,
// held still by an equal and opposite slide. Each letter therefore turns at the moment the ink
// reaches it. Changing the label's colour on its own clock could not do that: it turned the
// whole label cream while half of it still sat on gold, which is about 1.6:1.
const goldStroke = (words) => `<i class="cta-stroke"><span class="cta-stroke-copy"><span class="cta-copy-label">${words}</span><i class="cta-stroke-line"></i></span></i>`;

// The white edge of a die-cut sticker, 3px round every letter: the letters again in white, once for
// each of 48 steps round the circle, and a closer ring that fills the counters. A CSS text stroke
// throws spikes off the w and the n, and at 24 steps the edge shows nicks.
const ring = (r, n) => Array.from({ length: n }, (_, i) => `${(r * Math.cos(i / n * 2 * Math.PI)).toFixed(2)}px ${(r * Math.sin(i / n * 2 * Math.PI)).toFixed(2)}px #fff`);
const STICKER_EDGE = [...ring(3, 48), ...ring(1.5, 12)].join(",");

// `say` replaces "Start writing" on a button that is the same object saying something else
// (the welcome's "Start me in Relaxed"): it keeps the default pencil and stroke.
export function ctaContentHTML(labelId = "", finish = "", dateKey = "", say = "") {
  // A record's anniversary brings its own lyric (js/anniversarycta.js), forced over the chosen
  // words, and wears the default pencil with it.
  const lyric = anniversaryWords(finish);
  const opt = labelId && !lyric ? CTA_LABELS[labelId] : null;
  const plain = lyric || say || "Start writing";
  // No chosen words means the default, which wears the drawn pencil (the one mark that wiggles).
  const markId = opt ? opt.mark : "pencil";
  // Two of the flags letter the words as a die-cut sticker, white all the way round. The words are
  // edged by STICKER_EDGE; the mark is a drawing, so it lies on a second copy of itself in one thick
  // white line.
  const edge = !!PRIDE_BUTTON_BY_ID[finish]?.edge, drawnMark = CTA_MARKS[markId] || "";
  const mark = markId ? `<span class="cta-mark${opt ? "" : " cta-mark--pencil"}" aria-hidden="true">${edge ? `<span class="cta-mark-edge">${drawnMark}</span>` : ""}${drawnMark}</span>` : "";
  const words = `${mark}${escapeHtml(opt ? opt.text : plain)}`;
  // An album-anniversary finish (js/anniversarycta.js) brings its own art, and two of them need
  // more than the clipped layer: Red's fringe and Lover's butterflies hang past the button's
  // edge, and Tortured Poets types the words out again a letter at a time. The birthday's candles
  // are her age on `dateKey`, the day the button is worn.
  const anniversary = anniversaryArt(finish, dateKey);
  if (anniversary) {
    const text = opt ? opt.text : plain;
    const typed = anniversary.label === "typed"
      ? `${mark}${[...text].map((ch, i) => `<span class="anv-ch" style="--i:${i}">${escapeHtml(ch)}</span>`).join("")}` : words;
    return `<span class="cta-fx" aria-hidden="true">${anniversary.fx}</span><span class="cta-label">${typed}</span>` +
      (anniversary.out ? `<span class="anv-out" aria-hidden="true">${anniversary.out}</span>` : "");
  }
  const key = finish.startsWith("pride-") ? "pride" : finish;
  const drawn = FINISH_ART[key];
  const art = typeof drawn === "function" ? drawn() : drawn ?? goldStroke(words);
  return `<span class="cta-fx" aria-hidden="true">${art}</span><span class="cta-label${edge ? " cta-label--edge" : ""}"${edge ? ` style="text-shadow:${STICKER_EDGE}"` : ""}>${words}</span>`;
}


// Lightning strikes only in the clear sky either side of the lettering, never through it: a
// white bolt behind cream text blinds the label at the one moment the player is looking. The
// label is measured as it sits (its mark included, since every mark is a child of it), and the
// bolt narrows to fit a thin gutter. When neither side has room for
// even a narrow bolt, as with a long label on a phone, the storm simply comes without one.
// Each strike also lands well away from the last.
const BOLT_W = 43, BOLT_MIN_W = 22, BOLT_PAD = 8;
function placeStrike(cta) {
  const box = cta.getBoundingClientRect(), label = cta.querySelector(".cta-label")?.getBoundingClientRect();
  if (!label || !box.width || !cta.offsetWidth) return;
  const k = cta.offsetWidth / box.width; // undo a preview's scale: work in the button's own pixels
  const width = cta.offsetWidth;
  const left = (label.left - box.left) * k - BOLT_PAD;
  const right = (label.right - box.left) * k + BOLT_PAD;
  const bolt = Math.min(BOLT_W, Math.max(left, width - right));
  if (bolt < BOLT_MIN_W) { cta.classList.add("cta-no-bolt"); return; }
  cta.classList.remove("cta-no-bolt");
  const spots = [];
  if (left >= bolt) spots.push([0, left - bolt]);
  if (width - right >= bolt) spots.push([right, width - bolt]);
  const span = spots.reduce((sum, [a, b]) => sum + b - a, 0);
  const before = parseFloat(cta.style.getPropertyValue("--cta-bolt-left"));
  let x = 0;
  for (let tries = 0; tries < 12; tries++) {
    let pick = Math.random() * span;
    for (const [a, b] of spots) { if (pick <= b - a) { x = a + pick; break; } pick -= b - a; }
    if (Number.isNaN(before) || Math.abs(x - before) >= width / 5) break;
  }
  cta.style.setProperty("--cta-bolt-left", `${x.toFixed(1)}px`);
  cta.style.setProperty("--cta-bolt-w", `${bolt.toFixed(1)}px`);
}

// Delegate to the actual clickable control, including a preview's enclosing picker row.
// Crossing a label, icon or empty patch inside it must not deal a second set of colours.
// Nothing persists: a hover changes only this rendered button's decorative CSS properties.
const boundRoots = new WeakSet();
export function initCtaInteractions(root = document) {
  if (boundRoots.has(root)) return;
  boundRoots.add(root);
  const controlFor = (target) => target instanceof Element
    ? target.closest("button.play-cta, .bc-cell") : null;
  const refresh = (control) => {
    const cta = control.matches(".play-cta") ? control : control.querySelector(".play-cta");
    if (!cta) return;
    if (cta.dataset.startbtn === "sky") placeStrike(cta);
    // Fresh ink lands somewhere new each press, to one side or the other of the middle.
    else if (cta.dataset.startbtn === "ink") {
      const side = Math.random() < .5 ? -1 : 1;
      cta.style.setProperty("--ink-x", `${(side * (40 + Math.random() * 120)).toFixed(1)}px`);
      cta.style.setProperty("--ink-turn", `${(Math.random() * 8 - 4).toFixed(2)}deg`);
    }
    else if (cta.dataset.startbtn === "meadow") {
      // One hand of colours per hover: no two flowers share one, and none keeps its last.
      const flowers = [...cta.querySelectorAll(".cta-flower")];
      const before = flowers.map((flower) => flower.style.getPropertyValue("--flower-colour").trim());
      let deal = [];
      for (let tries = 0; tries < 30; tries++) {
        deal = [...FLOWER_COLOURS].sort(() => Math.random() - .5).slice(0, flowers.length);
        if (deal.every((colour, i) => colour !== before[i])) break;
      }
      if (deal.some((colour, i) => colour === before[i])) {
        const at = (colour) => FLOWER_COLOURS.indexOf(colour);
        deal = before.map((colour) => FLOWER_COLOURS[(at(colour) + 1) % FLOWER_COLOURS.length]);
      }
      flowers.forEach((flower, i) => flower.style.setProperty("--flower-colour", deal[i]));
    }
  };
  root.addEventListener("pointerover", (event) => {
    if (event.pointerType === "touch") return;
    const control = controlFor(event.target);
    if (control && control !== controlFor(event.relatedTarget)) refresh(control);
  });
  root.addEventListener("focusin", (event) => {
    const control = controlFor(event.target);
    // Pointer focus follows pointerover; only keyboard focus should make a second deal.
    if (control?.matches(":focus-visible")) refresh(control);
  });
}
