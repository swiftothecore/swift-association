// Composites the finished bracelet SVG onto a torn-out notebook page and rasterises
// it to a PNG the player can keep or share. Pure of app state: the caller hands over
// the already-rendered strand markup, the run's stat chips, and the live colour
// tokens; this module frames it, embeds the notebook's own fonts, and downloads it.
//
// It is also the workshop the other keepsakes are built in: the fonts, the measuring
// ruler, the washi tape, the rasteriser and the two ways out (download / clipboard)
// are all exported, so `backcard.js` frames a bonus run's sleeve without owning a
// second copy of any of it. Only `buildCardSVG` below is the bracelet's own.
//
// Why the fonts are inlined as base64: an SVG drawn through an <img> onto a canvas
// renders in an isolated context that will NOT reach out for @font-face files, even
// same-origin ones. So Caveat and Courier Prime are fetched once, base64'd, and
// written straight into the card's <style>; otherwise the typewriter/handwriting
// text silently falls back to a system font in the exported PNG.

import { TAPE_PRINTS } from "./tapeprints.js";
import { escapeTags as esc } from "./util.js";
import { inkSidebearing } from "./inkedge.js";

// A line's own first letter sits a little in from where the line starts, by a different amount for each letter.
// The page pulls every line back by it (js/inkedge.js), and a picture's lines are pulled back by the same table.
export const inkIn = (text, size, family = "Caveat", weight = 700) => size * inkSidebearing(Array.from(String(text))[0] || "", family, weight);
// How far the ink of a handwritten number runs past the end of its box, in em: its last figure leans over whatever
// it is set to end on. Less than nothing for one that stops short.
export function inkPast(text) {
  try {
    const ctx = inkPast._c || (inkPast._c = document.createElement("canvas").getContext("2d"));
    ctx.font = "700 100px Caveat, cursive";
    const m = ctx.measureText(String(text));
    return Number.isFinite(m.actualBoundingBoxRight) ? +((m.actualBoundingBoxRight - m.width) / 100).toFixed(3) : 0;
  } catch (e) { return 0; }
}

const FONT_FILES = [
  { family: "Caveat",        weight: "400 700", style: "normal", file: "fonts/caveat-latin.woff2" },
  { family: "Courier Prime", weight: "400",     style: "normal", file: "fonts/courierprime-400-latin.woff2" },
  { family: "Courier Prime", weight: "700",     style: "normal", file: "fonts/courierprime-700-latin.woff2" },
];

let fontCssPromise = null;

function bytesToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const chunk = 0x8000;   // chunk the spread so a big font file doesn't blow the call stack
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

// Fetch + base64 the notebook's fonts once, memoised as a promise. A failed fetch
// clears the cache so a later export can retry rather than being poisoned forever.
export function fontFaceCss() {
  if (fontCssPromise) return fontCssPromise;
  fontCssPromise = Promise.all(FONT_FILES.map(async (f) => {
    const res = await fetch(f.file);
    if (!res.ok) throw new Error("font fetch failed: " + f.file);
    const b64 = bytesToBase64(await res.arrayBuffer());
    return `@font-face{font-family:"${f.family}";font-style:${f.style};font-weight:${f.weight};` +
           `src:url(data:font/woff2;base64,${b64}) format("woff2");}`;
  })).then((faces) => faces.join(""))
     .catch((e) => { fontCssPromise = null; throw e; });
  return fontCssPromise;
}

export { esc };

// Trim a string until it fits `maxW` in `font`, appending an ellipsis. Measured rather
// than counted: a card sets song titles in Caveat, where "Illicit Affairs" and "WWWWWWW"
// are nowhere near the same width and a character budget would clip one and starve the
// other.
export function fitText(str, font, maxW, letterSpacing = 0) {
  const chars = Array.from(String(str));
  const width = (text) => measureText(text, font) +
    Math.max(0, Array.from(text).length - 1) * (Number(letterSpacing) || 0);
  let s = chars.join("");
  if (width(s) <= maxW) return s;
  while (chars.length > 1 && width(chars.join("") + "…") > maxW) chars.pop();
  s = chars.join("");
  return s.replace(/[ ,;:.\-]+$/, "") + "…";
}

