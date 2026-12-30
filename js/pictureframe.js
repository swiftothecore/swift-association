/* The page every picture of a run is drawn on, and the ways it leaves the game.

   A picture is one sheet of the notebook lying on the game's desk, held down by two strips of tape: the game's name across
   the top in the hand it is signed in everywhere, whatever the picture is about, and a foot with the player's name and the
   way to the game. js/braceletcard.js draws a bracelet on it, js/backcard.js a bonus game's back cover,
   js/ruthlesscard.js a Ruthless run and its six best times, and js/trackcard.js an album written out and all twelve. Pure of
   app state: the caller hands over a `look` (pictureLook in js/app.js), and spreads it into whatever else its picture needs.

     look: { vars, night, highContrast, mark, tape, signature, heartHands }
       vars        the page's own colors (cardVars)          mark   the inks of the title over the page
       tape        the tape print won in Mastery, or ""      signature, heartHands   the name on the notebook, and its emblem

   A picture is drawn top to bottom. Each part is handed the y it starts at and gives back { svg, bottom, typed }: `bottom` is
   where the next one may start, and `typed` the baselines of its small type, which the ruled lines are kept off.

     const ink = inks(look);
     const head = pageHead(look, { shelf: "Challenges", title: "Vanishing Word", says: ["one line of type, or a shorter one"] });
     const foot = pageFoot(look, head.bottom + 300, { over: "November 17, 2026" });
     return framePage(look, { h: foot.bottom, body: head.svg + drawing + foot.svg, typed: [...head.typed, ...foot.typed], tape: "gold", fontCss });
     pictureBlob(look, (fontCss) => the svg above)          the PNG, for downloadPng, copyPng, or a share sheet

   The writing keeps one left edge and one right edge, L and R, by its ink and not by its box: `hand` and `type` do that, and
   put the ink of a centered line in the middle. Nothing in type is smaller than TYPE, or it cannot be read in a message.

   Fonts are inlined as base64 because an SVG drawn through an <img> will not fetch @font-face files, even from the page's own
   origin: it falls back to a system face without a word. */

import { TAPE_PRINTS } from "./tapeprints.js";
import { escapeTags as esc } from "./util.js";
import { inkSidebearing } from "./inkedge.js";

export { esc };

export const PAGE_W = 760, RED_RULE = 54, L = 74, R = 712, COL = R - L, MID = (L + R) / 2;
export const DESK = 24;                       // how much of the desk shows round the page
export const TYPE = 17, LABEL = 20;           // the smallest type there is, and what a number's label is set in
export const ADDRESS = "swiftassociation.com";

/* ---------- Fonts and measuring ---------- */
const FONT_FILES = [
  { family: "Caveat",        weight: "400 700", file: "fonts/caveat-latin.woff2" },
  { family: "Courier Prime", weight: "400",     file: "fonts/courierprime-400-latin.woff2" },
  { family: "Courier Prime", weight: "700",     file: "fonts/courierprime-700-latin.woff2" },
];
export function bytesToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));   // in chunks, or a big font blows the call stack
  return btoa(bin);
}
let fontCssPromise = null;
// Fetched once. A failed fetch is forgotten, so a later picture can try again.
export function fontFaceCss() {
  return fontCssPromise ||= Promise.all(FONT_FILES.map(async (f) => {
    const res = await fetch(new URL("../" + f.file, import.meta.url));   // from this file, since the searcher is a folder down
    if (!res.ok) throw new Error("font fetch failed: " + f.file);
    return `@font-face{font-family:"${f.family}";font-style:normal;font-weight:${f.weight};` +
      `src:url(data:font/woff2;base64,${bytesToBase64(await res.arrayBuffer())}) format("woff2");}`;
  })).then((faces) => faces.join("")).catch((e) => { fontCssPromise = null; throw e; });
}

// The CSS font of a line in the hand, or in type: what measureText and fitText are asked with.
export const handFont = (px, weight = 700) => `${weight} ${px}px Caveat, cursive`;
export const typeFont = (px, bold = false) => `${bold ? "700 " : ""}${px}px "Courier Prime", monospace`;

const ruler = (font) => {
  const ctx = ruler.ctx ||= document.createElement("canvas").getContext("2d");
  ctx.font = font;
  return ctx;
};
export function measureText(str, font) {
  try { return ruler(font).measureText(str).width; } catch (e) { return String(str).length * 17; }
}
// Trim a string until it fits `maxW`, with an ellipsis. Never for a song's name or an album's: those get smaller, or take a second line.
export function fitText(str, font, maxW, letterSpacing = 0) {
  const chars = Array.from(String(str));
  const width = (text) => measureText(text, font) + Math.max(0, Array.from(text).length - 1) * (Number(letterSpacing) || 0);
  if (width(chars.join("")) <= maxW) return chars.join("");
  while (chars.length > 1 && width(chars.join("") + "…") > maxW) chars.pop();
  return chars.join("").replace(/[ ,;:.\-]+$/, "") + "…";
}
// The largest size from `px` down to `least` at which `str` fits `maxW`.
export function fitSize(str, maxW, px, least, font = handFont) {
  while (px > least && measureText(str, font(px)) > maxW) px -= 0.5;
  return px;
}
// A line set on as few lines as fit `room`, as even as they come.
export function balance(text, font, room) {
  const words = String(text).split(" "), wide = (a, b) => measureText(words.slice(a, b).join(" "), font);
  for (let n = 1; n <= words.length; n++) {
    let best = null;
    const cut = (from, left, lines, most) => {
      if (left === 1) {
        most = Math.max(most, wide(from));
        if (most <= room && (!best || most < best.most)) best = { most, lines: [...lines, words.slice(from).join(" ")] };
        return;
      }
      for (let i = from + 1; i <= words.length - left + 1; i++) {
        const w = wide(from, i);
        if (w > room) break;
        cut(i, left - 1, [...lines, words.slice(from, i).join(" ")], Math.max(most, w));
      }
    };
    cut(0, n, [], 0);
    if (best) return best.lines;
  }
  return [String(text)];
}

