// The lyric of the day: one hand-picked line, the same on both desks, so the
// game and the searcher share something that changes. Pure and state-free:
// app.js and search/search.js fetch data/lyric-days.json, ask dealDay() for a
// date's line and lay the markup these return into their own desk.
//
//   the game      slipSVG(): a small slip typed on a cut strip of paper, right
//                 of the mug with its end lying across the saucer's rim
//   the searcher  tagSVG(): a big square hang tag in the index cards' old place,
//                 the date stamped large across its top and the line typed under
//
// THE LINES were picked by hand, a few hundred of them, each for one word worth
// noticing, and every one is checked word for word against songs.json before it
// ships (scripts/lyricday/check.py, baked by bake.py). The word is what the gold
// highlighter swipes. A line is one sung line of up to 60 characters or two
// consecutive ones of up to 36, never anything the swear mask would catch, in
// the line or in the title printed under it.
//
// THE DEAL is one fixed shuffle of the whole list walked a day at a time, so
// every line has its day once before any comes back, and everybody gets the
// same line on the same day. Two kinds of day override it:
//   - a studio album's birthday (or a Taylor's Version's, the original winning a
//     shared date) deals one of that album's own lines, seeded by the date
//   - a song's own day (TS_MILESTONES "songday": August 1st, High Infidelity
//     Day) deals that song's line, when the list has one
// The day those overrides take is skipped in the walk, nothing more; nothing
// is stored, so cutting or adding lines simply re-deals the days to come.
//
// EVERYTHING IS TYPED IN COURIER, which is monospaced, so the layout is worked
// out from character counts and never measured. That matters: the desks are
// display:none below their breakpoints, where text measures as nothing, and a
// slip drawn there would come out zero wide. (The 0.6em advance holds for the
// Courier New fallback too.)

import { mulberry32, dailySeed, escapeHtml } from "./util.js";
import { ALBUM_COLORS, TS_MILESTONES } from "./config.js";

const TYPE = "'Courier Prime', 'Courier New', monospace";
const TONER = "#2f2b25";
const GOLD = "#f7c948";
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const f = (n) => +n.toFixed(2);

/* ---------- the deal ---------- */

const SHUFFLE_SEED = 0x5eed13;
let order = [];
function shuffled(n) {
  if (order.length === n) return order;
  order = Array.from({ length: n }, (_, i) => i);
  const rnd = mulberry32(SHUFFLE_SEED);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

// A date's own line, if the day belongs to an album or a song.
function dayOwner(days, dateKey) {
  const md = dateKey.slice(5), year = +dateKey.slice(0, 4);
  const song = TS_MILESTONES.find((m) => m.md === md && m.kind === "songday");
  if (song) {
    const own = days.find((p) => p.title.toLowerCase() === song.title.toLowerCase() && p.album === song.album);
    if (own) return { pick: own, why: song.day || song.title };
  }
  // Originals sort ahead of re-recordings, so a shared day goes to the older record.
  const hit = TS_MILESTONES
    .filter((m) => m.md === md && (m.kind === "album" || m.kind === "tv") && year > m.year)
    .sort((a, b) => (a.kind === "tv") - (b.kind === "tv"))[0];
  if (!hit) return null;
  const own = days.filter((p) => p.album === hit.album);
  if (!own.length) return null;
  const at = Math.floor(mulberry32(dailySeed("lyricday:" + dateKey))() * own.length);
  return { pick: own[at], why: `${hit.title} turns ${year - hit.year}` };
}

// The line for a "YYYY-MM-DD", and why it was dealt: { pick, why } or null.
export function dealDay(days, dateKey) {
  if (!Array.isArray(days) || !days.length || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey || "")) return null;
  const owned = dayOwner(days, dateKey);
  if (owned) return owned;
  const [y, m, d] = dateKey.split("-").map(Number);
  const day = Math.floor(Date.UTC(y, m - 1, d) / 864e5);
  const at = shuffled(days.length)[((day % days.length) + days.length) % days.length];
  return { pick: days[at], why: "the shuffle" };
}

// Today in a time zone ("auto" or empty = the device's own), the way the
// game's daily reads it.
export function dayKeyIn(timezone) {
  try {
    if (timezone && timezone !== "auto") return new Date().toLocaleDateString("en-CA", { timeZone: timezone });
  } catch (e) { /* an invalid stored zone falls through to the device's own */ }
  return new Date().toLocaleDateString("en-CA");
}

