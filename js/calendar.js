// Working desk calendar: a wire-bound flip pad lying flat on the writing side
// of the desk, between the glasses and the mug, open to the REAL current month.
//
// index.html carries only the static paper: the sheet, its tooth, the punch
// slots, the coil, the red divider rule and the lifted tear corner.
// This module draws everything the date decides, so the pad is never wrong:
//   .cal-stack:    the months still to come, under this one, on a greyboard
//                  back, so the pad thins through the year (see drawStack)
//   .cal-flecks:   the specks in this sheet's pulp (see drawFlecks)
//   .cal-title:    MONTH + year
//   .cal-season:   the month's own hand-drawn mark, left of the title
//   .cal-week:     the weekday initials, starting from the day the Week starts on
//                  setting names, weekends in the printer's red
//   .cal-marks:    the days that matter: the occasion drawn round the date in
//                  the era's pen, over a smudge of its colour (see drawFrame)
//   .cal-days:     the grid of dates. A marked day is a red-letter day: its
//                  numeral is printed in its mark's ink. The 13th is the
//                  notebook's own, a gold-letter day: foil-stamped (see FOIL).
//                  The squares a month leaves empty carry the dates either
//                  side of it, small and pale (see drawNeighbours)
//   .cal-key:      the small print at the foot: each marked day and what it is
//   .cal-strikes:  a stroke across each plain day already past: in navy ballpoint when that day's
//                  Daily was finished, in graphite when it wasn't
//   .cal-today:    the red pen loop around today, main stroke plus a lighter
//                  echo pass, like a pen that went around twice. On a marked
//                  day the pen traces the occasion's own outline instead
//
// The marked days come from the real tables in config.js rather than a list of
// this module's own: TS_MILESTONES (her birthday, the twelve studio albums and
// the re-records), GUEST_DAYS (the guest shelf's birthdays) and TS_LORE_DAYS
// (the days the songs put a date on). A Taylor day wears its album's colour,
// honouring the colour-blind palette setting; a guest day wears its own pass ink,
// which is not an album colour and so is not part of that setting.
//
// The printed type (title, weekdays, dates, small print) is letterpress: each
// glyph carries a pale lip where the stock it bit into catches the light, and
// its own density of ink. See pressSheet.
//
// The hand marks use seeded jitter: stable within a day so nothing flickers
// on re-render, but each day's slash gets its own angle, length and bow, and
// the pen loop tilts differently every day. The pad is re-rendered whenever
// app.js says the day has turned (refreshDateSurfaces), so a page left open
// overnight crosses off the day and moves the loop. Purely decorative and
// non-interactive, like every desk prop; if the markup isn't there it does
// nothing.

import { TS_MILESTONES, TS_LORE_DAYS, GUEST_DAYS, guestInk, guestShelfState, ALBUM_COLORS, CB_ALBUM_COLORS } from "./config.js";
import { loadSettings, deskDayKey, loadDailyResult } from "./storage.js";
import { MONTH_SEASON, southernSeasons, seasonMonth } from "./season.js";
import { rng } from "./zine.js";

const SVG = "http://www.w3.org/2000/svg";
const svg = document.querySelector(".di-calendar svg");

const el = (name, attrs, text) => {
  const n = document.createElementNS(SVG, name);
  for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
  if (text != null) n.textContent = text;
  return n;
};
const clear = (g) => { while (g.firstChild) g.removeChild(g.firstChild); };
// The letter-spacing a text element is set in, in user units. SVG adds it after EVERY glyph,
// the last one included, and text-anchor="middle" centres that whole advance, so a tracked
// label sits half its tracking left of its anchor: the weekday initials sat 0.3 left of
// their columns this way. Anything centred on a column or on the sheet adds half of it back.
const tracking = (node) => (node && parseFloat(getComputedStyle(node).letterSpacing)) || 0;

// Cheap seeded jitter in [0,1): stable for a given seed, so the pen work
// looks human without changing between renders on the same day.
const jit = (seed) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// --- grid geometry (matches the card drawn in index.html) ---
const COL0 = 46, CW = 26.3;             // centre of first column + pitch
const colX = (c) => COL0 + c * CW;
const WEEK_Y = 133;                     // weekday-initial baseline
const ROW0 = 152, ROW0_SIX = 149;       // first date row anchor, and on a six-week sheet (see fitRows)
const RH_MIN = 22, RH_SHORT = 30;       // the row pitch's floor, and its ceiling on a four-week sheet
let rowTop = ROW0, RH = RH_MIN;         // this sheet's first row and pitch, set by fitRows
const rowY = (r) => rowTop + r * RH;
const NUM_DY = 4.3;                     // baseline of the numerals below the row anchor
// The numeral's OPTICAL centre, which is what the hand marks aim at and is not the row
// anchor: Courier Prime's cap height is 0.583em, so an 11.8px figure sits from 3.4 above
// its baseline to the baseline itself, centred 4.3 - 3.4 = 0.9 below the anchor. The
// strike and the pen loop both centre here; the printed grid still hangs off cy.
const NUM_CY = 0.9;
// A neighbouring month's date, sized in styles.css at 7.6px, whose 2.2 half cap height puts its
// centre on the same line as the month's own figures.
const OTHER_DY = NUM_CY + 2.2;
// How far below the row anchor an occasion's frame reaches (the heart's point and the
// tree's trunk are the deepest), so the small print knows where the grid's ink ends.
const FRAME_FOOT = 12.4;

const MONTHS = ["January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"];
const DOW = ["S", "M", "T", "W", "T", "F", "S"];

// The cake's icing pink: the colour her birthday's frame is washed in and its date printed in.
const CAKE_ICING = "#ec85aa";

