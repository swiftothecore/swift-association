// The desk cassette's label: the one thing on that prop that changes.
//
// index.html draws the tape itself: the shell, the reels, the paper insert and
// its printed rules. What is WRITTEN on those rules is a song, and it is drawn
// here, seeded off the date, so the desk is dubbed a different tape each day:
//   .cs-title:  the song, in the ballpoint the calendar is marked in
//   .cs-sub:    "(Taylor's Version)", which only Clean ever wears (see below)
//   .cs-note:   the album and where the song sits on it
//
// The draw is weighted, not uniform. Clean comes up on roughly a third of days
// and everything else shares the rest, because Clean is the tape this desk
// actually owns and the others are what happens when she reaches for a blank.
// It is dealt two days in six and never two days running (cleanDay); the fallback pool is the twelve studio albums, so
// the "track 13" half of the line is a real position on a real record and the
// pseudo-album groups (Holiday Collection, Songs From Movies, the features)
// never claim a tracklisting they don't have.
//
// Nothing else is labelled a re-recording. Which pressing of a song is on a
// dubbed tape is not knowable from the tape, so the card doesn't claim it. Clean
// is the exception because Clean is the tape the desk owns rather than one it
// dubbed, and this desk has both: HOUSE_TV_SHARE of the days it comes up it is
// the 1989 (Taylor's Version) copy, the rest of the time the original.
//
// ANNIVERSARY DAYS OVERRIDE ALL OF THAT. On the day a studio album (or one of
// its Taylor's Versions) turns N, the tape is that album's Nth track: Midnights
// turning 4 dubs Snow On The Beach. The count runs against ALBUM_TRACKS, the
// same pressing every track-number surface in the game counts against, and
// wraps back to track one once the age runs past the record. When an original
// and its re-recording share a day (Oct 27, 1989 and 1989 TV) the original
// wins, being the older birthday. A Taylor's Version birthday is the one other
// day the tape is labelled a re-recording, because on that day which pressing
// it is IS knowable. The anniversary track skips the length cut below: the day
// names the song, so it is written and fitLine shrinks it as far as it can.
// Release day itself (age 0) has no track to name, so the tape is labelled
// with the record's own name and "out today", and a release outranks any
// birthday sharing its date (1989 TV came out on 1989's ninth).
//
// CHRISTMAS AND NEW YEAR'S DAY are named outright (DESK_HOLIDAYS in js/config.js): Christmas Tree
// Farm on a red and green card, and New Year's Day on a gold and black one. The first is no studio
// track, so it never reaches the pool, and its foot says what it was released as.
//
// The markup starts blank and CSS keeps the mutable ink hidden while the pool
// is measured. write() reveals both finished lines together, so the player
// never sees a fallback or measurement title before the seeded one.
//
// A written title has to fit the card. Long ones are dropped from the pool
// outright rather than shrunk to a whisper: a title is only worth writing at a
// size you can read across a desk, so the pool is measured once the hand has
// loaded and keeps only what sits inside the printed rules at full size. What
// survives that cut still goes through fitLine, because how much of the card is
// on screen shrinks with the window and the accessibility text-size offset can
// widen every line. Sizes go out as custom properties rather than inline
// font-size so that offset in styles.css still applies.
//
// THE CARD WEARS THE SONG'S ERA. The printed band across the top and the pen the
// title is written in both come from the album's colour in ALBUM_COLORS, so Babe
// is written in wine under a red band and Clean in navy under 1989's blue. They
// are two readings of one colour, not the colour itself: the band is held to a
// printed mid-tone so the cream SIDE A always reads on it, and the ink is pulled
// down to ballpoint depth so the title always reads on the cream. Chroma is
// capped on both, because a full-strength era colour on a cassette insert looks
// like a sticker rather than a print. The grey records come out as grey band and
// near-black pen, which is what they are. The album line underneath stays in its
// pencil grey, so the card still has one neutral voice.
//
// Purely decorative, like every desk prop: if the markup isn't there, narrow
// screens, quiet desk density, every entry point here does nothing.

