// Getting about in the Songbook: the jump to an album, the arrow keys, and what a phone has open.
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";

// A book of albums standing one screen apart, with `folded` naming the finished ones while only the missing show.
function book({ albums = ["Red", "Lover", "Midnights"], folded = [], phone = false, songs = ["Daylight", "Cruel Summer"], tall = 40 } = {}) {
  const env = { songbookTab: "songs", sbGuest: null, sbVisit: "", sbOpen: new Set(), kept: 0, jumped: [], landed: [], screen: 0 };
  const classes = (...on) => { const has = new Set(on); return { add: (c) => has.add(c), remove: (c) => has.delete(c), contains: (c) => has.has(c), toggle: (c, to) => (to ? has.add(c) : has.delete(c)) }; };
  const draw = () => {
    env.drawn = albums.map((album, i) => {
      const put = env.sbVisit !== "all" && folded.includes(album), fold = phone && !put ? { attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); } } : null;
      const rows = put ? [] : songs.map((title, n) => ({ dataset: { sbSong: title }, classList: classes(), getBoundingClientRect: () => ({ bottom: (i - env.screen) * 700 + (n + 1) * tall }), scrollIntoView: (o) => env.jumped.push([title, o.block]) }));
      const sec = { dataset: { album }, classList: classes(...(put ? ["folded"] : [])), fold, rows, getBoundingClientRect: () => ({ top: (i - env.screen) * 700, bottom: (i - env.screen) * 700 + 600 }),
        band: { focus() { env.document.activeElement = { closest: () => sec }; } },
        querySelector: (q) => (q === ".sb-fold" ? fold : q === ".sb-band" ? sec.band : null), querySelectorAll: () => rows, scrollIntoView: (o) => { env.jumped.push([album, o.block]); env.screen = i; } };
      return sec;
    });
  };
  Object.assign(env, {
    window: { innerHeight: 700, scrollY: 0 }, document: { activeElement: null, querySelectorAll: (q) => (q.endsWith(".sb-list") ? [] : env.drawn), querySelector: () => env.drawn.flatMap((s) => s.rows).find((r) => r.classList.contains("is-asked")) || null },
    $: () => ({ querySelectorAll: (q) => (q.includes(":not(.folded)") ? env.drawn.filter((s) => !s.classList.contains("folded")) : env.drawn) }),
    CSS: { escape: String }, renderSongbook: draw, redrawKeepingFocus: (root, b, find, redraw) => redraw(), motionReduced: () => false, layOutForJump() {}, whenSbLands: (sec) => env.landed.push(sec.dataset.album), keepSbPlace: () => { env.kept++; },
    sbOpenKey: (sec) => sec.dataset.album, performance: { now: () => 0 }, sbTurnedAt: -Infinity,
  });
  lift(APP, ["songbookJump", "openSbAlbum", "paintSbFold", "turnSbAlbum", "carryFocusTo"], env);
  draw();
  return env;
}
const at = (env, album) => env.drawn.find((s) => s.dataset.album === album);

test("a finished album asked for while only the missing show turns the whole book out, for the visit", () => {
  const env = book({ folded: ["Lover"] });
  const sec = env.songbookJump("Lover");
  assert.equal(env.sbVisit, "all", "the saved choice is left alone");
  assert.equal(sec, at(env, "Lover"), "the page handed back is the one just drawn");
  assert.equal(sec.rows.length, 2);
  assert.deepEqual([env.jumped, env.landed], [[["Lover", "start"]], ["Lover"]]);
  env.songbookJump("Red");
  assert.equal(env.songbookJump("Speak Now"), null);
});

test("a dot's own song is swiped when its album comes up, one at a time, and brought into view if it is far down", () => {
  const env = book(), asked = () => env.drawn.flatMap((s) => s.rows.filter((r) => r.classList.contains("is-asked")).map((r) => s.dataset.album + ": " + r.dataset.sbSong));
  env.songbookJump("Lover", "Daylight");
  assert.deepEqual([env.jumped, asked()], [[["Lover", "start"]], ["Lover: Daylight"]]);
  env.songbookJump("Red", "Cruel Summer");
  assert.deepEqual(asked(), ["Red: Cruel Summer"]);
  env.songbookJump("Midnights");
  assert.deepEqual(asked(), [], "a press between the dots is for the album");
  const long = book({ tall: 400 });
  long.songbookJump("Lover", "Cruel Summer");
  assert.deepEqual(long.jumped, [["Cruel Summer", "center"]]);
});

