// The bonus shelf's keepsake: the BACK COVER of the zine you just played, taped to a
// notebook page and rasterised to a PNG. It is the exact object the end card already shows
// on screen: the cover, the score, the one-line remark, the ten pages with a tick or a
// cross in the margin, because a bonus run has no bracelet and no records board by design,
// and that listing IS the run's only souvenir.
//
// Pure of app state, like braceletcard.js: the caller hands over the already-rendered cover
// markup, the log and the live colour tokens. Everything else, fonts, measuring, tape,
// rasterising, the two ways out, is borrowed from the bracelet's workshop rather than
// copied. The cover needs nothing carried with it: js/zine.js draws it with no <use> and no
// CSS colour functions precisely so it can be lifted in here whole.

import {
  fontFaceCss, esc, measureText, fitText, washiTape, TAPE_DEFS, signOffLine,
  rasterisePng, downloadPng, copyPng, inkIn, inkPast,
} from "./braceletcard.js";
import { signSheet } from "./signs.js";

const W = 760, H = 514;                   // H, SB: with all ten pages on it
const SX = 70, SY = 74, SW = 620;         // the back cover on the page
const SL = SX + 26, SR = SX + SW - 26;    // its writing column
const COL_GAP = 24, COL_W = (SR - SL - COL_GAP) / 2;
const ROW_TOP = 226, ROW_H = 30, ROWS = 5;
const SB = 422;                           // the card's bottom edge

const RED = "rgba(160,62,46,0.82)", RED_PEN = "#a8322e";   // the second is solid, for a missed title
// The inks the card is written in from the night page. Its stock stays printed cream whatever the
// screen is wearing, and the night page's own inks are near-white.
const CARD_INK = { ink: "#2b2722", inkSoft: "#6f675a" };

// Mix a hex tint toward the ink, the way the on-screen kicker does with color-mix(),
// which is a CSS function an <img>-rasterised SVG will not evaluate, so it is done in
// arithmetic here instead. Falls back to the tint untouched if it isn't a plain hex.
function towardInk(hex, amount) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const mixed = [16, 8, 0].map((s, i) => {
    const c = (n >> s) & 255;
    const ink = [0x2b, 0x27, 0x22][i];
    return Math.round(c * amount + ink * (1 - amount));
  });
  return "#" + mixed.map((c) => c.toString(16).padStart(2, "0")).join("");
}

// The same tint as a translucent wash, for the strip of tape pinning the card down:
// the tape is a colour laid OVER the kraft, so it has to keep its alpha.
function tintWash(hex, alpha) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return `rgba(201,178,122,${alpha})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

// The zine's cover, nested and scaled into place. Its viewBox is 120x160, so the width is
// three quarters of the height; a cover asked for a square box comes out squashed, which
// is the one thing that would give away that this used to be a record.
function coverMark(markup, x, y, h) {
  if (!markup) return "";
  return markup.replace("<svg ", `<svg x="${x}" y="${y}" width="${(h * 0.75).toFixed(1)}" height="${h}" `);
}

// The rubber stamp pressed into the card's corner ("clean sweep" / "new best"), drawn the way
// the on-screen .bg-stamp is: the game's rubber-stamp recipe, a 2px rule with a 1px ring inside
// it, in the stamp red and the patchy ink of index.html's #stampType (repeated here, because
// this SVG is rasterised on its own and cannot reach the page's filters). Sized off the
// measured text so a two-word stamp and a three-word one both sit in their box. The tilt
// turns about the box's CENTRE, the way CSS rotate() does: an SVG rotate() with no centre
// turns about the translated top-left corner and swings the far end up by the box's width.
const STAMP_RED = "#a8322e";
function stamp(text, rightX, topY) {
  const font = '700 11.5px "Courier Prime", monospace';
  const tw = measureText(text.toUpperCase(), font) + text.length * 2.4;   // + letter-spacing
  const bw = tw + 20, bh = 26;
  return `<filter id="bcStampInk" x="-10%" y="-14%" width="120%" height="128%">` +
      `<feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="41" result="speck"/>` +
      `<feColorMatrix in="speck" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 -0.5" result="holes"/>` +
      `<feComposite in="SourceGraphic" in2="holes" operator="out" result="patchy"/>` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="2" seed="4" result="warp"/>` +
      `<feDisplacementMap in="patchy" in2="warp" scale="1.1"/></filter>` +
    `<g transform="translate(${(rightX - bw).toFixed(1)} ${topY}) rotate(-5 ${(bw / 2).toFixed(1)} ${bh / 2})"` +
      ` opacity="0.9" filter="url(#bcStampInk)">` +
    `<rect x="1" y="1" width="${(bw - 2).toFixed(1)}" height="${bh - 2}" rx="3" fill="none" stroke="${STAMP_RED}" stroke-width="2"/>` +
    `<rect x="2.5" y="2.5" width="${(bw - 5).toFixed(1)}" height="${bh - 5}" rx="2" fill="none" stroke="${STAMP_RED}" stroke-width="1"/>` +
    `<text x="${(bw / 2 + 1).toFixed(1)}" y="17.4" text-anchor="middle" font-family="Courier Prime" font-weight="700"` +
    ` font-size="11.5" letter-spacing="2.4" fill="${STAMP_RED}">${esc(text.toUpperCase())}</text>` +
  `</g>`;
}

const TICK = `<path d="M3 8.6 L6.4 12 L13 4.6" fill="none" stroke="#c7951f" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
const CROSS = `<path d="M4 4 L12 12 M12 4 L4 12" fill="none" stroke="#b23a3f" stroke-width="2" stroke-linecap="round"/>`;
// Nashville's passed page: the pencilled dash, never a cross (BG_DASH in app.js), in the ink of the note beside it.
const DASH = `<path d="M4 8.2 L12 7.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`;