import { STUDIO_ALBUMS, ALBUM_TRACKS, STANDARD_TRACKS, NON_ALBUM_TRACKS, TS_MILESTONES, ALBUM_COLORS, deskHolidayFor } from "./config.js";
import { toLch, toHex } from "./floss.js";
import { daySong } from "./beads.js";
import { mulberry32, dailySeed, censorText } from "./util.js";
import { deskDayKey, loadSettings } from "./storage.js";

const svg = document.querySelector(".di-cassette svg");
const titleEl = svg && svg.querySelector(".cs-title");
const noteEl = svg && svg.querySelector(".cs-note");
const headEl = svg && svg.querySelector(".cs-head");
const headEdgeEl = svg && svg.querySelector(".cs-head-edge");

// The tape this desk owns. Roughly one day in three, and when it comes up it is
// the re-recorded copy more often than not.
const HOUSE_TAPE = { album: "1989", title: "Clean" };
const HOUSE_TV_SHARE = 0.6;

const STUDIO = new Set(STUDIO_ALBUMS);

// The writable span between the card's printed rules (x 24 → 168 in the SVG's
// own units), less a little air at each end so nothing runs to the edge.
const RULE_SPAN = 140;
const EDGE_MARGIN = 18;               // px of screen kept clear of the viewport edge
const TITLE_BASE = 13, SUB_BASE = 7.4, NOTE_BASE = 7.2;
const MIN_SCALE = 0.55;     // past here a title is illegible; let it run off instead
// Below this a title has never once needed the ruler: the widest short title on
// the catalogue measures 110 of the 140 units, so the measuring pass skips them
// and only weighs the couple of dozen that could plausibly overrun.
const SAFE_CHARS = 22;

let pool = [];              // every song the draw can reach, in songs.json order
let house = null;           // the Clean entry, drawn separately so it can't double up
let cut = [];               // what the card was too small to hold, kept for the dev panel
let byAlbum = new Map();    // every studio song by album, in running order, for anniversary days

/* ---------- the draw ---------- */

// Whether a day is one of Clean's. A fresh toss each day bunched them, up to nine in a row, and the
// tape looked stuck. So the days are cut into sixes, each six is dealt one of these pairs, and no
// pair touches itself or holds the sixth day, so Clean never falls on two days running.
const CLEAN_PAIRS = [[0, 2], [0, 3], [0, 4], [1, 3], [1, 4], [2, 4]];
function cleanDay(dateKey) {
  const day = Math.floor(Date.parse(dateKey + "T00:00:00Z") / 864e5), six = Math.floor(day / 6);
  if (!Number.isFinite(day)) return true;
  return CLEAN_PAIRS[Math.floor(mulberry32(dailySeed("clean:" + six))() * CLEAN_PAIRS.length)].includes(day - six * 6);
}

// Which tape the desk is playing on a given "YYYY-MM-DD", and, for the house
// tape only, which pressing of it. Stable for that date and unrelated to every
// other seeded thing on the page, so the daily challenge and the cassette never
// move together.
function drawFor(dateKey) {
  const holiday = deskHolidayFor(dateKey);
  if (holiday) {
    const { title, album } = holiday.song;
    const known = (byAlbum.get(album) || []).find((s) => s.title === title);
    return { song: known || holiday.song, tv: false, holiday };
  }
  const birthday = anniversaryTrack(dateKey);
  if (birthday) return birthday;
  // A song's own day (Last Kiss on July 9th) is that song's, as it is for the beads and the slip.
  const day = TS_MILESTONES.find((m) => m.kind === "songday" && m.md === String(dateKey).slice(5));
  const sung = day && (byAlbum.get(day.album) || []).find((s) => s.title.toLowerCase() === day.title.toLowerCase());
  if (sung) return { song: sung, tv: false };
  const rng = mulberry32(dailySeed("cassette:" + dateKey));
  if (!pool.length || (house && cleanDay(dateKey)))
    return { song: house, tv: !!house && rng() < HOUSE_TV_SHARE };
  // Only the house tape is ever labelled a re-recording, so every other draw is
  // written plain and the version coin is never tossed.
  // It comes off the album the day's beads spell a song from, so the tape, the beads, and the floss
  // are one color, and a day on this desk belongs to a record. Never that song itself: the tape
  // would be the answer to the beads.
  const beads = daySong(dateKey), hers = pool.filter((s) => s.album === beads?.album && s.title !== beads.title);
  const from = hers.length ? hers : pool;
  return { song: from[Math.floor(rng() * from.length)] || house, tv: false };
}

