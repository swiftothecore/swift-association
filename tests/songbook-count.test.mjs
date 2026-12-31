// The head of the Songbook: the bar, the key under it, the dots, the names of the last few, and the stamp on a
// finished book. Then the order the albums stand in, and the inks they are drawn in.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { catalogueDots } from "../js/countdots.js";
import { ALBUM_COLORS } from "../js/config.js";
import { GUEST_SONGS } from "../js/guestsongs.js";
import { escapeHtml } from "../js/util.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const APP = "../../js/app.js";
const app = read("js/app.js"), css = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, "");

// A small book of hers: two albums, a shelf that isn't one, and two songs never released.
const songs = (album, n, more = {}) => Array.from({ length: n }, (_, i) => ({ title: `${album} ${i + 1}`, album, track: i + 1, ...more }));
const HERS = [...songs("Red", 4), ...songs("Lover", 5), ...songs("Holiday", 2)];
const UNRELEASED = songs("Unreleased", 2, { _unreleased: true });
function book(named, { hiding = false, day = "2026-11-17" } = {}) {
  const body = { innerHTML: "", querySelectorAll: () => [], querySelector: () => null };
  const env = { songbookTab: "songs", statsSealedDailyDates: () => [], releasedSongs: () => HERS, allSongs: [...HERS, ...UNRELEASED], UNRELEASED_ALBUM: "Unreleased",
    STUDIO_ALBUMS: ["Red", "Lover"], loadSongTally: () => ({ songs: Object.fromEntries(named.map((t) => [t, 1])) }), sbHideFound: () => hiding, songbookTabs: () => "",
    earnedAchievements: day ? { "answer-every-catalogue-song": day } : {}, albumColor: () => "#123456", albumRainbowSegs: () => "", shortAlbum: String, escapeHtml, censor: String,
    CTA_ARROW: "", SB_RETURN: "", ALBUM_TRACKS: { Red: 3, Lover: 5 }, sbCloth: {}, quiltSwatch: (a) => `[${a}]`, fmtN: String, layAlbumDoors: () => { env.doors = true; }, $: (id) => (id === "songbookBody" ? body : null) };
  lift(APP, ["renderSongbook", "sbHeadHTML", "sbNoBox", "SB_NO_BOX", "sbStampHTML", "sbShelve", "sbHideKey", "sbCountHTML", "sbBox", "recordDateLabel", "storedDayKey"], env);
  env.renderSongbook();
  return body.innerHTML;
}
const names = (list) => list.map((s) => s.title), albums = (html) => [...html.matchAll(/data-album="([^"]*)"/g)].map((m) => m[1]);

test("only her albums are counted as albums, and till one is finished the line names the nearest", () => {
  const holiday = names(songs("Holiday", 2));
  let html = book([...holiday, "Lover 1", "Red 1", "Red 2"]);
  assert.match(html, /data-sb-jump="Red">closest album: Red, <span>2 of 4/, "the largest share, and never a shelf that isn't an album");
  assert.doesNotMatch(html, /albums complete/);
  html = book([...holiday, ...names(songs("Red", 4))]);
  assert.match(html, /1 of 2 albums complete/);
  assert.doesNotMatch(html, /closest album/);
  assert.match(html, /also in here<\/p><section class="sb-album done" data-album="Holiday"/);
});

test("an empty book has no key and no line under its bar, and says what fills it", () => {
  const html = book([], { hiding: true });
  assert.doesNotMatch(html, /songbookHide|sb-meter-foot|sb-shelf-count/);
  assert.equal([...html.matchAll(/class="sb-song sb-track"/g)].length, 13, "a saved switch puts nothing away here");
  assert.match(html, /Name a song in Classic, Infinite, Daily, Album Focus, or a challenge to tick it\./);
  assert.match(app, /const CATALOGUE_FOLD_TYPES = \["classic", "infinite", "daily", "challenge", "album"\];/, "the line says these five");
});

