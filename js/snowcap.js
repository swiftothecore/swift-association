"use strict";

/* Swift to the Song Association - the snow that settles on the desk in December.
 *
 * Every edge that faces up holds snow, a little more each day of the month: a few grains on the
 * flattest edges on the 1st, caps that have joined up by the middle of the month, deep lumpy
 * drifts by the 31st. It all comes off on the 1st of January. The lumps are seeded by item and
 * position, never by day, so each day's pile grows out of the one before instead of re-dealing.
 *
 * SWITCH. settings.settledSnow, in the Display settings, apart from the falling snow's.
 *
 * WHAT HOLDS IT. The desk props, the bead discs, the wordmark's letters, the front page's top
 * edge, the corner buttons, and the print once the ball has been opened. Never the crushed
 * ball (anything that landed on it went when it was crushed), the wordmark's underline, or the
 * page you play on.
 *
 * COST. This is the whole of what runs: one box read per item, the wordmark's letters drawn
 * once off the page, a few thousand points worked through, their paths painted into small
 * detached canvases, and one batch of inserts. Ten to fifteen milliseconds, and only
 * when something changes (the date, the setting, the theme, a resize, the front page coming
 * back, the ball opening). Nothing runs on any frame, there are no timers and no listeners.
 * The three passes (read every box, paint off the page, write in one go) are deliberate: one
 * write between two reads makes the browser lay this whole page out again, and that is what
 * once made it cost a second.
 *
 * OUTLINES. The props' outlines are traced offline from their painted pixels and live in
 * js/snowlines.js, relative to each prop's box; the props are fixed drawings at fixed turns
 * that only ever scale, so the points hold at any size. They are read every half pixel: read
 * every second one, a calendar ring is three points and its snow a hexagon. Retrace them when
 * a prop's drawing changes: scripts/art/snow/ (board.html?bake, then write-lines.py). The
 * beads are not traced, because their letters and on some days their count change, so each
 * is placed from where the page has put its face. The print and the buttons are plain shapes
 * worked out from their boxes.
 * The wordmark is NOT traced offline: its letters are drawn again off the page, as the browser
 * shaped and laid them, and the snow sits on that (letterTops). A baked trace of it was one
 * rendering frozen, and it sat wrong on every other: the leaf that joins the star once the
 * gold is perfected, another browser's hinting, the fallback face. The searcher's masthead is
 * laid the same way.
 *
 * ONE MODEL. Everything wears the same snow (caps, below). It was worked out for the wordmark,
 * whose strokes are four pixels wide, after the first one (a lump as deep as the month with a
 * rounded lip past each end, in random patches) came out on it as balls and drips; and looked
 * at as closely, that first one sat no better on the props: claws on the hinge of the
 * glasses, bricks between the calendar's rings, a lid on every bead. Lettering, discs and
 * desk things differ only in the few ways `caps` names.
 *
 * STACKING. Each item's snow is its own canvas, inserted straight after the item so it stacks
 * with it: a prop half under the notebook keeps its snow under the notebook too. What moves
 * is the exception, and its snow goes INSIDE it: the wordmark's, in its own unturned pixels,
 * so it wears the wordmark's tilt and rides the lift it gives under the cursor on a sub-page;
 * and each round button's, so it swells with the button under the cursor and goes wherever the
 * button is moved to. Snow laid beside a thing that then moved was left hanging in the air.
 *
 * THE SEARCHER'S DESK. Everything above is the game's desk, and it is the default. The searcher
 * (search/snow.js) passes its own `holders` and its own traced `lines` and gets the same snow:
 * a holder may carry its own `depth`, its own `room` (the space above an edge that a drift
 * must not rise into, as the game's front page has under its tagline), `grows` for a thing that
 * only lengthens downward (the searcher's paper as results come in), or an `outline` that works
 * out its edge from its own box, for a shape that is drawn fresh each day.
 */

import { SNOW_LINES } from "./snowlines.js";

const BAKED = [".di-glasses", ".di-calendar", ".di-mug", ".di-floss", ".di-cassette"];
// how deep the snow is on each kind of thing by the 31st, in page pixels
const DEPTH = { ".di-glasses": 12, ".di-calendar": 13, ".di-mug": 13, ".di-floss": 13, ".di-cassette": 13,
  wordmark: 4.6, print: 11, card: 15, bead: 3.4, button: 6 };
// How big the thing's features are, against a wordmark stroke: everything about how snow lies
// (how narrow an edge can still hold a cap, how wide a pile rounds over, how far it wraps a
// curve) is measured in this. A calendar ring is wire about as wide as a stroke of the wordmark.
const SCALE = { ".di-calendar": 1.2, print: 2, card: 2.5, bead: 1, button: 1.5 };
const STEP = 0.5;   // px between the points of an outline that is worked out, not traced
const BEAD_FACE = 10.8;   // the letter bead's face in its own units: #bdDisc's radius and half its rim line

