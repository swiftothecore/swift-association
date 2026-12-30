/* The setlist: the words of a run and the songs given for them, a row to a page, as the list under the bracelet has them.
   Drawn on js/pictureframe.js. Titles and single words only, never a line of a song. setlistMeta in js/app.js reads it off
   the list that is open, so it can say nothing the page does not, and a long run hands over the thirteen pages on show.

   The page is ruled for this list: a line under every row and no line through one, with the space over it ruled to match. */
import { L, R, TYPE, handFont, typeFont, measureText, inkIn, inks, hand, type, pageHead, pageRule, pageFoot, framePage, pictureBlob, PAGE_W } from "./pictureframe.js";
import { countCorner, shelfBeside } from "./pictureparts.js";

const WORD = L + 44, STEP = 44, MORE = 29, MORE_TYPE = 23, HEAD = 280;   // the words, a row, one more line in it by hand and in type, and the line under the headings
const CROSS = 27;   // the page's own cross, its stroke near the weight of the title beside it

// The writing for a row, as big as its room lets it be. What will not fit at its least takes another line, and nothing is ever
// cut. A page that took two or three songs breaks between them, and not inside a title that fits a line of its own.
function rowLines(text, font, room, full, least) {
  let px = full;
  while (px > least && measureText(text, font(px)) > room) px -= 0.5;
  const wide = (t) => measureText(t, font(px)), lines = [""];
  for (const part of text.split(/(?<= \+) /).flatMap((t) => (wide(t) > room ? t.split(" ") : [t]))) {
    const on = lines.at(-1) ? `${lines.at(-1)} ${part}` : part;
    if (lines.at(-1) && wide(on) > room) lines.push(part); else lines[lines.length - 1] = on;
  }
  return { px, lines };
}

export function buildSetlistSVG(meta, fontCss) {
  const ink = inks(meta), corner = countCorner(meta, { ...meta.count, fill: meta.perfect ? ink.gold : "" });
  const head = pageHead(meta, { shelf: shelfBeside(corner, meta.shelf), title: "The setlist", says: meta.says, corner });
  const lines = [HEAD - STEP * 3, HEAD - STEP * 2, HEAD - STEP, HEAD];
  // A page of two or three words to one song has the wider column for them, or each word would take a line of its own.
  const paired = meta.rows.some((r) => r.word.includes(" + ")), SONG = paired ? 344 : 296;
  let body = head.svg + type(paired ? "the words" : "the word", WORD, HEAD - 14, TYPE, { fill: ink.soft }) + type(meta.gave, SONG, HEAD - 14, TYPE, { fill: ink.soft }) +
    (meta.pages ? type(meta.pages, R, HEAD - 14, TYPE, { fill: ink.soft, at: "end" }) : ""), y = HEAD;
  for (const r of meta.rows) {
    const song = rowLines(r.song, handFont, R - SONG, r.plain ? 28 : 34, 25), word = rowLines(r.word, (px) => typeFont(px, true), SONG - WORD - 42, 20, TYPE), at = y + 31;
    const red = r.miss ? ink.red : r.plain ? ink.soft : ink.ink;
    body += r.bead.replace(/<svg\b/, `<svg x="${L - 3.5}" y="${y + 5}" width="32" height="34"`) +
      word.lines.map((t, i) => type(t, WORD, at - 3 + i * MORE_TYPE, word.px, { fill: ink.ink, bold: true })).join("") +
      (r.crossed ? meta.cross.replace(/<svg\b/, `<svg x="${SONG - 32}" y="${at - 24}" width="${CROSS}" height="${CROSS}" color="${ink.red}"`) : "") +
      song.lines.map((t, i) => hand(t, SONG, at + i * MORE, song.px, { fill: red })).join("");
    y += STEP + Math.max((song.lines.length - 1) * MORE, (word.lines.length - 1) * MORE_TYPE);
    lines.push(y);
  }
  // A perfect list is ruled off as a finished sum is, in place of the last row's own line.
  if (meta.perfect) { y += 6; body += pageRule(meta, y, true); lines.pop(); }
  // The foot stands between two of the lines, wherever its writing falls: a challenge's address is a line of its own under the name.
  const foot = pageFoot(meta, y + (meta.address && meta.signature ? 40 : 22), { over: meta.over, ...(meta.address ? { address: meta.address, lead: meta.lead } : {}) });
  for (let on = y + STEP; on < foot.bottom - 4; on += STEP) lines.push(on);
  const ground = `<g stroke="${meta.vars.rule}" stroke-width="1">${lines.map((at) => `<path d="M0 ${at}H${PAGE_W}"/>`).join("")}</g>`;
  return framePage(meta, { h: foot.bottom, body: body + foot.svg, ground, tape: meta.dark ? "dark" : meta.perfect ? "gold" : "plain", css: ".vmark-ink{stroke-dasharray:none}", fontCss });
}
export const renderSetlistPng = (meta) => pictureBlob(meta, (fontCss) => buildSetlistSVG(meta, fontCss));