// A line's own first letter sits a little in from where the line starts, by a different amount for each letter.
// The page pulls every line back by it (js/inkedge.js), and a picture's lines are pulled back by the same table.
export const inkIn = (text, size, family = "Caveat", weight = 700) => size * inkSidebearing(Array.from(String(text))[0] || "", family, weight);
// How far the ink of a handwritten line runs past the end of its box, in em: its last letter leans over whatever
// it is set to end on. Less than nothing for one that stops short.
export function inkPast(text) {
  try {
    const m = ruler(handFont(100)).measureText(String(text));
    return Number.isFinite(m.actualBoundingBoxRight) ? +((m.actualBoundingBoxRight - m.width) / 100).toFixed(3) : 0;
  } catch (e) { return 0; }
}
// How far the ink of a line in the hand sits from the middle of its box, in px: a "14" at 76px leans ten of them to the
// right. Where the ink starts comes off the table: WebKit answers 0 for any letter that starts inside its own box.
export function inkCentreShift(str, size) {
  try {
    const m = ruler(handFont(size)).measureText(str);
    if (!Number.isFinite(m.actualBoundingBoxRight)) return 0;
    return m.width / 2 - (m.actualBoundingBoxRight + inkIn(str, size)) / 2;
  } catch (e) { return 0; }
}

// One line in the hand, and one in type, with their ink on x: at: "start", "middle", or "end". `mid` is where the middle of
// type's capitals is over its baseline, for standing it beside something else.
export function hand(str, x, y, size, { fill, at = "start", weight = 700, family = "Caveat", more = "" }) {
  const on = at === "start" ? x - inkIn(str, size) : at === "end" ? x - inkPast(str) * size : x + inkCentreShift(str, size);
  return `<text x="${on.toFixed(1)}" y="${(+y).toFixed(1)}"${at === "start" ? "" : ` text-anchor="${at}"`} font-family="${family}" font-weight="${weight}" font-size="${size}" fill="${fill}"${more}>${esc(str)}</text>`;
}
// Typed words have the curly apostrophe the game prints everywhere else, whatever the name or the word was saved with.
export function type(str, x, y, size, { fill, at = "start", bold = false, track = 0, more = "" }) {
  const on = at === "start" ? x - inkIn(str, size, "Courier Prime", bold ? 700 : 400) : at === "end" ? x + track : x + track / 2;
  return `<text x="${on.toFixed(1)}" y="${(+y).toFixed(1)}"${at === "start" ? "" : ` text-anchor="${at}"`} font-family="Courier Prime"${bold ? ' font-weight="700"' : ""} font-size="${size}"${track ? ` letter-spacing="${track}"` : ""} fill="${fill}"${more}>${esc(String(str).replaceAll("'", "’"))}</text>`;
}
export const typeMid = (size) => size * 0.29;

/* ---------- Inks ----------
   Everything a picture is written in, for the look it is given: by day, at night, and in high contrast. */
const day = (look, light, dark, hcLight = light, hcDark = dark) => look.highContrast ? (look.night ? hcDark : hcLight) : look.night ? dark : light;
export function inks(look) {
  return {
    ink: look.vars.ink, soft: look.vars.inkSoft, paper: look.vars.paper,
    gold: day(look, "#a97a14", "#e9c25a", "#7a5600", "#ffd766"),       // a perfect run's numbers (.card.perfect .final-score .big: keep the two in step)
    news: day(look, "#875e0c", "#e6ad3d", "#7a5600", "#ffd766"),       // what the page writes in gold over a beaten best
    sign: day(look, "#a9791f", "#e9c25a", "#7a5600", "#ffd766"),       // the signature, in every era
    rule: day(look, "#c08a12", "#d9ae45", "#7a5600", "#ffd766"),       // the double rule under a perfect run
    stamp: day(look, "#a8322e", "#f29485", "#7d1410", "#ff8a80"),      // every rubber stamp
    red: day(look, "#a8322e", "#e8847d", "#9a0006", "#ff8a80"),        // the red pen
    blue: day(look, "#304e82", "#a5bff3", "#12306a", "#c3d6ff"),       // the Daily's
  };
}

/* ---------- Shadows ----------
   WebKit mixes see-through layers in linear light inside anything that has a filter on it, whatever the filter asks for:
   missed beads and colored tape came out gray. So nothing see-through is drawn through a filter here. A shadow is cast by the
   outline alone, under the thing, and the thing goes over it plain. castOf is that filter's inside. */
