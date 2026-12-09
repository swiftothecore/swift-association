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
 * COST. This is the whole of what runs: one box read per item, a few hundred path segments
 * painted into small detached canvases, and one batch of inserts. A few milliseconds, and only
 * when something changes (the date, the setting, the theme, a resize, the front page coming
 * back, the ball opening). Nothing runs on any frame, there are no timers and no listeners.
 * The three passes (read every box, paint off the page, write in one go) are deliberate: one
 * write between two reads makes the browser lay this whole page out again, and that is what
 * once made it cost a second.
 *
 * OUTLINES. The props' outlines are traced offline from their painted pixels and live in
 * js/snowlines.js, relative to each prop's box; the props are fixed drawings at fixed turns
 * that only ever scale, so the points hold at any size. Retrace them when a prop's drawing
 * changes: scripts/art/snow/ (board.html?bake, then write-lines.py). The beads are not
 * traced, because their letters and on some days their count change, so each disc is placed
 * from its own box. The print and the buttons are plain shapes worked out from their boxes.
 * The wordmark is NOT traced offline: its letters are drawn again off the page, each where
 * the browser laid it, and the snow sits on that (letterTops). A baked trace of it was one
 * rendering frozen, and it sat wrong on every other: the leaf that replaces the star once
 * the gold is perfected, another browser's hinting, the fallback face.
 *
 * STACKING. Each item's snow is its own canvas, inserted straight after the item so it stacks
 * with it: a prop half under the notebook keeps its snow under the notebook too. Buttons are
 * the exception: their snow goes just before them, so a badge on a button stays on top. The
 * wordmark is the other: its snow goes INSIDE it, in its own unturned pixels, so it wears the
 * wordmark's tilt and rides the lift it gives under the cursor on a sub-page.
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
  wordmark: 6.5, print: 11, card: 15, bead: 4.5, button: 6 };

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
// every character is drawn again off the page where the browser laid it, along with any small
// drawn mark among the letters, and each column's topmost inked pixel is the edge. `skip`
// names drawn marks left out of the outline (the underline), and `bare` names marks too small
// to hold snow, whose columns stay bare all the way down: snow on the star's arms is two
// white lumps stuck to it, and snow on the stem under it reads as having slid off the star. The turn is lifted for the reading and put straight back, all inside one task, so
// nothing is ever painted without it: read through the turn instead, a character's box comes
// back as the box round its turned box, and the letters drifted off their snow by a pixel.
const LETTER_RES = 3;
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
    const isBare = bare && svg.matches(bare);
    for (const shape of svg.querySelectorAll("path, polygon")) {
      const ctm = shape.getScreenCTM(), len = shape.getTotalLength?.();
      if (!ctm || !len) continue;
      ctx.beginPath();
      let lo = Infinity, hi = -Infinity;
      for (let k = 0; k <= 48; k++) {
        const q = shape.getPointAtLength((len * k) / 48), v = new DOMPoint(q.x, q.y).matrixTransform(ctm);
        k ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y);
        lo = Math.min(lo, v.x - L); hi = Math.max(hi, v.x - L);
      }
      if (isBare) bareSpans.push([lo - 0.5, hi + 0.5]); else ctx.fill();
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
    if (cx >= 0 && cx < W && !bareSpans.some(([a, b]) => x >= a && x <= b)) for (let y = 0; y < H; y++) if (px[(y * W + cx) * 4 + 3] > 127) { top = y / LETTER_RES - pad; break; }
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
  if (start?.classList.contains("active")) add("card", start, "rounded", { step: 2 });
  // A button holds snow only where it is drawn as a thing with a top: on a phone the corner
  // links turn into a bar of bare words, and snow on their boxes floats over the paper.
  for (const el of doc.querySelectorAll("#settingsGear, #soundGear, #keepsakesGear, #weatherGear, .corner-link")) {
    if (drawn(getComputedStyle(el))) add("btn-" + (el.id || out.length), el, "rounded", { step: 1 });
  }
  return out;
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
      return pts?.length > 2 ? { name, el, r, depth: h.depth, step: h.step || 2, pts } : null;
    }
    if (h.kind === "baked") {
      const pts = lines[name];
      if (!pts) return null;
      const step = Math.max(0.5, (pts[1][0] - pts[0][0]) * r.width);
      return { name, el, r, depth: h.depth ?? DEPTH[name], step, text: h.text, pts: pts.map(([fx, fy]) => [r.left + fx * r.width, fy == null ? null : r.top + fy * r.height]) };
    }
    if (h.kind === "letters") {   // in the element's own pixels: its snow is laid inside it
      const pts = letterTops(el, 0.75, ".mast-swash", ".mast-star, .mast-gild");
      if (!pts) return null;
      // Only the tops of the letters. Below the x-height the topmost ink in a column is a foot
      // or a tail (the h's, the a's) with open sky over it, and a lump of snow there reads as a
      // blot halfway down the word. The lip past each end stays short for the same reason as
      // minRun: on a stroke this thin a long one is a ball.
      const em = parseFloat(getComputedStyle(el).fontSize), floor = el.offsetHeight * 0.6;
      return { name, el, r, inside: true, depth: h.depth ?? DEPTH[name], step: 0.75, text: h.text,
        minRun: em * 0.055, lip: 1, pts: pts.map(([x, y]) => [x, y != null && y > floor ? null : y]) };
    }
    if (h.kind === "bead") {   // each the top half of its own box
      const rx = r.width / 2, ry = r.height / 2, cx = r.left + rx, cy = r.top + ry, pts = [];
      for (let x = r.left; x <= r.right; x += 1) { const k = (x - cx) / rx; pts.push([x, cy - ry * Math.sqrt(Math.max(0, 1 - k * k))]); }
      return { name, el, r, depth: DEPTH.bead, step: 1, pts };
    }
    if (h.kind === "print") return { name, el, r, depth: DEPTH.print, step: 2, pts: turnedTop(el, getComputedStyle(el), 2) };
    const card = name === "card" || h.room, grows = h.grows;
    const ceil = card ? Math.max(0, h.room ? h.room(doc, r) : cardRoom(doc, r)) : Infinity;
    const depth = card ? Math.min(h.depth ?? DEPTH.card, ceil / 1.4) : (h.depth ?? DEPTH.button);
    return { name, el, r, depth, ceil, grows, step: h.step, pts: roundedTop(r, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h.step) };
  }).filter(Boolean);
}