// Build the full keepsake-card SVG string. `fontCss` is the inlined @font-face block.
// The bracelet keeps its class-based styling (.b-cord etc.); the card re-declares
// those classes against the live colour tokens (passed in meta.vars) and sets the
// same CSS custom properties the page uses, so per-bead album tints (carried on each
// bead as an inline `--bead`) still resolve exactly as they do on screen.
// Measure a string in a given CSS font (the page's real Caveat/Courier are loaded),
// so a heart can sit flush against the signature without guessing its width.
export function measureText(str, font) {
  try {
    const ctx = measureText._c || (measureText._c = document.createElement("canvas").getContext("2d"));
    ctx.font = font;
    return ctx.measureText(str).width;
  } catch (e) { return String(str).length * 17; }
}

// How far the ink of `str` sits from the middle of its advance box, in px (negative = the ink
// is right of centre). Caveat leans: its figures overhang their advance to the right, a "14"
// at 76px by ten pixels, so a value set text-anchor="middle" drifts visibly off the label
// centred under it. Adding this to x centres the ink itself.
export function inkCentreShift(str, font) {
  try {
    const ctx = measureText._c || (measureText._c = document.createElement("canvas").getContext("2d"));
    ctx.font = font;
    const m = ctx.measureText(str);
    if (!Number.isFinite(m.actualBoundingBoxRight)) return 0;
    return m.width / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
  } catch (e) { return 0; }
}

// The heart-hands emblem (the game's own HEART_HANDS_SVG, passed in via meta so the
// keepsake reuses the exact glyph from the notebook signature / settings). Re-tinted to
// `fill` and placed at (x,y) with the given box, dropping the page-only class.
function heartHandsMark(markup, x, y, w, h, fill) {
  if (!markup) return "";
  return markup
    .replace('class="np-hands" ', "")
    .replace('width="52"', `width="${w}"`)
    .replace('height="42"', `height="${h}"`)
    .replace('fill="currentColor"', `fill="${fill}"`)
    .replace("<svg ", `<svg x="${x}" y="${y}" `);
}

// The dark side's label, the same chip the game prints on a dark run (.dark-label in styles.css): its
// ink and its lettering by day, and the lighter cut it wears on the night page. Keep the two in step.
const DARK_CHIP = { day: ["#2f2145", "#e6daf5"], night: ["#54397f", "#f0e6fb"] };

// One strip of frosted washi tape with hand-torn edges, matching the app's real tape
// (see styles.css .nav-tape): a warm translucent kraft strip that lifts off the page,
// torn silhouette, translucent fill, a diagonal sheen, faint fibre grain, soft shadow.
// Positioned by its top-left corner; `idx` disambiguates the per-strip clip id. `tint`
// is the colour washed through the strip: kraft by default, the game's own colour when
// a bonus sleeve pins itself down.
const TORN_TAPE = [[5,0],[96,0],[91,20],[97,40],[88,60],[96,80],[90,100],[8,100],[4,80],[10,60],[3,40],[7,20]];
export function washiTape(x, y, w, h, rot, idx, tint = "rgba(201,178,122,0.42)", printed = false) {
  const poly = TORN_TAPE.map(([px, py]) => `${(px / 100 * w).toFixed(1)},${(py / 100 * h).toFixed(1)}`).join(" ");
  const clip = `tapeClip${idx}`;
  return `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#tapeShadow)">` +
    `<clipPath id="${clip}"><polygon points="${poly}"/></clipPath>` +
    `<polygon points="${poly}" fill="rgba(252,248,238,0.72)"/>` +
    `<polygon points="${poly}" fill="${tint}"/>` +
    `<rect width="${w}" height="${h}" fill="url(#tapeFibre)" clip-path="url(#${clip})"/>` +
    (printed ? `<rect width="${w}" height="${h}" fill="url(#dailyPrint)" clip-path="url(#${clip})"/>` : "") +
    `<rect width="${w}" height="${h}" fill="url(#tapeSheen)" clip-path="url(#${clip})"/>` +
  `</g>`;
}