// One mark per calendar square. Oct 27 is both 1989 and 1989 (Taylor's Version),
// and two hearts will not fit in a 26px cell, so the earlier, original release
// wins the square (they share an album colour anyway, so the day still reads as
// 1989's). Her birthday outranks everything; a lyric day yields to a release.
// `songday` is a milestone-table entry for a day a SONG is about rather than a day
// something shipped, so it outranks a bare lyric day but yields to any real release.
// It must be listed: an absent kind makes RANK[kind] undefined, and every comparison
// against undefined is false, which silently ranks that kind last as a challenger and
// first as an incumbent depending only on table order.
// A guest's birthday sits below everything of hers and above a bare lyric day, the same
// order the start-page slip resolves in (dayNote in app.js): it is her notebook, so on a
// shared square she speaks, but a birthday still outranks a date a song merely names.
const RANK = { birthday: 0, album: 1, tv: 2, songday: 3, guest: 4, lore: 5 };
const DAY_MARK = new Map();
// Every row on a day, not just the winner, for the small print: Oct 27's square shows one
// heart but its key names both records.
const DAY_ROWS = new Map();
for (const m of [...TS_MILESTONES, ...GUEST_DAYS, ...TS_LORE_DAYS]) {
  const held = DAY_MARK.get(m.md);
  if (!held || RANK[m.kind] < RANK[held.kind]) DAY_MARK.set(m.md, m);
  if (!DAY_ROWS.has(m.md)) DAY_ROWS.set(m.md, []);
  DAY_ROWS.get(m.md).push(m);
}
const mdKey = (m, d) => `${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

// A graphite stroke across a spent day, corner to corner of its square, the way a day really
// gets crossed off a desk pad. The length comes from the SQUARE, not from the numeral: little
// ticks fitted to each figure turned a late month into a field of noise, where a stroke the
// size of the square falls into a rhythm and leaves the days still to come standing clear.
// It is centred on NUM_CY, because the row anchor is not where the figure is.
//
// A day with an occasion on it is not struck at all. A slash through a heart is a slash through
// the number the heart is holding, and you don't cross out a date you drew a heart round.
//
// Angle, length, bow, offset AND pressure are jittered per date. The pressure is the
// point: twenty-five squares of identical stroke-width and opacity read as one stamp
// repeated, which is the opposite of the "crossed off on different mornings" the rest
// of the geometry is trying to say. Weight and opacity are set here rather than in the
// stylesheet, since a CSS declaration would win over a presentation attribute.
const strike = (cx, cy, s, pen) => {
  const a = (-38 - jit(s) * 15).toFixed(1);
  const L = 18 + jit(s + 7) * 5;
  const bow = 0.5 + jit(s + 13) * 0.9;
  const dx = (jit(s + 3) - 0.5) * 2, dy = (jit(s + 5) - 0.5) * 1.8;
  return el("path", {
    d: `M${(-L / 2).toFixed(1)} ${(bow * 0.7).toFixed(1)} Q0 ${(-bow * 0.5).toFixed(1)} ${(L / 2).toFixed(1)} ${(-bow).toFixed(1)}`,
    // a ballpoint has one width and one ink, whatever the hand does, where a pencil has neither
    class: pen ? "pen" : null,
    "stroke-width": (pen ? 1.15 + jit(s + 17) * 0.2 : 0.9 + jit(s + 17) * 0.6).toFixed(2),
    opacity: (pen ? 0.74 + jit(s + 23) * 0.1 : 0.34 + jit(s + 23) * 0.22).toFixed(2),
    transform: `translate(${(cx + dx).toFixed(1)} ${(cy + NUM_CY + dy).toFixed(1)}) rotate(${a})`
  });
};
// --- the pad itself --------------------------------------------------------------------------
//
// The pad is as thick as the year has left. January sits on eleven spare sheets and December on
// none, so the stack is drawn from the month rather than fixed, down to a greyboard back, and
// December's lifted corner shows the bare board where every other month shows the next sheet.
const SHEET = { x: 21, y: 76, width: 208, height: 212, rx: 6 };
const SHEET_STEP = 0.5;                 // how far each spare sheet shows past the one above it
const GREYBOARD = "#8d7a5a", NEXT_SHEET = "#ddd1b2";
function drawStack(stack, under, m) {
  clear(stack);
  const left = 11 - m;
  const sheet = (off, attrs) => el("rect", { ...SHEET, x: SHEET.x + off, y: SHEET.y + off, ...attrs });
  const back = sheet(left * SHEET_STEP, { fill: GREYBOARD, stroke: "#6e5d42", "stroke-width": 0.5 });
  back.setAttribute("transform", "translate(1.5 1.8)");
  stack.appendChild(back);
  for (let i = left; i >= 1; i--) {
    stack.appendChild(sheet(i * SHEET_STEP, { fill: i % 2 ? "#e6dcc1" : "#d8ccac", stroke: "#b7a985", "stroke-width": 0.3 }));
  }
  under.setAttribute("fill", left ? NEXT_SHEET : GREYBOARD);
}

// The specks in the pulp of a lightly recycled cotton stock: fine dark inclusions, paler flecks
// and a few stray fibres. Each sheet is a different piece of paper, so the scatter is seeded by
// the month and only redrawn when the month turns. They are kept small and faint on purpose: at
// desk size you should feel them rather than see them, and a fleck big enough to pick out beside
// a figure starts to read as a full stop. Plain paths under the type, so this adds no filter.
function drawFlecks(g, seed) {
  if (g.dataset.seed === String(seed)) return;
  g.dataset.seed = seed;
  clear(g);
  const rand = rng(seed);
  const atX = () => SHEET.x + rand() * SHEET.width, atY = () => SHEET.y + rand() * SHEET.height;
  const speck = (x, y, r) => {
    const a = rand() * 6.28, squash = 0.55 + rand() * 0.45;
    const p = (t, k) => `${(x + Math.cos(t) * k).toFixed(1)} ${(y + Math.sin(t) * k).toFixed(1)}`;
    return `M${p(a, r)}L${p(a + 2.1, r * squash)}L${p(a + 4.2, r)}Z`;
  };
  let dark = "", pale = "", fibres = "";
  for (let i = 0; i < 150; i++) dark += speck(atX(), atY(), 0.2 + rand() * rand() * 0.42);
  for (let i = 0; i < 170; i++) pale += speck(atX(), atY(), 0.3 + rand() * 0.55);
  for (let i = 0; i < 34; i++) {
    const x = atX(), y = atY(), a = rand() * 6.28, len = 1.6 + rand() * 3.6, bend = (rand() - 0.5) * 1.6;
    const mx = Math.cos(a) * len / 2 - Math.sin(a) * bend, my = Math.sin(a) * len / 2 + Math.cos(a) * bend;
    fibres += `M${x.toFixed(1)} ${y.toFixed(1)}q${mx.toFixed(1)} ${my.toFixed(1)} ${(Math.cos(a) * len).toFixed(1)} ${(Math.sin(a) * len).toFixed(1)}`;
  }
  g.appendChild(el("path", { d: pale, fill: "#b49a70", opacity: 0.42 }));
  g.appendChild(el("path", { d: dark, fill: "#5e4a33", opacity: 0.28 }));
  g.appendChild(el("path", { d: fibres, fill: "none", stroke: "#a8906a", "stroke-width": 0.26, "stroke-linecap": "round", opacity: 0.38 }));
}

// --- the month's own mark, in the title line ---
//
// One drawing per month rather than one per season, so tearing a sheet off
// always changes something. Each is drawn in a 0 0 24 24 box centred on 12,12,
// as open pen line: no fills and no shading, the same ink-on-paper rule the
// rest of the page keeps. Nothing is symmetrical on purpose: rays, arms,
// leaves and needles all differ, like marks made by a hand rather than a font.
//
// Two months are drawn around what the GRID already stamps on them, because the
// same object twice on one sheet reads as a mistake: the sheet that stamps a
// salt shaker (the 1st, for "august") does not draw one in the title, and the
// sheet that stamps a birthday cake (the 13th) does not draw one either.
// Both rotations below were checked against that, so a southern August takes
// the mitten and a southern December the sun.
//
// The array is indexed NORTHERN: [0] is January's snowflake. A southern
// notebook turns the whole set half a year, drawings and washes together, so
// its September sheet wears the sprig over a green wash rather than the acorn.
// See seasonMonth. The seasonal eggs (December snowfall, the Halloween-week
// leaves) do not turn with it: those are tied to real dates in her calendar
// rather than to the weather outside the window.
const MONTH_MARKS = [
  { name: "snowflake", ink: [
    "M12 3.6 V20.3", "M5.1 7.6 L19.1 16.2", "M19.3 7.9 L4.9 16.4",
    "M12 6.6 L9.6 4.5", "M12 6.9 L14.6 4.9", "M12 17.2 L14.3 19.4",
    "M7.9 9.4 L7.3 6.6", "M16.6 14.6 L17.4 17.4", "M16.4 9.6 L17.2 6.9"] },
  { name: "mitten", ink: [
    // the thumb stands up and out and the cuff is ribbed: a thumb curled back into the hand was a mug's
    // handle, and two strokes on the hand were a pair of eyes
    "M9 17 C7.9 15.4 5.3 13.9 4.2 11.8 C3.4 10.2 5.2 8.9 6.6 10.1 L8.7 12.1 C8.2 8.9 8.5 5.2 11.7 4 C14.9 2.9 17 5.4 16.9 8.9 C16.8 11.8 16.2 14.2 16.4 16.8",
    "M8.3 17.2 Q12.5 16.4 17 16.9 L17.4 20.6 Q12.8 20.4 8.4 21.1 Z",
    "M10.6 17.1 L10.7 20.5", "M12.8 17 L13 20.3", "M15 17 L15.2 20.2"] },
  { name: "sprig", ink: [
    "M12.4 21.2 C11.6 16.4 11.5 11.6 12.9 6.2",
    "M12.1 15.6 C8.4 15.7 6.1 13.4 6.4 10.3 C9.7 10.2 11.9 12.4 12.1 15.6 Z",
    "M12.6 11.4 C12.9 8.2 15.3 6 18.3 6.5 C18.2 9.5 15.8 11.6 12.6 11.4 Z",
    "M12.9 6.2 C12.9 4.4 14 3.2 15.4 3.4"] },
  { name: "rain cloud", ink: [
    "M7.2 14.6 C4.8 14.6 3.2 13.2 3.5 11.4 C3.8 9.8 5.4 9 7.1 9.5 C7.1 6.4 9.7 4.4 12.7 5 C15.2 5.5 16.9 7.6 16.8 10 C18.9 9.6 20.6 10.9 20.4 12.6 C20.2 14 19 14.7 17.3 14.6 Z",
    "M8.4 17.2 L7.2 20.6", "M12.6 17.4 L11.2 21.4", "M16.2 17.4 L15.4 19.8"] },
  { name: "blossom", ink: [
    "M12 5 C14.3 5 15.7 6.9 15 8.9 C17 8 19 9.2 19 11.3 C19 13.2 17.3 14.4 15.3 13.8 C16.3 15.7 15.4 17.8 13.4 18.2 C11.6 18.6 10.1 17.4 9.9 15.5 C8.4 16.9 6.2 16.4 5.4 14.5 C4.7 12.8 5.7 11.1 7.6 10.9 C6.2 9.5 6.7 7.3 8.6 6.6 C9.9 6.1 11.2 6.6 11.8 7.8",
    "M9.8 11.6 A2.1 2.1 0 1 0 14 11.6 A2.1 2.1 0 1 0 9.8 11.6 Z",
    "M13.8 18.4 C14.6 20 16.2 20.8 18.3 20.5"] },
  { name: "sun", ink: [
    "M16.4 8.1 C18.4 10.3 18.1 13.6 15.7 15.4 C13.2 17.2 9.9 16.6 8.3 14.2 C6.7 11.7 7.6 8.5 10.2 7.2 C12 6.3 14.4 6.6 16.1 8.3",
    "M12.2 4.9 V2.2", "M17.9 6.4 L19.9 4.2", "M19.4 11.6 H22.4", "M18 17.2 L19.6 19",
    "M12.1 19 V21.7", "M6.4 17.4 L4.3 19.8", "M5.2 11.7 H2.1", "M6.2 6.3 L4.5 4.6"] },
  { name: "sun over water", ink: [
    "M6.6 13.4 C6.6 10.2 9 7.7 12.1 7.7 C15.1 7.7 17.6 10.1 17.6 13.2",
    "M12.1 4.6 V2.4", "M18.6 7.2 L20.2 5.4", "M5.8 7.4 L4.1 5.7",
    "M3.2 15.4 C5.6 14.2 7.2 16.4 9.6 15.3 C11.9 14.2 13.4 16.3 15.8 15.3 C18 14.4 19.2 15.6 21 15.2",
    "M3.6 19.4 C6 18.2 7.6 20.3 10 19.3 C12.3 18.3 13.8 20.2 16.2 19.3"] },
  { name: "iced tea", ink: [
    "M7.8 8.6 L9.5 20.6 C9.7 21.5 14.3 21.5 14.5 20.6 L16.2 8.6",
    "M7.8 8.6 C7.8 7.7 16.2 7.7 16.2 8.6",
    "M13.9 8.2 L17.6 3.4",
    "M8.4 12.4 C10.8 13.1 13.4 13.1 15.6 12.3",
    "M10.4 15.2 L12.9 14.4 L13.6 16.6 L11.1 17.4 Z"] },
  { name: "acorn", ink: [
    "M7.4 11.4 C7.4 16.2 9.6 20.4 12.4 20.4 C15.2 20.4 17.2 16.2 17 11.4",
    "M6.6 11.6 C6.6 9.6 9.2 8.2 12.3 8.2 C15.4 8.2 17.8 9.7 17.7 11.6 C17.7 12.3 14.9 12.6 12.3 12.6 C9.5 12.6 6.6 12.3 6.6 11.6 Z",
    "M9.4 8.6 L9 12.2", "M13.2 8.3 L13.6 12.4",
    "M12.4 8.2 C12.2 6.2 12.8 5 14.4 4.2"] },
  { name: "falling leaf", ink: [
    "M13.6 3.6 C17.3 6.7 19.3 10.4 18.4 13.6 C17.5 16.7 14.2 18.8 10.3 19.7 C8 15.8 6.5 11.3 8 8.3 C9.1 6.1 11.1 4.5 13.6 3.6 Z",
    "M10.3 19.7 C11.4 15.3 12.4 9.5 13.6 3.6",
    "M11 17 L14.2 16.2", "M11.8 13.4 L16 12.4", "M12.7 9.4 L15.7 9.2", "M11.4 15.2 L8.5 13.9",
    "M10.3 19.7 C9.6 21 8.3 21.6 6.8 21.3"] },
  { name: "bare twig", ink: [
    "M15.6 21.4 C13.4 16.8 11.6 11 11.2 3.4",
    "M12.6 15.4 C10.2 14.6 8.4 12.6 7.2 9.6",
    "M11.8 10.6 C13.4 9.2 15.6 8.4 18.2 8.2",
    "M11.3 6.4 C10.2 5.2 9.4 3.8 9 2.2",
    "M9.8 12.9 C8.6 12.6 7.6 11.9 6.9 10.8"] },
  { name: "fir sprig", ink: [
    "M12.7 21.4 C12 15.4 11.7 9.2 12.1 3.2",
    "M12.1 3.2 C11.2 4.4 10.6 5.8 10.4 7.4",
    "M12 7.2 L8.8 9.8", "M12 7.5 L15.2 9.4",
    "M11.9 11.6 L7.9 14.2", "M12 11.9 L16.1 13.9",
    "M12.3 16.2 L7.4 18.6", "M12.4 16.4 L16.8 18.2"] }
];

// The smudge under the mark: a quick pass of highlighter, shrunk to the mark and
// given its own lopsided edges. Its colour is the
// season's, which is decoration and not information; the drawing is what says
// which month it is, so it does not need a colour-blind alternative the way
// the album-coloured hearts below do.
const MARK_WASH_D = "M3.4 8.6 C5.4 5.6 9 4.6 13.4 4.9 C18 5.2 20.6 7.4 20.4 11.6 C20.2 15.8 18.4 19 14.2 19.6 C9.4 20.3 5.2 19.2 3.6 16.2 C2.4 14 2.2 10.4 3.4 8.6 Z";
const SEASON_WASH = { spring: "#6f8f4a", summer: "#c8912a", autumn: "#b0603a", winter: "#5a7c94" };
// The hemisphere list and the month-to-season table live in js/season.js, shared with the
// Seasons start button so the pad and the button always agree.
const MARK_SCALE = 1.04;                // the 24-box drawn at ~25px, a touch taller than the title line
const MARK_GAP = 7;                     // paper between the mark and the M of the month

// The mark goes to the LEFT of the month, and the two are centred TOGETHER: the
// title alone is anchored middle at x=125, which on SEPTEMBER, the longest
// month, would hang the mark three points off the left edge of a sheet that
// starts at 21. Nudging the title right by half the mark's block is also what
// the eye reads as centred, so it costs nothing to be correct here.
//
// The offset is measured from the title's real bounding box rather than a fixed
// x, because the month names are wildly different lengths and the serif face is
// whatever the machine has. That measurement is the one catch: the pad is a
// desktop-only prop inside a `display: none` layer on a narrow window (and off
// entirely on the bare desk density), and getBBox on unlaid-out text answers
// zero. So an unmeasurable pad gets no mark and waits: see watchForLayout.
function drawMonthMark(svg, title, m, seed) {
  title.removeAttribute("transform");
  const b = title.getBBox();
  if (!b.width) return false;
  const sm = seasonMonth(m);
  const mark = MONTH_MARKS[sm];
  const size = 24 * MARK_SCALE;
  // The year's trailing tracking is inside the measured box but carries no ink, so it is
  // added back here or the whole block sits half of it left of the sheet's centre.
  const shift = (size + MARK_GAP + tracking(title.querySelector(".cal-year"))) / 2;
  title.setAttribute("transform", `translate(${shift.toFixed(1)} 0)`);
  const g = el("g", { class: "cal-season", transform:
    `translate(${(b.x - MARK_GAP - size + shift).toFixed(1)} ${(b.y + b.height / 2 - size / 2).toFixed(1)}) scale(${MARK_SCALE})` });
  const inner = el("g", { transform: `rotate(${(-9 + jit(seed) * 18).toFixed(1)} 12 12)` });
  inner.appendChild(el("path", { d: MARK_WASH_D, class: "cal-wash",
    fill: SEASON_WASH[MONTH_SEASON[sm]], opacity: 0.34 }));
  for (const d of mark.ink) {
    inner.appendChild(el("path", { d, fill: "none", stroke: "#55412a", "stroke-width": 1.05,
      "stroke-linecap": "round", "stroke-linejoin": "round" }));
  }
  g.appendChild(inner);
  title.parentNode.insertBefore(g, title);
  return true;
}

// A pad that could not be measured is one that is not on screen yet: too narrow
// a window, or the desk props switched off and switched back on. Rather than
// couple this module to the breakpoint or to the density setting, watch the pad
// itself and re-render the first time it really appears. Two ways in, because
// neither covers both routes on its own: the observer catches the props being
// switched back on, and the resize listener catches a widened window even on a
// tab that is not painting frames. Capped, so a pad that somehow stays
// unmeasurable cannot spin.
let layoutWatch = null, layoutTries = 0;
function stopLayoutWatch() {
  if (!layoutWatch) return;
  layoutWatch.io?.disconnect();
  window.removeEventListener("resize", layoutWatch.onResize);
  layoutWatch = null;
}
function watchForLayout(svg) {
  if (layoutWatch || layoutTries >= 3) return;
  layoutTries++;
  // A resize while the pad is still hidden is not a try: a narrow window dragged wider fires
  // dozens of them before the pad appears, and they used to spend the cap before it did.
  const retry = () => { if (!svg.getBoundingClientRect().width) return; stopLayoutWatch(); refresh(); };
  const io = typeof IntersectionObserver === "undefined" ? null
    : new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) retry(); });
  layoutWatch = { io, onResize: retry };
  window.addEventListener("resize", retry);
  io?.observe(svg);
}

// The ink a day's mark is drawn in, and whether it is drawn hollow. One answer for the mark
// and for the numeral it red-letters, so the two can never disagree.
//
// A guest whose name is on the shelf but whose catalogue has not arrived is drawn hollow,
// the same way a lyric day is: on this pad hollow has always meant "marked, but not the
// real thing", and an announced name has no pass to be coloured by.
// guestShelfState, not simply "has no ink": an id that is on NEITHER roster has no ink
// either, and drawing that hollow would dress a typo up as a deliberate state. It falls
// through to the filled fallback taupe instead, which looks dull, which is the right way
// for a mistake to look. __dev.guestday.missing() names it.
// A guest day is coloured by its pass, not by an album: guestInk is the one place that
// lookup lives, so a re-inked pass re-inks its square here too.
function markInk(mark, colors) {
  if (mark.kind === "birthday") return { color: CAKE_ICING, hollow: false };
  const soft = mark.kind === "guest" && guestShelfState(mark.guest) === "announced";
  const color = mark.kind === "guest"
    ? (guestInk(mark.guest)?.accent || "#8a7c62")
    : (mark.ink || (mark.album && colors[mark.album]) || "#8a7c62");
  return { color, hollow: mark.kind === "lore" || soft };
}

// A mark's colour as TYPE. Era inks were picked to fill a heart, and a few of them (Billie's
// lime, TTPD's sand, the snow blue) are too pale to read as an eleven-pixel figure on cream.
// So the colour is taken down its own hue, a step at a time, until it holds 4.5:1 against the
// finished sheet with the mark's smudge on it; a dark era passes the first test and barely moves.
// The outline round the figure asks for 3:1, so it stays nearer the era's own colour.
const hexRgb = (hex) => {
  const c = hex.replace("#", "");
  const n = c.length === 3 ? [...c].map((h) => h + h).join("") : c;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
};
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const PAPER = hexRgb("#f4ecd8");
function typeInk(hex, want = 4.5) {
  const rgb = hexRgb(hex);
  // the paper the figure really stands on: the sheet with this colour's own smudge over it (drawFrame)
  const ground = luminance(PAPER.map((v, i) => v * 0.74 + rgb[i] * 0.26));
  let out = rgb;
  for (let k = 0.12; k <= 0.9; k += 0.04) {
    out = rgb.map((v) => Math.round(v * (1 - k)));
    if ((ground + 0.05) / (luminance(out) + 0.05) >= want) break;
  }
  return "#" + out.map((v) => v.toString(16).padStart(2, "0")).join("");
}

// --- the days that matter -------------------------------------------------------------------
//
// An occasion is not a sticker beside the date: the owner draws it AROUND the date, in the
// era's pen, over a smudge of the era's colour. That is the same two layers the month's own
// drawing wears in the title (MARK_WASH_D under an open pen line), grown to hold a number. A
// release, a songday and a lyric day are a heart; her birthday is a cake with the date on its
// front and three candles over it; a guest's birthday is a crown (we all got crowns); 25
// December stands in the bottom tier of a tree, the 24th rides in the side of a car bringing
// that tree home on its roof, the 31st fills a champagne glass, and the 1 of August is inside the
// salt shaker.
// scripts/ui/calendar-occasions.html is the board it was picked from, beside three others.
//
// A hollow day is PENCILLED IN: the outline in the strikes' graphite with no colour under
// it, which is exactly what pencilling something in means. That covers a guest announced but
// not on the shelf yet, and a lyric day, the pad's two "marked, but not the real thing" states.
//
// Every frame is drawn in a box centred on the numeral's optical centre, sized so a two-digit
// figure (13.2 by 6.4) has a hand's clearance all round; a one-digit day draws it smaller all
// round rather than narrower, or a heart round a "3" stretches into a balloon.
const GRAPHITE = "#6a6357";
const FRAMES = {
  // the date on the cake's front: sponge, a row of icing scallops under the top edge, a plate,
  // and three candles of different heights
  cake: {
    d: "M-10.2 6.2 L-10 -3.8 Q-10 -6 -7.6 -6.1 L7.8 -6.3 Q10.4 -6.3 10.4 -3.9 L10.6 6 Z",
    seams: "M-10 -3.9 Q-8.6 -3.6 -8 -4.6 Q-7.2 -3.4 -6 -4.4 M-1.4 -4.5 Q-0.4 -3.5 0.8 -4.6 M5.4 -4.6 Q6.6 -3.6 7.6 -4.7 Q8.6 -3.7 10.2 -4.2 M-12.6 6.9 Q0 7.7 12.4 6.6",
    candles: [[-5.6, -6.1, -9.4], [0.3, -6.3, -10.2], [5.9, -6.3, -9.2]],
  },
  // the date in the band: three points at three heights, valleys cut well clear of the seam,
  // a bead on each point so it reads as a crown and not a fence
  crown: {
    d: "M-10.2 5.4 L-10.8 -4.4 L-11.1 -10.6 L-5.6 -5.8 L0.2 -12.6 L5.9 -6.1 L10.9 -10.1 L10.6 -4.4 L10.4 5.2 L-10.6 5.5",
    seams: "M-10.7 -4.1 Q0 -3.5 10.6 -4.4",
    beads: [[-11.1, -11.6, 0.85], [0.2, -13.8, 1], [10.9, -11.1, 0.8]],
  },
  // the 1 of January in a polaroid, champagne in the picture and glitter on the floor round it
  // The print hangs low so that its picture, and not the whole card, is centred on the date: centred on
  // the card, the 1 stood with its foot on the picture's bottom edge
  polaroid: {
    d: "M-9 -9.4 L8.8 -9.7 L9.1 13.2 L-8.8 13.4 Z",
    seams: "M-6.6 -7 L6.5 -7.2 L6.7 7 L-6.5 7.1 Z",
    wash: ["M-6.6 -7 L6.5 -7.2 L6.7 7 L-6.5 7.1 Z", "#e6b84f"],
    glitter: [[-13, -4.7, 1.5], [13.2, -7.4, 1.2], [12.9, 6.4, 1.7], [-12.4, 9.4, 1.2]],
    lean: -7,
  },
  // the date in the bottom tier, which is drawn wide enough to hold it
  tree: {
    d: "M0.3 -13 L4.6 -8.2 L3 -8 L9.2 -2.6 L7.2 -2.4 L12 5 L-11.8 5.2 L-7 -2.3 L-9 -2.5 L-3.2 -8 L-4.8 -8.2 Z",
    seams: "M-1.6 5.3 L-1.7 8.3 L1.8 8.2 L1.6 5.2",
    // what the red pen does on the day itself: a star on the tip and garlands hung over the date. Gone
    // right round in red, the tree was a warning sign
    today: "M-3.3 -9.4 Q0 -7.2 3.5 -9.6 M-6.6 -5.3 Q-3.4 -3.6 0.2 -4.7 Q3.6 -3.7 6.9 -5.5",
    star: "M0.5 -17.8 L1.6 -15.3 L4.2 -15 L2.2 -13.2 L2.8 -10.6 L0.4 -12 L-1.8 -10.5 L-1.3 -13.1 L-3.3 -14.7 L-0.7 -15.2 Z",
  },
  // the 24th in the side of the car, the tree lying on its roof. The wheels sit low and wide so
  // neither one touches the date's feet
  car: {
    d: "M-11.9 6 L-11.9 0.8 L-9.6 -4.3 Q-9.2 -5.1 -7.8 -5.1 L10 -5.3 Q11.6 -5.2 11.7 -3.7 L11.9 5.8 Z",
    seams: "M-10.6 -8.4 L-4.6 -11.4 L-4.8 -10 L1.6 -12.8 L1.4 -11.2 L8 -13.2 L8.3 -6 L1.5 -6.7 L1.7 -5.6 L-4.7 -7 L-4.5 -5.9 Z M8.2 -10.6 L10.8 -10.7 L10.9 -8.6 L8.3 -8.5",
    wheels: [[-7.2, 6.9], [7.4, 6.7]],
  },
  // the 31st in a champagne glass, one of the note's two seen upright, wide enough in the bowl to hold
  // it. `wash` is the wine: the smudge fills the glass that far in champagne, not to the brim in ink
  toast: {
    d: "M-9.8 -9.6 L9.7 -9.8 Q11.4 -3.6 10.2 0.6 Q8.4 6 1 7.4 L0.9 10.2 Q4.4 10.5 4.9 11.5 L-4.9 11.6 Q-4.3 10.5 -0.9 10.2 L-1 7.4 Q-8.6 6 -10.3 0.7 Q-11.5 -3.5 -9.8 -9.6 Z",
    seams: "M-10.7 -5.3 Q-5.4 -4.7 0 -5.2 Q5.4 -5.7 10.7 -5.2",
    wash: ["M-10.7 -5.3 Q-5.4 -4.7 0 -5.2 Q5.4 -5.7 10.7 -5.2 Q11 -2.2 10.2 0.6 Q8.4 6 0 7.4 Q-8.6 6 -10.3 0.7 Q-11 -2 -10.7 -5.3 Z", "#e6b84f"],
    beads: [[-4.6, -7.4, 0.55], [0.4, -8, 0.7], [4.9, -7.3, 0.5]],
  },
  // the 1 of August in the shaker's body, the holes in an arc high on the cap. Neck narrower
  // than the cap, cap narrower than the lip, lip narrower than the body: config.js's note on
  // SALT_SHAKER_D is why (a jar and a padlock are what this turns into otherwise)
  salt: {
    d: "M-5.2 5.8 Q-5.8 5.8 -5.8 5 L-5.6 -2.4 Q-5.4 -4.2 -3.2 -4.8 L-3 -5.6 L-4.4 -6.2 Q-4.6 -6.9 -3.8 -7 Q-3.6 -9.8 0 -10 Q3.6 -9.8 3.8 -7 Q4.6 -6.9 4.4 -6.2 L3 -5.6 L3.2 -4.8 Q5.4 -4.2 5.6 -2.4 L5.8 5 Q5.8 5.8 5.2 5.8 Z",
    cap: "M-3 -5.5 L-4.4 -6.2 Q-4.6 -6.9 -3.8 -7 Q-3.6 -9.8 0 -10 Q3.6 -9.8 3.8 -7 Q4.6 -6.9 4.4 -6.2 L3 -5.5 Z",   // metal, so it is solid in the pen's ink
    holes: [[-1.9, -7.9], [0, -8.7], [1.9, -7.8]],
  },
};

// The heart, drawn fresh for every day it marks, so no two on a sheet are the same heart.
// The difference is in its CHARACTER, set for the whole heart at once: plumper or slimmer,
// taller or squatter, rounder lobes or flatter ones, a softer point or a sharper one, a
// deeper cleft or a shallower one. Those keep every heart well made, because both sides
// change together. On top of that each of the six points (the cleft, each lobe's crown and
// widest reach, the point) gets only a whisper of its own nudge, enough that the lobes are
// never an exact mirror, which is what keeps it hand-drawn rather than stamped.
//
// That split is the lesson of an earlier pass. Varying the six points hard and separately,
// with the point pulled off centre and one lobe leant above the other, gave hearts that were
// dented rather than different: a lopsided heart reads as a slip of the pen, not a hand.
//
// The pen starts at the cleft, goes round the left lobe, down to the point, up the right
// side and home, finishing a hair past where it began, the way a hand closes a heart.
// Starting at the cleft is what keeps the point clean: it is one turn of the pen, a V with
// the sides bowing out as they come into it, and nothing crossing or hooking there. (A
// heart that began and ended AT the point left the stub and the overshoot under it as a
// little tail.) Every range stops where the heart would stop holding its date: the
// slimmest still clears a two-digit figure by a pen's breadth.
function heartPath(seed) {
  const j = (k, a) => (jit(seed + k * 7.3) - 0.5) * 2 * a;
  // the heart's character
  const sx = 1 + j(15, 0.07), sy = 1 + j(16, 0.05);
  const round = 3 + j(17, 0.6);          // how full the lobes are over the top
  const bow = 4.2 + j(18, 0.6);          // how the sides swell into the point
  const cleft = -6.1 + j(19, 0.6);       // how deep the dip between the lobes
  // the hand: a whisper per point, never mirrored
  const w = (k) => j(k, 0.3);
  const C  = [0.2 + w(1), cleft + w(2)];
  const T1 = [-5.7 + w(3), -9.7 + w(4)];
  const L  = [-10.9 + w(5), -3.2 + w(6)];
  const B  = [0.3 + w(7), 10.3 + w(8)];
  const R  = [10.9 + w(9), -3.1 + w(10)];
  const T2 = [5.6 + w(11), -9.7 + w(12)];
  const pt = (q, dx = 0, dy = 0) => `${((q[0] + dx) * sx).toFixed(2)} ${((q[1] + dy) * sy).toFixed(2)}`;
  return `M${pt(C)} C${pt(C, -0.6, -2.3)} ${pt(T1, round * 0.9)} ${pt(T1)} C${pt(T1, -round * 1.1)} ${pt(L, 0, -3.5)} ${pt(L)} ` +
    `C${pt(L, 0, 5.2)} ${pt(B, -bow, -5.1)} ${pt(B)} C${pt(B, bow + w(13), -5.1)} ${pt(R, 0, 5.2)} ${pt(R)} ` +
    `C${pt(R, 0, -3.5)} ${pt(T2, round * 1.1)} ${pt(T2)} C${pt(T2, -round * 0.9)} ${pt(C, 0.7, -2.3)} ${pt(C, 0.3, 0.4)}`;
}

const frameShape = (mark) => (mark.kind === "birthday" ? "cake" : mark.kind === "guest" ? "crown"
  : FRAMES[mark.mark] ? mark.mark : "heart");
// A sheet whose rows are pitched close draws them a little smaller, or a heart's point runs into the
// crown below it (December, whose last row holds the 31st's glass).
const frameScale = (shape, narrow) => (shape === "salt" ? 1.16 : narrow ? 0.8 : RH < 24 ? 0.86 : 0.93);

// evermore's heart always hangs straight over Billie Eilish's crown, and on a sheet with close rows its
// point ran into the crown's top bead. There the crown's middle point is cut down to clear it.
const LOW_CROWN = {
  ...FRAMES.crown,
  d: FRAMES.crown.d.replace("0.2 -12.6", "0.2 -10.4"),
  beads: FRAMES.crown.beads.map(([x, y, r], i) => (i === 1 ? [x, -11.6, r] : [x, y, r])),
};
const underHeart = ({ md }) => {
  const up = DAY_MARK.get(md.slice(0, 3) + String(md.slice(3) - 7).padStart(2, "0"));
  return !!up && frameShape(up) === "heart";
};

// Draws the occasion and hands back its outline and placement, so a today that falls on it
// can be traced over in red (drawTodayTrace) rather than looped round.
function drawFrame(g, mark, cx, cy, colors, s, narrow) {
  const { color, hollow } = markInk(mark, colors);
  const shape = frameShape(mark);
  const F = (shape === "crown" && RH < 24 && underHeart(mark) ? LOW_CROWN : FRAMES[shape]) || {};
  const k = frameScale(shape, narrow);
  // a heart can lean; a cake, a shaker, a car and a tree leaning that far are falling over
  const upright = shape === "heart" || shape === "crown" ? 1 : 0.4;
  const rot = (-5 + jit(s) * 10) * upright + (F.lean || 0);
  const at = `translate(${(cx + (jit(s + 3) - 0.5) * 0.8).toFixed(2)} ${(cy + NUM_CY + (jit(s + 5) - 0.5) * 0.6).toFixed(2)}) ` +
    `rotate(${rot.toFixed(1)}) scale(${k})`;
  const d = shape === "heart" ? heartPath(s) : F.d;
  // the smudge: the same outline filled, a little smaller and off true, the way a quick
  // pass of colour never lands exactly inside the line
  const [washD, wash] = F.wash || [d, color];
  if (!hollow) g.appendChild(el("path", { d: washD, fill: wash, opacity: F.wash ? 0.5 : 0.26, transform: `${at} translate(0.7 0.6) scale(0.95)` }));
  // pen weights are quoted on paper and divided by the frame's scale, so a small heart is
  // drawn with the same pen as a big one
  const pen = hollow ? GRAPHITE : typeInk(color, 3);
  const w = (v) => (v / k).toFixed(2);
  const frame = el("g", {
    transform: at, fill: "none", stroke: pen, "stroke-width": w(hollow ? 0.8 : 0.92),
    "stroke-linecap": "round", "stroke-linejoin": "round", opacity: hollow ? 0.8 : 0.92,
  });
  frame.appendChild(el("path", { d }));
  if (F.seams) frame.appendChild(el("path", { d: F.seams, "stroke-width": w(0.7) }));
  // a wheel is filled with the sheet's own stock, so the car's sill doesn't run through it
  for (const [x, y] of F.wheels || []) {
    frame.appendChild(el("circle", { cx: x, cy: y, r: 2.3, fill: "#f4ecd8" }));
    frame.appendChild(el("circle", { cx: x, cy: y, r: 0.6, fill: pen, stroke: "none" }));
  }
  for (const [x, y, r] of F.beads || []) frame.appendChild(el("circle", { cx: x, cy: y, r, fill: pen, stroke: "none" }));
  for (const [x, y, r] of F.glitter || []) frame.appendChild(el("path", { d: `M${x} ${y - r}L${x + r * 0.7} ${y}L${x} ${y + r}L${x - r * 0.7} ${y}Z`, fill: "#c8952a", stroke: "none" }));
  if (F.cap) frame.appendChild(el("path", { d: F.cap, fill: pen }));
  for (const [x, y] of F.holes || []) frame.appendChild(el("circle", { cx: x, cy: y, r: 0.65, fill: "#f4ecd8", stroke: "none" }));
  for (const [x, y0, y1] of F.candles || []) {
    frame.appendChild(el("path", { d: `M${x} ${y0} L${x - 0.1} ${y1}`, "stroke-width": w(0.8) }));
    frame.appendChild(el("path", {
      d: `M${x - 0.1} ${y1 - 0.5} c1 -0.8 1 -2.1 0 -2.9 c-1 0.8 -1 2.1 0 2.9 z`, fill: hollow ? pen : "#f29030", stroke: "none",
    }));
  }
  g.appendChild(frame);
  return { d: F.today || d, at, k };
}

// The red pen loop around today: a fast ellipse that overshoots past a full turn, plus
// a lighter echo pass rotated off it, a pen going around twice.
//
// The echo used to be quoted at 0.9 wide and 0.45 opaque, offset half a unit and turned
// two degrees, which at this size is invisible: what rendered was one tidy oval, so the
// second pass was a story the drawing never told. It is nearer the main stroke's weight
// now and clearly turned off it. The main stroke has come down from 1.9, which made it
// the heaviest ink on a sheet where everything else is a 1.1 pencil line, and the radii
// have come in so the loop stops crowding the days either side of it in a 26.3 cell.
function drawToday(g, cx, cy, s) {
  const rot = -8 + jit(s) * 15;
  const rx = 9.9 + jit(s + 2) * 1.1, ry = 7.8 + jit(s + 4) * 0.8;
  const d =
    `M${(cx + rx).toFixed(1)} ${(cy - 1.2).toFixed(1)}` +
    ` C${(cx + rx * 1.02).toFixed(1)} ${(cy - ry).toFixed(1)} ${(cx - rx * 1.04).toFixed(1)} ${(cy - ry * 1.06).toFixed(1)} ${(cx - rx).toFixed(1)} ${(cy - 0.6).toFixed(1)}` +
    ` C${(cx - rx * 0.97).toFixed(1)} ${(cy + ry).toFixed(1)} ${(cx + rx * 0.98).toFixed(1)} ${(cy + ry * 1.04).toFixed(1)} ${(cx + rx * 1.01).toFixed(1)} ${(cy - 0.4).toFixed(1)}` +
    ` C${(cx + rx * 1.02).toFixed(1)} ${(cy - ry * 0.55).toFixed(1)} ${(cx + rx * 0.5).toFixed(1)} ${(cy - ry * 0.98).toFixed(1)} ${(cx - rx * 0.35).toFixed(1)} ${(cy - ry * 0.92).toFixed(1)}`;
  g.appendChild(el("path", { d, transform: `rotate(${rot.toFixed(1)} ${cx} ${cy})` }));
  g.appendChild(el("path", { d, class: "echo", transform: `rotate(${(rot + 5.5).toFixed(1)} ${cx} ${cy}) translate(0.9 1)` }));
}

// Today on an occasion. A loop stretched round the heart (or cake, or crown) put a second
// outline round the first, an oval with a heart in it, which read as two marks fighting over
// one square. Instead the red pen goes over the occasion's own outline, twice and a little off
// the era line each time, the way you would trace again a heart you had already drawn: one
// shape, and still the red pen that says "today". The pen weights are the loop's, divided by
// the frame's scale like drawFrame's own, so the trace is the same pen at every frame size.
// A mark already in the pen's red (Red's own two days) hides a red pen gone over it, so there the pen
// draws the heart again outside the first, with a strip of paper between them. It asks the two inks and
// not the album, because the colour-blind palette prints Red orange, which needs no help.
const PEN_RED = [0xb2, 0x3a, 0x3f];
const nearPen = (hex) => hexRgb(hex).reduce((s, v, i) => s + Math.abs(v - PEN_RED[i]), 0) < 70;
function drawTodayTrace(g, { d, at, k }, red) {
  if (red) {
    const pass = (extra, w, cls) => g.appendChild(el("path", { d, class: cls, transform: `${at} ${extra}`, "stroke-linejoin": "round", style: `stroke-width:${(w / k / 1.28).toFixed(2)}px` }));
    pass("translate(-0.1 -0.2) scale(1.28)", 1.3);
    pass("translate(0.3 0.2) rotate(-2.5) scale(1.31)", 0.8, "echo");
    return;
  }
  const pass = (extra, w, cls) => el("path", {
    d, class: cls, transform: `${at} ${extra}`, "stroke-linejoin": "round", style: `stroke-width:${(w / k).toFixed(2)}px`,
  });
  if (d === FRAMES.tree.today) {
    g.append(pass("", 1.35), el("path", { d: FRAMES.tree.star, transform: at, "stroke-linejoin": "round", style: `fill:#b23a3f;opacity:0.9;stroke-width:${(0.5 / k).toFixed(2)}px` }));
    return;
  }
  g.appendChild(pass("translate(0.45 0.35) rotate(1.5)", 1.15));
  g.appendChild(pass("translate(-0.35 0.5) rotate(-2.5) scale(1.03)", 0.8, "echo"));
}