function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6D2B79F5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const LATTICES = new Map();   // the lumps never change, so a re-lay keeps them
function noise1(seed) {
  let lat = LATTICES.get(seed);
  if (!lat) { const r = rng(seed); lat = Float32Array.from({ length: 2048 }, r); LATTICES.set(seed, lat); }
  return (x) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    const a = lat[((i % 2048) + 2048) % 2048], b = lat[(((i + 1) % 2048) + 2048) % 2048];
    return a + (b - a) * u;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// How much snow the month has laid down: a dusting on the 1st, all of it by the 31st. A little
// front-loaded so the first week visibly changes day to day.
export function snowSeason(day) {
  if (day < 1) return 0;
  return clamp(0.07 + 0.93 * Math.pow((day - 1) / 30, 0.85), 0, 1);
}

/* ---------- outlines, in page pixels ---------- */

// The upper edge of a rounded box: the front page's top, a round or pill button.
export function roundedTop(r, rad, step) {
  rad = Math.min(rad, r.width / 2, r.height / 2);
  const pts = [];
  for (let x = r.left; x <= r.right; x += step) {
    const e = Math.min(x - r.left, r.right - x);
    pts.push([x, r.top + (e < rad ? rad - Math.sqrt(Math.max(0, rad * rad - (rad - e) ** 2)) : 0)]);
  }
  return pts;
}
// The upper edge of an element's own box under its own CSS turn (the opened print), or of a
// convex shape inside that box, given as points in the box's own pixels (the searcher's tag).
export function turnedTop(el, cs, step, poly = null) {
  const BR = el.getBoundingClientRect();
  const M = cs.transform === "none" ? new DOMMatrix() : new DOMMatrix(cs.transform);
  const [ox, oy] = cs.transformOrigin.split(" ").map(parseFloat);
  const T = new DOMMatrix().translate(ox, oy).multiply(M).translate(-ox, -oy);
  const w = el.offsetWidth, h = el.offsetHeight;
  const box = [[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => T.transformPoint({ x, y }));
  const mx = Math.min(...box.map((p) => p.x)), my = Math.min(...box.map((p) => p.y));
  const c = poly ? poly.map(([x, y]) => T.transformPoint({ x, y })) : box;
  const P = c.map((p) => [BR.left + p.x - mx, BR.top + p.y - my]);
  const pts = [];
  for (let x = BR.left; x <= BR.right; x += step) {
    let top = null;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      if (x < Math.min(a[0], b[0]) || x > Math.max(a[0], b[0]) || a[0] === b[0]) continue;
      const y = a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
      if (top == null || y < top) top = y;
    }
    pts.push([x, top]);
  }
  return pts;
}

// The upper edge of an element's lettering, in the element's own pixels before its CSS turn:
// every run of text is drawn again off the page where the browser laid it, along with any
// small drawn mark among the letters, and each column's topmost inked pixel is the edge.
// `skip` names drawn marks left out of the outline (the underline), and `bare` names marks too
// small to hold snow, whose columns stay bare all the way down: snow on the star's arms is two
// white lumps stuck to it, and snow on the stem under it reads as having slid off the star.
// The turn is lifted for the reading and put straight back, all inside one task, so nothing is
// ever painted without it: read through the turn instead, a character's box comes back as the
// box round its turned box, and the letters drifted off their snow by a pixel.
const LETTER_RES = 4, LETTER_STEP = 0.25;
export function letterTops(el, step, skip = "", bare = "") {
  const w = el.offsetWidth, h = el.offsetHeight;
  if (!w || !h) return null;
  const was = [el.style.transform, el.style.transition];
  el.style.transition = "none"; el.style.transform = "none";
  const BR = el.getBoundingClientRect(), L = BR.left + el.clientLeft, T = BR.top + el.clientTop;
  // a margin round the box, since letters overhang it (Caveat's tall capitals)
  const pad = Math.ceil(h * 0.5), cv = document.createElement("canvas");
  cv.width = Math.ceil((w + pad * 2) * LETTER_RES); cv.height = Math.ceil((h + pad * 2) * LETTER_RES);
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  ctx.setTransform(LETTER_RES, 0, 0, LETTER_RES, (pad - L) * LETTER_RES, (pad - T) * LETTER_RES);
  ctx.fillStyle = "#000"; ctx.textBaseline = "alphabetic";
  const range = document.createRange();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node; (node = walk.nextNode());) {
    const p = node.parentElement, pcs = getComputedStyle(p);
    if (p.closest("svg") || pcs.visibility === "hidden") continue;
    ctx.font = `${pcs.fontStyle} ${pcs.fontWeight} ${pcs.fontSize} ${pcs.fontFamily}`;
    const asc = ctx.measureText("Hg").fontBoundingBoxAscent;
    const text = node.data;
    if (!text.trim()) continue;
    // The whole run in one go, so the canvas shapes it as the page did: Caveat joins some
    // pairs into one glyph (the "ft" of Swift), and drawn letter by letter the t of that pair
    // lands two pixels from where it really is, with its snow hanging in the air beside it.
    // Only if the run does not measure as the page laid it (collapsed spaces, a wrapped line)
    // is it drawn letter by letter, each where its own box is.
    range.selectNodeContents(node);
    const whole = range.getBoundingClientRect();
    if (whole.width && Math.abs(ctx.measureText(text).width - whole.width) < 0.75) { ctx.fillText(text, whole.left, whole.top + asc); continue; }
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text[i])) continue;
      range.setStart(node, i); range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      if (r.width) ctx.fillText(text[i], r.left, r.top + asc);
    }
  }
  const bareSpans = [];
  for (const svg of el.querySelectorAll("svg")) {
    if ((skip && svg.matches(skip)) || getComputedStyle(svg).display === "none") continue;
    if (bare && svg.matches(bare)) { const b = svg.getBoundingClientRect(); bareSpans.push([b.left - L - 0.5, b.right - L + 0.5]); continue; }
    for (const shape of svg.querySelectorAll("path, polygon")) {
      const ctm = shape.getScreenCTM(), len = shape.getTotalLength?.();
      if (!ctm || !len) continue;
      ctx.beginPath();
      for (let k = 0; k <= 48; k++) {
        const q = shape.getPointAtLength((len * k) / 48), v = new DOMPoint(q.x, q.y).matrixTransform(ctm);
        k ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y);
      }
      ctx.fill();
    }
  }
  el.style.transform = was[0];
  el.getBoundingClientRect();   // settle the turn back in before the transition returns, or it animates
  el.style.transition = was[1];
  const px = ctx.getImageData(0, 0, cv.width, cv.height).data, W = cv.width, H = cv.height;
  const pts = [];
  for (let x = -pad; x <= w + pad; x += step) {
    const cx = Math.round((x + pad) * LETTER_RES);
    let top = null;
    // the first inked pixel in the column, and how much of it is covered, so the edge is read
    // finer than the raster: a stair in it would come out as a stair in the snow's slope
    if (cx >= 0 && cx < W && !bareSpans.some(([a, b]) => x >= a && x <= b)) for (let y = 0; y < H; y++) {
      const al = px[(y * W + cx) * 4 + 3];
      if (al > 24) { top = (y + 1 - al / 255) / LETTER_RES - pad; break; }
    }
    pts.push([x, top]);
  }
  return pts;
}

