"use strict";

/* Swift to the Lyric - December on the searcher's desk.
 *
 * The same snow as the game's, from the same two modules: js/snowfall.js for what is falling
 * past the desk and js/snowcap.js for what has settled on it, a little more each day of the
 * month. This file only says where it lands on THIS desk, and when.
 *
 * SWITCHES. The game's own, read from the shared settings object, because the searcher has no
 * settings and is not getting any: seasonal effects (the falling snow, also the weather button
 * on the game's desk), settled snow, reduce motion (falling only; nothing settled moves) and the
 * time zone that decides when it is December. Changed in the game in another tab, they turn
 * this page too.
 *
 * WHAT HOLDS IT. The magnifier's ring, the masthead's letters, the back-to-the-game tab, the
 * paper's top edge, the hang tag's top and the index journal's cover. Never anything on the
 * paper, never the tag's string, and never the journal's album flags, which come and go with
 * every search and are buttons you press. The magnifier is traced offline (search/snowlines.js,
 * from scripts/art/snow/search-bake.html) and the masthead live, where it stands, like the
 * game's wordmark (js/snowcap.js, letterTops); the rest are plain shapes worked out from their
 * boxes, the tag's from its clipped corners because it is drawn fresh
 * each day and grows taller for a long line.
 *
 * WHEN. Laid when something changes, never on a frame: the page loading, the day turning, a
 * setting or the theme changing, a resize, and anything it sits on moving or changing size (the
 * tag being drawn, the journal growing flags and re-centring). A ResizeObserver hears the page
 * change and asks snowCapsStale, which only reads, and the snow is laid again only if something
 * has actually come out from under it. The paper growing as results come in is not that.
 */

import { laySnowCaps, clearSnowCaps, snowCapsStale, roomUnder, turnedTop, roundedTop, drawn } from "../js/snowcap.js";
import { startSnowfall, stopSnowfall } from "../js/snowfall.js";
import { dayKeyIn, TAG_CUT } from "../js/lyricday.js";
import { SETTINGS_KEY } from "../js/config.js";
import { SEARCH_SNOW_LINES } from "./snowlines.js";

const STEP = 0.5;   // px between the points of an outline worked out here

function readSettings() {
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; }
  catch (_) { return {}; }
}
let settings = readSettings();
const today = () => dayKeyIn(settings.timezone);
// the boot script in index.html keeps this live, from the setting and the system's own switch
const motionReduced = () => document.documentElement.dataset.reduceMotion === "on";
const falling = () => settings.seasonalEffects !== false && today().slice(5, 7) === "12" && !motionReduced();
function settledDay() {
  if (settings.settledSnow === false) return 0;
  const key = today();
  return key.slice(5, 7) === "12" ? +key.slice(8, 10) : 0;
}

/* ---------- what holds it ---------- */

// The hang tag's top edge: its two clipped corners and the flat between them, under the tag's
// own turn. The rest of the outline is the box's sides, which never face up.
function tagTop(h) {
  const el = h.el, w = el.offsetWidth, ht = el.offsetHeight;
  return turnedTop(el, getComputedStyle(el), STEP, [[0, TAG_CUT], [TAG_CUT, 0], [w - TAG_CUT, 0], [w, TAG_CUT], [w, ht], [0, ht]]);
}

// The index journal on the right edge (.sx-rail, drawn by its two pseudo-elements in
// search.css): the cloth cover's top, rounded at its fore-edge corner, and a step lower and
// further in, the top of the page block peeking out from under it. Both run on past the
// screen's edge, so their snow does too, instead of rounding off where the window ends. The
// rail clips them at its own left side, and with no album flags out it is barely wider than
// the cover, so the page block only shows (and only holds snow) while a search has it open.
function journalTop(h) {
  const { r } = h;
  const coverL = r.right - 30, blockL = r.right - 46;
  const cover = roundedTop({ left: coverL, right: r.right + 14, top: r.top, width: 44, height: r.height }, 10, STEP);
  const block = roundedTop({ left: blockL, right: r.right + 6, top: r.top + 13, width: 52, height: r.height - 26 }, 3, STEP);
  return [...block.filter(([x]) => x < coverL), ...cover].filter(([x]) => x >= r.left);
}

