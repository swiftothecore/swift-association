// The hand-strung friendship-bracelet keepsake, rendered as SVG.
// Pure: given the per-round results (and the picked albums), returns markup.
// Classic runs draw 13 beads with white "13" tie cubes. Longer runs keep the
// same readable bead size: live play slides along with the last 13 pages in view, and
// finished strands coil through up to three rows with an earlier-pages marker.
import { TOTAL_ROUNDS, ALBUM_COLORS } from "./config.js";
import { TRINKET_IDS, hangTrinket, trinketDefs, trinketGlyph } from "./trinkets.js";

export function starPath(cx, cy, rOut, rIn) {
  let d = "";
  for (let k = 0; k < 10; k++) {
    const r = k % 2 === 0 ? rOut : rIn;
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    d += (k ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(2) + "," + (cy + r * Math.sin(a)).toFixed(2);
  }
  return d + "Z";
}

// ---- Dangling trinkets (Mastery level-5 reward) ----
// The drawings live in trinkets.js, as one-piece mouldings in the beads' own plastic. "star" is the default keepsake; "nib" is reserved for a page
// won by singing the line, "metronome" for a Ruthless page named on sight, "devil" for a caught
// Impostor and "horseshoe" for a page won at stake; the rest are player-selectable via
// settings.masteryTrinket. TRINKETS[id](cx, cy, r) draws one on its own, centred and without its
// cord (the reward board, the History nib); a strand hangs them with hangTrinket instead.
export const TRINKETS = Object.fromEntries(TRINKET_IDS.map((id) => [id, (cx, cy, r, o) => trinketGlyph(id, cx, cy, r, o)]));

// Two of the worn set were redrawn as different subjects: the daisy became the mirrorball and the
// bow the champagne coupe. A saved strand (a Daily's bracelet) can still name the old id.
const TRINKET_RENAMED = { daisy: "mirrorball", bow: "coupe" };
const trinketOf = (id) => {
  const t = TRINKET_RENAMED[id] || id;
  return t && TRINKETS[t] ? t : "star";
};

// Every bead's trinket hangs a few degrees off plumb, each bead its own way.
const TRINKET_TILT = [-3.5, 2.5, -1.5, 4, -2.5, 1.5, -4, 3, -1, 2, -3, 1, 3.5];

// One dangle: a length of fine thread doubled through the trinket's eyelet and drawn
// tight, its two ends gone up behind the bead to the cord. So what shows is two strands, a
// thread's width apart where they come out from under the bead and closing to the hitch that
// sits on top of the eyelet, and it is drawn BEFORE its bead so the bead covers where they
// go. A ring under the bead with a stick hanging off it, which is what this used to be, is a
// lollipop. (x, ty) is the bead's lower edge on the cord's line; cy is where the trinket centres.
function trinketDangle(id, x, ty, cy, r, i, cls, delay, tint, u) {
  const c = hangTrinket(id, x, cy, r, TRINKET_TILT[i % 13], { u: `${u}t${id}` });
  const [ex, ey] = c.end;
  const top = ty - 5;
  // the same thread the trinket draws through its own eyelet, so the two meet without a step
  const uw = Math.max(1.1, 0.15 * r) * 0.9, bw = Math.max(0.65, 0.085 * r) * 0.92;
  const apart = bw * 1.25;
  const run = (side) => `M${n(x + side * apart)},${n(top)} L${n(ex + side * bw * 0.2)},${n(ey)}`;
  const body = (side) => `<path d="${run(side)}" fill="none" stroke="${side < 0 ? "#d9c9a4" : CORD}" stroke-width="${n(bw)}" stroke-linecap="round"/>`;
  return `<g class="trinket-dangle${cls}"${delay}>` +
    // one shadow under both strands, as one path: two of them would darken twice where they meet
    `<path d="${run(1)} ${run(-1)}" fill="none" stroke="${CORD_DK}" stroke-opacity="0.5" stroke-width="${n(uw)}" stroke-linecap="round"/>` +
    body(1) + body(-1) +
    `<g${tint}>${c.svg}</g>` +
    // the hitch, where the doubled thread is drawn down onto the eyelet
    `<ellipse cx="${n(ex)}" cy="${n(ey)}" rx="${n(bw * 1.45)}" ry="${n(bw * 1.05)}" fill="${CORD}" stroke="#998560" stroke-width="${n(bw * 0.42)}"/>` +
    `<path d="M${n(ex - bw * 0.8)},${n(ey - bw * 0.25)} q${n(bw * 0.8)},${n(-bw * 0.5)} ${n(bw * 1.5)},0" fill="none" stroke="${CORD_LT}" stroke-width="${n(bw * 0.4)}" stroke-linecap="round"/>` + `</g>`;
}

// ---- Random strands ----
// What a "random" strand draws from: the eight player-unlockable trinkets plus the star. The
// star is in the pool deliberately, so it isn't the one trinket random can never hand you.
// The automatic keepsakes (nib, devil, horseshoe, metronome) are NOT here and never will be:
// those are earned marks, and a random strand must never counterfeit one.
export const RANDOM_TRINKET_IDS = ["star", "heart", "moon", "mirrorball", "coupe", "pick", "note", "lightning", "snake"];

// Which trinket a given bead wears on a random strand. Deterministic in (seed, index) and
// nothing else, because the bracelet re-renders on EVERY page turn: anything reaching for
// Math.random() here would reshuffle the whole strand in front of the player between pages.
// The seed moves once a run (see resetRunState in app.js), which is what keeps this a
// surprise rather than a fixed pattern where bead 3 is a moon on every bracelet forever.
export function randomTrinketForBead(seed, i) {
  let h = ((seed >>> 0) ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return RANDOM_TRINKET_IDS[h % RANDOM_TRINKET_IDS.length];
}

// Which recall tiers hang the pen nib: every tier gradeLyricRecall hands back. The nib means
// "this page was sung, not named", so it belongs on any graded recall. The pearl finish is the
// separate, narrower mark for a word-perfect one. gradeLyricRecall's "base" tier never reaches
// here: app.js only records a tier the run was actually paid a verse bonus for.
const NIB_TIERS = new Set(["good", "perfect", "verse"]);

// One source of truth for the finish and dangle meanings. The renderer and the
// results-page text recap both read these helpers, so the visual strand cannot
// quietly acquire a meaning that its accessible explanation does not know.
export function braceletFinish(result, i, opts = {}) {
  if (opts.sealed) return "sealed";
  if (result === true) {
    const tier = (opts.verseTiers || [])[i];
    return tier === "perfect" ? "pearl" : (opts.hinted || [])[i] ? "matte" : "gloss";
  }
  if (result === false) {
    if ((opts.skullMiss || [])[i]) return "skull";
    // Insurance: a page a shield took the miss for. Still a miss; it is strung on the frosted
    // body, not a coloured one, but a miss that was paid for, so it wears the patch.
    if ((opts.shieldSaved || [])[i]) return "shielded";
    return "clear";
  }
  return "empty";
}

// What hangs from a page's bead. The earned ones win: a devil for a caught fake (Impostor), a
// horseshoe for a page won at stake, a metronome for a Ruthless page named inside its lens's snap
// window, the reserved pen-nib for any sung page. The strand stays one bead per page whatever a
// bet paid; the trinket is how a high-stakes page shows what it was worth. Otherwise it is
// opts.trinket, the Mastery-chosen id (default "star"), where "random" gives every bead its own,
// shuffled per run by opts.trinketSeed.
export function braceletTrinketId(i, opts = {}) {
  if (opts.sealed) return null;
  const tier = (opts.verseTiers || [])[i];
  if ((opts.impostorCaught || [])[i]) return "devil";
  if ((opts.riskWon || [])[i]) return "horseshoe";
  if ((opts.snapPage || [])[i]) return "metronome";
  if (NIB_TIERS.has(tier)) return "nib";
  if (opts.trinket === "random") return randomTrinketForBead(opts.trinketSeed || 0, i);
  return trinketOf(opts.trinket);
}

export const BRACELET_ROW_CAP = 13;
// How tall the in-run strip's box is. It has to hold the lowest-hanging trinket with a little
// paper under it: at 88 every trinket on the strip hung one to two units out of the bottom.
const STRIP_H = 92;
export const BRACELET_RESULT_ROWS = 3;
// The saved picture has no page under it to push down, so there a long run is strung whole, on shorter threads that
// let its rows lie closer. 325 pages: past that the coil comes back, or the picture outgrows a phone's canvas. An odd number
// of rows, as on the page, because the coil runs into the left end of the first one.
export const BRACELET_PICTURE_ROWS = 25;

// Pure geometry model for both the SVG and the developer audit. A live long run
// shows the last 12 pages and the one it is on, sliding along by one a page: cut into sections of
// 13 it went back to a single bead on page 14. A completed long run shows at most the most
// recent 39 pages, wrapped like one bracelet laid in a loose serpentine coil.
export function braceletLayout(totalValue, activeRound = 0, filledValue = 0, compact = false, picture = false) {
  const parsedTotal = Number(totalValue);
  const total = Math.max(1, Math.floor(Number.isFinite(parsedTotal) ? parsedTotal : TOTAL_ROUNDS));
  const parsedFilled = Number(filledValue);
  const filled = Math.max(0, Math.min(total,
    Math.floor(Number.isFinite(parsedFilled) ? parsedFilled : 0)));
  const live = Number(activeRound) > 0;
  const active = Math.max(1, Math.min(total, Math.floor(Number(activeRound) || 1)));
  const maxFinished = BRACELET_ROW_CAP * (picture ? BRACELET_PICTURE_ROWS : BRACELET_RESULT_ROWS);

  let visibleStart = 0;
  let visibleCount;
  if (live) {
    visibleStart = total > BRACELET_ROW_CAP
      ? Math.max(0, active - BRACELET_ROW_CAP)
      : 0;
    visibleCount = Math.min(BRACELET_ROW_CAP, total - visibleStart);
  } else {
    const made = Math.max(1, filled);
    visibleStart = Math.max(0, made - maxFinished);
    visibleCount = made - visibleStart;
  }

  const rowCount = live ? 1 : Math.max(1, Math.ceil(visibleCount / BRACELET_ROW_CAP));
  const lengths = [];
  if (live) {
    lengths.push(visibleCount);
  } else {
    const base = Math.floor(visibleCount / rowCount);
    const extra = visibleCount % rowCount;
    for (let r = 0; r < rowCount; r++) lengths.push(base + (r < extra ? 1 : 0));
  }

  const W = 520, CENTRE = 220, PITCH = 29;
  const prefixOffset = visibleStart > 0 ? 22 : 0;
  const rowStep = picture ? 72 : 96;   // the lowest star clears the beads under it by 15. At 88 they nearly touch.
  const rows = [];
  const slots = [];
  let cursor = 0;
  for (let r = 0; r < rowCount; r++) {
    const length = Math.max(1, lengths[r]);
    const span = (length - 1) * PITCH;
    const left = live ? 46 : CENTRE - span / 2;
    // The last row always runs left to right so its numbered tie can finish at
    // the ordinary right-hand side. Rows above it alternate to make one coil.
    const dir = live ? 1 : ((rowCount - 1 - r) % 2 === 0 ? 1 : -1);
    const right = left + span;
    const y = prefixOffset + (compact ? 38 : 44) + r * rowStep;
    const row = {
      index: r, length, dir, left, right, y,
      startX: dir > 0 ? left : right,
      endX: dir > 0 ? right : left,
    };
    rows.push(row);
    for (let c = 0; c < length; c++) {
      slots.push({
        index: visibleStart + cursor + c,
        row: r,
        col: c,
        dir,
        x: dir > 0 ? left + c * PITCH : right - c * PITCH,
        y,
      });
    }
    cursor += length;
  }

  const height = live
    ? prefixOffset + (compact ? STRIP_H : 132)
    : prefixOffset + (rowCount - 1) * rowStep + (picture ? 108 : 132);
  return {
    width: W, height, total, filled, live, compact,
    visibleStart, visibleCount, omitted: visibleStart,
    rows, slots, pitch: PITCH,
  };
}

// The bone bead. Not a dangling trinket but a BEAD: it replaces the clear miss on the one
// page a sudden-death run actually died on (Insurance's uninsured miss), so the strand says
// where it ended without a caption. It is still a page that was lost, so it carries no album
// colour and the shape does the talking: a skull carved in the bone the spacer discs are cut
// from, lit by the same lamp as everything else on the cord (`u` is the strand's def prefix,
// for the bone's shading). Nothing on it is mirrored: the sockets are two drawings and the jaw
// sits a hair off centre. Drawn in a unit box and scaled by `r`; `sw` is the pen's width.
// Where it goes in a bead's slot. The skull's own box is not centred on the point it is given
// (the dome rises 1.1 of r above it and the jaw drops 1.0 below), so it is set down by the
// difference and sized to a barrel's width: as wide as its neighbours, and level with them.
const SKULL_R = 12.7, SKULL_DY = 0.62;
export function skullBead(u, cx, cy, r, sw) {
  const w = Number(sw) || 1;
  const k = (v) => n(v / r);                       // a width in strand units, inside the scale(r)
  const head = "M-0.53,0.66 A0.96,0.96 0 1 1 0.51,0.68 L0.5,0.86 Q0.49,1 0.36,1 L-0.38,0.99 Q-0.52,0.99 -0.53,0.85 Z";
  return `<g transform="translate(${n(cx)} ${n(cy)}) scale(${n(r)})" stroke-linejoin="round" stroke-linecap="round">` +
    `<path d="${head}" fill="#f3ece0"/>` +
    `<path d="${head}" fill="url(#${u}disc)" opacity="0.8"/>` +
    // The sockets, the nose and the teeth, and nothing else. A curve under each socket turns
    // them into closed, smiling eyes, and a shadow down each cheek joins the gum line into a
    // grin, so the face keeps to the four marks a skull cannot be mistaken without.
    `<ellipse cx="-0.4" cy="-0.15" rx="0.27" ry="0.31" fill="${BONE_DARK}" transform="rotate(-8 -0.4 -0.15)"/>` +
    `<ellipse cx="0.39" cy="-0.17" rx="0.255" ry="0.3" fill="${BONE_DARK}" transform="rotate(10 0.39 -0.17)"/>` +
    `<path d="M-0.01,0.1 C-0.1,0.2 -0.14,0.28 -0.13,0.33 C-0.08,0.36 -0.04,0.33 0,0.29 C0.04,0.34 0.09,0.36 0.13,0.32 C0.13,0.26 0.08,0.19 -0.01,0.1 Z" fill="${BONE_DARK}"/>` +
    // the gum line, then the teeth over it, kept clear of the nose so the jaw doesn't read as
    // one block
    `<path d="M-0.43,0.55 C-0.15,0.53 0.15,0.54 0.41,0.56" fill="none" stroke="#b5b2aa" stroke-width="${k(0.6)}"/>` +
    `<path d="M-0.25,0.56 L-0.26,0.93 M0,0.54 L-0.01,0.95 M0.24,0.56 L0.24,0.93" fill="none" stroke="#76746e" stroke-width="${k(Math.max(0.6, w * 0.8))}"/>` +
    // the lamp on the dome
    `<path d="M-0.62,-0.6 C-0.46,-0.82 -0.2,-0.94 0.06,-0.95" fill="none" stroke="#fff" stroke-width="${k(1.5)}" opacity="0.9"/>` +
    `<path d="${head}" fill="none" stroke="${BONE_LINE}" stroke-width="${k(w * 1.15)}"/></g>`;
}

// A standalone trinket the size of a letter, for a row of type (no bead or thread). `tint` sets
// the --bead fill; omit to inherit the current era tint.
export function trinketPreviewSVG(id, tint) {
  const style = tint ? ` style="--bead:${tint}"` : "";
  return `<svg viewBox="0 0 24 24" class="trinket-preview" aria-hidden="true"><g${style}>${TRINKETS[trinketOf(id)](12, 12.5, 9.4, { small: true })}</g></svg>`;
}

// One bead off the strand, on its own: the same ponyBead (or skull) the strand strings for page
// `i`, at the same tilt, so a row that describes a page leads with that page's actual bead and
// not a stand-in. `tint` is whatever the strand would have been handed for it: one colour, a
// band list or a wedge cake. Left out, the bead inherits the era's --bead like an unpicked slot.
export function beadPreviewSVG(finish, tint, i = 0) {
  const u = "bp" + (++BR_UID);
  const paint = beadPaint(tint);
  const fill = paint ? `url(#${u}paint)` : (typeof tint === "string" && tint) || "var(--bead)";
  const body = finish === "skull"
    ? `<g class="b-skull-bead">${skullBead(u, 0, SKULL_DY, SKULL_R, 1)}</g>`
    : ponyBead(0, 0, fill, 1, jitter(i, 1, 9), finish, u, i);
  return `<svg viewBox="-16 -17 32 34" class="bead-preview" aria-hidden="true" focusable="false">` +
    `<defs>${beadDefs(u, { finish, i })}${paint ? beadPaintDef(`${u}paint`, paint) : ""}</defs>${body}</svg>`;
}

// ---- The strand's materials ----
// PEN is deliberately not var(--ink). A white bead is a white OBJECT, not ink on paper: in
// dark mode var(--ink) becomes a warm paper-white, and every near-white piece here, the
// alphabet cubes and their lettering, the pearls, the frosted misses, the spacer discs,
// would lose both its outline and its letters against its own body. Coloured beads keep
// var(--ink), where the theme-aware pen line still reads.
const PEN = "#2b2722";
const CORD = "#c8b28c", DISC = "#efe6d2", CUBE = "#fffdf6";
// the knot is the cord seen bunched, so it is shaded as a body rather than a flat disc
const CORD_DK = "#7a6743", CORD_LT = "#fffcf0";
// The margin red, for the one mark on the strand that is a REPAIR rather than a result: the
// patch over a miss an Insurance shield took. Fixed rather than var(--ink) for the same reason
// PEN is: it has to hold its meaning on the night page as well as the cream one.
const MEND = "#9c3b2e";
// The pen where it draws glass and bone: the same line, lighter, and SOLID. Anything translucent
// that overlaps something else translucent, or straddles two surfaces, shows the overlap as a
// third tone, so nothing on the strand that could overlap is drawn see-through.
const GLASS_LINE = "#7c7870", BONE_LINE = "#63605a", BONE_DARK = "#4e4b45";

// What the strand throws on the paper, in two parts: a tight dark line right under each thing,
// which is what seats it on the page, and the wide soft fall of the lamp behind that. One soft
// shadow alone leaves everything floating a finger above the paper.
export const STRAND_SHADOW = `<feDropShadow dx="0.5" dy="1.1" stdDeviation="0.6" flood-color="${PEN}" flood-opacity="0.25"/>` +
  `<feDropShadow dx="1.5" dy="3.7" stdDeviation="2.5" flood-color="${PEN}" flood-opacity="0.2"/>`;

const n = (v) => (+v).toFixed(2);

// Stable per-bead wobble. Seeded from the bead's index and nothing else, because the strand
// is rebuilt on EVERY page turn: anything random here would reshuffle every bead's tilt in
// front of the player between pages.
export function jitter(i, salt, amp) {
  let h = (Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return ((h & 0xffff) / 0xffff - 0.5) * amp;
}

// Ids have to be unique across the DOCUMENT, not just within one <svg>: the results screen
// can hold a strand while another is still mounted, and the keepsake card nests a third.
let BR_UID = 0;

/* ---- The moulding ----
   A pony bead is a 9x6mm barrel, seen here side on with the cord running through it left to
   right, in a 24 x 28 box centred on the cord. It is not a rounded rectangle: the crown is one
   continuous curve from shoulder to shoulder, and the ends, where the hole is, stay nearer flat.
   The outline is solved radially so its points fall evenly round it, and there are four pulls
   off the same mould, each a hair different, so thirteen in a row are not one stamp repeated.

   Everything is drawn in that 24 x 28 box and placed by a transform, so the outlines and the
   marks that follow them are computed once, when the module loads, and every bead on every
   strand refers to them with <use>. */
const HALF_W = 12, HALF_H = 14, END_P = 5.2, CROWN_Q = 3.0;
// The pearl is not off the pony mould. It is a freshwater pearl: a little taller than it is
// wide, and not quite an ellipse. It is exactly as wide as a barrel, so it sits between its two
// discs the way a barrel does and does not push over either of them.
const PEARL_W = 12, PEARL_H = 12.9, PEARL_N = 2.16;
const SIL_COUNT = 4;

function radial(theta, inset, k, round = false) {
  const a = (round ? PEARL_W : HALF_W) - inset, b = (round ? PEARL_H : HALF_H) - inset;
  const p = round ? PEARL_N : END_P, q = round ? PEARL_N : CROWN_Q;
  const c = Math.abs(Math.cos(theta)), s = Math.abs(Math.sin(theta));
  let lo = 0, hi = 40;
  for (let it = 0; it < 40; it++) {
    const r = (lo + hi) / 2;
    if ((r * c / a) ** p + (r * s / b) ** q > 1) hi = r; else lo = r;
  }
  // the hand: two slow lobes, a different phase per pull, about a tenth of a unit at most
  const w = 1 + 0.0055 * Math.sin(2 * theta + k * 1.7) + 0.004 * Math.sin(3 * theta + k * 2.9 + 0.6);
  const r = lo * w;
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

// A smooth closed line through the points (Catmull-Rom, written out as cubics).
function closedPath(pts) {
  const N = pts.length;
  let d = `M${n(pts[0][0])},${n(pts[0][1])}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)},${n(p1[1] + (p2[1] - p0[1]) / 6)} ` +
      `${n(p2[0] - (p3[0] - p1[0]) / 6)},${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])},${n(p2[1])}`;
  }
  return d + "Z";
}
// The same curve left open.
function openCurve(pts) {
  let d = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)},${n(p1[1] + (p2[1] - p0[1]) / 6)} ` +
      `${n(p2[0] - (p3[0] - p1[0]) / 6)},${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])},${n(p2[1])}`;
  }
  return d;
}

function silhouette(k, round = false) {
  const pts = [];
  const N = round ? 20 : 28;
  for (let i = 0; i < N; i++) pts.push(radial((i / N) * 2 * Math.PI, 0, k * (round ? 1.6 : 1), round));
  return closedPath(pts);
}

// A mark that follows the moulding: a band `inset` in from the edge between two angles (degrees,
// 0 is the right-hand end, 90 the underside, 270 the crown), `thick` at its fattest and drawn
// out to nothing at both ends. `lean` moves the fat part toward the start (below 1) or the end.
function band(d0, d1, inset, thick, lean = 1, M = 11, round = false) {
  const out = [], inn = [];
  for (let i = 0; i <= M; i++) {
    const s = i / M, th = ((d0 + (d1 - d0) * s) * Math.PI) / 180;
    const w = (thick / 2) * Math.sin(Math.PI * s ** lean) ** 0.62;
    out.push(radial(th, inset - w, 0, round));
    inn.push(radial(th, inset + w, 0, round));
  }
  return closedPath(out.concat(inn.reverse().slice(1, -1)));
}

// The pen line round a bead is not one weight all the way round. It is a filled shape, the
// moulding a little outside itself with a slightly smaller one cut out of it up and to the
// left, so the line is fine where the lamp is and heavy on the side in shadow: about 0.65 at
// the top left and 1.45 at the bottom right. One weight all round is what a sticker's die
// line is.
const LINE_OUT = 0.55, LINE_IN = 0.5, LINE_DX = -0.26, LINE_DY = -0.3;
function penLine(k, round = false) {
  const N = round ? 16 : 22, outer = [], inner = [];
  for (let i = 0; i < N; i++) {
    const th = (i / N) * 2 * Math.PI, kk = k * (round ? 1.6 : 1);
    outer.push(radial(th, -LINE_OUT, kk, round));
    const [x, y] = radial(th, LINE_IN, kk, round);
    inner.push([x + LINE_DX, y + LINE_DY]);
  }
  return closedPath(outer) + closedPath(inner);
}
// The same line round a rounded box (a spacer disc, an alphabet cube).
function boxLine(x, y, w, h, r) {
  const rr = (X, Y, W, H, R) => `M${n(X + R)},${n(Y)}H${n(X + W - R)}A${n(R)},${n(R)} 0 0 1 ${n(X + W)},${n(Y + R)}` +
    `V${n(Y + H - R)}A${n(R)},${n(R)} 0 0 1 ${n(X + W - R)},${n(Y + H)}H${n(X + R)}A${n(R)},${n(R)} 0 0 1 ${n(X)},${n(Y + H - R)}` +
    `V${n(Y + R)}A${n(R)},${n(R)} 0 0 1 ${n(X + R)},${n(Y)}Z`;
  const o = 0.5, i = 0.42;
  return rr(x - o, y - o, w + 2 * o, h + 2 * o, r + o) +
    rr(x + i - 0.2, y + i - 0.24, w - 2 * i, h - 2 * i, Math.max(0.2, r - i));
}

const BEAD_SILS = Array.from({ length: SIL_COUNT }, (_, k) => silhouette(k));
const PEARL_SILS = Array.from({ length: SIL_COUNT }, (_, k) => silhouette(k, true));
const BEAD_LINES = Array.from({ length: SIL_COUNT }, (_, k) => penLine(k));
const PEARL_LINES = Array.from({ length: SIL_COUNT }, (_, k) => penLine(k, true));
// A spacer is a wafer: 3 wide in a 4-wide gap once its line is on, which is exactly the room two
// barrels at one pitch leave between them. DISC_HALF is that half-width, line included.
const DISC_HALF = 2;
const DISC_LINE = boxLine(-1.5, -8, 3, 16, 1.4);
const CUBE_LINE = boxLine(-12.5, -12.5, 25, 25, 4.6);
// The window: the lamp's reflection lying along the crown, broken once the way a pane is. Three
// cuts of it, a little longer or fatter or further round, dealt by the bead's place on the
// strand, because the same mark on thirteen beads in a row is a rubber stamp.
const BEAD_WINDOWS = [
  band(219, 289, 3.5, 2.35, 0.92) + band(296, 310, 3.55, 1.7, 1.0, 6),
  band(224, 284, 3.45, 2.6, 0.86) + band(291.5, 304, 3.5, 1.85, 1.0, 6),
  band(215, 291, 3.6, 2.1, 1.0) + band(298.5, 313, 3.6, 1.55, 1.0, 6),
];
// The room, reflected: everything above the horizon of a shiny barrel is a hair lighter. Its
// top edge runs just inside the moulding and its lower edge is the horizon, sagging the way a
// straight line does when a barrel bends it.
const BEAD_ROOM = (() => {
  const top = [];
  for (let i = 0; i <= 14; i++) top.push(radial(((193 + (347 - 193) * i / 14) * Math.PI) / 180, 2.45, 0));
  const [x0, y0] = top[0], [x1, y1] = top[14];
  return `M${n(x0)},${n(y0)}` + openCurve(top) +
    `C${n(x1 - 4.6)},${n(y1 + 2.9)} ${n(x0 + 6.4)},${n(y0 + 3.4)} ${n(x0)},${n(y0)}Z`;
})();
// what the paper sends back up into the underside
const BEAD_BOUNCE = band(44, 124, 2.3, 1.15, 1.1);
// the clear bead: light pooling at the far wall
// (it starts below the bore's floor, so the two never cross)
const BEAD_CAUSTIC = band(39, 106, 2.9, 1.5, 1.1);
// the light a pearl lets back in along its far rim
const PEARL_RIM = band(8, 96, 1.9, 1.7, 1.0, 11, true);

const gstop = (o, c, a) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
// A ramp through [offset, alpha] points with the corners taken off: three eased steps between
// each pair, because a straight ramp that stops dead draws a visible line where it stops.
function ramp(c, pts) {
  let o = "";
  pts.forEach(([x, a], i) => {
    if (i) {
      const [px, pa] = pts[i - 1];
      for (const t of [0.25, 0.5, 0.75]) {
        const e = (1 - Math.cos(Math.PI * t)) / 2;
        o += gstop(n(px + (x - px) * t), c, n(pa + (a - pa) * e));
      }
    }
    o += gstop(x, c, a);
  });
  return o;
}

/* ---- The lamp ----
   Every bead is the same moulding under the same lamp, top left, and what changes with how the
   page was answered is the material, which is to say how the surface answers that lamp.

   The body is never lightened with white or darkened with grey. It is shaded WITH ITSELF: the
   lit side is the bead's own paint screened over itself and the shadow side the same paint
   multiplied by itself, each through a mask. That is what keeps a red bead red in its shadow
   and a gold one gold in its light, where a white veil goes chalky and a grey one goes muddy.
   It is also paint-agnostic, which is the property the old white and graphite overlays were
   there for: the same two layers work on an album hex, on var(--bead), which no arithmetic
   could interpolate, on a banded gradient and on the twelve-wedge cake. Where a browser has no
   blend modes the two layers draw as the paint laid over itself, which is invisible, and the
   neutral form gradients underneath still carry the shape. */
// What each finish draws from, so a bead on its own (beadPreviewSVG) can carry only its own defs.
// A strand carries the lot once; a results recap lists thirteen single beads, and thirteen
// copies of everything is a quarter of a megabyte of markup nobody is looking at.
const BEAD_DEF_NEEDS = {
  gloss: ["barrel", "window", "room", "bounce", "lit", "shade", "form"],
  matte: ["barrel", "lit", "shade", "form", "matte"],
  pearl: ["pearl"],
  clear: ["barrel", "window", "caustic", "form"],
  shielded: ["barrel", "window", "caustic", "form"],
  sealed: ["barrel", "form"],
  skull: ["bone"],
};

// `one` is { finish, i } for a single bead. A strand passes `used`, the set of finishes it
// actually strung, and gets those plus the bone and the cube its discs and tie are made of.
export function beadDefs(u, one, used) {
  const W = "#fff";
  const want = one ? (BEAD_DEF_NEEDS[one.finish] || BEAD_DEF_NEEDS.gloss)
    : used ? ["bone", "cube"].concat(...[...used].map((f) => BEAD_DEF_NEEDS[f] || [])) : null;
  const has = (key) => !want || want.includes(key);
  const pull = one ? Math.abs(one.i | 0) % SIL_COUNT : -1;
  const cut = one ? Math.abs(one.i | 0) % BEAD_WINDOWS.length : -1;
  const sils = (list, tag) => list.map((p, k) => (pull < 0 || k === pull) ? `<path id="${u}${tag}${k}" d="${p}"/>` : "").join("");
  let d = "";

  if (has("barrel")) d += sils(BEAD_SILS, "s") + sils(BEAD_LINES, "ln");
  if (has("window")) d += BEAD_WINDOWS.map((p, k) => (!one || k === cut) ? `<path id="${u}win${k}" d="${p}"/>` : "").join("");
  if (has("room")) d += `<path id="${u}room" d="${BEAD_ROOM}"/>`;
  if (has("bounce")) d += `<path id="${u}bnc" d="${BEAD_BOUNCE}"/>`;
  if (has("caustic")) d += `<path id="${u}cau" d="${BEAD_CAUSTIC}"/>`;

  // the two masks a barrel is shaded through: where the lamp lands, and where it does not
  // (the underside, and both ends, where the wall turns in toward the hole)
  if (has("lit")) d += `<linearGradient id="${u}gLit" x1="0.40" y1="0" x2="0.56" y2="1">` +
      ramp(W, [[0, 0.1], [0.22, 0.8], [0.54, 0]]) + `</linearGradient>` +
    `<mask id="${u}mLit" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#${u}gLit)"/></mask>`;
  if (has("shade")) d += `<linearGradient id="${u}gSh" x1="0.42" y1="0" x2="0.60" y2="1">` +
      ramp(W, [[0, 0.34], [0.09, 0], [0.46, 0], [0.84, 0.95], [1, 0.5]]) + `</linearGradient>` +
    `<linearGradient id="${u}gEnd" x1="0" y1="0.5" x2="1" y2="0.5">` +
      ramp(W, [[0, 0.7], [0.27, 0], [0.71, 0], [1, 0.82]]) + `</linearGradient>` +
    `<mask id="${u}mSh" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#${u}gSh)"/>` +
      `<rect width="1" height="1" fill="url(#${u}gEnd)"/></mask>`;

  // neutral form, for the materials and the browsers the self-shading does not reach
  if (has("form")) d += `<linearGradient id="${u}form" x1="0.42" y1="0" x2="0.60" y2="1">` +
      ramp(PEN, [[0, 0.1], [0.09, 0]]) + ramp(W, [[0.1, 0], [0.26, 0.1], [0.44, 0]]) +
      ramp(PEN, [[0.5, 0], [0.84, 0.17], [1, 0.05]]) + `</linearGradient>` +
    `<linearGradient id="${u}ends" x1="0" y1="0.5" x2="1" y2="0.5">` +
      ramp(PEN, [[0, 0.2], [0.25, 0], [0.74, 0], [1, 0.24]]) + `</linearGradient>`;

  // matte: the haze a sanded surface carries where it turns away from you
  if (has("matte")) d += `<radialGradient id="${u}haze" cx="0.5" cy="0.5" r="0.74">` + ramp(W, [[0.42, 0], [1, 0.2]]) + `</radialGradient>`;

  // Pearl. Lustre is not a window but a point: the glow round it, the ring of shadow a sphere
  // carries opposite the lamp (a mask, for the pearl's own paint), and between them the rose,
  // the green and the little gold a nacre throws. The colours are screened on, so they add
  // light of their own hue to whatever album the pearl is and never grey it.
  if (has("pearl")) d += sils(PEARL_SILS, "p") + sils(PEARL_LINES, "pl") + `<path id="${u}prim" d="${PEARL_RIM}"/>` +
    `<radialGradient id="${u}orient" cx="0.34" cy="0.28" r="0.44" fx="0.32" fy="0.26">` +
      ramp(W, [[0, 0.66], [0.3, 0.36], [1, 0]]) + `</radialGradient>` +
    `<radialGradient id="${u}gRing" cx="0.36" cy="0.30" r="0.80">` +
      ramp(W, [[0.42, 0], [0.80, 0.86], [1, 0.6]]) + `</radialGradient>` +
    `<mask id="${u}mRing" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#${u}gRing)"/></mask>` +
    `<radialGradient id="${u}nacre" cx="0.36" cy="0.30" r="0.80">` +
      ramp("#ff8fcb", [[0.30, 0], [0.46, 0.30], [0.60, 0]]) + ramp("#7ff0d8", [[0.61, 0], [0.73, 0.22], [0.84, 0]]) +
      ramp("#ffd98a", [[0.85, 0], [0.96, 0.26], [1, 0.16]]) + `</radialGradient>`;

  // the bone the discs and the skull are cut from, and the white cube
  if (has("bone")) d += `<linearGradient id="${u}disc" x1="0.2" y1="0" x2="0.8" y2="1">` +
      gstop(0, W, 0.85) + gstop(0.22, W, 0.25) + gstop(0.5, "#8a7550", 0) + gstop(0.86, "#8a7550", 0.30) + gstop(1, "#8a7550", 0.16) +
    `</linearGradient>`;
  if (has("cube")) d += `<linearGradient id="${u}cube" x1="0.3" y1="0" x2="0.7" y2="1">` +
      gstop(0, W, 0.9) + gstop(0.5, "#9a8a68", 0) + gstop(0.88, "#9a8a68", 0.20) + gstop(1, "#9a8a68", 0.30) +
    `</linearGradient>` +
    `<linearGradient id="${u}cubeface" x1="0.2" y1="0" x2="0.8" y2="1">` +
      gstop(0, W, 0.95) + gstop(0.6, W, 0.55) + gstop(1, DISC, 0.5) +
    `</linearGradient>`;
  return d;
}