/* ---------- the type ---------- */

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => "#" + hex(a).map((x, i) => Math.round(x + (hex(b)[i] - x) * t).toString(16).padStart(2, "0")).join("");
// The album's colour pulled down to a typewriter ribbon's depth, further the
// lighter it is, so 1989's sky and the holiday snow still read on cream.
function eraInk(album) {
  const c = ALBUM_COLORS[album] || "#6c6253";
  const [r, g, b] = hex(c);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return mix(c, "#2b2722", Math.min(0.78, Math.max(0.3, lum * 0.85)));
}

// Width of a typed run: Courier's advance is 0.6em, plus any letter-spacing.
const monoW = (size, ls = 0) => (t) => t.length * (size * 0.6 + ls);

// Words a row may not end on: "I like the way I / can't keep my focus" reads
// as a line she ended there.
const SMALL = new Set(["i", "a", "an", "the", "my", "your", "to", "of", "in", "on", "and", "but", "or", "at", "by",
  "for", "with", "his", "her", "our", "its", "it's", "i'm", "i'd", "i'll", "you're", "if", "so", "as", "be", "is"]);

// One sung line wrapped to maxW as evenly as it will go: the fewest rows that
// fit, each break at the space nearest its share of the width (and never after
// a SMALL word if another space will do), every row after the first a turn,
// indented by turnW, the way a poem sets a long line.
function wrapLine(text, widthOf, maxW, turnW = 0) {
  const spaces = [];
  for (let i = 0; i < text.length; i++) if (text[i] === " ") spaces.push(i);
  const total = widthOf(text);
  for (let n = 1; n <= spaces.length + 1; n++) {
    const cuts = [];
    for (let k = 1; k < n; k++) {
      const target = (total * k) / n, after = cuts.length ? cuts[cuts.length - 1] : -1;
      let best = -1, bd = Infinity;
      for (const sp of spaces) {
        if (sp <= after) continue;
        const last = text.slice(text.lastIndexOf(" ", sp - 1) + 1, sp).toLowerCase();
        const d = Math.abs(widthOf(text.slice(0, sp)) - target) + (SMALL.has(last) ? total : 0);
        if (d < bd) { bd = d; best = sp; }
      }
      if (best < 0) break;
      cuts.push(best);
    }
    if (cuts.length !== n - 1) continue;
    const rows = [];
    let a = 0;
    for (const c of [...cuts, text.length]) { rows.push(text.slice(a, c)); a = c + 1; }
    if (rows.every((t, i) => widthOf(t) + (i ? turnW : 0) <= maxW)) return rows.map((t, i) => ({ t, turn: i > 0 }));
  }
  return [{ t: text, turn: false }];
}

// Every sung line's rows, each carrying which sung line it belongs to: once a
// line has wrapped, a little air between two sung lines tells a new line from
// a turned one.
function sungRows(pick, wrap) {
  const out = [];
  pick.lines.forEach((l, k) => wrap(l).forEach((row) => out.push({ ...row, gap: k })));
  return out;
}

// Where the hinge word sits in a row: [start, end) in characters, or null.
function wordIn(text, word) {
  const re = new RegExp(`(^|[^\\p{L}'])(${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?![\\p{L}])`, "iu");
  const m = re.exec(text);
  return m ? [m.index + m[1].length, m.index + m[1].length + m[2].length] : null;
}