// The room above the paper's top edge: down from the lowest of the header and what hangs out of
// it (the back tab sits above the paper's left end), so a drift never buries the masthead.
const headerRoom = (doc, r) => roomUnder(doc.querySelector(".sx-top"), r);

// READ ONLY, and cheap: one box read per item, because snowCapsStale runs it whenever the page
// changes size. Anything display:none (the desk and the journal below 1280) reads as no width
// and holds nothing.
function holders(doc) {
  const out = [];
  const add = (name, el, kind, extra) => {
    const r = el.getBoundingClientRect();
    if (r.width) out.push({ name, el, kind, r, ...extra });
  };
  const loupe = doc.querySelector(".dx-loupe");
  if (loupe) add("sx-loupe", loupe, "baked", { depth: 12 });
  // The lettering is traced where it stands, in whichever face it came up in, and its snow is
  // laid inside it (js/snowcap.js, letterTops and letterCaps). The loupe over the i holds none.
  const h1 = doc.querySelector(".sx-title");
  if (h1) add("sx-title", h1, "letters", { inside: true, bare: ".mast-loupe, .mast-hat" });
  const back = doc.querySelector(".sx-back");
  if (back && drawn(getComputedStyle(back))) add("btn-back", back, "rounded");
  const page = doc.querySelector(".sx-page");
  if (page) add("sx-page", page, "rounded", { depth: 15, room: headerRoom, grows: true });
  const tag = doc.querySelector(".dx-lyric");
  if (tag?.firstElementChild) add("sx-tag", tag, "tag", { depth: 11, step: STEP, outline: tagTop });
  const rail = doc.querySelector(".sx-rail");
  if (rail) add("sx-journal", rail, "journal", { depth: 10, step: STEP, outline: journalTop });
  return out;
}

/* ---------- when ---------- */

let pending = false, laidFor = "";
function laySettled() {
  if (pending) return;
  pending = true;
  document.fonts.ready.then(() => setTimeout(() => {
    pending = false;
    const day = settledDay();
    if (day) laySnowCaps(day, { holders, lines: SEARCH_SNOW_LINES }); else clearSnowCaps();
  }, 0));
}

function refresh() {
  settings = readSettings();
  if (falling()) startSnowfall(document.getElementById("snowfall"), falling); else stopSnowfall();
  laidFor = today();
  // Christmas Day's hat on the masthead's S, as on the game's (paintTitleHat in js/app.js). On
  // before the snow is laid, which keeps clear of it.
  document.documentElement.toggleAttribute("data-mast-hat", laidFor.slice(5) === "12-25");
  laySettled();
}

// Lay a given day of December's snow, for the board that checks it
// (scripts/art/snow/search-board.html). The next change re-lays today's.
export function laySnowDay(day) {
  return laySnowCaps(day, { holders, lines: SEARCH_SNOW_LINES });
}

let resizeT = null;
export function initSnow() {
  refresh();
  window.addEventListener("storage", (e) => { if (!e.key || e.key === SETTINGS_KEY) refresh(); });
  // a page kept whole and come back to heard none of those
  window.addEventListener("pageshow", (e) => { if (e.persisted) refresh(); });
  // the theme (night snow is a cooler, dimmer white) and reduce motion, both kept by the boot script
  new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-reduce-motion"] });
  // the day can turn under an open page
  const turn = () => { if (today() !== laidFor) refresh(); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) turn(); });
  window.addEventListener("focus", turn);
  setInterval(turn, 60000);
  // only a new width: a phone's toolbar folding is a resize too, and moves nothing the snow sits on
  let laidWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    if (window.innerWidth === laidWidth) return;
    laidWidth = window.innerWidth;
    clearTimeout(resizeT); resizeT = setTimeout(laySettled, 200);
  });
  if ("ResizeObserver" in window) {
    const check = () => { if (!pending && snowCapsStale(document, holders)) laySettled(); };
    const ro = new ResizeObserver(check);
    for (const sel of ["html", ".sx-page", ".sx-title", ".dx-lyric", ".sx-rail"]) {
      const el = document.querySelector(sel);
      if (el) ro.observe(el);
    }
  }
}