// --- the small print ---------------------------------------------------------------------
//
// Real calendars set their holidays as fine print at the foot of the sheet, and this pad has
// the room: a five-row month leaves a band of bare stock under the last row. Each marked day
// is named there with its number in the mark's ink, so a coloured heart never has to be
// guessed at. It is printed, not written, so it speaks the pad's Courier like the dates.
//
// Where it goes is read off the bare paper rather than fixed: the band under the grid first,
// set to the foot and centred on the sheet like the title; then, on a six-row month, the
// blank squares after the last day and the gap above them. A sheet with room in neither
// prints no key rather than a squeezed one. Every right edge stops short of the curled
// corner, whose fold runs from (211, 288) to (229, 270).
const CURL_X = 207;
// The small print is set as large as the sheet has room for, from the size of the pale dates in the
// empty squares down to the finest a pad prints. Its leading and cap height follow the type.
const KEY_SIZES = [7.6, 7.2, 6.8, 6.4, 6, 5.5];
let KEY_LH = 0, KEY_CAP = 0;
function setKey(g, entries, size, short) {
  g.style.setProperty("--key", size + "px");
  KEY_LH = size * 1.25;
  KEY_CAP = size * 0.583;
  for (const e of entries) e.label = short ? e.short : e.full;
}
// Every setting to try, best first: one or two lines at a size read at a glance, then as many lines
// as it takes. At each size a day's whole name comes before the name fans use.
const KEY_TRIES = [...KEY_SIZES.slice(0, 2).map((s) => [s, 2]), ...KEY_SIZES.map((s) => [s, 9])]
  .flatMap(([size, most]) => [[size, false, most], [size, true, most]]);