test("the count of what is hiding is the key that shows only those", () => {
  const got = [...names(songs("Red", 4)), "Lover 1", "Lover 2", "Lover 3", "Lover 4", "Holiday 1"];
  assert.match(book(got), /id="songbookHide" aria-pressed="false">.*show the <\/span>2 still hiding/);
  const on = book(got, { hiding: true });
  assert.match(on, /id="songbookHide" aria-pressed="true"/);
  assert.deepEqual(albums(on), ["Lover", "Holiday", "Unreleased", "Red"], "what is left first, and the finished album after it all");
  assert.match(on, /finished<\/p><section class="sb-album done folded" data-album="Red"/);
  assert.match(book([...got, "Holiday 2"]), /show the <\/span>one still hiding/);
});

test("on a phone the key opens the albums it shows, once, and shuts them when it is let up", () => {
  let pressed = "true", list = ["Red", "Lover"];
  const env = { sbOpenKey: (sec) => sec.dataset.album, sbOpen: new Set(["Red"]), sbOpenedFor: new Set(), sbGuest: null, $: (id) => (id === "songbookHide" ? list.length ? { getAttribute: () => pressed } : null : { querySelectorAll: () => list.map((album) => ({ dataset: { album: (env.sbGuest || "") + album } })) }) };
  const { openSbForHiding } = lift(APP, "openSbForHiding", env);
  openSbForHiding();
  assert.deepEqual([...env.sbOpen], ["Red", "Lover"]);
  env.sbOpen.delete("Red"); openSbForHiding();
  assert.deepEqual([...env.sbOpen], ["Lover"], "one shut by hand stays shut");
  const shown = list;
  list = []; openSbForHiding();   // the Words tab, or the list of guests
  list = shown; openSbForHiding();
  assert.deepEqual([...env.sbOpen], ["Lover"], "after a look at another tab too");
  env.sbGuest = "beyonce"; openSbForHiding();
  assert.deepEqual([...env.sbOpen], ["Lover", "beyonceRed", "beyonceLover"], "a guest's page is a page of its own");
  env.sbGuest = null; openSbForHiding();
  assert.ok(!env.sbOpen.has("Red"), "and hers is as it was left");
  pressed = "false"; openSbForHiding();
  env.sbGuest = "beyonce"; openSbForHiding();
  assert.equal(env.sbOpen.size, 0, "the key is one key, so each page shuts when it is next come to");
  env.sbGuest = null;
  env.sbOpen.add("Lover"); openSbForHiding();
  assert.deepEqual([...env.sbOpen], ["Lover"], "and with it up, the albums are the player's own");
});