/* ---- beads painted in more than one colour ----
   A page can be strung in MORE THAN ONE colour, and in one of two ways.

   BANDS are the ordinary case. `beadTints[i]` normally carries one literal colour; a guest
   catalogue coloured by VOICE hands over a pair for the songs that genuinely belong to two
   singers at once (guestBeadTint in app.js), and a lineup page hands over every colour its
   artists answer in (lineupBeadTint), which is two per guest and so four on a song that sits
   on two shelves. The bead's body is filled with a gradient banded across them.

   Each colour holds a SOLID core and the seams between them are soft, at every count. A hard
   split reads as that many part-beads jammed on the same cord; bands with blended edges read
   as one bead that is all of them, which is the thing being said. The core is what stops three
   or four colours turning to mud the way an evenly interpolated gradient would: the arithmetic
   below gives each band its own share of the diagonal and spends only a third of that share on
   the two seams, so a two-colour bead comes out exactly as it always did.

   WEDGES are the exception, and there is exactly one caller: the lineup's home artist, who is
   not a voice on the shelf but the whole catalogue the shelf hangs off, and is strung in all
   twelve of her studio records at once. Twelve BANDS would be a smear, because blending is the
   wrong verb for twelve things in a row. A cake is cut, not poured. So the twelve are cut as
   wedges off one centre, and the bead becomes a pinwheel that nothing else on any strand
   resembles, which is the point: home is a different kind of object, not another artist with
   another colour. The convergence in the middle is busier than a band seam and that is the
   price; a hub over it was tried twice, pale and dark, and reads as a hole punched through the
   bead or as an eye staring back (scripts/lineup/artist-palette.html keeps both).

   Wedges are also the only paint that survives the DANGLE. Both paints are declared in
   objectBoundingBox units, so each shape maps the whole paint across its OWN box and the charm
   under a bead is painted the same way at its own size. A striped star lands mostly on the dark
   bands and goes black; a wedged one gets a whole cake at star size and still reads.

   TWELVE IS THE CEILING, which is the most anything asks for. It is a stop against a runaway
   list rather than a recommendation: four is about as many BANDS as a 24px bead can really say,
   and past that they stop being colours and start being a texture, which is a choice the
   palette makes and not one this function should make for it. A longer list is cut rather than
   squeezed, because a colour you cannot see is worse than a name plainly missing.

   Both have to be defs rather than anything CSS: the keepsake PNG rasterises this markup
   outside the page's stylesheet, exactly as the literal colours do. The charm takes its paint
   by being handed `--bead` as the url() reference instead of a colour, and that inline custom
   property is also why this survives the keepsake export. */