// Which things hold snow right now, each with its box. READ ONLY, and cheap: one box read per
// item and nothing else, because snowCapsStale runs this every time the page changes size.
function holders(doc) {
  const out = [];
  const add = (name, el, kind, extra) => {
    const r = el.getBoundingClientRect();
    if (r.width) out.push({ name, el, kind, r, ...extra });
  };
  for (const sel of BAKED) { const el = doc.querySelector(sel); if (el) add(sel, el, "baked"); }
  // The wordmark's letters, traced where they stand (letterTops), so its snow is laid inside it.
  const h1 = doc.querySelector("header.title h1");
  if (h1) add("wordmark", h1, "letters", { text: true, inside: true });
  // The bead discs, once js/beads.js has spilled the day's handful. Before that the strand holds
  // one placeholder disc, hidden, and snow laid on it hangs in the air over nothing.
  if (doc.querySelector(".di-beads-r svg.is-spilled")) {
    doc.querySelectorAll('.di-beads-r use[href="#bdDisc"]').forEach((u, i) => add("bead" + i, u, "bead"));
  }
  // the print, once the ball has opened
  const print = doc.getElementById("deskPrint");
  if (doc.body.dataset.deskPrint === "out" && print?.firstElementChild && print.offsetWidth) add("print", print, "print");
  // the front page's top edge (its canvas is hidden by CSS whenever another page is up)
  const start = doc.getElementById("screen-start");
  if (start?.classList.contains("active")) add("card", start, "rounded");
  // A button holds snow only where it is drawn as a thing with a top: on a phone the corner
  // links turn into a bar of bare words, and snow on their boxes floats over the paper.
  // Its snow is laid INSIDE it, like the wordmark's, so it rides everything the button does: the
  // swell under the cursor, a corner link sliding along as its neighbour opens out, the jar
  // changing seats when the weather button comes and goes.
  for (const el of doc.querySelectorAll("#settingsGear, #soundGear, #keepsakesGear, #weatherGear, .corner-link")) {
    if (drawn(getComputedStyle(el))) add("btn-" + (el.id || out.length), el, "rounded", { inside: true, first: true, width: restWidth });
  }
  return out;
}

// A corner link is a disc that opens out into a labelled tab under the cursor (the stylesheet
// hides its snow while it is open). Its snow is always the disc's, so a lay that happens to
// run while one is open still measures it shut: as wide as it is tall.
function restWidth(el) {
  return el.matches(".corner-link:is(:hover, :focus-visible)") && matchMedia("(hover: hover)").matches ? el.offsetHeight : el.offsetWidth;
}