// The surface bits every strip of tape needs, for the card's <defs>: the torn-edge
// shadow, the raked sheen and the fibre grain. Kept beside washiTape so no card can
// draw one without the other.
export const TAPE_DEFS =
  `<filter id="tapeShadow" x="-25%" y="-45%" width="150%" height="190%">` +
    `<feDropShadow dx="0" dy="1" stdDeviation="1.1" flood-color="#2b2722" flood-opacity="0.30"/>` +
  `</filter>` +
  `<linearGradient id="tapeSheen" x1="0" y1="0" x2="1" y2="0.18">` +
    `<stop offset="26%" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset="40%" stop-color="#fff" stop-opacity="0.30"/>` +
    `<stop offset="52%" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset="66%" stop-color="#2b2722" stop-opacity="0.05"/>` +
    `<stop offset="78%" stop-color="#fff" stop-opacity="0.14"/>` +
    `<stop offset="90%" stop-color="#fff" stop-opacity="0"/>` +
  `</linearGradient>` +
  `<pattern id="tapeFibre" width="3" height="10" patternUnits="userSpaceOnUse">` +
    `<rect width="1" height="10" fill="rgba(74,62,42,0.06)"/>` +
  `</pattern>`;

// A perfect run's numbers, in the one flat gold its results page prints them in (.card.perfect .final-score .big in
// styles.css: keep the two in step). [day, night], and the pair high contrast has.
const PERFECT_GOLD = ["#a97a14", "#e9c25a"], PERFECT_GOLD_HC = ["#7a5600", "#ffd766"];

// The card's tape has a frosted cream base even at night. Use the same day
// tiles as the Mastery rolls, centring the single staff in the visible strip.
function dailyTapePattern(layer) {
  if (!layer) return "";
  const { w, h, svg, repeat } = layer;
  const staff = repeat === "repeat-x";
  return `<pattern id="dailyPrint" patternUnits="userSpaceOnUse" width="${w}" height="${staff ? 30 : h}">` +
    `<g transform="translate(0 ${staff ? 19 - h / 2 : 0})">${svg}</g></pattern>`;
}

function dailyStamp(date, night) {
  const ink = night ? "#f29485" : "#a3483d";
  const text = date.toUpperCase();
  // Allow for September and two-digit days without crowding the stamp border.
  const size = Math.min(20, Math.floor((218 - text.length) / (0.6 * text.length)));
  return `<g transform="translate(591 86) rotate(-5)" fill="${ink}" opacity=".91">` +
    `<rect x="-119" y="-22" width="238" height="44" rx="3" stroke="${ink}" stroke-width="2" fill="none"/>` +
    `<text font-family="Courier Prime" font-size="${size}" font-weight="700" letter-spacing="1" text-anchor="middle" y="6">${esc(text)}</text></g>`;
}

// The other two things that corner can hold. NEW BEST is cut to the pattern of the Daily's date: its ink, its
// rule, its lettering, and its tilt. A challenge's wax is the game's own seal, its ink on the text's right edge.
export const CARD_STAMP_W = 136, CARD_SEAL_W = 84;
function newBestStamp(night) {
  const ink = night ? "#f29485" : "#a3483d", w = CARD_STAMP_W - 2;
  return `<g transform="translate(${710 - w / 2} 86) rotate(-5)" fill="${ink}" opacity=".91">` +
    `<rect x="${-w / 2}" y="-22" width="${w}" height="44" rx="3" stroke="${ink}" stroke-width="2" fill="none"/>` +
    `<text font-family="Courier Prime" font-size="20" font-weight="700" letter-spacing="1" text-anchor="middle" x=".5" y="6">NEW BEST</text></g>`;
}
function waxSeal(markup) {
  const [open] = /^<svg\b[^>]*>/.exec(markup.trim()) || [""];
  if (!open) return "";
  const box = open.replace(/ (?:x|y|width|height)="[^"]*"/g, "").replace("<svg", '<svg x="615" y="32" width="108" height="108"');
  return box + markup.trim().slice(open.length);
}

