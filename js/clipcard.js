/* The picture of the nemesis: the cutting on Stats about the word that keeps being missed (statsClippingHTML in js/app.js),
   large, taped to the notebook's page (js/pictureframe.js), with the question it asks of whoever it is sent to. No song is
   named, so a friend can still answer it.

   It is set as the page sets it, in hundredths of the cutting's own width (.stp-clip and the rules after it in styles.css: keep
   the two in step), a little larger where the page's own size would be too small to read in a message. Pure of app state:
   nemesisPicture in js/app.js says what goes on it. */

import { L, R, COL, MID, TYPE, bytesToBase64, esc, fitSize, inks, castOf, hand, washiTape, pageHead, pageFoot, inStep, framePage, pictureBlob, measureText } from "./pictureframe.js";

// The two printed faces no other picture is set in, fetched only when this one is asked for.
const PRESS = [["UnifrakturCook", "fonts/unifrakturcook-700-latin.woff2"], ["Playfair Display", "fonts/playfairdisplay-700-latin.woff2"]];
let pressCss = null;
function pressFaces() {
  return pressCss ||= Promise.all(PRESS.map(async ([family, file]) => {
    const [res] = await Promise.all([fetch(new URL("../" + file, import.meta.url)), document.fonts.load(`700 40px "${family}"`)]);   // the second for measuring by
    if (!res.ok) throw new Error("font fetch failed: " + file);
    return `@font-face{font-family:"${family}";font-weight:700;src:url(data:font/woff2;base64,${bytesToBase64(await res.arrayBuffer())}) format("woff2");}`;
  })).then((faces) => faces.join("")).catch((e) => { pressCss = null; throw e; });
}

const MAST = `UnifrakturCook, "Old English Text MT", Georgia, serif`, HEADLINE = `"Playfair Display", Georgia, serif`, NEWS = `Georgia, "Times New Roman", serif`;
const PRINT = "#211f1c", PAD = 34, IN_L = L + PAD, IN_R = R - PAD, IN = IN_R - IN_L, EM = IN / 100;   // the cutting is as wide as the page's writing
const set = (str, x, y, size, face, { fill = PRINT, at = "start", bold = true, more = "" } = {}) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}"${at === "start" ? "" : ` text-anchor="${at}"`} font-family='${face}'${bold ? ' font-weight="700"' : ""} font-size="${size.toFixed(1)}" fill="${fill}"${more}>${esc(str)}</text>`;
const rule = (y, thick, op = 1) => `<rect x="${IN_L}" y="${y.toFixed(1)}" width="${IN}" height="${thick}" fill="${PRINT}" opacity="${op}"/>`;

// The word over and over in two columns, every line spread to both edges the way newsprint is. One too long to stand twice in a
// column has the whole width where it stands three times across it, and otherwise a line of a column to itself.
function columns(word, y, fill) {
  const rows = 4, size = 4.5 * EM, lead = size * 1.14, GUTTER = 28, wide = measureText(word, `${size}px ${NEWS}`), fits = (w) => Math.max(1, Math.floor((w + size * 0.2) / (wide + size * 0.2)));
  const two = fits((IN - GUTTER) / 2) > 1 || fits(IN) < 3, colW = two ? (IN - GUTTER) / 2 : IN, each = fits(colW);
  let svg = two ? `<rect x="${MID - 0.75}" y="${(y + 2).toFixed(1)}" width="1.5" height="${(lead * rows - 6).toFixed(1)}" fill="${PRINT}" opacity=".4"/>` : "";
  for (let i = 0; i < (two ? 2 : 1) * rows * each; i++) {
    const n = i % each, line = Math.floor(i / each) % rows, left = IN_L + (i < rows * each ? 0 : colW + GUTTER), last = each > 1 && n === each - 1;
    svg += set(word, last ? left + colW : left + (each > 1 ? n * (colW - wide) / (each - 1) : 0), y + lead * line + size * 0.8, size, NEWS, { fill, at: last ? "end" : "start", bold: false });
  }
  return { svg, bottom: y + lead * rows };
}