export function drawn(cs) {
  const seen = (c) => !/^(transparent|rgba\(.*,\s*0\))$/.test(c);
  return cs.backgroundImage !== "none" || seen(cs.backgroundColor) ||
    (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none" && seen(cs.borderTopColor));
}

// The front page's top edge sits a little under the tagline, closer still on a phone, and a
// drift as deep as the desk props' would bury the bottom of that line. So the edge's pile is
// sized to the room above it, and `ceil` stops any single lump from rising into the type.
function cardRoom(doc, r) {
  // the lowest of the header and what is in it, since the tagline hangs out of the header's box
  const head = doc.querySelector("header.title");
  if (!head) return Infinity;
  let bottom = -Infinity;
  for (const el of [head, ...head.children]) {
    if (el.classList.contains("snowcap")) continue;
    const b = el.getBoundingClientRect();
    if (b.height) bottom = Math.max(bottom, b.bottom);
  }
  return bottom === -Infinity ? Infinity : r.top - bottom - 1.5;
}

function outlines(hs, lines, doc) {
  return hs.map((h) => {
    const { name, el, r } = h;
    if (h.outline) {
      const pts = h.outline(h);
      return pts?.length > 2 ? { name, el, r, depth: h.depth, k: h.k ?? 2, step: h.step ?? STEP, pts } : null;
    }
    if (h.kind === "baked") {
      const ys = lines[name];
      if (!ys) return null;
      const m = ys.length - 1;
      return { name, el, r, depth: h.depth ?? DEPTH[name], k: h.k ?? SCALE[name] ?? 2, step: r.width / m, pts: ys.map((fy, i) => [r.left + (i / m) * r.width, fy < 0 ? null : r.top + (fy / 10000) * r.height]) };
    }
    if (h.kind === "letters") {   // in the element's own pixels: its snow is laid inside it
      const pts = letterTops(el, LETTER_STEP, h.skip ?? ".mast-swash", h.bare ?? ".mast-star, .mast-gild");
      if (!pts) return null;
      // Only the tops of the letters. Below the x-height the topmost ink in a column is a foot
      // or a tail (the h's, the a's) with open sky over it, and snow there reads as a blot
      // halfway down the word.
      const floor = el.offsetHeight * 0.6;
      const k = parseFloat(getComputedStyle(el).fontSize) / 44;
      return { name, el, r, inside: true, size: [el.offsetWidth, el.offsetHeight], lettering: true, depth: (h.depth ?? DEPTH.wordmark) * k, k, rim: 0.24, step: LETTER_STEP,
        pts: pts.map(([x, y]) => [x, y != null && y > floor ? null : y]) };
    }
    if (h.kind === "bead") {
      // The top half of the disc's FACE, found from where the page has put the bead. Not from
      // its box: that takes in the acrylic showing under the face, and it is the box round a
      // disc that has been turned, so a cap fitted to it sat wide of the bead and off to one side.
      const m = el.getScreenCTM?.();
      if (!m) return null;
      const cx = m.e, cy = m.f, rad = BEAD_FACE * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), pts = [];
      for (let x = cx - rad; x <= cx + rad; x += STEP) pts.push([x, cy - Math.sqrt(Math.max(0, rad * rad - (x - cx) ** 2))]);
      return { name, el, r, round: true, depth: DEPTH.bead, k: SCALE.bead, step: STEP, pts };
    }
    if (h.kind === "print") return { name, el, r, depth: DEPTH.print, k: SCALE.print, step: STEP, pts: turnedTop(el, getComputedStyle(el), STEP) };
    const card = name === "card" || h.room, grows = h.grows;
    const ceil = card ? Math.max(0, h.room ? h.room(doc, r) : cardRoom(doc, r)) : Infinity;
    const depth = card ? Math.min(h.depth ?? DEPTH.card, ceil / 1.4) : (h.depth ?? DEPTH.button);
    // laid inside a button it is worked out in the button's own box, as it stands at rest
    const w = h.inside ? (h.width ? h.width(el) : el.offsetWidth) : r.width, ht = h.inside ? el.offsetHeight : r.height;
    const box = h.inside ? { left: 0, top: 0, right: w, width: w, height: ht } : r;
    const rad = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, ht / 2);
    return { name, el, r, depth, ceil, grows, inside: h.inside, size: [w, ht], first: h.first, width: h.width, round: rad > ht / 2 - 1, k: h.k ?? (card ? SCALE.card : SCALE.button), step: STEP, pts: roundedTop(box, rad, STEP) };
  }).filter(Boolean);
}

/* ---------- the caps ----------
   One outline -> the patches of snow that sit on it today. Snow falls straight down, so every
   edge that faces the sky gets the same depth measured DOWN the page, which makes the cap on a
   round top a crescent that wraps it and thins to nothing round the shoulder; it slides off
   what is too steep; it stands no higher than the width under it allows; it does not fill the
   gaps between strokes; and where an edge stops against something taller (a crossbar at its
   stem, the calendar's pad at a ring) it lies up against it instead of thinning away.
   Every length in here is in units of `k`, the size of the thing's features against a stroke
   of a 44px wordmark, so a phone's smaller wordmark wears the same snow, smaller, and a
   cassette wears it larger. */