// The largest setting that goes under the grid and leaves the rows room: 22.6 is where a full
// December has always stood, and a six-week sheet stands at the floor anyway.
function fitKey(g, entries, rows, lastRowMarked) {
  const lay = ([size, short]) => { setKey(g, entries, size, short); const n = wrapKey(g, entries, KEY_W).length; fitRows(rows, n, lastRowMarked); return n; };
  const pitch = rows > 5 ? RH_MIN : 22.6;
  for (const t of KEY_TRIES) {
    const n = lay(t), ink = rowY(rows - 1) + (lastRowMarked ? FRAME_FOOT : NUM_DY + 1);
    if (n > t[2] || RH < pitch || ink + 5 > KEY_FOOT - (n - 1) * KEY_LH - KEY_CAP) continue;
    // where the short names left room on a line, a day has its whole name back
    if (t[1]) for (const e of entries.toReversed()) { e.label = e.full; if (wrapKey(g, entries, KEY_W - 8).length > n) e.label = e.short; }
    return;
  }
}
const KEY_FOOT = 282.5;                 // the foot line's baseline
const KEY_GAP = 6.5;                    // paper kept between the grid's ink and the small print
const KEY_W = 2 * (CURL_X - 125);       // wide enough, centred on the sheet, to stop short of the curl
const tvShort = (t) => t.replace(" (Taylor's Version)", " (TV)");
// What the key calls a day. A record says its title (both, on a day two share); a songday its
// fan name (`day`), unless that would only say the date back, in which case the row carries a
// `calKey` (August 1st is the song, not "August 1st"); a guest her birthday, or the arrival the
// row names in `calKey` (Wicked and Hannah Montana are not people).
function keyLabel(rows, short) {
  const top = rows.reduce((a, b) => (RANK[b.kind] < RANK[a.kind] ? b : a));
  if (short && (top.calShort || top.guest)) return top.calShort || `${top.name.split(" ")[0]}'s birthday`;   // for a sheet too full for whole names
  if (top.kind === "birthday") return "Taylor's birthday";
  if (top.kind === "album" || top.kind === "tv") {
    return rows.filter((r) => r.kind === "album" || r.kind === "tv").sort((a, b) => a.year - b.year)
      .map((r) => (r.aka ? `${r.title} (debut)` : tvShort(r.title))).join(" & ");
  }
  if (top.kind === "guest") return top.calKey || `${top.name}'s birthday`;
  return top.calKey || top.day || top.title;
}
const keyParts = (e, first) => [
  ...(first ? [] : [{ s: "  ·  " }]),
  { s: String(e.d), ink: e.ink, foil: e.foil },
  { s: " " + e.label },
];
const keyText = (parts) => {
  const t = el("text", { "text-anchor": "middle" });
  for (const p of parts) t.appendChild(el("tspan", p.foil ? { class: "foil" } : p.ink ? { class: "rl", style: `--rl:${p.ink}` } : {}, p.s));
  return t;
};
// Measured in the real face, in the group itself, which it leaves as it found it.
function wrapKey(g, entries, maxW) {
  const width = (parts) => { const t = keyText(parts); g.appendChild(t); const w = t.getComputedTextLength(); t.remove(); return w; };
  const lines = [[]];
  let w = 0;
  for (const e of entries) {
    const ww = width(keyParts(e, !lines.at(-1).length));
    if (lines.at(-1).length && w + ww > maxW) { lines.push([]); w = width(keyParts(e, true)); }
    else w += ww;
    lines.at(-1).push(e);
  }
  return lines;
}
// How tall this sheet's rows can be. A sheet runs to four, five or six weeks and its small print
// to one line or several, so the pitch is what is left between the first row and the foot, which
// is what stops a five-week month leaving a blank band over its small print. Five rows come out
// at CW wherever they can, and that is what makes the squares square. The marks need it: they
// stand about 25 tall, so at a fixed 22 a heart's point ran into the crown on the row below.
// The small print is measured rather than estimated, because a pitch taken from a guess that
// came up a line short left no room for the key at all, and the sheet printed none.
// A six-week sheet has the least room of any, so it lifts its first row towards the weekday
// initials: a busy October on six weeks, with its small print wrapped into the blank squares,
// fits by exactly those three units.
function fitRows(rows, keyLines, lastRowMarked) {
  rowTop = rows > 5 ? ROW0_SIX : ROW0;
  const key = keyLines ? (keyLines - 1) * KEY_LH + KEY_CAP + KEY_GAP : 0;
  const foot = KEY_FOOT - key - (lastRowMarked ? FRAME_FOOT : NUM_DY + 1);
  RH = Math.max(RH_MIN, Math.min(rows > 4 ? CW : RH_SHORT, (foot - rowTop) / (rows - 1)));
}
// Returns the region it printed in, or null when the sheet had no room for it.
function drawKey(g, entries, regions) {
  for (const R of regions) {
    if (!R) continue;
    let lines = wrapKey(g, entries, R.maxW);
    // drawn in to the narrowest measure that keeps the same number of lines, so no day is left alone on the last
    for (let w = R.maxW - 6, t; w > 60 && (t = wrapKey(g, entries, w)).length === lines.length; w -= 6) lines = t;
    const need = KEY_CAP + (lines.length - 1) * KEY_LH;
    if (need > R.bottom - R.top) continue;
    const first = R.foot ? R.bottom - (lines.length - 1) * KEY_LH
      : R.top + (R.bottom - R.top - need) / 2 + KEY_CAP;
    lines.forEach((ln, i) => {
      const t = keyText(ln.flatMap((e, j) => keyParts(e, j === 0)));
      g.appendChild(t);
      t.setAttribute("x", (R.cx + tracking(t) / 2).toFixed(2));
      t.setAttribute("y", (first + i * KEY_LH).toFixed(1));
    });
    return R;
  }
  return null;
}