export const castOf = (shadows) => `<feMerge result="cast"><feMergeNode in="SourceAlpha"/></feMerge>` + shadows.map(({ dx, dy, blur, ink, op }, i) =>
  `<feGaussianBlur in="cast" stdDeviation="${blur}"/><feOffset dx="${dx}" dy="${dy}" result="fell${i}"/>` +
  `<feFlood flood-color="${ink}" flood-opacity="${op}"/><feComposite in2="fell${i}" operator="in" result="shade${i}"/>` +
  `<feMerge result="cast"><feMergeNode in="shade${i}"/><feMergeNode in="cast"/></feMerge>`).join("") +
  `<feMerge>${shadows.map((_, i) => `<feMergeNode in="shade${shadows.length - 1 - i}"/>`).join("")}</feMerge>`;

/* ---------- Tape ----------
   One strip of washi with torn ends, as the notebook has it (.nav-tape in styles.css). The kinds a picture's tape comes in
   say something: the player's own, a dark side's violet, and gold for a perfect run. A print won in Mastery is on every strip
   but the violet one. */
const TORN_TAPE = [[5,0],[96,0],[91,20],[97,40],[88,60],[96,80],[90,100],[8,100],[4,80],[10,60],[3,40],[7,20]];
const TAPE_TINT = { plain: "rgba(201,178,122,0.42)", dark: "rgba(122,75,176,0.34)", gold: "rgba(214,154,20,0.62)" };
let strips = 0;
// `tint` overrides the kind's color, for a strip in some other game's. `tear` is the outline of one that is torn its own way, and
// `flat` is a strip that belongs to something drawn as the page has it: clear, with no grain and nothing cast.
export function washiTape(look, x, y, w, h, turn, { kind = "plain", tint = "", tear = TORN_TAPE, flat = false } = {}) {
  const print = kind !== "dark" && TAPE_PRINTS[look.tape], dim = look.night && kind !== "dark" && !tint;
  const layer = print && (dim ? print.nightLayers : print.layers)?.[0];
  const poly = tear.map(([px, py]) => `${(px / 100 * w).toFixed(1)},${(py / 100 * h).toFixed(1)}`).join(" "), id = `strip${++strips}`;
  const color = tint || (kind === "plain" && print?.ground ? `rgba(201,178,122,${print.ground.day[0] / 100})` : TAPE_TINT[kind]);
  const lay = (fill, more = "") => `<rect width="${w}" height="${h}" fill="${fill}"${more} clip-path="url(#${id})"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${turn})">` +
    `<clipPath id="${id}"><polygon points="${poly}"/></clipPath>` + (layer ? tapePattern(layer, id + "print", h / 2) : "") +
    (flat ? "" : `<polygon points="${poly}" fill-opacity="0.83" filter="url(#tapeShadow)"/>`) +
    `<polygon points="${poly}" fill="${dim ? "rgba(236,229,214,0.3)" : `rgba(252,248,238,${flat ? 0.62 : 0.72})`}"/><polygon points="${poly}" fill="${color}"/>` +
    (flat ? "" : lay("url(#tapeFibre)")) + (layer ? lay(`url(#${id}print)`, print.ink === "dark" && !dim ? ' style="mix-blend-mode:multiply"' : "") : "") +
    lay("url(#tapeSheen)", dim ? ' opacity="0.4"' : "") + `</g>`;
}
// A print's tile. Sheet music is one staff, so its middle goes on the strip's.
function tapePattern({ w, h, svg, repeat }, id, mid) {
  const staff = repeat === "repeat-x";
  return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${staff ? mid * 2 : h}">` +
    `<g transform="translate(0 ${staff ? (mid - h / 2).toFixed(1) : 0})">${svg}</g></pattern>`;
}
export const TAPE_DEFS =
  `<filter id="tapeShadow" x="-25%" y="-45%" width="150%" height="190%">${castOf([{ dx: 0, dy: 1, blur: 1.1, ink: "#2b2722", op: 0.3 }])}</filter>` +
  `<linearGradient id="tapeSheen" x1="0" y1="0" x2="1" y2="0.18">` +
    `<stop offset="26%" stop-color="#fff" stop-opacity="0"/><stop offset="40%" stop-color="#fff" stop-opacity="0.30"/>` +
    `<stop offset="52%" stop-color="#fff" stop-opacity="0"/><stop offset="66%" stop-color="#2b2722" stop-opacity="0.05"/>` +
    `<stop offset="78%" stop-color="#fff" stop-opacity="0.14"/><stop offset="90%" stop-color="#fff" stop-opacity="0"/>` +
  `</linearGradient>` +
  `<pattern id="tapeFibre" width="3" height="10" patternUnits="userSpaceOnUse"><rect width="1" height="10" fill="rgba(74,62,42,0.06)"/></pattern>`;

/* ---------- Stamps ----------
   The one rubber stamp there is, on every picture: the page's own (.bg-stamp and .run-stamp in styles.css), a heavy rule with
   a fine one inside it and ink that did not take everywhere. cx and cy are its middle. `slip` is the paper it is pressed on,
   where it lies over art. stampSize gives the box it needs, turned. rubberStamp is the stamp with nothing said on it yet, for a
   bigger one that holds more than a line of words (defeatedStamp in js/braceletcard.js): `k` is how heavy its rules are. */