function caps(outline, g) {
  const { pts, name, k } = outline, h = outline.step, n = pts.length;
  const N1 = noise1(name + ":lump"), N2 = noise1(name + ":fine");
  const D = outline.depth * (0.15 + 0.85 * g), ceil = outline.ceil ?? Infinity;
  // `lettering` is the wordmark's strokes, `round` a disc (a bead, a round button); anything
  // else is a desk thing with long edges, and differs from lettering in three ways below.
  const lettering = !!outline.lettering, round = !!outline.round;
  // What holds it is how steep the edge is, and how steep it may be depends on where it is.
  // Right beside a crest it can be steep (to about 58 degrees once the month has filled in),
  // so the cap on a stem wraps the whole of its rounded top. Once the edge has fallen a pixel
  // or so below that crest it must be gentle (about 43 degrees), which is what stops the wrap
  // running on down the long side of a leaning stroke: with one limit for both, the cap on an
  // i's dot comes out a teardrop, or the cap on a stem a dot on one corner of it. On the 1st
  // both limits are low, and only near-flat tops hold anything.
  // A disc is the exception: its edge steepens evenly all the way round, and the cap that sits
  // on one is a crescent thinning out to both sides, so it holds to one generous limit.
  const cover = clamp((g - 0.04) / 0.5, 0, 1);
  const tNear = round ? 1.1 + 0.6 * cover : 0.7 + 0.9 * cover, tFar = round ? tNear : 0.5 + 0.45 * cover;
  const fall0 = 0.6 * k, fall1 = 1.5 * k, CW = Math.max(1, Math.round((3 * k) / h));
  const y = pts.map((p) => p[1]), J = 2.2 * h, out = [];
  // A step in a desk thing's edge lower than the snow is deep is buried, not a cliff: the snow
  // runs on over it (the hinge on the glasses' arm, a label round the floss). Lettering keeps
  // every step, since a step in a letter is the side of another stroke.
  // A step is one sharp drop with ordinary edge either side of it; a long run of drops is a
  // steep side, and still a cliff.
  // Only a low one, though, however deep the month gets: the hinge's brass knob is a thing of
  // its own, and a drift that swallows it whole reads as a slab dropped across the glasses.
  const drape = lettering ? 0 : Math.min(0.9 * D, 3 * k);
  const cliff = new Uint8Array(n);   // cliff[i]: the edge breaks between column i - 1 and i
  for (let i = 1; i < n;) {
    if (y[i] == null || y[i - 1] == null || Math.abs(y[i] - y[i - 1]) <= J) { i++; continue; }
    let j = i, sum = y[i] - y[i - 1];
    while (j + 1 < n && y[j + 1] != null && Math.abs(y[j + 1] - y[j]) > J && Math.sign(y[j + 1] - y[j]) === Math.sign(sum)) { j++; sum += y[j] - y[j - 1]; }
    if (j - i > 2 || Math.abs(sum) > drape) for (let q = i; q <= j; q++) cliff[q] = 1;
    i = j + 1;
  }
  const S = Math.max(1, Math.round(Math.max(1, k) / h)), VA = Math.max(1, Math.round((2.2 * k) / h));

  const run = (a, b) => {
    const m = b - a + 1;
    // a stroke taller than this one standing right beside it: the snow lies up against it
    const wallL = a > 0 && y[a - 1] != null && y[a - 1] < y[a] - J;
    const wallR = b < n - 1 && y[b + 1] != null && y[b + 1] < y[b] - J;
    // how far it stands over this edge, read a little way along it: the first column of a
    // calendar ring is the foot of its curve, a pixel or two up, and the ring is ten times that
    const reach = Math.max(1, Math.round((3 * k) / h));
    let riseL = 0, riseR = 0;
    if (wallL) for (let q = a - 1; q >= Math.max(0, a - reach) && y[q] != null; q--) riseL = Math.max(riseL, y[a] - y[q]);
    if (wallR) for (let q = b + 1; q <= Math.min(n - 1, b + reach) && y[q] != null; q++) riseR = Math.max(riseR, y[b] - y[q]);
    // a median of three takes what is left of the antialias stair out of the edge
    const ys = Array.from({ length: m }, (_, i) => [y[a + Math.max(0, i - 1)], y[a + i], y[a + Math.min(m - 1, i + 1)]].sort((p, q) => p - q)[1]);
    // the buried steps in this run, and the edge with them taken out, which is what its
    // steepness is read from: a step is not a slope
    // A desk thing gets the generous limit beside a crest only on an edge short enough to be
    // all crest (a calendar ring, the hinge's knob). On a long edge it is what curls the end of
    // a flat drift down round the corner of whatever it lies on.
    const tN = lettering || round ? tNear : tFar + (tNear - tFar) * (1 - smooth(5 * k, 10 * k, (m - 1) * h));
    const steps = [], flat = ys.slice();
    for (let i = 1, off = 0; i < m; i++) {
      const dy = ys[i] - ys[i - 1];
      if (Math.abs(dy) > J) { off += dy; steps.push([i, Math.abs(dy)]); }
      flat[i] = ys[i] - off;
    }
    // (a step three columns wide is three entries here: it is filled as one, by its whole height)
    for (let q = steps.length - 2; q >= 0; q--) if (steps[q + 1][0] - steps[q][0] === 1) steps[q][1] = steps[q + 1][1] = steps[q][1] + steps[q + 1][1];
    let d = ys.map((yy, i) => {
      const x = pts[a + i][0];
      const lo = Math.max(0, i - S), hi = Math.min(m - 1, i + S);
      const slope = Math.abs((flat[hi] - flat[lo]) / Math.max(h, (hi - lo) * h));
      // The gap between two strokes (the dips of the w) has ink well above it on BOTH sides. A
      // crossbar that tilts up away from its stem has that too, by a little, and must not
      // count: it is where snow lies along the bar and up against the stem.
      const yl = y[a + i - VA] ?? yy, yr = y[a + i + VA] ?? yy;
      const valley = smooth(0.8 * k, 1.6 * k, Math.min(yy - yl, yy - yr));
      const lump = 0.8 + 0.3 * N1(x / (8 * k)) + 0.12 * N2(x / (3 * k));
      let crest = flat[i];
      for (let q = Math.max(0, i - CW); q <= Math.min(m - 1, i + CW); q++) if (flat[q] < crest) crest = flat[q];
      const t1 = tN + (tFar - tN) * smooth(fall0, fall1, flat[i] - crest);
      let v = D * (1 - smooth(t1 * 0.5, t1, slope)) * (1 - valley) * lump;
      // An end with open air past it rounds over, wider than it is deep, but never over more
      // than a third of the edge: on a stem's top two long round-overs meet in a point.
      const rho = Math.max(D, 0.8 * k), ax = Math.min(rho * 1.6, (m - 1) * h * 0.3);
      for (const [wall, e] of [[wallL, i * h], [wallR, (m - 1 - i) * h]]) if (!wall && e < ax) v = Math.min(v, rho * Math.sqrt(1 - (1 - e / ax) ** 2));
      return v;
    });
    const blur = (arr, R, ok = () => true) => arr.map((_, i) => {
      let sum = 0, w = 0;
      for (let q = -R; q <= R; q++) { const j = i + q; if (j < 0 || j >= m || !ok(j)) continue; const ww = R + 1 - Math.abs(q); sum += arr[j] * ww; w += ww; }
      return w ? sum / w : arr[i];
    });
    d = blur(d, 2);
    // Snow levels itself: the crown of a pile is a little flatter than what it sits on.
    const top = ys.map((yy, i) => yy - d[i]);
    // (twice over and wider on a desk thing, where the snow is a blanket over labels and
    // hinges and a single pass leaves their corners showing through it)
    const LR = Math.max(2, Math.round((D * (lettering ? 0.6 : 0.8)) / h));
    let topS = blur(top, LR, (j) => d[j] > 0.05);
    if (!lettering) topS = blur(topS, LR, (j) => d[j] > 0.05);
    // Beside a buried step the levelling has to be allowed further, or the step shows through
    // as a step in the snow: it fills the corner under the step and thins over its lip.
    const fill = new Float32Array(m);
    for (const [at, sz] of steps) for (let q = Math.max(0, at - 2 * LR); q < Math.min(m, at + 2 * LR); q++) fill[q] = Math.max(fill[q], sz);
    d = d.map((v, i) => Math.min(ceil, v < 0.05 ? v : clamp(ys[i] - topS[i], v * (fill[i] ? 0.3 : 0.6), v * 1.5 + fill[i])));
    // each patch of it
    // A patch ends where it has thinned to a film, not where it reaches nothing: followed all
    // the way out, the last of it trails down the letter's shoulder as a long white fang.
    // (and on a long edge that steepens slowly, where it has thinned to a fifth of the day's
    // depth: the tail it leaves down the curve of a glasses arm is longer than the arm is wide)
    const thin = lettering ? 0.3 * k : Math.max(0.3 * k, round ? 0.1 * D : Math.min(0.2 * D, 0.7 * k));
    for (let i = 0; i < m;) {
      if (d[i] <= thin) { i++; continue; }
      let j = i;
      while (j + 1 < m && d[j + 1] > thin) j++;
      const W = (j - i) * h;
      let peak = 0;
      for (let q = i; q <= j; q++) peak = Math.max(peak, d[q]);
      // A pile stands no higher than the width under it allows, and it is the whole pile that
      // comes down, not its top that is cut off flat.
      const f = Math.min(1, (0.25 * k + 0.32 * W) / peak), H = peak * f;
      const atL = wallL && i === 0, atR = wallR && j === m - 1;   // lying against a stem
      // Nothing narrower than about half a stroke: on the very tip of a crossbar, or the sliver
      // of the h's shoulder that shows past its stem, a cap that small is a speck.
      if (W >= (lettering ? 2.6 : 4) * k && H >= 0.4 * k) {
        // (a wide cap keeps the taper the slopes gave it, and a deep one rounds over wider:
        // filled out like a small one, the month-end slab on the S ends in a square block)
        const seg = [], er = round ? 0.5 * k : clamp(W * 0.35, 0.5 * k, Math.max(1.4 * k, H * 0.9));
        const root = round ? 1 : 0.6 + 0.4 * smooth(4 * k, 10 * k, W);
        // On a desk thing the end against a taller part is not left square either: its top
        // corner is rounded, so what lies between two calendar rings is a pillow, not a brick.
        // And the part has to stand well over the pile to hold it up at all: against something
        // barely taller than itself (the hinge at the end of the glasses' arm) it rounds off
        // as if nothing were there.
        const cr = lettering ? 0 : Math.min(H * 0.55, W * 0.3);
        const wl = lettering ? +atL : atL ? smooth(1.2, 2, riseL / H) : 0, wr = lettering ? +atR : atR ? smooth(1.2, 2, riseR / H) : 0;
        // An end that stops on a slope rounds over in about its own height and no more: given
        // the third of its width that an end on the flat takes, its depth runs out along the
        // fall and leaves a claw.
        const fallAt = (q0, q1) => Math.abs(flat[Math.min(m - 1, Math.max(0, q1))] - flat[Math.min(m - 1, Math.max(0, q0))]) / Math.max(h, Math.abs(q1 - q0) * h);
        const span = Math.max(1, Math.round((2 * k) / h));
        const nose = (f) => er + (Math.min(er, Math.max(0.5 * k, 0.8 * H)) - er) * smooth(0.2, 0.6, f);
        const erL = lettering || round ? er : nose(fallAt(i, i + span)), erR = lettering || round ? er : nose(fallAt(j - span, j));
        for (let q = i; q <= j; q++) {
          // Rounded over as it comes down: the slopes above leave a small pile a peak, and a
          // peak on an i's dot is a party hat. A root of the profile keeps its height and its
          // foot and fills out the shoulders between them.
          let dd = H * Math.pow(d[q] / peak, root);
          // and each cut end rounds over to the pile's full height, a quarter of an ellipse,
          // unless it is the end lying against a stem
          for (const [wall, e, r] of [[wl, (q - i) * h, erL], [wr, (j - q) * h, erR]]) {
            const free = e < r ? H * Math.sqrt(1 - (1 - e / r) ** 2) : Infinity;
            const held = wall && e < cr ? H - cr + Math.sqrt(cr * cr - (cr - e) ** 2) : Infinity;
            dd = Math.min(dd, wall >= 1 ? held : wall <= 0 ? free : Math.min(dd, held) * wall + Math.min(dd, free) * (1 - wall));
          }
          // (its foot comes back up to the edge at an open end: sunk in there too, it shows
          // on a slope as a white tooth hanging under the tip)
          const toe = lettering ? Infinity : 0.6 * Math.min(wl >= 1 ? Infinity : (q - i) * h, wr >= 1 ? Infinity : (j - q) * h);
          seg.push({ x: pts[a + q][0], y: ys[q], d: dd, o: Math.min(0.8 * k, dd * 0.9, toe) });
        }
        // tucked in against what holds it, so no sliver of the edge shows between the two
        if (!lettering && wl >= 1) seg.unshift({ ...seg[0], x: seg[0].x - 0.8 });
        if (!lettering && wr >= 1) seg.push({ ...seg[seg.length - 1], x: seg[seg.length - 1].x + 0.8 });
        seg.rim = outline.rim ?? 0.32;
        out.push(seg);
      }
      i = j + 1;
    }
  };
  // runs of connected edge: a sheer step between two columns ends one
  for (let i = 0; i < n;) {
    if (y[i] == null) { i++; continue; }
    let j = i;
    while (j + 1 < n && y[j + 1] != null && !cliff[j + 1]) j++;
    if (j - i >= 3) run(i, j);
    i = j + 1;
  }
  return out;
}

