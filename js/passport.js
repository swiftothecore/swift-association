/* The Mastery page's passport and the five skill stamp cards. Pure and state-free: app.js reads
   the ledger and hands these plain numbers, and gets markup back.

   THE PASSPORT. Mastery's thirteen levels are thirteen pages of stamps. A level you have
   reached is a rubber stamp pressed in the ink of the reward it opens on the reward board below
   (MASTERY_TILE_MARKS, so the passport and the board share one set of hues), and it carries the
   DAY it was earned, read from the ledger (m.unlocked holds an ISO timestamp per reward). A
   level not yet reached is that same stamp traced in pencil, its lettering written in by hand
   and LVL where the date will go; the one you are working toward is inked round its own edge
   in red pen, as far as the ink you've earned. Locked, the page is overprinted NOT YET ISSUED.
   Every slot is a door to the reward it opens (data-stamp-to), which app.js scrolls to.

   THE STAMP CARDS. One loyalty card per skill in its own ink: ten slots, one stamp a level,
   the next slot ringed as it fills. Those are always called skill levels, never stamps: a stamp
   is one of the passport's thirteen. A full card is stamped MASTERED where its level count would
   be, and comes out of the packet dyed: the pale wash turns to card stock in a deep shade of
   the skill's colour, printed in a near-black of the same ink by day and in cream at night.
   The sixth cell is a postmark: the count in the ring, one cancellation wave per skill running
   as long as that card is full.

   The stamps are pressed with the stampInk filters in index.html; the skill marks on the cards
   come from skillmarks.js. */
import { MASTERY_ICONS, MASTERY_TILE_MARKS, MASTERY_REWARD_BY_ID, MASTERY_TIER_ICONS } from "./config.js";
import { skillMarkHTML } from "./skillmarks.js";

/* One entry per level. `glyph` is ["mi", key] for a MASTERY_ICONS mark or ["rw", key] for one
   of the #reward-* drawings (index.html); `tile` names the MASTERY_TILE_MARKS hue.
   Where a reward or a title tier already owns a mark, the stamp takes it FROM there rather than
   naming it again, so a stamp and the tile it points at cannot drift apart.

   A stamp carries two pieces of type and no more: `word`, what it opened, and the date. The
   level number already sits over the slot and the caption names the reward in full, so neither
   is repeated in rubber, and what is left is set big enough to read at the stamp's real size.
   `short` is the caption while the stamp is still owed, cut to fit one line of its slot. A
   caption names the reward as the board's own heading does, and an owed rank says it opens a set
   of titles; earned, it goes back to the title on the stamp. `opens` is what a level brings when
   its caption, cut to one line, leaves half of it out (passportOpens). */
const rewardMark = (id) => ["mi", MASTERY_REWARD_BY_ID[id].icon];
const tierMark = (i) => ["mi", MASTERY_TIER_ICONS[i]];
const STAMPS = {
  1: { shape: "circle", glyph: rewardMark("tape-dots"), word: "POLKA DOTS", tile: "tape", caption: "Polka dot tape", short: "Polka dots" },
  2: { shape: "oval", glyph: rewardMark("tape-gingham"), word: "GINGHAM", tile: "tape", caption: "Gingham tape", short: "Gingham" },
  3: { shape: "rect", glyph: rewardMark("tape-music"), word: "SHEET MUSIC", tile: "tape", caption: "Sheet music tape", short: "Sheet music" },
  4: { shape: "notch", glyph: ["rw", "paper"], word: "PAPER", tile: "paper", caption: "Paper stock" },
  5: { shape: "scallop", glyph: ["rw", "trinket"], word: "TRINKETS", tile: "trinket", caption: "Trinkets" },
  6: { shape: "shield", glyph: rewardMark("hardmode-unlock"), word: "BRUTAL", tile: "hard", caption: "Brutal" },
  7: { shape: "circle", glyph: tierMark(0), word: "CERTIFIED POET", tile: "title", caption: "Certified Poet", short: "Poet titles" },
  8: { shape: "rect", glyph: ["rw", "button"], word: "FINISHES", tile: "button", caption: "Start buttons" },
  // level 9 opens two things, so it is two stamps pressed over each other: the sticker one
  // carries the word, the title one the date
  9: { shape: "double", glyph: rewardMark("sticker-hints"), word: "STICKERS", tile: "stick", glyph2: tierMark(1), tile2: "title", caption: "Sticker hints", opens: "Sticker hints + titles" },
  10: { shape: "hex", glyph: rewardMark("reveal-hints"), word: "SECRETS", tile: "hint", caption: "Secret hints" },
  11: { shape: "circle", glyph: tierMark(2), word: "THE CHAIRMAN", tile: "title", caption: "The Chairman", short: "Chairman titles" },
  12: { shape: "oval", glyph: ["rw", "cta"], word: "WORDS", tile: "cta", caption: "Button words" },
  13: { shape: "banner", glyph: tierMark(3), word: "ULTIMATE SHOWGIRL", tile: "button", caption: "Ultimate Showgirl", short: "Showgirl titles" },
};
export const PASSPORT_LEVELS = Object.keys(STAMPS).length;

