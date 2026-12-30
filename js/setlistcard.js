/* The setlist: the words of a run and the songs given for them, a row to a page, as the list under the bracelet has them.
   Drawn on js/pictureframe.js. Titles and single words only, never a line of a song. setlistMeta in js/app.js reads it off
   the list that is open, so it can say nothing the page does not, and a long run hands over the thirteen pages on show.

   The page is ruled for this list: a line under every row and no line through one, with the space over it ruled to match. */
import { L, R, TYPE, handFont, typeFont, fitSize, balance, measureText, inks, hand, type, pageHead, pageRule, pageFoot, framePage, pictureBlob, PAGE_W } from "./pictureframe.js";
import { defeatedStamp, swipe, songStrike } from "./braceletcard.js";
import { countCorner, shelfBeside } from "./pictureparts.js";

const WORD = L + 44, STEP = 44, MORE = 29, MORE_TYPE = 23, HEAD = 280;   // the words, a row, one more line in it by hand and in type, and the line under the headings
const CROSS = 27, CLEAR = 42;   // the page's own cross, its stroke near the weight of the title beside it, and the room it needs between the columns

// The writing for a column is all one size: the biggest at which every row that can keep to one line does. What will not fit at
// the least size takes another line, and nothing is ever cut. A page that took two or three songs breaks between them, with the
// plus at the head of the next line, and not inside a title that fits a line of its own. `broken` is what a row with two lines
// asks for: nothing, or for the words, whose column is narrow, the least, so that three of them do not take three.
const columnSize = (rows, font, room, full, least, broken = full) => Math.min(...rows.map((t) => measureText(t, font(least)) <= room ? fitSize(t, room, full, least, font) : broken));
function rowLines(text, font, room) {
  const wide = (t) => measureText(t, font), lines = [""];
  for (const part of text.split(/ (?=\+ )/).flatMap((t) => (wide(t) > room ? t.split(" ") : [t]))) {
    const on = lines.at(-1) ? `${lines.at(-1)} ${part}` : part;
    if (lines.at(-1) && wide(on) > room) lines.push(part); else lines[lines.length - 1] = on;
  }
  return lines;
}

/* How a challenge came out, under its list, in the bracelet card's own words and hand: a lost run's line, with why or what was
   needed beside it, and a won one's stamp. One Of A Kind is a hunt for one song, so that is written there too, and marked as it
   is everywhere else. The songs' own column keeps its place. `y` is the last row's line, and `foot` the page's next one: it takes
   two of them, or three with a song in it, and leaves out the ones that would go through its writing. */
function outcome(look, { verdict, star, hunted, needed }, y, SONG) {
  const ink = inks(look), room = SONG - L - 24, at = y + (hunted ? 72 : 58);
  let svg = verdict.won ? defeatedStamp(look, verdict.dark, star, L + 98, at - 10, 19) : hand(verdict.say, L, at, fitSize(verdict.say, room, 40, 28), { fill: ink.soft });
  if (hunted) {
    const size = fitSize(hunted.v, R - SONG - 12, 44, 26), w = measureText(hunted.v, handFont(size)), lost = hunted.song === "lost", mid = SONG + w / 2;
    svg += type(hunted.over, SONG, at - 40, TYPE, { fill: ink.soft }) + (lost ? "" : swipe(mid, at, size, w, hunted.swipe, look.night, hunted.pool)) +
      hand(hunted.v, SONG, at, size, { fill: lost ? hunted.ink || ink.ink : ink.ink }) + (lost ? songStrike(look, mid, at, size, w) : "") + type(hunted.l, SONG, at + 32, TYPE, { fill: ink.soft });
  } else if (!verdict.won) {
    const why = balance(verdict.why || needed, typeFont(TYPE), R - SONG), up = (why.length - 1) * MORE_TYPE / 2;   // a long reason is two lines, level with the verdict between them
    svg += why.map((t, i) => type(t, SONG, at - up + i * MORE_TYPE, TYPE, { fill: ink.soft })).join("");
  }
  return { svg, foot: y + STEP * (hunted ? 3 : 2) };
}