const BEAD_PAINT_MAX = 12;
const f4 = (v) => (+v).toFixed(4);

// What a tint asks to be painted as, or null for the flat-colour case. A bare array is bands;
// `{ cut: "wedge", colors: [...] }` is the cake. Anything else, including a one-colour list,
// falls back to the flat path rather than drawing a def with nothing to blend.
function beadPaint(t) {
  const raw = Array.isArray(t) ? { cut: "band", colors: t }
    : (t && typeof t === "object" && Array.isArray(t.colors)) ? t
    : null;
  if (!raw) return null;
  const cols = raw.colors.filter(Boolean);
  if (cols.length < 2) return null;
  return { cut: raw.cut === "wedge" ? "wedge" : "band", cols: cols.slice(0, BEAD_PAINT_MAX) };
}
function beadPaintDef(id, paint) {
  return paint.cut === "wedge" ? wedgePattern(id, paint.cols) : bandGradient(id, paint.cols);
}

function bandGradient(id, cols) {
  const bands = cols.length;
  // A third of each band's width, split between its two seams. At two colours this lands the
  // stops on 0 / 0.33 / 0.67 / 1, which is the two-voice bead exactly as it has always drawn.
  const seam = 0.34 / bands;
  const stops = cols.map((c, i) => {
    const from = i === 0 ? 0 : i / bands + seam;
    const to = i === bands - 1 ? 1 : (i + 1) / bands - seam;
    return `<stop offset="${n(from)}" stop-color="${c}"/><stop offset="${n(to)}" stop-color="${c}"/>`;
  }).join("");
  return `<linearGradient id="${id}" x1="0" y1="0.14" x2="1" y2="0.86">${stops}</linearGradient>`;
}