// A fixed wobble per level, so a stamp lands at the same angle every time the page is drawn.
export const settle = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const tilt = (L) => settle(L) * 22 - 11;
const pad = (n) => String(n).padStart(2, "0");
const inner = (svg) => (svg || "").replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");

function glyph([src, key], size, dx = 0, dy = 0) {
  if (src === "mi") {
    const s = size / 24;
    return `<g class="mpp-gl" transform="translate(${dx - 12 * s} ${dy - 12 * s}) scale(${s})">${inner(MASTERY_ICONS[key])}</g>`;
  }
  // The reward drawings are normalised to a 13.4-unit extent (see scale_reward_glyphs.py), so they
  // are brought up to the rest here. Stroke and fill reach the symbol by inheritance. The
  // <use> needs its size stated: without one a symbol fills the whole stamp.
  const s = size / 24 * 1.45;
  return `<g class="mpp-gl mpp-rw" transform="translate(${dx - 12 * s} ${dy - 12 * s}) scale(${s})"><use href="#reward-${key}" width="24" height="24"/></g>`;
}

/* Type is fitted, not guessed: the biggest size up to `max` at which `str` spans no more than
   `room` units. Courier Prime advances .6em a character, and the tracking is .08em. */
const fit = (str, room, max) => Math.min(max, room / (str.length * 0.6 + (str.length - 1) * 0.08));
const tx = (x, y, str, room, max) => {
  const s = fit(str, room, max);
  return `<text class="mpp-tx" x="${x}" y="${y}" font-size="${s.toFixed(2)}" text-anchor="middle" letter-spacing="${(s * .08).toFixed(2)}">${str}</text>`;
};
// Type round an arc. `d` runs left to right; the text is centred on it.
const arcTx = (id, d, str, room, max) => {
  const s = fit(str, room, max);
  return `<path id="${id}" d="${d}" fill="none"/><text class="mpp-tx" font-size="${s.toFixed(2)}" letter-spacing="${(s * .08).toFixed(2)}">` +
    `<textPath href="#${id}" startOffset="50%" text-anchor="middle">${str}</textPath></text>`;
};
// the top of a ring reads outward, the bottom reads upright from inside
const overArc = (rx, ry = rx) => `M${-rx} 0 A${rx} ${ry} 0 0 1 ${rx} 0`;
const underArc = (rx, ry = rx) => `M${-rx} 0 A${rx} ${ry} 0 0 0 ${rx} 0`;