// The row both keepsakes end on: the player's signature on the left, the date, time and domain on
// the right. The signature is always inked in the house gold (with the heart-hands emblem), a
// fixed brand mark: the stats above are in ink (or foil, on a perfect run), and the name stays
// gold in every era.
const GOLD = "#a9791f";
export function signOffLine(meta, { left, right, y, size, ink }) {
  const lineW = right - left, GAP = 24;
  const hw = 46, hh = 37;
  const markW = meta.signature && meta.heartHands ? hw + 14 : 0;
  const sigFont = (px) => `700 ${px}px Caveat, cursive`;
  const footFont = (px) => `${px}px "Courier Prime", monospace`;
  const raw = String(meta.footer || "");
  const footWidth = (text, px) => measureText(text, footFont(px)) + Math.max(0, Array.from(text).length - 1) * 0.4;
  // The footer is given the line MINUS what the signature actually needs, not a flat share of
  // it. A fixed 52% cut the date-and-domain line short under a short name like "Corey" while
  // half the row sat empty.
  // The footer carries the date, the time and the domain, and the domain is the half a trimmed
  // line loses. So under a long signature it sets itself smaller rather than shorter, down to
  // 9.5px, and from there the signature gives way instead: smaller first, letters last.
  const SMALL = 9.5;
  const sigNeeds = meta.signature ? measureText(meta.signature, sigFont(34)) + markW + GAP : 0;
  const footMax = Math.max(lineW - sigNeeds, Math.min(footWidth(raw, SMALL), lineW * 0.6));
  while (size > SMALL && footWidth(raw, size) > footMax) size -= 0.5;
  const footer = fitText(raw, footFont(size), footMax, 0.4);
  let sig = "";
  if (meta.signature) {
    const sigMax = Math.max(42, lineW - footWidth(footer, size) - GAP - markW);
    let px = 34;
    while (px > 24 && measureText(meta.signature, sigFont(px)) > sigMax) px -= 1;
    const signature = fitText(meta.signature, sigFont(px), sigMax);
    const nameW = measureText(signature, sigFont(px));
    sig = `<g transform="rotate(-3 ${left} ${y})">` +
      `<text x="${left}" y="${y}" font-family="Caveat" font-weight="700" font-size="${px}" fill="${GOLD}">${esc(signature)}</text>` +
      heartHandsMark(meta.heartHands, left + nameW + (markW ? 14 : 0), y - 30, hw, hh, GOLD) +
    `</g>`;
  }
  return sig + `<text x="${right}" y="${y}" text-anchor="end" font-family="Courier Prime" font-size="${size}" letter-spacing="0.4" fill="${ink}">${esc(footer)}</text>`;
}

// One Of A Kind's song, marked as its results page marks it (.hunt-song and .hunt-strike in styles.css: keep the two
// in step): the highlighter behind one that was found, the red pen through one that got away. `w` is the title's width.
function songMark(mark, cx, y, size, w, night) {
  const x0 = cx - w / 2 - size * 0.2, x1 = cx + w / 2 + size * 0.2;
  if (mark === "found") {
    const top = y - size * 0.53, bot = y + size * 0.12, lean = (bot - top) * 0.25;
    const band = (a, b) => `<path d="M${(a + lean).toFixed(1)} ${top.toFixed(1)}H${b.toFixed(1)}L${(b - lean).toFixed(1)} ${bot.toFixed(1)}H${a.toFixed(1)}Z"/>`;
    return `<g fill="${night ? "rgba(242,184,56,0.36)" : "rgba(247,201,72,0.6)"}">${band(x0, x1)}` +
      (night ? "" : band(x0, x0 + size * 0.3) + band(x1 - size * 0.3, x1)) + `</g>`;   // by day the ink pools where the pen lands and lifts
  }
  if (mark === "struck") return `<path transform="translate(${x0.toFixed(1)} ${(y - size * 0.38).toFixed(1)}) scale(${((x1 - x0) / 400).toFixed(4)} ${(size * 0.34 / 16).toFixed(4)})" fill="${night ? "#e58a84" : "#b23a3a"}"` +
    ` d="M3 11.4C1.6 10.6 1.7 8.9 3.4 8.4C52 6.3 104 7.9 158 6.6C221 5.1 289 6.2 344 4.3C364 3.6 381 3.4 397.6 2.6C398.9 2.6 398.8 3.6 397.7 3.8C380 5.4 363 6.1 345 7C288 9.4 222 8.3 159 10C105 11.4 53 10 3 11.4Z"/>`;
  return "";
}