export function buildClipSVG(meta, fontCss) {
  const look = meta, ink = inks(look), strong = look.highContrast, faint = strong ? PRINT : "#57524a";
  const head = pageHead(look, { title: "The word that keeps beating me", says: ["A word comes up, and you name a Taylor Swift song it is in."] });
  const top = head.bottom + 44, mast = fitSize("The Nemesis", IN, 17.5 * EM, 60, (px) => `700 ${px}px ${MAST}`);

  let y = top + 34 + mast * 0.74, print = set("The Nemesis", MID, y, mast, MAST, { at: "middle" });
  // The dateline.
  const line = 5.2 * EM;
  y += 26;
  print += rule(y, 4) + set("MOST-WANTED WORD", IN_L, y + 14 + line * 0.74, line, NEWS, { more: ' letter-spacing="2"' }) + set("×" + meta.count, IN_R, y + 14 + line * 0.74, line, NEWS, { at: "end" });
  y += line + 18;
  print += rule(y, 2);
  // The headline, both lines at the size the longer one fits. An opening quote hangs a little out of the column, as it is set in print.
  const said = `“${meta.word.charAt(0).toUpperCase() + meta.word.slice(1)}”`, big = fitSize(said, IN, 13.4 * EM, 34, (px) => `700 ${px}px ${HEADLINE}`);
  y += 26 + big * 0.76;
  print += set(said, IN_L - big * 0.03, y, big, HEADLINE) + set("Strikes Again", IN_L - big * 0.03, y + big * 1.03, big, HEADLINE);
  y += big * 1.03;
  const deck = fitSize(meta.deck, IN, 7.2 * EM, TYPE, (px) => `italic ${px}px ${NEWS}`);
  y += 30 + deck * 0.76;
  print += set(meta.deck, IN_L, y, deck, NEWS, { fill: faint, bold: false, more: ' font-style="italic"' });
  y += 24;
  print += rule(y, 1.5, 0.5);
  const news = columns(meta.word, y + 14, strong ? PRINT : "#6c675e");
  const tall = news.bottom + 26 - top, k = COL / 179;   // the cutting is 179px across on a computer's page

  // The tear and the print showing through from the other side are the page's own, at this size: only their pixels are enlarged.
  const edge = [...meta.tear.matchAll(/([\d.]+)% (?:calc\(100% - ([\d.]+)px\)|([\d.]+)px)/g)]
    .map(([, x, up, down]) => `${(L + x / 100 * COL).toFixed(1)},${(up != null ? top + tall - up * k : top + down * k).toFixed(1)}`).join(" ");
  const cutting = `<g transform="rotate(-0.9 ${MID} ${(top + tall / 2).toFixed(1)})"><polygon points="${edge}" filter="url(#clipFalls)"/><polygon points="${edge}" fill="#e4dccb"/><polygon points="${edge}" fill="url(#clipBack)"/>` +
    print + news.svg + (look.night && !strong ? `<polygon points="${edge}" fill="#14110c" opacity=".2"/>` : "") + `</g>` + washiTape(look, MID - 62, top - 20, 124, 36, 2.2);
  // Soft by being drawn twice, wide and then narrow: a blur inside a repeating tile is worked out again for every one of them.
  const soft = [[3.6, "#e0d8c7"], [1.8, "#ddd4c3"]].map(([w, shade]) => `<path d="${meta.behind}" stroke="${shade}" stroke-width="${w}"/>`).join("");
  const defs = `<filter id="clipFalls" x="-5%" y="-5%" width="110%" height="112%">${castOf([{ dx: 1, dy: 1, blur: 1, ink: "#000", op: look.night ? 0.5 : 0.2 }, { dx: 2, dy: 5, blur: 4, ink: "#000", op: look.night ? 0.45 : 0.16 }])}</filter>` +
    `<pattern id="clipBack" patternUnits="userSpaceOnUse" width="220" height="160" patternTransform="translate(${L} ${top}) scale(${(k * 0.8).toFixed(2)})">${soft}</pattern>`;

  const askY = top + tall + 66, ask = hand("Can you name a song that sings it?", MID, askY, 44, { fill: ink.red, at: "middle" });
  const foot = pageFoot(look, inStep(askY + 28, [13, 40], head.typed[0]), { over: meta.footer });
  return framePage(look, { h: foot.bottom, body: head.svg + cutting + ask + foot.svg, typed: [...head.typed, ...foot.typed], defs, fontCss });
}

export const renderClipPng = async (meta) => { const press = await pressFaces(); return pictureBlob(meta, (fontCss) => buildClipSVG(meta, fontCss + press)); };
