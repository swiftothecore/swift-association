/* The picture of the wax seals, on the notebook's page (js/pictureframe.js).

     up to FEW   the ones that have been won and nothing else, large, each with its challenge's name, and one line for the rest
     from there  the whole Challenges shelf, tier by tier and in the shelf's own order, each challenge in the wax it has earned.
                 One still to beat is only the place its wax will go, in that seal's own outline with nothing pressed in it, so
                 a card nobody has opened gives nothing away. With only a few won it was a page of empty places

   Pure of app state: sealsPicture in js/app.js hands over the drawings, which are the game's own (sealMarkup). */

import { L, R, COL, TYPE, handFont, typeFont, measureText, balance, inks, hand, type, pageHead, pageRule, pageFoot, inStep, framePage, pictureBlob } from "./pictureframe.js";
import { placed, withPaleRim } from "./braceletcard.js";

const SHELF = "Taylor Swift song challenges";   // the page is about the challenges, and somebody sent it has to know what those are
const ACROSS = 7, WAX = 82, BOX = 104, STEP = (COL - WAX) / (ACROSS - 1), DOWN = 88;   // a drawing has room round its wax, for its shadow

const FEW = 11;

export function buildSealSVG(meta, fontCss) {
  if (meta.tiers.flatMap((t) => t.seals).filter((s) => s.won).length <= FEW) return buildFewSVG(meta, fontCss);
  const look = meta, ink = inks(look);
  const head = pageHead(look, { shelf: SHELF, title: meta.title, lines: meta.says }), first = head.typed[0], typed = [...head.typed];
  let y = head.bottom + 48, body = head.svg;
  for (const { word, seals } of meta.tiers) {
    const won = seals.filter((s) => s.won).length, across = Math.ceil(seals.length / Math.ceil(seals.length / ACROSS));   // two even rows, not a full one and a leftover
    y = inStep(y, [0], first);
    body += type(word.toUpperCase(), L, y, TYPE, { fill: ink.ink, bold: true, track: 2.2 }) +
      type(won === seals.length ? `all ${won}` : won ? `${won} of ${seals.length}` : `${seals.length} to go`, R, y, TYPE, { fill: ink.soft, at: "end" }) + pageRule(look, y + 12);
    typed.push(y);
    y += 22;
    seals.forEach((s, i) => {
      const x = L + WAX / 2 + (i % across) * STEP - BOX / 2, top = y + Math.floor(i / across) * DOWN + WAX / 2 - BOX / 2;
      body += s.won ? placed(lit(look, s.svg), x, top, BOX, BOX) : waitingPlace(look, s.svg, x, top, ink.ink);
    });
    y += Math.ceil(seals.length / across) * DOWN + 28;
  }
  const foot = pageFoot(look, inStep(y - 8, [13, 40], first), { over: meta.footer, address: meta.address });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...typed, ...foot.typed], tape: meta.every ? "gold" : "plain", fontCss });
}

/* The first of them. Rows of three, or of four, with a shorter row standing in the gaps of the one over it, so that every count
   up to FEW fills the page from edge to edge. */
const ROWS = { 1: [1], 2: [2], 3: [3], 4: [4], 5: [3, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [3, 3, 3], 10: [3, 4, 3], 11: [4, 3, 4] };
function buildFewSVG(meta, fontCss) {
  const look = meta, ink = inks(look), seals = meta.tiers.flatMap((t) => t.seals).filter((s) => s.won), rows = ROWS[seals.length] || [];
  const head = pageHead(look, { shelf: SHELF, title: meta.title, lines: meta.says }), first = head.typed[0];
  const most = Math.max(3, ...rows), wax = most > 3 ? 132 : 158, box = wax * BOX / WAX, step = (COL - wax) / (most - 1), name = most > 3 ? 26 : 30;
  let y = head.bottom + 30, body = head.svg, at = 0;
  for (const n of rows) {
    // A name is as wide as its place, but one at either end is kept to its seal, or it would run out past the edge of the writing.
    const row = seals.slice(at, at += n).map((s, i) => ({ ...s, lines: balance(s.name, handFont(name), n === most && (i === 0 || i === n - 1) ? wax + 8 : step - 12) }));
    row.forEach((s, i) => {
      const cx = L + wax / 2 + ((most - n) / 2 + i) * step;
      body += placed(lit(look, s.svg), cx - box / 2, y + wax / 2 - box / 2, box, box) +
        s.lines.map((t, k) => hand(t, cx, y + wax + 32 + k * name * 0.92, name, { fill: ink.ink, at: "middle" })).join("");
    });
    y += wax + 58 + (Math.max(...row.map((s) => s.lines.length)) - 1) * name * 0.92;
  }
  const rest = inStep(y + 34, [0], first), says = meta.rest.find((s) => measureText(s, typeFont(TYPE)) <= COL) || meta.rest.at(-1);
  body += pageRule(look, rest - 32) + type(says, L, rest, TYPE, { fill: ink.soft });
  const foot = pageFoot(look, inStep(rest + 26, [13, 40], first), { over: meta.footer, address: meta.address });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...head.typed, rest, ...foot.typed], fontCss });
}

// Only black wax is lost on the night page, so it alone has the pale line, and half of it: a page of seals in full white outline
// is a page of outlines. Violet shows by itself.
const lit = (look, svg) => look.night && svg.includes('id="waxjet') ? withPaleRim(svg, 0.5) : svg;
// A seal's outline off its own drawing (waxPour in js/config.js): a faint shape and no line round it, since a new shelf is nearly
// all of these. High contrast has the line.
function waitingPlace(look, svg, x, y, fill) {
  const edge = /<path id="[^"]*-blob" d="([^"]+)"/.exec(svg)?.[1] || "", strong = look.highContrast;
  return `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(BOX / 68).toFixed(4)}) translate(2 2)" d="${edge}" fill="${fill}" fill-opacity="${look.night ? 0.08 : 0.07}"${strong ? ` stroke="${fill}" stroke-opacity=".8" stroke-width=".75" stroke-dasharray="2.6 2.4" stroke-linecap="round"` : ""}/>`;
}

export const renderSealPng = (meta) => pictureBlob(meta, (fontCss) => buildSealSVG(meta, fontCss));