// A Running Order time, the one note not set in capitals: at this size "0.50S" reads as 0.505.
const PAGE_TIME = /^\d+\.\d\ds$/;

/* How one line of the listing is set. Everything is measured from the row's own left edge: the mark holds the
   margin, what the page paid has one digit beside it, then the note or the pictures, and the title has the rest.
   A note is measured with its letter-spacing in, so what the title keeps clear is the width actually drawn.
   `grow` is how much taller than a plain row it comes out. */
const NOTE_FONT = '9.5px "Courier Prime", monospace', NOTE_GAP = 0.7, TITLE_X = 24, PIC = 16, PIC_GAP = 2;
const noteWidth = (s) => measureText(s, NOTE_FONT) + s.length * NOTE_GAP;
const SAID_LINE = 12.5;   // and from one line of a missed message to the next
const TITLE_LINE = 16;   // from one line of a wrapped title to the next
function wrapText(text, font, max, spacing = 0) {
  return text.split(" ").reduce((lines, word) => {
    const last = lines.length - 1, tried = lines.length ? `${lines[last]} ${word}` : word;
    if (lines.length && measureText(tried, font) + tried.length * spacing > max) lines.push(word); else lines[Math.max(0, last)] = tried;
    return lines;
  }, []);
}
function setTrack(t) {
  const size = t.pics ? 16 : 17, font = `${size}px Caveat, cursive`, gap = 9;   // Caveat's last letter leans out past its own width
  const paidX = COL_W - 22, paidW = t.pts == null ? 0 : measureText("0", NOTE_FONT) + (t.pics ? 7 : 10);
  const end = paidW ? paidX - paidW : COL_W - (t.pics ? 20 : 23);
  const room = end - (t.pics ? t.pics.length * (PIC + PIC_GAP) - PIC_GAP + 5 : 0) - TITLE_X;
  const full = PAGE_TIME.test(t.note) ? t.note : String(t.note || "").toUpperCase();
  // The note is whole, always (62% of the row is past the longest there is): the title makes the room.
  const note = full && !t.said && fitText(full, NOTE_FONT, room * 0.62, NOTE_GAP);
  // The Capitals' missed message is a sentence, so it goes whole on lines of its own under the title.
  const said = t.said ? wrapText(full, NOTE_FONT, COL_W - TITLE_X, NOTE_GAP) : [];
  const titleMax = Math.max(40, room - (note ? noteWidth(note) + gap : 0)) + 0.02;
  // A song title is never cut: beside its note at full size, or a size down, or a size down on a second line.
  // The card on screen goes by the same rule (fitTracks in js/app.js).
  const whole = measureText(t.title, font) <= titleMax;
  let lines = whole ? [t.title] : wrapText(t.title, "15px Caveat, cursive", titleMax);
  // Two lines of much the same length, as the card sets them, rather than one word left over.
  for (let max = titleMax - 3; lines.length > 1 && max > titleMax / 2; max -= 3) {
    const even = wrapText(t.title, "15px Caveat, cursive", max);
    if (even.length > lines.length) break;
    lines = even;
  }
  return { size: whole ? size : 15, end, paidX, note, lines, said, grow: (lines.length - 1) * TITLE_LINE + (said.length ? said.length * SAID_LINE + 2 : 0) };
}