// A lettering cap: its foot along the letter's own edge, a hair inside it so no ink shows
// between the two, and its ends where the depth runs out or stops square against a stem. No
// lip past either end, which on a stroke is the ball this model exists to get rid of.
function lunePath(ctx, seg) {
  const n = seg.length;
  ctx.beginPath();
  ctx.moveTo(seg[0].x, seg[0].y + seg[0].o);
  for (let i = 1; i < n; i++) ctx.lineTo(seg[i].x, seg[i].y + seg[i].o);
  ctx.lineTo(seg[n - 1].x, seg[n - 1].y - seg[n - 1].d);
  for (let i = n - 1; i > 0; i--) {
    const p = seg[i], q = seg[i - 1];
    ctx.quadraticCurveTo(p.x, p.y - p.d, (p.x + q.x) / 2, (p.y - p.d + q.y - q.d) / 2);
  }
  ctx.lineTo(seg[0].x, seg[0].y - seg[0].d);
  ctx.closePath();
}

/* ---------- laying it ---------- */

// Where one item's canvas goes. READ ONLY: nothing is written to the page here.
function slotFor(o) {
  // a bead lives inside an SVG, so its snow goes beside the whole strand
  const anchor = o.el instanceof SVGElement ? o.el.closest(".desk-item") : o.el;
  if (!anchor) return null;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const seg of o.segs) for (const p of seg) {
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.y - p.d < minY) minY = p.y - p.d; if (p.y > maxY) maxY = p.y;
  }
  if (minX === Infinity) return null;
  const box = { left: Math.floor(minX - 4), top: Math.floor(minY - 4), right: Math.ceil(maxX + 4), bottom: Math.ceil(maxY + 4) };
  // Laid inside its item, in the item's own pixels: it wears the item's transform with it.
  if (o.inside) return { anchor, inside: true, first: o.first, box, css: `position:absolute;pointer-events:none;left:${box.left - anchor.clientLeft}px;top:${box.top - anchor.clientTop}px;width:${box.right - box.left}px;height:${box.bottom - box.top}px;` };
  const acs = getComputedStyle(anchor), fixed = acs.position === "fixed";
  // the canvas is a positioned sibling, so it is placed against the anchor's containing block
  let off = { x: 0, y: 0 };
  if (!fixed) {
    const op = anchor.offsetParent;
    if (!op || (op === document.body && getComputedStyle(op).position === "static")) off = { x: -scrollX, y: -scrollY };
    else { const r = op.getBoundingClientRect(); off = { x: r.left + op.clientLeft - op.scrollLeft, y: r.top + op.clientTop - op.scrollTop }; }
  }
  return { anchor, box, css: `position:${fixed ? "fixed" : "absolute"};pointer-events:none;left:${box.left - off.x}px;top:${box.top - off.y}px;width:${box.right - box.left}px;height:${box.bottom - box.top}px;${acs.zIndex !== "auto" ? `z-index:${acs.zIndex};` : ""}` };
}