// The cake from above. The radius overshoots the box so the corners of a rounded rect are
// covered, and the first colour also backs the whole tile, so nothing can show through a
// rounding gap at the rim.
function wedgePattern(id, cols) {
  const k = cols.length, R = 1.25;
  const at = (t) => {
    const a = t * 2 * Math.PI - Math.PI / 2;
    return [f4(0.5 + R * Math.cos(a)), f4(0.5 + R * Math.sin(a))];
  };
  const slices = cols.map((c, i) => {
    const [x0, y0] = at(i / k), [x1, y1] = at((i + 1) / k);
    return `<path d="M0.5,0.5 L${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1} Z" fill="${c}"/>`;
  }).join("");
  return `<pattern id="${id}" patternUnits="objectBoundingBox" ` +
    `patternContentUnits="objectBoundingBox" width="1" height="1">` +
    `<rect width="1" height="1" fill="${cols[0]}"/>${slices}</pattern>`;
}

// ---- One pony bead ----
// `finish` is the strand's second channel, on top of album colour, and each one is a MATERIAL:
//   gloss     a page you named. Hard shiny plastic: one crisp window on the crown, a deep core
//             shadow, and only a trace of the room above the horizon and of the paper's bounce
//             underneath.
//   matte     a page where a hint was taken. The same bead sanded: the same lamp spread into
//             one wide dim lobe with no edge anywhere in it, and a haze where it turns away.
//             Three albums are already grey or near grey, so this cannot rest on hue; it rests
//             on the bead having no highlight at all beside neighbours that all have one.
//   pearl     a line written from memory, word-perfect. A freshwater pearl, round where every
//             other bead is a barrel, so it can be told from across the page and without colour.
//   clear     a page you missed. Nothing in it: the cord shows through, running in its bore.
//   shielded  a miss an Insurance shield took for you. The clear bead, patched.
//   sealed    the hidden Daily. A letter folded round the bead and closed with wax.
export function ponyBead(x, y, fill, sc, rot, finish, u, idx) {
  const i = Math.abs(idx | 0);
  const sil = `${u}s${i % SIL_COUNT}`, win = `${u}win${i % BEAD_WINDOWS.length}`;
  const use = (id, attrs) => `<use href="#${id}" ${attrs}/>`;
  // each bead's marks sit a hair differently on it
  const nudge = `transform="translate(${n(jitter(i, 21, 0.7))} ${n(jitter(i, 22, 0.5))}) rotate(${n(jitter(i, 23, 5))})"`;
  const form = use(sil, `fill="url(#${u}form)"`) + use(sil, `fill="url(#${u}ends)"`);
  const line = (ink) => use(`${u}ln${i % SIL_COUNT}`, `fill="${ink}" fill-rule="evenodd"`);

  let body;
  if (finish === "sealed") {
    // A hidden Daily result is not merely covered with CSS. The real finishes never enter the
    // DOM until reveal, so the strand cannot leak through an export, accessibility text, dev
    // inspection, or a failed overlay. What is drawn instead is a letter not opened yet: the
    // page folded round the bead like an envelope and closed with a dab of sealing wax. The two
    // class names are what styles.css keeps it cream by at night.
    body = `<g class="b-letter">` + use(sil, `fill="var(--paper-edge)"`) + form +
      // the two side folds, and the flap that comes down over them
      `<path d="M-10.6,9.6 C-7,6.4 -4.4,4.2 -2.2,2.6 M10.7,9.4 C7.2,6.2 4.6,4.2 2.3,2.7" fill="none" stroke="var(--ink-soft)" stroke-width="0.6" opacity="0.4" stroke-linecap="round"/>` +
      `<path d="M-11.1,-8.6 C-6.6,-4.6 -3,-0.9 0.1,2.3 C3.3,-1 6.9,-4.8 11.2,-8.9" class="b-flap" fill="#fff" fill-opacity="0.2" stroke="var(--ink-soft)" stroke-width="0.8" opacity="0.72"/>` +
      // the wax, pressed a little out of round, and the lamp on it
      `<path d="M-2.5,2.2 C-2.9,0.2 -1.2,-1.1 0.5,-0.9 C2.3,-0.8 3.4,0.7 3,2.5 C2.7,4.3 1,5.3 -0.6,4.9 C-1.8,4.6 -2.4,3.5 -2.5,2.2 Z" fill="#a3302c" stroke="#5e1512" stroke-width="0.5"/>` +
      `<path d="M-1.4,0.9 C-0.8,0.2 0.2,-0.1 1.1,0.2" fill="none" stroke="#fff" stroke-width="0.6" opacity="0.6" stroke-linecap="round"/>` +
      line("var(--ink-soft)") + `</g>`;
  } else if (finish === "clear" || finish === "shielded") {
    // The tint is the album of the song the player actually NAMED on this page, which the run
    // records even for a wrong answer. It is deliberately faint and must stay that way: the
    // strand's colour language is that colour means a page you landed, and a miss carrying its
    // album at any real strength makes a bad run read as a full bracelet at a glance, on the
    // keepsake card most of all. 0.13 was too faint to see at all, which is the bead lying by
    // omission about something it is already holding; at 0.22 you can pick the album out of a
    // bead you are looking at, while the strand still reads plainly empty from across the
    // page. Not every miss has one (a timeout names no song), and one without is left clear: given the
    // page's own colour, it named an album nobody wrote and changed whenever the page did.
    const named = fill !== "none" && fill !== "var(--bead)";
    body = use(sil, `fill="#fff" fill-opacity="0.26"`) +
      (named ? use(sil, `fill="${fill}" fill-opacity="0.22"`) : "") +
      // the bore the cord runs in: its roof in shadow and its floor catching light, both bowed
      // by the wall they are seen through
      `<path d="M-11.1,-4.7 C-5,-5.6 5,-5.6 11.1,-4.7 L11.1,4.7 C5,5.6 -5,5.6 -11.1,4.7 Z" fill="#fff" opacity="0.10"/>` +
      `<path d="M-11.1,-4.7 C-5,-5.6 5,-5.6 11.1,-4.7" fill="none" stroke="${PEN}" stroke-width="0.6" opacity="0.17"/>` +
      `<path d="M-11.1,4.7 C-5,5.6 5,5.6 11.1,4.7" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.62"/>` +
      use(sil, `fill="url(#${u}ends)" opacity="0.7"`) +
      use(`${u}cau`, `fill="#fff" opacity="0.62"`) +
      use(win, `fill="#fff" opacity="0.9" ${nudge}`);
    if (finish === "shielded") {
      // The miss, patched. Insurance's whole decision is whether to spend a shield, and a
      // rescued page used to string the same bead a plain miss gets, so the strand said nothing
      // about the only choice the challenge asks for. It is built ON the clear body rather than
      // beside it, because it IS a miss and must never read along the strand as a page landed:
      // the album tint stays at 0.22 and the colour language holds. What is added is a repair:
      // a patch of red cloth sewn down with a running stitch a little in from its edge, the way
      // a patch is really sewn, in the same margin red the shield button is inked in, which is
      // what ties the mark back to the thing that was spent for it. The stitches run ALONG the
      // edge on purpose. Stitches drawn across it, radiating, turn the patch into a mouth.
      body += `<g transform="rotate(-8)">` +
        `<path d="M-6.4,-5.6 C-2,-6.5 2.4,-6.3 6.3,-5.5 C6.9,-2 6.8,2 6.2,5.4 C2,6.3 -2.4,6.4 -6.3,5.6 C-6.9,2 -6.8,-2 -6.4,-5.6 Z" ` +
          `fill="${MEND}" stroke="#63261d" stroke-width="0.6"/>` +
        // the cloth takes the lamp across its upper half, as the bead under it does
        `<path d="M-6.4,-5.6 C-2,-6.5 2.4,-6.3 6.3,-5.5 C6.7,-3.4 6.8,-1.4 6.7,0 C2,-1.2 -2,-1.3 -6.8,0 C-6.8,-2 -6.7,-3.8 -6.4,-5.6 Z" fill="#fff" opacity="0.14"/>` +
        `<path d="M-4.6,-3.9 C-1.6,-4.6 1.7,-4.5 4.6,-3.9 C5,-1.4 4.9,1.4 4.5,3.8 C1.5,4.5 -1.7,4.6 -4.6,4 C-5,1.4 -5,-1.4 -4.6,-3.9 Z" ` +
          `fill="none" stroke="#fbf1de" stroke-width="0.8" stroke-linecap="round" stroke-dasharray="1.7 1.5"/>` +
        `</g>`;
    }
    // The line is a solid grey, not the pen at part strength. A see-through line laid half on
    // the bead and half on the paper is two greys with a seam down the middle of it.
    body += line(GLASS_LINE);
  } else if (finish === "matte") {
    body = use(sil, `fill="${fill}"`) +
      use(sil, `fill="${fill}" mask="url(#${u}mLit)" style="mix-blend-mode:screen" opacity="0.62"`) +
      use(sil, `fill="${fill}" mask="url(#${u}mSh)" style="mix-blend-mode:multiply" opacity="0.66"`) +
      use(sil, `fill="#fff" opacity="0.08"`) + use(sil, `fill="url(#${u}ends)" opacity="0.6"`) +
      use(sil, `fill="url(#${u}haze)"`) +
      line("var(--ink)");
  } else if (finish === "pearl") {
    // Album colour edge to edge, as every finish is, so the pearl stays the BEST bead on the
    // strand rather than the palest. Every attempt to give a pearl a coloured AREA inside an
    // ivory body failed the same way: a shape inside a bead reads as something printed on it.
    const ps = `${u}p${i % SIL_COUNT}`;
    body = use(ps, `fill="${fill}"`) +
      use(ps, `fill="${fill}" mask="url(#${u}mRing)" style="mix-blend-mode:multiply"`) +
      use(ps, `fill="url(#${u}nacre)" style="mix-blend-mode:screen"`) +
      use(ps, `fill="url(#${u}orient)"`) +
      use(`${u}prim`, `fill="#fff" opacity="0.5"`) +
      `<ellipse cx="-4.1" cy="-6" rx="2.2" ry="1.3" fill="#fff" opacity="0.97" transform="rotate(-32 -4.1 -6)"/>` +
      use(`${u}pl${i % SIL_COUNT}`, `fill="${PEN}" fill-rule="evenodd"`);
  } else {
    // ONE highlight. The window is the only light on this bead allowed to be loud: it is what
    // says pony bead, and it is the whole difference between this and the sanded one. The room
    // and the bounce are kept as a breath each and no more. At 0.13 the room drew a hard horizon
    // across the middle, which is a gel button and not moulded plastic, and it bleached the
    // album out of the top half (Red went salmon, reputation mid-grey); at 0.9 the bounce was a
    // second highlight along the bottom and the bead read as backlit glass. The lit side is
    // held to 0.8 for the same reason: the colour is the first thing the strand says.
    body = use(sil, `fill="${fill}"`) +
      use(sil, `fill="${fill}" mask="url(#${u}mLit)" style="mix-blend-mode:screen" opacity="0.8"`) +
      use(sil, `fill="${fill}" mask="url(#${u}mSh)" style="mix-blend-mode:multiply"`) + form +
      use(`${u}room`, `fill="#fff" opacity="0.04"`) +
      use(win, `fill="#fff" opacity="0.93" ${nudge}`) +
      // the bounce is the bead's own colour coming back off the paper, then a little of the paper's
      use(`${u}bnc`, `fill="${fill}" style="mix-blend-mode:screen" opacity="0.4"`) +
      use(`${u}bnc`, `fill="#fff6e2" opacity="0.08"`) +
      line("var(--ink)");
  }
  return `<g class="b-pony" transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${n(sc)})" stroke-linejoin="round">${body}</g>`;
}