function scallopPath() {
  let d = "";
  const nb = 20;
  for (let i = 0; i < nb; i++) {
    const a0 = i / nb * 2 * Math.PI, a1 = (i + 1) / nb * 2 * Math.PI, am = (a0 + a1) / 2;
    const p0 = [34 * Math.cos(a0), 34 * Math.sin(a0)], p1 = [34 * Math.cos(a1), 34 * Math.sin(a1)], pc = [40.5 * Math.cos(am), 40.5 * Math.sin(am)];
    d += (i === 0 ? `M${p0[0].toFixed(2)} ${p0[1].toFixed(2)}` : "") + ` Q${pc[0].toFixed(2)} ${pc[1].toFixed(2)} ${p1[0].toFixed(2)} ${p1[1].toFixed(2)}`;
  }
  return d + " Z";
}
const hexPts = (r) => [...Array(6)].map((_, i) => { const a = i / 6 * 2 * Math.PI; return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a) * .92).toFixed(2)}`; }).join(" ");
const NOTCH = "M-30 -29 H30 A7 7 0 0 0 37 -22 V22 A7 7 0 0 0 30 29 H-30 A7 7 0 0 0 -37 22 V-22 A7 7 0 0 0 -30 -29 Z";
const SHIELD = "M0 -37 C11 -33 23 -32 36 -31.5 C37 -6 28 17 0 38 C-28 17 -37 -6 -36 -31.5 C-23 -32 -11 -33 0 -37 Z";

/* The outer edge of each stamp. The stamp presses it heavy and the ghost pencils the very same
   line in dashes, so the outline waiting in a slot is the stamp that will land there. */
function outline(shape, a) {
  switch (shape) {
    case "oval": return `<ellipse rx="38.5" ry="29.5" ${a}/>`;
    case "rect": return `<rect x="-37" y="-30" width="74" height="60" rx="4" ${a}/>`;
    case "notch": return `<path d="${NOTCH}" ${a}/>`;
    case "scallop": return `<path d="${scallopPath()}" ${a}/>`;
    case "shield": return `<path d="${SHIELD}" ${a}/>`;
    case "hex": return `<polygon points="${hexPts(38.5)}" stroke-linejoin="round" ${a}/>`;
    case "banner": return `<rect x="-76" y="-27" width="152" height="54" rx="6" ${a}/>`;
    default: return `<circle r="37" ${a}/>`;
  }
}
const heavy = (sw = 4) => `class="mpp-fr" stroke-width="${sw}"`;
const fine = `class="mpp-fr" stroke-width="1.4"`;

/* One stamp, in two layers: `ink` (the frame and the mark, pressed with the full speckle) and
   `type` (pressed lighter, so the speckle cannot eat a letter). */
function stampBody(L, sp, date, uid) {
  const when = date || `LVL ${pad(L)}`;
  switch (sp.shape) {
    case "circle": return {
      ink: outline("circle", heavy()) + `<circle r="25.5" ${fine}/>` + glyph(sp.glyph, 27),
      type: arcTx(uid + "t", overArc(27.4), sp.word, 76, 8.6) + arcTx(uid + "b", underArc(33.6), when, 62, 8),
    };
    case "oval": return {
      ink: outline("oval", heavy()) + `<ellipse rx="28" ry="19.5" ${fine}/>` + glyph(sp.glyph, 22),
      type: arcTx(uid + "t", overArc(30, 21.2), sp.word, 66, 8.6) + arcTx(uid + "b", underArc(34.6, 25.9), when, 58, 8),
    };
    case "rect": return {
      ink: outline("rect", heavy()) + `<rect x="-32.5" y="-25.5" width="65" height="51" rx="2" ${fine}/>` +
        `<line x1="-25" y1="-9.4" x2="25" y2="-9.4" class="mpp-fr" stroke-width="1"/>` + glyph(sp.glyph, 19, 0, 3),
      type: tx(0, -13.6, sp.word, 58, 8.6) + tx(0, 21.2, when, 56, 8),
    };
    case "notch": return {
      ink: outline("notch", heavy()) + `<path d="${NOTCH}" transform="scale(.86)" ${fine}/>` + glyph(sp.glyph, 18, 0, 2.4),
      type: tx(0, -12.6, sp.word, 52, 8.6) + tx(0, 20.2, when, 50, 8),
    };
    case "scallop": return {
      ink: outline("scallop", heavy(3.6)) + `<circle r="22.5" ${fine}/>` + glyph(sp.glyph, 22),
      type: arcTx(uid + "t", overArc(24.6), sp.word, 64, 8.4) + arcTx(uid + "b", underArc(30.6), when, 56, 7.8),
    };
    case "shield": return {
      ink: outline("shield", heavy()) + `<path d="${SHIELD}" transform="scale(.85)" ${fine}/>` + glyph(sp.glyph, 16, 0, 11.6),
      type: tx(0, -15.6, sp.word, 50, 8.4) + tx(0, -3.2, when, 50, 8),
    };
    case "hex": return {
      ink: outline("hex", heavy()) + `<polygon points="${hexPts(32.5)}" stroke-linejoin="round" ${fine}/>` + glyph(sp.glyph, 15, 0, 1.6),
      type: tx(0, -11.2, sp.word, 42, 8.6) + tx(0, 17.4, when, 38, 7.8),
    };
    case "banner": return {
      ink: outline("banner", heavy(4.4)) + `<rect x="-71" y="-22" width="142" height="44" rx="3.5" class="mpp-fr" stroke-width="1.2"/>` +
        glyph(sp.glyph, 32, -48, 0) + `<line class="mpp-fr" x1="-28" y1="-15" x2="-28" y2="15" stroke-width="1.5"/>` +
        `<path class="mpp-tx" d="M60 -12 l1.6 3.8 3.8 1.6 -3.8 1.6 -1.6 3.8 -1.6 -3.8 -3.8 -1.6 3.8 -1.6 Z"/><path class="mpp-tx" d="M55 8 l1 2.3 2.3 1 -2.3 1 -1 2.3 -1 -2.3 -2.3 -1 2.3 -1 Z"/>`,
      type: `<text class="mpp-tx" x="-21" y="-5.4" font-size="10" letter-spacing=".8">ULTIMATE</text><text class="mpp-tx" x="-21" y="6.6" font-size="10" letter-spacing=".8">SHOWGIRL</text>` +
        `<text class="mpp-tx" x="-21" y="17.2" font-size="7" letter-spacing=".56">${when}</text>`,
    };
  }
  return { ink: "", type: "" };
}

/* Level 9's pair. Each is drawn at full size and pressed at two thirds, so each carries ONE
   piece of type, set bigger to land the same size as the rest: the word on the sticker stamp,
   the date on the title stamp. */
const DOUBLE = [{ at: "translate(-12 -14) rotate(-12) scale(.66)" }, { at: "translate(14 14) rotate(9) scale(.64)" }];
function doubleBody(L, sp, date, uid) {
  const a = {
    ink: outline("oval", heavy()) + `<ellipse rx="32" ry="23" ${fine}/>` + glyph(sp.glyph, 18, 0, 9),
    type: tx(0, -5, sp.word, 56, 12),
  };
  const b = {
    ink: outline("circle", heavy()) + `<circle r="22.5" ${fine}/>` + glyph(sp.glyph2, 24),
    type: arcTx(uid + "b", underArc(32.6), date || `LVL ${pad(L)}`, 78, 11),
  };
  return [a, b];
}

const tileInk = (tile) => MASTERY_TILE_MARKS[tile] || MASTERY_TILE_MARKS.title;
/* What a stamp is pressed in. Only the gold differs from its tile: as lettering on day paper it
   washed out, so by day it is pressed in an older gold (--press-gold in styles.css). */
const pressInk = (tile) => tile === "button" ? `var(--press-gold, ${tileInk(tile)})` : tileInk(tile);
const pressed = (body, ink, filt, at) =>
  `<g class="mpp-inked" style="--mpp-ink:${ink}" transform="${at}"><g filter="url(#stampInk${filt})">${body.ink}</g><g filter="url(#stampType)">${body.type}</g></g>`;

/* `pre` prefixes the ids the arc lettering hangs on. The results screen draws these same stamps
   while the Mastery page sits hidden in the document holding its own, and a textPath pointing
   into a display:none subtree draws nothing, so the two must never share an id. */
function stampSVG(L, date, pre = "mpp") {
  const sp = STAMPS[L], uid = `${pre}${L}`, wide = sp.shape === "banner";
  const vb = wide ? "-80 -40 160 80" : "-41 -41 82 82";
  if (sp.shape === "double") {
    const [a, b] = doubleBody(L, sp, date, uid);
    return `<svg class="mpp-stamp" viewBox="${vb}" aria-hidden="true" focusable="false">` +
      pressed(a, pressInk(sp.tile), 1, DOUBLE[0].at) + pressed(b, pressInk(sp.tile2), 2, DOUBLE[1].at) + `</svg>`;
  }
  return `<svg class="mpp-stamp" viewBox="${vb}" aria-hidden="true" focusable="false">` +
    pressed(stampBody(L, sp, date, uid), pressInk(sp.tile), L % 3, `rotate(${(wide ? tilt(L) / 3 : tilt(L)).toFixed(1)})`) + `</svg>`;
}

/* Where a stamp will go: the very stamp, traced in pencil. stampBody draws it, so the tracing
   cannot drift from what lands; only the pressing differs. The frame and mark go through
   #pencilLine (index.html) twice, the second pass a hair off, the way a thing traced by hand is
   gone over; the lettering is written in, once, in the hand face (.mpp-pencilled). `frac`,
   on the slot being worked toward, inks the stamp's own outline in red pen that far round:
   the progress sits on the thing being earned rather than in a bar beside it. */
const SKETCH = ["translate(.7 -.5) rotate(1.2)", "translate(-.6 .5) rotate(-1.1)"];
const traced = (body, shape, at, i, frac) =>
  `<g class="mpp-traced" transform="${at}"><g class="mpp-sketch" transform="${SKETCH[i]}" filter="url(#pencilLine)">${body.ink}</g>` +
  `<g filter="url(#pencilLine)">${body.ink}</g><g class="mpp-pencilled" filter="url(#pencilLine)">${body.type}</g>` +
  (frac > 0 ? `<g filter="url(#stampInk1)">${outline(shape, `class="mpp-trace" pathLength="1" stroke-dasharray="${frac.toFixed(3)} 1"`)}</g>` : "") + `</g>`;
function tracingSVG(L, frac, pre) {
  const sp = STAMPS[L], uid = `${pre}${L}`, wide = sp.shape === "banner";
  const vb = wide ? "-80 -40 160 80" : "-41 -41 82 82";
  if (sp.shape === "double") {
    const [a, b] = doubleBody(L, sp, "", uid);
    return `<svg class="mpp-stamp mpp-tracing" viewBox="${vb}" aria-hidden="true" focusable="false">` +
      traced(a, "oval", DOUBLE[0].at, 0, frac) + traced(b, "circle", DOUBLE[1].at, 1, frac) + `</svg>`;
  }
  return `<svg class="mpp-stamp mpp-tracing" viewBox="${vb}" aria-hidden="true" focusable="false">` +
    traced(stampBody(L, sp, "", uid), sp.shape, `rotate(${(wide ? tilt(L) / 3 : tilt(L)).toFixed(1)})`, 0, frac) + `</svg>`;
}

// A stamp's outline pencilled in dashes at the angle it will land, with its level number: what a
// ladder's tags are cut from (rewardboard.js). Level 9 is two stamps crossed, and a number set
// where their rings cross can't be read, so a tag is cut from the half that opens titles, the one
// thing on a ladder it stands for. `frac` inks the outline round in red pen, as on a tracing.
const GHOST_LINE = `class="mpp-ghost-fr" stroke-width="1.30" stroke-dasharray="2.50 3.20"`;
function ghostSVG(L, frac) {
  const shape = STAMPS[L].shape === "double" ? "circle" : STAMPS[L].shape, wide = shape === "banner";
  const vb = wide ? "-80 -40 160 80" : "-41 -41 82 82";
  return `<svg class="mpp-stamp mpp-ghost" viewBox="${vb}" aria-hidden="true" focusable="false">` +
    `<g transform="rotate(${(wide ? tilt(L) / 3 : tilt(L)).toFixed(1)})">${outline(shape, GHOST_LINE)}` +
    (frac > 0 ? `<g filter="url(#stampInk1)">${outline(shape, `class="mpp-trace" pathLength="1" stroke-dasharray="${frac.toFixed(3)} 1"`)}</g>` : "") + `</g>` +
    `<text class="mpp-ghost-n" x="0" y="${wide ? 7 : 5}" text-anchor="middle" font-size="${wide ? 22 : 17}">${L}</text></svg>`;
}

const fmt = (n) => Math.round(n).toLocaleString("en-GB");

/* d: { issued, total, gate, level, inCur, span, frac, complete, step, sheen, hover, climb,
        dates: { [level]: "14 AUG 26" }, tips: { [level]: "Level 4 · paper stocks" } }
   `climb` is the days from the first stamp to the last; `hover` says a pointer can hover, so the
   slots may carry a tooltip. Under a finger they carry none: it would open on the very tap that
   sends the page off to the reward. */
/* The results screen's level-up spread (celebrateMastery) prints single stamps and slots off
   the same table, so the stamp you are shown at the end of a run is the one on the page. */
export const passportStamp = (L, date, pre = "lvu") => stampSVG(L, date, pre);
export const passportGhost = (L, frac = 0) => ghostSVG(L, frac);
// `pre` as for passportStamp: a tracing carries the stamp's own arc lettering, and so its ids.
export const passportTracing = (L, frac = null, pre = "lvt") => tracingSVG(L, frac, pre);
export const passportCaption = (L) => STAMPS[L] ? STAMPS[L].caption : "";
// The level's whole haul, for a line with the room to say it (the results card).
export const passportOpens = (L) => STAMPS[L] ? STAMPS[L].opens || STAMPS[L].caption : "";
export const passportStampInk = (L) => pressInk(STAMPS[L] ? STAMPS[L].tile : "title");
// A tag's ink, for the stamp half passportGhost cuts it from.
export const passportTagInk = (L) => tileInk(STAMPS[L].tile2 || STAMPS[L].tile);

/* ISSUED, pressed the way NOT YET ISSUED is (one office, two verdicts), in the laurel green of the
   title tile, for the one level-up spread that has no stamp of its own yet: the unlock. */
export const issuedStampSVG = (date) => `<svg class="mpp-stamp" viewBox="-62 -31 124 62" aria-hidden="true" focusable="false"><g class="mpp-inked" style="--mpp-ink:${tileInk("title")}" transform="rotate(-7)">` +
  `<g filter="url(#stampInk1)"><rect x="-56" y="-25" width="112" height="50" rx="6" class="mpp-fr" stroke-width="3.6"/><rect x="-50" y="-19" width="100" height="38" rx="3" class="mpp-fr" stroke-width="1.2"/></g>` +
  `<g filter="url(#stampType)"><text class="mpp-tx" y="3" text-anchor="middle" font-size="19" letter-spacing="3">ISSUED</text><text class="mpp-tx" y="14.6" text-anchor="middle" font-size="7.4" letter-spacing="1.2">${date}</text></g></g></svg>`;

export function passportHTML(d) {
  const state = (L) => !d.issued ? "locked" : L <= d.level ? "done" : L === d.level + 1 ? "now" : "todo";
  let slots = "";
  for (let L = 1; L <= PASSPORT_LEVELS; L++) {
    const s = state(L);
    const date = d.dates[L] || "";
    const body = s === "done" ? stampSVG(L, date) : tracingSVG(L, s === "now" ? d.frac : null, "mpp");
    const opens = d.tips[L] || `Level ${L}`;
    const tip = d.hover ? ` data-tip="${opens}${s === "done" && date ? ` · stamped ${date.toLowerCase()}` : ""}" data-tip-delay="200"` : "";
    const said = `${opens.replace(" · ", ", ")}, ${s !== "done" ? "not stamped yet" : date ? `stamped ${date.replace(/[A-Z]{2}(?= )/, (m) => m.toLowerCase())}` : "stamped"}`;
    slots += `<button type="button" class="mpp-slot ${s}${L === PASSPORT_LEVELS ? " cap" : ""}" data-stamp-to="${L}" aria-label="${said}"${tip}>` +
      `<span class="mpp-no">${pad(L)}</span>${body}<span class="mpp-ct">${s === "done" ? STAMPS[L].caption : STAMPS[L].short || STAMPS[L].caption}</span></button>`;
  }
  // an empty bar holds no ink at all: the fill's own edge would show as a sliver of it
  const bar = (pct, foil) => `<div class="mpp-bar${foil ? " foil" : ""}">${pct < 0.05 ? "" : `<i style="width:${pct.toFixed(1)}%">${foil && d.sheen ? `<span class="mpp-sheen"></span>` : ""}</i>`}</div>`;
  const top = (level) => `<div><div class="mpp-kick">Mastery · passport</div><div class="mpp-lv" role="heading" aria-level="3">${level}</div></div>`;
  let head, foot;
  if (!d.issued) {
    // The red stamp says it is not issued, so the headline says how far off that is. The stamp is
    // a drawing, so a screen reader hears it here.
    const togo = d.gate - d.total;
    head = top(`<span class="sr-only">Not yet issued, </span>${togo} skill level${togo === 1 ? "" : "s"} to go`) +
      `<div class="mpp-ink">${bar(Math.min(100, d.total / d.gate * 100))}<p><b>${d.total} / ${d.gate}</b> skill levels</p></div>`;
    foot = `Reach ${d.gate} skill levels and the passport is yours. Each of its ${PASSPORT_LEVELS} stamps opens a reward below.`;
  } else if (d.complete) {
    head = top(`<span class="mpp-foil">Level ${d.level}</span> <small>every page stamped</small>`) +
      `<div class="mpp-ink">${bar(100, true)}<p><b>${d.level} / ${d.level}</b> stamps</p></div>`;
    const done = d.dates[PASSPORT_LEVELS];
    // the date is on the stamp above, so the foot adds how long the climb took, when it can tell
    foot = !done ? `Every stamp carries the day you earned it.`
      : `Issued in full · <b>${done}</b>${d.climb > 0 ? ` · ${fmt(d.climb)} day${d.climb === 1 ? "" : "s"} after the first stamp` : ""}`;
  } else {
    head = top(d.level ? `Level ${d.level} <small>of ${PASSPORT_LEVELS}</small>` : `Freshly issued`) +
      `<div class="mpp-ink">${bar(d.frac * 100)}<p><b>${fmt(d.inCur)} / ${fmt(d.span)}</b> ink to the next stamp</p></div>`;
    foot = `What your skills earn now fills the next stamp too, mastered skills included. Each stamp takes ${d.step} more ink than the last.`;
  }
  const notIssued = d.issued ? "" :
    `<svg class="mpp-void" viewBox="-110 -30 220 60" aria-hidden="true" focusable="false"><g filter="url(#stampInk2)"><rect x="-104" y="-19" width="208" height="38" rx="6" fill="none" stroke="currentColor" stroke-width="3.4"/>` +
    `<text x="0" y="6" text-anchor="middle" font-size="17" letter-spacing="3" fill="currentColor">NOT YET ISSUED</text></g></svg>`;
  return `<div class="mpp${d.issued ? "" : " unissued"}${d.complete ? " complete" : ""}"><div class="mpp-head">${head}</div><div class="mpp-grid">${slots}${notIssued}</div><div class="mpp-foot">${foot}</div></div>`;
}

/* A level not yet stamped, pencilled in the way the passport traces its owed stamps: the ring the
   stamp will fill, gone over twice with the second pass a hair off, and the number written in by
   hand. Ink and graphite, so a stamped level and an owed one never read alike. On the level being
   worked toward, `frac` inks that same ring round in the skill's colour as far as earned, so the
   progress sits on the stamp it is filling rather than on a ring of its own. */
/* Where each numeral's ink actually sits, in ems from the point text-anchor="middle" puts on the
   baseline: [right of centre, above baseline], measured off the glyphs' ink boxes. Centring by the
   line box or the advance is not centring: Caveat leans, so its ink overhangs a seventh of an em
   right of its advance, and Courier's digits ride high in their line box. Placing the text at the
   negated offset puts the ink's own middle on the slot's, whatever tilt it then turns through. */
const NUMERAL_INK = {
  hand: { 1: [.131, .274], 2: [.096, .276], 3: [.112, .280], 4: [.130, .277], 5: [.103, .282], 6: [.094, .280], 7: [.136, .268], 8: [.105, .263], 9: [.145, .273], 10: [.128, .274] },
  type: { 1: [.006, .296], 2: [-.002, .295], 3: [0, .290], 4: [-.002, .295], 5: [-.001, .284], 6: [.002, .290], 7: [.010, .284], 8: [0, .290], 9: [-.002, .290], 10: [.013, .291] },
};
const numeral = (k, face, size, cls, at = "") => {
  const [dx, dy] = NUMERAL_INK[face][k] || [0, .28];
  return `<text class="${cls}" x="${(-dx * size).toFixed(2)}" y="${(dy * size).toFixed(2)}" text-anchor="middle" ${at}>${k}</text>`;
};
/* An earned level's number, as text in the disc's own frame so it lands on the disc's middle. */
const stampedNumeral = (k) => `<svg viewBox="-16 -16 32 32" aria-hidden="true" focusable="false">${numeral(k, "type", 15.5, "msc-on-n")}</svg>`;

function pencilSlot(k, frac, seed) {
  const tilt = (settle(seed) * 30 - 15).toFixed(0), ring = (at = "") => `<ellipse rx="14.2" ry="13.7" ${at}/>`;
  return `<svg viewBox="-16 -16 32 32" aria-hidden="true" focusable="false"><g transform="rotate(${tilt})">` +
    `<g class="msc-pencil" filter="url(#pencilLine)">${ring(`class="msc-sketch" transform="translate(.7 -.5) rotate(9)"`)}${ring()}</g>` +
    (frac > 0 ? `<g filter="url(#stampInk1)">${ring(`class="msc-owed" pathLength="1" stroke-dasharray="${frac.toFixed(3)} 1" transform="rotate(-90)"`)}</g>` : "") +
    `</g>${numeral(k, "hand", 18, "msc-pencil-n", `filter="url(#pencilLine)"`)}</svg>`;
}
/* A full card's level count, stamped over: it takes the "10/10" corner rather than crossing the
   card, so nothing it lands on is text, and the full row of slots stays at full strength. */
const MASTERED_TILT = [-6, 4, -3, 0, 5];
function masteredStamp(i) {
  return `<svg class="msc-mastered" viewBox="-75 -19 150 38" style="--r:${MASTERED_TILT[i % 5]}deg" aria-hidden="true" focusable="false"><g filter="url(#stampInk${i % 3})">` +
    `<rect x="-72" y="-16" width="144" height="32" rx="6" fill="none" stroke="currentColor" stroke-width="3.2"/>` +
    `<text y="7" text-anchor="middle" font-size="19" letter-spacing="4.5" fill="currentColor">MASTERED</text></g></svg>`;
}

/* The postmark: the count in the ring and one wave per skill, each as long as its card is full. */
function postmark(d) {
  const open = d.total >= d.gate;
  const waves = d.skills.map((s, i) => {
    const n = Math.max(1, Math.round(s.lvl / d.maxLevel * 17)), y = -30 + i * 15;
    let path = `M54 ${y}`;
    for (let j = 0; j < n; j++) path += " q2.4 -4.6 4.8 0 t4.8 0";
    return `<path d="${path}" fill="none" stroke="${s.ink}" stroke-width="3.4" stroke-linecap="round"/>` +
      (s.maxed ? "" : `<text x="${(54 + n * 9.6 + 6).toFixed(1)}" y="${y + 3.8}" font-size="10.5" fill="${s.ink}">${s.lvl}</text>`);
  }).join("");
  return `<div class="msc msc-post" style="--t:var(--ink-soft)" data-tip="${d.total} of ${d.max} skill levels · Mastery opens at ${d.gate}" data-tip-delay="200">` +
    `<svg viewBox="-47 -47 285 94" aria-hidden="true" focusable="false"><g filter="url(#stampInk1)" transform="rotate(-4)" class="msc-post-ring">` +
    `<circle r="44" fill="none" stroke="currentColor" stroke-width="3.4"/><circle r="33" fill="none" stroke="currentColor" stroke-width="1.3"/>` +
    `<path id="mscPostT" d="M-35.4 0 A35.4 35.4 0 0 1 35.4 0" fill="none"/><path id="mscPostB" d="M-40.6 0 A40.6 40.6 0 0 0 40.6 0" fill="none"/>` +
    `<text font-size="7.6" letter-spacing="1.6" fill="currentColor"><textPath href="#mscPostT" startOffset="50%" text-anchor="middle">SKILL LEVELS</textPath></text>` +
    `<text font-size="6.6" letter-spacing="1.1" fill="currentColor"><textPath href="#mscPostB" startOffset="50%" text-anchor="middle">${open ? `MASTERY OPEN AT ${d.gate}` : `${d.gate} OPENS MASTERY`}</textPath></text>` +
    // Caveat leans, so its figures' ink sits right of their advance: pulled back onto the ring's middle
    `<text class="msc-post-n" x="-4.2" y="9" text-anchor="middle" font-size="36" fill="currentColor">${d.total}</text>` +
    `<text y="21" text-anchor="middle" font-size="7.4" letter-spacing="1.2" fill="currentColor">OF ${d.max}</text></g>` +
    `<g filter="url(#stampInk2)" class="msc-post-waves">${waves}</g></svg></div>`;
}

/* One skill's card. s: { id, name, blurb, pays, lvl, frac, maxed, toNext, ink, inkDay }, and `i` its place in the set,
   which deals the tilts. `bare` leaves off the foot and the heading: the toast that says the skill went up.
   `blurb` is printed on the card and says what the skill is; `pays`, its tooltip, says how to earn
   more. A tooltip never reaches the keyboard or a screen reader, so the card also says it unseen.
   `ink` is the skill's colour as a CSS value; it reaches every part of the card as --t. `inkDay`
   is the skill's own tint, pinned (--td): the card's stock is mixed from that whatever the page is
   wearing, so neither theme's column of lettering inks can move it. */
export function stampCardHTML(s, i, maxLevel, bare = false) {
  let slots = "";
  for (let k = 1; k <= maxLevel; k++) {
    if (k <= s.lvl) slots += `<span class="msc-s on" style="--r:${(settle(k * 7 + i) * 24 - 12).toFixed(0)}deg">${stampedNumeral(k)}</span>`;
    else slots += `<span class="msc-s off">${pencilSlot(k, k === s.lvl + 1 ? s.frac : 0, k * 5 + i)}</span>`;
  }
  return `<div class="msc${s.maxed ? " maxed" : ""}" data-skill="${s.id}" style="--t:${s.ink};--td:${s.inkDay}"${bare ? "" : ` data-tip="${s.pays}" data-tip-delay="400"`}>` +
    `<div class="msc-top"><span class="msc-mark">${skillMarkHTML(s.id)}</span><span class="msc-name${bare ? " t-name" : ""}"${bare ? "" : ` role="heading" aria-level="4"`}>${s.name}</span>` +
    (s.maxed ? `<span class="msc-lv" role="img" aria-label="Mastered, ${s.lvl} of ${maxLevel}">${masteredStamp(i)}</span>`
      : `<span class="msc-lv">${s.lvl}<small>/${maxLevel}</small></span>`) + `</div><div class="msc-slots">${slots}</div>` +
    (bare ? "" : `<div class="msc-foot"><span class="msc-blurb">${s.blurb}<span class="sr-only"> ${s.pays}</span></span><span class="msc-next">${s.maxed ? "" : `${fmt(s.toNext)} ink to go`}</span></div>`) + `</div>`;
}

/* d: { skills: [s, ...], total, gate, max, maxLevel } */
export function stampCardsHTML(d) {
  const cards = d.skills.map((s, i) => stampCardHTML(s, i, d.maxLevel)).join("");
  return `<div class="msc-head"><span class="mpp-kick" role="heading" aria-level="3">Skills</span><span class="msc-note">ten levels each</span></div>` +
    `<p class="msc-games"><span>Every finished run fills these except the lineup and bonus games.</span> <span>Challenges and Custom only feed Instinct, and Ruthless only Instinct and Quick Pen.</span></p>` +
    `<div class="msc-grid">${cards}${postmark(d)}</div>`;
}