test("on a phone a jump opens the album it goes to, and the book remembers", () => {
  const env = book({ phone: true });
  env.songbookJump("Lover");
  assert.deepEqual([...env.sbOpen], ["Lover"]);
  assert.deepEqual([at(env, "Lover").fold.attrs["aria-expanded"], at(env, "Lover").classList.contains("is-shut")], ["true", false]);
  env.openSbAlbum(at(env, "Lover"), false);
  assert.deepEqual([[...env.sbOpen], at(env, "Lover").fold.attrs["aria-expanded"], at(env, "Lover").classList.contains("is-shut")], [[], "false", true]);
  assert.equal(env.kept, 2, "each is written down for a reload");
  const wide = book();
  wide.songbookJump("Lover");
  assert.deepEqual([[...wide.sbOpen], wide.kept], [[], 0], "a book that lies open has nothing to open");
});

test("Left and Right turn to the next album, found or not, and stop at the ends", () => {
  const env = book({ albums: ["Red", "Lover", "Midnights", "Debut"], folded: ["Midnights"] });
  const press = (step, over = {}) => { env.jumped = []; let held = true; env.turnSbAlbum({ preventDefault: () => { held = false; }, ...over }, step); assert.equal(held, false); return env.jumped.map(([a]) => a).join(); };
  env.screen = -1;   // the head of the page, with the first album still below
  assert.equal(press(1), "Red");
  assert.equal(press(1, { repeat: true }), "", "a held key does not run through the book");
  assert.equal(press(1), "Lover");
  assert.equal(press(1), "Debut", "a finished album put away is passed over, and the view is left as it is");
  assert.equal(env.sbVisit, "");
  assert.equal(press(1), "");
  assert.equal(press(-1), "Lover");
});

test("the Guest shelf and the Songbook never turn back to each other for good", () => {
  const away = [], env = { songbookBackTarget: "stats", guestBackTarget: "start", bookUnderShelf: "start", backToScreen: (to) => away.push(to) };
  lift(APP, ["openGuestShelf", "layShelfOverBook", "closeGuestShelf"], env);
  env.openGuestShelf("songbook");
  env.songbookBackTarget = "guestdetail";   // a pass opened on that shelf, and its songs from there
  env.openGuestShelf("songbook");
  env.closeGuestShelf();
  assert.deepEqual([away.at(-1), env.songbookBackTarget], ["songbook", "stats"], "the book under the shelf still goes back to Stats");
  // A book opened off a pass is over the shelf already, so the shelf keeps the way home it had.
  Object.assign(env, { songbookBackTarget: "guestdetail", guestBackTarget: "start" });
  env.openGuestShelf("songbook");
  env.closeGuestShelf();
  assert.equal(away.at(-1), "start");
});

test("a phone turned on its side with lyrics open goes on turning through the list, which is a new one", () => {
  const row = (title) => ({ dataset: { sbSong: title }, closest: (q) => (q === ".sb-album" ? "album" : null) }), was = row("Daylight"), body = { childElementCount: 1, rows: [was] };
  body.contains = (b) => body.rows.includes(b);
  body.querySelectorAll = (q) => (q === ".sb-list [data-sb-song]" ? body.rows : []);
  const laid = [], marked = [], opened = [], env = { songbookTab: "songs", lastFocusedBeforeSong: was, document: { activeElement: null }, openSbAlbum: (sec) => opened.push(sec), layTurnLine: (b) => laid.push(b), layBookMarks: (b) => marked.push(b),
    renderSongbook: () => { body.rows = [row("Cruel Summer"), row("Daylight")]; }, $: (id) => (id === "songbookBody" ? body : { classList: { contains: () => true }, querySelectorAll: () => [] }) };
  const { redrawSbForWidth } = lift(APP, "redrawSbForWidth", env);
  redrawSbForWidth();
  assert.deepEqual([laid[0] === body.rows[1], opened], [true, ["album"]], "the row on the new list, with its album open to shut back to");
  assert.deepEqual(marked, laid, "and the key for its words with it");
  env.lastFocusedBeforeSong = { dataset: {} };   // lyrics opened from some other page
  redrawSbForWidth();
  assert.equal(laid.length, 1);
});