export function buildSetlistSVG(meta, fontCss) {
  const ink = inks(meta), corner = countCorner(meta, { ...meta.count, fill: meta.perfect ? ink.gold : "" });
  const head = pageHead(meta, { shelf: shelfBeside(corner, meta.shelf), title: "The setlist", says: meta.says, corner });
  const lines = [HEAD - STEP * 3, HEAD - STEP * 2, HEAD - STEP, HEAD];
  // A page of two or three words to one song has the wider column for them, or each word would take a line of its own, and so
  // has a list with a long word in it, or that one would be set smaller than the rest.
  const paired = meta.rows.some((r) => r.word.includes(" + ")), TYPED = 20, inType = (px) => typeFont(px, true);
  const SONG = Math.ceil(Math.min(344, Math.max(paired ? 344 : 296, ...meta.rows.map((r) => WORD + measureText(r.word, inType(TYPED)) + CLEAR))));
  const several = meta.rows.some((r) => r.song.includes(" + ")), px = columnSize(meta.rows.map((r) => r.song), handFont, R - SONG, several ? 28 : 34, 26), wordPx = columnSize(meta.rows.map((r) => r.word), inType, SONG - WORD - CLEAR, TYPED, TYPE, TYPE);
  let body = head.svg + type(paired ? "the words" : "the word", WORD, HEAD - 14, TYPE, { fill: ink.soft }) + type(meta.gave, SONG, HEAD - 14, TYPE, { fill: ink.soft }) +
    (meta.pages ? type(meta.pages, R, HEAD - 14, TYPE, { fill: ink.soft, at: "end" }) : ""), y = HEAD;
  for (const r of meta.rows) {
    const size = r.plain ? Math.min(px, 28) : px, song = rowLines(r.song, handFont(size), R - SONG), word = rowLines(r.word, inType(wordPx), SONG - WORD - CLEAR), at = y + 31;
    const red = r.miss ? ink.red : r.plain ? ink.soft : ink.ink;
    body += r.bead.replace(/<svg\b/, `<svg x="${L - 3.5}" y="${y + 5}" width="32" height="34"`) +
      word.map((t, i) => type(t, WORD, at - 3 + i * MORE_TYPE, wordPx, { fill: ink.ink, bold: true })).join("") +
      (r.crossed ? meta.cross.replace(/<svg\b/, `<svg x="${SONG - 32}" y="${at - 24}" width="${CROSS}" height="${CROSS}" color="${ink.red}"`) : "") +
      song.map((t, i) => hand(t, SONG, at + i * MORE, size, { fill: red })).join("");
    y += STEP + Math.max((song.length - 1) * MORE, (word.length - 1) * MORE_TYPE);
    lines.push(y);
  }
  // A perfect list is ruled off as a finished sum is, in place of the last row's own line.
  if (meta.perfect) { y += 6; body += pageRule(meta, y, true); lines.pop(); }
  const end = meta.verdict ? outcome(meta, meta, y, SONG) : null;
  if (end) { body += end.svg; y = end.foot; lines.push(y); }
  // The foot stands between two of the lines, wherever its writing falls: a challenge's address is a line of its own under the name.
  const foot = pageFoot(meta, y + (meta.address && meta.signature ? 40 : 22), { over: meta.over, ...(meta.address ? { address: meta.address, lead: meta.lead } : {}) });
  for (let on = y + STEP; on < foot.bottom - 4; on += STEP) lines.push(on);
  const ground = `<g stroke="${meta.vars.rule}" stroke-width="1">${lines.map((at) => `<path d="M0 ${at}H${PAGE_W}"/>`).join("")}</g>`;
  return framePage(meta, { h: foot.bottom, body: body + foot.svg, ground, tape: meta.dark ? "dark" : meta.perfect ? "gold" : "plain", css: ".vmark-ink{stroke-dasharray:none}", fontCss });
}
export const renderSetlistPng = (meta) => pictureBlob(meta, (fontCss) => buildSetlistSVG(meta, fontCss));
