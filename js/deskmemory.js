// The desk memory's writing half. The script just before #startContent in index.html keeps the
// list of parts and lays the copy back down before the first paint; this writes the copy, from the front
// page as it stands. Read that script's comment first: it owns the format.
//
// WHEN. app.js asks for a write (rememberDeskSoon) after anything that changes what the desk
// shows has settled: the snow being laid, the lyric slip, the keepsakes badge, a settings change,
// and as the tab is put away. It writes only when the front page is up and at rest (no page
// turn, no run, not scrolled, nothing mid-animation), which app.js decides, because a copy
// taken mid-turn would be laid back as a frozen frame of the turn.
//
// SIZE. A copy is markup plus a few small pictures: each canvas of snow, and the crushed ball
// cut down to the corner it occupies. Pictures are kept at no more than 3x and as WebP where the
// browser can write it. If storage refuses the whole copy, the pictures go first and the markup
// is tried again; if even that fails, the old copy is dropped so a stale one is never laid.

import { settingsTodayKey } from "./storage.js";

const MAX_RES = 3;

function picture(canvas, sx, sy, sw, sh, scale) {
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(sw * scale));
  out.height = Math.max(1, Math.round(sh * scale));
  out.getContext("2d").drawImage(canvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
  const webp = out.toDataURL("image/webp", 0.9);
  return webp.startsWith("data:image/webp") ? webp : out.toDataURL("image/png");
}

// A selector the restorer can find this element by again: its id, the one class list that names
// it alone on the page, or failing both its place under a parent that can be found that way
// (the wordmark's <h1> is "header.title > h1:nth-of-type(1)").
function locate(el, depth = 0) {
  if (!el || el === document.body || depth > 3) return null;
  if (el.id) return "#" + CSS.escape(el.id);
  const tag = el.tagName.toLowerCase();
  const sel = tag + [...el.classList].map((c) => "." + CSS.escape(c)).join("");
  if (el.classList.length && document.querySelectorAll(sel).length === 1) return sel;
  const up = locate(el.parentElement, depth + 1);
  if (!up) return null;
  const nth = [...el.parentElement.children].filter((c) => c.tagName === el.tagName).indexOf(el) + 1;
  const path = `${up} > ${tag}:nth-of-type(${nth})`;
  return document.querySelector(path) === el ? path : null;
}

function snowPictures() {
  const out = [];
  for (const cv of document.querySelectorAll("canvas.snowcap")) {
    if (!cv.width || !cv.height || !cv.isConnected) continue;
    const name = cv.dataset.snowFor || "";
    let how, anchor;
    if (name === "wordmark" || name.startsWith("btn-")) {
      anchor = cv.parentElement;
      how = cv === anchor.firstElementChild ? "prepend" : "append";
    } else {
      anchor = cv.previousElementSibling;
      how = "after";
    }
    const at = anchor && locate(anchor);
    if (!at) continue;
    const k = cv.width / (parseFloat(cv.style.width) || cv.width);   // canvas pixels per CSS pixel
    out.push({ at, how, css: cv.style.cssText, src: picture(cv, 0, 0, cv.width, cv.height, Math.min(k, MAX_RES) / k) });
  }
  return out;
}

// The crushed ball's canvas is the size of the whole opening it can play, and the ball is a
// small corner of it: keep that corner.
function sheetPicture(cv) {
  const ball = document.getElementById("deskBall");
  if (!ball || !cv.width) return null;
  const c = cv.getBoundingClientRect(), b = ball.getBoundingClientRect();
  if (!c.width || !b.width) return null;
  const pad = 40;
  const x = Math.max(0, Math.floor(b.left - c.left - pad)), y = Math.max(0, Math.floor(b.top - c.top - pad));
  const w = Math.min(c.width - x, Math.ceil(b.width + pad * 2)), h = Math.min(c.height - y, Math.ceil(b.height + pad * 2));
  if (w <= 0 || h <= 0) return null;
  const k = cv.width / c.width;   // canvas pixels per CSS pixel
  return { src: picture(cv, x * k, y * k, w * k, h * k, Math.min(k, MAX_RES) / k), x, y, w, h };
}

function strip(el) {
  const copy = el.cloneNode(true);
  copy.querySelectorAll(".snowcap").forEach((n) => n.remove());
  return copy.outerHTML;
}

// fresh: { selector: () => html } for a part whose next load should not repeat this one (the
// coffee's raft of bubbles, which is a new gathering on every load).
// undated: { selector: { attribute: value } } for a "keep" part whose attribute is dated today
// (the masthead's ink on a release day): the value it goes back to on any other day, laid when
// the copy is read on a later day.
export function rememberDesk({ fresh = {}, undated = {} } = {}) {
  const boot = window.__deskBoot;
  if (!boot) return "no boot";
  const memo = { v: 1, view: boot.view(), day: settingsTodayKey(), parts: [], snow: snowPictures() };
  boot.parts.forEach(([sel, kind, tier, ready], i) => {
    const el = document.querySelector(sel);
    // Nothing on a desk too narrow to be shown is worth keeping: the copy is only ever laid back
    // at this same window size.
    if (!el || (el.closest?.(".desk-items") && !el.checkVisibility?.())) return;
    const part = { sel };
    if (kind === "attrs") {
      part.attrs = {};
      for (const name of ready.split(" ")) part.attrs[name] = el.getAttribute(name);
      const plain = tier === "keep" && undated[sel];
      if (plain) {
        part.plain = {};
        for (const name of Object.keys(plain)) if (name in part.attrs) part.plain[name] = plain[name];
      }
    } else if (kind === "props") {
      part.props = {};
      for (const name of ready.split(" ")) part.props[name] = el.style.getPropertyValue(name) || null;
    } else {
      // A drawing laid back whole carries the hash of the markup it replaces, so a copy made
      // against an older index.html is never laid over a newer one. A canvas's picture lies
      // behind the canvas and replaces nothing.
      const base = boot.base[sel];
      if (!base && kind !== "sheet") return;
      part.base = base;
      if (fresh[sel]) {
        part.html = fresh[sel]();
        if (!part.html) return;
      } else {
        if (ready && !document.querySelector(ready)) return;
        if (kind === "outer") part.html = strip(el);
        else if (kind === "add") {
          const added = el.querySelector(":scope > .cover-stickers");
          if (!added) return;
          part.html = strip(added);
          // the die cut and the holo finish the stickers are drawn through
          part.body = ["stickCut", "stickHolo"].map((id) => document.getElementById(id)?.closest("svg")?.outerHTML || "").join("");
        } else if (kind === "sheet") {
          const pic = sheetPicture(el);
          if (!pic) return;
          Object.assign(part, pic);
        }
      }
    }
    memo.parts[i] = part;
  });
  const write = (m) => { localStorage.setItem(boot.KEY, JSON.stringify(m)); return true; };
  try { return write(memo) && "saved"; } catch (e) {}
  memo.snow = [];
  memo.parts = memo.parts.map((p) => (p && p.src ? null : p));
  try { return write(memo) && "saved without pictures"; } catch (e) {}
  try { localStorage.removeItem(boot.KEY); } catch (e) {}
  return "too big";
}