// The spacer that stops thirteen barrels reading as one long tube: a clay disc seen edge on.
// It fits the gap between two beads and no more, and every disc on a strand is drawn before
// any bead, so where a bead leans into one the disc goes under it on both sides alike. Drawn
// in the order they are strung, each disc lay over the bead before it and under the bead after.
export function heishi(u, x, y, sc, rot) {
  const box = `x="-1.5" y="-8" width="3" height="16" rx="1.4"`;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${n(sc)})">` +
    `<rect ${box} fill="${DISC}"/><rect ${box} fill="url(#${u}disc)"/>` +
    // the edge of a disc is a turned surface, so the lamp lies along it in one narrow line
    `<path d="M-0.5,-5.6 C-0.62,-2 -0.6,2 -0.45,4.4" fill="none" stroke="#fff" stroke-width="0.5" stroke-linecap="round" opacity="0.85"/>` +
    `<path d="${DISC_LINE}" fill="${PEN}" fill-rule="evenodd"/></g>`;
}

// An alphabet cube: square and white, its edges rounded over, the letter cut in typewriter
// caps and inked. The pale copy of the letter a hair down and right is the far lip of the cut.
// Night turns the body to bone and halves the face, by class: in styles.css for the page, and
// again in js/braceletcard.js for the saved picture.
export function alphaCube(u, x, y, ch, sc, rot) {
  const s = 25, h = s / 2;
  const box = `x="${-h}" y="${-h}" width="${s}" height="${s}" rx="4.6"`;
  const letter = (dx, dy, ink) => `<text x="${dx}" y="${n(s * 0.21 + dy)}" text-anchor="middle" ` +
    `font-size="${n(s * 0.62)}" fill="${ink}" class="b-cube-text">${ch}</text>`;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${n(sc)})">` +
    `<rect class="b-cube-body" ${box} fill="${CUBE}"/><rect ${box} fill="url(#${u}cube)"/>` +
    // the face, inside the rounded-over edges
    `<rect class="b-cube-face" x="${-h + 2.5}" y="${-h + 2.3}" width="${s - 5}" height="${s - 5}" rx="3" fill="url(#${u}cubeface)"/>` +
    letter(0.45, 0.5, "#fff") + letter(0, 0, PEN) +
    `<path d="${CUBE_LINE}" fill="${PEN}" fill-rule="evenodd"/></g>`;
}

/* ---- The cord ----
   A waxed two-ply cotton, laid right-handed, and drawn as one: a body, a paler band along the
   side the lamp is on, and then the twist itself, which is what makes it a cord and not a tube.
   The twist is geometry, not a dash pattern. Dashes cut straight across a stroke, and squares of
   dark across a striped stroke are a checkerboard. A real ply boundary crosses a cord on a
   lean, so every groove here is a short line laid across the cord at its own place and angle,
   and every ply between two grooves carries one glint on its lit shoulder. The grooves follow the cord (the lay is the cord's own, whichever
   way it runs) and the glints follow the lamp (always the upper side, or the left where the cord
   runs straight down), which is why a loop of it still reads as one cord under one light.

   The builders write their cords as path strings (M, L and C, and a relative c for a knot's
   tail), so the cord is walked from that string: flattened to points, then stepped along at one
   ply's length. */
function flattenPath(d) {
  const toks = d.match(/[MLCc]|-?\d*\.?\d+/g) || [];
  const pts = [];
  let i = 0, cmd = "", cx = 0, cy = 0;
  const num = () => +toks[i++];
  while (i < toks.length) {
    if (/[MLCc]/.test(toks[i])) cmd = toks[i++];
    if (cmd === "M" || cmd === "L") { cx = num(); cy = num(); pts.push([cx, cy]); cmd = "L"; continue; }
    const ox = cmd === "c" ? cx : 0, oy = cmd === "c" ? cy : 0;
    const x1 = ox + num(), y1 = oy + num(), x2 = ox + num(), y2 = oy + num(), x3 = ox + num(), y3 = oy + num();
    for (let k = 1; k <= 14; k++) {
      const t = k / 14, m = 1 - t;
      pts.push([m * m * m * cx + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * x3,
        m * m * m * cy + 3 * m * m * t * y1 + 3 * m * t * t * y2 + t * t * t * y3]);
    }
    cx = x3; cy = y3;
  }
  return pts;
}

const n1 = (v) => (+v).toFixed(1);
const PLY = 0.58, PLY_LEAD = 0.6;            // a ply's length and the first groove's place, in cord widths and plies
function runLength(flat) {
  let total = 0;
  for (let i = 1; i < flat.length; i++) total += Math.hypot(flat[i][0] - flat[i - 1][0], flat[i][1] - flat[i - 1][1]);
  return total;
}
// Where the first groove of a piece that runs on from `d` has to fall for the twist to carry
// straight across the join: one ply on from the last groove `d` laid down.
function runOnLead(d, w) {
  const pitch = w * PLY, past = (runLength(flattenPath(d)) - pitch * PLY_LEAD) % pitch;
  return pitch - past;
}
// Options, all off unless given:
//   over     a piece laid across cord already drawn (the loose end's loop). It has square ends
//            all through, so neither it nor its shadow reaches back along the cord it
//            continues and covers the twist there.
//   lead     how far in the first groove falls. A piece that runs on from another takes
//            runOnLead of that piece, so the twist keeps its step across the join.
//   covered  where the cord cannot be seen, as [x, y, half-width] for each opaque bead on it.
//            Most of a strung cord is inside a bead, and its twist there is markup nobody will
//            ever look at, so the twist is left out wherever one of those sits over it.
//   cut      a cord that simply ends (a knot's tail): square ends all through, for its cut face.
//   runOn    "start", "end" or both in one string: that end carries straight on into another
//            piece of the same cord. At any other end the twist stops a ply short, because a
//            groove is drawn about its middle and one centred on the very end hangs half its
//            length out past it.
export function cordStack(d, w = 3.6, o = {}) {
  const h = w / 2, pitch = w * PLY, lean = w * 0.46;
  const runOn = o.runOn || "", covered = o.covered;
  let grooves = "", glints = "";
  const flat = flattenPath(d), total = runLength(flat);
  const from = runOn.includes("start") ? 0 : lean * 1.1, to = runOn.includes("end") ? total : total - lean * 1.1;
  // where the cord is, and which way it is heading, `at` along it
  const cum = [0];
  for (let i = 1; i < flat.length; i++) cum.push(cum[i - 1] + Math.hypot(flat[i][0] - flat[i - 1][0], flat[i][1] - flat[i - 1][1]));
  const place = (at) => {
    let lo = 1, hi = flat.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < at) lo = mid + 1; else hi = mid; }
    const [ax, ay] = flat[lo - 1], [bx, by] = flat[lo], len = cum[lo] - cum[lo - 1] || 1;
    const tx = (bx - ax) / len, ty = (by - ay) / len, f = at - cum[lo - 1];
    return [ax + tx * f, ay + ty * f, tx, ty];
  };
  const gw = Math.max(0.28, w * 0.085), reach = h - gw / 2 - 0.1;
  let k = 0;
  for (let at = o.lead == null ? pitch * PLY_LEAD : o.lead; at <= total; at += pitch, k++) {
    if (at < from || at > to) continue;
    const [x, y] = place(at);
    if (covered && covered.some(([cx, cy, hw]) => Math.abs(x - cx) < hw && Math.abs(y - cy) < 11)) continue;
    // A groove runs from one edge, a little back, to the other, a little on. Each end is found
    // where the cord actually is at that point and stops just short of its edge, round cap and
    // all: laid out from the middle alone, the ends of it stand clear of the cord on the outside
    // of any tight turn.
    const [ax, ay, atx, aty] = place(Math.max(0, at - lean)), [bx, by, btx, bty] = place(Math.min(total, at + lean));
    grooves += `M${n1(ax + aty * reach)},${n1(ay - atx * reach)}L${n1(bx - bty * reach)},${n1(by + btx * reach)}`;
    if (at + pitch * 0.5 + w * 0.2 > to) continue;
    // the glint sits half a ply on, on whichever side of the cord faces the lamp
    const [cx, cy, ctx, cty] = place(Math.min(total, at + pitch * 0.5));
    const nx = -cty, ny = ctx;
    const up = Math.abs(ny) > 0.35 ? (ny < 0 ? 1 : -1) : (nx < 0 ? 1 : -1);
    const gx = cx + nx * up * h * 0.44, gy = cy + ny * up * h * 0.44;
    // along the lay: the groove's own lean, so the glint lies on its ply and not across it
    const lx = ctx * lean + nx * h, ly = cty * lean + ny * h, ll = Math.hypot(lx, ly) || 1;
    const q = (w * 0.13 * (k % 3 === 1 ? 0.7 : 1)) / ll;
    glints += `M${n1(gx - lx * q)},${n1(gy - ly * q)}L${n1(gx + lx * q)},${n1(gy + ly * q)}`;
  }
  const cap = o.cut || o.over ? ` style="stroke-linecap:butt"` : "";
  return `<path class="b-cord-under" d="${d}" stroke-width="${n(w + 1.1)}" transform="translate(0 ${n(w * 0.16)})"` +
      ` stroke-linejoin="round"` + (o.over || o.cut || runOn.includes("end") ? ` style="stroke-linecap:butt"` : "") + `/>` +
    `<path class="b-cord" d="${d}" stroke-width="${n(w)}" stroke-linejoin="round"${cap}/>` +
    `<path class="b-cord-mid" d="${d}" stroke-width="${n(w * 0.56)}" stroke-linejoin="round"${cap} transform="translate(${n(-w * 0.05)} ${n(-w * 0.16)})"/>` +
    `<path d="${grooves}" fill="none" stroke="#6b5836" stroke-opacity="0.5" stroke-width="${n(gw)}" stroke-linecap="round"/>` +
    `<path d="${glints}" fill="none" stroke="${CORD_LT}" stroke-opacity="0.7" stroke-width="${n(Math.max(0.28, w * 0.13))}" stroke-linecap="round"/>`;
}