// The track an album's age names on its release day, or null on any other day.
function anniversaryTrack(dateKey) {
  if (!dateKey || dateKey.length < 10) return null;
  const md = dateKey.slice(5), year = +dateKey.slice(0, 4);
  // Originals sort ahead of re-recordings, so a shared day goes to the older record.
  const hit = TS_MILESTONES
    .filter((m) => m.md === md && (m.kind === "album" || m.kind === "tv") && STUDIO.has(m.album) && year >= m.year)
    .sort((a, b) => (b.year === year) - (a.year === year) || (a.kind === "tv") - (b.kind === "tv"))[0];
  if (!hit) return null;
  if (hit.year === year)
    return { song: { title: hit.album, album: hit.album, release: true }, tv: hit.kind === "tv", anniversary: 0 };
  const list = byAlbum.get(hit.album);
  if (!list || !list.length) return null;
  const length = Math.min(ALBUM_TRACKS[hit.album] || list.length, list.length);
  const age = year - hit.year;
  const song = list[(age - 1) % length];
  return song ? { song, tv: hit.kind === "tv", anniversary: age } : null;
}

// The song alone, for the dev panel and console poking.
export function pick(dateKey) { return drawFor(dateKey).song; }

/* ---------- the era's colours ---------- */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const BAND_L = [0.5, 0.57], BAND_C = 0.13;   // a print the cream type still reads on
const INK_L = [0.27, 0.39], INK_C = 0.11;     // a ballpoint the cream card still reads under

// The band, its edge and the pen for an album, or null when it has no colour.
export function inksFor(album) {
  const hex = ALBUM_COLORS[album];
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
  const [L, C, h] = toLch(hex);
  const bandL = clamp(L, ...BAND_L), bandC = Math.min(C, BAND_C);
  return {
    band: toHex(bandL, bandC, h),
    edge: toHex(bandL - 0.1, bandC, h),
    ink: toHex(clamp(L - 0.12, ...INK_L), Math.min(C * 0.9, INK_C), h),
  };
}

// Print the card in a set of inks, or put back the blank card's pink and blue pen.
function tint(inks) {
  if (headEl) headEl.setAttribute("fill", inks ? inks.band : "#c76a7e");
  if (headEdgeEl) headEdgeEl.setAttribute("stroke", inks ? inks.edge : "#a8536a");
  if (inks) svg.style.setProperty("--cs-ink", inks.ink);
  else svg.style.removeProperty("--cs-ink");
}

/* ---------- writing it on the card ---------- */

// How much of the printed rule is actually on screen. The tape is an edge prop:
// its right-hand third hangs off the viewport on purpose, so on a narrow desk
// what limits a title is the screen edge and not the card. Measured off the live
// screen matrix rather than recomputed from the CSS, so the rotation, the
// overhang and the breakpoint that loosens it are all accounted for by looking.
// Each line is measured where it lies: the tape is tilted, so the edge is nearer to the line at
// the foot than to the title.
function visibleSpan(el, margin = EDGE_MARGIN) {
  if (!svg || !svg.getScreenCTM) return RULE_SPAN;
  try {
    const m = svg.getScreenCTM();
    if (!m) return RULE_SPAN;
    const pt = svg.createSVGPoint(), x0 = +el.getAttribute("x"), y0 = +el.getAttribute("y");
    const at = (x) => { pt.x = x; pt.y = y0; return pt.matrixTransform(m).x; };
    const mid = at(x0);
    const perUnit = (at(x0 + 20) - mid) / 20;
    if (!(perUnit > 0)) return RULE_SPAN;
    // The title is centred, so half of it has to clear the edge and the other
    // half follows it back across the card.
    const half = (svg.closest(".desk-items").getBoundingClientRect().right - margin - mid) / perUnit;
    return Math.max(0, Math.min(RULE_SPAN, half * 2));
  } catch { return RULE_SPAN; }
}