export function rubberStamp({ w, h, cx, cy, turn, fill, k = 1, under = "" }, inside) {
  const box = (inset, r, line) => `<rect x="${(-w / 2 + inset * k).toFixed(1)}" y="${(-h / 2 + inset * k).toFixed(1)}" width="${(w - inset * k * 2).toFixed(1)}" height="${(h - inset * k * 2).toFixed(1)}" rx="${r}" fill="none" stroke="${fill}" stroke-width="${+(line * k).toFixed(2)}"/>`;
  return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${turn})">` + under + `<g opacity=".93"><g filter="url(#stampInk)">` + box(1.2, 3, 2.4) + box(5.2, 1.5, 1.1) + inside + `</g></g></g>`;
}
const stampBox = (text, size) => ({ w: Math.round(Array.from(text).length * size * 0.7 + size * 1.8), h: size * 2.2 });
export function stampSize(text, { size = 20, turn = -5 } = {}) {
  const { w, h } = stampBox(text, size), a = Math.abs(turn) * Math.PI / 180;
  return { w: w * Math.cos(a) + h * Math.sin(a), h: w * Math.sin(a) + h * Math.cos(a) };
}
export function pressedStamp(look, text, cx, cy, { size = 20, turn = -5, slip = "", fill = inks(look).stamp } = {}) {
  const { w, h } = stampBox(text, size);
  return rubberStamp({ w, h, cx, cy, turn, fill, under: slip ? `<rect x="${-w / 2 - 2}" y="${-h / 2 - 1}" width="${w + 9}" height="${h + 8}" rx="3" fill="#1a140e" opacity=".3"/><rect x="${-w / 2 - 5}" y="${-h / 2 - 5}" width="${w + 10}" height="${h + 10}" rx="3" fill="${slip}"/>` : "" },
    type(text.toUpperCase(), 0, size * 0.29, size, { fill, bold: true, at: "middle", track: size / 10 }));
}
// A day, in a frame of one plain line: a date and not a best.
export function dateStamp(look, date, right, cy) {
  const fill = inks(look).stamp, text = date.toUpperCase(), W = 238, a = 5 * Math.PI / 180;
  const size = Math.min(20, Math.floor((218 - text.length) / (0.6 * text.length)));   // September and two-digit days, clear of the frame
  const cx = right - (W / 2 * Math.cos(a) + 22 * Math.sin(a));
  return `<g transform="translate(${cx.toFixed(1)} ${cy}) rotate(-5)" opacity=".91"><rect x="${-W / 2}" y="-22" width="${W}" height="44" rx="3" stroke="${fill}" stroke-width="2" fill="none"/>` +
    type(text, 0, 6, size, { fill, bold: true, at: "middle", track: 1 }) + `</g>`;
}
const STAMP_DEFS = `<filter id="stampInk" x="-10%" y="-14%" width="120%" height="128%">` +   // #stampType in index.html, which a picture cannot reach
  `<feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="41" result="speck"/>` +
  `<feColorMatrix in="speck" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 -0.5" result="holes"/>` +
  `<feComposite in="SourceGraphic" in2="holes" operator="out" result="patchy"/>` +
  `<feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="2" seed="4" result="warp"/>` +
  `<feDisplacementMap in="patchy" in2="warp" scale="1.1"/></filter>`;

/* ---------- The game's name ----------
   Drawn from the masthead's art (header.title h1 in index.html and styles.css: keep the two in step): one line of Caveat with
   its gold word, the star over the i, the gold sparkle once it has been won, and the pen's underline behind the letters. */
