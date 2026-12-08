"use strict";

/* Swift to the Song Association - the December snow that falls past the desk.
 *
 * A full-viewport canvas of drifting flakes, decorative only, shared by the game and the
 * searcher so the two pages snow alike. This module only draws: whether it should be snowing
 * at all (December in the player's time zone, seasonal effects on, motion allowed) is each
 * page's own call, passed in as `active` and asked again every frame, so the snow stops on the
 * frame the answer turns.
 *
 * Depth is faked per flake (size, speed, opacity), so nearer flakes fall faster and brighter.
 * The count scales with the window's area, capped for performance.
 */

let raf = null, flakes = [], canvas = null, ctx = null, last = 0, resizeT = null, resizeBound = false, isActive = () => false;

function size() {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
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
  if (!isActive() || !ctx) { stopSnowfall(); return; }
  const w = window.innerWidth, h = window.innerHeight;
  let dt = last ? (ts - last) / 1000 : 0.016;
  last = ts;
  if (dt > 0.05) dt = 0.05;   // clamp big jumps from a throttled/backgrounded tab
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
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

// Start the snow on `el` (the page's own fixed canvas). `active` is asked every frame.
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