// The gold highlighter, one chisel-tip pass over x1..x2 on a baseline at 0:
// a wet edge where it went down and lifted off, a lighter core, one sheen.
// The searcher's --highlighter at full strength, multiplied into the paper.
// x1..x2 are the word's character cells and adv one cell. Each end reaches
// about half the space beside the word and no further, so the gold never runs
// into the next word's letters; the chisel's slant (k) is taken out of that
// reach rather than added to it.
function swipe(x1, x2, size, adv, r) {
  const top = -0.55 * size, bot = 0.12 * size, h = bot - top, k = 0.26 * h;
  const a = x1 - adv * (0.42 + r() * 0.1), b = x2 + adv * (0.42 + r() * 0.1) - k - 0.6;
  const w = b - a;
  const lean = (r() - 0.5) * 1.6;
  const body = (a0, b0, t0, b1) =>
    `M${f(a0 + k)} ${f(t0)} C${f(a0 + w * 0.34)} ${f(t0 - 0.7)} ${f(b0 - w * 0.3)} ${f(t0 + 0.6 + lean)} ${f(b0 + k)} ${f(t0 + 0.5 + lean)}` +
    ` Q${f(b0 + k + 1.1)} ${f(t0 + h * 0.5)} ${f(b0)} ${f(b1 + lean)}` +
    ` C${f(b0 - w * 0.3)} ${f(b1 + 0.6 + lean)} ${f(a0 + w * 0.3)} ${f(b1 - 0.5)} ${f(a0)} ${f(b1 - 0.3)}` +
    ` Q${f(a0 - 1)} ${f(t0 + h * 0.5)} ${f(a0 + k)} ${f(t0)} Z`;
  return `<g style="mix-blend-mode:multiply">` +
    `<path d="${body(a, b, top, bot)}" fill="${GOLD}" fill-opacity="0.58"/>` +
    `<path d="${body(a + 5, b - 3, top + 1.6, bot - 1.2)}" fill="${GOLD}" fill-opacity="0.2"/>` +
    `<path d="${body(a, a + 4.5, top + 0.3, bot - 0.2)}" fill="${GOLD}" fill-opacity="0.34"/>` +
    `<path d="${body(b - 4, b, top + 0.6, bot)}" fill="${GOLD}" fill-opacity="0.26"/>` +
    `<path d="M${f(a + 9)} ${f(top + h * 0.5)} C${f(a + w * 0.4)} ${f(top + h * 0.46)} ${f(b - w * 0.4)} ${f(top + h * 0.55 + lean)} ${f(b - 7)} ${f(top + h * 0.5 + lean)}" stroke="#fffaf0" stroke-opacity="0.22" stroke-width="1.1" fill="none"/>` +
    `</g>`;
}

// Typed rows at (x, y) each, with the first whole-word hit of `word` swiped
// under its ink. rows: [{ t, x, y }].
function typedRows(rows, size, word, r) {
  let swiped = false;
  return rows.map(({ t, x, y }) => {
    let s = "";
    const hit = !swiped && wordIn(t, word);
    if (hit) {
      swiped = true;
      const adv = size * 0.6;
      s = `<g transform="translate(0 ${f(y)})">${swipe(x + hit[0] * adv, x + hit[1] * adv, size * 1.1, adv, r)}</g>`;
    }
    return s + `<text x="${f(x)}" y="${f(y)}" font-family="${TYPE}" font-size="${size}" fill="${TONER}" fill-opacity="0.9">${escapeHtml(t)}</text>`;
  }).join("");
}

const svgOpen = (W, H) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" overflow="visible">`;
const dateParts = (dateKey) => ({ day: String(+dateKey.slice(8, 10)), mon: MONTHS[+dateKey.slice(5, 7) - 1], year: dateKey.slice(0, 4) });

/* ---------- the game: the slip ---------- */

// Scissors: the long sides wander a little, one end is cut a touch off square.
function cutRect(w, h, r) {
  const j = (k = 0.7) => f((r() - 0.5) * 2 * k);
  return `M0 ${j()} L${f(w * 0.35)} ${j()} L${f(w * 0.7)} ${j()} L${w} ${f(j() + 0.8)} ` +
    `L${f(w + j(0.5))} ${h} L${f(w * 0.6)} ${f(h + j())} L${f(w * 0.25)} ${f(h + j())} L1.4 ${h} Z`;
}