const MARK_STAR = "M11.6 1.9 L14.9 8.7 L22.1 9.0 L16.4 14.1 L18.4 21.3 L11.7 17.1 L5.2 20.7 L7.6 13.6 L2.0 9.5 L9.2 8.4 Z";
const MARK_GILD = "M12.2 1.4 Q13.1 9.4 22.4 12.1 Q13.4 14.6 11.3 22.5 Q10.2 14.8 1.7 11.7 Q10.6 9.7 12.2 1.4 Z";
const MARK_SWASH = "M8.3 17.7 C8.8 17.5,10.5 16.6,11.3 16.3 C12.2 15.9,12.7 15.7,13.5 15.5 C14.4 15.3,15.6 15.0,16.6 14.9 C17.6 14.8,18.6 14.8,19.5 15.0 C20.4 15.1,21.2 15.4,21.9 15.8 C22.5 16.1,23.0 16.6,23.4 17.1 C23.7 17.7,23.9 18.3,23.9 18.9 C23.9 19.5,23.7 20.1,23.4 20.7 C23.1 21.3,22.6 21.9,22.0 22.4 C21.5 22.8,20.8 23.3,20.1 23.6 C19.4 23.9,18.6 24.1,17.9 24.2 C17.2 24.3,16.5 24.2,15.9 24.1 C15.3 23.9,14.8 23.7,14.4 23.3 C14.1 22.9,13.9 22.5,13.8 21.9 C13.8 21.4,13.9 20.8,14.2 20.2 C14.5 19.6,15.0 19.0,15.6 18.4 C16.2 17.8,17.0 17.2,17.9 16.7 C18.7 16.2,18.9 16.0,20.7 15.5 C22.6 15.0,26.3 14.4,29.1 13.9 C31.9 13.5,34.7 13.2,37.5 13.0 C40.3 12.8,43.1 12.6,45.9 12.7 C48.7 12.7,51.5 12.9,54.3 13.1 C57.1 13.4,59.9 13.7,62.7 14.2 C65.5 14.6,68.3 15.0,71.1 15.6 C73.9 16.3,76.7 17.4,79.5 18.1 C82.3 18.7,85.1 19.4,87.9 19.7 C90.6 20.1,93.4 20.2,96.2 20.2 C99.0 20.1,101.8 19.8,104.6 19.4 C107.4 19.0,110.2 18.2,113.0 17.6 C115.8 16.9,118.6 16.0,121.4 15.4 C124.2 14.8,127.0 14.4,129.8 14.1 C132.6 13.7,135.4 13.4,138.2 13.3 C141.0 13.1,143.8 13.0,146.6 13.0 C149.4 13.0,152.2 13.2,155.0 13.4 C157.8 13.6,160.6 13.9,163.4 14.3 C166.2 14.7,169.0 15.0,171.8 15.6 C174.6 16.2,177.3 17.3,180.1 17.9 C182.9 18.6,185.7 19.2,188.5 19.5 C191.3 19.8,194.1 19.9,196.9 19.7 C199.7 19.6,202.5 19.2,205.3 18.7 C208.1 18.1,210.9 17.2,213.7 16.6 C216.5 16.0,219.3 15.4,222.1 15.0 C224.9 14.6,227.7 14.4,230.5 14.2 C233.3 14.0,236.1 13.9,238.9 13.8 C241.7 13.7,244.5 13.7,247.3 13.8 C250.1 13.8,252.9 14.0,255.7 14.2 C258.5 14.3,261.3 14.5,264.0 14.8 C266.8 15.1,269.6 15.4,272.4 15.7 C275.2 16.1,278.0 16.7,280.8 17.0 C283.6 17.4,286.4 17.7,289.2 17.9 C292.0 18.1,294.8 18.2,297.6 18.2 C300.4 18.1,303.7 18.0,306.0 17.8 C308.3 17.5,309.9 17.0,311.5 16.6 C313.1 16.2,314.4 15.7,315.6 15.3 C316.9 15.0,318.4 14.5,319.0 14.4";
const markWidth = (size) => measureText("Sw\u0131ft to the Song Association", handFont(size));
export function wordmark(look, x = L, y = 80, width = COL) {
  const mark = look.mark || { ink: look.vars.ink, gold: "#b8860b", trim: "#c89b2c" };
  const size = Math.floor((width + 2) / markWidth(1000) * 10000) / 10, W = markWidth(size), left = x - inkIn("S", size);
  const wide = (t) => measureText(t, handFont(size)), iAt = left + wide("Sw"), k = W / 320;
  // Its three parts are each put where they stand in the whole line: WebKit drops the kerning at a <tspan>, and the name ran past its underline.
  const part = (t, x, fill) => `<text x="${x.toFixed(2)}" y="${y}" font-family="Caveat" font-weight="700" font-size="${size}" fill="${fill}">${t}</text>`;
  const lay = (cx, cy, w, rot, d, attrs) => `<g transform="translate(${(iAt + cx * size).toFixed(2)} ${(y + cy * size).toFixed(2)}) rotate(${rot}) scale(${(w * size / 24).toFixed(4)}) translate(-12 -12)"><path d="${d}" ${attrs}/></g>`;
  return `<g transform="rotate(-1.2 ${(left + W / 2).toFixed(1)} ${(y - size * 0.3).toFixed(1)})">` +
    `<g transform="translate(${left.toFixed(2)} ${(y + 0.774 * size - 34 * k).toFixed(2)}) scale(${k.toFixed(4)})"><path d="${MARK_SWASH}" fill="none" stroke="${mark.trim}" stroke-width="2.35" stroke-linecap="round" opacity=".85"/></g>` +
    part("Sw\u0131ft to the", left, mark.ink) + part("Song", left + wide("Sw\u0131ft to the Song") - wide("Song"), mark.gold) + part("Association", left + W - wide("Association"), mark.ink) +
    lay(0.185, -0.52, 0.27, -8, MARK_STAR, `fill="${mark.trim}" stroke="${mark.trim}" stroke-width="1.1" stroke-linejoin="round"`) +
    (mark.gild ? lay(0.345, -0.645, 0.155, 6, MARK_GILD, `fill="${mark.gild}"`) : "") + `</g>`;
}

/* ---------- The head ----------
   The game's name, the part of it that was played (`shelf`, where it has one), the run's title in the hand, and under it what
   the game asked, in type. `says` is a list, longest first: the first that fits is printed, and none is ever cut. `lines` is
   for words that must all be there, and may take two lines. `chip` is a dark side's.
   `corner` is the one thing the run is about, at the right: { w, h, draw(right, top) }. The writing stops 24 short of it. */