// How the tie sits after the last bead, in strand units before any scale. Measured, not eyed:
// a cube is 26 across its line and stands five or six degrees off square, each the other way
// from the last, so two at less than TIE_PITCH put one corner over the other; and a disc lies
// TIE_DISC from a cube's centre to clear its leaning edge. BEAD_DISC is the same for a bead.
const BEAD_DISC = 14.5, TIE_DISC = 15.3, TIE_PITCH = 28.8, KNOT_GAP = 8.5;

// The knot the strand is tied off with, plus the tail nobody trimmed. `dir` is which way the
// tail falls away from the beads. An overhand knot is the cord passing over itself, so that is
// what is drawn: three short turns of the same cord, each laid over the last with its own shadow
// under it, the back one first. The two knots on a strand are two drawings, not one mirrored.
// The tail ends in its cut face.
const KNOT_TURNS = {
  "1": ["M-4.4,0.6C-3.2,-4 2.8,-4.6 4,-0.6", "M-4,-1.8C-1.2,0.2 1.2,2.8 4.2,2.6", "M1.6,-3.6C-0.4,-1.6 -0.8,1.6 0.6,3.8"],
  "-1": ["M4.2,0.9C3.4,-3.8 -2.4,-4.8 -4.2,-0.9", "M4.2,-1.5C1.4,0.6 -1.6,2.4 -4,3", "M-1.2,-3.8C0.6,-1.4 1,1.2 -0.2,3.6"],
};
function tieKnot(x, y, dir) {
  const tail = `M${n(x + dir * 2.6)},${n(y + 1.8)} c${dir * 6},7 ${dir * 12},8.6 ${dir * 18.5},7.4`;
  const ex = x + dir * 21.1, ey = y + 9.2;
  return cordStack(tail, 2.6, { cut: true }) +
    // the cut: the cord's own section, seen a little end on, and nothing of the cord beyond it
    `<ellipse cx="${n(ex)}" cy="${n(ey)}" rx="0.6" ry="1.32" fill="#a8905f" stroke="${CORD_DK}" stroke-width="0.35" ` +
      `transform="rotate(${dir * -11} ${n(ex)} ${n(ey)})"/>` +
    `<g transform="translate(${n(x)} ${n(y)})">${KNOT_TURNS[dir > 0 ? "1" : "-1"].map((t) => cordStack(t, 3.1)).join("")}</g>`;
}

// The loose end of a strand still being strung: elastic just cut off the reel does not lie
// flat, so it lies in one slack loop. It crosses itself, and one path stroked in layers cannot
// cross itself (every shadow lands under every body and the crossing goes flat), so it comes
// back as two pieces: `a`, to run on from the cord, and `b`, the piece that lies over it, cut
// from the third curve a little way down the far side of the loop, clear of the crossing.
function looseCurl(at, y, r) {
  const P = (fx, dy) => [at + r * fx, y + dy];
  const c3 = [P(0.66, -3), P(0.53, -7), P(0.49, 8), P(0.64, 12)];
  const t = 0.4, mix = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const q0 = mix(c3[0], c3[1]), q1 = mix(c3[1], c3[2]), q2 = mix(c3[2], c3[3]);
  const r0 = mix(q0, q1), r1 = mix(q1, q2), cut = mix(r0, r1);
  const pt = (p) => `${n(p[0])},${n(p[1])}`;
  return {
    a: ` C${pt(P(0.26, -7))} ${pt(P(0.40, 13))} ${pt(P(0.56, 14))}` +
      ` C${pt(P(0.73, 15))} ${pt(P(0.81, 1))} ${pt(c3[0])}` +
      ` C${pt(q0)} ${pt(r0)} ${pt(cut)}`,
    b: `M${pt(cut)} C${pt(r1)} ${pt(q2)} ${pt(c3[3])}` +
      ` C${pt(P(0.82, 17))} ${pt(P(0.95, 9))} ${pt(P(1, 3))}`,
  };
}

// The beading needle a strand is still on mid-run, at `ang` degrees off flat with its eye
// where the elastic runs out. Steel tapered to a point, with a real slotted eye the cord
// passes through: the old two-line sketch read as a stray pencil mark lying on the desk.
function beadingNeedle(x, y, ang) {
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(ang)})">` +
    `<path d="M2,-2 L10,-1.55 L30,-1.15 L45,0 L30,1.15 L10,1.55 L2,2 A2.15 2.15 0 0 1 2,-2 Z" ` +
      `fill="#9aa3aa" stroke="#4d565e" stroke-width="0.5" stroke-linejoin="round"/>` +
    `<path d="M4.4,-1.2 L30,-0.62 L42,-0.12" fill="none" stroke="#f2f6f8" stroke-width="0.75" ` +
      `opacity="0.9" stroke-linecap="round"/>` +
    `<path d="M6,1.18 L30,0.74" fill="none" stroke="#4d565e" stroke-width="0.6" opacity="0.45" stroke-linecap="round"/>` +
    `<path d="M17,-0.92 L24,-0.5" fill="none" stroke="#ffffff" stroke-width="1.05" opacity="0.85" stroke-linecap="round"/>` +
    `<rect x="3.1" y="-0.9" width="5.6" height="1.8" rx="0.9" fill="var(--paper)" stroke="#5c666e" stroke-width="0.45"/>` +
    `<path class="b-cord" d="M3.3,0.2 L8.4,-0.1" stroke-width="1.4"/>` +
    `<path class="b-cord-hi" d="M3.6,-0.3 L8.1,-0.55" stroke-width="0.5"/>` +
  `</g>`;
}