export function buildCardSVG(meta, fontCss) {
  const daily = !!meta.dailyDate;
  const v = meta.vars;
  const W = 760;
  const marginX = 54;                       // the red margin rule
  const contentL = 74, contentR = W - 48;   // text column, right of the margin
  const contentW = contentR - contentL;

  // The finished strand, nested and scaled into place. Its aspect is READ OFF the markup
  // rather than assumed: the strand's own viewBox height is a property of the bracelet's
  // design and has changed once already, and a hardcoded ratio here silently overlaps the
  // stat row with the signature when it does.
  // The strand sits in the text column, like the stat chips under it and the title over it.
  // It used to hang a little wider on both sides, which read as centred only because the
  // strand's own drawing sat left inside its box; now that the drawing is centred on its
  // ink, a box that is not on the column's axis shows.
  const bx = contentL, by = 148, bw = contentW;
  const markup = String(meta.braceletMarkup || "");
  const number = "[-+]?(?:\\d*\\.)?\\d+(?:[eE][-+]?\\d+)?";
  const vb = new RegExp(`viewBox\\s*=\\s*["']\\s*(${number})[\\s,]+(${number})[\\s,]+(${number})[\\s,]+(${number})\\s*["']`, "i").exec(markup);
  const vbW = vb ? Number(vb[3]) : 520;
  const vbH = vb ? Number(vb[4]) : 132;
  const aspect = Number.isFinite(vbW) && Number.isFinite(vbH) && vbW > 0 && vbH > 0
    ? vbH / vbW : 132 / 520;
  const bh = +(bw * aspect).toFixed(1);
  const strand = markup.replace(
    /<svg\b/i,
    `<svg x="${bx}" y="${by}" width="${bw}" height="${bh}" overflow="visible" preserveAspectRatio="xMidYMid meet"`
  );

  // Stat chips, spread evenly under the strand; the page is then cut to fit them.
  // Four facts fit on one ruled line. A run can honestly need five or six now that its
  // difficulty and hint use travel with the bracelet, so those cards use two balanced
  // rows instead of silently dropping the last facts or squeezing album names into slivers.
  // Daily has one row, with an optional third column for the verse bonus.
  const headline = (meta.headline || []).slice(0, daily ? 3 : 2);
  const stats = (meta.stats || []).slice(0, 6);
  const divY = by + bh + 24;
  const heroY = divY + 84;
  const sy = headline.length ? heroY + (headline[0].song ? 84 : 76) : divY + 42;   // a title's tails push the small print down
  const chipSize = headline.length ? 30 : 40;
  const labelDy = headline.length ? 21 : 22;
  const rowSizes = stats.length > 4
    ? [Math.ceil(stats.length / 2), Math.floor(stats.length / 2)]
    : [stats.length];
  const statRowGap = headline.length ? 50 : 58;
  // With nothing for the small row, the page is cut where the Daily's is.
  const H = Math.round(sy + (daily || headline.length && !stats.length ? 77 : headline.length ? 137 : 116) + (rowSizes.length - 1) * statRowGap);

  // faint ruled feint across the page
  let rules = "";
  for (let y = 132; y < H - 20; y += 30) {
    rules += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${v.rule}" stroke-width="1"/>`;
  }
  // One chip: the value in the hand over its label in the typewriter, centred on cx.
  // A stat value is a name as often as it is a number: a challenge, an album, a guest, and
  // a name clipped to "Vanishing W…" fails at the one job the chip has. So the ink shrinks
  // to fit its column first, to two thirds of its size, and only a value still too long after
  // that is trimmed. Numbers, which fit at full size, are untouched.
  // Fixed inks keep the result independent of the randomly chosen finale era.
  const ink = v.ink;
  const pen = daily ? (meta.night ? "#a5bff3" : "#304e82") : ink;
  const headInk = meta.perfect ? (meta.highContrast ? PERFECT_GOLD_HC : PERFECT_GOLD)[meta.night ? 1 : 0] : pen;
  const bonusInk = meta.night ? "#e2b65a" : "#996716";
  const chip = (s, cx, y, colW, full, dy, fill = ink) => {
    const raw = s.v == null ? "" : String(s.v);
    const floor = s.song ? 34 : Math.round(full * 0.66);   // a song's name is never cut while it can still get smaller
    let size = full;
    while (size > floor && measureText(raw, `700 ${size}px Caveat, cursive`) > colW - 12) size -= 2;
    const value = fitText(raw, `700 ${size}px Caveat, cursive`, colW - 12);
    const label = fitText(String(s.l == null ? "" : s.l).toUpperCase(),
      '11.5px "Courier Prime", monospace', colW - 12, 1.6);
    const vx = +(cx + inkCentreShift(value, `700 ${size}px Caveat, cursive`)).toFixed(1);
    return (s.song ? songMark(s.song, cx, y, size, measureText(value, `700 ${size}px Caveat, cursive`), meta.night) : "") +
      `<text x="${vx}" y="${y}" text-anchor="middle" font-family="Caveat" font-weight="700" font-size="${size}" fill="${fill}">${esc(value)}</text>` +
      (s.song === "lost" ? songMark("struck", cx, y, size, measureText(value, `700 ${size}px Caveat, cursive`), meta.night) : "") +
      `<text x="${cx}" y="${y + dy + (s.song ? 8 : 0)}" text-anchor="middle" font-family="Courier Prime" font-size="11.5" letter-spacing="1.6" fill="${v.inkSoft}">${esc(label)}</text>`;
  };
  let statSvg = "";
  headline.forEach((s, col) => {
    const colW = contentW / headline.length;
    statSvg += chip(s, +(contentL + colW * (col + 0.5)).toFixed(1), heroY, colW,
      s.bonus ? 66 : 76, 26, s.bonus ? bonusInk : s.plain ? pen : headInk);
  });
  let statIndex = 0;
  rowSizes.forEach((rowSize, rowIndex) => {
    const colW = rowSize ? contentW / rowSize : contentW;
    const rowY = sy + rowIndex * statRowGap;
    for (let col = 0; col < rowSize; col++) {
      statSvg += chip(stats[statIndex++], +(contentL + colW * (col + 0.5)).toFixed(1), rowY, colW, chipSize, labelDy);
    }
  });
  const divider = stats.length || headline.length
    ? `<line x1="${contentL}" y1="${divY}" x2="${contentR}" y2="${divY}" stroke="${v.inkSoft}" stroke-dasharray="4 5" stroke-width="1" opacity="0.45"/>`
    : "";

  // Signature + footer along the bottom.
  const signOff = signOffLine(meta, { left: contentL, right: contentR, y: H - 46, size: daily ? 14 : 12, ink: v.inkSoft });
  // Whatever is pressed into the top right corner, the title stops 24px short of it: smaller first, letters last.
  const titleW = contentW - (meta.cornerW ? meta.cornerW + 24 : 0);
  let titleSize = 46;
  while (titleSize > 34 && measureText(meta.title || "", `700 ${titleSize}px Caveat, cursive`) > titleW) titleSize -= 1;
  const title = fitText(meta.title || "", `700 ${titleSize}px Caveat, cursive`, titleW);

  // A dark run is marked the way the game marks it everywhere else: its two words on a
  // chip of the dark ink, standing level with the kicker. Without it a
  // dark side exports as an ordinary run of the same challenge.
  const kicker = String(meta.kicker || "").toUpperCase();
  const kickFont = '700 12px "Courier Prime", monospace';
  let darkBadge = "";
  if (meta.dark) {
    const kickW = measureText(kicker, kickFont) + Math.max(0, kicker.length - 1) * 2.6;
    // Capitals beside capitals, so the chip is centred on the kicker's own: 0.58em tall from its line.
    const x = contentL + kickW + 14, size = 10, track = 1.1, mid = 54 - 12 * 0.29;
    const [stock, ink] = DARK_CHIP[meta.night ? "night" : "day"];
    const textW = measureText("DARK SIDE", '700 10px "Courier Prime", monospace') + 8 * track;
    darkBadge = `<rect x="${x}" y="${mid - 8}" width="${textW + 14}" height="16" rx="1.5" fill="${stock}"/>` +
      `<text x="${x + 7}" y="${mid + size * 0.29}" font-family="Courier Prime" font-weight="700" font-size="${size}"` +
      ` letter-spacing="${track}" fill="${ink}">DARK SIDE</text>`;
  }
  const print = daily && TAPE_PRINTS[meta.tape];
  const pattern = dailyTapePattern(print?.layers?.[0]);
  const tapeTint = meta.dark ? "rgba(122,75,176,0.34)"
    : print?.ground ? `rgba(201,178,122,${print.ground.day[0] / 100})` : undefined;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<defs><style>${fontCss}` +
      `svg{--ink:${v.ink};--ink-soft:${v.inkSoft};--bead:${v.bead};--paper:${v.paper};--paper-edge:${v.paperEdge}}` +
      `.b-cord-under{fill:none;stroke:#7a6743;stroke-linecap:round;opacity:.32}` +
      `.b-cord{fill:none;stroke:#c8b28c;stroke-linecap:round}` +
      `.b-cord-mid{fill:none;stroke:#ded0ae;stroke-linecap:round}` +
      `.b-cord-hi{fill:none;stroke:#fffcf0;stroke-linecap:round;opacity:.6}` +
      `.b-prefix{font-family:"Courier Prime",monospace;font-size:10px;font-weight:700;letter-spacing:.04em;fill:var(--ink-soft)}` +
      `.b-cube-text{font-family:"Courier Prime",monospace;font-weight:700}` +
      // the number cubes in the page's night bone, which styles.css also states: change both
      (meta.night ? `.b-cube-body{fill:#d3c8ad}.b-cube-face{opacity:.5}` : "") +
    `</style>` +
    // washi-tape surface bits, mirroring styles.css .nav-tape (sheen + fibre + torn-edge shadow)
    TAPE_DEFS + pattern + `</defs>` +
    `<rect width="${W}" height="${H}" fill="${v.paper}"/>` +
    rules +
    `<line x1="${marginX}" y1="0" x2="${marginX}" y2="${H}" stroke="${v.margin}" stroke-width="2"/>` +
    `<text x="${(contentL - inkIn(kicker, 12, "Courier Prime")).toFixed(2)}" y="54" font-family="Courier Prime" font-weight="700" font-size="12" letter-spacing="2.6" fill="${v.inkSoft}">${esc(kicker)}</text>` +
    darkBadge +
    `<text x="${(contentL - inkIn(title, titleSize)).toFixed(2)}" y="112" font-family="Caveat" font-weight="700" font-size="${titleSize}" fill="${v.ink}">${esc(title)}</text>` +
    (daily ? dailyStamp(meta.dailyDate, meta.night) : meta.seal ? waxSeal(meta.seal) : meta.newBest ? newBestStamp(meta.night) : "") +
    strand + divider + statSvg + signOff +
    washiTape(80, -9, 104, 30, -4, 0, tapeTint, !!pattern) + washiTape(W - 190, -9, 104, 30, 3, 1, tapeTint, !!pattern) +
  `</svg>`;
}

// Rasterise a card SVG string to a PNG blob (2x for a crisp file). Rejects on any
// render failure so callers can surface it. Shared by every keepsake and by both the
// download and the copy path.
export async function rasterisePng(svg, fallbackW = 760, fallbackH = 430) {
  const scale = 2;
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("card SVG failed to render"));
      img.src = svgUrl;
    });
    const w = img.naturalWidth || fallbackW, h = img.naturalHeight || fallbackH;
    const canvas = document.createElement("canvas");
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, w, h);
    return await new Promise((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

// Download a rendered keepsake as a PNG file. `render` is a function returning the
// blob, so this is the same shape as copyPng below and the callers stay symmetrical.
export async function downloadPng(render, filename) {
  const blob = await render();
  const dl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = dl;
  a.download = filename || "keepsake.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // An iPhone asks "do you want to download" first and reads the file only on the answer, so a file
  // let go of after a few seconds failed for anyone who took a moment to reply.
  setTimeout(() => URL.revokeObjectURL(dl), 60000);
  return true;
}

// Copy a rendered keepsake to the clipboard. Throws if the browser can't write images
// to the clipboard (older Firefox), letting the caller fall back to a download. The
// blob is handed to ClipboardItem as a PROMISE so the write stays inside the user
// gesture even while the fonts + raster resolve (required by Safari), which is why
// `render` is passed in uncalled and must not be awaited here.
export async function copyPng(render) {
  if (!navigator.clipboard || typeof window.ClipboardItem !== "function") {
    throw new Error("clipboard image write unsupported");
  }
  const item = new window.ClipboardItem({ "image/png": render() });
  await navigator.clipboard.write([item]);
  return true;
}

export async function renderCardPng(meta) {
  return rasterisePng(buildCardSVG(meta, await fontFaceCss()), 760, 496);
}

export function exportBraceletCard(meta) { return downloadPng(() => renderCardPng(meta), meta.filename || "bracelet.png"); }
export function copyBraceletCard(meta)   { return copyPng(() => renderCardPng(meta)); }