function track(t, x, baseline, v, rowGrow = 0) {
  const { size, end, paidX, note, lines, said, grow } = setTrack(t);
  // Everything in the row shares the title's middle, as on screen (--mid on .bg-track): 0.27 of the
  // handwriting's size over its baseline, and 0.29 of the typewriter's. Pictures, points, and tick go
  // down to the middle of a title on two lines. A title a size down is moved to that middle, not the row to it.
  const mid = baseline - 0.27 * (t.pics ? 16 : 17), typed = (px, down = 0) => (mid + down + 0.29 * px).toFixed(2);
  const down = t.pics ? grow / 2 : 0;
  const markX = x + COL_W - 15, titleX = x + TITLE_X, titleY = (mid + 0.27 * size).toFixed(2);
  return `<text x="${x}" y="${typed(10)}" font-family="Courier Prime" font-size="10" fill="${v.inkSoft}">${esc(t.n)}</text>` +
    `<text x="${titleX}" y="${titleY}" font-family="Caveat" font-size="${size}" fill="${t.ok || t.passed ? v.ink : t.named ? RED_PEN : v.inkSoft}">` +
      lines.map((s, i) => i ? `<tspan x="${titleX}" dy="${TITLE_LINE}">${esc(s)}</tspan>` : esc(s)).join("") + `</text>` +
    (note
      ? `<text x="${(x + end).toFixed(1)}" y="${typed(9.5)}" text-anchor="end" font-family="Courier Prime" font-size="9.5"` +
        ` letter-spacing="${NOTE_GAP}" fill="${t.ok || t.passed || t.plain || t.named ? v.inkSoft : RED}">${esc(note)}</text>`
      : "") +
    said.map((s, i) => `<text x="${titleX}" y="${baseline + (lines.length - 1) * TITLE_LINE + 1 + (i + 1) * SAID_LINE}" font-family="Courier Prime" font-size="9.5"` +
      ` letter-spacing="${NOTE_GAP}" fill="${t.ok || t.named ? v.inkSoft : RED}">${esc(s)}</text>`).join("") +
    (t.pics ? signsRow(t, x + end, mid + down, v) : "") +
    (t.pts == null || t.pts === "" ? "" : `<text x="${(x + paidX).toFixed(1)}" y="${typed(9.5, down)}" text-anchor="end" font-family="Courier Prime"` +
      ` font-size="9.5" fill="${v.inkSoft}">${esc(t.pts)}</text>`) +
    `<svg x="${markX}" y="${(mid + down - 7.5).toFixed(2)}" width="15" height="15" viewBox="0 0 16 16" color="${v.inkSoft}">${t.ok ? TICK : t.passed ? DASH : CROSS}</svg>` +
    `<line x1="${x}" y1="${baseline + 6 + rowGrow}" x2="${x + COL_W}" y2="${baseline + 6 + rowGrow}"` +
      ` stroke="${v.inkSoft}" stroke-width="1" stroke-dasharray="1 3" opacity="0.5"/>`;
}