function buildSingleRowBraceletSVG(results, activeRound, freshIndex, albums, opts) {
  const total = (opts && opts.total) || TOTAL_ROUNDS;
  // `tieText` is the explicit contract. `letterBead` remains only as a compatibility fallback
  // for an older caller or saved fixture that has not moved to a numbered tie yet.
  const letterBead = !opts || opts.letterBead !== false;
  // Album→colour map; callers pass the active palette (colour-blind variant when
  // that setting is on), defaulting to the standard album colours.
  const colors = (opts && opts.colors) || ALBUM_COLORS;
  // Per-bead colour overrides, for the rules where the page has no album to be coloured by
  // (see beadTints in app.js). A literal colour, never a token: the keepsake PNG rasterises
  // this markup outside the page's own CSS, so a var() here would export as black.
  const tints = (opts && opts.beadTints) || [];
  // per-round flag (Insurance): the uninsured miss that ended the run. This page's bead is
  // a skull rather than a frosted spacer. At most one page a run ever carries it.
  const skullMiss = (opts && opts.skullMiss) || [];
  // Insurance: the pages a shield took the miss for (see braceletFinish "shielded").
  const shieldSaved = (opts && opts.shieldSaved) || [];
  // compact: the in-run strip, where gameplay has to stay visually dominant. Same beads,
  // charms tucked up close, no tie beads yet.
  const compact = !!(opts && opts.compact);

  const u = "br" + (++BR_UID);
  const W = 520, X0 = 46, XEND = 494;
  const BH = compact ? STRIP_H : 132;
  const yMid = compact ? 38 : 44;
  // This path only draws thirteen pages or fewer. The scale still lets a non-standard short
  // run leave enough room for its tie without changing the familiar thirteen-page strand.
  const sc = Math.max(0.28, Math.min(1, 386 / (total * 29)));
  const PITCH = 29 * sc;
  const yAt = (x) => yMid + 5 * Math.sin(Math.PI * ((x - 14) / (XEND - 14)));
  const slotX = (i) => X0 + PITCH * i;

  const live = activeRound > 0;
  // how far the strung part reaches, so the bare elastic can start there
  const filled = results.reduce((m, v, i) => (v == null ? m : i + 1), 0);
  const lastX = slotX(Math.max(1, filled, live ? activeRound : 0) - 1);
  const tie = live ? null
    : (opts && opts.tie) || (opts && opts.tieText != null
      ? String(opts.tieText).split("")
      : (letterBead ? ["1", "3"] : String(total).split("")));

  // ---- the elastic ----
  // On a live run the bare end lies in a loose curl rather than running dead straight off the
  // edge: elastic just cut off the reel does not lie flat, and the curl is what stops an
  // unfinished bracelet reading as an empty progress track. The curl is a fixed hand's length,
  // never stretched to fill the strip, and shortens rather than backing up under the beads
  // once the strand has nearly filled the page.
  const curlAt = Math.min(XEND - 44, lastX + PITCH * 0.95);
  // the needle on the end of it is 43 long, and all of that has to stay inside the box
  const curlW = Math.min(128, XEND - 20 - curlAt);
  let tieX = 0, tieEnd = 0, knotX = 0;
  if (tie) {
    tieX = lastX + (BEAD_DISC + TIE_DISC) * sc;
    tieEnd = tieX + (tie.length - 1) * TIE_PITCH * sc;
    knotX = tieEnd + (TIE_DISC + DISC_HALF) * sc + KNOT_GAP;
  }
  const elEnd = live ? curlAt : knotX;
  let el = "";
  for (let k = 0; k <= 50; k++) {
    const x = X0 - 22 + ((elEnd - (X0 - 22)) * k) / 50;
    el += (k ? "L" : "M") + n(x) + "," + n(yAt(x));
  }
  let tipX = curlAt + curlW, tipY = yAt(curlAt) + 3, curlOver = "";
  if (live) {
    const y = yAt(curlAt), r = curlW;
    const curl = looseCurl(curlAt, y, r);
    el += curl.a;
    curlOver = curl.b;
    tipY = y + 3;
  }
  let paintDefs = "";              // defs for any bead painted in more than one colour
  const covered = [];              // where a bead hides the cord (see cordStack)
  const hung = new Set();          // the kinds of trinket on it, for the same reason
  const finishes = new Set();      // what is on this strand, so it carries only those defs
  let discs = "";                  // every spacer, drawn under every bead (see heishi)

  // the knot the whole thing is strung off
  let svg = tieKnot(X0 - 22, yAt(X0 - 22), -1);

  // ---- the beads ----
  for (let i = 0; i < total; i++) {
    const x = slotX(i), y = yAt(x);
    const answered = results[i];
    const strung = tints[i] || ((albums && albums[i]) ? (colors[albums[i]] || null) : null);
    // More than one colour paints the body from a def, and `--bead` carries that same paint
    // down to the dangling charm, so bead and charm say the same thing at their own sizes.
    const paint = beadPaint(strung);
    const flat = typeof strung === "string" ? strung : null;
    const albumCol = paint ? `url(#${u}paint${i})` : flat;
    const fill = albumCol || "var(--bead)";
    if (paint) paintDefs += beadPaintDef(`${u}paint${i}`, paint);
    // The trinket takes its tint from an inherited --bead, so the override may only be written
    // when there IS an album colour: `--bead:var(--bead)` is a self-reference, which makes the
    // whole property guaranteed-invalid and drops the trinket to black. A bead without an album
    // (an unplayed slot, a page whose song was never picked) must simply inherit the era's.
    const tint = albumCol ? ` style="--bead:${albumCol}"` : "";
    const rot = jitter(i, 1, 9);
    // the spacer disc that sits in the gap before this bead
    const gx = x - PITCH * 0.5;
    if (i && (answered != null || i + 1 === activeRound)) discs += heishi(u, gx, yAt(gx), sc, jitter(i, 2, 10));

    if (answered === true) {
      const finish = braceletFinish(true, i, opts);
      const fresh = i === freshIndex;
      const delay = fresh ? "" : ` style="animation-delay:${(-(i * 0.9) % 5.5).toFixed(2)}s"`;
      const id = braceletTrinketId(i, opts);   // hung on the cord by trinketDangle
      const drop = (compact ? 16 : 32) * Math.max(sc, 0.55) + (i % 2 ? 8 * sc : 0);
      const cr = Math.max(4.4, (compact ? 8.4 : 11.6) * Math.max(sc, 0.62));
      const hy = y + 14 * sc;
      // the dangle first: its thread runs up behind the bead
      hung.add(id);
      svg += trinketDangle(id, x, hy, hy + drop, cr, i, fresh ? " fresh" : "", delay, tint, u) +
        ponyBead(x, y, fill, sc, rot, finish, u, i);
      covered.push([x, y, 10 * sc]);
      finishes.add(finish);
    } else if (answered === false && skullMiss[i]) {
      covered.push([x, y, 9 * sc]);
      // the page the run died on: a bone bead in place of the frosted one. Sized and nudged
      // to fill a bead's slot; skullBead hangs its jaw below the centre it is given, so a
      // skull placed on the bead's own centre floats high and reads as a charm, not a bead.
      svg += `<g class="b-skull-bead">${skullBead(u, x, y + SKULL_DY * sc, SKULL_R * sc, 1)}</g>`;
    } else if (answered === false) {
      svg += ponyBead(x, y, fill, sc, rot, shieldSaved[i] ? "shielded" : "clear", u, i);
      finishes.add("clear");
    } else if (i + 1 === activeRound) {
      svg += `<rect class="b-halo" x="${n(x - 19 * sc)}" y="${n(y - 21 * sc)}" width="${n(38 * sc)}" height="${n(42 * sc)}" ` +
        `rx="${n(13 * sc)}" stroke-width="2"/>` +
        ponyBead(x, y, "var(--bead)", sc * 1.06, rot, "gloss", u, i);
      covered.push([x, y, 10 * sc]);
      finishes.add("gloss");
    }
  }

  // ---- the tie beads ----
  // They only exist once the run is over: the bracelet is unfinished until the run is.
  if (tie) {
    const sx = tieX - TIE_DISC * sc;
    discs += heishi(u, sx, yAt(sx), sc, 5);
    tie.forEach((ch, k) => {
      const x = tieX + k * TIE_PITCH * sc;
      svg += alphaCube(u, x, yAt(x), ch, sc, k % 2 ? 5.5 : -6);
      covered.push([x, yAt(x), 10.5 * sc]);
    });
    const ex = tieEnd + TIE_DISC * sc;
    discs += heishi(u, ex, yAt(ex), sc, -4);
    svg += tieKnot(knotX, yAt(knotX), 1);
  } else {
    // still on the needle: the beading needle, threaded, waiting for the next page
    svg += beadingNeedle(tipX - 2, tipY + 0.5, -12);
  }

  return `<svg viewBox="0 0 ${W} ${BH}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">` +
    `<defs>${beadDefs(u, null, finishes)}${[...hung].map((t) => trinketDefs(t, `${u}t${t}`)).join("")}${paintDefs}<filter id="${u}drop" x="-10%" y="-30%" width="120%" height="185%">` +
    `${STRAND_SHADOW}</filter></defs>` +
    `<g filter="url(#${u}drop)"><g class="b-strand">${cordStack(el, 3.6, { covered, runOn: curlOver ? "end" : "" })}` +
    `${curlOver ? cordStack(curlOver, 3.6, { over: true, runOn: "start", lead: runOnLead(el, 3.6) }) : ""}${discs}${svg}</g></g></svg>`;
}

// Long and sealed strands use the readable geometry model above. The ordinary
// 13-page strand keeps its established drawing untouched; this path only takes
// over when the old single row would have to shrink or expose a sealed Daily.
function buildCoiledBraceletSVG(results, activeRound, freshIndex, albums, opts = {}) {
  const total = Math.max(1, Math.floor(Number(opts.total) || TOTAL_ROUNDS));
  const colors = opts.colors || ALBUM_COLORS;
  const tints = opts.beadTints || [];   // see the note on the single-row builder above
  const picture = !!opts.picture, compact = !!opts.compact || picture;
  const sealed = !!opts.sealed;
  const live = activeRound > 0;
  const filled = sealed ? total : results.reduce((m, v, i) => (v == null ? m : i + 1), 0);
  const layout = braceletLayout(total, activeRound, filled, compact, picture);
  const u = "br" + (++BR_UID);
  const XEND = 494;
  const yAt = (x, row) => row.y + 5 * Math.sin(Math.PI * ((x - 14) / (XEND - 14)));
  const slotAt = (index) => layout.slots.find((s) => s.index === index) || layout.slots[layout.slots.length - 1];
  const lastSlot = slotAt(live ? Math.max(0, activeRound - 1) : Math.max(0, filled - 1));
  const lastRow = layout.rows[lastSlot.row];

  const tie = live ? null : (Array.isArray(opts.tie)
    ? opts.tie.map(String)
    : String(opts.tieText != null ? opts.tieText
      : opts.letterBead === false ? total : TOTAL_ROUNDS).split(""));
  const tieSc = tie ? Math.max(0.58, Math.min(1, 2.6 / Math.max(1, tie.length))) : 1;
  const tiePitch = TIE_PITCH * tieSc;
  // the beads keep their size on a long strand and only the tie shrinks, so the disc between
  // them stays full size and the first cube stands off it by its own, smaller, half-width
  const tieX = tie ? lastSlot.x + BEAD_DISC + DISC_HALF + (TIE_DISC - DISC_HALF) * tieSc : 0;
  const tieEnd = tie ? tieX + (tie.length - 1) * tiePitch : 0;
  const knotX = tie ? tieEnd + (TIE_DISC + DISC_HALF) * tieSc + KNOT_GAP : 0;

  let prefixLabel = "";
  if (layout.omitted > 0) {
    const pages = `${layout.omitted} earlier page${layout.omitted === 1 ? "" : "s"}`;
    prefixLabel = `<text x="52" y="18" class="b-prefix">${pages}<tspan class="b-prefix-more"> already strung</tspan></text>`;
  }

  let cord = "", curlOver = "";
  let tipX = 0, tipY = 0;
  const firstRow = layout.rows[0];
  const startKnotX = firstRow.startX - firstRow.dir * 22;
  const startKnotY = yAt(startKnotX, firstRow);
  // When older pages have rolled out of view, their small coil is the incoming end of
  // this same strand, not a detached legend mark. Draw the spiral from its centre out,
  // then let it fall into the first visible row just as the row-to-row turns do below.
  // Keeping it inside .b-strand also means finished-result centring moves the join and
  // the visible bracelet together instead of opening a hairline gap between them.
  // It is the SAME cord, so it is the same path: the strand's cord simply starts here, at the
  // middle of the coil, and no join exists to show. (As a thinner piece of its own it stepped
  // out to full width where the two met, and came into the row at a corner.) It winds out from
  // its centre a turn and a half, leaves the coil heading straight down the left, and comes
  // round into the row level.
  let prefixPath = "";
  if (layout.omitted > 0) {
    const cx = 30, cy = 14.6, turns = 1.5, N = 40;
    for (let k = 0; k <= N; k++) {
      const t = k / N, r = 3.7 + (10 - 3.7) * t, a = Math.PI * (1 + 2 * turns * (1 - t));
      prefixPath += (k ? "L" : "M") + n(cx + r * Math.cos(a)) + "," + n(cy + r * Math.sin(a));
    }
    prefixPath += `C${n(cx - 10)},${n(cy + 30)} ${n(startKnotX - 21)},${n(startKnotY)} ${n(startKnotX)},${n(startKnotY)}`;
  }

  if (live) {
    const curlAt = Math.min(XEND - 44, lastSlot.x + layout.pitch * 0.95);
    const curlW = Math.max(0, Math.min(128, XEND - 20 - curlAt));
    cord = prefixPath || `M${n(startKnotX)},${n(startKnotY)}`;
    for (let k = 1; k <= 40; k++) {
      const x = startKnotX + ((curlAt - startKnotX) * k) / 40;
      cord += `L${n(x)},${n(yAt(x, firstRow))}`;
    }
    const y = yAt(curlAt, firstRow), r = curlW;
    const curl = looseCurl(curlAt, y, r);
    cord += curl.a;
    curlOver = curl.b;
    tipX = curlAt + curlW;
    tipY = y + 3;
  } else {
    cord = prefixPath || `M${n(startKnotX)},${n(startKnotY)}`;
    layout.rows.forEach((row, r) => {
      const fromX = row.startX - row.dir * 22;
      const final = r === layout.rows.length - 1;
      const toX = final ? knotX : row.endX + row.dir * 22;
      for (let k = 1; k <= 28; k++) {
        const x = fromX + ((toX - fromX) * k) / 28;
        cord += `L${n(x)},${n(yAt(x, row))}`;
      }
      if (!final) {
        const next = layout.rows[r + 1];
        const nextX = next.startX - next.dir * 22;
        const y1 = yAt(toX, row), y2 = yAt(nextX, next);
        // Out of the row level, round a quarter turn, down the side and round another into the
        // next row, every join tangent to the last. A single curve hung between the two rows
        // leaves each one with a corner, and a cord does not have corners.
        const out = row.dir * 20, ax = toX + out, bx = nextX + out;
        // The picture's rows are close, and beside a row one bead shorter the turn below came out kinked. There both ends
        // go out as far as the longer row, and the cord runs in level to the shorter.
        if (picture) {
          const turn = row.dir * Math.max(row.dir * toX, row.dir * nextX), side = turn + out, mid = (y2 - y1) / 2;
          cord += `L${n(turn)},${n(y1)}C${n(turn + out * 0.55)},${n(y1)} ${n(side)},${n(y1 + 9)} ${n(side)},${n(y1 + 20)}` +
            `C${n(side)},${n(y1 + mid)} ${n(side)},${n(y2 - mid)} ${n(side)},${n(y2 - 20)}` +
            `C${n(side)},${n(y2 - 9)} ${n(turn + out * 0.55)},${n(y2)} ${n(turn)},${n(y2)}L${n(nextX)},${n(y2)}`;
          return;
        }
        cord += `C${n(toX + out * 0.55)},${n(y1)} ${n(ax)},${n(y1 + 9)} ${n(ax)},${n(y1 + 20)}` +
          `C${n(ax)},${n(y1 + 40)} ${n(bx)},${n(y2 - 40)} ${n(bx)},${n(y2 - 20)}` +
          `C${n(bx)},${n(y2 - 9)} ${n(nextX + out * 0.55)},${n(y2)} ${n(nextX)},${n(y2)}`;
      }
    });
  }

  let paintDefs = "";              // defs for any bead painted in more than one colour
  // A genuinely new strand starts at a knot. Once pages have been omitted, the prefix
  // cord replaces that beginning and must flow straight into the visible beads without
  // sprouting a second loose tail at the join.
  const covered = [];              // where a bead hides the cord (see cordStack)
  const hung = new Set();          // the kinds of trinket on it, for the same reason
  const finishes = new Set();      // what is on this strand, so it carries only those defs
  let discs = "";                  // every spacer, drawn under every bead (see heishi)
  let svg = layout.omitted > 0 ? "" : tieKnot(startKnotX, startKnotY, -firstRow.dir);

  for (const slot of layout.slots) {
    const i = slot.index, x = slot.x, row = layout.rows[slot.row], y = yAt(x, row);
    const answered = sealed ? "sealed" : results[i];
    const strung = sealed ? null
      : (tints[i] || (albums && albums[i] ? (colors[albums[i]] || null) : null));
    const paint = beadPaint(strung);                   // see beadPaint, in the single-row builder
    const flat = typeof strung === "string" ? strung : null;
    const albumCol = paint ? `url(#${u}paint${i})` : flat;
    const fill = sealed ? "var(--paper-edge)" : (albumCol || "var(--bead)");
    if (paint) paintDefs += beadPaintDef(`${u}paint${i}`, paint);
    const tint = albumCol ? ` style="--bead:${albumCol}"` : "";
    const rot = jitter(i, 1, 9);
    const gx = x - slot.dir * layout.pitch * 0.5;
    if (slot.col > 0 && (sealed || answered != null || i + 1 === activeRound)) {
      discs += heishi(u, gx, yAt(gx, row), 1, jitter(i, 2, 10));
    }

    const finish = braceletFinish(answered, i, opts);
    if (finish !== "clear" && finish !== "shielded" && (finish !== "empty" || i + 1 === activeRound)) covered.push([x, y, finish === "skull" ? 9 : 10]);
    finishes.add(finish === "empty" ? "gloss" : finish);
    if (finish === "sealed") {
      svg += ponyBead(x, y, fill, 1, rot, finish, u, i);
    } else if (answered === true) {
      const fresh = i === freshIndex;
      const delay = fresh ? "" : ` style="animation-delay:${(-(i * 0.9) % 5.5).toFixed(2)}s"`;
      const id = braceletTrinketId(i, opts);
      const drop = (compact ? 16 : 32) + (i % 2 ? 8 : 0);
      const cr = compact ? 8.4 : 11.6;
      const hy = y + 14;
      hung.add(id);
      svg += trinketDangle(id, x, hy, hy + drop, cr, i, fresh ? " fresh" : "", delay, tint, u) +
        ponyBead(x, y, fill, 1, rot, finish, u, i);
    } else if (finish === "skull") {
      svg += `<g class="b-skull-bead">${skullBead(u, x, y + SKULL_DY, SKULL_R, 1)}</g>`;
    } else if (finish === "clear" || finish === "shielded") {
      svg += ponyBead(x, y, fill, 1, rot, finish, u, i);
    } else if (i + 1 === activeRound) {
      svg += `<rect class="b-halo" x="${n(x - 19)}" y="${n(y - 21)}" width="38" height="42" ` +
        `rx="13" stroke-width="2"/>` + ponyBead(x, y, "var(--bead)", 1.06, rot, "gloss", u, i);
    }
  }

  if (tie) {
    const sx = lastSlot.x + BEAD_DISC;
    discs += heishi(u, sx, yAt(sx, lastRow), 1, 5);
    tie.forEach((ch, k) => {
      const x = tieX + k * tiePitch;
      svg += alphaCube(u, x, yAt(x, lastRow), ch, tieSc, k % 2 ? 5.5 : -6);
      covered.push([x, yAt(x, lastRow), 10.5 * tieSc]);
    });
    const ex = tieEnd + TIE_DISC * tieSc;
    discs += heishi(u, ex, yAt(ex, lastRow), tieSc, -4);
    svg += tieKnot(knotX, yAt(knotX, lastRow), 1);
  } else {
    svg += beadingNeedle(tipX - 2, tipY + 0.5, -12);
  }

  return `<svg viewBox="0 0 ${layout.width} ${layout.height}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" ` +
    `data-bracelet-layout="${layout.rows.length > 1 ? "coil" : "section"}" data-bracelet-total="${total}" ` +
    `data-visible-start="${layout.visibleStart}" data-visible-count="${layout.visibleCount}">` +
    `<defs>${beadDefs(u, null, finishes)}${[...hung].map((t) => trinketDefs(t, `${u}t${t}`)).join("")}${paintDefs}<filter id="${u}drop" ${picture ? `filterUnits="userSpaceOnUse" x="-20" y="-10" width="${layout.width + 40}" height="${layout.height + 10}"` : 'x="-15%" y="-18%" width="130%" height="145%"'}>` +
    `${STRAND_SHADOW}</filter></defs>` +
    `${prefixLabel}<g filter="url(#${u}drop)"><g class="b-strand">` +
    `${cordStack(cord, 3.6, { covered, runOn: curlOver ? "end" : "" })}` +
    `${curlOver ? cordStack(curlOver, 3.6, { over: true, runOn: "start", lead: runOnLead(cord, 3.6) }) : ""}${discs}${svg}</g></g></svg>`;
}