/* ---------- the caps ---------- */

// One outline -> the patches of snow that sit on it today.
function caps(outline, g) {
  const { pts, depth, name, text } = outline, step = outline.step || 2;
  const N1 = noise1(name + ":lump"), N2 = noise1(name + ":fine"), NC = noise1(name + ":cover");
  const D = depth * (0.15 + 0.85 * g);
  // runs of connected edge: a sheer drop ends a run, since snow does not cling to a cliff
  const runs = [];
  let run = [];
  for (const p of pts) {
    const q = run[run.length - 1];
    if (p[1] == null || (q && Math.abs(p[1] - q[1]) > step * 2.2)) { if (run.length > 2) runs.push(run); run = p[1] == null ? [] : [p]; continue; }
    run.push(p);
  }
  if (run.length > 2) runs.push(run);

  const out = [];
  // `minRun`: a patch narrower than this is not laid. On lettering that is anything narrower
  // than a stroke, the tip of a crossbar or an arm of the star: snow there rounds into a ball
  // stuck to the end of the letter rather than lying along it.
  const minRun = outline.minRun || 0, lip = outline.lip ?? 3;
  const keep = (seg) => {
    if (seg.length < 2 && seg[0].d <= 0.8) return;
    const x0 = seg[0].x, x1 = seg[seg.length - 1].x;
    if (x1 - x0 < minRun) return;
    // A pile on a narrow ridge is only as high as its width lets it stand: on lettering each
    // patch is held under a low dome across its whole width, so a stroke's top wears a bead of
    // snow like icing, not a ball taller than the stroke is wide (or, held under straight
    // slopes from each end, a pointed hat).
    if (text) {
      const mid = (x0 + x1) / 2, half = (x1 - x0) / 2 + lip, H = 0.6 + 0.28 * (x1 - x0);
      for (const p of seg) p.d = Math.min(p.d, H * Math.sqrt(Math.max(0, 1 - ((p.x - mid) / half) ** 2)));
    }
    seg.lip = lip; out.push(seg);
  };
  // On the 1st only the luckiest flat spots hold grains; by mid-month it has joined up.
  const cover = clamp((g - 0.04) / 0.5, 0, 1), thr = 1 - cover;
  for (let r of runs) {
    // a median of three takes the antialias stair out of the edge
    r = r.map((p, i) => [p[0], [r[Math.max(0, i - 1)][1], p[1], r[Math.min(r.length - 1, i + 1)][1]].sort((a, b) => a - b)[1]]);
    const n = r.length;
    // steep edges shed it
    const hold = r.map((p, i) => {
      const a = r[Math.max(0, i - 2)], b = r[Math.min(n - 1, i + 2)];
      return clamp(1 - (Math.abs((b[1] - a[1]) / Math.max(1, b[0] - a[0])) - 0.3) / 0.9, 0, 1);
    });
    // and it bridges small bumps
    const H2 = hold.map((_, i) => { let s = 0, w = 0; for (let k = -3; k <= 3; k++) { const j = i + k; if (j < 0 || j >= n) continue; const ww = 4 - Math.abs(k); s += hold[j] * ww; w += ww; } return s / w; });
    const runLen = r[n - 1][0] - r[0][0];
    let d = r.map(([x], i) => {
      const c = NC(x / 22) * 0.75 + N2(x / 6 + 40) * 0.25;
      const m = cover >= 1 ? 1 : smooth(thr - 0.09, thr + 0.09, c * (0.55 + 0.45 * H2[i]) + (cover > 0.85 ? 0.3 : 0));
      const lump = 0.62 + 0.55 * N1(x / (text ? 7 : 16)) + 0.18 * N2(x / 3.5);
      const e = Math.min(x - r[0][0], r[n - 1][0] - x);   // ends round off rather than stop dead
      return D * H2[i] * m * lump * smooth(-D * 0.35, Math.min(D * (text ? 0.7 : 1.5), runLen / 2), e);
    });
    d = d.map((_, i) => { let s = 0, w = 0; for (let k = -2; k <= 2; k++) { const j = i + k; if (j < 0 || j >= n) continue; const ww = 3 - Math.abs(k); s += d[j] * ww; w += ww; } return s / w; });
    // Snow levels itself: the crown of a pile is rounder and flatter than what it sits on, so
    // the top line is smoothed wider than the outline and the depth read back from it. Without
    // this every rounded letter wears a pointed hat.
    const top = r.map((p, i) => p[1] - d[i]);
    const R = Math.max(2, Math.round((D * (text ? 0.9 : 1.2)) / step));
    const topS = top.map((_, i) => {
      let s = 0, w = 0;
      for (let k = -R; k <= R; k++) { const j = i + k; if (j < 0 || j >= n || d[j] < 0.2) continue; const ww = R + 1 - Math.abs(k); s += top[j] * ww; w += ww; }
      return w ? s / w : top[i];
    });
    d = d.map((v, i) => Math.min(outline.ceil ?? Infinity, v < 0.2 ? v : clamp(r[i][1] - topS[i], v * 0.55, v * 1.5)));
    // Lettering's ends are rounded, and the smoothing above lets a cap run on down the curve of
    // a crossbar's end or a slanted ascender's side, where it hangs off the letter like a drip.
    // On lettering it thins away to nothing as the edge steepens, gone by about 55 degrees, so
    // a cap tapers off over a shoulder instead of hanging off it (a hard stop left square caps).
    if (text) d = d.map((v, i) => {
      const a = r[Math.max(0, i - 2)], b = r[Math.min(n - 1, i + 2)];
      return v * (1 - smooth(0.5, 1.4, Math.abs((b[1] - a[1]) / Math.max(0.5, b[0] - a[0]))));
    });
    let seg = [];
    for (let i = 0; i < n; i++) {
      if (d[i] > 0.35) seg.push({ x: r[i][0], y: r[i][1], d: d[i] });
      else if (seg.length) { keep(seg); seg = []; }
    }
    if (seg.length) keep(seg);
  }
  return out;
}