// --- the neighbouring months ----------------------------------------------------------------
//
// A printed pad carries the dates either side of its month in the squares the month leaves
// empty, small and pale, so the grid is a whole rectangle and a lone 1 at the end of a row is not
// left stranded. They are printed, so they take the press like the other type, and no
// hand mark ever lands on them. The trailing ones give way when the small print has fallen back
// to those same squares on a full six-week sheet: the key says something, and they don't.
function drawNeighbours(g, y, m, firstDay, daysIn, rows, tailFree) {
  const put = (idx, n) => g.appendChild(el("text", {
    x: colX(idx % 7), y: (rowY(Math.floor(idx / 7)) + OTHER_DY).toFixed(1), "text-anchor": "middle", class: "other",
  }, String(n)));
  const before = new Date(y, m, 0).getDate() - firstDay;
  for (let c = 0; c < firstDay; c++) put(c, before + 1 + c);
  if (!tailFree) return;
  for (let i = 0, tail = rows * 7 - firstDay - daysIn; i < tail; i++) put(firstDay + daysIn + i, i + 1);
}

// --- letterpress ----------------------------------------------------------------------------
//
// The pad is a printed object, and good desk pads are letterpress. That process leaves two
// marks, and the type here carries both. The forme bites into the stock, so the far wall of
// every glyph catches the desk lamp: a paper-pale copy set a third of a unit down-right, under
// the glyph, lit from the upper left like every other prop on the desk. And no two impressions
// take quite the same ink, so each glyph gets its own density, seeded by the sheet so it holds
// still between renders.
// Both are below a pixel at 1x; what they change is that the figures stop reading as type laid
// on a screen.
//
// The lip's paint is inline because it has to beat every printed fill on the sheet, the
// weekend red, the year's red and a red-letter day's era ink among them, and a stylesheet rule
// can only outrank those with !important. Splitting into glyphs happens after the lips are
// cut, so a lip stays one quiet unbroken copy.
//
// A foil figure (the 13th, FOIL) is the one exception: foil does not bite, it sits ON the
// stock with its top edge catching the lamp, so its lip is the pale foil a third of a unit
// ABOVE the stamp, and foil goes down evenly, so it takes no ink variance. It stays one piece of
// text for the same reason, so the band of shine in #calFoil crosses the whole figure.
const LIP = "#fffaee", FOIL_LIT = "#fbe6ad";
function pressSheet(texts, seed) {
  for (const t of texts) {
    const foil = t.classList.contains("foil");
    const lip = t.cloneNode(true);
    lip.classList.add("lip");
    lip.setAttribute("aria-hidden", "true");
    lip.setAttribute("transform", `${t.getAttribute("transform") || ""} ${foil ? "translate(-0.12 -0.36)" : "translate(0.3 0.38)"}`.trim());
    lip.style.fill = foil ? FOIL_LIT : LIP;
    lip.style.opacity = foil ? "0.75" : "0.82";
    lip.querySelectorAll("tspan").forEach((sp) => { sp.style.fill = foil ? FOIL_LIT : LIP; });
    t.parentNode.insertBefore(lip, t);
  }
  let k = 0;
  const ink = (floor) => (floor + jit(seed + 500 + ++k) * (1 - floor)).toFixed(2);
  const split = (node, floor) => {
    const frag = document.createDocumentFragment();
    for (const ch of node.textContent) frag.appendChild(el("tspan", { "fill-opacity": ink(floor) }, ch));
    return frag;
  };
  for (const t of texts) {
    if (t.classList.contains("foil")) continue;
    // the big title takes the ink evenly; the small figures wander further
    const floor = t.classList.contains("cal-title") ? 0.9 : 0.84;
    for (const node of [...t.childNodes]) {
      if (node.nodeType === 3) t.replaceChild(split(node, floor), node);
      else if (node.tagName === "tspan") node.replaceChildren(split(node, floor));
    }
  }
}