export function clearSnowCaps(doc = document) {
  // and the pictures of them the desk memory lays before the first paint (index.html)
  doc.querySelectorAll("canvas.snowcap, img.snowcap").forEach((c) => c.remove());
  laid = null;
}

/* ---------- keeping it where it landed ----------
   Each canvas is placed once, against where its item stood at that moment, and nothing about a
   canvas follows its item afterwards. Plenty moves an item without a resize event: a scrollbar
   coming or going on a machine whose scrollbars take up room (most of Windows, a Mac with a
   mouse plugged in) shifts everything on the right of the desk by its width; the closed cover
   turning into the open notebook reshapes the front page; the beads are spilled after the snow
   is first laid on a slow load. So the lay remembers what held snow and where each item sat
   against its own canvas, and snowCapsStale says whether any of that has changed since. It only
   reads, so app.js can ask it whenever the page changes size and re-lay only when it says so. */
let laid = null;
const SLACK = 0.5;   // px; half a pixel is the most an item can sit off its snow

export function snowCapsStale(doc = document, find = holders) {
  if (!laid) return false;
  const hs = find(doc);
  if (hs.map((h) => h.name).join() !== laid.names) return true;
  for (const e of laid.items) {
    if (!e.cv.isConnected) return true;
    if (e.inside) { if ((e.width ? e.width(e.el) : e.el.offsetWidth) !== e.w || e.el.offsetHeight !== e.h) return true; continue; }
    const c = e.cv.getBoundingClientRect();
    if (!c.width) continue;   // put away by the stylesheet (the front page behind another page)
    const r = e.el.getBoundingClientRect();
    if (Math.abs(r.left - c.left - e.dx) > SLACK || Math.abs(r.top - c.top - e.dy) > SLACK ||
        Math.abs(r.width - e.w) > SLACK || (e.h != null && Math.abs(r.height - e.h) > SLACK)) return true;
  }
  return false;
}