function capPath(ctx, seg) {
  const a = seg[0], b = seg[seg.length - 1], L = seg.lip ?? 3;
  ctx.beginPath();
  ctx.moveTo(a.x - Math.min(a.d * 0.5, L * 2 / 3), a.y + 0.9);
  for (const s of seg) ctx.lineTo(s.x, s.y + 0.9);
  ctx.quadraticCurveTo(b.x + Math.min(b.d * 0.7, L), b.y, b.x, b.y - b.d);   // a rounded lip past each end
  for (let i = seg.length - 1; i > 0; i--) {
    const p = seg[i], q = seg[i - 1];
    ctx.quadraticCurveTo(p.x, p.y - p.d, (p.x + q.x) / 2, (p.y - p.d + q.y - q.d) / 2);
  }
  ctx.lineTo(a.x, a.y - a.d);
  ctx.quadraticCurveTo(a.x - Math.min(a.d * 0.7, L), a.y, a.x - Math.min(a.d * 0.5, L * 2 / 3), a.y + 0.9);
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
  if (o.inside) return { anchor, inside: true, box, css: `position:absolute;pointer-events:none;left:${box.left - anchor.clientLeft}px;top:${box.top - anchor.clientTop}px;width:${box.right - box.left}px;height:${box.bottom - box.top}px;` };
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
  doc.querySelectorAll("canvas.snowcap").forEach((c) => c.remove());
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
    if (e.inside) { if (e.el.offsetWidth !== e.w || e.el.offsetHeight !== e.h) return true; continue; }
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
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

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
    cv.width = Math.ceil((j.box.right - j.box.left) * dpr); cv.height = Math.ceil((j.box.bottom - j.box.top) * dpr);
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, -j.box.left * dpr, -j.box.top * dpr);
    for (const seg of j.segs) {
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
      ctx.strokeStyle = "rgba(112,128,150,0.32)"; ctx.lineWidth = 0.6;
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
    if (j.inside) j.anchor.append(j.cv);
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
      ? { el: o.el, cv: j.cv, inside: true, w: o.el.offsetWidth, h: o.el.offsetHeight }
      : { el: o.el, cv: j.cv, dx: o.r.left - j.box.left, dy: o.r.top - j.box.top, w: o.r.width, h: o.grows ? null : o.r.height })),
  };
  return { read: t1 - t0, paint: t2 - t1, write: now() - t2, canvases: jobs.length };
}