// 10.8px type at 33 characters a row keeps every slip to 240px, so laid
// across the coaster's rim it ends short of the page on a 1460 desk.
export function slipSVG(pick, dateKey) {
  const r = mulberry32(dailySeed("slip:" + pick.lines.join("/")));
  const S = 10.8, ROW = 15.5, PX = 13, ADV = S * 0.6, FOOT = 7, FLS = 1.3;
  // The heading sits on its own band at the top, typed bigger and spaced out, with a
  // hairline under it; the line itself starts below. styles.css raises the slip by
  // the band's height, so the paper grew upwards and the line stayed where it was.
  const HEAD = "LYRIC OF THE DAY", HS = 13, HLS = 2, HY = 20, RULE = 27, TOP = 44;
  // 33 characters a row, sung lines of two included: a 36-character pair would
  // reach under the page on a 1460 desk, so its longer line turns instead
  const rows = sungRows(pick, (l) => wrapLine(l, monoW(S), 33 * ADV, 2 * ADV));
  const air = rows.some((row) => row.turn) ? 4 : 0;
  const laid = rows.map((row, i) => ({ t: row.t, x: PX + (row.turn ? 2 * ADV : 0), y: TOP + i * ROW + row.gap * air }));
  const widest = Math.max(...laid.map((l) => l.x + monoW(S)(l.t)));
  const footY = laid[laid.length - 1].y + 17;
  const { day, mon } = dateParts(dateKey);
  const date = `${day} ${mon}`, credit = pick.title.toUpperCase();
  const footW = monoW(FOOT, FLS), dateW = footW(date);
  // The title never widens the slip past 240: a long one (We Are Never Ever
  // Getting Back Together) turns onto a second row instead, or the slip would
  // reach under the page on the narrowest desk that shows it.
  const room = Math.max(widest + PX, 240);
  const oneRow = PX + dateW + 18 + footW(credit) + PX <= room;
  const credits = oneRow ? [{ t: credit }] : wrapLine(credit, footW, room - 2 * PX - dateW - 18);
  const W = Math.ceil(Math.max(widest + PX, PX + dateW + 18 + Math.max(...credits.map((c) => footW(c.t))) + PX,
    PX + monoW(HS, HLS)(HEAD) + PX));
  const H = Math.ceil(footY + (credits.length - 1) * 9.5 + 9);
  const foot = `font-family="${TYPE}" font-size="${FOOT}" font-weight="700" letter-spacing="${FLS}"`;
  const svg = svgOpen(W, H) +
    `<path d="${cutRect(W, H, r)}" fill="#f8f4e8" stroke="#d9cfb4" stroke-width="0.7"/>` +
    `<text x="${PX}" y="${HY}" font-family="${TYPE}" font-size="${HS}" font-weight="700" letter-spacing="${HLS}" fill="${TONER}" fill-opacity="0.88">${HEAD}</text>` +
    `<path d="M${PX} ${RULE} L${f(W - PX)} ${f(RULE + (r() - 0.5) * 0.8)}" stroke="#cbbf9f" stroke-width="0.7" fill="none"/>` +
    typedRows(laid, S, pick.word, r) +
    `<text x="${PX}" y="${footY}" ${foot} fill="#7a705f">${date}</text>` +
    credits.map((c, i) =>
      `<text x="${W - PX}" y="${f(footY + i * 9.5)}" text-anchor="end" ${foot} fill="${eraInk(pick.album)}">${escapeHtml(c.t)}</text>`).join("") +
    `</svg>`;
  return { svg, W, H };
}

/* ---------- the searcher: the square tag ---------- */

// Cotton string: an edge, the strand, and its lay as a faint dash along it.
function strand(d, front) {
  return `<g fill="none" stroke-linecap="round">` +
    `<path d="${d}" stroke="#9c8f70" stroke-width="2.7" stroke-opacity="${front ? 0.55 : 0.7}"/>` +
    `<path d="${d}" stroke="#ece4d0" stroke-width="1.9"/>` +
    `<path d="${d}" stroke="#b3a483" stroke-width="0.7" stroke-dasharray="2.6 1.4" stroke-opacity="0.55" transform="translate(0.3 0.35)"/>` +
    `</g>`;
}

