"use strict";

/* Swift to the Song Association - the December snow that falls past the desk.
 *
 * A full-viewport canvas of drifting flakes, decorative only, shared by the game and the
 * searcher so the two pages snow alike. This module only draws: whether it should be snowing
 * at all (December in the player's time zone, seasonal effects on, motion allowed) is each
 * page's own call, passed in as `active` and asked again once a second, so the snow stops
 * within a second of the answer turning. Not every frame: the answer reads the date, and asking
 * it sixty or a hundred and twenty times a second was most of what the snow cost outside the
 * drawing itself. A switch the player flips stops the snow at once through stopSnowfall.
 *
 * Depth is faked per flake (size, speed, opacity), so nearer flakes fall faster and brighter.
 * The count scales with the window's area, capped for performance.
 */

let raf = null, flakes = [], canvas = null, ctx = null, last = 0, resizeT = null, resizeBound = false, isActive = () => false;
let askedAt = 0;   // when `active` was last asked; it is asked once a second, not every frame
const ASK_EVERY_MS = 1000;
// A phone draws every other frame. The flakes drift a pixel or less between frames either way, and
// a full-screen canvas redrawn at the display's own rate, up to 120 times a second, is what warms
// a phone left on the front page. The slack keeps a 60Hz frame that lands early from being skipped.
let viewW = 0, viewH = 0;   // the window as size() last saw it: asking it every frame made the page lay itself out first
const FRAME_MS = window.matchMedia("(pointer: coarse)").matches ? 30 : 0;

function size() {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // A phone's toolbar folding away changes the height and nothing else, over and over as the page
  // is scrolled. The canvas grows to the tallest window seen at this width and stays there, held
  // at its own size so the flakes never stretch, instead of being thrown away each time.
  const w = viewW = window.innerWidth, wide = Math.max(1, Math.round(w * dpr));
  viewH = window.innerHeight;
  const had = parseFloat(canvas.style.height) || 0;
  if (canvas.width === wide && had >= viewH) return;
  const h = canvas.width === wide ? Math.max(viewH, had) : viewH;
  canvas.width = wide;
  canvas.height = Math.max(1, Math.round(h * dpr));
  canvas.style.height = h + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const target = Math.min(150, Math.round((w * h) / 13000));
  if (flakes.length > target) flakes.length = target;
  while (flakes.length < target) {
    const d = Math.random();
    flakes.push({ x: Math.random() * w, y: Math.random() * h,
      r: 0.8 + d * 2.6, sp: 8 + d * 26, dr: 0.3 + d * 0.7,
      ph: Math.random() * 6.2832, o: 0.3 + d * 0.55 });
  }
}

function frame(ts) {
  if (!ctx) { stopSnowfall(); return; }
  if (last && ts - last < FRAME_MS) { raf = requestAnimationFrame(frame); return; }
  if (ts - askedAt >= ASK_EVERY_MS || ts < askedAt) {
    askedAt = ts;
    if (!isActive()) { stopSnowfall(); return; }
  }
  const w = viewW, h = viewH;
  let dt = last ? (ts - last) / 1000 : 0.016;
  last = ts;
  if (dt > 0.05) dt = 0.05;   // clamp big jumps from a throttled/backgrounded tab
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = document.documentElement.getAttribute("data-theme") === "dark" ? "#b0b9c5" : "#ffffff";   // the settled snow's own color (js/snowcap.js)
  for (const f of flakes) {
    f.y += f.sp * dt;
    f.x += Math.sin(ts / 1000 + f.ph) * 13 * f.dr * dt;   // gentle lateral sway
    if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
    if (f.x > w + 4) f.x = -4; else if (f.x < -4) f.x = w + 4;
    ctx.globalAlpha = f.o;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  raf = requestAnimationFrame(frame);
}

// Start the snow on `el` (the page's own fixed canvas). `active` is asked once a second.
// Returns false when there is no canvas to draw on.
export function startSnowfall(el, active) {
  if (!el) return false;
  if (canvas !== el) { canvas = el; ctx = el.getContext("2d"); }
  isActive = active;
  if (!resizeBound) {
    window.addEventListener("resize", () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => { if (raf) size(); }, 150);
    });
    resizeBound = true;
  }
  size();
  canvas.style.display = "block";
  last = 0;
  askedAt = 0;
  if (!raf) raf = requestAnimationFrame(frame);
  return true;
}

export function stopSnowfall() {
  if (raf) { cancelAnimationFrame(raf); raf = null; }
  if (canvas) {
    ctx && ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.style.display = "none";
  }
}