// A finished strand is drawn from a fixed layout centre, but what lands on the paper is
// the cord between its two knots, and the tie beads that carry the page count hang off the
// right-hand knot. That leaves the drawing sitting left of the middle of its own box by
// however long the tie is (about nine pixels on a thirteen-page strand), which is enough to
// read as crooked under a tally that is centred to the pixel. So the strand is centred on
// what it actually drew rather than on the numbers it was drawn from. Measured rather than
// computed: a coiled strand's turn-arounds bulge past its knots by a curve's worth, and the
// bulge depends on the row count. The left-aligned "N earlier pages" text sits outside the
// measured group on purpose: it is a caption, not part of the strand. Its connected cord is
// part of the measured group so centring cannot pull that join apart.
// Only ever called on a FINISHED strand. A live one grows to the right from a fixed start
// and must stay anchored there, or the beads already strung would slide as pages are added.
export function centreStrand(host) {
  const g = host && host.querySelector("g.b-strand");
  const svg = g && g.ownerSVGElement;
  if (!g || !svg) return 0;
  g.removeAttribute("transform");
  let box;
  try { box = g.getBBox(); } catch { return 0; }          // not laid out (hidden screen)
  if (!box || !box.width) return 0;
  const dx = svg.viewBox.baseVal.width / 2 - (box.x + box.width / 2);
  if (Math.abs(dx) >= 0.25) g.setAttribute("transform", `translate(${dx.toFixed(2)} 0)`);
  return dx;
}

// The daily ticket's streak: one bead per day kept, in the ink of the album that carried
// it, oldest on the left. It is THIS bracelet, small, not a drawing of one. The ticket
// used to draw its own: flat discs on a grey line that wove through their centres and
// ended in a dot, which read as a line chart's markers, not as beads on a cord, and it
// was a second object answering to the bracelet's name. So it takes the pony bead,
// pearl spacers, waxed cord and tied knots from the builders above, laid in one gentle
// sag the way the results strand lies. `inks` are already resolved colours (the caller
// owns the palette, colour-blind included); a null is a day with nothing right in it
// and is strung frosted, the strand's own miss. `over` means the streak is longer than
// the beads shown: the left knot goes and the cord runs off the edge to say "more,
// back there". Drawn at full bead scale; the caller's CSS sets the height.
// A day on the streak strand whose Daily is still sealed. It wears the sealed bracelet's own
// bead, because any colour (or the clear bead of a day with nothing right) prints the score.
export const SEALED_STREAK_BEAD = "sealed";
export function streakStrandSVG(inks, { over = false } = {}) {
  const u = "ss" + (++BR_UID);
  const P = 29;
  const last = (inks.length - 1) * P;
  const L = over ? -44 : -22, R = last + 22;
  const yAt = (x) => 3 * Math.sin(Math.PI * (x - L) / Math.max(1, R - L));
  let d = "";
  for (let k = 0; k <= 40; k++) {
    const x = L + ((R - L) * k) / 40;
    d += (k ? "L" : "M") + n(x) + "," + n(yAt(x));
  }
  let paintDefs = "";
  const covered = [];
  let discs = "";
  let s = over ? "" : tieKnot(L, yAt(L), -1);
  inks.forEach((ink, i) => {
    const x = i * P, y = yAt(x), rot = jitter(i, 1, 9);
    if (i) discs += heishi(u, x - P / 2, yAt(x - P / 2), 1, jitter(i, 2, 10));
    if (ink === SEALED_STREAK_BEAD || ink) covered.push([x, y, 10]);
    if (ink === SEALED_STREAK_BEAD) { s += ponyBead(x, y, "var(--paper-edge)", 1, rot, "sealed", u, i); return; }
    const paint = beadPaint(ink);
    if (paint) paintDefs += beadPaintDef(`${u}paint${i}`, paint);
    const fill = paint ? `url(#${u}paint${i})` : ink;
    s += fill ? ponyBead(x, y, fill, 1, rot, "gloss", u, i) : ponyBead(x, y, "none", 1, rot, "clear", u, i);
  });
  s += tieKnot(R, yAt(R), 1);
  // room for the knots' tails, which fall 18 units out and 9 down
  const x0 = over ? L : L - 26, w = R + 26 - x0, y0 = -17, h = 38;
  return `<svg viewBox="${n(x0)} ${y0} ${n(w)} ${h}" width="${n(w / 2)}" height="${h / 2}" ` +
    `xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">` +
    `<defs>${beadDefs(u, null, new Set(["gloss", "clear", "sealed"]))}${paintDefs}<filter id="${u}drop" x="-10%" y="-30%" width="120%" height="185%">` +
    `<feDropShadow dx="0.4" dy="0.8" stdDeviation="0.45" flood-color="${PEN}" flood-opacity="0.24"/>` +
    `<feDropShadow dx="1.1" dy="2.5" stdDeviation="1.7" flood-color="${PEN}" flood-opacity="0.19"/></filter></defs>` +
    // A streak longer than the strand shows has no left knot: the cord goes on back the way it
    // came. It fades out as it leaves, over the first of the box, so it neither stops in a
    // round end nor hangs out of the left edge.
    (over ? `<linearGradient id="${u}gOff" gradientUnits="userSpaceOnUse" x1="${n(x0)}" y1="0" x2="${n(x0 + 20)}" y2="0">` +
      `<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>` +
      `<mask id="${u}mOff" maskUnits="userSpaceOnUse" x="${n(x0)}" y="${y0 - 20}" width="${n(w + 40)}" height="${h + 40}">` +
      `<rect x="${n(x0)}" y="${y0 - 20}" width="${n(w + 40)}" height="${h + 40}" fill="url(#${u}gOff)"/></mask>` : "") +
    `<g${over ? ` mask="url(#${u}mOff)"` : ""}><g filter="url(#${u}drop)">${cordStack(d, 3.6, { covered })}${discs}${s}</g></g></svg>`;
}

export function buildBraceletSVG(results, activeRound, freshIndex, albums, opts = {}) {
  const total = Math.max(1, Math.floor(Number(opts.total) || TOTAL_ROUNDS));
  if (!opts.sealed && total <= BRACELET_ROW_CAP) {
    return buildSingleRowBraceletSVG(results, activeRound, freshIndex, albums, { ...opts, total });
  }
  return buildCoiledBraceletSVG(results, activeRound, freshIndex, albums, { ...opts, total });
}