export function render(now) {
  if (!svg) return;
  // the title's letterpress lip lives beside the title rather than in a cleared group
  svg.querySelectorAll(".cal-title.lip").forEach((n) => n.remove());
  const title   = svg.querySelector(".cal-title");
  const week    = svg.querySelector(".cal-week");
  const marks   = svg.querySelector(".cal-marks");
  const days    = svg.querySelector(".cal-days");
  const key     = svg.querySelector(".cal-key");
  const strikes = svg.querySelector(".cal-strikes");
  const today   = svg.querySelector(".cal-today");
  [week, marks, days, key, strikes, today].forEach(clear);

  const y = now.getFullYear(), m = now.getMonth(), D = now.getDate();
  const seed = y * 384 + m * 31;
  const settings = loadSettings();
  const colors = settings.colorBlindAlbums ? CB_ALBUM_COLORS : ALBUM_COLORS;
  // The first column's day of the week, 0 for Sunday, from the same setting the records calendar
  // reads. Monday first also puts the two weekend columns side by side.
  const weekFrom = settings.weekStart === "sun" ? 0 : 1;
  const dayOfColumn = (c) => (c + weekFrom) % 7;
  const weekend = (c) => dayOfColumn(c) === 0 || dayOfColumn(c) === 6;
  drawStack(svg.querySelector(".cal-stack"), svg.querySelector(".cal-under"), m);
  drawFlecks(svg.querySelector(".cal-flecks"), seed);

  title.textContent = MONTHS[m].toUpperCase();
  title.appendChild(el("tspan", { class: "cal-year", dx: "6" }, String(y)));
  // the month's own mark, left of the title. Not one of the cleared groups
  // above: it lives beside the title rather than in a layer of its own.
  svg.querySelectorAll(".cal-season").forEach((n) => n.remove());
  // An unmeasurable pad (see watchForLayout) gets no mark and no small print, and is drawn
  // again whole the first time it can be measured.
  const measured = drawMonthMark(svg, title, m, seed + 41);
  if (measured) { stopLayoutWatch(); layoutTries = 0; }
  else watchForLayout(svg);

  for (let c = 0; c < 7; c++) {
    const t = el("text", {
      y: WEEK_Y, "text-anchor": "middle",
      class: weekend(c) ? "wknd" : null
    }, DOW[dayOfColumn(c)]);
    week.appendChild(t);
    t.setAttribute("x", (colX(c) + tracking(t) / 2).toFixed(2));
  }

  const firstDay = (new Date(y, m, 1).getDay() - weekFrom + 7) % 7;     // the column the 1st falls in
  const daysIn = new Date(y, m + 1, 0).getDate();
  const rows = Math.ceil((firstDay + daysIn) / 7);
  // The small print comes first, because how many lines it runs to decides how tall the rows can
  // be. Its ink is the same answer its numeral gets below.
  const keyed = [];
  let lastRowMarked = false;
  for (let d = 1; d <= daysIn; d++) {
    const mark = DAY_MARK.get(mdKey(m, d));
    if (!mark) continue;
    keyed.push({ d, ink: typeInk(markInk(mark, colors).color), foil: d === 13, full: keyLabel(DAY_ROWS.get(mdKey(m, d))), short: keyLabel(DAY_ROWS.get(mdKey(m, d)), true) });
    if (firstDay + d - 1 >= (rows - 1) * 7) lastRowMarked = true;
  }
  if (measured && keyed.length) fitKey(key, keyed, rows, lastRowMarked);
  else fitRows(rows, 0, lastRowMarked);
  // How far down each row's ink reaches, numerals or a hung mark, for the small print.
  const inkFoot = Array.from({ length: rows }, (_, r) => rowY(r) + NUM_DY + 1);
  for (let d = 1; d <= daysIn; d++) {
    const idx = firstDay + d - 1;
    const r = Math.floor(idx / 7);
    const c = idx % 7, cx = colX(c), cy = rowY(r);

    const mark = DAY_MARK.get(mdKey(m, d));
    const num = el("text", {
      x: cx, y: (cy + NUM_DY).toFixed(1), "text-anchor": "middle",
      class: weekend(c) ? "wknd" : null
    }, String(d));
    // A gold-letter day. The marked days are printed in their era's ink; the 13th is the
    // notebook's own, so the printer set it in gold foil, every month. It used to wear a gold
    // highlighter swipe in the owner's hand, which read as a smear across the square; this
    // changes the figure itself and adds nothing round it. On 13 December the foil wins over
    // the cake's pink, which is the colour of the corner sticky's own "13" candles anyway.
    if (d === 13) num.classList.add("foil");
    if (mark) {
      const drawn = drawFrame(marks, mark, cx, cy, colors, seed + d * 7, d < 10);
      if (d === D) drawTodayTrace(today, drawn, nearPen(markInk(mark, colors).color));
      inkFoot[r] = Math.max(inkFoot[r], cy + FRAME_FOOT);
      // A red-letter day. Printers have marked the days that matter in a second ink since
      // the first almanacs, which is where the phrase comes from; on this pad the days that
      // matter are hers, so the numeral takes its mark's ink, inside the frame drawn round it.
      // A hollow mark gets no red letter: on this pad hollow means "marked, but not the real
      // thing", and the printer would not have set it in a second ink either.
      const { color, hollow } = markInk(mark, colors);
      if (!hollow) {
        num.classList.add("rl");
        num.style.setProperty("--rl", typeInk(color));
      }
    }
    days.appendChild(num);
    // After the append, so the figure has a computed style to read its tracking from.
    num.setAttribute("x", (cx + tracking(num) / 2).toFixed(2));
    if (d < D && !mark) strikes.appendChild(strike(cx, cy, seed + d, loadDailyResult(`${y}-${mdKey(m, d)}`)));
    if (d === D && !mark) drawToday(today, cx, cy + NUM_CY, seed + 200 + d);
  }

  let keyRegion = null;
  if (measured && keyed.length) {
    const lastCol = (firstDay + daysIn - 1) % 7, last = rows - 1;
    const regions = [
      // under the grid, centred on the sheet like the title and the rule, and wrapped narrow
      // enough that a centred line stays clear of the curl
      { cx: 125, maxW: KEY_W, top: inkFoot[last] + 5, bottom: KEY_FOOT, foot: true },
      // the blank squares after the last day, from just clear of its figure and its mark,
      // and up into the gap under the row above
      6 - lastCol >= 2 && {
        cx: (colX(lastCol) + 13 + Math.min(colX(6) + 12, CURL_X)) / 2,
        maxW: Math.min(colX(6) + 12, CURL_X) - colX(lastCol) - 17,
        top: inkFoot[last - 1] + 3.5, bottom: KEY_FOOT,
      },
    ];
    // On a full six-week sheet it moves to the blank squares, again at the largest size that fits.
    keyRegion = drawKey(key, keyed, [regions[0]]);
    for (const [size, short] of keyRegion ? [] : KEY_TRIES) {
      setKey(key, keyed, size, short);
      if ((keyRegion = drawKey(key, keyed, [regions[1]]))) break;
    }
  }
  drawNeighbours(days, y, m, firstDay, daysIn, rows, !keyRegion || keyRegion.foot);

  pressSheet([title, ...week.children, ...days.children, ...key.children], seed);
}