test("the unreleased songs count like the rest, and take the book past 100% only once it is full", () => {
  const all = names(HERS);
  assert.match(book(["Unreleased 1"]), /<b>1<\/b> of 2[\s\S]*Once you have all 11, these take you past 100%/);
  assert.match(book([...all, "Unreleased 1"]), /<b>1<\/b> of 2[\s\S]*Each one takes you past 100%/);
  const early = book(names(UNRELEASED));
  assert.match(early, /all <\/span>2<\/span><span class="sb-done-word"> found/);
  assert.doesNotMatch(early, /sb-past-pct/, "not true yet");
  const full = book([...all, ...names(UNRELEASED)]);
  assert.match(full, /sb-past-pct">118\.2%<\/span><span class="sb-done-tag">/);
  assert.doesNotMatch(full, /never released/);
});

test("a finished book is stamped, with the day where it is known", () => {
  const full = book(names(HERS));
  assert.match(full, /<div class="sb-head">.*<b>11<\/b> \/ 11 songs.*<\/div><span class="ach-plate-stamp sb-stamp"><b>complete<\/b><i>Nov 17, 2026<\/i><\/span><span class="sb-head-note"><b>100%<\/b><\/span><\/div>/);
  assert.doesNotMatch(full, /songbookHide|sb-meter-foot|songbookGlance/, "nothing is left to say under the bar");
  assert.match(book(names(HERS), { day: null }), /<b>complete<\/b><\/span>/);
  assert.doesNotMatch(book(names(HERS).slice(1)), /sb-stamp/);
});

test("a song's box holds its track number, and one with no true number is ticked instead", () => {
  const html = book(["Red 1", "Red 4"]), box = (title) => html.match(new RegExp(`data-sb-song="${title}">(.*?)</span>`))[1];
  assert.match(box("Red 1"), />1<\/text>/);
  assert.match(box("Red 2"), />2<\/text>/, "found or not");
  assert.match(box("Red 4"), /sb-no-tick/, "a remix is filed after the last of the three tracks");
  assert.doesNotMatch(box("Red 4"), /<text/);
  assert.doesNotMatch(box("Holiday 1"), /<text|sb-no-tick/, "and a collection has no running order");
  assert.match(html, /data-album="Red"[^>]*>\s*<h3 class="sb-band sb-patched"><span class="sb-patch" aria-hidden="true">\[Red\]/);
  assert.doesNotMatch(html, /\[Unreleased\]/, "which keeps its warning stripes");
});

test("a found song's number can be read on every album's ink, day and night", () => {
  const [, dark, turn, pale, tint] = css.match(/--on-ink: oklch\(from var\(--inked\) clamp\((0\.\d+), \((0\.\d+) - l\) \* 1000, (0\.\d+)\) (0\.\d+) 85\)/).map(Number), token = (n) => +css.match(new RegExp(`${n}: (0?\\.\\d+);`))[1];
  const on = (l) => toRgb([l > turn ? dark : pale, tint * Math.cos(85 * Math.PI / 180), tint * Math.sin(85 * Math.PI / 180)]);
  for (const [name, ink] of Object.entries(ALBUM_COLORS)) {
    if (!/^#[0-9a-f]{6}$/i.test(ink)) continue;
    const [l, a, b] = toLab(rgb(ink)), d = Math.min(l, token("--hold-fill")), g = (l / d) ** 2, n = Math.max(l, token("--lift-fill"));
    assert.ok(contrast(toRgb([d, a * g, b * g]), on(d)) > 3.9, `${name} by day`);
    assert.ok(contrast(toRgb([n, a, b]), on(n)) > 3.9, `${name} at night`);
  }
});

test("an empty box is drawn darker in high contrast, and a found one keeps its album's ink", () => {
  assert.match(css, /body\[data-contrast="high"\] \.sb-no-edge \{ stroke: [^\n]*60%[^\n]*\n  \.sb-song\.got \.sb-no-edge\.sb-no-edge \{ fill: var\(--inked\); stroke: var\(--inked\)/);
});

test("a nearly found album has a line that plays it, and the line counts in the two columns", () => {
  const made = [], went = [];
  const el = () => { const e = { kids: [], set: {}, style: { setProperty: (k, v) => { e.set[k] = v; } }, setAttribute: (k, v) => { e[k] = v; }, append: (x) => e.kids.push(x), addEventListener: (_, f) => { e.press = f; } }; made.push(e); return e; };
  const sec = (album, left) => { const list = { ...el(), children: { length: left } }; list.append = (row) => { list.row = row; list.children.length++; }; list.style = { setProperty: (_, v) => { list.half = v; } }; return { dataset: { album }, list, querySelector: () => list }; };
  const secs = [sec("Red", 1), sec("Taylor Swift", 4), sec("Lover", 6), sec("Holiday", 1)];
  const env = { document: { querySelectorAll: () => secs, createElement: el }, ALBUM_DOOR_LEFT: +app.match(/const ALBUM_DOOR_LEFT = (\d+);/)[1], STUDIO_ALBUMS: ["Red", "Taylor Swift", "Lover"], albumInWords: (a) => (a === "Taylor Swift" ? "her debut album" : a), shortAlbum: String, escapeHtml, CTA_ARROW: "",
    albumFocusBackTarget: "start", albumFocusScrollY: 9, routeTo: (...a) => went.push(a), selectAlbum: (a) => went.push(a), keepStep: (a) => went.push(a) };
  lift(APP, ["layAlbumDoors"], env).layAlbumDoors();
  assert.deepEqual(secs.map((s) => s.list.row?.kids[0].innerHTML.replace(/<[^>]*>/g, "")), ["Play Red to find it in Album Focus", "Play her debut to find them in Album Focus", undefined, undefined], "never under a long list or a collection");
  assert.deepEqual(secs.map((s) => s.list.half), [1, 3, undefined, undefined]);
  secs[0].list.row.kids[0].press();
  assert.deepEqual([went, env.albumFocusBackTarget], [[["album-focus", "songbook"], "Red", "albumdetail"], "songbook"]);
});

test("the quilt opened from that line turns back to it, on a book drawn again with its own way back", () => {
  const went = [], line = { focus: () => went.push("line") };
  const env = { albumFocusBackTarget: "songbook", songbookBackTarget: "achievements", bookUnderQuilt: { back: "stats", y: 900, album: "Red" }, CSS: { escape: String }, renderSongbook: () => went.push("drawn"),
    backToScreen: (to) => went.push(to), backToPlace: (to, y, done) => { went.push(to, y); done(); }, document: { querySelector: (q) => (q.includes('data-album="Red"') && q.endsWith(".sb-play-line") ? line : null) } };
  const { closeAlbumFocus } = lift(APP, ["closeAlbumFocus"], env);
  closeAlbumFocus();
  assert.deepEqual([went, env.songbookBackTarget], [["drawn", "songbook", 900, "line"], "stats"]);
  went.length = 0;
  env.albumFocusBackTarget = "start";
  closeAlbumFocus();
  assert.deepEqual(went, ["start"]);
});

test("the last thirteen are written out, and above that they are dots", () => {
  const all = songs("Red", 20), opened = [];
  const press = { on: null, addEventListener(t, f) { this.on = f; } };
  const env = { releasedSongs: () => all, albumColor: () => "#a32a2a", escapeHtml, censor: String, SB_NAMED_FROM: +app.match(/const SB_NAMED_FROM = (\d+);/)[1], sbInk: () => "#a32a2a", openSbSong: (b) => opened.push(b) };
  const { nameTheLast } = lift(APP, "nameTheLast", env), box = { innerHTML: "", querySelectorAll: () => [press] };
  const found = (n) => Object.fromEntries(all.slice(0, n).map((s) => [s.title, 1]));
  assert.equal(nameTheLast(box, found(6), null), false);
  assert.equal(box.innerHTML, "");
  assert.equal(nameTheLast(box, found(7), null), true);
  assert.equal([...box.innerHTML.matchAll(/data-sb-song=/g)].length, 13);
  press.on();
  assert.deepEqual(opened, [press], "opened as it is off the list, with the songs either side at its foot");
});

test("the dots keep their size on a phone, and carry on along another line", () => {
  const all = Object.keys(ALBUM_COLORS).slice(0, 14).flatMap((a, i) => songs(a, 12 + i));
  for (const width of [222, 292, 320, 538]) {
    const svg = catalogueDots(all, all, { width, colour: () => "#000", tip: () => "", seed: "songbook" });
    const [, w, h] = svg.match(/width="(\d+)" height="(\d+)"/).map(Number);
    assert.ok(w <= width, `${w}px of dots in ${width}`);
    const dots = [...svg.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => [+m[1], +m[2]]);
    assert.equal(dots.length, all.length);
    assert.ok(dots.every(([x, y]) => x > 0 && x < w && y > 0 && y < h), "all of them inside the drawing");
    assert.equal(new Set(dots.map(([x, y]) => `${Math.round(x / 4)},${Math.round(y / 4)}`)).size, all.length, "and none on another");
  }
});

test("the colors of the bar touch, so it stops where the count does", () => {
  assert.doesNotMatch(css.match(/\n  \.cat-bar \{[^}]*\}/)[0], /gap/);
});

/* An album's ink on the page, worked out as styles.css does: held down by day where it is pale, raised at night where it is dark. */
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const rgb = (hex) => [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const toLab = ([r, g, b]) => { const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const toRgb = ([L, a, b]) => { const [l, m, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map((x) => x ** 3);
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((x) => Math.min(1, Math.max(0, x))); };
const contrast = (x, y) => (Math.max(lum(x), lum(y)) + 0.05) / (Math.min(lum(x), lum(y)) + 0.05);

test("every album's tick can be seen on the page, hers and the guests', day and night", () => {
  const token = (n) => +css.match(new RegExp(`${n}: (0?\\.\\d+);`))[1], inks = [...Object.values(ALBUM_COLORS), ...Object.values(GUEST_SONGS).flatMap((g) => g.map((a) => a[1]))].filter((x) => /^#[0-9a-f]{6}$/i.test(x));
  assert.ok(inks.length > 70);
  const day = rgb("#f5eee0"), night = rgb("#2a241b"), hold = token("--hold-line"), lift = token("--lift-line");
  for (const ink of inks) {
    const [l, a, b] = toLab(rgb(ink)), d = Math.min(l, hold), g = (l / d) ** 2;
    assert.ok(contrast(toRgb([d, a * g, b * g]), day) > 2.6, `${ink} by day`);
    assert.ok(contrast(toRgb([Math.max(l, lift), a, b]), night) > 3, `${ink} at night`);
  }
  for (const [what, name] of [[/\.sb-box-tick \{ stroke: var\((--[\w-]+), var\(--alb\)\)/, "--alb-line"], [/\.cat-seg \{ height: 100%; background: var\((--[\w-]+), var\(--alb\)\)/, "--alb-fill"], [/\.cg-album circle \{ fill: var\((--[\w-]+), var\(--alb\)\)/, "--alb-fill"]])
    assert.equal(css.match(what)?.[1], name, "with the plain ink to fall back on");
});

test("high contrast leaves the key's square on its red, and an orange tick orange", () => {
  const at = (r) => { const m = css.match(r); assert.ok(m, String(r)); return m[1]; };
  const classes = (sel) => (sel.match(/\.|\[/g) || []).length, box = at(/\n  ([^\n{]*\.sb-key-box path) \{ stroke: var\(--paper\)/);
  assert.ok(classes(box) > classes(at(/\n  (body\[data-contrast="high"\] \.sb-box-edge) \{/)), "the pencil square's darker line comes later in the file, so the key has to outrank it");
  assert.match(css, /:is\(body\[data-contrast="high"\], body\[data-paper\]\) :is\(\.sb-album, \.song-card\) \{\s*--alb-line: oklab\(from var\(--alb\) var\(--held-line\) calc\(a \* l \/ var\(--held-line\)\) calc\(b \* l \/ var\(--held-line\)\)\);/);
  const hold = +at(/body\[data-contrast="high"\] \{\s*--hold-line: (0?\.\d+)/), hue = (ink) => { const [l, a, b] = toLab(rgb(ink)), d = Math.min(l, hold); const [, x, y] = toLab(toRgb([d, a * l / d, b * l / d])); return Math.atan2(y, x) * 180 / Math.PI; };
  assert.ok(hue(ALBUM_COLORS["The Life of a Showgirl"]) - hue(ALBUM_COLORS.Red) > 12);
});

test("the unreleased band can take a second line on any phone, since its name can't break and it ends with two figures", () => {
  assert.match(css, /@media \(max-width: 560px\) \{ \.sb-unreleased \.sb-band \{ flex-wrap: wrap;/);
});

test("what a small screen drops, so that a count and what stands beside it never meet", () => {
  const full = book(names(HERS));
  assert.match(full, /<span><span class="sb-done-all">all <\/span>\d+<\/span>/, "the tick's own word can be put away");
  assert.match(css, /@media \(max-width: 374px\) \{ \.sb-patched \.sb-done-all \{ position: absolute;/, "Collaborations ran under it");
  assert.match(css, /@media \(max-width: 640px\) \{ \.sb-head \.sb-noun \{ display: none; \} \}/, "a guests' strip ran past its end from 561px");
  assert.match(css, /@media \(max-width: 409px\) \{\s*body\[data-text-size="large"\] \.sb-head \{/, "and in large text the note fell to a line of its own");
  assert.match(css, /@media \(max-width: 389px\), \(min-width: 561px\) and \(max-width: 640px\) \{ body\[data-text-size="large"\] \.stp-ps-see \{ letter-spacing: 0;/, "the arrow on the stamp left its foot");
});