// Lay the snow for `day` of December (0 clears it). `settle` names items whose snow drifts in
// rather than already being there: the print, the moment the ball opens. `holders` and `lines`
// are the game's desk unless a page brings its own. Returns what each pass cost, which the dev
// panel and the board print.
export function laySnowCaps(day, { settle = [], lines = SNOW_LINES, doc = document, holders: find = holders } = {}) {
  const now = () => performance.now(), t0 = now();
  const g = snowSeason(day);
  const night = doc.documentElement.getAttribute("data-theme") === "dark";
  // at night it is moonlit snow, not paper-white: a step down and a shade cooler
  const SNOW = night ? "#d6dde6" : "#f8fafc", SHADE = night ? "rgba(110,124,145," : "rgba(150,168,192,";
  // Painted at the screen's real density and never under two. A zoomed page reports a pixel
  // ratio of four or five, and that is exactly when the snow is being looked at hardest: capped
  // at two it went soft and stair-stepped on top of drawings that stay sharp at any zoom.
  const res = clamp(window.devicePixelRatio || 1, 2, 6);

  // 1. read
  const jobs = [];
  const hs = g ? find(doc) : [];
  if (g) {
    const all = outlines(hs, lines, doc);
    const beads = all.filter((o) => o.name.startsWith("bead"));
    const groups = all.filter((o) => !o.name.startsWith("bead")).map((o) => [o]);
    if (beads.length) groups.push(beads);   // the beads share one canvas beside their strand
    for (const group of groups) {
      const merged = { ...group[0], name: group[0].name.startsWith("bead") ? "beads" : group[0].name, segs: group.flatMap((o) => caps(o, g)) };
      const slot = slotFor(merged);
      if (slot) jobs.push({ name: merged.name, segs: merged.segs, members: group, ...slot });
    }
  }
  const t1 = now();

  // 2. paint, off the page
  for (const j of jobs) {
    const cv = doc.createElement("canvas");
    cv.className = "snowcap";
    cv.dataset.snowFor = j.name;
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = j.css;
    cv.width = Math.ceil((j.box.right - j.box.left) * res); cv.height = Math.ceil((j.box.bottom - j.box.top) * res);
    const ctx = cv.getContext("2d");
    ctx.setTransform(res, 0, 0, res, -j.box.left * res, -j.box.top * res);
    for (const seg of j.segs) {
      const capPath = lunePath;
      // lifted a hair off what it sits on: its own shape a pixel lower in shadow (a plain
      // offset fill, because a canvas shadowBlur is the slow part of a canvas)
      ctx.save(); ctx.translate(0.3, 1.1); capPath(ctx, seg);
      ctx.fillStyle = "rgba(40,52,70,0.22)"; ctx.fill(); ctx.restore();
      capPath(ctx, seg);
      ctx.fillStyle = SNOW; ctx.fill();
      // the underside in cool shade, the crown edged
      ctx.save(); capPath(ctx, seg); ctx.clip();
      const deep = seg.reduce((m, s) => Math.max(m, s.d), 0);
      for (const [wd, a] of [[Math.min(6, deep * 0.8), 0.22], [Math.min(3, deep * 0.4), 0.3]]) {
        ctx.strokeStyle = SHADE + a + ")"; ctx.lineWidth = Math.max(1, wd);
        ctx.beginPath(); seg.forEach((s, i) => (i ? ctx.lineTo(s.x, s.y + 1) : ctx.moveTo(s.x, s.y + 1))); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = `rgba(112,128,150,${seg.rim ?? 0.32})`; ctx.lineWidth = 0.6;
      ctx.beginPath(); seg.forEach((s, i) => (i ? ctx.lineTo(s.x, s.y - s.d) : ctx.moveTo(s.x, s.y - s.d))); ctx.stroke();
    }
    j.cv = cv;
  }
  const t2 = now();

  // 3. write, all at once
  clearSnowCaps(doc);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const j of jobs) {
    // A button's snow goes in BEFORE it, so the button paints over it: a notification badge
    // on the keepsakes jar stays on top of the snow instead of being buried. The cap sits
    // above the button's rim, so nothing of it is lost. Everything else goes after its item.
    // (and FIRST inside a button, so the count badge on the keepsakes jar stays on top of it)
    if (j.inside) j.first ? j.anchor.prepend(j.cv) : j.anchor.append(j.cv);
    else if (j.name.startsWith("btn-")) j.anchor.before(j.cv); else j.anchor.after(j.cv);
    // A timed animation rather than a style flip on the next frame, so it finishes on the clock
    // even in a tab nobody is looking at and can never be left stuck invisible.
    if (settle.includes(j.name) && !still) j.cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 2600, delay: 500, easing: "ease-in", fill: "backwards" });
  }
  // Where each item stood against its canvas, from the boxes already read: the canvas went in at
  // its box, so nothing has to be read back after the write.
  if (g) laid = {
    names: hs.map((h) => h.name).join(),
    // An item that `grows` (the searcher's page, as results come in) only grows downward, away
    // from its snow, so only its top and width are held to it.
    // Snow laid inside its item moves and turns with it, so only the item's own size can leave
    // it wrong (the font settling): read untransformed, so the lift under the cursor is not a change.
    items: jobs.flatMap((j) => j.members.map((o) => o.inside
      ? { el: o.el, cv: j.cv, inside: true, width: o.width, w: o.size[0], h: o.size[1] }   // read in pass 1: a read here lays the whole page out again
      : { el: o.el, cv: j.cv, dx: o.r.left - j.box.left, dy: o.r.top - j.box.top, w: o.r.width, h: o.grows ? null : o.r.height })),
  };
  return { read: t1 - t0, paint: t2 - t1, write: now() - t2, canvases: jobs.length };
}