export function pageHead(look, { shelf = "", title = "", says = [], lines = [], chip = "", corner = null } = {}) {
  const ink = inks(look), top = 112, shelfY = 142, titleY = shelf ? 190 : 171, saysY = titleY + 35;   // a shelf and what is under it both fall between two of the page's lines
  const cornerTop = corner ? Math.max(top, Math.min((shelf ? 156 : 150) - corner.h / 2, saysY + 6 - corner.h)) : 0, cornerFoot = corner ? cornerTop + corner.h : 0;
  const free = COL - (corner ? corner.w + 24 : 0), chipW = chip ? measureText(chip, typeFont(20, true)) + (chip.length - 1) * 2.2 + 26 : 0;
  const size = fitSize(title, free - (chipW ? chipW + 20 : 0), 46, 30);
  const own = fitText(title, handFont(size), free - (chipW ? chipW + 20 : 0));   // only ever a name the player wrote: an album's fits
  const typed = [...(shelf ? [shelfY] : [])];
  let svg = wordmark(look) + (shelf ? type(shelf.toUpperCase(), L, shelfY, TYPE, { fill: ink.soft, bold: true, track: 1.6 }) : "") +
    hand(own, L, titleY, size, { fill: ink.ink });
  if (chip) svg += darkChip(look, chip, L + measureText(own, handFont(size)) + 20, titleY - capitalsMid(own, size), chipW);
  // The small print goes the whole way across where the corner has ended above it.
  const room = corner && cornerFoot > saysY - 14 ? free : COL, one = says.find((s) => measureText(s, typeFont(TYPE)) <= room);
  const print = lines.length ? lines : one ? [one] : [];
  print.forEach((s, i) => { svg += type(s, L, saysY + i * 23, TYPE, { fill: ink.soft }); typed.push(saysY + i * 23); });
  if (corner) svg += corner.draw(R, cornerTop);
  return { svg, typed, cornerTop, bottom: print.length ? saysY + (print.length - 1) * 23 : titleY };
}
// How far over its baseline the middle of a title's capitals is, by their ink: a D and a W dip under it.
function capitalsMid(text, size) {
  const letters = Array.from(String(text).replace(/[^A-Z]/g, "") || "H");
  try { return letters.reduce((sum, c) => { const m = ruler(handFont(size)).measureText(c); return sum + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; }, 0) / letters.length; } catch (e) { return size * 0.3; }
}
// The dark side's label, the same chip the game prints on a dark run (.dark-label in styles.css): keep the two in step.
// `mid` is the middle of the capitals it stands beside, and its own are centered on it.
function darkChip(look, text, x, mid, w) {
  const [stock, fill] = look.night ? ["#54397f", "#f0e6fb"] : ["#2f2145", "#e6daf5"];
  return `<rect x="${x.toFixed(1)}" y="${(mid - 15).toFixed(1)}" width="${w.toFixed(1)}" height="30" rx="2.5" fill="${stock}"/>` +
    type(text, x + 13, mid + typeMid(20), 20, { fill, bold: true, track: 2.2 });
}

/* ---------- The rule across the page ----------
   Dashed, and for a perfect run the way a finished sum is ruled off: twice, in gold, both lines the same. `gap` is where it
   stops for something standing on it, [from, to]. Every piece of it ends on a whole dash. */
export function pageRule(look, y, perfect = false, gap = null) {
  const ink = inks(look), pieces = gap ? [[L, gap[0]], [gap[1], R]] : [[L, R]], n = (v) => +v.toFixed(1);
  if (perfect) return `<path d="${[y - 3, y + 3].flatMap((at) => pieces.map(([a, b]) => `M${n(a + 1)} ${at}H${n(b - 1)}`)).join("")}" fill="none" stroke="${ink.rule}" stroke-width="2" stroke-linecap="round"/>`;
  return `<g stroke="${ink.soft}" stroke-width="${look.highContrast ? 1.5 : 1}" opacity="${look.highContrast ? 1 : 0.45}">` + pieces.map(([a, b]) => {
    const dashes = Math.max(1, Math.round((b - a - 4) / 9));
    return `<line x1="${n(a)}" y1="${y}" x2="${n(b)}" y2="${y}" stroke-dasharray="4 ${((b - a - 4) / dashes - 4).toFixed(3)}"/>`;
  }).join("") + `</g>`;
}

/* ---------- The foot ----------
   The player's name at the left with the heart hands. At the right the way to the game, which no picture can be pressed for,
   so it is set to be read; and small over it, `over`: the day, or whatever else the picture wants said last.
   `address` is any address of the game's, and stands beside the name. With `lead`, the few words in the hand right before it ("try
   it at"), or too long for that, it has a line of its own. When nobody has signed the notebook the game does, in the gold hand: with
   its address, which is then not printed again, or with the lead. */