// So Many Signs: the row the page opened on, set as tight as it is on the card (.bg-track-pics in styles.css),
// with the titles smaller for the same reason.
function signsRow(t, right, mid, v) {
  const left = right - t.pics.length * (PIC + PIC_GAP) + PIC_GAP;
  return `<g color="${v.ink}"${t.ok ? "" : ' opacity="0.42"'}>` + t.pics.map((mark, i) =>
    `<svg class="sign-mark" x="${(left + i * (PIC + PIC_GAP)).toFixed(1)}" y="${(mid - PIC / 2).toFixed(2)}" width="${PIC}" height="${PIC}" viewBox="0 0 24 24">${mark}</svg>`).join("") + `</g>`;
}

// How many rows the two columns come to: half the pages each, as the card on screen parts them. An endless
// run can be over in one, and the card and the page under it come up by the rows it does not need.
function listRows(meta) { return Math.max(1, Math.ceil(Math.min(ROWS * 2, (meta.tracks || []).length) / 2)); }
// How much taller than a plain row each of them comes out. The two pages on a row share its height, as they do
// on the card, so the columns stay in step.
function rowGrows(meta) {
  const rows = listRows(meta), list = (meta.tracks || []).slice(0, ROWS * 2);
  return Array.from({ length: rows }, (_, r) => Math.max(0, ...[list[r], list[r + rows]].filter(Boolean).map((t) => setTrack(t).grow)));
}
const added = (list) => list.reduce((a, b) => a + b, 0);
function spareHeight(meta) { return (ROWS - listRows(meta)) * ROW_H - added(rowGrows(meta)); }