// Shrink one line until it fits the room there is. getComputedTextLength reads
// what is actually on screen, so a couple of passes converge whatever the hand
// and the text-size offset do to the metrics.
function fitLine(el, prop, base, extra, span) {
  if (!el) return;
  let size = base;
  el.style.setProperty(prop, size + "px");
  if (extra) el.style.setProperty(extra[0], extra[1] + "px");
  for (let i = 0; i < 3; i++) {
    let width = 0;
    try { width = el.getComputedTextLength(); } catch { return; }
    if (!width || width <= span) return;
    const scale = Math.max(MIN_SCALE, (span / width) * 0.995);
    size *= scale;
    el.style.setProperty(prop, size.toFixed(2) + "px");
    if (extra) el.style.setProperty(extra[0], (extra[1] * (size / base)).toFixed(2) + "px");
    if (scale === MIN_SCALE) return;
  }
}

// The record a track number is counted on. Past the end of the first pressing the count is the
// Taylor's Version's, the only record that has every one of those numbers, so the foot says so, in the calendar's own short form: "1989 (TV)".
const RERECORDED = new Set(TS_MILESTONES.filter((m) => m.kind === "tv").map((m) => m.album));
const recordOf = (song) =>
  song.album + (RERECORDED.has(song.album) && song.track > STANDARD_TRACKS[song.album] ? " (TV)" : "");

// Write one song onto the card: the title on the red rule, the version note
// trailing it on the days the house tape is the re-recorded copy, the album and
// track on the blue rule at the foot.
function write(song, tv, holiday = null) {
  tint(holiday ? holiday.card : inksFor(song.album));
  // Two of the titles in the draw are ones "Censor explicit words" masks everywhere else.
  titleEl.textContent = censorText(song.title, loadSettings().censorExplicit === true);
  if (tv) {
    const sub = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
    sub.setAttribute("class", "cs-sub");
    sub.setAttribute("dx", "3.4");
    sub.setAttribute("dy", "-0.2");
    sub.textContent = "(Taylor\u2019s Version)";
    titleEl.appendChild(sub);
  }
  noteEl.textContent = holiday?.note ? holiday.note : song.release ? "out today" : `${recordOf(song)} \u00b7 track ${song.track}`;
  fitLine(titleEl, "--cs-title-size", TITLE_BASE, ["--cs-sub-size", SUB_BASE], visibleSpan(titleEl));
  fitLine(noteEl, "--cs-note-size", NOTE_BASE, null, visibleSpan(noteEl, 10));   // the small line may come nearer the edge
  svg.classList.add("is-dubbed");
}

/* ---------- what the card can hold ---------- */

// How wide this title is written at full size, or 0 when the card isn't being
// laid out at all: a hidden or not-yet-rendered SVG measures every string at
// nothing, and 0 is the one answer that means "don't know" rather than "fits".
function titleWidth(title) {
  titleEl.textContent = title;
  try { return titleEl.getComputedTextLength(); } catch { return 0; }
}

// Weigh the pool and drop what the card can't hold, measuring on the real text
// element in the real hand: a character count can't tell "Would've, Could've,
// Should've" (29 narrow characters, and it fits) from "The Tortured Poets
// Department" (29 wide ones, and it doesn't).
//
// Done once, before the first draw, so a too-long title is never written and
// then swapped out from under the player. If the tape isn't being laid out yet
// the pass measures nothing and leaves the pool alone rather than trusting a
// zero, and the next render tries again: a backgrounded tab and a desk still
// coming up both land here. The house tape is exempt: "Clean" fits five times
// over, and a desk with no pool at all still has its own tape on it.
let pruned = false;
function prune() {
  if (pruned || !titleEl || !pool.length) return;
  titleEl.style.setProperty("--cs-title-size", TITLE_BASE + "px");
  const keep = [], dropped = [];
  for (const song of pool) {
    if (song.title.length <= SAFE_CHARS) { keep.push(song); continue; }
    const width = titleWidth(song.title);
    if (!width) { titleEl.style.removeProperty("--cs-title-size"); return; }
    (width <= RULE_SPAN ? keep : dropped).push(song);
  }
  titleEl.style.removeProperty("--cs-title-size");
  pool = keep;
  cut = dropped;
  pruned = true;
}