// A hang tag 252px square (8.4cm at the desk's 3px per mm), top corners
// clipped round a reinforced hole, on a loop of string that runs off the desk.
// It grows taller, never wider, for a line that needs the room. The ids are
// the page's only "ld-" ids; there is one tag. TAG_CUT is how far each top
// corner is clipped, which the December snow on the searcher reads to find the
// tag's top edge.
export const TAG_CUT = 26;
export function tagSVG(pick, dateKey) {
  const r = mulberry32(dailySeed("square:" + pick.lines.join("/")));
  const SIDE = 252, CUT = TAG_CUT, X = 24, R = 22, S = 13.4, ROWH = 19.5, FOOT = 8.4, FLS = 1.6;
  const MAXW = SIDE - X - R, ADV = S * 0.6;
  const ex = SIDE / 2, ey = 25;
  const rows = sungRows(pick, (l) => wrapLine(l, monoW(S), MAXW, 2 * ADV));
  const titleRows = wrapLine(pick.title.toUpperCase(), monoW(FOOT, FLS), MAXW, 0);
  const lastGap = rows[rows.length - 1].gap * 6;
  // the line and its title sit together in the room under the date, centred in
  // it when there is more room than they need
  const block = (rows.length - 1) * ROWH + lastGap + 24 + (titleRows.length - 1) * 11;
  const first = Math.max(160, 146 + (SIDE - 164 - block) / 2);
  const footY = first + (rows.length - 1) * ROWH + lastGap + 24;
  const W = SIDE, H = Math.ceil(Math.max(SIDE, footY + (titleRows.length - 1) * 11 + 18));
  const j = () => f((r() - 0.5) * 0.9);
  const outline = `M${CUT} ${j()} L${W - CUT} ${j()} L${W} ${CUT} L${f(W + j())} ${H} L${j()} ${f(H + j())} L0 ${CUT} Z`;
  const { day, mon, year } = dateParts(dateKey);
  const tilt = f(-2 - r() * 2.5);
  const pressSeed = 3 + Math.floor(r() * 20);
  const ink = `fill="#4e3c8c" fill-opacity="0.86" font-family="${TYPE}" font-weight="700"`;
  const nx = X - 4 + day.length * (86 * 0.6 - 3) + 12;
  const laid = rows.map((row, i) => ({ t: row.t, x: X + (row.turn ? 2 * ADV : 0), y: first + i * ROWH + row.gap * 6 }));
  return {
    W, H,
    svg: svgOpen(W, H) +
      `<defs>` +
        // the hole is a real hole: the desk shows through it
        `<mask id="ld-eye" maskUnits="userSpaceOnUse" x="-10" y="-10" width="${W + 20}" height="${H + 20}">` +
          `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="#fff"/><circle cx="${ex}" cy="${ey}" r="4.8" fill="#000"/></mask>` +
        `<clipPath id="ld-clip"><path d="${outline}"/></clipPath>` +
        // tag stock is fibrous; on a square this size a flat fill reads as a sticker
        `<filter id="ld-fibre" x="0" y="0" width="100%" height="100%">` +
          `<feTurbulence type="fractalNoise" baseFrequency="0.55 0.9" numOctaves="3" seed="21"/>` +
          `<feColorMatrix type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0.4 0"/></filter>` +
        // a big rubber stamp: speckled where the rubber is worn, and pressed a
        // little harder on one side than the other
        `<filter id="ld-stamp" x="-8%" y="-20%" width="116%" height="140%">` +
          `<feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="11" result="n"/>` +
          `<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.4" result="speck"/>` +
          `<feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="1" seed="${pressSeed}" result="p"/>` +
          `<feColorMatrix in="p" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.7 0.08" result="press"/>` +
          `<feComposite in="speck" in2="press" operator="arithmetic" k1="1" result="m"/>` +
          `<feComposite in="SourceGraphic" in2="m" operator="in" result="s"/>` +
          `<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="1" seed="9" result="w"/>` +
          `<feDisplacementMap in="s" in2="w" scale="1.8"/></filter>` +
      `</defs>` +
      // through the hole, one strand under the top edge and one over it, both
      // running off the desk to the left
      strand(`M${ex} ${ey} C${ex + 6} ${ey - 14} ${ex - 4} -22 ${ex - 40} -26 S${ex - 150} -30 ${ex - 330} -12`, false) +
      `<g mask="url(#ld-eye)">` +
        `<path d="${outline}" fill="#f4eddc"/>` +
        `<rect x="0" y="0" width="${W}" height="${H}" filter="url(#ld-fibre)" opacity="0.32" clip-path="url(#ld-clip)"/>` +
        `<path d="${outline}" fill="none" stroke="#cdbd95" stroke-width="0.8"/>` +
        `<circle cx="${ex}" cy="${ey}" r="12.5" fill="#e3cf9c" stroke="#bfa56c" stroke-width="0.6"/>` +
        `<circle cx="${ex}" cy="${ey}" r="5.8" fill="none" stroke="#a98f58" stroke-width="0.8" stroke-opacity="0.7"/>` +
        // the date, stamped big: the day, and the month over the year beside it
        `<g filter="url(#ld-stamp)" transform="rotate(${tilt} ${X} 112)">` +
          `<text ${ink} x="${X - 4}" y="116" font-size="86" letter-spacing="-3">${day}</text>` +
          `<text ${ink} x="${f(nx)}" y="84" font-size="27" letter-spacing="3.4">${mon}</text>` +
          `<text ${ink} x="${f(nx + 1)}" y="113" font-size="19" letter-spacing="3">${year}</text>` +
        `</g>` +
        typedRows(laid, S, pick.word, r) +
        titleRows.map((row, i) =>
          `<text x="${X}" y="${f(footY + i * 11)}" font-family="${TYPE}" font-size="${FOOT}" font-weight="700" letter-spacing="${FLS}" fill="${eraInk(pick.album)}">${escapeHtml(row.t)}</text>`).join("") +
      `</g>` +
      strand(`M${ex} ${ey} C${ex - 8} ${ey - 10} ${ex - 22} -10 ${ex - 60} -16 S${ex - 170} -4 ${ex - 330} -24`, true) +
      `</svg>`,
  };
}