export function buildBackSVG(meta, fontCss) {
  const rows = listRows(meta), pageH = H - spareHeight(meta), cardB = SB - spareHeight(meta);
  const v = meta.vars;                                       // the page behind the card
  const c = meta.night ? { ...v, ...CARD_INK } : v;          // the card itself
  const tint = meta.tint || "#4a8c87";

  // faint ruled feint across the page, under everything
  let rules = "";
  for (let y = 44; y < pageH - 20; y += 30) {
    rules += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${v.rule}" stroke-width="1"/>`;
  }

  // ---- the head: the cover, the titles, and the run's number
  const headTop = SY + 26;
  const titleX = SL + 63 + 18;
  const SCORE = 72, SUB = 26;   // the number, and what it is out of beside it
  const scoreW = measureText(meta.score, `700 ${SCORE}px Caveat, cursive`) + (meta.scoreSub ? measureText(meta.scoreSub, `700 ${SUB}px Caveat, cursive`) : 0);
  const titleMax = Math.max(120, SR - scoreW - 22 - titleX);

  const head =
    coverMark(meta.cover, SL, headTop, 84) +
    `<text x="${(titleX - inkIn(String(meta.kicker).toUpperCase(), 10.5, "Courier Prime")).toFixed(2)}" y="${headTop + 12}" font-family="Courier Prime" font-weight="700" font-size="10.5"` +
      ` letter-spacing="2" fill="${towardInk(tint, 0.78)}">${esc(String(meta.kicker).toUpperCase())}</text>` +
    `<text x="${(titleX - inkIn(meta.name, 32)).toFixed(2)}" y="${headTop + 44}" font-family="Caveat" font-weight="700" font-size="32" fill="${c.ink}">` +
      `${esc(fitText(meta.name, '700 32px Caveat, cursive', titleMax))}</text>` +
    `<text x="${(titleX - inkIn(meta.remark, 12, "Courier Prime", 400)).toFixed(2)}" y="${headTop + 62}" font-family="Courier Prime" font-size="12" fill="${c.inkSoft}">` +
      `${esc(fitText(meta.remark, '12px "Courier Prime", monospace', titleMax))}</text>` +
    (meta.aside
      ? `<text x="${(titleX - inkIn(String(meta.aside).toUpperCase(), 10.5, "Courier Prime", 400)).toFixed(2)}" y="${headTop + 78}" font-family="Courier Prime" font-size="10.5" letter-spacing="1.4"` +
        ` fill="${c.inkSoft}">${esc(String(meta.aside).toUpperCase())}</text>` : "") +
    `<text x="${(SR - inkPast(meta.scoreSub || meta.score) * (meta.scoreSub ? SUB : SCORE)).toFixed(2)}" y="${headTop + (meta.stamp ? 74 : 63)}" text-anchor="end" font-family="Caveat" font-weight="700" font-size="${SCORE}" fill="${c.ink}">` +
      `${meta.stamp === "clean sweep" ? `<tspan fill="#a97a14">${esc(meta.score)}</tspan>` : esc(meta.score)}${meta.scoreSub ? `<tspan font-size="${SUB}"${/^ /.test(meta.scoreSub) ? ' dx="2"' : ""} fill="${c.inkSoft}">${esc(meta.scoreSub)}</tspan>` : ""}</text>` +
    `<line x1="${SL}" y1="${SY + 120}" x2="${SR}" y2="${SY + 120}" stroke="rgba(43,39,34,0.16)" stroke-width="1.5"/>`;

  // ---- the listing: two columns, read down then across, as on screen
  const grows = rowGrows(meta), rowTop = (r) => ROW_TOP + ROW_H * r + added(grows.slice(0, r));
  const tracks = (meta.tracks || []).slice(0, ROWS * 2).map((t, i) => {
    const col = i < rows ? 0 : 1;
    const x = SL + col * (COL_W + COL_GAP);
    return track(t, x, rowTop(i % rows) + 19, c, grows[i % rows]);
  }).join("");
  const lastRow = rowTop(rows) - ROW_H + 19;

  // ---- signature and footer, on the page below the card (the bracelet's bottom row)
  const signOff = signOffLine(meta, { left: 74, right: SX + SW - 4, y: pageH - 46, size: 12, ink: v.inkSoft });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${pageH}" viewBox="0 0 ${W} ${pageH}">` +
    `<defs><style>${fontCss}</style>` + TAPE_DEFS + ((meta.tracks || []).some((t) => t.pics) ? signSheet("#fbf7ea") : "") + `</defs>` +
    `<rect width="${W}" height="${pageH}" fill="${v.paper}"/>` +
    rules +
    `<line x1="54" y1="0" x2="54" y2="${pageH}" stroke="${v.margin}" stroke-width="2"/>` +
    `<text x="74" y="46" font-family="Courier Prime" font-weight="700" font-size="12" letter-spacing="2.6" fill="${v.inkSoft}">` +
      `${esc(String(meta.eyebrow).toUpperCase())}</text>` +
    // the back cover itself, taped to the page in the game's own colour
    `<rect x="${SX}" y="${SY}" width="${SW}" height="${cardB - SY}" rx="3" fill="rgba(251,247,234,0.94)"` +
      ` stroke="rgba(43,39,34,0.18)" stroke-width="1"/>` +
    head +
    `<text x="${SL}" y="${ROW_TOP - 12}" font-family="Courier Prime" font-size="9.5" letter-spacing="1.8"` +
      // The listing's own heading. Written by the caller because an endless run's listing is a
      // SLICE of the run rather than the whole of it, and a card that says "the run, page by
      // page" over the last ten of forty is telling the reader something untrue about itself.
      ` fill="${c.inkSoft}">${esc(String(meta.label || "the run, page by page").toUpperCase())}</text>` +
    tracks +
    `<text x="${(SL + SR) / 2}" y="${lastRow + 30}" text-anchor="middle" font-family="Courier Prime" font-size="10"` +
      ` letter-spacing="0.9" fill="${c.inkSoft}">${esc(meta.foot)}</text>` +
    // The stamp is pressed INSIDE the card's top-right corner, 8px clear of its edge, as on
    // screen, and the score steps down out from under it the way .bg-back-score does when the
    // head carries a stamp.
    (meta.stamp ? stamp(meta.stamp, SX + SW - 8, headTop - 12) : "") +
    washiTape(W / 2 - 44, SY - 13, 88, 26, -2.4, 0, tintWash(tint, 0.4)) +
    signOff +
  `</svg>`;
}

export async function renderBackPng(meta) {
  return rasterisePng(buildBackSVG(meta, await fontFaceCss()), W, H - spareHeight(meta));
}

export function exportBackCard(meta) { return downloadPng(() => renderBackPng(meta), meta.filename || "back-cover.png"); }
export function copyBackCard(meta)   { return copyPng(() => renderBackPng(meta)); }