export function render(dateKey) {
  prune();
  const { song, tv, holiday } = drawFor(dateKey);
  if (song && titleEl && noteEl) write(song, tv, holiday);
}

/* ---------- wiring ---------- */

export const refresh = () => render(deskDayKey());

// No midnight timer of its own, for the same reason the desk calendar has none: app.js's
// day-rollover watcher turns every dated surface together, and a long setTimeout aimed at
// midnight is the one clock a laptop's sleep quietly breaks.

// Hand the module the catalogue and let it dub the tape. Called once, from
// loadData, with TAYLOR'S songs; the desk keeps her tape on it through a guest
// run, so this is deliberately not re-pointed when the corpus swaps.
export function install(songs) {
  if (!svg || !Array.isArray(songs)) return;
  byAlbum = new Map();
  for (const s of songs) {
    if (!STUDIO.has(s.album)) continue;
    if (!byAlbum.has(s.album)) byAlbum.set(s.album, []);
    byAlbum.get(s.album).push(s);
  }
  // Only songs at a real number on the record: past ALBUM_TRACKS the album arrays run on into
  // remixes and strays ("Midnights · track 23" for Karma (Remix)), and NON_ALBUM_TRACKS were
  // never on their album at all. byAlbum keeps them; it is read by position, not printed.
  pool = songs.filter((s) => STUDIO.has(s.album) &&
    s.track <= (ALBUM_TRACKS[s.album] || 0) && !NON_ALBUM_TRACKS.has(s.title) &&
    !(s.album === HOUSE_TAPE.album && s.title === HOUSE_TAPE.title));
  house = songs.find((s) => s.album === HOUSE_TAPE.album && s.title === HOUSE_TAPE.title) || null;
  // The hand decides how wide a title is, so measure only once it has arrived.
  const draw = refresh;
  // How much of the card is on screen changes with the window, and so does how
  // small the hand has to be written; re-fit once the drag has stopped.
  let resizeT = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(refresh, 180);
  });
  // A tape with no box on it, a tab that loaded in the background, a desk that
  // hasn't been laid out yet, measures every title at nothing, so the pass
  // above defers rather than trusting a zero. Getting a size is the signal that
  // it can finally be done, and render does it before it writes. One-shot: the
  // observer lets itself go the moment the pool has been weighed.
  const card = svg.closest(".desk-item") || svg;
  if (pool.length && typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => {
      if (!card.getBoundingClientRect().width) return;
      refresh();
      if (pruned) ro.disconnect();
    });
    ro.observe(card);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw).catch(draw);
  else draw();
  // Dev hook in the spirit of deskCalendar: `refresh` is what the date override
  // calls, `render` takes a date key for console poking, and `play` forces a
  // song onto the card without moving the date.
  window.deskCassette = {
    render, refresh, pick, inks: inksFor,
    // The full draw, song plus which pressing of it, for the weighting readout.
    draw: drawFor,
    songs: () => (house ? [house, ...pool] : pool.slice()),
    // What the measuring pass threw out, so the dev panel can show which titles
    // the card is too small to hold.
    cut: () => cut.slice(),
    // Force a song onto the card without moving the date. The next refresh
    // (a date scrub, or midnight) puts the real draw back. `tv` writes the
    // version note; it defaults to how the house tape is usually labelled.
    play(title, tv) {
      const all = house ? [house, ...pool, ...cut] : [...pool, ...cut];
      const s = all.find((x) => x.title === title);
      if (s) write(s, tv === undefined ? s === house : !!tv);
      return s || null;
    },
  };
}