// What day the pad is open to. The app's dev date override (window.__devDate,
// "YYYY-MM-DD", session-only; a reload goes live again) wins, so scrubbing the
// date in the dev panel scrubs the calendar with it.
// Otherwise it is today in the daily's time zone, the day the rollover watcher turns it on.
function currentDate() {
  const [y, m, d] = deskDayKey().split("-").map(Number);
  return new Date(y, m - 1, d);
}
// Below 1120px styles.css has no desk to lay the pad on, and every setting switched and every
// arrival redrew its thirty-odd figures out of sight. It waits there, and draws when it is wanted.
const wide = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(min-width: 1120px)") : { matches: true };
export const refresh = () => { if (wide.matches) render(currentDate()); };
wide.addEventListener?.("change", refresh);

// The pad does NOT keep its own midnight timer. A page left open overnight is refreshed
// by app.js's day-rollover watcher, which calls refreshDateSurfaces and so turns this pad,
// the cassette label, the margin slip and the daily gate on the same beat. A timer here
// would be both a second opinion about what day it is and the unreliable one: see the
// comment over watchDayRollover for why a long setTimeout cannot be trusted to survive
// a sleeping laptop.

if (svg) {
  refresh();
  // Dev hook in the spirit of the snowfall toggle. `refresh` is what app.js's
  // date override calls; `render` still takes a Date for console poking, e.g.
  // deskCalendar.render(new Date(2026, 11, 13)) for her birthday. `hemisphere`
  // forces the season rotation for a session ("north", "south", or anything
  // else to hand it back to the timezone) and reports which way the pad is
  // currently reading, so the guess itself can be checked.
  window.deskCalendar = {
    render, refresh,
    hemisphere: (which) => {
      if (which !== undefined) {
        window.__devHemisphere = (which === "north" || which === "south") ? which : null;
        refresh();
      }
      return southernSeasons() ? "south" : "north";
    },
  };
}