const SIGN = `Caveat, 'Bradley Hand', 'Segoe Script', cursive`;   // the page's own list (--hand), so a letter Caveat is not carrying is still handwriting
function heartHands(markup, x, y, fill) {
  return !markup ? "" : markup.replace('class="np-hands" ', "").replace('width="52"', 'width="46"').replace('height="42"', 'height="37"')
    .replace('fill="currentColor"', `fill="${fill}"`).replace("<svg ", `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" `);
}
export function pageFoot(look, top, { over = "", address = ADDRESS, lead = "" } = {}) {
  const ink = inks(look), GAP = 24, HANDS = look.heartHands ? 60 : 0, y = top + 40, signFont = (px) => `700 ${px}px ${SIGN}`;
  const wide = (px) => measureText(address, typeFont(px, true)), name = String(look.signature || "").trim();
  const sign = (words, least, room, turn) => {
    const px = fitSize(words, room - HANDS, 34, least, signFont), text = fitText(words, signFont(px), room - HANDS);
    return `<g transform="rotate(${turn} ${L} ${y})">` + hand(text, L, y, px, { fill: ink.sign, family: SIGN }) +
      heartHands(look.heartHands, L + measureText(text, signFont(px)) + 14, y - 30, ink.sign) + `</g>`;
  };
  const day = (up) => over ? type(over, R, y - up, TYPE, { fill: ink.soft, at: "end" }) : "";
  const way = (px, at = y, fill = ink.soft) => type(address, R, at, px, { fill: ink.ink, bold: true, at: "end" }) +
    (lead ? hand(lead, R - wide(px) - 12, at, 26, { fill, at: "end" }) : "");
  const small = [20, TYPE].find((n) => wide(n) <= COL - 120) || TYPE;   // where the address has the line to itself, but for its lead
  if (!name) {
    if (lead) return { svg: day(27) + way(small, y, ink.sign), typed: [y - 27, y], bottom: y + 44 };
    return { svg: sign(address, 24, COL - (over ? measureText(over, typeFont(TYPE)) + GAP : 0), -1.4) + day(0), typed: over ? [y] : [], bottom: y + 44 };
  }
  const px = !lead && [24, 22, 20].find((n) => wide(n) <= COL - GAP - Math.min(measureText(name, signFont(30)) + HANDS, 280));
  if (px) return { svg: sign(name, 24, COL - wide(px) - GAP, -3) + day(27) + way(px), typed: [y - 27, y], bottom: y + 44 };
  const low = y + 35;
  return { svg: sign(name, 24, COL - measureText(over, typeFont(TYPE)) - GAP, -3) + day(0) + way(small, low), typed: [y, low], bottom: low + 42 };
}

/* ---------- The sheet ----------
   framePage lays a drawn page on the desk. `tape` is its kind, or "none". `paper` changes the sheet: { fill, rule, margin }, where
   rule or margin "" leaves that line out, and `ground` is a drawing laid under everything in place of the ruling. The oak itself is
   painted under the picture (pictureBlob), since a photograph inside an SVG is not always there when Safari first draws it. */
export function framePage(look, { h, body, typed = [], tape = "plain", paper = {}, ground = "", defs = "", css = "", fontCss = "" }) {
  h = Math.round(h);
  const W = PAGE_W, D = DESK, night = look.night, v = { fill: look.vars.paper, rule: look.vars.rule, margin: look.vars.margin, ...paper };
  const shade = night ? "#000" : "#3c3223";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W + D * 2}" height="${h + D * 2}" viewBox="${-D} ${-D} ${W + D * 2} ${h + D * 2}">` +
    `<defs><style>${fontCss}svg{--ink:${look.vars.ink};--ink-soft:${look.vars.inkSoft};--bead:${look.vars.bead};--paper:${v.fill};--paper-edge:${look.vars.paperEdge}}${css}</style>` +
      `<filter id="onDesk" x="-6%" y="-6%" width="112%" height="114%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.6" flood-color="${shade}" flood-opacity="${night ? 0.6 : 0.34}"/><feDropShadow dx="0" dy="7" stdDeviation="8" flood-color="${shade}" flood-opacity="${night ? 0.6 : 0.36}"/></filter>` +
      `<clipPath id="sheet"><rect width="${W}" height="${h}" rx="3"/></clipPath>` + TAPE_DEFS + STAMP_DEFS + defs + `</defs>` +
    `<rect width="${W}" height="${h}" rx="3" fill="${v.fill}" filter="url(#onDesk)"/>` +
    `<g clip-path="url(#sheet)">` + (ground || (v.rule ? ruling(h, typed, v.rule) : "")) +
      (v.margin ? `<line x1="${RED_RULE}" y1="0" x2="${RED_RULE}" y2="${h}" stroke="${v.margin}" stroke-width="2"/>` : "") + body + `</g>` +
    `<rect x=".5" y=".5" width="${W - 1}" height="${h - 1}" rx="2.5" fill="none" stroke="${night ? "#ece5d6" : "#fffaf0"}" stroke-opacity="${night ? 0.2 : 0.75}"/>` +
    (tape === "none" ? "" : washiTape(look, 92, -12, 104, 32, -4, { kind: tape }) + washiTape(look, W - 190, -17, 104, 32, 3, { kind: tape })) + `</svg>`;
}
// The feint. Handwriting floats over it and looks right, but small type with a line through it looks crossed out: of the
// thirty places the lines could start, this is the one that keeps them furthest from any of it. `inStep` is how a page with
// many lines of type leaves it such a place: it gives the first y from `y` down at which every one of a block's baselines
// (`offsets`, from its top) falls between two lines, as `first`, the page's first baseline, does.
export function inStep(y, offsets, first) {
  const off = (b) => { const d = (((b - first) % 30) + 30) % 30; return Math.min(d, 30 - d); };
  for (let at = Math.round(y); at < y + 30; at++) if (offsets.every((o) => off(at + o) <= 9)) return at;
  return y;
}
function ruling(h, typed, stroke) {
  const mids = typed.map((y) => y - 5);
  const clear = (from) => Math.min(...mids.map((t) => { const d = (((t - from) % 30) + 30) % 30; return Math.min(d, 30 - d); }));
  const from = !mids.length ? 132 : Array.from({ length: 30 }, (_, i) => 124 + i).reduce((a, b) => clear(b) > clear(a) + 0.01 ? b : a);
  let lines = "";
  for (let y = from; y < h - 4; y += 30) lines += `<path d="M0 ${y}H${PAGE_W}"/>`;
  return `<g stroke="${stroke}" stroke-width="1">${lines}</g>`;
}

/* A color as the page works it out, [red, green, blue, alpha], for a picture that is drawn outside the page's CSS. Read off the
   words a browser writes it in, which all of the game's own come down to, mixed ones too. A canvas is asked only about any
   other: while Safari is busy painting a page, one answers nothing for seconds, and then black. Null where it says nothing. */
export function colorOf(css) {
  const said = String(css).trim(), hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(said), list = /^(rgba?|color)\((?:srgb )?([-\d., e/]+)\)$/.exec(said);
  if (hex) return [0, 1, 2].map((i) => parseInt(hex[1].length === 3 ? hex[1][i] + hex[1][i] : hex[1].slice(i * 2, i * 2 + 2), 16)).concat(1);
  if (list) {
    const [r, g, b, a = 1] = list[2].split(/[\s,/]+/).filter(Boolean).map(Number), k = list[1] === "color" ? 255 : 1;
    return [...[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v * k)))), a];
  }
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = said;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return a ? [r, g, b, a / 255] : null;
}
// The same as a plain hex, or `known` where the page would not say.
export function plainHex(css, known = "") {
  const color = css ? colorOf(css) : null;
  return color ? "#" + color.slice(0, 3).map((v) => v.toString(16).padStart(2, "0")).join("") : known;
}

/* ---------- Out of the game ---------- */
// How many pixels a picture w by h is made with: two to a unit, or as near that as five million in all allow. A run of 325 pages
// was twice as many, and a phone's share sheet only waits a few seconds for a picture.
export function pixelsFor(w, h) {
  const k = Math.min(2, Math.sqrt(5e6 / (w * h)));
  return [Math.round(w * k), Math.round(h * k)];
}
let oak = null;   // the phone's picture of the desk (styles.css), fetched the first time a picture is made
async function deskUnder(night) {
  oak ||= fetch(new URL("../textures/oak-phone.webp", import.meta.url)).then((r) => r.ok ? r.blob() : Promise.reject()).then((b) => createImageBitmap(b)).catch(() => { oak = null; return null; });
  const wood = await oak;
  return (ctx, w, h) => {
    ctx.fillStyle = "#d9c6a1";   // the oak's own color, if it never came
    ctx.fillRect(0, 0, w, h);
    if (wood) { const k = w / wood.width; ctx.drawImage(wood, 0, 0, wood.width, Math.min(wood.height, h / k), 0, 0, w, Math.min(wood.height * k, h)); }
    if (night) { ctx.fillStyle = "rgba(17,8,2,0.78)"; ctx.fillRect(0, 0, w, h); }
  };
}
// Rasterise an SVG string to a PNG blob (pixelsFor). The SVG is asked for at the size it is drawn, never enlarged on the
// canvas: WebKit works a filter out at the picture's own size and stretches that, so every bead, seal, and stamp blurred.
// `under(ctx, w, h)` paints what lies beneath it. Rejects on any failure, so a caller can say so, and an empty picture is one:
// a busy Safari has handed back a file of one pixel as if all were well, so the file is asked its size, and drawn once more.
export async function rasterisePng(svg, under = null) {
  const big = svg.replace(/^<svg\b[^>]*>/, (open) => {
    const [w, h] = pixelsFor(+/ width="([\d.]+)"/.exec(open)[1], +/ height="([\d.]+)"/.exec(open)[1]);
    return open.replace(/ (width|height)="[\d.]+"/g, (_, side) => ` ${side}="${side === "width" ? w : h}"`);
  });
  const url = URL.createObjectURL(new Blob([big], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = () => reject(new Error("card SVG failed to render")); img.src = url; });
    for (let go = 0; go < 2; go++) {
      const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      under?.(ctx, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const png = await new Promise((res) => canvas.toBlob(res, "image/png"));
      if (png && (await pngSize(png)).join() === [img.naturalWidth, img.naturalHeight].join()) return png;
    }
    throw new Error("the picture came out empty");
  } finally {
    URL.revokeObjectURL(url);
  }
}
// A PNG says how big it is in its first few bytes.
async function pngSize(png) {
  const head = await png.slice(16, 24).arrayBuffer(), view = new DataView(head);
  return head.byteLength < 8 ? [0, 0] : [view.getUint32(0), view.getUint32(4)];
}
// A framed page as its finished PNG. `draw` is handed the fonts and gives back framePage's SVG.
export async function pictureBlob(look, draw) {
  const [fontCss, under] = await Promise.all([fontFaceCss(), deskUnder(look.night)]);
  return rasterisePng(draw(fontCss), under);
}

// Download a picture. `render` is a function giving the blob, the same shape as copyPng below.
export async function downloadPng(render, filename) {
  const url = URL.createObjectURL(await render());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "keepsake.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // An iPhone asks "do you want to download" first and reads the file only on the answer, so a file
  // let go of after a few seconds failed for anyone who took a moment to reply.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}
// Copy a picture to the clipboard. Throws where a browser cannot, and the caller saves a file instead. The blob is handed over as
// a PROMISE so the write stays inside the press even while the fonts and the picture are made (Safari asks for that), which
// is why `render` is passed in uncalled and must not be awaited here.
export async function copyPng(render) {
  if (!navigator.clipboard || typeof window.ClipboardItem !== "function") throw new Error("clipboard image write unsupported");
  await navigator.clipboard.write([new window.ClipboardItem({ "image/png": render() })]);
  return true;
}
